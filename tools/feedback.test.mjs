import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { feedbackValues, expireFeedback } from '../src/feedback.mjs';

const row = { id: crypto.randomUUID(), series: 'couples', rating: 4 };
test('feedback rejects unknown fields, personal context and invalid choices', () => {
  for (const fields of [{room:'123'}, {rating:0}, {rating:1.5}, {rating:'5'}, {note:'a'.repeat(501)}, {series:'family'}, {again:'ok'}, {source:'ninja'}, {source:'other'}, {id:'name'}]) {
    assert.equal(feedbackValues({...row, ...fields}), null);
  }
  for (const series of ['couples','us','adults','self-care']) assert.ok(feedbackValues({...row,series}));
});
test('feedback stores only selected fields once, expires and has no public read path', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/0001_feedback.sql', import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('../migrations/0002_remove_feedback_source.sql', import.meta.url),'utf8'));
  const env = { FEEDBACK: { prepare: sql => ({ bind: (...args) => ({run() {
    db.prepare(sql).run(...args); return {success:true};
  }}) }) } };
  const url = 'https://live.test/api/feedback';
  const post = (env, body) => worker.fetch(new Request(url, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),env);
  for (let i=0;i<2;i++) assert.equal((await post(env,{...row,note:' コメント ',turnstileToken:'private'})).status,200);
  assert.equal((await post(env,{...row,series:'unknown'})).status,400);
  assert.equal((await post({},row)).status,503);
  assert.equal((await post({...env,REPORT_LIMIT:{limit:()=>({success:false})}},row)).status,429);
  assert.equal((await worker.fetch(new Request(url),env)).status,404);
  const rows=db.prepare('SELECT * FROM feedback').all();
  assert.equal(rows.length,1);
  assert.equal('source' in rows[0], false);
  assert.equal(rows[0].note,'コメント');
  assert.equal(JSON.stringify(rows).includes('private'),false);
  db.exec("UPDATE feedback SET created=unixepoch('now','-31 days')");
  db.exec(expireFeedback);
  assert.equal(db.prepare('SELECT count(*) n FROM feedback').get().n,0);
  db.close();
});

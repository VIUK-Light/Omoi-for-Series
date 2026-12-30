import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { referrerGroup } from '../shared/referrer.mjs';
import worker from '../referrers/worker.mjs';

test('strip sensitive components, collapse hosts and distinguish withheld and relay', () => {
  for (const [url,group] of [
    ['https://alice.news.example.co.jp:8000/search?q=private#id','example.co.jp'],
    ['https://m.example.com/secret','example.com'], ['https://omoi-for.viuk-light.org','internal'],
    ['https://x9.shinobi.jp','relay'],['https://a.ninja-dsp.com','relay'],
    ['http://127.0.0.1','unknown'],['https://[::1]','unknown'],['','unknown'],['file:///home','unknown']
  ]) assert.equal(referrerGroup(url),group);
});

test('write-only counts, no raw URLs, origin and rate checks, JST retention', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../referrers/migrations/0001_counts.sql',import.meta.url),'utf8'));
  const env = {LIMIT:{limit:()=>({success:true})},DB:{prepare:sql=>({
    bind:(...values)=>({run:()=>db.prepare(sql).run(...values)}),run:()=>db.exec(sql)
  })}};
  async function send(body,headers={}) {
    const req = new Request('https://worker.example/visit',{method:'POST',body,
      headers:{Origin:'https://omoi-for.viuk-light.org','CF-Connecting-IP':'192.0.2.3','Content-Length':String(body.length),...headers}});
    return (await worker.fetch(req,env)).status;
  }
  for (const bad of ['series:sub.example.com','series:abc.com/path','series:127.0.0.1','series:unknown:uid','other:example.com','series:']) assert.equal(await send(bad),400);
  assert.equal(await send('series:unknown',{Origin:'https://fake.example'}),403);
  assert.equal(await send('series:unknown',{DNT:'1'}),403);
  for (const landing of ['series','couples','series']) assert.equal(await send(landing+':example.com'),204);
  env.LIMIT.limit=()=>({success:false});
  assert.equal(await send('series:unknown'),429);
  assert.equal((await worker.fetch(new Request('https://worker.example/visit'),env)).status,404);
  db.exec("INSERT INTO ad_referrers VALUES(date('now','+9 hours','-30 days'),'series','old.com',1)");
  await worker.scheduled({},env);
  assert.deepEqual(db.prepare('SELECT * FROM ad_referrers ORDER BY landing').all().map(r=>r.visits),[1,2]);
  db.close();
});

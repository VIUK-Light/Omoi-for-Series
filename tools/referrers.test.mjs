import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../referrers/worker.mjs';

test('retired ad endpoint rejects writes and scheduled expiry still runs', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../referrers/migrations/0001_counts.sql',import.meta.url),'utf8'));
  db.exec("INSERT INTO ad_referrers VALUES(date('now','+9 hours','-30 days'),'series','old.com',1)");
  const request = new Request('https://worker.example/visit',{method:'POST',body:'series:example.com'});
  assert.equal((await worker.fetch(request)).status,410);
  await worker.scheduled({}, {DB:db});
  assert.equal(db.prepare('SELECT count(*) n FROM ad_referrers').get().n,0);
  db.close();
});

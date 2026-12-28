// Run after a Wrangler dry run, with the output worker.js path as argument.
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkLiveProtocol } from '../shared/live-api.mjs';

test('only a named service binding can start the isolated checks', async () => {
  const compatibilityDate = '2026-11-28';
  const mf = new Miniflare(convertV4MiniflareOptions({ cf:false,
    workers: [{
      name: 'workspace', modules: true, compatibilityDate,
      script: 'export default { fetch(request, env) {return env.MONITOR.fetch(request)} }',
      serviceBindings: { MONITOR: { name: 'live', entrypoint: 'LiveHealth' } },
    }, {
      name: 'live', modules: true, compatibilityDate, script: readFileSync(process.argv[2], 'utf8'),
      durableObjects: { ROOM: { className: 'Room', useSQLite: true } },
      bindings: { ENVIRONMENT: 'development' },
    }],
  }));
  try {
    const live = await mf.getWorker('live');
    const config = await live.fetch('https://probe/api/config');
    assert.equal(config.status, 200);
    assert.equal(checkLiveProtocol(await config.json()), '');
    const url = 'https://probe/check/';
    const post = { method: 'POST' };
    assert.equal((await live.fetch(url + 'us', post)).status, 404);
    assert.equal((await live.fetch('https://probe/internal/probe-cleanup', post)).status, 404);
    assert.equal((await mf.dispatchFetch(url + 'us')).status, 404);
    assert.equal((await mf.dispatchFetch(url + 'us?room=TEST', post)).status, 404);
    assert.equal((await mf.dispatchFetch(url + 'us', { ...post, body:'{}' })).status, 404);
    for (const kind of ['us', 'couples', 'adults']) {
      const res = await mf.dispatchFetch(url + kind, post);
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { kind, issue: null });
    }
  } finally { await mf.dispose(); }
});

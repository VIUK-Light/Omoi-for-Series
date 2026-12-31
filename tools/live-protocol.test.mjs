// Release gate: the website, the Worker and the published specification must agree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../src/index.js';
import { LIVE_PROTOCOL } from '../shared/live-spec.mjs';
import { checkLiveProtocol } from '../shared/live-api.mjs';
import { liveSwitchId } from './live-switch-id.mjs';
import { releaseIssues } from './check-release.mjs';

test('the published specification is one plain integer that monitoring can read as text', async () => {
  const text = await readFile(new URL('../shared/live-spec.mjs', import.meta.url), 'utf8');
  const found = [...text.matchAll(/^export const LIVE_PROTOCOL = (\d+);$/gm)];
  assert.equal(found.length, 1);
  assert.ok(Number.isSafeInteger(LIVE_PROTOCOL) && LIVE_PROTOCOL > 0);
  assert.equal(Number(found[0][1]), LIVE_PROTOCOL);
});

test('the Worker API returns the specified protocol and the website accepts it', async () => {
  const env = { ENVIRONMENT: 'development', TURNSTILE_SECRET: 'test-only' };
  const response = await worker.fetch(new Request('http://127.0.0.1:8790/api/config'), env);
  assert.equal(response.status, 200);
  const config = await response.json();
  assert.equal(config.liveProtocol, LIVE_PROTOCOL);
  assert.equal(checkLiveProtocol(config), '');
});

test('the website rejects every other protocol value', () => {
  for (const liveProtocol of [LIVE_PROTOCOL - 1, LIVE_PROTOCOL + 1, String(LIVE_PROTOCOL), null, undefined])
    assert.match(checkLiveProtocol({ liveProtocol }), /更新中/, String(liveProtocol));
});

test('publication requires the matching Worker, Turnstile and generated Pages artifact', () => {
  const config = { liveProtocol: LIVE_PROTOCOL, turnstileEnabled: true, turnstileSiteKey: 'site' };
  const ready = { pages: 'workflow', mode: 'initial', config };
  assert.deepEqual(releaseIssues(ready), []);
  assert.deepEqual(releaseIssues({ ...ready, mode: 'enabled' }), []);
  for (const change of [{ pages: 'legacy' }, { pages: null }, { mode: '' }, { config: null },
    { config: { ...config, liveProtocol: 4 } }, { config: { ...config, turnstileEnabled: false } },
    { config: { ...config, turnstileSiteKey: ' ' } }]) {
    assert.ok(releaseIssues({ ...ready, ...change }).length);
  }
});

test('only the exact scheduled v4 to v6 switch can be staged with production checks', () => {
  const cutoff = Date.parse('2026-12-31T15:00:00Z');
  const config = {liveSwitchId:liveSwitchId(), liveProtocol:4, nextLiveProtocol:LIVE_PROTOCOL, releaseAt:cutoff, turnstileEnabled:true, turnstileSiteKey:'test'};
  const options = { pages:'workflow', mode:'initial', config, timed:true, now:cutoff-1 };
  assert.deepEqual(releaseIssues(options), []);
  for(const change of [{liveSwitchId:'wrong'},{nextLiveProtocol:5},{releaseAt:cutoff+1},{turnstileEnabled:false},{liveProtocol:LIVE_PROTOCOL}])
    assert.ok(releaseIssues({...options,config:{...config,...change}}).length);
  assert.ok(releaseIssues({...options,now:cutoff}).length);
  assert.deepEqual(releaseIssues({...options,now:cutoff,config:{...config,liveProtocol:LIVE_PROTOCOL}}), []);
});

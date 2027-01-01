import { LIVE_PROTOCOL } from '../shared/live-spec.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { Room } from '../src/index.js';
import { checkLiveProtocol, liveApiBase } from '../shared/live-api.mjs';

const HOUR = 60 * 60 * 1000;
const origin = 'https://omoi-for.viuk-light.org';

function localRoom(saved, hibernating = []) {
  const sockets = [...hibernating];
  const deletedVoice = [];
  const storage = {
    saved,
    async get() { return structuredClone(this.saved); },
    async put(key, value) { assert.equal(key, 'room'); this.saved = structuredClone(value); },
    async setAlarm(when) { this.deadline = when; },
    async deleteAll() { this.saved = undefined; },
  };
  const room = new Room({ storage, getWebSockets: () => sockets }, {
    VOICE: { async delete(keys) { deletedVoice.push(...keys); } },
  });
  const post = (op, body) => room.fetch(new Request(`${origin}/internal/${op}`, { method: 'POST', body: JSON.stringify(body) }));
  const view = token => room.fetch(new Request(`${origin}/internal/view`, { headers: { Authorization: `Bearer ${token}` } }));
  const connect = async credentials => {
    const ws = {
      frames: [], readyState: 1,
      serializeAttachment(value) { this.attachment = value; },
      deserializeAttachment() { return this.attachment; },
      send(text) { this.frames.push(JSON.parse(text)); },
      close() { this.readyState = 3; },
    };
    sockets.push(ws);
    await room.onMessage(ws, JSON.stringify({ type: 'auth', liveProtocol: LIVE_PROTOCOL, ...credentials }));
    return ws;
  };
  return { room, storage, post, view, connect, deletedVoice };
}

for (const kind of ['us', 'couples']) {
  test(`${kind} sockets only resume the matching private seat`, async () => {
    const { post, connect, room, storage } = localRoom();
    const a = await (await post('create', { kind, name: 'A', code: 'ABC234' })).json();
    const other = kind === 'us' ? 'couples' : 'us';
    assert.equal((await post('join', { kind: other, name: 'B' })).status, 409);
    const b = await (await post('join', { kind, name: 'B' })).json();
    for (const seatToken of [undefined, a.playerId, b.seatToken]) {
      const rejected = await connect({ playerId: a.playerId, seatToken });
      assert.deepEqual(rejected.frames, [{ type: 'room_gone' }]);
      assert.equal(rejected.readyState, 3);
      assert.equal(room.sessions.size, 0);
    }
    const connected = await connect(a);
    assert.equal(connected.frames[0].view.you.name, 'A');
    assert.deepEqual(connected.attachment, { playerId: a.playerId, liveProtocol: LIVE_PROTOCOL });
    assert.ok(!JSON.stringify(connected.frames).includes(a.seatToken));
    const restored = localRoom(storage.saved);
    const reconnected = await restored.connect(b);
    assert.equal(reconnected.frames[0].view.you.name, 'B');
  });

  test(`${kind} extends the one-hour limit for gameplay, never for reads, pings or reconnects`, async t => {
    const now = Date.UTC(2026, 10, 1);
    t.mock.timers.enable({ apis: ['Date'], now });
    const { post, view, connect, storage, room, deletedVoice } = localRoom();
    const host = await (await post('create', { kind, name: 'A', code: 'ABC234' })).json();
    assert.equal(storage.deadline, now + HOUR);
    t.mock.timers.tick(1000);
    await post('join', { kind, name: 'B' });
    assert.equal(storage.deadline, now + HOUR + 1000);
    t.mock.timers.tick(1000);
    const ws = await connect(host);
    const instruction = kind === 'us' ? { type: 'select-game', category: 'solo' } : { type: 'settings', intensity: 'deep' };
    await room.onMessage(ws, JSON.stringify(instruction));
    assert.equal(storage.deadline, now + HOUR + 2000);
    t.mock.timers.tick(HOUR - 1);
    await room.onMessage(ws, '{"type":"ping"}');
    assert.equal(ws.frames.at(-1).type, 'pong');
    assert.equal((await view(host.seatToken)).status, 200);
    await room.alarm();
    assert.equal(storage.deadline, now + HOUR + 2000);
    if (kind === 'us') room.room.voiceKeys.push('voice/temporary');
    t.mock.timers.tick(1);
    await room.alarm();
    assert.equal(room.room, null);
    assert.equal(storage.saved, undefined);
    assert.equal(room.sessions.size, 0);
    assert.equal(ws.frames.at(-1).type, 'room_gone');
    assert.equal(ws.readyState, 3);
    assert.equal((await view(host.seatToken)).status, 404);
    assert.deepEqual(deletedVoice, kind === 'us' ? ['voice/temporary'] : []);
  });

  test(`${kind} rejects expired rooms even before a delayed alarm and after hibernation`, async t => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
    const { post, view, storage } = localRoom();
    const host = await (await post('create', { kind, name: 'A', code: 'ABC234' })).json();
    const snapshot = storage.saved;
    t.mock.timers.tick(HOUR);
    assert.equal((await view(host.seatToken)).status, 404);
    assert.equal(storage.saved, undefined);
    for (const saved of [snapshot, { ...snapshot, expiresAt: undefined, seatTokens: undefined }]) {
      const restored = localRoom(saved);
      assert.equal((await restored.post('join', { kind, name: 'B' })).status, 404);
      assert.equal(restored.storage.saved, undefined);
    }
  });
}

test('official pages pin the Worker, local development uses port 8790, other hosts stay same-origin', () => {
  const base = url => liveApiBase({ page: new URL(url), allowOverride: true });
  assert.equal(base(origin + '/us/?api=https://other.test'), 'https://omoi-for-us-online.omoi-live.workers.dev');
  assert.equal(base('http://127.0.0.1:4174/'), 'http://127.0.0.1:8790');
  assert.equal(base('https://preview.test/?api=auto'), '');
  assert.equal(base('http://192.168.1.20:4174/'), 'http://192.168.1.20:8790');
  assert.match(checkLiveProtocol({}), /更新中/);
  assert.match(checkLiveProtocol({ liveProtocol: 3 }), /更新中/);
  assert.match(checkLiveProtocol(null), /読み込めません/);
});

test('production requires Turnstile and allows the website to make authenticated cross-origin requests', async () => {
  const env = { ENVIRONMENT: 'production', TURNSTILE_HOSTNAMES: new URL(origin).hostname, TURNSTILE_SITE_KEY: 'test-site' };
  const config = (source = origin, method = 'GET') => worker.fetch(new Request(liveApiBase({ page: new URL(origin) }) + '/api/config', { headers: { Origin: source }, method }), env);
  assert.equal((await config()).status, 503);
  env.TURNSTILE_SECRET = 'test-only';
  assert.equal((await config('https://other.test')).status, 403);
  assert.match((await config(origin, 'OPTIONS')).headers.get('Access-Control-Allow-Headers'), /Authorization/);
  const result = await (await config()).json();
  assert.equal(result.turnstileEnabled, true);
  assert.equal(checkLiveProtocol(result), '');
  assert.ok(!JSON.stringify(result).includes(env.TURNSTILE_SECRET));
});

test('a lobby departure revokes every socket and the old credential, but the name is free', async () => {
  const { post, connect, room, view } = localRoom();
  const kind = 'us';
  await post('create', { kind, name: 'A', code: 'ABC234' });
  const guest = await (await post('join', { kind, name: 'B' })).json();
  const tabs = [await connect(guest), await connect(guest)];
  await room.onMessage(tabs[0], JSON.stringify({ type: 'leave-lobby', gameNumber: 0 }));
  for (const tab of tabs) {
    assert.equal(tab.readyState, 3);
    assert.equal(tab.frames.at(-1).type, 'seat_released');
  }
  assert.equal((await view(guest.seatToken)).status, 404);
  const next = await (await post('join', { kind, name: 'B' })).json();
  assert.ok(next.seatToken);
  assert.notEqual(next.playerId, guest.playerId);
});

test('an end retry returns the confirmed view again if the first acknowledgement was lost', async () => {
  const { post, connect, room } = localRoom();
  const host = await (await post('create', { kind: 'couples', name: 'A', code: 'ABC234' })).json();
  const ws = await connect(host);
  await room.onMessage(ws, JSON.stringify({ type: 'end' }));
  const first = ws.frames.pop();
  assert.equal(first.view.screen, 'ended');
  await room.onMessage(ws, JSON.stringify({ type: 'end' }));
  assert.deepEqual(ws.frames.at(-1).view, first.view);
});

test('monitor cleanup cannot delete a regular room and its one-hour lifetime is unchanged', async () => {
  const { post, storage } = localRoom();
  const before = Date.now();
  await post('create', { kind: 'us', name: 'A', code: 'ABC234' });
  assert.equal((await post('probe-cleanup', {})).status, 404);
  assert.equal(storage.saved.code, 'ABC234');
  assert.ok(storage.deadline >= before + HOUR);
});

test('monitor rooms expire after one minute if the calling Worker is interrupted', async () => {
  const { post, storage, room } = localRoom();
  await post('create', { kind: 'us', name: 'Probe A', code: '@health' });
  assert.ok(storage.deadline <= Date.now() + 60_000);
  assert.ok(storage.deadline > Date.now());
  room.room.expiresAt = Date.now() - 1;
  await room.alarm();
  assert.equal(storage.saved, undefined);
  assert.equal(room.room, null);
});

test('a stale or unversioned socket cannot receive views or bind a current seat', async () => {
  const { room, post, connect, storage } = localRoom();
  const host = await (await post('create', { kind: 'us', name: 'A', code: 'ABC234' })).json();
  const before = structuredClone(storage.saved);
  for (const liveProtocol of [undefined, 4, '6', LIVE_PROTOCOL + 1]) {
    const stale = await connect({ ...host, liveProtocol });
    assert.equal(stale.readyState, 3);
    assert.equal(stale.frames.length, 1);
    assert.equal(stale.frames[0].type, 'room_gone');
    assert.equal(stale.frames[0].code, 'live_protocol_mismatch');
    assert.equal(room.sessions.size, 0);
    assert.deepEqual(storage.saved, before);
  }
  const current = await connect(host);
  assert.equal(current.frames[0].liveProtocol, LIVE_PROTOCOL);
  assert.equal(current.frames[0].view.you.name, 'A');
});

test('legacy rooms are frozen through reconnects and alarms until the original expiry', async t => {
  const now = Date.UTC(2026, 10, 1);
  t.mock.timers.enable({ apis: ['Date'], now });
  const initial = localRoom();
  const host = await (await initial.post('create', { kind: 'us', code: 'ABC234', name: 'A' })).json();
  await initial.post('join', { kind: 'us', name: 'B' });
  const old = structuredClone(initial.storage.saved);
  delete old.liveProtocol; // The production v4 format did not record a version.
  old.game = { mode: 'sync', category: 'solo', screen: 'sync-choose', picks: { [host.playerId]: 0 } };
  old.voiceKeys = ['voice/temporary'];
  const hibernating = {
    readyState: 1, frames: [],
    deserializeAttachment: () => ({ playerId: host.playerId }),
    send(data) { this.frames.push(JSON.parse(data)); },
    close() { this.readyState = 3; },
  };
  const legacy = localRoom(old, [hibernating]);
  await legacy.room.ready;
  assert.equal(hibernating.readyState, 3);
  assert.equal(hibernating.frames[0].code, 'live_protocol_mismatch');
  assert.deepEqual(legacy.storage.saved, old);
  assert.equal(legacy.storage.deadline, old.expiresAt);
  const current = await legacy.view(host.seatToken);
  assert.equal(current.status, 409);
  assert.equal((await current.json()).code, 'live_protocol_mismatch');
  assert.equal((await legacy.post('join', { kind: 'us', name: 'C' })).status, 409);
  const stale = await legacy.connect({ ...host, liveProtocol: 4 });
  const fresh = await legacy.connect(host);
  for (const ws of [stale, fresh]) {
    assert.equal(ws.readyState, 3);
    assert.equal(ws.frames[0].code, 'live_protocol_mismatch');
    await legacy.room.onMessage(ws, '{"type":"sync-next"}');
    await legacy.room.handleClose(ws);
  }
  t.mock.timers.tick(1000);
  await legacy.room.alarm();
  assert.deepEqual(legacy.storage.saved, old);
  assert.equal(legacy.storage.deadline, old.expiresAt);
  assert.deepEqual(legacy.deletedVoice, []);
  t.mock.timers.tick(old.expiresAt - Date.now());
  await legacy.room.alarm();
  assert.equal(legacy.storage.saved, undefined);
  assert.deepEqual(legacy.deletedVoice, ['voice/temporary']);
});

test('Live counts only saved turns, once, even if Workspace is unavailable or a skip is replayed', async () => {
  for (const code of ['ABC234', '@health']) {
    const { room, storage, post, connect } = localRoom();
    const attempts = [];
    const tasks = [];
    room.state.waitUntil = promise => tasks.push(promise);
    room.env.QUESTION_REPORTS = {
      async useQuestion(payload) {
        attempts.push({ payload, saved: storage.saved.game.screen });
        throw new Error('not available');
      },
    };
    const host = await connect(await (await post('create', { kind: 'couples', name: 'A', code })).json());
    const guest = await connect(await (await post('join', { kind: 'couples', name: 'B' })).json());
    const send = (ws, type, body) => room.onMessage(ws, JSON.stringify({ type, ...body }));
    const first = 'editorial-couples-fit-001';
    await send(guest, 'confirm-settings', { ready: true, version: 0 });
    await send(host, 'set-question', { questionId: first, version: 0 });
    assert.equal(room.room.game.screen, 'writing');
    const skip = { forQuestion: first, round: room.room.round };
    await send(host, 'skip-consultation', skip);
    await send(guest, 'skip-consultation', skip);
    const second = room.room.game.questionId;
    assert.notEqual(first, second);
    for (const ws of [host, guest]) await send(ws, 'submit-entry', { thought: 'private' });
    for (const ws of [host, guest, guest]) await send(ws, 'submit-prediction', { prediction: 'secret' });
    assert.equal(room.room.game.screen, 'revealed');
    await send(guest, 'skip-consultation', { forQuestion: second, round: room.room.round });
    await Promise.all(tasks);
    assert.deepEqual(attempts, code === '@health' ? [] : [
      { saved: 'writing', payload: { productId: 2, code: first, skipped: true } },
      { saved: 'revealed', payload: { productId: 2, code: second, skipped: false } },
    ]);
    const third = room.room.game.questionId;
    storage.put = async () => { throw new Error('store failed'); };
    await assert.rejects(send(host, 'skip-consultation', { forQuestion: third, round: room.room.round }), /store failed/);
    assert.equal(tasks.length, code === '@health' ? 0 : 2);
  }
});

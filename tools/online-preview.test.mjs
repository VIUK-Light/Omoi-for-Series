import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { Room } from '../src/index.js';

// Requests stay inside the Worker and each test owns one in-memory room.
const preview = 'https://v3-review.test';
const lan = 'http://192.168.1.5';
const request = (operation, body, origin = preview) => new Request(`${origin}/api/room/${operation}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const viewRequest = (roomId, seatToken) => new Request(`${preview}/api/room/view?roomId=${roomId}`, {
  headers: { Authorization: `Bearer ${seatToken}` },
});
const socket = roomId => new Request(`${preview}/ws/${roomId}`, { headers: { Upgrade: 'websocket' } });

function makeEnv() {
  const room = new Room({
    getWebSockets: () => [],
    storage: { async get() {}, async put() {}, async setAlarm() {} },
  }, {});
  return { ROOM: { idFromName: code => code, get: () => room } };
}

// Like Siteverify, each issued token has one action and can be used only once.
function mockTurnstile(t, tokens) {
  const issued = new Map(Object.entries(tokens));
  const checks = [];
  t.mock.method(globalThis, 'fetch', async (url, { body }) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(body.get('secret'), 'test-only');
    const token = body.get('response');
    checks.push(token);
    const result = issued.get(token);
    if (!issued.delete(token)) return Response.json({ success: false, 'error-codes': ['timeout-or-duplicate'] });
    return Response.json({ success: true, hostname: 'v3-review.test', ...result });
  });
  return checks;
}

for (const kind of ['us', 'couples']) {
  test(`${kind} creates a room with a host in one verification and uses a separate token for the guest`, async t => {
    const env = { ...makeEnv(), TURNSTILE_SECRET: 'test-only', TURNSTILE_HOSTNAMES: 'v3-review.test' };
    const checks = mockTurnstile(t, { host: { action: 'create-room' }, guest: { action: 'join-room' } });
    const category = kind === 'couples' ? 'quiz' : null;
    const created = await worker.fetch(request('create', { kind, category, name: ' A ', turnstileToken: 'host' }), env);
    assert.equal(created.status, 200);
    const { roomId, playerId, seatToken } = await created.json();
    assert.match(roomId, /^[A-Z2-9]{6}$/);
    assert.ok(playerId);
    assert.ok(seatToken);
    assert.notEqual(seatToken, playerId);
    const view = async token => {
      const response = await worker.fetch(viewRequest(roomId, token), env);
      assert.equal(response.status, 200);
      return (await response.json()).view;
    };
    const host = await view(seatToken);
    assert.equal(host.you.host, true);
    assert.equal(host.you.name, 'A');
    assert.equal(host.players.length, 1);
    if (kind === 'couples') assert.equal(host.quizSelected, true);
    else assert.equal(host.category, null);
    assert.deepEqual(checks, ['host']);

    const joined = await worker.fetch(request('join', { roomId, name: 'B', turnstileToken: 'guest' }), env);
    assert.equal(joined.status, 200);
    const guestSeat = await joined.json();
    assert.notEqual(guestSeat.seatToken, seatToken);
    const guest = await view(guestSeat.seatToken);
    for (const token of [seatToken, guestSeat.seatToken]) {
      assert.ok(!JSON.stringify([guest, await view(seatToken)]).includes(token));
    }
    assert.equal((await worker.fetch(viewRequest(roomId, playerId), env)).status, 404);
    const noBearer = new Request(`${preview}/api/room/view?roomId=${roomId}&playerId=${playerId}`);
    assert.equal((await worker.fetch(noBearer, env)).status, 404);
    assert.equal(guest.you.host, false);
    assert.deepEqual(guest.players.map(player => player.name), ['A', 'B']);
    assert.deepEqual(checks, ['host', 'guest']);
    const replay = await worker.fetch(request('join', { roomId, name: 'B', turnstileToken: 'guest' }), env);
    assert.equal(replay.status, 403);
  });

  test(`${kind} validates the creator before saving the new room`, async () => {
    const env = makeEnv();
    for (const name of ['', null, ' '.repeat(5), 'a'.repeat(17)]) {
      const invalid = await worker.fetch(request('create', { kind, name }), env);
      assert.equal(invalid.status, 400);
    }
    const created = await worker.fetch(request('create', { kind, name: 'A' }), env);
    assert.equal(created.status, 200);
  });

  test(`${kind} still supports two-step creation, joining and reconnects for clients omitting the creator name`, async () => {
    const env = makeEnv();
    const created = await worker.fetch(request('create', { kind }), env);
    assert.equal(created.status, 200);
    const data = await created.json();
    assert.deepEqual(Object.keys(data), ['roomId']);
    const { roomId } = data;
    assert.match(roomId, /^[A-Z2-9]{6}$/);
    const players = new Set();
    for (const name of ['A', 'B']) {
      const joined = await worker.fetch(request('join', { roomId, name }), env);
      assert.equal(joined.status, 200);
      const { playerId, seatToken } = await joined.json();
      players.add(playerId);
      const reconnect = await worker.fetch(viewRequest(roomId, seatToken), env);
      assert.equal(reconnect.status, 200);
      assert.equal((await reconnect.json()).view.you.name, name);
    }
    assert.equal(players.size, 2);
  });
}

test('Turnstile verifies each action even without a configured hostname allowlist', async t => {
  const env = { ...makeEnv(), TURNSTILE_SECRET: 'test-only' };
  const checks = mockTurnstile(t, {
    wrongCreate: { action: 'join-room' }, wrongJoin: { action: 'create-room' }, missingAction: {},
  });
  for (const [operation, turnstileToken] of [['create', 'wrongCreate'], ['join', 'wrongJoin'], ['create', 'missingAction']]) {
    const response = await worker.fetch(request(operation, { roomId: 'ABCDEF', name: 'A', turnstileToken }), env);
    assert.equal(response.status, 403);
  }
  assert.deepEqual(checks, ['wrongCreate', 'wrongJoin', 'missingAction']);
});

test('Turnstile checks the configured hostname and accepts dummy test-key responses', async t => {
  const env = { ...makeEnv(), TURNSTILE_SECRET: 'test-only', TURNSTILE_HOSTNAMES: 'v3-review.test' };
  mockTurnstile(t, {
    other: { hostname: 'other.test', action: 'create-room' },
    dummy: { hostname: 'example.test', metadata: { result_with_testing_key: true } },
  });
  const create = turnstileToken => worker.fetch(request('create', { name: 'A', turnstileToken }), env);
  assert.equal((await create('other')).status, 403);
  assert.equal((await create('dummy')).status, 200);
});

test('the Worker forwards preview socket upgrades to the room', async () => {
  const upgrade = socket('ABCDEF');
  const forwarded = new Response();
  const env = { ROOM: { idFromName: code => code, get: code => ({
    fetch(request) {
      assert.equal(code, 'ABCDEF');
      assert.equal(request, upgrade);
      return forwarded;
    },
  }) } };
  assert.equal(await worker.fetch(upgrade, env), forwarded);
});

test('Adults Live still checks the local network on create, join, reconnect and socket upgrades', async () => {
  const env = makeEnv();
  const kind = 'adults';
  const creator = { kind, name: 'A' };
  assert.equal((await worker.fetch(request('create', creator), env)).status, 403);
  const created = await worker.fetch(request('create', creator, lan), env);
  assert.equal(created.status, 200);
  const { roomId, playerId } = await created.json();
  const join = { kind, roomId, name: 'B' };
  assert.equal((await worker.fetch(request('join', join), env)).status, 403);
  assert.equal((await worker.fetch(request('join', { roomId, name: 'B' }), env)).status, 403);
  assert.equal((await worker.fetch(request('join', join, lan), env)).status, 200);
  const view = origin => new Request(`${origin}/api/room/view?roomId=${roomId}`, {
    headers: { Authorization: `Bearer ${playerId}` },
  });
  assert.equal((await worker.fetch(view(lan), env)).status, 200);
  assert.equal((await worker.fetch(view(preview), env)).status, 403);
  assert.equal((await worker.fetch(socket(roomId), env)).status, 403);
});

test('a configured Turnstile check still rejects missing tokens on preview hosts', async () => {
  const env = { TURNSTILE_SECRET: 'test-only', TURNSTILE_HOSTNAMES: 'v3-review.test' };
  for (const operation of ['create', 'join']) {
    const response = await worker.fetch(request(operation, { roomId: 'ABCDEF', name: 'A' }), env);
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error, 'bot check failed');
  }
});

test('a waking Us room rebuilds presence from sockets and keeps a seat online until its last tab closes', async () => {
  const saved = {
    code: 'ABC234', gameNumber: 1, expiresAt: Date.now() + 60_000,
    seatTokens: { p1: 'seat-a', p2: 'seat-b', p3: 'seat-c' }, hostId: 'p1', category: null,
    players: [
      { id: 'p1', name: 'A', online: true },
      { id: 'p2', name: 'B', online: false },
      { id: 'p3', name: 'C', online: true },
    ],
  };
  const socketFor = playerId => ({
    readyState: 1, deserializeAttachment: () => ({ playerId }),
    send(data) { this.latest = JSON.parse(data).view; },
  });
  const b = socketFor('p2'), anotherB = socketFor('p2'), c = socketFor('p3');
  const room = new Room({
    getWebSockets: () => [b, anotherB, c],
    storage: { async get() { return structuredClone(saved); }, async put() {}, async setAlarm() {} },
  }, {});
  await room.ready;
  room.pushViews();
  assert.deepEqual(b.latest.players.map(p => p.online), [false, true, true]);
  assert.equal(b.latest.canRecover, true);
  assert.equal(c.latest.canRecover, false);
  await room.webSocketClose(b);
  assert.equal(room.room.players[1].online, true);
  await room.webSocketError(anotherB);
  assert.equal(c.latest.canRecover, true);
  await room.webSocketMessage(c, JSON.stringify({ type: 'recover-room', gameNumber: 1, absent: ['p1', 'p2'] }));
  assert.deepEqual(room.room.seatTokens, { p3: 'seat-c' });
  assert.equal(c.latest.you.host, true);
  assert.deepEqual(c.latest.players.map(p => p.id), ['p3']);
});

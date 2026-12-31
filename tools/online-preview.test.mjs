import { LIVE_PROTOCOL } from '../shared/live-spec.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { Room } from '../src/index.js';
import { liveApiBase } from '../shared/live-api.mjs';

// Requests stay inside the Worker and each test owns one in-memory room.
const preview = 'https://v3-review.test';
const request = (operation, body, origin = preview) => new Request(`${origin}/api/room/${operation}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ liveProtocol: LIVE_PROTOCOL, ...body }),
});
const viewRequest = (roomId, seatToken, origin = preview) => new Request(`${origin}/api/room/view?roomId=${roomId}&liveProtocol=${LIVE_PROTOCOL}`, {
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
    const noBearer = new Request(`${preview}/api/room/view?roomId=${roomId}&liveProtocol=${LIVE_PROTOCOL}&playerId=${playerId}`);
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
    assert.deepEqual(Object.keys(data), ['roomId', 'liveProtocol']);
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

test('Adults Live verifies official-site participants and keeps reconnect credentials private', async t => {
  const page = new URL('https://omoi-for.viuk-light.org/adults/');
  const api = liveApiBase({ page });
  const hostname = page.hostname;
  const env = {
    ...makeEnv(), ENVIRONMENT: 'production', TURNSTILE_HOSTNAMES: hostname,
    TURNSTILE_SECRET: 'test-only', TURNSTILE_SITE_KEY: 'test-site',
  };
  const checks = mockTurnstile(t, {
    host: { hostname, action: 'create-room' }, guest: { hostname, action: 'join-room' },
    other: { hostname, action: 'join-room' }, legacy: { hostname, action: 'join-room' },
  });
  const send = (req, origin = page.origin) => {
    req.headers.set('Origin', origin);
    return worker.fetch(req, env);
  };
  const kind = 'adults';
  const create = () => request('create', { kind, name: 'A', turnstileToken: 'host' }, api);
  assert.equal((await send(create(), preview)).status, 403);
  const created = await send(create());
  assert.equal(created.status, 200);
  const { roomId, playerId } = await created.json();
  const join = (series, turnstileToken) => send(request('join', { kind: series, roomId, name: 'B', turnstileToken }, api));
  assert.equal((await join(kind, 'host')).status, 403);
  assert.equal((await join('couples', 'other')).status, 409);
  assert.equal((await join(undefined, 'legacy')).status, 409);
  const joined = await join(kind, 'guest');
  assert.equal(joined.status, 200);
  assert.deepEqual(checks, ['host', 'host', 'other', 'legacy', 'guest']);
  const { playerId: guestId } = await joined.json();
  assert.notEqual(guestId, playerId);
  assert.equal((await send(viewRequest(roomId, 'invalid', api))).status, 404);
  for (const [id, name, partner] of [[playerId, 'A', 'B'], [guestId, 'B', 'A']]) {
    const response = await send(viewRequest(roomId, id, api));
    assert.equal(response.status, 200);
    const { view } = await response.json();
    assert.deepEqual([view.kind, view.you.name, view.partner.name], [kind, name, partner]);
    for (const token of [playerId, guestId]) assert.ok(!JSON.stringify(view).includes(token));
  }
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
    code: 'ABC234', liveProtocol: LIVE_PROTOCOL, gameNumber: 1, expiresAt: Date.now() + 60_000,
    seatTokens: { p1: 'seat-a', p2: 'seat-b', p3: 'seat-c' }, hostId: 'p1', category: null,
    players: [
      { id: 'p1', name: 'A', online: true },
      { id: 'p2', name: 'B', online: false },
      { id: 'p3', name: 'C', online: true },
    ],
  };
  const socketFor = playerId => ({
    readyState: 1, deserializeAttachment: () => ({ playerId, liveProtocol: LIVE_PROTOCOL }),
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

test('a stale client is rejected before verification, room lookup, or creation', async () => {
  const env = {
    TURNSTILE_SECRET: 'must-not-be-used',
    ROOM: { idFromName() { throw Error('stale request must not access a room'); } },
  };
  for (const liveProtocol of [undefined, 4, '6', LIVE_PROTOCOL + 1]) {
    for (const op of ['create', 'join']) {
      const response = await worker.fetch(request(op, { roomId: 'ABC234', name: 'A', liveProtocol }), env);
      assert.equal(response.status, 409);
      assert.equal((await response.json()).code, 'live_protocol_mismatch');
    }
  }
  const response = await worker.fetch(new Request(preview + '/api/room/view?roomId=ABC234'), env);
  assert.equal(response.status, 409);
  assert.equal((await response.json()).code, 'live_protocol_mismatch');
});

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
const socket = roomId => new Request(`${preview}/ws/${roomId}`, { headers: { Upgrade: 'websocket' } });

function makeEnv() {
  const room = new Room({
    getWebSockets: () => [],
    storage: { async get() {}, async put() {}, async setAlarm() {} },
  }, {});
  return { ROOM: { idFromName: code => code, get: () => room } };
}

for (const kind of ['us', 'couples']) {
  test(`${kind} supports room creation, joining and reconnects outside localhost and LAN`, async () => {
    const env = makeEnv();
    const created = await worker.fetch(request('create', { kind }), env);
    assert.equal(created.status, 200);
    const { roomId } = await created.json();
    assert.match(roomId, /^[A-Z2-9]{6}$/);
    const players = new Set();
    for (const name of ['A', 'B']) {
      const joined = await worker.fetch(request('join', { roomId, name }), env);
      assert.equal(joined.status, 200);
      const { playerId } = await joined.json();
      players.add(playerId);
      const reconnect = await worker.fetch(new Request(`${preview}/api/room/view?roomId=${roomId}&playerId=${playerId}`), env);
      assert.equal(reconnect.status, 200);
      assert.equal((await reconnect.json()).view.you.name, name);
    }
    assert.equal(players.size, 2);
  });
}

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

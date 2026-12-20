import test from 'node:test';
import assert from 'node:assert/strict';
import { createOnlineSocket, fetchOnlineView } from '../shared/online-socket.mjs';

test('Live stays connected across answered heartbeats and reconnects after a missed pong', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  const original = globalThis.WebSocket;
  const sockets = [], events = [];
  globalThis.WebSocket = class {
    readyState = 1;
    sent = [];
    constructor(url) { this.url = url; sockets.push(this); }
    send(payload) { this.sent.push(JSON.parse(payload)); }
    close() { this.readyState = 3; this.onclose(); }
  };
  const client = createOnlineSocket({
    apiBase: 'http://localhost', roomId: 'ABC123', playerId: 'p1', seatToken: 'private',
    onMessage: msg => events.push(msg.type), onStatus: s => events.push(s.lost ? 'lost' : 'restored'),
  });
  t.after(() => {
    client.close();
    globalThis.WebSocket = original;
  });
  client.connect();
  const first = sockets[0];
  first.onopen();
  const auth = { type: 'auth', playerId: 'p1', seatToken: 'private' };
  assert.equal(first.url, 'ws://localhost/ws/ABC123');
  assert.deepEqual(first.sent, [auth]);
  for (let i = 0; i < 5; i++) {
    t.mock.timers.tick(8000);
    assert.equal(first.readyState, 1);
    assert.deepEqual(first.sent[i + 1], { type: 'ping' });
    first.onmessage({ data: '{"type":"pong"}' });
  }
  first.onmessage({ data: '{"type":"view"}' });
  assert.deepEqual(events, ['view']);
  t.mock.timers.tick(8000);
  t.mock.timers.tick(8000);
  assert.deepEqual(events, ['view', 'lost']);
  client.send({ type: 'quiz-guess', index: 0 });
  t.mock.timers.tick(1000);
  sockets[1].onopen();
  assert.deepEqual(sockets[1].sent, [auth, { type: 'quiz-guess', index: 0 }]);
  assert.deepEqual(events, ['view', 'lost', 'restored']);
  sockets[1].onmessage({ data: '{"type":"room_gone"}' });
  t.mock.timers.tick(30000);
  assert.equal(sockets.length, 2);
  assert.equal(sockets[1].readyState, 3);
  assert.deepEqual(events, ['view', 'lost', 'restored', 'room_gone']);
});

test('a Live view uses only the private bearer credential and never puts it in the URL', async t => {
  const request = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/room/view?roomId=ABC234');
    assert.equal(options.headers.Authorization, 'Bearer private');
    assert.equal(options.cache, 'no-store');
    return Response.json({ view: { screen: 'waiting' } });
  });
  const seat = { roomId: 'ABC234', playerId: 'p1' };
  assert.equal(await fetchOnlineView(seat), null);
  assert.equal(request.mock.callCount(), 0);
  assert.deepEqual(await fetchOnlineView({ ...seat, seatToken: 'private' }), { screen: 'waiting' });
});

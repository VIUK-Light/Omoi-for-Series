import { LIVE_PROTOCOL } from '../shared/live-spec.mjs';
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
  const auth = { type: 'auth', playerId: 'p1', seatToken: 'private', liveProtocol: LIVE_PROTOCOL };
  assert.equal(first.url, 'ws://localhost/ws/ABC123');
  assert.deepEqual(first.sent, [auth]);
  for (let i = 0; i < 5; i++) {
    t.mock.timers.tick(8000);
    assert.equal(first.readyState, 1);
    assert.deepEqual(first.sent[i + 1], { type: 'ping' });
    first.onmessage({ data: '{"type":"pong"}' });
  }
  first.onmessage({ data: JSON.stringify({ type:'view', liveProtocol: LIVE_PROTOCOL }) });
  assert.deepEqual(events, ['view']);
  t.mock.timers.tick(8000);
  t.mock.timers.tick(8000);
  assert.deepEqual(events, ['view', 'lost']);
  client.send({ type: 'quiz-guess', index: 0 });
  t.mock.timers.tick(1000);
  sockets[1].onopen();
  assert.deepEqual(sockets[1].sent, [auth]);
  sockets[1].onmessage({ data: JSON.stringify({ type:'view', liveProtocol: LIVE_PROTOCOL }) });
  assert.deepEqual(sockets[1].sent, [auth, { type: 'quiz-guess', index: 0 }]);
  assert.deepEqual(events, ['view', 'lost', 'restored', 'view']);
  sockets[1].onmessage({ data: '{"type":"room_gone"}' });
  t.mock.timers.tick(30000);
  assert.equal(sockets.length, 2);
  assert.equal(sockets[1].readyState, 3);
  assert.deepEqual(events, ['view', 'lost', 'restored', 'view', 'room_gone']);
});

test('a Live view uses only the private bearer credential and never puts it in the URL', async t => {
  const request = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, `/api/room/view?roomId=ABC234&liveProtocol=${LIVE_PROTOCOL}`);
    assert.equal(options.headers.Authorization, 'Bearer private');
    assert.equal(options.cache, 'no-store');
    return Response.json({ liveProtocol: LIVE_PROTOCOL, view: { screen: 'waiting' } });
  });
  const seat = { roomId: 'ABC234', playerId: 'p1' };
  assert.equal(await fetchOnlineView(seat), null);
  assert.equal(request.mock.callCount(), 0);
  assert.deepEqual(await fetchOnlineView({ ...seat, seatToken: 'private' }), { screen: 'waiting' });
});

test('a rolled-back server cannot flush a pending game action or render an old view', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  const sockets = [], received = [];
  const original = globalThis.WebSocket;
  globalThis.WebSocket = class {
    readyState = 1;
    sent = [];
    constructor() { sockets.push(this); }
    send(data) { this.sent.push(JSON.parse(data)); }
    close() { this.readyState = 3; this.onclose(); }
  };
  t.after(() => { globalThis.WebSocket = original; });
  const socket = createOnlineSocket({ roomId:'ABC234', apiBase:'http://localhost', playerId:'p1', seatToken:'secret',
    onMessage: msg => received.push(msg) });
  socket.connect();
  socket.send({ type:'sync-submit', choice:0 });
  const stale = sockets[0];
  stale.onopen();
  assert.equal(stale.sent.length, 1);
  stale.onmessage({ data: JSON.stringify({ type:'view', view:{ screen:'sync-choose' } }) });
  assert.equal(received.length, 1);
  assert.equal(received[0].type, 'room_gone');
  assert.equal(received[0].code, 'live_protocol_mismatch');
  assert.equal(stale.sent.length, 1);
  t.mock.timers.tick(30000);
  assert.equal(sockets.length, 1);
});

test('a rolled-back HTTP view and a legacy room both require an update, never a retry of the incompatible view', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ view:{ screen:'waiting' } }));
  const seat = { roomId:'ABC234', seatToken:'private' };
  await assert.rejects(fetchOnlineView(seat), { name:'LiveVersionError' });
  mock.mock.mockImplementation(async () => Response.json({ code:'live_protocol_mismatch', error:'旧版のルームです。' }, { status:409 }));
  await assert.rejects(fetchOnlineView(seat), { name:'LiveVersionError', message:'旧版のルームです。' });
});

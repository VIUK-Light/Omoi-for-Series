import test from 'node:test';
import assert from 'node:assert/strict';
import { createOnlineSocket } from '../shared/online-socket.mjs';

test('Live stays connected across answered heartbeats and reconnects after a missed pong', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  const original = globalThis.WebSocket;
  const sockets = [], events = [];
  globalThis.WebSocket = class {
    readyState = 1;
    sent = [];
    constructor() { sockets.push(this); }
    send(payload) { this.sent.push(JSON.parse(payload).type); }
    close() { this.readyState = 3; this.onclose(); }
  };
  const client = createOnlineSocket({
    apiBase: 'http://localhost', roomId: 'ABC123', playerId: 'p1',
    onMessage: msg => events.push(msg.type), onStatus: s => events.push(s.lost ? 'lost' : 'restored'),
  });
  t.after(() => {
    client.close();
    globalThis.WebSocket = original;
  });
  client.connect();
  const first = sockets[0];
  first.onopen();
  for (let i = 0; i < 5; i++) {
    t.mock.timers.tick(8000);
    assert.equal(first.readyState, 1);
    assert.equal(first.sent[i + 1], 'ping');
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
  assert.deepEqual(sockets[1].sent, ['auth', 'quiz-guess']);
  assert.deepEqual(events, ['view', 'lost', 'restored']);
});

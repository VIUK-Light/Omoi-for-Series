import { LIVE_PROTOCOL } from '../shared/live-spec.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { probeRoom } from '../src/probe.mjs';

for (const failure of ['join', 'connect', 'sync', 'cleanup']) {
  test('probe isolates and cleans both seats on ' + failure + ' failure', async () => {
    const id = Symbol('fresh');
    let cleanup = 0, closed = 0, attempts = 0;
    const sockets = [];
    const result = await probeRoom({
      newUniqueId() { return id; },
      get(target) {
        assert.equal(target, id);
        return { async fetch(url, init) {
          const path = new URL(url).pathname;
          if (path === '/internal/probe-cleanup') {
            cleanup++;
            if (failure === 'cleanup') throw Error('unavailable');
            return Response.json({ deleted: true });
          }
          const seat = () => ({ playerId: 'seat' + attempts++, seatToken: 'private' });
          if (path === '/internal/create') return Response.json({ roomId: '@health', ...seat() });
          if (path === '/internal/join') {
            if (failure === 'join' || failure === 'cleanup') throw Error('sensitive data never returned');
            return Response.json(seat());
          }
          assert.equal(path, '/ws/');
          assert.equal(init.headers.Upgrade, 'websocket');
          const socket = new EventTarget();
          sockets.push(socket);
          socket.accept = () => {};
          socket.close = () => closed++;
          socket.send = raw => {
            const { type } = JSON.parse(raw);
            if (failure === 'connect') return;
            sockets.forEach((peer, i) => {
              const view = {
                you: { online:true, name:i ? 'Probe B' : 'Probe A' },
                players: [{ online:true }, { online:true }],
                screen: type === 'set-question' ? 'writing' : 'waiting',
                settings: { intensity:'lite', exclude:false, version:0, confirmed:type !== 'auth' },
                questionId: i ? 'wrong' : 'health-check',
              };
              peer.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({type:'view', liveProtocol: LIVE_PROTOCOL, view}) }));
            });
          };
          return { status:101, webSocket:socket };
        } };
      },
    }, 'couples', 100);
    assert.deepEqual(result, { kind:'couples', issue:failure });
    assert.equal(cleanup, 1);
    assert.equal(closed, sockets.length);
  });
}

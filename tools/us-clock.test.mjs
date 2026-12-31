import { LIVE_PROTOCOL } from '../shared/live-spec.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../src/index.js';
import { createRoom, joinRoom, handleMessage, viewFor } from '../src/online-game.mjs';
import { advance, clockPoints, clockTargets, COUNTDOWN_MS, deal, press, rewindClock, ring, ringsAt, startClock, syncView } from '../shared/us-sync-round.mjs';

const players = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), name: '参加者' + (i + 1) }));
const T = 1_000_000;
function running(n = 3) {
  const game = deal('clock', players(n));
  assert.ok(startClock(game, T));
  return game;
}
// Taps so many milliseconds before the bell.
const before = (game, id, ms) => press(game, id, ringsAt(game) - ms);

test('points depend only on the time left before the bell', () => {
  const cases = [[1, 3], [2000, 3], [2001, 2], [5000, 2], [5001, 1], [10_000, 1], [10_001, 0], [19_000, 0]];
  for (const [ms, points] of cases) {
    const game = running(2);
    assert.ok(before(game, 'p1', ms));
    assert.ok(before(game, 'p2', ms));
    assert.equal(game.screen, 'sync-reveal');
    assert.deepEqual(game.totals, { p1: points, p2: points }, `${ms}ms`);
  }
  assert.equal(clockPoints(undefined), 0);
});

test('the bell ends the round, and a tap at or after it scores nothing', () => {
  for (const late of [0, 1, 60_000]) {
    const game = running(3);
    assert.ok(before(game, 'p1', 1000));
    assert.equal(ring(game, ringsAt(game) - 1), false);
    assert.ok(press(game, 'p2', ringsAt(game) + late));
    assert.equal(game.screen, 'sync-reveal');
    assert.deepEqual(game.totals, { p1: 3, p2: 0, p3: 0 });
    assert.deepEqual(Object.keys(game.pressed), ['p1']);
    assert.equal(press(game, 'p3', T), false);
    assert.equal(ring(game, T + 999_999), false);
  }
});

test('nobody can tap twice, during the countdown, or from outside the match', () => {
  const game = deal('clock', players(3));
  assert.equal(press(game, 'p1', T), false);
  assert.ok(startClock(game, T));
  assert.equal(startClock(game, T), false);
  assert.equal(press(game, 'p1', T + COUNTDOWN_MS - 1), false);
  assert.ok(press(game, 'p1', T + COUNTDOWN_MS));
  assert.equal(before(game, 'p1', 1000), false);
  assert.equal(before(game, 'p9', 1000), false);
  assert.equal(advance(game), false);
});

test('a match has five prompts and five different targets that leave time to talk', () => {
  assert.deepEqual(clockTargets(2), [20, 25, 30, 35, 40, 45]);
  assert.deepEqual(clockTargets(4), [20, 25, 30, 35, 40, 45]);
  assert.deepEqual(clockTargets(5), [25, 30, 35, 40, 45, 50]);
  assert.deepEqual(clockTargets(6), [30, 35, 40, 45, 50, 55]);
  for (const n of [2, 3, 4, 5, 6]) {
    const game = deal('clock', players(n));
    const prompts = new Set();
    const targets = new Set();
    for (let round = 0; round < 5; round++) {
      prompts.add(game.card.prompt);
      targets.add(game.target);
      assert.ok(clockTargets(n).includes(game.target));
      assert.ok(startClock(game, T));
      assert.ok(ring(game, ringsAt(game)));
      assert.ok(advance(game));
    }
    assert.equal(game.screen, 'sync-results');
    assert.equal(prompts.size, 5);
    assert.equal(targets.size, 5);
  }
});

test('starting over clears the taps but keeps the prompt, target and score', () => {
  const game = running(2);
  before(game, 'p1', 1000);
  const { card, target } = game;
  rewindClock(game);
  assert.equal(game.screen, 'clock-ready');
  assert.equal(ringsAt(game), null);
  assert.deepEqual([game.card, game.target, game.pressed, game.totals], [card, target, {}, { p1: 0, p2: 0 }]);
});

test('views show who tapped, but no time until the round is over', () => {
  const game = running(3);
  assert.equal(syncView(game, 'p1', T + 1000).startsIn, 2000);
  before(game, 'p1', 4321);
  const now = ringsAt(game) - 4000;
  const hidden = syncView(game, 'p2', now);
  assert.deepEqual(hidden.pressedIds, ['p1']);
  assert.equal(hidden.pressed, null);
  assert.equal(hidden.startsIn, 0);
  assert.equal(hidden.startsAt, undefined);
  assert.ok(!JSON.stringify(hidden).includes('44'));
  ring(game, ringsAt(game));
  assert.deepEqual(syncView(game, 'p2').pressed, { p1: 44 });
});

function lobby(n) {
  const room = createRoom({ code: 'ABC234', category: 'clock' });
  for (let i = 1; i <= n; i++) joinRoom(room, '参加者' + i);
  for (const player of room.players) player.online = true;
  return room;
}
function send(room, type, id = 'p1', now = T, extra = {}) {
  const { turnIndex, match } = room.game ?? {};
  return handleMessage(room, id, { type, turnIndex, match, ...extra }, [], Math.random, now);
}

test('only the host starts the clock, and any late message settles the bell', () => {
  const room = lobby(3);
  assert.equal(send(room, 'sync-start', 'p2').changed, false);
  assert.ok(send(room, 'sync-start').changed);
  assert.equal(send(room, 'sync-clock', 'p2').changed, false);
  assert.ok(send(room, 'sync-clock').changed);
  assert.equal(send(room, 'sync-ring', 'p2', T + 5000).changed, false);
  const due = ringsAt(room.game);
  assert.ok(send(room, 'sync-press', 'p2', due - 500).changed);
  const late = send(room, 'sync-ring', 'p3', due + 1500);
  assert.ok(late.changed);
  assert.match(late.announce, /鐘/);
  assert.deepEqual(room.game.totals, { p1: 0, p2: 3, p3: 0 });
  assert.equal(viewFor(room, 'p3', []).pressed.p2, 5);
  assert.equal(send(room, 'sync-next', 'p2').changed, false);
  assert.ok(send(room, 'sync-next').changed);
  assert.equal(room.game.screen, 'clock-ready');
});

test('a round starts over when somebody leaves while the clock is running', () => {
  const room = lobby(3);
  send(room, 'sync-start');
  send(room, 'sync-clock');
  send(room, 'sync-press', 'p1', T + 8000);
  room.players[2].online = false;
  assert.ok(send(room, 'recover-room', 'p1', T + 9000, { absent: ['p3'], gameNumber: room.gameNumber }).changed);
  assert.equal(room.game.screen, 'clock-ready');
  assert.deepEqual(room.game.pressed, {});
  assert.deepEqual(Object.keys(room.game.totals), ['p1', 'p2']);
  // With one person left there is nobody to talk to.
  room.players[1].online = false;
  assert.ok(send(room, 'recover-room', 'p1', T, { absent: ['p2'], gameNumber: room.gameNumber }).changed);
  assert.equal(room.game, null);
});

test('the room alarm rings the bell, survives a restart, and still expires the room', async t => {
  let now = T;
  t.mock.method(Date, 'now', () => now);
  const HOUR = 60 * 60 * 1000;
  const build = saved => {
    const sockets = [];
    const storage = {
      saved,
      async get() { return structuredClone(this.saved); },
      async put(_, value) { this.saved = structuredClone(value); },
      async setAlarm(when) { this.deadline = when; },
      async deleteAll() { this.saved = undefined; },
    };
    const room = new Room({ storage, getWebSockets: () => sockets }, {});
    const post = async (op, body) => (await room.fetch(new Request(`https://example.com/internal/${op}`, { method: 'POST', body: JSON.stringify(body) }))).json();
    const connect = async seat => {
      const ws = {
        frames: [], readyState: 1,
        serializeAttachment(value) { this.attachment = value; },
        deserializeAttachment() { return this.attachment; },
        send(text) { this.frames.push(JSON.parse(text)); },
        close() { this.readyState = 3; },
        say(type, extra = {}) {
          const { turnIndex, match, gameNumber } = this.frames.findLast(f => f.view).view;
          return room.onMessage(this, JSON.stringify({ type, turnIndex, match, gameNumber, ...extra }));
        },
      };
      sockets.push(ws);
      await room.onMessage(ws, JSON.stringify({ type: 'auth', liveProtocol: LIVE_PROTOCOL, ...seat }));
      return ws;
    };
    return { room, storage, post, connect };
  };
  const first = build();
  const a = await first.post('create', { kind: 'us', name: 'A', code: 'ABC234' });
  const b = await first.post('join', { kind: 'us', name: 'B' });
  const host = await first.connect(a);
  await first.connect(b);
  await host.say('select-game', { category: 'clock' });
  await host.say('sync-start');
  assert.equal(first.storage.deadline, now + HOUR);
  await host.say('sync-clock');
  const due = ringsAt(first.room.room.game);
  const expires = now + HOUR;
  assert.equal(first.storage.deadline, due);
  now += 10_000;
  await host.say('sync-press');
  assert.equal(first.storage.deadline, due);

  // The object restarts in the middle of the round, and the alarm comes early once.
  const next = build(first.storage.saved);
  const guest = await next.connect(b);
  assert.deepEqual(guest.frames.at(-1).view.pressedIds, ['p1']);
  now = due - 1;
  await next.room.alarm();
  assert.equal(next.room.room.game.screen, 'clock-run');
  assert.equal(next.storage.deadline, due);
  now = due;
  await next.room.alarm();
  const { view, announce } = guest.frames.at(-1);
  assert.equal(view.screen, 'sync-reveal');
  assert.match(announce, /鐘/);
  assert.equal(next.storage.saved.game.screen, 'sync-reveal');
  // Only the tap extended the room. The bell did not.
  assert.equal(next.storage.deadline, expires + 10_000);
  now = expires + 10_000;
  await next.room.alarm();
  assert.equal(next.storage.saved, undefined);
  assert.equal(guest.readyState, 3);
});

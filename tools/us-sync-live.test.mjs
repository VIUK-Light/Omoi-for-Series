import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, joinRoom, handleMessage, viewFor } from '../src/online-game.mjs';

function lobby(category, n) {
  const room = createRoom({ code: 'ABC234', category });
  for (let i = 1; i <= n; i++) joinRoom(room, '参加者' + i);
  return room;
}
const view = (room, id = 'p1') => viewFor(room, id, []);
function send(room, type, id = 'p1', extra = {}) {
  const { turnIndex, match } = room.game ?? {};
  return handleMessage(room, id, { type, turnIndex, match, ...extra }, [], () => 0.42).changed;
}
const pick = (room, id, choice) => send(room, 'sync-submit', id, { choice });

test('the selected category belongs to the room, and only its host can start', () => {
  assert.equal(send(lobby('predict', 2), 'sync-start'), false);
  assert.equal(send(lobby('solo', 1), 'sync-start'), false);
  const room = lobby('split', 3);
  assert.equal(view(room, 'p2').category, 'split');
  assert.equal(send(room, 'start', 'p1', { audience: 'everyone', rounds: 1 }), false);
  assert.equal(send(room, 'sync-start', 'p2'), false);
  assert.equal(send(room, 'sync-start'), true);
  assert.equal(send(room, 'sync-start'), false);
  assert.throws(() => joinRoom(room, '追加'), /すでに/);
});

test('an unselected room waits for its host to choose a game in the lobby', () => {
  const room = lobby(null, 2);
  assert.equal(view(room).category, null);
  assert.equal(view(room).gameNumber, 0);
  assert.equal(send(room, 'start', 'p1', { audience: 'everyone', rounds: 1 }), false);
  assert.equal(send(room, 'sync-start'), false);
  assert.equal(send(room, 'select-game', 'p2', { category: 'solo' }), false);
  assert.equal(send(room, 'select-game', 'p1', { category: 'unknown' }), false);
  for (const category of ['predict', null, 'solo']) {
    assert.equal(send(room, 'select-game', 'p1', { category }), true);
    assert.equal(view(room, 'p2').category, category);
  }
  assert.equal(send(room, 'sync-start'), true);
  assert.equal(view(room).gameNumber, 1);
  assert.equal(send(room, 'select-game', 'p1', { category: 'split' }), false);
  assert.equal(send(room, 'lobby'), false);
});

test('switching from solo to split keeps the players but discards picks and rejects stale messages', () => {
  let room = lobby('solo', 2);
  room.players.forEach(player => { player.online = true; });
  const { players } = view(room);
  send(room, 'sync-start');
  send(room, 'sync-finish');
  send(room, 'sync-again');
  const { match, gameNumber } = view(room);
  assert.equal(gameNumber, 2);
  assert.equal(pick(room, 'p2', 1), true);
  send(room, 'sync-finish');
  assert.equal(send(room, 'lobby', 'p2'), false);
  assert.equal(send(room, 'lobby'), true);
  assert.equal(room.game, null);
  assert.equal(view(room, 'p2').category, null);
  assert.equal(view(room).screen, 'lobby');
  assert.equal(view(room).picks, undefined);
  room = JSON.parse(JSON.stringify(room));
  send(room, 'select-game', 'p1', { category: 'split' });
  assert.equal(send(room, 'sync-start'), true);
  const next = view(room, 'p2');
  assert.deepEqual(next.players, players);
  assert.equal(next.category, 'split');
  assert.equal(next.gameNumber, gameNumber + 1);
  assert.ok(next.match > match);
  assert.equal(send(room, 'sync-finish', 'p1', { gameNumber }), false);
  assert.equal(send(room, 'sync-submit', 'p2', { match, choice: 1 }), false);
  assert.deepEqual(view(room).submittedIds, []);
  assert.equal(pick(room, 'p2', 0), true);
  assert.equal(view(room).picks, null);
});

test('only unique picks score, submissions stay private, and stale clicks cannot change a result', () => {
  let room = lobby('solo', 4);
  send(room, 'sync-start');
  for (const invalid of [null, '0', -1, 3, 1.5]) assert.equal(pick(room, 'p1', invalid), false);
  assert.equal(pick(room, 'p1', 0), true);
  room = JSON.parse(JSON.stringify(room));
  assert.equal(pick(room, 'p1', 1), false);
  assert.equal(send(room, 'sync-next'), false);
  for (const { id } of room.players) {
    const v = view(room, id);
    assert.equal(v.picks, null);
    assert.equal(v.hand, undefined);
    assert.deepEqual(v.submittedIds, ['p1']);
    assert.deepEqual(Object.values(v.totals), [0, 0, 0, 0]);
  }
  pick(room, 'p2', 0);
  pick(room, 'p3', 1);
  pick(room, 'p4', 2);
  assert.deepEqual(Object.values(view(room).totals), [0, 0, 2, 1]);
  assert.equal(pick(room, 'p4', 0), false);
  assert.equal(send(room, 'sync-next', 'p2'), false);
  assert.equal(send(room, 'sync-next'), true);
  assert.equal(send(room, 'sync-submit', 'p1', { turnIndex: 0, choice: 0 }), false);
  assert.equal(pick(room, 'p1', 2), true);
  assert.equal(send(room, 'sync-finish', 'p3'), false);
  assert.equal(send(room, 'sync-finish'), true);
  assert.equal(view(room).endedEarly, true);
  assert.equal(view(room).picks, null);
  assert.deepEqual(room.game.picks, {});
});

for (const category of ['solo', 'split']) test(category + ' plays five rounds, scores once and resets on replay for 2–6', () => {
  for (let n = 2; n <= 6; n++) {
    const room = lobby(category, n);
    send(room, 'sync-start');
    const prompts = new Set();
    for (let turn = 0; turn < 5; turn++) {
      const { card, lead, screen, submittedIds } = view(room);
      assert.equal(screen, 'sync-choose');
      assert.deepEqual(submittedIds, []);
      prompts.add(card.prompt);
      if (category === 'split') {
        assert.equal(view(room, lead).target, undefined);
        assert.ok(room.game.target >= 1 && room.game.target < n);
        assert.equal(view(room, room.players.find(p => p.id !== lead).id).target, room.game.target);
        assert.equal(pick(room, lead, 2), false);
      }
      room.players.forEach(({ id }, i) => {
        const choice = category === 'solo' ? (i === 0 ? 0 : 1) : Number(i >= (turn < 3 ? room.game.target : 0));
        assert.equal(pick(room, id, choice), true);
      });
      assert.equal(view(room).screen, 'sync-reveal');
      assert.equal(Object.keys(view(room).picks).length, n);
      assert.equal(send(room, 'sync-next'), true);
      assert.equal(send(room, 'sync-next'), false);
    }
    assert.equal(prompts.size, 5);
    assert.equal(view(room).screen, 'sync-results');
    if (category === 'solo') assert.equal(view(room).totals.p1, 15);
    else assert.equal(view(room).score, 3);
    assert.equal(send(room, 'sync-again', 'p2'), false);
    assert.equal(send(room, 'sync-again'), true);
    assert.equal(send(room, 'sync-submit', 'p1', { match: 1, choice: 0 }), false);
    assert.equal(view(room).score, 0);
    assert.ok(Object.values(view(room).totals).every(score => score === 0));
    assert.equal(prompts.has(view(room).card.prompt), false);
  }
});

test('a saved room with the retired retry rules exits safely without revealing votes', () => {
  const room = lobby('predict', 2);
  delete room.category;
  room.game = { mode: 'sync', screen: 'sync-choose', picks: { p1: '2' }, turnIndex: 0 };
  assert.equal(view(room).screen, 'retired');
  assert.equal(view(room).picks, undefined);
  assert.equal(pick(room, 'p2', 1), false);
});

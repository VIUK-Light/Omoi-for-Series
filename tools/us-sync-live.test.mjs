import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, joinRoom, handleMessage, viewFor } from '../src/online-game.mjs';
import { advance, deal, finish, resumeSyncRound, submit, syncView } from '../shared/us-sync-round.mjs';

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

const fixed = () => 0.42;

test('solo recovery discards all pending votes without redealing or resetting earned points', () => {
  const { players } = lobby('solo', 4);
  const game = deal('solo', players, null, fixed);
  players.forEach(({ id }, i) => submit(game, id, [0, 1, 2, 2][i]));
  advance(game, fixed);
  submit(game, 'p1', 0);
  submit(game, 'p2', 1);
  const before = structuredClone(game);
  const remaining = players.filter(p => p.id !== 'p2');
  assert.equal(resumeSyncRound(game, remaining, fixed), true);
  assert.deepEqual(game, {
    ...before, picks: {}, order: before.order.filter(id => id !== 'p2'), totals: { p1: 3, p3: 0, p4: 0 },
  });
  assert.deepEqual(syncView(game, 'p1').submittedIds, []);
  assert.equal(submit(game, 'p2', 0), false);
  assert.equal(submit(game, 'p1', 2), true);
  submit(game, 'p3', 0);
  submit(game, 'p4', 0);
  assert.equal(game.screen, 'sync-reveal');
  assert.deepEqual(game.totals, { p1: 4, p3: 0, p4: 0 });
});

test('split recovery keeps the current blind player or skips departed seats, with a valid private target', () => {
  const { players } = lobby('split', 6);
  const game = deal('split', players, null, fixed);
  const [first, second, third, fourth, fifth] = game.order;
  players.forEach(({ id }, i) => submit(game, id, Number(i >= 3)));
  advance(game, fixed);
  assert.equal(game.lead, second);
  const card = game.card;
  submit(game, second, 1);
  resumeSyncRound(game, players.filter(p => p.id !== first), fixed);
  assert.equal(game.lead, second);
  assert.deepEqual(game.picks, {});
  submit(game, third, 0);
  resumeSyncRound(game, players.filter(p => [fourth, fifth].includes(p.id)), fixed);
  assert.deepEqual(game.order, [fourth, fifth]);
  assert.equal(game.lead, fourth);
  assert.equal(game.turnIndex, 1);
  assert.deepEqual(game.card, card);
  assert.deepEqual(game.picks, {});
  assert.equal(syncView(game, fourth).target, undefined);
  assert.equal(syncView(game, fifth).target, 1);
  assert.equal(game.score, 1);
  assert.equal(game.streak, 1);
  submit(game, fourth, 0);
  submit(game, fifth, 1);
  advance(game, fixed);
  assert.equal(game.lead, fifth);
  assert.equal(game.score, 2);
});

test('a departed duplicate vote cannot turn a revealed solo miss into a point', () => {
  const { players } = lobby('solo', 3);
  const game = deal('solo', players, null, fixed);
  players.forEach(({ id }, i) => submit(game, id, [0, 0, 1][i]));
  assert.equal(game.screen, 'sync-reveal');
  const next = game.hand[1];
  resumeSyncRound(game, players.slice(1), fixed);
  assert.deepEqual(game.totals, { p2: 0, p3: 2 });
  assert.equal(game.turnIndex, 1);
  assert.equal(game.hand[game.turnIndex], next);
  assert.equal(game.screen, 'sync-choose');
  assert.deepEqual(game.picks, {});
});

test('an invalid roster leaves the game intact and an early result stays final after recovery', () => {
  const { players } = lobby('solo', 3);
  const game = deal('solo', players, null, fixed);
  players.forEach(({ id }, i) => submit(game, id, i));
  const before = structuredClone(game);
  assert.equal(resumeSyncRound(game, players.slice(0, 1), fixed), false);
  assert.deepEqual(game, before);
  finish(game, true);
  resumeSyncRound(game, players.slice(1), fixed);
  assert.equal(game.screen, 'sync-results');
  assert.equal(game.endedEarly, true);
  assert.equal(game.card, null);
  assert.deepEqual(game.totals, { p2: 2, p3: 1 });
});

test('split advances exactly once from a reveal, including the last round, and never rescores results', () => {
  const { players } = lobby('split', 4);
  const game = deal('split', players, null, fixed);
  const [first, second, third, fourth] = game.order;
  players.forEach(({ id }, i) => submit(game, id, Number(i >= 2)));
  const remaining = players.filter(p => p.id !== second);
  resumeSyncRound(game, remaining, fixed);
  assert.equal(game.lead, third);
  assert.equal(game.turnIndex, 1);
  assert.equal(game.score, 1);
  assert.equal(game.streak, 1);
  assert.deepEqual(game.order, [first, third, fourth]);
  for (let turn = 1; turn < game.hand.length; turn++) {
    remaining.forEach(({ id }, i) => submit(game, id, Number(i >= game.target)));
    if (turn + 1 < game.hand.length) advance(game, fixed);
  }
  assert.equal(game.screen, 'sync-reveal');
  const last = remaining.filter(p => p.id !== game.lead);
  resumeSyncRound(game, last, fixed);
  assert.equal(game.screen, 'sync-results');
  assert.equal(game.endedEarly, false);
  assert.equal(game.score, 5);
  assert.equal(game.streak, 5);
  const finished = structuredClone(game);
  resumeSyncRound(game, last, fixed);
  assert.deepEqual(game, finished);
});

for (const screen of ['sync-reveal', 'sync-results']) {
  test('solo keeps the final standings if the winner leaves on ' + screen, () => {
    const room = lobby('solo', 3);
    room.players.forEach(p => { p.online = true; });
    send(room, 'sync-start');
    for (let i = 0; i < 5; i++) {
      pick(room, 'p1', 0);
      pick(room, 'p2', 1);
      pick(room, 'p3', 1);
      if (i < 4 || screen === 'sync-results') send(room, 'sync-next');
    }
    assert.equal(room.game.screen, screen);
    room.players[0].online = false;
    assert.ok(send(room, 'recover-room', 'p2', { absent: ['p1'], gameNumber: room.gameNumber }));
    const result = view(room, 'p2');
    assert.equal(result.screen, 'sync-results');
    assert.deepEqual(result.standings, [
      { name: '参加者1', points: 15 }, { name: '参加者2', points: 0 }, { name: '参加者3', points: 0 },
    ]);
    assert.equal(result.players.length, 2);
    assert.ok(send(room, 'sync-again', 'p2'));
    assert.equal(view(room, 'p2').standings, undefined);
    assert.deepEqual(room.game.totals, { p2: 0, p3: 0 });
  });
}

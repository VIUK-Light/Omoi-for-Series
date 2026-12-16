import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, joinRoom, handleMessage, viewFor } from '../src/online-game.mjs';
import { SYNC_CARDS, SYNC_HAND_SIZE, drawSyncCards } from '../shared/us-sync-cards.mjs';

function lobby(n) {
  const room = createRoom({ code: 'ABC234' });
  for (let i = 1; i <= n; ++i) joinRoom(room, '参加者' + i);
  return room;
}
function playing(n, random = () => 0.45) {
  const room = lobby(n);
  assert.equal(handleMessage(room, 'p1', { type: 'sync-start' }, [], random).changed, true);
  return room;
}
function view(room, playerId = 'p1') {
  return viewFor(room, playerId, []);
}
function act(room, type, playerId = 'p1', extra = {}) {
  const { turnIndex, attempt } = room.game;
  return handleMessage(room, playerId, { type, turnIndex, attempt, ...extra }, []).changed;
}
function pick(room, id, choice) {
  return act(room, 'sync-submit', id, { choice });
}
function chooseAll(room, choices) {
  choices.forEach((choice, i) => assert.equal(pick(room, 'p' + (i + 1), choice), true));
  assert.equal(view(room).screen, 'sync-reveal');
}

test('Us host can start sync only from a lobby with 2–6 players; ordinary games stay separate', () => {
  const solo = lobby(1);
  assert.match(handleMessage(solo, 'p1', { type: 'sync-start' }, []).error, /2〜6/);
  const room = lobby(2);
  assert.equal(handleMessage(room, 'p2', { type: 'sync-start' }, []).changed, false);
  assert.equal(view(room).screen, 'lobby');
  assert.equal(handleMessage(room, 'p1', { type: 'start', audience: 'family', rounds: 1 }, []).changed, true);
  assert.equal(handleMessage(room, 'p1', { type: 'sync-start' }, []).changed, false);
  assert.equal(view(room).screen, 'pick');
  for (let n = 2; n <= 6; ++n) {
    const game = playing(n);
    const v = view(game);
    assert.equal(v.mode, 'sync');
    assert.equal(v.totalTurns, 3);
    assert.equal(v.screen, 'sync-choose');
    const card = SYNC_CARDS.find(card => card.id === game.game.cardIds[0]);
    assert.equal(v.card.prompt, card.prompt);
    assert.deepEqual(v.card.options.map(opt => opt.text), card.options.slice(0, n));
    assert.deepEqual(v.allowedChoices, Array.from({ length: n }, (_, i) => String(i + 1)));
    assert.equal(act(game, 'pass'), false);
    assert.equal(act(game, 'finish'), false);
    assert.equal(act(game, 'sync-next'), false);
    assert.equal(act(game, 'sync-start'), false);
    assert.throws(() => joinRoom(game, '途中参加'), /すでに/);
  }
});

test('submission is private even for a pass, strictly validated and immutable across reconnect', () => {
  let room = playing(3);
  for (const bad of [undefined, '', '0', '4', '01', 1, {}, ['1'], true]) {
    assert.equal(pick(room, 'p2', bad), false);
  }
  assert.equal(pick(room, 'p9', '1'), false);
  assert.equal(handleMessage(room, 'p1', { type: 'sync-submit', choice: '1' }, []).changed, false);
  assert.equal(act(room, 'sync-submit', 'p1', { turnIndex: 1, choice: '2' }), false);
  assert.equal(pick(room, 'p2', null), true);
  assert.equal(pick(room, 'p2', '1'), false);
  assert.equal(act(room, 'sync-submit', 'p1', { choice: '1', reason: '余分な情報' }), true);
  assert.ok(!JSON.stringify(room).includes('余分な情報'));
  room = structuredClone(room);
  assert.equal(pick(room, 'p1', '2'), false);
  assert.equal(act(room, 'reveal'), false);
  assert.equal(act(room, 'sync-retry'), false);
  const other = playing(3);
  pick(other, 'p1', '2');
  pick(other, 'p2', '2');
  for (const player of room.players) {
    const v = view(room, player.id);
    assert.equal(v.screen, 'sync-choose');
    assert.deepEqual(v.submittedIds, ['p1', 'p2']);
    assert.deepEqual(v.submissions, []);
    assert.deepEqual(v.locked, []);
    assert.equal(v.canRetry, false);
    assert.deepEqual(v, view(other, player.id), 'no choice-dependent view before all submit');
  }
  assert.equal(pick(room, 'p3', '3'), true);
  const expected = [{ playerId: 'p1', choice: '1' }, { playerId: 'p2', choice: null }, { playerId: 'p3', choice: '3' }];
  for (const player of room.players) assert.deepEqual(view(room, player.id).submissions, expected);
  assert.equal(view(room).canRetry, false);
  assert.equal(act(room, 'sync-retry'), false);
});

test('only collisions retry once, keeping unique numbers and passes; second choices are hidden', () => {
  const room = playing(6);
  chooseAll(room, ['1', '1', '3', null, '6', '6']);
  assert.equal(view(room).canRetry, true);
  for (const type of ['sync-next', 'sync-retry', 'sync-finish']) assert.equal(act(room, type, 'p2'), false);
  assert.equal(act(room, 'sync-retry'), true);
  const v = view(room, 'p5');
  assert.equal(v.attempt, 2);
  assert.deepEqual(v.eligibleIds, ['p1', 'p2', 'p5', 'p6']);
  assert.deepEqual(v.allowedChoices, ['1', '2', '4', '5', '6']);
  assert.deepEqual(v.locked, [{ playerId: 'p3', choice: '3' }, { playerId: 'p4', choice: null }]);
  assert.deepEqual(v.submittedIds, []);
  assert.equal(pick(room, 'p3', '1'), false);
  assert.equal(pick(room, 'p4', '2'), false);
  assert.equal(pick(room, 'p1', '3'), false);
  assert.equal(act(room, 'sync-submit', 'p1', { attempt: 1, choice: '2' }), false);
  const other = structuredClone(room);
  for (const [id, choice] of [['p1', '2'], ['p2', '2'], ['p5', null]]) {
    assert.equal(pick(room, id, choice), true);
    assert.equal(pick(other, id, '6'), true);
  }
  assert.deepEqual(view(room), view(other));
  assert.deepEqual(view(room).submissions, []);
  assert.equal(pick(room, 'p6', '6'), true);
  assert.deepEqual(view(room).submissions.map(entry => entry.choice), ['2', '2', '3', null, null, '6']);
  assert.equal(view(room).canRetry, false);
  assert.equal(act(room, 'sync-retry'), false);
  assert.equal(act(room, 'sync-next', 'p1', { attempt: 1 }), false);
  assert.equal(act(room, 'sync-next'), true);
  const next = view(room);
  assert.equal(next.card.id, room.game.cardIds[1]);
  assert.equal(next.attempt, 1);
  assert.deepEqual(next.locked, []);
  assert.deepEqual(next.submittedIds, []);
  assert.deepEqual(next.submissions, []);
  assert.equal(act(room, 'sync-submit', 'p1', { turnIndex: 0, choice: '2' }), false);
});

test('a full collision can retry even without locked players; all passes skip retry and the last card ends the game', () => {
  const room = playing(2);
  chooseAll(room, ['1', '1']);
  assert.equal(act(room, 'sync-retry'), true);
  assert.equal(view(room).attempt, 2);
  assert.deepEqual(view(room).locked, []);
  chooseAll(room, ['1', '2']);
  assert.equal(act(room, 'sync-next'), true);
  for (let turn = 1; turn < SYNC_HAND_SIZE; turn++) {
    assert.equal(view(room).turnIndex, turn);
    chooseAll(room, [null, null]);
    assert.equal(act(room, 'sync-retry'), false);
    assert.equal(act(room, 'sync-next'), true);
  }
  assert.equal(view(room).screen, 'sync-results');
  assert.equal(view(room).endedEarly, false);
  assert.equal(view(room).score, 1);
  assert.equal(view(room).card, null);
  assert.equal(act(room, 'sync-next'), false);
  assert.equal(act(room, 'sync-finish'), false);
});

test('only the host can finish; finishing discards unfinished, locked or revealed choices', () => {
  for (const stage of ['choose', 'reveal', 'retry']) {
    const room = playing(3);
    if (stage === 'choose') pick(room, 'p1', '1');
    else chooseAll(room, ['1', '1', '2']);
    if (stage === 'retry') {
      act(room, 'sync-retry');
      pick(room, 'p2', '1');
    }
    assert.equal(act(room, 'sync-finish', 'p3'), false);
    assert.equal(act(room, 'sync-finish'), true);
    assert.equal(view(room).screen, 'sync-results');
    assert.equal(view(room).endedEarly, true);
    assert.equal(Object.hasOwn(room.game, 'picks'), false);
    assert.equal(Object.hasOwn(room.game, 'locked'), false);
    assert.deepEqual(view(room).submissions, []);
    assert.deepEqual(view(room).locked, []);
  }
});

test('twelve complete cards are drawn in four different hands before cycling', () => {
  assert.equal(SYNC_CARDS.length, 12);
  assert.equal(SYNC_HAND_SIZE, 3);
  for (const field of ['id', 'prompt', 'followup']) {
    assert.equal(new Set(SYNC_CARDS.map(card => card[field].trim()).filter(Boolean)).size, 12);
  }
  for (const card of SYNC_CARDS) {
    assert.equal(card.reviewStatus, 'pending');
    assert.equal(card.options.length, 6);
    assert.equal(new Set(card.options.map(choice => choice.trim()).filter(Boolean)).size, 6);
  }
  let used;
  let previous = [];
  for (let cycle = 0; cycle < 3; cycle++) {
    const seen = new Set();
    for (let i = 0; i < 4; i++) {
      const { questions, usedIds } = drawSyncCards(used, () => 0.25);
      assert.equal(questions.length, 3);
      assert.ok(questions.every(card => !previous.includes(card.id)));
      previous = questions.map(card => card.id);
      questions.forEach(card => seen.add(card.id));
      assert.equal(seen.size, 3 * (i + 1));
      used = usedIds;
    }
  }
});

test('only the room deals the three IDs, and retries and reconnects preserve the deal', () => {
  const room = playing(2, () => 0);
  assert.notDeepEqual(room.game.cardIds, playing(2, () => 0.99).game.cardIds);
  const ids = [...room.game.cardIds];
  assert.equal(new Set(ids).size, 3);
  for (const id of ids) {
    assert.equal(view(room).card.id, id);
    assert.equal('cardIds' in view(room), false);
    chooseAll(room, ['1', '1']);
    assert.ok(act(room, 'sync-retry'));
    assert.deepEqual(room.game.cardIds, ids);
    assert.equal(view(JSON.parse(JSON.stringify(room)), 'p2').card.id, id);
    chooseAll(room, ['1', '2']);
    assert.ok(act(room, 'sync-next'));
  }
  assert.equal(view(room).screen, 'sync-results');
});

test('rooms saved before random deals finish their original three cards', () => {
  const room = playing(2);
  delete room.game.cardIds;
  for (const id of ['base', 'outage', 'future']) {
    assert.equal(view(room).card.id, id);
    chooseAll(room, ['1', '2']);
    assert.ok(act(room, 'sync-next'));
  }
  assert.equal(view(room).screen, 'sync-results');
});

test('Us Live totals only completed successes, including retries, then host replay resets the score', () => {
  const room = playing(3);
  chooseAll(room, ['1', '2', '3']);
  assert.equal(act(room, 'sync-next'), true);
  assert.equal(view(room).score, 1);
  chooseAll(room, ['2', '2', '2']);
  assert.equal(act(room, 'sync-retry'), true);
  assert.equal(view(room).score, 1);
  chooseAll(room, ['2', '1', '3']);
  assert.equal(act(room, 'sync-next'), true);
  chooseAll(room, ['1', '1', '2']);
  assert.equal(act(room, 'sync-next'), true);
  assert.equal(view(structuredClone(room), 'p2').score, 2);
  assert.equal(act(room, 'sync-again', 'p2'), false);
  assert.equal(act(room, 'sync-again'), true);
  assert.equal(view(room).turnIndex, 0);
  assert.equal(view(room).score, 0);
  assert.equal(act(room, 'sync-again'), false);
});

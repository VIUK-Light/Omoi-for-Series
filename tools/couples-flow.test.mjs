import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, joinRoom, setQuestion, handleMessage, viewFor } from '../src/couples-game.mjs';

function pair() {
  const room = createRoom({ code: 'CP0000' });
  const ids = [joinRoom(room, 'ふたりの片方').playerId, joinRoom(room, 'もう片方').playerId];
  return { room, ids };
}
function liteEntry(overrides = {}) {
  return { thought: '自分はこう思う', prediction: '相手はこう思っているはず', ...overrides };
}
function deepEntry(overrides = {}) {
  return { stance: '賛成', thought: 'この事案ではこう考える', prediction: '相手は反対のはず', stancePrediction: '反対', ...overrides };
}

test('the room is two-seat only: the third joiner is rejected', () => {
  const { room } = pair();
  assert.throws(() => joinRoom(room, '三人目'), /ふたり専用/u);
  assert.equal(room.players.length, 2);
});

test('only the host sets the question; deep flag rides along', () => {
  const { room, ids } = pair();
  assert.equal(handleMessage(room, ids[1], { type: 'set-question', questionId: 'editorial-couples-episode-001', deep: true }, undefined, undefined).changed, false);
  const result = handleMessage(room, ids[0], { type: 'set-question', questionId: 'editorial-couples-episode-001', deep: true });
  assert.equal(result.changed, true);
  assert.equal(room.game.screen, 'writing');
  assert.equal(room.game.questionId, 'editorial-couples-episode-001');
  assert.equal(room.game.deep, true);
  assert.equal(viewFor(room, ids[0]).questionId, 'editorial-couples-episode-001');
});

test('entries validate: both fields required, deep needs both stances, over-length rejected', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  for (const msg of [{ thought: '', prediction: '予想' }, { thought: '考え', prediction: '' }, { thought: 'あ'.repeat(201), prediction: '予想' }, { thought: '考え', prediction: 'あ'.repeat(201) }, { prediction: '予想' }]) {
    assert.equal(handleMessage(room, ids[0], { type: 'submit-entry', ...msg }).changed, false);
  }
  assert.equal(room.game.screen, 'writing');
  assert.equal(room.game.entries[ids[0]], undefined);
});

test('both entries together flip to the reveal automatically, and each side sees a marker before that', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  const first = handleMessage(room, ids[0], { type: 'submit-entry', ...liteEntry() });
  assert.equal(first.changed, true);
  assert.equal(room.game.screen, 'writing');
  const firstView = viewFor(room, ids[1]);
  assert.equal(firstView.partnerSubmitted, true);
  assert.equal(firstView.entries, null);
  assert.ok(!JSON.stringify(firstView).includes('自分はこう思う'), 'the partner entry stays on the server');
  const second = handleMessage(room, ids[1], { type: 'submit-entry', ...liteEntry({ thought: 'わたしは逆の意見', prediction: 'きっと賛成だと思う' }) });
  assert.equal(second.changed, true);
  assert.equal(second.announce, 'ふたりの答えがそろいました。');
  assert.equal(room.game.screen, 'revealed');
});

test('the reveal carries both entries; the writing view leaks neither', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  handleMessage(room, ids[0], { type: 'submit-entry', ...liteEntry() });
  handleMessage(room, ids[1], { type: 'submit-entry', ...liteEntry({ thought: '相手と逆の考え', prediction: 'きっとこう言うはず' }) });
  for (const id of ids) {
    const view = viewFor(room, id);
    assert.equal(view.screen, 'revealed');
    assert.equal(view.entries.length, 2);
    assert.ok(view.entries.some(entry => entry.thought === '自分はこう思う'));
    assert.ok(view.entries.some(entry => entry.thought === '相手と逆の考え'));
  }
  // Writing-phase views (a fresh question) never contain partner content.
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-002' });
  handleMessage(room, ids[0], { type: 'submit-entry', ...liteEntry({ thought: '新しい考え' }) });
  for (const id of ids) {
    const view = viewFor(room, id);
    assert.equal(view.screen, 'writing');
    if (id === ids[0]) assert.deepEqual(view.ownEntry, liteEntry({ thought: '新しい考え' }));
    else assert.equal(view.ownEntry, null);
    assert.ok(!JSON.stringify(view).includes('新しい考え') || id === ids[0], 'own entries reach only their author before the reveal');
  }
});

test('deep questions add the stance vote and the stance prediction, scored by match', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-episode-001', deep: true });
  assert.equal(handleMessage(room, ids[0], { type: 'submit-entry', ...deepEntry({ stancePrediction: '賛成ではない' }) }).changed, false);
  assert.equal(handleMessage(room, ids[0], { type: 'submit-entry', ...deepEntry({ stance: 'どちらか', stancePrediction: '反対' }) }).changed, false);
  handleMessage(room, ids[0], { type: 'submit-entry', ...deepEntry() });
  handleMessage(room, ids[1], { type: 'submit-entry', ...deepEntry({ stance: '反対', prediction: '反対派だと思う' }) });
  assert.equal(room.game.screen, 'revealed');
  const view = viewFor(room, ids[0]);
  assert.equal(view.deep, true);
  const mine = view.entries.find(entry => entry.playerId === ids[0]);
  const theirs = view.entries.find(entry => entry.playerId === ids[1]);
  assert.equal(mine.stance, '賛成');
  assert.equal(mine.stancePrediction, '反対');
  assert.equal(theirs.stance, '反対');
  // Stance prediction hits are judged against the partner's actual stance.
  assert.equal(mine.stancePrediction === theirs.stance, true);
  assert.equal(theirs.stancePrediction === mine.stance, false);
});

test('next is host-only and resets the room to the waiting selection state', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  handleMessage(room, ids[0], { type: 'submit-entry', ...liteEntry() });
  handleMessage(room, ids[1], { type: 'submit-entry', ...liteEntry({ thought: '逆の立場', prediction: 'きっとこう言う' }) });
  assert.equal(room.game.screen, 'revealed');
  assert.equal(handleMessage(room, ids[1], { type: 'next' }).changed, false);
  assert.equal(handleMessage(room, ids[0], { type: 'next' }).changed, true);
  assert.equal(room.game.screen, 'waiting');
  assert.equal(room.game.questionId, null);
  assert.deepEqual(room.game.entries, {});
  assert.equal(viewFor(room, ids[1]).screen, 'waiting');
});

test('a partner who left mid-session reclaims the same seat by name while offline', () => {
  const room = createRoom({ code: 'CP0000' });
  const first = joinRoom(room, 'ふたりの片方').playerId;
  const returning = joinRoom(room, 'ふたりの片方');
  assert.equal(returning.playerId, first);
  assert.equal(returning.rejoined, true);
  assert.equal(viewFor(room, first).you.id, 'p1');
  room.players[0].online = true;
  assert.throws(() => joinRoom(room, 'ふたりの片方'), /使われて/u);
  joinRoom(room, 'もう片方');
  assert.throws(() => joinRoom(room, '三人目'), /ふたり専用/u);
});

test('a returning host sees the question in progress and can keep playing', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  handleMessage(room, ids[1], { type: 'submit-entry', ...liteEntry({ thought: '先に書いた考え' }) });
  room.players[0].online = false;
  const returning = joinRoom(room, 'ふたりの片方');
  assert.equal(returning.playerId, ids[0]);
  const view = viewFor(room, returning.playerId);
  assert.equal(view.screen, 'writing');
  assert.equal(view.questionId, 'editorial-couples-fit-001');
  assert.equal(view.you.host, true);
  assert.equal(view.partnerSubmitted, true);
});

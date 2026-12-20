import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answerChoices } from '../src/adults-choices.mjs';
import { createRoom, joinRoom, handleMessage, viewFor } from '../src/adults-game.mjs';

const cards = JSON.parse(readFileSync(new URL('../shared/questions/adults.json', import.meta.url))).questions;

function pair(category = 'lite', style = 'normal', pool = cards) {
  const room = createRoom({ code: 'AB23CD', category, style });
  const a = joinRoom(room, 'はな').playerId;
  const b = joinRoom(room, 'そら').playerId;
  for (const p of room.players) p.online = true;
  const send = (id, type, fields) => handleMessage(room, id, { type, step: room.game.step, ...fields }, pool);
  const both = type => {
    for (const id of [a, b]) assert.ok(send(id, type, { ready: true }).changed);
  };
  const submit = (id, text) => send(id, 'submit-entry', { answer: text, choice: viewFor(room, id).choices?.[0] });
  const answer = () => {
    for (const [id, text] of [[a, '答えA'], [b, '答えB']]) assert.ok(submit(id, text).changed);
  };
  return { room, a, b, send, both, answer, submit };
}

test('Adults reserves two private seats that cannot be reclaimed by name', () => {
  const room = createRoom({ code: 'AB23CD', category: 'quiz' });
  assert.equal(room.intensity, 'lite');
  for (const name of ['', ' ', '花'.repeat(17)]) assert.throws(() => joinRoom(room, name), /名前/);
  const a = joinRoom(room, ' はな ').playerId;
  assert.throws(() => joinRoom(room, 'はな'), /名前/);
  assert.equal(handleMessage(room, a, { type: 'ready', step: 0, ready: true }, cards).changed, false);
  const b = joinRoom(room, 'そら').playerId;
  assert.notEqual(a, b);
  assert.throws(() => joinRoom(room, 'はな'), /ふたり/);
  for (const id of [a, b]) {
    const payload = JSON.stringify(viewFor(room, id));
    assert.ok(!payload.includes(a) && !payload.includes(b));
  }
  assert.equal(viewFor(room, 'p1'), null);
});

test('Adults waits for both partners to choose to talk before dealing', () => {
  const { room, a, b, send, both } = pair('deep');
  for (const type of ['set-question', 'quiz-start', 'next', 'request-pass', 'accept-pass', 'submit-entry']) {
    assert.equal(send(a, type, { questionId: 'injected', answer: '勝手な回答', ready: true }).changed, false);
  }
  assert.equal(send('other', 'end').changed, false);
  assert.equal(send(a, 'ready', { ready: true }).changed, true);
  assert.equal(send(a, 'ready', { ready: true }).changed, false);
  assert.equal(viewFor(room, b).questionId, undefined);
  assert.equal(viewFor(room, b).partner.ready, true);
  assert.equal(send(a, 'ready', { ready: false }).changed, true);
  room.players[0].online = false;
  assert.equal(send(b, 'ready', { ready: true }).changed, false);
  room.players[0].online = true;
  both('ready');
  assert.equal(room.game.screen, 'writing');
  assert.equal(cards.find(c => c.id === room.game.questionId).intensity, 'deep');
});

test('Only approved questions of the selected level appear, without repeats until a full cycle', () => {
  for (const level of ['lite', 'deep']) {
    const pool = [...cards,
      { id: 'unfinished', series: 'adults', intensity: level, reviewStatus: 'pending' },
      { id: 'other-series', series: 'couples', intensity: level, reviewStatus: 'approved' },
    ];
    const { room, a, b, both, send } = pair(level, 'normal', pool);
    const ids = new Set(cards.filter(c => c.intensity === level && c.reviewStatus === 'approved').map(c => c.id));
    both('ready');
    while (ids.size) {
      const before = room.game.questionId;
      assert.ok(ids.delete(before));
      assert.ok(send(a, 'request-pass').changed);
      assert.ok(send(b, 'accept-pass').changed);
      assert.notEqual(room.game.questionId, before);
    }
    assert.equal(room.completed, 0);
  }
});

test('An answer is private, retractable and locked against repeat submissions', () => {
  const { room, a, b, both, send } = pair('lite', 'normal', cards.filter(c => !answerChoices[c.id]?.text));
  both('ready');
  for (const answer of [null, '   ', 'a'.repeat(201)]) assert.ok(send(a, 'submit-entry', { answer }).error);
  send(a, 'submit-entry', { answer: ' 内緒の答え ' });
  assert.equal(send(a, 'submit-entry', { answer: '上書き' }).changed, false);
  assert.equal(viewFor(room, a).ownAnswer, '内緒の答え');
  assert.ok(!JSON.stringify(viewFor(room, b)).includes('内緒の答え'));
  assert.equal(viewFor(room, b).partnerSubmitted, true);
  assert.ok(send(a, 'withdraw').changed);
  assert.ok(!JSON.stringify(room).includes('内緒の答え'));
  send(b, 'submit-entry', { answer: 'B' });
  assert.equal(room.game.screen, 'writing');
  send(a, 'submit-entry', { answer: 'A' });
  for (const id of [a, b]) {
    const v = viewFor(room, id);
    assert.equal(v.screen, 'revealed');
    assert.deepEqual(v.answers.map(x => x.answer), ['A', 'B']);
    assert.ok(!JSON.stringify(v).includes(a) && !JSON.stringify(v).includes(b));
    assert.equal(send(id, 'withdraw').changed, false);
  }
});

test('All 103 fronts and follow-ups accept only their own input type and keep both parts private', () => {
  const labels = ['ベッドの中', '夜中のメッセージ'];
  assert.deepEqual(answerChoices['adults-communication-lite-l1-002'], { text: labels });
  for (const id of Object.keys(answerChoices)) assert.ok(cards.some(c => c.id === id), id);
  const counts = { text: 0, followUp: 0 };
  for (const card of cards) {
    const { room, a, b, send, both } = pair(card.intensity, 'deep-dive', [card]);
    both('ready');
    for (const side of ['text', 'followUp']) {
      const choices = answerChoices[card.id]?.[side] ?? null;
      const initial = viewFor(room, b);
      assert.deepEqual(initial.choices, choices);
      if (choices) {
        counts[side]++;
        assert.equal(choices.length, 2);
        assert.equal(new Set(choices).size, 2);
        for (const label of choices) assert.ok(label.trim() && label.length <= 14);
        for (const choice of [undefined, '', 0, choices, '別の答え']) {
          assert.ok(send(a, 'submit-entry', { choice, answer: '詳細だけ' }).error);
        }
        for (const answer of ['長'.repeat(201), true, null]) {
          assert.ok(send(a, 'submit-entry', { choice: choices[0], answer }).error);
        }
        assert.ok(send(a, 'submit-entry', { choice: choices[0] }).changed);
        assert.equal(viewFor(room, a).ownAnswer, '');
        assert.equal(viewFor(room, a).ownChoice, choices[0]);
        assert.equal(send(a, 'submit-entry', { choice: choices[1] }).changed, false);
        assert.deepEqual(viewFor(room, b), { ...initial, partnerSubmitted: true });
        assert.ok(send(a, 'withdraw').changed);
        assert.deepEqual(viewFor(room, b), initial);
        assert.ok(send(a, 'submit-entry', { choice: choices[1], answer: ' 理由 ' }).changed);
        assert.deepEqual(viewFor(room, b), { ...initial, partnerSubmitted: true });
        assert.ok(send(b, 'submit-entry', { choice: choices[0], answer: '' }).changed);
        assert.deepEqual(viewFor(room, a).answers, [
          { name: 'はな', choice: choices[1], answer: '理由' },
          { name: 'そら', choice: choices[0], answer: '' },
        ]);
      } else {
        assert.ok(send(a, 'submit-entry', { answer: '' }).error);
        assert.equal(send(a, 'submit-entry', { answer: '答え', choice: '別の答え' }).changed, false);
        assert.ok(send(a, 'submit-entry', { answer: '理由' }).changed);
        assert.ok(send(b, 'submit-entry', { answer: '返事' }).changed);
      }
      both('next');
      assert.doesNotMatch(JSON.stringify(room), /理由|返事/);
      assert.equal(viewFor(room, a).ownChoice, null);
    }
  }
  assert.deepEqual(counts, { text: 52, followUp: 33 });
});

test('Only the other partner can approve a pass, which clears both answers exactly once', () => {
  const { room, a, b, both, send, submit } = pair('deep', 'deep-dive');
  both('ready');
  for (const [author, skipper] of [[a, b], [b, a]]) {
    const { step, questionId } = room.game;
    assert.ok(submit(author, '非公開').changed);
    for (const type of ['pass', 'accept-pass', 'cancel-pass']) assert.equal(send(author, type).changed, false);
    assert.ok(send(skipper, 'request-pass').changed);
    const pending = room.game.step;
    assert.equal(viewFor(room, skipper).passRequest, 'sent');
    assert.equal(viewFor(room, author).passRequest, 'received');
    const payload = JSON.stringify(viewFor(room, skipper));
    assert.ok(!payload.includes(skipper) && !payload.includes(author) && !payload.includes('非公開'));
    assert.equal(send(skipper, 'accept-pass').changed, false);
    assert.equal(send(skipper, 'request-pass').changed, false);
    assert.equal(send(author, 'request-pass', { step }).changed, false);
    assert.equal(send(skipper, 'submit-entry', { answer: '遅延' }).changed, false);
    assert.equal(room.game.questionId, questionId);
    assert.equal(viewFor(room, author).ownAnswer, '非公開');
    assert.ok(send(author, 'accept-pass').changed);
    assert.equal(send(author, 'accept-pass', { step: pending }).changed, false);
    assert.equal(viewFor(room, author).passRequest, null);
    assert.notEqual(room.game.questionId, questionId);
    assert.equal(send(skipper, 'submit-entry', { answer: '遅れて到着', step }).changed, false);
    assert.equal(send(skipper, 'request-pass', { step }).changed, false);
    assert.doesNotMatch(JSON.stringify(room), /非公開|遅れて到着/);
    assert.equal(viewFor(room, author).passed, true);
  }
  assert.equal(room.round, 3);
});

test('Cancelling or declining keeps the answer and invalidates old decisions, also on follow-ups', () => {
  const { room, a, b, both, send, answer, submit } = pair('lite', 'deep-dive');
  both('ready');
  answer();
  assert.equal(send(a, 'request-pass').changed, false);
  both('next');
  const id = room.game.questionId;
  assert.ok(submit(b, '内緒').changed);
  for (const cancelBy of [a, b]) {
    assert.ok(send(a, 'request-pass').changed);
    const pending = room.game.step;
    assert.ok(send(cancelBy, 'cancel-pass').changed);
    assert.equal(viewFor(room, a).passRequest, null);
    assert.equal(viewFor(room, b).ownAnswer, '内緒');
    assert.ok(send(a, 'request-pass').changed);
    assert.equal(send(b, 'accept-pass', { step: pending }).changed, false);
    assert.equal(send(b, 'cancel-pass', { step: pending }).changed, false);
    assert.ok(send(a, 'cancel-pass').changed);
    assert.equal(room.game.questionId, id);
    assert.equal(room.game.followUp, true);
  }
  room.players[0].online = false;
  assert.equal(send(b, 'request-pass').changed, false);
  room.players[0].online = true;
  assert.ok(send(a, 'request-pass').changed);
  room.players[0].online = false;
  assert.equal(send(b, 'accept-pass').changed, false);
  assert.ok(send(b, 'withdraw').changed);
  room.players[0].online = true;
  assert.ok(send(b, 'accept-pass').changed);
  assert.equal(room.completed, 1);
  assert.equal(room.round, 2);
  assert.equal(room.game.followUp, false);
});

test('Both people advance. A follow-up belongs to the same card and is counted only once', () => {
  for (const level of ['lite', 'deep']) {
    for (const style of ['normal', 'deep-dive']) {
      const { room, a, b, both, send, answer } = pair(level, style);
      both('ready');
      const first = room.game.questionId;
      answer();
      send(a, 'next', { ready: true });
      assert.equal(room.game.screen, 'revealed');
      assert.equal(send(a, 'next', { ready: true }).changed, false);
      send(b, 'next', { ready: true });
      assert.doesNotMatch(JSON.stringify(room), /答えA|答えB/);
      if (style === 'deep-dive') {
        assert.equal(room.game.questionId, first);
        assert.equal(room.game.followUp, true);
        answer();
        both('next');
      }
      assert.equal(room.game.followUp, false);
      assert.notEqual(room.game.questionId, first);
      assert.equal(room.completed, 1);
      assert.equal(room.round, 2);
    }
  }
});

test('Ending from either device discards both pending and revealed answers, even on a follow-up', () => {
  for (const phase of ['waiting', 'writing', 'revealed', 'follow-up']) {
    const { room, a, b, both, send, answer, submit } = pair('lite', 'deep-dive');
    if (phase !== 'waiting') both('ready');
    if (phase === 'revealed' || phase === 'follow-up') answer();
    if (phase === 'follow-up') both('next');
    if (room.game.screen === 'writing') assert.ok(submit(a, '内緒').changed);
    if (room.game.screen === 'writing') assert.ok(send(b, 'request-pass').changed);
    assert.ok(send(phase === 'writing' ? b : a, 'end').changed);
    assert.doesNotMatch(JSON.stringify(room), /内緒|答えA|答えB|はな|そら/);
    assert.equal(viewFor(room, b).screen, 'ended');
    assert.equal(send(a, 'pass').changed, false);
    assert.throws(() => joinRoom(room, 'guest'), /終了/);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, joinRoom, setQuestion, handleMessage, viewFor } from '../src/couples-game.mjs';

function pair() {
  const room = createRoom({ code: 'CP0000' });
  const ids = [joinRoom(room, 'ふたりの片方').playerId, joinRoom(room, 'もう片方').playerId];
  return { room, ids };
}
function liteEntry(overrides = {}) {
  return { thought: '自分はこう思う', ...overrides };
}
function litePrediction(overrides = {}) {
  return { prediction: '相手はこう思っているはず', ...overrides };
}
function deepEntry(overrides = {}) {
  return { stance: '賛成', thought: 'この事案ではこう考える', ...overrides };
}
function deepPrediction(overrides = {}) {
  return { stancePrediction: '反対', ...overrides };
}
function revealLite(room, ids, { first = {}, second = {} } = {}) {
  handleMessage(room, ids[0], { type: 'submit-entry', ...liteEntry(first) });
  handleMessage(room, ids[1], { type: 'submit-entry', ...liteEntry({ thought: '逆の立場', ...second }) });
  handleMessage(room, ids[0], { type: 'submit-prediction', ...litePrediction() });
  handleMessage(room, ids[1], { type: 'submit-prediction', ...litePrediction({ prediction: 'きっとこう言う' }) });
}

test('either seat can skip letter 14 without leaking an answer or choosing the replacement', () => {
  const questionId = 'editorial-couples-episode-148';
  for (const seat of [0, 1]) {
    const { room, ids } = pair();
    const [host, guest] = ids;
    const skip = { type: 'skip-consultation', forQuestion: questionId, skipTo: 'ignored-choice' };
    room.settings.intensity = 'deep';
    setQuestion(room, host, { questionId, deep: true });
    skip.round = room.round;
    for (const id of ids) {
      const view = viewFor(room, id);
      assert.equal(view.canSkip, true);
      assert.equal(view.skipTo, undefined);
    }
    const late = { type: 'submit-entry', forQuestion: questionId, ...deepEntry({ thought: '非公開の意見' }) };
    handleMessage(room, host, late);
    if (seat === 1) {
      handleMessage(room, guest, late);
      handleMessage(room, host, { type: 'submit-prediction', ...deepPrediction() });
    }
    assert.equal(handleMessage(room, ids[seat], skip).changed, true);
    assert.equal(handleMessage(room, guest, late).changed, false);
    assert.equal(handleMessage(room, host, skip).changed, false);
    assert.deepEqual(room.history, []);
    assert.doesNotMatch(JSON.stringify(room), /非公開の意見/u);
    for (const id of ids) {
      const view = viewFor(room, id);
      assert.equal(view.screen, 'writing');
      assert.notEqual(view.questionId, questionId);
      assert.notEqual(view.questionId, skip.skipTo);
      assert.equal(view.deep, true);
      assert.equal(view.ownEntry, null);
      assert.equal(view.partnerSubmitted, false);
      assert.ok(view.canSkip);
    }
  }
});

test('either participant can skip a follow-up without deleting earlier public answers', () => {
  const { room, ids } = pair();
  const [host, guest] = ids;
  const questionId = 'editorial-couples-episode-148';
  room.settings.intensity = 'deep';
  setQuestion(room, host, { questionId: 'earlier' });
  revealLite(room, ids);
  handleMessage(room, host, { type: 'next', questionId, deep: true });
  assert.equal(handleMessage(room, guest, { type: 'skip-consultation', forQuestion: 'earlier' }).changed, false);
  for (const id of ids) handleMessage(room, id, { type: 'submit-entry', ...deepEntry() });
  for (const id of ids) handleMessage(room, id, { type: 'submit-prediction', ...deepPrediction() });
  handleMessage(room, host, { type: 'start-deep', total: 2 });
  handleMessage(room, host, { type: 'submit-deep', answer: '未公開' });
  assert.equal(handleMessage(room, guest, { type: 'skip-consultation', forQuestion: questionId, round: room.round }).changed, true);
  handleMessage(room, host, { type: 'end' });
  assert.deepEqual(viewFor(room, guest).rounds.map(round => round.questionId), ['earlier']);
});

test('the room is two-seat only: the third joiner is rejected', () => {
  const { room } = pair();
  assert.throws(() => joinRoom(room, '三人目'), /ふたり専用/u);
  assert.equal(room.players.length, 2);
});

test('the guest confirms the current settings before the host can draw', () => {
  const { room, ids: [host, guest] } = pair();
  room.players.forEach(p => { p.online = true; });
  const start = { type: 'set-question', questionId: 'editorial-couples-episode-135', version: 1 };
  const ready = { type: 'confirm-settings', ready: true, version: 0 };
  assert.ok(handleMessage(room, guest, ready).changed);
  assert.ok(handleMessage(room, host, { type: 'settings', intensity: 'deep', exclude: true }).changed);
  assert.equal(viewFor(room, guest).settings.exclude, true);
  assert.ok(!handleMessage(room, host, start).changed);
  assert.ok(!handleMessage(room, guest, ready).changed);
  assert.ok(handleMessage(room, guest, { ...ready, version: 1 }).changed);
  assert.ok(!handleMessage(room, guest, start).changed);
  assert.equal(viewFor(room, host).consultationCount, 20);
  for (const questionId of ['editorial-couples-episode-148', 'editorial-couples-episode-155']) {
    assert.ok(!handleMessage(room, host, { ...start, questionId }).changed);
  }
  assert.ok(handleMessage(room, host, start).changed);
  assert.equal(room.game.deep, true);
});

test('the opinion step validates its own field only, and deep needs a stance', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  for (const msg of [{ thought: '' }, {}, { thought: 'あ'.repeat(201) }]) {
    assert.equal(handleMessage(room, ids[0], { type: 'submit-entry', ...msg }).changed, false);
  }
  assert.equal(room.game.screen, 'writing');
  assert.equal(room.game.entries[ids[0]], undefined);

  setQuestion(room, ids[0], { questionId: 'editorial-couples-episode-001', deep: true });
  assert.equal(handleMessage(room, ids[0], { type: 'submit-entry', ...deepEntry({ stance: 'どちらか' }) }).changed, false);
  assert.equal(handleMessage(room, ids[0], { type: 'submit-entry', ...deepEntry() }).changed, true);
});

test('both opinions open the prediction step; the partner entry stays hidden', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  const first = handleMessage(room, ids[0], { type: 'submit-entry', ...liteEntry() });
  assert.equal(first.changed, true);
  assert.equal(room.game.screen, 'writing');
  const firstView = viewFor(room, ids[1]);
  assert.equal(firstView.partnerSubmitted, true);
  assert.equal(firstView.ownEntry, null);
  assert.ok(!JSON.stringify(firstView).includes('自分はこう思う'), 'the partner entry stays on the server');

  const second = handleMessage(room, ids[1], { type: 'submit-entry', ...liteEntry({ thought: 'わたしは逆の意見' }) });
  assert.equal(second.changed, true);
  assert.equal(second.announce, 'ふたりの意見がそろいました。相手の予想を書いてみましょう。');
  assert.equal(room.game.screen, 'predicting');
  const view = viewFor(room, ids[0]);
  assert.equal(view.ownEntry.thought, '自分はこう思う');
  assert.equal(view.ownPrediction, null);
  assert.equal(view.partnerPredictionSubmitted, false);
  assert.ok(!JSON.stringify(view).includes('わたしは逆の意見'), 'the partner opinion stays hidden until the reveal');
});

test('the prediction step validates, then both predictions reveal the round together', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  handleMessage(room, ids[0], { type: 'submit-entry', ...liteEntry() });
  handleMessage(room, ids[1], { type: 'submit-entry', ...liteEntry({ thought: '相手と逆の考え' }) });

  assert.equal(handleMessage(room, ids[0], { type: 'submit-prediction', prediction: '' }).changed, false);
  assert.equal(handleMessage(room, ids[0], { type: 'submit-prediction', ...litePrediction() }).changed, true);
  assert.equal(room.game.screen, 'predicting');
  const partnerView = viewFor(room, ids[1]);
  assert.equal(partnerView.partnerPredictionSubmitted, true);
  assert.equal(partnerView.ownPrediction, null);

  const second = handleMessage(room, ids[1], { type: 'submit-prediction', ...litePrediction({ prediction: 'きっとこう言うはず' }) });
  assert.equal(second.changed, true);
  assert.equal(second.announce, 'ふたりの答えがそろいました。');
  assert.equal(room.game.screen, 'revealed');
  for (const id of ids) {
    const view = viewFor(room, id);
    assert.equal(view.screen, 'revealed');
    assert.equal(view.entries.length, 2);
    assert.equal(view.predictions.length, 2);
    assert.ok(view.entries.some(entry => entry.thought === '自分はこう思う'));
    assert.ok(view.entries.some(entry => entry.thought === '相手と逆の考え'));
    assert.ok(view.predictions.some(entry => entry.prediction === '相手はこう思っているはず'));
  }
});

test('deep questions separate the stance vote from the partner stance prediction', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-episode-001', deep: true });
  handleMessage(room, ids[0], { type: 'submit-entry', ...deepEntry() });
  handleMessage(room, ids[1], { type: 'submit-entry', ...deepEntry({ stance: '反対', thought: 'わたしは反対の立場を取る' }) });
  assert.equal(room.game.screen, 'predicting');

  assert.equal(handleMessage(room, ids[0], { type: 'submit-prediction', stancePrediction: 'どちらか' }).changed, false);
  handleMessage(room, ids[0], { type: 'submit-prediction', ...deepPrediction() });
  handleMessage(room, ids[1], { type: 'submit-prediction', ...deepPrediction({ stancePrediction: '賛成' }) });
  assert.equal(room.game.screen, 'revealed');
  const view = viewFor(room, ids[0]);
  assert.equal(view.deep, true);
  const mine = view.entries.find(entry => entry.playerId === ids[0]);
  const theirs = view.entries.find(entry => entry.playerId === ids[1]);
  assert.equal(mine.stance, '賛成');
  assert.equal(theirs.stance, '反対');
  const myPrediction = view.predictions.find(entry => entry.playerId === ids[0]);
  const theirPrediction = view.predictions.find(entry => entry.playerId === ids[1]);
  // Stance prediction hits are judged against the partner's actual stance.
  assert.equal(myPrediction.stancePrediction === theirs.stance, true);
  assert.equal(theirPrediction.stancePrediction === mine.stance, true);
});

test('deep follow-up questions are written and revealed one at a time, max three', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-episode-001', deep: true });
  handleMessage(room, ids[0], { type: 'submit-entry', ...deepEntry() });
  handleMessage(room, ids[1], { type: 'submit-entry', ...deepEntry({ stance: '反対' }) });
  handleMessage(room, ids[0], { type: 'submit-prediction', ...deepPrediction() });
  handleMessage(room, ids[1], { type: 'submit-prediction', ...deepPrediction({ stancePrediction: '賛成' }) });
  assert.equal(room.game.screen, 'revealed');

  assert.equal(handleMessage(room, ids[1], { type: 'start-deep', total: 2 }).changed, false);
  const published = viewFor(room, ids[1]);
  assert.equal(handleMessage(room, ids[0], { type: 'start-deep', total: 9 }).changed, true);
  assert.equal(room.game.screen, 'deep-writing');
  assert.equal(room.game.deepTotal, 3);
  assert.equal(room.game.deepIndex, 0);

  assert.equal(handleMessage(room, ids[0], { type: 'submit-deep', answer: '一つ目の答え' }).changed, true);
  assert.equal(room.game.screen, 'deep-writing');
  assert.equal(viewFor(room, ids[1]).deepPartnerSubmitted, true);
  assert.deepEqual(viewFor(room, ids[1]).entries, published.entries);
  assert.deepEqual(viewFor(room, ids[1]).predictions, published.predictions);
  assert.equal(viewFor(room, ids[1]).deepAnswers, undefined);
  assert.ok(!JSON.stringify(viewFor(room, ids[1])).includes('一つ目の答え'));
  handleMessage(room, ids[1], { type: 'submit-deep', answer: '相手の一つ目' });
  assert.equal(room.game.screen, 'deep-revealed');
  const first = viewFor(room, ids[0]);
  assert.deepEqual(first.entries, published.entries);
  assert.deepEqual(first.predictions, published.predictions);
  assert.equal(first.deepAnswers.length, 2);
  assert.ok(first.deepAnswers.some(answer => answer.answer === '一つ目の答え'));
  assert.ok(first.deepAnswers.some(answer => answer.answer === '相手の一つ目'));

  assert.equal(handleMessage(room, ids[1], { type: 'next-deep' }).changed, false);
  assert.equal(handleMessage(room, ids[0], { type: 'next-deep' }).changed, true);
  assert.equal(room.game.screen, 'deep-writing');
  assert.equal(room.game.deepIndex, 1);
  handleMessage(room, ids[0], { type: 'submit-deep', answer: '二つ目の答え' });
  handleMessage(room, ids[1], { type: 'submit-deep', answer: '相手の二つ目' });
  assert.equal(room.game.screen, 'deep-revealed');
  assert.equal(handleMessage(room, ids[0], { type: 'next-deep' }).changed, true);
  assert.equal(room.game.deepIndex, 2);
  handleMessage(room, ids[0], { type: 'submit-deep', answer: '三つ目の答え' });
  handleMessage(room, ids[1], { type: 'submit-deep', answer: '相手の三つ目' });
  assert.equal(room.game.screen, 'deep-revealed');
  assert.equal(handleMessage(room, ids[0], { type: 'next-deep' }).changed, false);

  // The last deep question hands over to the next main question.
  assert.equal(handleMessage(room, ids[0], { type: 'next', questionId: 'editorial-couples-fit-001' }).changed, true);
  assert.equal(room.game.screen, 'writing');
  assert.equal(room.history.length, 1);
  assert.equal(room.history[0].deepAnswers.length, 3);
  assert.equal(room.history[0].deepAnswers[2][0].answer, '三つ目の答え');
});

test('next is host-only: it starts the following question or returns to the type picker', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  revealLite(room, ids);
  assert.equal(room.game.screen, 'revealed');
  assert.equal(handleMessage(room, ids[1], { type: 'next', questionId: 'editorial-couples-fit-002' }).changed, false);

  // The usual 「次の問いへ」 hands the next question over directly, without a lobby stop.
  assert.equal(handleMessage(room, ids[0], { type: 'next', questionId: 'editorial-couples-fit-002', deep: false }).changed, true);
  assert.equal(room.game.screen, 'writing');
  assert.equal(room.game.questionId, 'editorial-couples-fit-002');
  assert.equal(viewFor(room, ids[1]).screen, 'writing');
  assert.equal(room.history.length, 1);

  revealLite(room, ids);
  // Without a question id the host goes back to the waiting type picker.
  assert.equal(handleMessage(room, ids[0], { type: 'next' }).changed, true);
  assert.equal(room.game.screen, 'waiting');
  assert.equal(room.game.questionId, null);
  assert.deepEqual(room.game.entries, {});
  assert.equal(viewFor(room, ids[1]).screen, 'waiting');
  assert.equal(room.history.length, 2);
});

test('ending the room shows both rounds to both players and closes the seats', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'editorial-couples-fit-001' });
  revealLite(room, ids);
  assert.equal(handleMessage(room, ids[1], { type: 'end' }).changed, true);
  assert.equal(room.game.screen, 'ended');
  assert.equal(room.game.endedBy, ids[1]);
  for (const id of ids) {
    const view = viewFor(room, id);
    assert.equal(view.screen, 'ended');
    assert.equal(view.endedBy, ids[1]);
    assert.equal(view.rounds.length, 1);
    assert.equal(view.rounds[0].entries.length, 2);
  }
  assert.throws(() => joinRoom(room, '三人目'), /終了しました/u);
});

for (const phase of ['writing', 'predicting']) {
  test(`ending or changing questions during ${phase} discards the entire unrevealed pair`, () => {
    const { room, ids } = pair();
    setQuestion(room, ids[0], { questionId: 'shown' });
    revealLite(room, ids);
    handleMessage(room, ids[0], { type: 'next', questionId: 'editorial-couples-fit-001' });
    handleMessage(room, ids[0], { type: 'submit-entry', thought: '未公開の意見' });
    if (phase === 'predicting') {
      handleMessage(room, ids[1], { type: 'submit-entry', thought: '未公開の別の意見' });
      handleMessage(room, ids[0], { type: 'submit-prediction', prediction: '未公開の予想' });
    }
    assert.equal(room.game.screen, phase);
    const reconnected = viewFor(structuredClone(room), ids[1]);
    assert.doesNotMatch(JSON.stringify(reconnected), /未公開の意見|未公開の予想/u);
    for (const changeQuestion of [false, true]) {
      const resumed = structuredClone(room);
      if (changeQuestion) {
        setQuestion(resumed, ids[0], { questionId: 'next' });
        assert.deepEqual(resumed.history.map(round => round.questionId), ['shown']);
      }
      assert.ok(handleMessage(resumed, ids[1], { type: 'end' }).changed);
      assert.doesNotMatch(JSON.stringify(resumed), /未公開/u);
      for (const id of ids) {
        const view = viewFor(structuredClone(resumed), id);
        assert.deepEqual(view.rounds.map(round => round.questionId), ['shown']);
        assert.equal(view.rounds[0].predictions.length, 2);
        assert.doesNotMatch(JSON.stringify(view), /未公開/u);
      }
    }
  });
}

test('a partial Deep follow-up is discarded without losing the previous pair or main reveal', () => {
  const { room, ids } = pair();
  setQuestion(room, ids[0], { questionId: 'episode', deep: true });
  for (const id of ids) handleMessage(room, id, { type: 'submit-entry', ...deepEntry() });
  for (const id of ids) handleMessage(room, id, { type: 'submit-prediction', ...deepPrediction() });
  handleMessage(room, ids[0], { type: 'start-deep', total: 3 });
  for (const id of ids) handleMessage(room, id, { type: 'submit-deep', answer: '公開済み' + id });
  handleMessage(room, ids[0], { type: 'next-deep' });
  handleMessage(room, ids[1], { type: 'submit-deep', answer: '未公開の深い答え' });
  assert.equal(room.game.screen, 'deep-writing');
  assert.equal(viewFor(structuredClone(room), ids[0]).deepPartnerSubmitted, true);
  assert.doesNotMatch(JSON.stringify(viewFor(structuredClone(room), ids[0])), /未公開/u);

  const legacy = structuredClone(room);
  legacy.game.screen = 'ended';
  legacy.game.endedBy = ids[0];
  const switched = structuredClone(room);
  setQuestion(switched, ids[0], { questionId: 'next' });
  handleMessage(switched, ids[0], { type: 'end' });
  handleMessage(room, ids[0], { type: 'end' });
  for (const saved of [room, switched, legacy]) {
    for (const id of ids) {
      const { rounds } = viewFor(saved, id);
      assert.deepEqual(rounds.map(round => round.questionId), ['episode']);
      assert.equal(rounds[0].entries.length, 2);
      assert.equal(rounds[0].predictions.length, 2);
      assert.equal(rounds[0].deepAnswers.length, 1);
      assert.deepEqual(rounds[0].deepAnswers[0].map(row => row.answer), ids.map(seat => '公開済み' + seat));
      assert.doesNotMatch(JSON.stringify(saved), /未公開/u);
    }
  }
});

test('reconnecting to an old ended room removes incomplete saved pairs and duplicate seats', () => {
  const { room, ids } = pair();
  const entries = ids.map(playerId => ({ playerId, ...deepEntry() }));
  const predictions = ids.map(playerId => ({ playerId, ...deepPrediction() }));
  const answers = ids.map(playerId => ({ playerId, answer: '公開済み' }));
  const draft = { playerId: ids[0], answer: '未公開の答え' };
  room.history = [
    { questionId: 'shown', deep: true, entries, predictions, deepAnswers: [answers, [draft], []] },
    { questionId: 'partial', deep: true, entries, predictions: predictions.slice(0, 1) },
    { questionId: 'duplicate', deep: true, entries, predictions: [predictions[0], predictions[0]] },
  ];
  room.game = {
    screen: 'ended', questionId: 'unfinished', endedBy: ids[1],
    entries: { [ids[0]]: { thought: '未公開の意見' }, [ids[1]]: liteEntry() },
    predictions: { [ids[0]]: { prediction: '未公開の予想' } },
  };
  for (const id of ids) {
    const view = viewFor(room, id);
    assert.deepEqual(view.rounds.map(round => round.questionId), ['shown']);
    assert.equal(view.rounds[0].deepAnswers.length, 1);
    assert.doesNotMatch(JSON.stringify(view), /未公開/u);
    assert.doesNotMatch(JSON.stringify(room), /未公開/u);
  }
});

test('a single seat cannot reveal, even when reconnecting to an old single-seat reveal', () => {
  const room = createRoom({ code: 'CP0000' });
  const host = joinRoom(room, 'ホスト').playerId;
  setQuestion(room, host, { questionId: 'solo' });
  handleMessage(room, host, { type: 'submit-entry', thought: '未公開の意見' });
  assert.equal(room.game.screen, 'writing');
  // Before the two-seat check a solo host could advance both steps alone.
  room.game.screen = 'revealed';
  room.game.predictions = { [host]: { prediction: '未公開の予想' } };
  const guest = joinRoom(room, 'ゲスト').playerId;
  assert.doesNotMatch(JSON.stringify(viewFor(room, guest)), /未公開/u);
  handleMessage(room, host, { type: 'next', questionId: 'next' });
  assert.deepEqual(room.history, []);
});

test('a reserved seat cannot be reclaimed by name even while offline', () => {
  const room = createRoom({ code: 'CP0000' });
  const first = joinRoom(room, 'ふたりの片方').playerId;
  assert.throws(() => joinRoom(room, ' ふたりの片方 '), /使われて/u);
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
  assert.throws(() => joinRoom(room, 'ふたりの片方'), /使われて/u);
  const view = viewFor(room, ids[0]);
  assert.equal(view.screen, 'writing');
  assert.equal(view.questionId, 'editorial-couples-fit-001');
  assert.equal(view.you.host, true);
  assert.equal(view.partnerSubmitted, true);
});

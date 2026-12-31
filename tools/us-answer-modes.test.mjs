import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceGame, catalogSignature, createGame, currentCard, restoreGame, correctCount,
} from '../us/game-engine.mjs';
import { assertGameDataset } from '../us/deck.mjs';

const pair = [{ id: '1', text: 'そう' }, { id: '2', text: 'ちがう' }];
const choice = {
  id: 'choice', audience: 'family', prompt: '家族と散歩するのが好き', condition: '朝早くなら', options: pair,
};
const deck = [choice];
const fixed = () => 0;
const begin = (count = 2) => createGame({
  names: Array.from({ length: count }, (_, index) => `人${index + 1}`), audience: 'family', rounds: 1,
}, deck, fixed);

test('the dataset requires the two personal choices in their fixed order', () => {
  const dataset = options => ({
    schemaVersion: 1, series: 'us', publicationStatus: 'unpublished',
    questions: [{ id: 'x', audience: 'family', prompt: '問い', condition: '条件', options, reviewStatus: 'pending' }],
  });
  assert.doesNotThrow(() => assertGameDataset(dataset(pair)));
  for (const invalid of [
    pair.slice(0, 1),
    [...pair, { id: '3', text: 'どちらでもない' }],
    [{ id: '1', text: 'ちがう' }, { id: '2', text: 'そう' }],
    [{ id: '1', text: 'はい' }, { id: '2', text: 'いいえ' }],
  ]) assert.throws(() => assertGameDataset(dataset(invalid)), /「そう」「ちがう」/u);
});

test('a two-choice card commits only 1 or 2 and survives reload', () => {
  let state = begin();
  state = advanceGame(state, { type: 'ANSWER', choice: '2' }, deck);
  assert.equal(state.screen, 'handoff');
  assert.equal(state.answer, '2');
  assert.deepEqual(restoreGame(JSON.stringify(state), deck), state);
  assert.equal(advanceGame(state, { type: 'ANSWER', choice: '3' }, deck), state);
  assert.equal(advanceGame(state, { type: 'ANSWER', choice: '1' }, deck), state);
});

test('reselect clears the answer and only works before reveal', () => {
  let state = advanceGame(begin(), { type: 'ANSWER', choice: '1' }, deck);
  state = advanceGame(state, { type: 'RESELECT' }, deck);
  assert.equal(state.screen, 'choose');
  assert.equal(state.answer, null);
  assert.deepEqual(restoreGame(JSON.stringify(state), deck), state);
});

test('restore rejects invalid answers', () => {
  const state = advanceGame(begin(), { type: 'ANSWER', choice: '1' }, deck);
  for (const alter of [v => { v.answer = '3'; }, v => { v.answer = null; }]) {
    const changed = structuredClone(state); alter(changed);
    assert.equal(restoreGame(JSON.stringify(changed), deck), null);
  }
});

test('the catalog signature changes when a choice label changes', () => {
  const before = catalogSignature(deck);
  const revised = structuredClone(deck);
  revised[0].options[0].text = '強くそう思う';
  assert.notEqual(catalogSignature(revised), before);
});

test('a completed turn keeps no answer text', () => {
  let state = advanceGame(begin(), { type: 'ANSWER', choice: '1' }, deck);
  state = advanceGame(state, { type: 'RECEIVE' }, deck);
  state = advanceGame(state, { type: 'REVEAL', prediction: 1 }, deck);
  state = advanceGame(state, { type: 'ADVANCE' }, deck, fixed);
  assert.equal(state.completedTurns.length, 1);
  assert.equal(state.answer, null);
  assert.deepEqual(restoreGame(JSON.stringify(state), deck), state);
});

test('each correct guesser scores exactly once and only totals remain after moving on', () => {
  const guessers = begin().players.length - 1;
  const handoff = advanceGame(begin(), { type: 'ANSWER', choice: '2' }, deck);
  assert.equal(advanceGame(handoff, { type: 'REVEAL', prediction: 0 }, deck), handoff);
  const guess = advanceGame(handoff, { type: 'RECEIVE' }, deck);
  assert.equal(advanceGame(guess, { type: 'RESELECT' }, deck), guess);
  assert.equal(advanceGame(guess, { type: 'REVEAL' }, deck), guess);
  for (const prediction of [-1, .5, '1', guessers + 1]) {
    assert.equal(advanceGame(guess, { type: 'REVEAL', prediction }, deck), guess);
  }
  // Nobody showed そう, so everyone was right about ちがう.
  const reveal = advanceGame(guess, { type: 'REVEAL', prediction: 0 }, deck);
  assert.deepEqual(restoreGame(JSON.stringify(reveal), deck), reveal);
  assert.equal(advanceGame(reveal, { type: 'PASS' }, deck), reveal);
  const discarded = advanceGame(reveal, { type: 'FINISH' }, deck);
  assert.equal(discarded.prediction, null);
  assert.equal(discarded.teamPoints, 0);
  const next = advanceGame(reveal, { type: 'ADVANCE' }, deck);
  assert.equal(next.teamPoints, guessers);
  assert.equal(next.scoredTurns, 1);
  assert.equal(next.prediction, null);
  assert.equal(next.answer, null);
  assert.equal(advanceGame(next, { type: 'ADVANCE' }, deck), next);
  assert.deepEqual(Object.keys(next.completedTurns[0]).sort(), ['correctIds', 'playerId', 'questionId']);
  for (const invalid of [{teamPoints: guessers + 1}, {teamPoints: -1}, {scoredTurns: 0}, {scoredTurns: 2}, {prediction: 1}]) {
    assert.equal(restoreGame(JSON.stringify({ ...next, ...invalid }), deck), null);
  }
  const legacy = { ...next, version: 4 };
  delete legacy.prediction;
  delete legacy.teamPoints;
  delete legacy.scoredTurns;
  assert.deepEqual(restoreGame(JSON.stringify(legacy), deck), { ...next, teamPoints: 0, scoredTurns: 0 });
});

test('a split vote counts only the guessers who were right', () => {
  const four = createGame({ names: ['あ', 'い', 'う', 'え'], audience: deck[0].audience, rounds: 1 }, deck, fixed);
  for (const [choice, yes, points] of [['1', 2, 2], ['2', 2, 1], ['1', 0, 0], ['2', 0, 3], ['1', 3, 3]]) {
    let state = advanceGame(advanceGame(four, { type: 'ANSWER', choice }, deck), { type: 'RECEIVE' }, deck);
    state = advanceGame(state, { type: 'REVEAL', prediction: yes }, deck);
    assert.equal(correctCount(state), points);
    assert.equal(advanceGame(state, { type: 'ADVANCE' }, deck, fixed).teamPoints, points);
  }
});

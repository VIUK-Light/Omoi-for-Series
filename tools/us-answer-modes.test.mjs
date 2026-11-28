import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceGame, catalogSignature, createGame, currentCard, restoreGame,
} from '../us/game-engine.mjs';
import { assertGameDataset } from '../us/deck.mjs';

const card = (id, audience, count = 2) => ({
  id, audience, prompt: `${id}の問い`, condition: `${id}の条件`,
  options: Array.from({ length: count }, (_, index) => ({ id: String(index + 1), text: `選択肢${index + 1}` })),
});
const choice = card('choice', 'family', 2);
const deck = [choice];
const fixed = () => 0;
const begin = (count = 2) => createGame({
  names: Array.from({ length: count }, (_, index) => `人${index + 1}`), audience: 'family', rounds: 1,
}, deck, fixed);

test('the dataset requires 2 or 3 options', () => {
  const dataset = options => ({
    schemaVersion: 1, series: 'us', publicationStatus: 'unpublished',
    questions: [{ id: 'x', audience: 'family', prompt: '問い', condition: '条件', options, reviewStatus: 'pending' }],
  });
  const pair = [{ id: '1', text: 'はい' }, { id: '2', text: 'いいえ' }];
  const triple = [...pair, { id: '3', text: 'どちらでもない' }];
  assert.doesNotThrow(() => assertGameDataset(dataset(pair)));
  assert.doesNotThrow(() => assertGameDataset(dataset(triple)));
  assert.throws(() => assertGameDataset(dataset(pair.slice(0, 1))), /2つか3つ/u);
  assert.throws(() => assertGameDataset(dataset([...triple, { id: '4', text: 'その他' }])), /2つか3つ/u);
});

test('a two-choice card commits only 1 or 2 and survives reload', () => {
  let state = begin();
  state = advanceGame(state, { type: 'ANSWER', choice: '2' }, deck);
  assert.equal(state.screen, 'guess');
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
  state = advanceGame(state, { type: 'REVEAL' }, deck);
  state = advanceGame(state, { type: 'ADVANCE' }, deck, fixed);
  assert.equal(state.completedTurns.length, 1);
  assert.equal(state.answer, null);
  assert.deepEqual(restoreGame(JSON.stringify(state), deck), state);
});

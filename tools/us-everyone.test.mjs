import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playableCards } from '../us/deck.mjs';
import { advanceGame, createGame, restoreGame } from '../us/game-engine.mjs';
import { createRoom, joinRoom, handleMessage, viewFor } from '../src/online-game.mjs';
import { validateEveryoneDataset } from './verify-us-dataset.mjs';

const read = file => JSON.parse(readFileSync(new URL('../shared/' + file, import.meta.url)));
const adapted = read('questions/us.json');
const everyone = read('questions/us-everyone.json');
const manifest = read('series-manifest.json');
const all = [...adapted.questions, ...everyone.questions];

test('everyone has 8 × 8 original predictions, each with two choices and a different condition', () => {
  assert.equal(all.length, 380);
  assert.deepEqual(validateEveryoneDataset(everyone, manifest, adapted), []);
  assert.ok(everyone.questions.every(q => q.reviewStatus === 'pending'));
  for (const mutate of [
    q => { q.pop(); }, q => { q[0].category = '旅'; }, q => { q[0].audience = 'family'; },
    q => { q[0].prompt = adapted.questions[10].prompt; }, q => { q[1].condition = q[0].condition; },
    q => { q[0].options[1].text = 'どちらでも'; }, q => { q[0].origin = adapted.questions[0].origin; },
  ]) {
    const changed = structuredClone(everyone);
    mutate(changed.questions);
    assert.ok(validateEveryoneDataset(changed, manifest, adapted).length);
  }
});

test('everyone is subject to the same review and preview restrictions as the adaptations', () => {
  const release = manifest.series.us;
  const local = { hostname: '127.0.0.1', protocol: 'http:' };
  const production = { hostname: 'omoi-for.viuk-light.org', protocol: 'https:' };
  assert.equal(playableCards(everyone, release, local).cards.length, 64);
  assert.equal(playableCards(everyone, release, { ...local, hostname: '192.168.1.4' }).cards.length, 64);
  assert.equal(playableCards(everyone, release, production).available, false);
  assert.equal(playableCards(everyone, { ...release, draftPreview: false }, local).cards.length, 0);
  const published = { ...everyone, publicationStatus: 'published' };
  const changes = { series: { us: { ...release, status: 'published' } } };
  assert.ok(validateEveryoneDataset(published, changes, adapted).some(issue => issue.includes('未承認')));
  assert.equal(playableCards(published, changes.series.us, production).cards.length, 0);
});

test('actual 316-card v3 and v4 saves remain valid without trusting a changed original card', () => {
  const changed = structuredClone(all);
  changed[0].prompt += '変更';
  for (const audience of ['family', 'friends']) {
    const start = createGame({ names: ['そら', 'りく'], audience, rounds: 1 }, adapted.questions);
    const state = advanceGame(start, { type: 'ANSWER', choice: '1' }, adapted.questions);
    // Signature calculated by the previous client for the unmodified source pair.
    assert.equal(state.catalog, '316:1e7163b1');
    const old = { ...state, version: 3 };
    delete old.rounds;
    delete old.initialRounds;
    for (const saved of [state, old]) {
      assert.deepEqual(restoreGame(JSON.stringify(saved), all), state);
      assert.equal(restoreGame(JSON.stringify(saved), changed), null);
    }
  }
});

test('everyone rotates fairly across a complete deck and resumes independently', () => {
  const names = ['あ', 'い', 'う', 'え'];
  let game = createGame({ names, audience: 'everyone', rounds: 1 }, all);
  const edited = structuredClone(all);
  edited.at(-1).condition += '改稿';
  assert.equal(restoreGame(JSON.stringify(game), edited), null);
  assert.deepEqual(restoreGame(JSON.stringify(game), everyone.questions), game);
  const used = new Set();
  for (let i = 0; i < 64; ++i) {
    if (game.screen === 'results') game = advanceGame(game, { type: 'CONTINUE' }, all);
    assert.match(game.questionId, /^us-everyone-/);
    used.add(game.questionId);
    for (const action of [{ type: 'ANSWER', choice: '2' }, { type: 'RECEIVE' }, { type: 'REVEAL', prediction: '1' }, { type: 'TOGGLE_CONDITION' }, { type: 'ADVANCE' }]) {
      game = advanceGame(game, action, all);
    }
    assert.equal(game.completedTurns[i].playerId, 'p' + (i % 4 + 1));
  }
  assert.equal(used.size, 64);
  assert.deepEqual(restoreGame(JSON.stringify(game), all), game);
  assert.notEqual(advanceGame(game, { type: 'CONTINUE' }, all).questionId, game.questionId);
});

test('six Live players get five fresh everyone candidates even at turn 60', () => {
  const room = createRoom({ code: 'AAA222' });
  const ids = Array.from({ length: 6 }, (_, i) => joinRoom(room, '人' + i).playerId);
  const send = (id, type, extra = {}) => assert.ok(handleMessage(room, id, { type, ...extra }, all).changed, type);
  send(ids[0], 'start', { audience: 'everyone', rounds: 10 });
  const played = new Set();
  for (let i = 0; i < 60; i++) {
    const main = ids[i % 6];
    const { candidates } = viewFor(room, main, all);
    assert.equal(new Set(candidates.map(c => c.id)).size, 5);
    assert.ok(candidates.every(c => c.id.startsWith('us-everyone-') && !played.has(c.id)));
    assert.equal(viewFor(room, ids[(i + 1) % 6], all).candidates, null);
    const questionId = candidates[0].id;
    played.add(questionId);
    send(main, 'pick', { questionId });
    send(main, 'answer', { choice: '2', reason: 'その日の気分で決めたい' });
    for (const id of ids) if (id !== main) send(id, 'guess', { choice: '1' });
    send(main, 'reveal');
    send(main, 'advance');
  }
  assert.equal(viewFor(room, ids[0], all).screen, 'results');
  assert.equal(played.size, 60);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildUsDataset, readEdits } from './build-us-dataset.mjs';
import { validateClockGame, validateOddGame, validateUsDataset, validateUsGames } from './verify-us-dataset.mjs';
import { SYNC_CARDS } from '../shared/us-sync-cards.mjs';
import { ODD_CARDS } from '../shared/us-odd-cards.mjs';
import { CLOCK_CARDS } from '../shared/us-clock-cards.mjs';
import { playableCards } from '../us/deck.mjs';

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const data = read('shared/questions/us.json');
const manifest = read('shared/series-manifest.json');

test('all 316 individual game adaptations reproduce exactly from the preserved source and editorial records', () => {
  assert.deepEqual(buildUsDataset(), data);
  assert.equal(data.publicationStatus, 'published');
  assert.ok(data.questions.every(card => card.reviewStatus === 'approved'));
  assert.deepEqual(validateUsDataset(data, manifest), []);
  assert.equal(data.questions.filter(card => card.audience === 'family').length, 166);
  assert.equal(data.questions.filter(card => card.audience === 'friends').length, 150);
  assert.equal(new Set(data.questions.map(card => `${card.origin.series}/${card.origin.id}`)).size, 316);
  assert.equal(playableCards(data, manifest.series.us).cards.length, 316);
  for (const card of data.questions) {
    assert.deepEqual(card.options, [{ id: '1', text: 'そう' }, { id: '2', text: 'ちがう' }], card.id);
    assert.doesNotMatch(card.prompt, /べき/u, card.id);
  }
});

test('adaptation tables reject missing rows, duplicate origins and incomplete choices instead of generating filler', () => {
  const row = '1|問い|そう|ちがう|追加条件';
  assert.equal(readEdits(row, 1).size, 1);
  assert.equal(readEdits('1|最初。\\n次の文。|そう|ちがう|条件の文。', 1).get(1).prompt, '最初。\n次の文。');
  const binary = readEdits(row, 1).get(1);
  assert.deepEqual(binary.options, [{ id: '1', text: 'そう' }, { id: '2', text: 'ちがう' }]);
  assert.equal(binary.condition, '追加条件');
  assert.throws(() => readEdits('1|問い|ちがう|そう|追加条件', 1), /順番/u);
  assert.throws(() => readEdits(row, 2), /2問/u);
  assert.throws(() => readEdits(`${row}\n${row}`, 1), /対応/u);
  assert.throws(() => readEdits('1|問い|そう|ちがう||追加条件', 1), /対応/u);
  assert.throws(() => readEdits('1|問い|そう|追加条件', 1), /対応/u);
  assert.throws(() => readEdits('1|問い|そう|ちがう|その他|追加条件', 1), /対応/u);
});

// Exercise drafts independently of the current release decision.
const draft = {
  ...data, publicationStatus: 'unpublished',
  questions: data.questions.map(card => ({ ...card, reviewStatus: 'pending' })),
};

test('v3 preview includes every pending card without changing its release status', () => {
  const release = { status: 'unpublished', developmentPreview: true, draftPreview: true };
  const preview = playableCards(draft, release);
  assert.equal(preview.available, true);
  assert.equal(preview.cards.length, 316);
  assert.ok(preview.cards.every(card => card.reviewStatus === 'pending'));
  assert.equal(playableCards(draft, { ...release, draftPreview: false }).cards.length, 0);
  assert.equal(playableCards(draft, { ...release, developmentPreview: false }).available, false);
});

test('publishing cannot include pending adaptations', () => {
  const published = { ...draft, publicationStatus: 'published' };
  const publishedManifest = structuredClone(manifest);
  publishedManifest.series.us.status = 'published';
  assert.ok(validateUsDataset(published, publishedManifest).some(issue => issue.includes('未承認')));
  assert.equal(playableCards(published, publishedManifest.series.us).cards.length, 0);
});

test('the release gate rejects both preview flags and changed content marked as approved', () => {
  for (const flag of ['developmentPreview', 'draftPreview']) {
    const changed = structuredClone(manifest);
    changed.series.us[flag] = true;
    assert.ok(validateUsDataset(data, changed).some(issue => issue.includes('プレビュー')));
    assert.equal(playableCards({ ...draft, publicationStatus: 'published' }, changed.series.us).cards.length, 0);
  }
  const edited = structuredClone(data);
  edited.questions[0].condition += '変更';
  assert.ok(validateUsDataset(edited, manifest).some(issue => issue.includes('承認時')));
});

test('drifted origins, lost cards and malformed or repeated options are detected', () => {
  for (const alter of [
    value => { value.questions.pop(); },
    value => { value.questions[0].origin.textSha256 = '0'.repeat(64); },
    value => { value.questions[1].origin = value.questions[0].origin; },
    value => { value.questions[0].options[1].text = value.questions[0].options[0].text; },
    value => { value.questions[0].options[0].id = '4'; },
    value => { value.questions[1].condition = value.questions[0].condition; },
  ]) {
    const changed = structuredClone(data); alter(changed);
    assert.ok(validateUsDataset(changed, manifest).length > 0);
  }
});

test('retired routes keep explicit matching Us links without loading the old question app', () => {
  for (const series of ['family', 'friends']) {
    assert.equal(manifest.series[series].status, 'archived');
    assert.equal(manifest.series[series].replacement, 'us');
    for (const filename of ['index.html', 'howto.html']) {
      const html = readFileSync(new URL(`../${series}/${filename}`, import.meta.url), 'utf8');
      assert.ok(html.includes(`../us/?deck=${series}`));
      assert.ok(!html.includes('shared/app.js'));
      assert.ok(html.includes('archive/family-friends-before-us-v3'));
    }
  }
});

test('the prize and split sets are complete and cannot be released while pending', () => {
  assert.deepEqual(validateUsGames(manifest), []);
  assert.ok(SYNC_CARDS.every(card => card.reviewStatus === 'approved'));
  const pending = structuredClone(SYNC_CARDS);
  pending[0].reviewStatus = 'pending';
  assert.ok(validateUsGames(manifest, pending).some(message => message.includes('未承認')));
  assert.ok(validateUsGames(manifest, SYNC_CARDS.slice(1)).length);
  for (const mutate of [
    card => { card.solo[1] = card.solo[0]; },
    card => { card.split.pop(); },
    card => { card.prompt = ''; },
    card => { card.prompt += '変更'; },
    card => { card.reviewStatus = 'invalid'; },
  ]) {
    const cards = structuredClone(SYNC_CARDS);
    mutate(cards[1]);
    assert.ok(validateUsGames(manifest, cards).length);
  }
});

test('おしゃべり時計 releases only the approved set of twenty-four prompts', () => {
  assert.deepEqual(validateClockGame(manifest), []);
  for (const mutate of [
    cards => { cards[1].reviewStatus = 'pending'; },
    cards => { cards[1].prompt = cards[0].prompt; },
    cards => { cards[1].prompt += '変更'; },
    cards => { cards.pop(); },
  ]) {
    const cards = structuredClone(CLOCK_CARDS);
    mutate(cards);
    assert.ok(validateClockGame(manifest, cards).length);
  }
});

test('まぎれもの releases only the approved set of twenty complete question pairs', () => {
  assert.deepEqual(validateOddGame(manifest), []);
  for (const mutate of [
    card => { card.reviewStatus = 'pending'; },
    card => { card.options[1] = card.options[0]; },
    card => { card.options.pop(); },
    card => { card.questions[1] = card.questions[0]; },
    card => { card.questions[0] += '変更'; },
  ]) {
    const cards = structuredClone(ODD_CARDS);
    mutate(cards[1]);
    assert.ok(validateOddGame(manifest, cards).length);
  }
});

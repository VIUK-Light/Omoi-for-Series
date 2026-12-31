import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { series, decks, deckCards, readSeries, editionFor, sheetsFor, pdfName, validEdition } from '../print/decks.mjs';
import { paperMarkup } from '../print/paper.mjs';
import { drawSheet, selectedSheets } from '../print/picker.mjs';
import { couplesPool } from '../couples/pool.mjs';

const read = async key => JSON.parse(await readFile(new URL('../shared/' + key + '.json', import.meta.url)));
const deck = key => decks.find(d => d.key === key);
const lite = deck('couples-lite');

test('only the three question series are printable, once per question and mode', async () => {
  assert.deepEqual(series.map(s => s.id), ['couples', 'adults', 'self-care']);
  for (const id of ['us', 'teens', 'family', 'friends']) {
    await assert.rejects(readSeries(id, () => assert.fail('must not load data')), /対象外/);
  }
  for (const { id } of series) {
    const questions = await readSeries(id, read);
    const source = await read('questions/' + id);
    const approved = Array.isArray(source) ? source : source.questions.filter(q => q.reviewStatus === 'approved');
    const ids = [];
    for (const d of decks.filter(d => d.series === id && !d.exclude)) {
      const cards = deckCards(d, questions);
      const edition = await editionFor(cards);
      const sheets = sheetsFor(d, cards, edition);
      assert.equal(sheets.length, Math.ceil(cards.length / d.size));
      assert.equal(sheets.flat().filter(Boolean).length, cards.length);
      assert.ok(cards.every(c => c.prompts.length >= (d.size === 2 ? 2 : 1)));
      ids.push(...cards.map(c => c.id));
    }
    assert.deepEqual(ids.sort(), approved.map(q => q.id).sort());
  }
});

test('filtered letters use the Web allowlist and retain every discussion prompt in order', async () => {
  const d = deck('couples-deep-filtered');
  const questions = await readSeries('couples', read);
  const cards = deckCards(d, questions);
  const prompts = (await read('followups/couples')).discussionQuestions;
  assert.deepEqual(cards.map(c => c.id), couplesPool(questions, 'deep', true).map(c => c.id));
  const letter = deckCards(deck('couples-deep'), questions).find(c => c.id === 'editorial-couples-episode-155');
  assert.ok(letter);
  assert.ok(!cards.some(c => c.id === letter.id));
  for (const card of cards) {
    assert.deepEqual(card.prompts.slice(1), prompts[card.id].slice(1));
  }
  const previous = await editionFor([...cards, letter]);
  const edition = await editionFor(cards, previous);
  assert.deepEqual(edition.removed, [previous.last]);
  assert.deepEqual(sheetsFor(d, cards, edition, true), []);
  assert.equal(previous.last, 21);
  const available = sheetsFor(d, cards, edition).flat().filter(Boolean);
  assert.doesNotMatch(paperMarkup(d, edition, sheetsFor(d, cards, edition)), /卑猥|嫉妬して怒った|CF-021/);
  assert.throws(() => selectedSheets(d, available, [letter.id]), /対象外/);
  assert.ok(drawSheet(d, available, new Set()).questions.every(c => c.id !== letter.id));
});

test('unpublished and unapproved content cannot enter a preview or PDF', async () => {
  const manifest = await read('series-manifest');
  manifest.series.couples.status = 'unpublished';
  assert.deepEqual(await readSeries('couples', async key => {
    assert.equal(key, 'series-manifest');
    return manifest;
  }), []);
  const data = await read('questions/adults');
  data.questions[0].reviewStatus = 'pending';
  const approved = await readSeries('adults', key => key === 'questions/adults' ? data : read(key));
  assert.ok(!approved.some(c => c.id === data.questions[0].id));
  for (const field of ['reviewStatus', 'discussionReviewStatus']) {
    const follow = await read('followups/couples');
    follow[field] = 'pending';
    await assert.rejects(readSeries('couples', key => key === 'followups/couples' ? follow : read(key)), /未承認/);
  }
});

const card = id => ({ id, paragraphs: ['質問' + id], prompts: ['理由は？'] });

test('manual printing keeps pick order, skips gaps and rejects missing cards', async () => {
  for (const d of [lite, deck('couples-deep-filtered')]) {
    const all = Array.from({ length: d.size + 2 }, (_, i) => card(String(i)));
    const cards = all.slice(1);
    const edition = await editionFor(cards, await editionFor(all));
    const available = sheetsFor(d, cards, edition).flat().filter(Boolean);
    const ids = available.map(c => c.id).reverse();
    const sheets = selectedSheets(d, available, [ids[0], ...ids]);
    assert.equal(sheets.length, 2);
    assert.deepEqual(sheets.flat().filter(Boolean), [...available].reverse());
    assert.deepEqual(sheets[1], [available[0], ...Array(d.size - 1).fill(null)]);
    assert.deepEqual(selectedSheets(d, available, []), []);
    assert.throws(() => selectedSheets(d, available, ['0']), /対象外/);
  }
});

test('random printing fills one sheet from the permitted pool and draws unseen cards first', async () => {
  for (const d of decks) {
    const cards = deckCards(d, await readSeries(d.series, read));
    const seen = new Set();
    let history;
    for (let i = 0; i < Math.ceil(cards.length / d.size) + 1; i++) {
      const { questions, usedIds } = drawSheet(d, cards, history);
      const ids = questions.map(q => q.id);
      assert.equal(new Set(ids).size, Math.min(d.size, cards.length));
      assert.ok(questions.every(q => cards.includes(q)));
      assert.equal(ids.filter(id => !seen.has(id)).length, Math.min(d.size, cards.length - seen.size));
      for (const id of ids) seen.add(id);
      history = usedIds;
    }
    assert.equal(seen.size, cards.length);
    assert.deepEqual(drawSheet(d, cards.slice(0, 1)).questions, cards.slice(0, 1));
  }
});

test('print breaks keep quoted phrases together without changing the card or its edition', async () => {
  const cards = [{ id: 'quote', paragraphs: ['「本当？」\nって言われたら？'], prompts: ['「うん」\nって、答える？'] }];
  const edition = await editionFor(cards);
  const html = paperMarkup(lite, edition, sheetsFor(lite, cards, edition));
  assert.ok(html.includes('「本当？」って\n言われたら？'));
  assert.ok(html.includes('「うん」って、\n答える？'));
  assert.equal(cards[0].paragraphs[0], '「本当？」\nって言われたら？');
  assert.equal(await editionFor(cards, edition), edition);
});

test('reordering and rewrapping do not renumber cards, edits and withdrawals yield a compact update', async () => {
  const cards = Array.from({ length: 18 }, (_, i) => card(String(i + 1)));
  const first = await editionFor(cards);
  assert.equal(first.version, 1);
  assert.deepEqual(first.changed, []);
  const wrapped = structuredClone(cards);
  wrapped[2].paragraphs[0] = '質\n問3';
  assert.equal(await editionFor(wrapped.reverse(), first), first);
  const next = cards.slice(1);
  next[0].prompts = ['別の問い'];
  next[16].paragraphs = ['本文を修正'];
  next.push(card('new'));
  const second = await editionFor(next, first);
  assert.equal(second.version, 2);
  assert.deepEqual(second.removed, [1]);
  assert.deepEqual(second.changed, [2, 18, 19]);
  assert.equal(second.slots[0].number, 19);
  assert.equal(second.slots[17].number, 18);
  const changes = sheetsFor(lite, next, second, true);
  assert.equal(changes.length, 1);
  assert.deepEqual(changes[0].filter(Boolean).map(c => c.number), ['C-019', 'C-002', 'C-018']);
  assert.equal(pdfName(lite, second, 'changes'), 'omoi-couples-lite-v2-changes.pdf');
  assert.match(paperMarkup(lite, second, changes, true), /第1版からの変更分/);
  assert.equal(await editionFor(next, second), second);
  const third = await editionFor(next.slice(1), second);
  assert.deepEqual(third.removed, [2]);
  assert.deepEqual(sheetsFor(lite, next.slice(1), third, true), []);
  await assert.rejects(editionFor([card('a'), card('a')]), /重複/);
});

test('card content is text, and never loads HTML or illustrations from the questions', async () => {
  const cards = [card('<img src=x>')];
  const edition = await editionFor(cards);
  const html = paperMarkup(lite, edition, sheetsFor(lite, cards, edition));
  assert.match(html, /&lt;img src=x&gt;/);
  assert.doesNotMatch(html, /<img src=x|shared\/art/);
});

test('catalog validation rejects duplicate numbers and inconsistent update lists', async () => {
  const edition = await editionFor([card('a'), card('b')]);
  assert.ok(validEdition(edition));
  assert.ok(!validEdition({ ...edition, changed: [3] }));
  assert.ok(!validEdition({ ...edition, removed: [1] }));
  assert.ok(!validEdition({ ...edition, last: 1 }));
  edition.slots[1].number = 1;
  assert.ok(!validEdition(edition));
});

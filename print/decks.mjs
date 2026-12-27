import { couplesPool } from '../couples/pool.mjs';
import { assertDisplayCopy, displayTextForQuestion } from '../shared/display-copy.mjs';
import { assertQuestionDataset, canShowReviewedContent, mergeLegacyFollowUps } from '../shared/content-policy.mjs';
import { filterQuestions, intensityForQuestion } from '../shared/question-engine.mjs';

// A new game in the series manifest must never become printable implicitly.
export const series = [
  { id: 'couples', name: 'Couples', description: '恋人とふたりで' },
  { id: 'adults', name: 'Adults', description: '大人のふたりで' },
  { id: 'self-care', name: 'Self-Care', description: 'ひとりで' },
];

export const decks = [
  { series: 'couples', mode: 'lite', title: 'ふたりの話', prefix: 'C' },
  { series: 'couples', mode: 'deep', title: '恋の相談室', prefix: 'CF', exclude: true },
  { series: 'couples', mode: 'deep', title: '恋の相談室', prefix: 'CD' },
  { series: 'adults', mode: 'lite', title: 'Lite', prefix: 'AL' },
  { series: 'adults', mode: 'deep', title: 'Deep', prefix: 'AD' },
  { series: 'self-care', mode: 'lite', title: 'Lite', prefix: 'SL' },
  { series: 'self-care', mode: 'deep', title: 'Deep', prefix: 'SD' },
].map(deck => ({
  ...deck,
  name: series.find(s => s.id === deck.series).name,
  key: `${deck.series}-${deck.mode}${deck.exclude ? '-filtered' : ''}`,
  size: deck.series === 'couples' && deck.mode === 'deep' ? 2 : 8,
}));

export async function readSeries(id, read) {
  if (!series.some(s => s.id === id)) throw new Error('印刷対象外のシリーズです。');
  const release = (await read('series-manifest')).series[id];
  if (release?.status !== 'published') return [];
  if (release.questionFile !== id + '.json') throw new Error('公開対象を確認してください。');
  const data = await read('questions/' + id);
  let questions;
  if (id === 'couples') {
    if (release.followUpFile !== 'couples.json') throw new Error('追加の問いを確認してください。');
    const follow = await read('followups/couples');
    if (follow.reviewStatus !== 'approved' || follow.discussionReviewStatus !== 'approved') {
      throw new Error('追加の問いは未承認です。');
    }
    questions = mergeLegacyFollowUps(data, follow, id);
  } else {
    assertQuestionDataset(data, id, { published: true });
    questions = data.questions.filter(q => canShowReviewedContent(q.reviewStatus));
  }

  const entries = assertDisplayCopy(await read('display-copy/' + id), id, data.questions ?? data);
  return questions.map(q => {
    // A short card has the same line width as the phone. Letters keep their paragraphs.
    const letter = id === 'couples' && intensityForQuestion(q) === 'deep';
    if (letter && !q.followUps?.length) throw new Error(`${id}/${q.id}: 相談の追加の問いが必要です。`);
    const text = field => displayTextForQuestion(q, field, entries, !letter);
    const paragraphs = letter ? text('text').split(/\n{2,}/).map(p => p.replaceAll('\n', '')) : [text('text')];
    const prompts = [text('followUp'), ...(q.followUps ?? []).slice(1)];
    if (!q.id || paragraphs.some(p => !p.trim()) || prompts.some(p => !p?.trim())) {
      throw new Error(`${id}/${q.id}: 質問と追加の問いが必要です。`);
    }
    return { id: q.id, level: q.level, intensity: q.intensity, paragraphs, prompts };
  });
}

export function deckCards(deck, questions) {
  const cards = deck.series === 'couples'
    ? couplesPool(questions, deck.mode, deck.exclude)
    : filterQuestions(questions, { intensity: deck.mode });
  return cards.map(({ id, paragraphs, prompts }) => ({ id, paragraphs, prompts }));
}

export const cardNumber = (deck, n) => deck.prefix + '-' + String(n).padStart(3, '0');
export const pdfName = (deck, edition, part) => `omoi-${deck.key}-v${edition.version}-${part}.pdf`;

export function validEdition(state) {
  if (!Number.isSafeInteger(state?.version) || state.version < 1 ||
      !Number.isSafeInteger(state.last) || state.last < 0 ||
      !Array.isArray(state.slots) || !Array.isArray(state.changed) || !Array.isArray(state.removed)) return false;
  const numberOK = n => Number.isSafeInteger(n) && n > 0 && n <= state.last;
  const ids = new Set(), numbers = new Set();
  for (const entry of state.slots) {
    if (entry === null) continue;
    if (!entry || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) ||
        !numberOK(entry.number) || numbers.has(entry.number) || !/^[a-f0-9]{64}$/.test(entry.hash)) return false;
    ids.add(entry.id);
    numbers.add(entry.number);
  }
  return state.changed.every(n => numbers.has(n)) && state.removed.every(n => numberOK(n) && !numbers.has(n));
}

async function fingerprint(card) {
  const bytes = new TextEncoder().encode(JSON.stringify(card, (_, value) =>
    typeof value === 'string' ? value.replaceAll('\n', '') : value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}

// A slot is a physical position. Numbers survive edits and are never reused,
// even when a new question takes the place of a withdrawn one.
export async function editionFor(cards, previous) {
  const byId = new Map(cards.map(card => [card.id, card]));
  if (byId.size !== cards.length) throw new Error('印刷する質問IDが重複しています。');
  const hashes = new Map(await Promise.all(cards.map(async card => [card.id, await fingerprint(card)])));
  let last = previous?.last ?? 0;
  const changed = [], removed = [];
  const slots = (previous?.slots ?? []).map(entry => {
    if (!entry) return null;
    const { id, number, hash } = entry;
    if (!byId.delete(id)) {
      removed.push(number);
      return null;
    }
    if (hash !== hashes.get(id)) changed.push(number);
    return { id, number, hash: hashes.get(id) };
  });
  for (const id of byId.keys()) {
    const index = slots.indexOf(null);
    const entry = { id, number: ++last, hash: hashes.get(id) };
    slots[index < 0 ? slots.length : index] = entry;
    changed.push(entry.number);
  }
  // Unrelated deployments keep the previous change pack available.
  if (previous && !changed.length && !removed.length) return previous;
  return {
    version: (previous?.version ?? 0) + 1, last, slots,
    changed: previous ? changed : [], removed,
  };
}

export function sheetsFor(deck, cards, edition, changes = false) {
  const byId = new Map(cards.map(card => [card.id, card]));
  let list = edition.slots;
  if (changes) list = list.filter(entry => entry && edition.changed.includes(entry.number));
  const sheets = [];
  for (let i = 0; i < list.length; i += deck.size) {
    const sheet = Array.from({ length: deck.size }, (_, k) => {
      const entry = list[i + k];
      if (!entry) return null;
      const card = byId.get(entry.id);
      if (!card) throw new Error('印刷版と公開データが一致しません。');
      return { ...card, number: cardNumber(deck, entry.number) };
    });
    if (sheet.some(Boolean)) sheets.push(sheet);
  }
  return sheets;
}

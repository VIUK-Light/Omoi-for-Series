export const DECK_LABELS = Object.freeze({ everyone: 'だれとでも', family: '家族', friends: '友人' });
export const isUsDeck = value => typeof value === 'string' && Object.hasOwn(DECK_LABELS, value);

// Both game engines store answers and predictions as IDs 1 and 2 in this order.
export const US_CHOICES = Object.freeze(['そう', 'ちがう']);

export function assertGameDataset(data) {
  if (data?.schemaVersion !== 1 || data.series !== 'us' || !['published', 'unpublished'].includes(data.publicationStatus)
      || !Array.isArray(data.questions) || !data.questions.length) throw new Error('Usの質問データの形式を確認してください。');
  const ids = new Set();
  for (const card of data.questions) {
    if (!card || typeof card.id !== 'string' || !card.id || ids.has(card.id) || !isUsDeck(card.audience)
      || typeof card.prompt !== 'string' || !card.prompt.trim() || typeof card.condition !== 'string' || !card.condition.trim()
      || !Array.isArray(card.options) || card.options.length !== US_CHOICES.length
      || US_CHOICES.some((label, index) => card.options[index]?.id !== String(index + 1) || card.options[index].text !== label)
      || !['pending', 'approved'].includes(card.reviewStatus)) throw new Error('Usの問い・「そう」「ちがう」の2択・追加条件を確認してください。');
    ids.add(card.id);
  }
  return data;
}

export function playableCards(data, release) {
  assertGameDataset(data);
  if (!release || !['published', 'unpublished'].includes(release.status) || release.status !== data.publicationStatus) {
    throw new Error('Usの公開設定と質問データが一致していません。');
  }
  // A published release never includes drafts, even if a preview flag is left on.
  const preview = release.status === 'unpublished' && release.developmentPreview === true;
  if (release.status === 'unpublished' && !preview) return { available: false, cards: [] };
  return { available: true, cards: data.questions.filter(card => card.reviewStatus === 'approved' || (preview && release.draftPreview === true)) };
}

// Keep the 316 adaptations and their provenance independent of the new deck.
// Both /us/ and /online/ use the same release checks and card IDs.
export async function loadUsCards() {
  const [manifest, original, everyone] = await Promise.all([
    '../shared/series-manifest.json', '../shared/questions/us.json', '../shared/questions/us-everyone.json',
  ].map(async url => {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error('通信状態を確認して、もう一度お試しください。');
    return response.json();
  }));
  const release = manifest.series?.us;
  const legacy = playableCards(original, release);
  if (!legacy.available) return legacy;
  const extra = playableCards(everyone, release);
  const cards = [...legacy.cards, ...extra.cards];
  if (new Set(cards.map(card => card.id)).size !== cards.length
    || !Object.keys(DECK_LABELS).every(deck => cards.some(card => card.audience === deck))) {
    throw new Error('遊べる問いとデッキの対応を確認してください。');
  }
  return { available: true, cards };
}

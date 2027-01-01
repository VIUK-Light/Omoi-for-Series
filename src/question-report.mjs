import manifest from '../shared/series-manifest.json' with { type: 'json' };
import couples from '../shared/questions/couples.json' with { type: 'json' };
import followUps from '../shared/followups/couples.json' with { type: 'json' };
import adults from '../shared/questions/adults.json' with { type: 'json' };
import selfCare from '../shared/questions/self-care.json' with { type: 'json' };
import us from '../shared/questions/us.json' with { type: 'json' };
import everyone from '../shared/questions/us-everyone.json' with { type: 'json' };
import { SYNC_CARDS } from '../shared/us-sync-cards.mjs';
import { THEMES } from './couples-quiz-deck.mjs';

// Accept only published cards and their actual prompts. Never infer an ID
// from a player's text, a room, a URL, or an arbitrary client-supplied label.
const decks = new Map();
function register(series, card, parts) {
  if (manifest.series[series].status !== 'published') return;
  if (!decks.has(series)) decks.set(series, new Map());
  decks.get(series).set(card.id, { level: card.level, parts });
}
for (const card of couples) {
  const parts = ['main'];
  if (followUps.reviewStatus === 'approved' && followUps.questions[card.id]) parts.push('follow-up');
  const prompts = followUps.discussionQuestions?.[card.id];
  if (followUps.discussionReviewStatus === 'approved' && prompts) {
    // The first prompt is the common opening, followed by numbered questions.
    parts.push('stance', ...prompts.slice(1).map((_, i) => `extra-${i + 1}`));
  }
  register('couples', card, parts);
}
THEMES.forEach(([, cards], t) => cards.forEach((_, i) =>
  register('couples', { id: `quiz-${t}-${i}` }, ['main', 'follow-up'])));
for (const data of [adults, selfCare, us, everyone]) {
  if (data.publicationStatus !== 'published') continue;
  for (const card of data.questions) {
    if (card.reviewStatus !== 'approved') continue;
    register(data.series, card, ['main', data.series === 'us' ? 'condition' : 'follow-up']);
  }
}
for (const card of SYNC_CARDS) {
  if (card.reviewStatus === 'approved') register('us', card, ['solo', 'split']);
}

// Only take the identity of an approved, main deck question from room state.
// Live messages, follow-ups, guesses, sync cards and quizzes are not telemetry.
export function questionTurn(room) {
  const series = room.kind ?? 'us';
  const game = room.game;
  if (!game || game.followUp || game.mode === 'sync') return null;
  const code = game.questionId;
  if (!decks.get(series)?.get(code)?.parts.includes('main') || code.startsWith('quiz-')) return null;
  return { series, code, screen: game.screen };
}

// Called only after the game has accepted the action and changed state. Count
// a turn once, either on reveal or on a successful pass before reveal.
export function finishedQuestion(turn, action, next) {
  if (!turn) return null;
  const { series, code, screen } = turn;
  if (series === 'couples') {
    if (action === 'skip-consultation' && ['writing', 'predicting'].includes(screen) && next === 'writing') {
      return { productId: 2, code, skipped: true };
    }
    if (action === 'submit-prediction' && screen === 'predicting' && next === 'revealed') {
      return { productId: 2, code, skipped: false };
    }
  }
  if (series === 'us') {
    if (action === 'pass' && ['answer', 'ask', 'guess'].includes(screen) && next === 'pick') {
      return { productId: 3, code, skipped: true };
    }
    if (action === 'reveal' && screen === 'guess' && next === 'score') {
      return { productId: 3, code, skipped: false };
    }
  }
  if (series === 'adults' && screen === 'writing') {
    if (action === 'accept-pass' && next === 'writing') return { productId: 4, code, skipped: true };
    if (action === 'submit-entry' && next === 'revealed') return { productId: 4, code, skipped: false };
  }
  return null;
}

export function workspaceReport(body) {
  if (!body || typeof body !== 'object') return null;
  const { series, questionId, part, reason, note = '' } = body;
  const card = decks.get(series)?.get(questionId);
  if (!card?.parts.includes(part) || !['typo', 'inappropriate', 'factual', 'other'].includes(reason)
    || typeof note !== 'string' || note.length > 500 || note.includes('\0')) return null;

  // Workspace's Omoi inbox only accepts levels 2–4. Keep the exact source
  // level (or absence of one) in the Series code, including for level 1.
  const code = `series_${series}_${questionId}_${part}_${card.level ? 'L' + card.level : 'NA'}`;
  return { questionId: code, level: Math.max(2, card.level ?? 2), reason, note: note.trim() };
}

// Bound streamed requests too, even when the client omits Content-Length.
export async function readReport(request) {
  if (!request.body || request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return null;
  const bytes = new Uint8Array(8192);
  let size = 0;
  try {
    for await (const chunk of request.body) {
      if (size + chunk.length > bytes.length) return null;
      bytes.set(chunk, size);
      size += chunk.length;
    }
    return JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
  } catch {
    return null;
  }
}

import { chooseSessionQuestions, shuffle } from './question-engine.mjs';
import { SYNC_CARDS, SYNC_HAND_SIZE } from './us-sync-cards.mjs?v=approved-1';

const approvedCards = SYNC_CARDS.filter(card => card.reviewStatus === 'approved');

export const isSyncGame = key => key === 'solo' || key === 'split';

export function deal(category, players, previous = null, random = Math.random) {
  const { questions, usedIds } = chooseSessionQuestions(approvedCards, SYNC_HAND_SIZE, new Set(previous?.used), random);
  const game = {
    mode: 'sync', category, hand: questions.map(q => q.id), used: [...usedIds],
    match: (previous?.match ?? 0) + 1, turnIndex: 0, score: 0, streak: 0,
    totals: Object.fromEntries(players.map(p => [p.id, 0])),
    order: shuffle(players.map(p => p.id), random),
  };
  startRound(game, random);
  return game;
}

function startRound(game, random, lead) {
  const { category, turnIndex, order, hand } = game;
  const source = approvedCards.find(card => card.id === hand[turnIndex]);
  game.screen = 'sync-choose';
  game.picks = {};
  game.card = { prompt: source.prompt, options: source[category] };
  if (category === 'split') {
    // Rotate the blind player. After a hit, allow more lopsided splits.
    game.lead = lead ?? order[(order.indexOf(game.lead) + 1) % order.length];
    const half = Math.floor(order.length / 2);
    const min = Math.max(1, half - Math.max(game.streak, turnIndex > 0 ? 1 : 0));
    const sizes = Array.from({ length: order.length - 2 * min + 1 }, (_, i) => min + i);
    const alternatives = sizes.filter(n => n !== game.target);
    game.target = shuffle(alternatives.length ? alternatives : sizes, random)[0];
  }
}

// Used by both shared-phone handoffs and the room server. A pick is irrevocable.
export function submit(game, id, choice) {
  if (game.screen !== 'sync-choose' || !game.order.includes(id) || Object.hasOwn(game.picks, id)
    || !Number.isInteger(choice) || choice < 0 || choice >= game.card.options.length) return false;
  game.picks[id] = choice;
  if (Object.keys(game.picks).length < game.order.length) return true;
  const votes = Object.values(game.picks);
  if (game.category === 'solo') {
    for (const playerId of game.order) {
      const pick = game.picks[playerId];
      if (votes.filter(n => n === pick).length === 1) game.totals[playerId] += 3 - pick;
    }
  } else {
    const hit = votes.filter(n => n === 0).length === game.target;
    game.streak = hit ? game.streak + 1 : 0;
    if (hit) game.score++;
  }
  game.screen = 'sync-reveal';
  return true;
}

export function advance(game, random = Math.random, lead) {
  if (game.screen !== 'sync-reveal') return false;
  if (game.turnIndex + 1 === game.hand.length) finish(game);
  else {
    game.turnIndex++;
    startRound(game, random, lead);
  }
  return true;
}

// A pending vote is private and can be restarted. A revealed round has already
// been scored, even when a player who affected the outcome has since left.
export function resumeSyncRound(game, players, random = Math.random) {
  if (!isSyncGame(game?.category) || !['sync-choose', 'sync-reveal', 'sync-results'].includes(game.screen)) return false;
  const active = new Set(players.map(player => player.id));
  const order = game.order.filter(id => active.has(id));
  if (order.length < 2 || order.length !== players.length) return false;

  // Follow the original rotation, skipping departed seats. Re-indexing by
  // turnIndex after an earlier seat leaves would skip the current blind player.
  let lead;
  if (game.category === 'split') {
    const from = game.order.indexOf(game.lead) + (game.screen === 'sync-reveal' ? 1 : 0);
    lead = game.order.slice(from).find(id => active.has(id)) ?? order[0];
  }
  game.order = order;
  game.totals = Object.fromEntries(players.map(({ id }) => [id, game.totals[id]]));
  if (game.screen === 'sync-reveal') return advance(game, random, lead);
  if (game.screen === 'sync-choose') startRound(game, random, lead);
  return true;
}

export function finish(game, endedEarly = false) {
  game.screen = 'sync-results';
  game.endedEarly = endedEarly;
  game.picks = {};
  game.card = null;
}

// No future prompts, private votes, or target for the blind player.
export function syncView(game, id) {
  const { category, screen, turnIndex, match, totals, score, streak, lead, card, endedEarly } = game;
  const reveal = screen === 'sync-reveal';
  return {
    mode: 'sync', category, screen, turnIndex, match, totalTurns: game.hand.length,
    totals: { ...totals }, score, streak, lead, card: card && { ...card, id: game.hand[turnIndex] }, endedEarly,
    target: reveal || lead !== id ? game.target : undefined,
    submittedIds: game.order.filter(key => Object.hasOwn(game.picks, key)),
    picks: reveal ? { ...game.picks } : null,
  };
}

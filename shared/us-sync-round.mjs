import { chooseSessionQuestions, shuffle } from './question-engine.mjs';
import { SYNC_CARDS, SYNC_HAND_SIZE } from './us-sync-cards.mjs?v=approved-1';
import { ODD_CARDS } from './us-odd-cards.mjs?v=1';

const approved = cards => cards.filter(card => card.reviewStatus === 'approved');
const approvedCards = approved(SYNC_CARDS);
const oddCards = approved(ODD_CARDS);
const cardsFor = category => category === 'odd' ? oddCards : approvedCards;

export const isSyncGame = key => key === 'solo' || key === 'split' || key === 'odd';

// With two people, whoever isn't the odd one out already knows the answer.
export const minPlayers = category => category === 'odd' ? 3 : 2;

export function deal(category, players, previous = null, random = Math.random) {
  const { questions, usedIds } = chooseSessionQuestions(cardsFor(category), SYNC_HAND_SIZE, new Set(previous?.used), random);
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
  const source = cardsFor(category).find(card => card.id === hand[turnIndex]);
  game.screen = 'sync-choose';
  game.picks = {};
  if (category === 'odd') {
    // Draw every time: a rotation would tell the last people who is left.
    const [prompt, oddPrompt] = shuffle(source.questions, random);
    game.card = { prompt, oddPrompt, options: source.options };
    game.odd = shuffle(order, random)[0];
    game.votes = {};
    game.accused = null;
    return;
  }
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
  if (game.category === 'odd') {
    game.screen = 'sync-vote';
    return true;
  }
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

// Omoi Live: everyone, including the odd one out, votes for somebody else.
export function vote(game, id, target) {
  if (game.screen !== 'sync-vote' || !game.order.includes(id) || !game.order.includes(target)
    || id === target || Object.hasOwn(game.votes, id)) return false;
  game.votes[id] = target;
  const votes = Object.values(game.votes);
  if (votes.length < game.order.length) return true;
  const counts = game.order.map(key => votes.filter(value => value === key).length);
  const most = Math.max(...counts);
  const top = game.order.filter((_, i) => counts[i] === most);
  return accuse(game, top.length === 1 ? top[0] : null);
}

// One phone: the group points together and enters the outcome. null is a tie.
export function accuse(game, target) {
  if (game.screen !== 'sync-vote' || (target !== null && !game.order.includes(target))) return false;
  game.accused = target;
  if (target === game.odd) {
    for (const id of game.order) if (id !== game.odd) game.totals[id]++;
  } else game.totals[game.odd] += 2;
  game.screen = 'sync-reveal';
  return true;
}

export function advance(game, random = Math.random, lead) {
  if (game.screen !== 'sync-reveal') return false;
  nextRound(game, random, lead);
  return true;
}

function nextRound(game, random, lead) {
  if (game.turnIndex + 1 === game.hand.length) finish(game);
  else {
    game.turnIndex++;
    startRound(game, random, lead);
  }
}

// No further round needs to be dealt, so the totals can no longer change.
// Accepts a game or the view of one.
export function isLastWord({ screen, turnIndex, hand, totalTurns = hand?.length }) {
  return screen === 'sync-results' || (['sync-reveal', 'sync-vote'].includes(screen) && turnIndex + 1 === totalTurns);
}

export const canContinue = (game, count) => count >= (isLastWord(game) ? 2 : minPlayers(game.category));

// A pending vote is private and can be restarted. A revealed round has already
// been scored, even when a player who affected the outcome has since left.
export function resumeSyncRound(game, players, random = Math.random) {
  if (!isSyncGame(game?.category) || !['sync-choose', 'sync-vote', 'sync-reveal', 'sync-results'].includes(game.screen)) return false;
  const active = new Set(players.map(player => player.id));
  const order = game.order.filter(id => active.has(id));
  if (!canContinue(game, order.length) || order.length !== players.length) return false;

  // Follow the original rotation, skipping departed seats. Re-indexing by
  // turnIndex after an earlier seat leaves would skip the current blind player.
  let lead;
  if (game.category === 'split') {
    const from = game.order.indexOf(game.lead) + (game.screen === 'sync-reveal' ? 1 : 0);
    lead = game.order.slice(from).find(id => active.has(id)) ?? order[0];
  }
  game.order = order;
  game.totals = Object.fromEntries(players.map(({ id }) => [id, game.totals[id]]));
  // The group has already seen the question behind these answers. Skip the
  // round without scoring it instead of asking the same question again.
  if (['sync-reveal', 'sync-vote'].includes(game.screen)) nextRound(game, random, lead);
  else if (game.screen === 'sync-choose') startRound(game, random, lead);
  return true;
}

export function finish(game, endedEarly = false) {
  game.screen = 'sync-results';
  game.endedEarly = endedEarly;
  game.picks = {};
  game.card = null;
  if (game.category === 'odd') {
    game.votes = {};
    game.odd = null;
    game.accused = null;
  }
}

// No future prompts, private votes, or target for the blind player.
export function syncView(game, id) {
  const { category, screen, turnIndex, match, totals, score, streak, lead, card, endedEarly } = game;
  const reveal = screen === 'sync-reveal';
  const view = {
    mode: 'sync', category, screen, turnIndex, match, totalTurns: game.hand.length,
    totals: { ...totals }, score, streak, lead, card, endedEarly,
    target: reveal || lead !== id ? game.target : undefined,
    submittedIds: game.order.filter(key => Object.hasOwn(game.picks, key)),
    picks: reveal || screen === 'sync-vote' ? { ...game.picks } : null,
  };
  return category === 'odd' && card ? { ...view, ...oddView(game, id) } : view;
}

// Nobody is told that their question differs. They find out when the group's
// question opens; everyone else learns it only after the vote.
function oddView({ screen, card, odd, votes, accused, order }, id) {
  const { prompt, oddPrompt, options } = card;
  const ownPrompt = id === odd ? oddPrompt : prompt;
  if (screen === 'sync-choose') return { card: { prompt: ownPrompt, options } };
  const shared = { card: { prompt, options }, votedIds: order.filter(key => Object.hasOwn(votes, key)) };
  return screen === 'sync-vote' ? { ...shared, ownPrompt }
    : { ...shared, odd, oddPrompt, accused, votes: { ...votes } };
}

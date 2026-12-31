import { chooseSessionQuestions, shuffle } from './question-engine.mjs';
import { SYNC_CARDS } from './us-sync-cards.mjs?v=approved-2';
import { ODD_CARDS } from './us-odd-cards.mjs?v=1';
import { CLOCK_CARDS } from './us-clock-cards.mjs?v=1';

const approved = cards => cards.filter(card => card.reviewStatus === 'approved');
const approvedCards = approved(SYNC_CARDS);
const ownCards = { odd: approved(ODD_CARDS), clock: approved(CLOCK_CARDS) };
const cardsFor = category => ownCards[category] ?? approvedCards;

export const isSyncGame = key => ['solo', 'split', 'odd', 'clock'].includes(key);

// With two people, whoever isn't the odd one out already knows the answer.
export const minPlayers = category => category === 'odd' ? 3 : 2;

// Split lasts until its hearts run out, so ten cards are the finish line there.
export const handSize = category => category === 'split' ? 10 : 5;
// A larger group misses far more often. More hearts keep a match as long.
export const heartsFor = count => Math.max(3, count - 1);
// Three prizes for up to four people, four for a larger group.
const prizesFor = count => count > 4 ? 4 : 3;

// The first prize is worth the most. Doing exactly what you declared earns one more.
export function soloPoints({ card, picks, declared }, id) {
  const pick = picks[id];
  if (Object.values(picks).filter(n => n === pick).length > 1) return 0;
  return card.options.length - pick + Number(declared?.[id] === pick);
}

// Clock: seconds until the bell. Everybody has to say something first, so a
// larger group gets more time. Five of the six are used in a match.
export const COUNTDOWN_MS = 3000;
export const clockTargets = count => Array.from({ length: 6 }, (_, i) => Math.max(20, count * 5) + i * 5);

// Scored against the bell, not against each other. Ranking the players would
// favour whoever taps right after somebody else. `left` is in tenths of a second.
export const clockPoints = left => left == null ? 0 : left <= 20 ? 3 : left <= 50 ? 2 : left <= 100 ? 1 : 0;

export function deal(category, players, previous = null, random = Math.random) {
  const { questions, usedIds } = chooseSessionQuestions(cardsFor(category), handSize(category), new Set(previous?.used), random);
  const game = {
    mode: 'sync', category, hand: questions.map(q => q.id), used: [...usedIds],
    match: (previous?.match ?? 0) + 1, turnIndex: 0, score: 0, streak: 0,
    totals: Object.fromEntries(players.map(p => [p.id, 0])),
    order: shuffle(players.map(p => p.id), random),
  };
  if (category === 'split') {
    game.hearts = game.maxHearts = heartsFor(players.length);
    // The record survives replays, but not a change of game.
    game.best = (previous?.category === 'split' && previous.best) || 0;
  }
  if (category === 'clock') game.targets = shuffle(clockTargets(players.length), random).slice(0, game.hand.length);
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
  if (category === 'clock') {
    game.card = { prompt: source.prompt };
    game.target = game.targets[turnIndex];
    rewindClock(game);
    return;
  }
  game.card = { prompt: source.prompt, options: source[category].slice(0, prizesFor(order.length)) };
  if (category === 'solo') {
    game.screen = 'sync-declare';
    game.declared = {};
  }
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

// Solo: say what you'll take before picking. Nobody has to keep their word.
export function declare(game, id, choice) {
  if (game.screen !== 'sync-declare' || !game.order.includes(id) || Object.hasOwn(game.declared, id)
    || !Number.isInteger(choice) || choice < 0 || choice >= game.card.options.length) return false;
  game.declared[id] = choice;
  if (Object.keys(game.declared).length === game.order.length) game.screen = 'sync-choose';
  return true;
}

// One phone: somebody tapped the wrong name while entering the declarations.
export function redeclare(game) {
  if (game.category !== 'solo' || !['sync-declare', 'sync-choose'].includes(game.screen)
    || Object.keys(game.picks).length) return false;
  game.declared = {};
  game.screen = 'sync-declare';
  return true;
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
    for (const playerId of game.order) game.totals[playerId] += soloPoints(game, playerId);
  } else {
    const hit = votes.filter(n => n === 0).length === game.target;
    game.streak = hit ? game.streak + 1 : 0;
    if (hit) game.score++;
    else game.hearts--;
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

// Also used when the only phone was put away while the clock was running.
export function rewindClock(game) {
  game.screen = 'clock-ready';
  game.startsAt = null;
  game.pressed = {};
}

export function startClock(game, now = Date.now()) {
  if (game.screen !== 'clock-ready') return false;
  game.startsAt = now + COUNTDOWN_MS;
  game.screen = 'clock-run';
  return true;
}

// When the bell is due, or null while no clock is running. Safe for any game.
export const ringsAt = game => game?.screen === 'clock-run' ? game.startsAt + game.target * 1000 : null;

// A tap that arrives after the bell is too late, even if the bell itself has
// not been handled yet. It ends the round instead.
export function press(game, id, now = Date.now()) {
  if (game.screen !== 'clock-run' || !game.order.includes(id) || Object.hasOwn(game.pressed, id)
    || now < game.startsAt) return false;
  if (ring(game, now)) return true;
  game.pressed[id] = Math.ceil((ringsAt(game) - now) / 100);
  if (Object.keys(game.pressed).length === game.order.length) stopClock(game);
  return true;
}

export function ring(game, now = Date.now()) {
  const due = ringsAt(game);
  if (due === null || now < due) return false;
  stopClock(game);
  return true;
}

function stopClock(game) {
  for (const id of game.order) game.totals[id] += clockPoints(game.pressed[id]);
  game.screen = 'sync-reveal';
}

export function advance(game, random = Math.random, lead) {
  if (game.screen !== 'sync-reveal') return false;
  nextRound(game, random, lead);
  return true;
}

function nextRound(game, random, lead) {
  if (isLastRound(game)) finish(game);
  else {
    game.turnIndex++;
    startRound(game, random, lead);
  }
}

// Both accept a game or the view of one.
export const isLastRound = ({ turnIndex, hearts, hand, totalTurns = hand?.length }) =>
  turnIndex + 1 === totalTurns || hearts === 0;

// No further round needs to be dealt, so the totals can no longer change.
export const isLastWord = game => game.screen === 'sync-results'
  || (['sync-reveal', 'sync-vote'].includes(game.screen) && isLastRound(game));

export const canContinue = (game, count) => count >= (isLastWord(game) ? 2 : minPlayers(game.category));

// A pending vote is private and can be restarted. A revealed round has already
// been scored, even when a player who affected the outcome has since left.
export function resumeSyncRound(game, players, random = Math.random) {
  if (!isSyncGame(game?.category) || !['sync-declare', 'sync-choose', 'sync-vote', 'clock-ready', 'clock-run', 'sync-reveal', 'sync-results'].includes(game.screen)) return false;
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
  else if (game.screen !== 'sync-results') startRound(game, random, lead);
  return true;
}

export function finish(game, endedEarly = false) {
  game.screen = 'sync-results';
  game.endedEarly = endedEarly;
  game.picks = {};
  game.card = null;
  if (game.category === 'solo') game.declared = {};
  if (game.category === 'clock') game.pressed = {};
  if (game.category === 'split') {
    // Cards the group never reached stay fresh for the next match.
    const unseen = new Set(game.hand.slice(game.turnIndex + 1));
    game.used = game.used.filter(id => !unseen.has(id));
    game.newBest = !endedEarly && game.best > 0 && game.score > game.best;
    if (!endedEarly) game.best = Math.max(game.best ?? 0, game.score);
  }
  if (game.category === 'odd') {
    game.votes = {};
    game.odd = null;
    game.accused = null;
  }
}

// No future prompts, private votes, or target for the blind player.
export function syncView(game, id, now = Date.now()) {
  const { category, screen, turnIndex, match, totals, score, streak, lead, card, endedEarly } = game;
  const reveal = screen === 'sync-reveal';
  const view = {
    mode: 'sync', category, screen, turnIndex, match, totalTurns: game.hand.length,
    totals: { ...totals }, score, streak, lead, card: card && { ...card, id: game.hand[turnIndex] }, endedEarly,
    target: reveal || lead !== id ? game.target : undefined,
    submittedIds: game.order.filter(key => Object.hasOwn(game.picks, key)),
    picks: reveal || screen === 'sync-vote' ? { ...game.picks } : null,
  };
  if (category === 'solo') return { ...view, ...soloView(game) };
  if (category === 'split') {
    const { hearts, maxHearts, best, newBest } = game;
    return { ...view, hearts, maxHearts, best, newBest };
  }
  if (category === 'clock') return { ...view, ...clockView(game, now) };
  return category === 'odd' && card ? { ...view, ...oddView(game, id) } : view;
}

// Everybody declares at once. Until the last one, only who is done is public.
const soloView = ({ screen, order, declared = {} }) => ({
  declaredIds: order.filter(key => Object.hasOwn(declared, key)),
  declared: screen === 'sync-declare' ? null : { ...declared },
});

// Who has tapped is public. How close they were stays hidden until the bell.
// No time is sent either, except for the countdown before the clock starts.
const clockView = ({ screen, order, startsAt, pressed }, now) => ({
  startsIn: screen === 'clock-run' ? Math.max(0, startsAt - now) : 0,
  pressedIds: order.filter(key => Object.hasOwn(pressed, key)),
  pressed: screen === 'sync-reveal' ? { ...pressed } : null,
});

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

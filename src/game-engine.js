// Ported game logic for online mode (Cloudflare Workers)
// Based on us/game-engine.mjs

export const GAME_VERSION = 5;
export const DEFAULT_ROUNDS = 3;

export function createGame({ names, audience, rounds = DEFAULT_ROUNDS }, cards, random = Math.random) {
  if (!['family', 'friends'].includes(audience)) throw new Error('家族用か友人用を選んでください。');
  if (!Array.isArray(names) || names.length < 2 || names.length > 6) throw new Error('参加者は2〜6人で設定してください。');
  if (!Number.isSafeInteger(rounds) || rounds < 1) throw new Error('周回数を確認してください。');

  const players = names.map((name, index) => {
    const label = typeof name === 'string' ? name.trim() : '';
    if ([...label].length > 16) throw new Error('名前は16文字以内で入力してください。');
    return { id: `p${index + 1}`, name: label || `プレイヤー${index + 1}` };
  });

  const eligible = cards.filter(c => c.audience === audience);
  const deck = shuffle(eligible.map(c => c.id), random);
  if (!deck.length) throw new Error('この種類の問いがありません。');

  return {
    version: GAME_VERSION,
    audience,
    players,
    rounds,
    initialRounds: rounds,
    screen: 'choose',
    turnIndex: 0,
    questionId: deck[0],
    remainingIds: deck.slice(1),
    usedIds: [deck[0]],
    answer: null,
    correctIds: [],
    conditionOpen: false,
    completedTurns: [],
    endedEarly: false,
    guesses: {},
  };
}

export function totalTurns(state) { return state.players.length * state.rounds; }
export function mainPlayer(state) { return state.players[state.turnIndex % state.players.length]; }
export function currentCard(state, cards) { return cards.find(c => c.id === state.questionId); }

function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function advanceGame(state, action, cards, random = Math.random) {
  if (!state || !action) return state;
  const next = structuredClone(state);

  switch (action.type) {
    case 'ANSWER':
      if (state.screen !== 'choose') return state;
      if (!['1', '2'].includes(action.choice)) return state;
      next.answer = action.choice;
      next.screen = 'guess';
      return next;

    case 'RESELECT':
      if (state.screen !== 'guess') return state;
      next.answer = null;
      next.screen = 'choose';
      return next;

    case 'REVEAL':
      if (state.screen !== 'guess') return state;
      next.screen = 'score';
      return next;

    case 'ADVANCE':
      if (state.screen !== 'score') return state;
      next.completedTurns.push({
        playerId: mainPlayer(state).id,
        questionId: state.questionId,
        correctIds: [...state.correctIds],
      });
      next.answer = null;
      next.correctIds = [];
      next.conditionOpen = false;
      next.guesses = {};
      if (state.turnIndex + 1 === totalTurns(state)) {
        next.screen = 'results';
        return next;
      }
      next.turnIndex++;
      return nextCard(next, cards, random);

    case 'PASS':
      return nextCard(next, cards, random);

    case 'FINISH':
      next.screen = 'results';
      next.endedEarly = true;
      next.answer = null;
      next.correctIds = [];
      next.conditionOpen = false;
      return next;

    case 'CONTINUE':
      if (state.screen !== 'results' || state.endedEarly) return state;
      if (!Number.isSafeInteger((state.rounds + 1) * state.players.length)) return state;
      return nextCard({ ...structuredClone(state), rounds: state.rounds + 1, turnIndex: state.completedTurns.length }, cards, random);

    case 'TOGGLE_CONDITION':
      if (state.screen !== 'score') return state;
      next.conditionOpen = !state.conditionOpen;
      return next;

    default:
      return state;
  }
}

function nextCard(state, cards, random) {
  let remaining = [...state.remainingIds];
  let used = [...state.usedIds];
  const eligible = cards.filter(c => c.audience === state.audience).map(c => c.id);
  if (!remaining.length) {
    remaining = shuffle(eligible.filter(id => id !== state.questionId), random);
    if (!remaining.length) remaining = eligible;
    used = eligible.length > 1 ? [state.questionId] : [];
  }
  const questionId = remaining.shift();
  return {
    ...state,
    questionId,
    remainingIds: remaining,
    usedIds: [...used, questionId],
    screen: 'choose',
    answer: null,
    correctIds: [],
    conditionOpen: false,
    guesses: {},
  };
}

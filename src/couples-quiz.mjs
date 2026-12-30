// Couples Live only. Store the shuffled choices once, including across reconnects.
import { THEMES } from './couples-quiz-deck.mjs';

const LENGTHS = [5, 10, 20];
const DEFAULT_LENGTH = 10;
const POOLS = THEMES.map(([theme, cards], t) =>
  cards.map(([prompt, followUp, ...suggestions], i) =>
    ({ id: [t, i], theme, prompt, followUp, suggestions })));

function currentCard({ deck, turn }) {
  const id = deck[turn];
  // Older rooms stored a flat index into the original five groups of six.
  const [t, i] = typeof id === 'number' ? [Math.floor(id / 6), id % 6] : id;
  return POOLS[t][i];
}

export function quizLobbyView(room) {
  return {
    quizSelected: true, match: (room.quizMatch ?? 0) + 1,
    total: room.quizLength ?? DEFAULT_LENGTH, lengths: LENGTHS,
  };
}

const shuffle = values => {
  const items = [...values];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};

function newQuestion(game) {
  game.screen = 'quiz-writing';
  // Deal once: partners can't identify typed answers by comparing with their own list.
  game.suggestions = shuffle(currentCard(game).suggestions);
  game.answers = {};
  game.guesses = {};
}

function drawDeck(history, total) {
  const prompts = history.filter(r => r.quizPrompt).map(r => r.quizPrompt);
  const counts = new Map();
  for (const prompt of prompts) counts.set(prompt, (counts.get(prompt) ?? 0) + 1);
  const recent = new Set(prompts.slice(-Math.max(...LENGTHS)));
  const uses = card => counts.get(card.prompt) ?? 0;
  // Take one card per theme per pass. Rotate the least-played themes to the
  // front for short games, even if the host changes length between games.
  const groups = shuffle(POOLS).map(pool => ({
    plays: pool.reduce((sum, card) => sum + uses(card), 0),
    cards: shuffle(pool).sort((a, b) => uses(a) - uses(b)
      || Number(recent.has(a.prompt)) - Number(recent.has(b.prompt))),
  })).sort((a, b) => a.plays - b.plays);
  return Array.from({ length: total }, (_, i) => groups[i % groups.length].cards.shift().id);
}

function startQuiz(room) {
  const deck = drawDeck(room.history, room.quizLength ?? DEFAULT_LENGTH);
  room.quizMatch = (room.quizMatch ?? 0) + 1;
  room.game = {
    screen: 'quiz-ready', deck, turn: 0, ready: {},
    points: Object.fromEntries(room.players.map(p => [p.id, 0])),
  };
}

function scoreRound(room) {
  const g = room.game;
  const entries = room.players.map(({ id, name }) => {
    const other = room.players.find(p => p.id !== id);
    const guess = g.answers[other.id].options[g.guesses[id]];
    const correct = guess === g.answers[other.id].truth;
    const pickedDecoy = guess === g.answers[other.id].decoy;
    if (correct) g.points[id] += 2;
    else if (pickedDecoy) g.points[other.id]++;
    return { playerId: id, name, thought: g.answers[id].truth, guess, correct, pickedDecoy };
  });
  room.history.push({ quizPrompt: currentCard(g).prompt, entries });
  g.screen = 'quiz-revealed';
}

export function playQuiz(room, id, msg) {
  const g = room.game;
  const host = room.hostId === id;
  const all = obj => room.players.every(p => Object.hasOwn(obj, p.id));
  if (msg.type === 'quiz-select' && host && g.screen === 'waiting') {
    if (typeof msg.selected !== 'boolean' || !!g.quizSelected === msg.selected) return false;
    g.quizSelected = msg.selected;
    return true;
  }
  if (msg.type === 'quiz-length' && host && g.screen === 'waiting' && g.quizSelected) {
    const lobby = quizLobbyView(room);
    if (msg.match !== lobby.match || !LENGTHS.includes(msg.total) || msg.total === lobby.total) return false;
    room.quizLength = msg.total;
    return true;
  }
  if (msg.type === 'quiz-start' && g.screen === 'waiting' && host && room.players.length === 2 && room.players.every(p => p.online)) {
    startQuiz(room);
    return true;
  }
  if (!g.screen.startsWith('quiz-') || msg.match !== room.quizMatch || msg.turn !== g.turn) return false;
  switch (msg.type) {
    case 'quiz-ready':
      if (g.screen !== 'quiz-ready' || g.ready[id]) return false;
      g.ready[id] = true;
      if (all(g.ready)) newQuestion(g);
      return true;
    case 'quiz-submit': {
      if (g.screen !== 'quiz-writing' || g.answers[id] || !Array.isArray(msg.choices) || msg.choices.length !== 3) return false;
      const choices = msg.choices.map(s => typeof s === 'string' ? s.trim() : '');
      if (choices.some(s => !s || s.length > 40 || /[\r\n]/u.test(s))) return false;
      if (new Set(choices.map(s => s.normalize('NFKC').toLowerCase().replace(/\s/g, ''))).size !== 3) return false;
      // Only the author chooses the roles. Their partner only sees the shuffle.
      g.answers[id] = { truth: choices[0], decoy: choices[1], options: shuffle(choices) };
      if (all(g.answers)) g.screen = 'quiz-guess';
      return true;
    }
    case 'quiz-guess':
      if (g.screen !== 'quiz-guess' || Object.hasOwn(g.guesses, id) || ![0, 1, 2].includes(msg.index)) return false;
      g.guesses[id] = msg.index;
      if (all(g.guesses)) scoreRound(room);
      return true;
    case 'quiz-next':
      if (g.screen !== 'quiz-revealed' || !host) return false;
      if (g.turn + 1 === g.deck.length) g.screen = 'quiz-results';
      else { g.turn++; newQuestion(g); }
      return true;
    case 'quiz-again':
    case 'quiz-lobby':
      if (!host || g.screen !== 'quiz-results') return false;
      // Preserve the length even for a game started before the picker existed.
      room.quizLength = g.deck.length;
      if (msg.type === 'quiz-again') startQuiz(room);
      else room.game = { screen: 'waiting', quizSelected: true };
      return true;
    default: return false;
  }
}

export function quizView(room, id) {
  const g = room.game;
  const partner = room.players.find(p => p.id !== id);
  const { id: [themeIndex, cardIndex], theme, prompt, followUp, suggestions } = currentCard(g);
  const common = { match: room.quizMatch, turn: g.turn, total: g.deck.length, partnerName: partner.name, points: g.points };
  if (g.screen === 'quiz-results') return { ...common, rounds: room.history.slice(-g.deck.length) };
  common.quizId = `quiz-${themeIndex}-${cardIndex}`;
  if (g.screen === 'quiz-ready') return { ...common, prompt, ready: !!g.ready[id] };
  if (g.screen === 'quiz-writing') {
    const offset = id === room.hostId ? 0 : 5;
    const hand = (g.suggestions ?? suggestions).slice(offset, offset + 5);
    return { ...common, theme, prompt, suggestions: hand, submitted: !!g.answers[id] };
  }
  if (g.screen === 'quiz-guess') return {
    ...common, theme, prompt, options: g.answers[partner.id].options, guess: g.guesses[id] ?? null,
  };
  return { ...common, theme, prompt, followUp, entries: room.history.at(-1).entries };
}

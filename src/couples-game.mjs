// Pure flow for Couples online rooms. ふたり専用: both partners read the same
// question, write their own opinion privately, then predict the partner's
// stance (or thought, for Lite) while the opinions stay hidden. The round is
// revealed when both predictions are in. Deep (episode) questions then continue
// with up to three follow-up questions, each written and revealed one at a time.
// No Workers or DOM APIs live here, so node --test and the Durable Object run
// the exact same code. Lite and Deep clients look up question IDs locally.
// The separate quiz flow deals a shared prompt and scores the pair on the server.
import { playQuiz, quizLobbyView, quizView } from './couples-quiz.mjs';
import { COUPLES_SKIPPABLE_EPISODE } from '../shared/question-engine.mjs';

const MAX_ENTRIES = 200;
const STANCES = ['賛成', '反対'];
const MAX_DEEP_QUESTIONS = 3;

function emptyRound(questionId, deep, skipTo) {
  // Only the host supplies the replacement card. Neither player can pick a
  // different destination when skipping, even if the host has disconnected.
  const allowSkip = deep === true && questionId === COUPLES_SKIPPABLE_EPISODE
    && typeof skipTo === 'string' && skipTo.trim() && skipTo.trim() !== questionId;
  return {
    screen: 'writing', // writing | predicting | revealed | deep-writing | deep-revealed
    questionId,
    deep: deep === true,
    ...(allowSkip ? { skipTo: skipTo.trim() } : {}),
    entries: {}, // playerId -> { thought, stance? }
    predictions: {}, // playerId -> { prediction? , stancePrediction? }
    deepIndex: 0,
    deepTotal: 0,
    deepAnswers: {}, // index -> { playerId -> answer }
    endedBy: null,
  };
}

export function createRoom({ code, category, maxPlayers = 2 } = {}) {
  return {
    code,
    kind: 'couples',
    maxPlayers: Math.min(maxPlayers, 2),
    hostId: null,
    players: [],
    history: [],
    game: {
      quizSelected: category === 'quiz',
      screen: 'waiting', // waiting | writing | predicting | revealed | deep-writing | deep-revealed | ended
      questionId: null,
      deep: false,
      entries: {},
      predictions: {},
      deepIndex: 0,
      deepTotal: 0,
      deepAnswers: {},
      endedBy: null,
    },
    createdAt: Date.now(),
  };
}

function normalize(room) {
  const game = room?.game;
  if (!game) return;
  // Older rooms could archive a draft on a question change, and kept the
  // current round (including drafts) in game after the room had ended.
  if (room.recapVersion !== 1) {
    const history = Array.isArray(room.history) ? room.history : [];
    room.history = history.map(round => roundSummary(room, round)).filter(Boolean);
    room.recapVersion = 1;
  }
  if (game.screen === 'ended') {
    if (game.questionId) archiveCurrentRound(room);
    room.game = { screen: 'ended', endedBy: game.endedBy };
    return;
  }
  game.entries ??= {};
  game.predictions ??= {};
  game.deepAnswers ??= {};
  game.deepIndex ??= 0;
  game.deepTotal ??= 0;
}

export function joinRoom(room, name) {
  if (!room) throw new Error('ルームが見つかりません。');
  if (room.game?.screen === 'ended') throw new Error('このルームは終了しました。');
  const label = typeof name === 'string' ? name.trim() : '';
  if (!label) throw new Error('名前を入力してください。');
  if ([...label].length > 16) throw new Error('名前は16文字以内で入力してください。');
  // A partner who left mid-session can reclaim their own seat by entering the
  // same room code and name. The seat must be offline, so a live player's name
  // still cannot be taken over from another device.
  const returning = room.players.find(player => player.name === label);
  if (returning) {
    if (returning.online) throw new Error('その名前は使われています。別の名前にしてください。');
    return { playerId: returning.id, rejoined: true };
  }
  if (room.players.length >= room.maxPlayers) throw new Error('このルームはふたり専用です。');
  const playerId = `p${room.players.length + 1}`;
  room.players.push({ id: playerId, name: label, online: false });
  if (!room.hostId) room.hostId = playerId;
  return { playerId };
}

const trimField = (value, max) => {
  const text = typeof value === 'string' ? value.trim() : '';
  return text && text.length <= max ? text : null;
};

function bothSubmitted(room, answers) {
  return room.players.length === 2 && room.players.every(player => answers[player.id]);
}

// Live answers are keyed by player ID; archived answers are arrays. In both
// cases check the actual two seats and keep only fields used at reveal.
function pairFor(room, answers, read) {
  if (room.players.length !== 2 || room.players[0].id === room.players[1].id) return null;
  if (Array.isArray(answers) && answers.length !== 2) return null;
  const pair = [];
  for (const { id, name } of room.players) {
    const item = Array.isArray(answers) ? answers.find(row => row?.playerId === id) : answers?.[id];
    const fields = item && read(item);
    if (!fields) return null;
    pair.push({ playerId: id, name, ...fields });
  }
  return pair;
}

function roundSummary(room, round) {
  // The quiz already archives each pair at reveal, never its current drafts.
  if (round?.quizPrompt && !round.questionId) {
    const entries = pairFor(room, round.entries, ({ thought, guess, correct, pickedDecoy }) =>
      thought && guess && { thought, guess, correct, pickedDecoy });
    return entries && { quizPrompt: round.quizPrompt, entries };
  }
  if (!round?.questionId) return null;
  if (round.screen && !['revealed', 'deep-writing', 'deep-revealed', 'ended'].includes(round.screen)) return null;
  // Legacy ended rounds have no previous screen. Both predictions are the
  // reveal boundary: opinions alone were private, even with two submissions.
  const deep = round.deep === true;
  const entries = pairFor(room, round.entries, value => entryFor(deep, value));
  const predictions = pairFor(room, round.predictions, value => predictionFor(deep, value));
  if (!entries || !predictions) return null;
  const deepAnswers = [];
  let limit = deep ? MAX_DEEP_QUESTIONS : 0;
  if (round.screen === 'revealed') limit = 0;
  if (round.screen && round.deepIndex != null) {
    // While writing, only earlier follow-ups were revealed.
    const count = round.screen === 'deep-writing' ? round.deepIndex : round.deepIndex + 1;
    limit = Math.min(limit, count, round.deepTotal ?? limit);
  }
  for (let i = 0; i < limit; i++) {
    const pair = pairFor(room, round.deepAnswers?.[i], value => {
      const answer = trimField(value.answer ?? value, MAX_ENTRIES);
      return answer && { answer };
    });
    if (!pair) break; // Keep the original follow-up numbering.
    deepAnswers.push(pair);
  }
  return { questionId: round.questionId, deep, entries, predictions, deepAnswers };
}

function archiveCurrentRound(room) {
  const summary = roundSummary(room, room.game);
  if (summary) room.history.push(summary);
}

// The host selects the question from the usual Couples UI and hands its id
// over; the question text lives on the clients, never in the room state.
export function setQuestion(room, playerId, { questionId, deep, skipTo } = {}) {
  const result = { changed: false, announce: '' };
  if (!room || room.hostId !== playerId) return result;
  if (room.game?.screen === 'ended' || room.game?.screen.startsWith('quiz-')) return result;
  if (typeof questionId !== 'string' || !questionId.trim()) return result;
  normalize(room);
  archiveCurrentRound(room);
  room.game = emptyRound(questionId.trim(), deep, skipTo);
  result.changed = true;
  return result;
}

function entryFor(deep, msg) {
  const thought = trimField(msg.thought, MAX_ENTRIES);
  if (!thought) return null;
  const entry = { thought };
  if (deep) {
    // Deep: 事案への立場が必須。相手の立場の予想は次の画面で受け取る。
    if (!STANCES.includes(msg.stance)) return null;
    entry.stance = msg.stance;
  }
  return entry;
}

function predictionFor(deep, msg) {
  if (deep) {
    if (!STANCES.includes(msg.stancePrediction)) return null;
    return { stancePrediction: msg.stancePrediction };
  }
  const prediction = trimField(msg.prediction, MAX_ENTRIES);
  return prediction ? { prediction } : null;
}

// Every answer stays on the server until the whole pair is in; then the next
// screen is broadcast. The reveal carries both sides together.
export function handleMessage(room, playerId, msg) {
  const result = { changed: false, announce: '' };
  if (!room || !room.players.some(player => player.id === playerId)) return result;
  normalize(room);
  const game = room.game;
  const type = msg?.type;
  // A queued submission from the previous letter can arrive just after a skip.
  if (msg?.forQuestion !== undefined && msg.forQuestion !== game.questionId) return result;
  if (typeof type === 'string' && type.startsWith('quiz-')) {
    result.changed = playQuiz(room, playerId, msg);
    return result;
  }
  switch (type) {
    case 'set-question': {
      Object.assign(result, setQuestion(room, playerId, msg));
      return result;
    }
    case 'skip-consultation': {
      if (!game.skipTo || msg.forQuestion !== game.questionId) return result;
      // Discard this consultation, including any private submissions.
      room.game = emptyRound(game.skipTo, true);
      result.changed = true;
      result.announce = '次の相談に進みました。';
      return result;
    }
    case 'submit-entry': {
      if (game.screen !== 'writing') return result;
      const entry = entryFor(game.deep === true, msg);
      if (!entry) return result;
      game.entries[playerId] = entry;
      result.changed = true;
      if (bothSubmitted(room, game.entries)) {
        game.screen = 'predicting';
        result.announce = 'ふたりの意見がそろいました。相手の予想を書いてみましょう。';
      }
      return result;
    }
    case 'submit-prediction': {
      if (game.screen !== 'predicting') return result;
      const prediction = predictionFor(game.deep === true, msg);
      if (!prediction) return result;
      game.predictions[playerId] = prediction;
      result.changed = true;
      if (bothSubmitted(room, game.predictions)) {
        game.screen = 'revealed';
        result.announce = 'ふたりの答えがそろいました。';
      }
      return result;
    }
    case 'start-deep': {
      if (game.screen !== 'revealed' || playerId !== room.hostId || game.deep !== true) return result;
      const total = Math.min(MAX_DEEP_QUESTIONS, Math.max(0, Number(msg?.total) || 0));
      if (!total) return result;
      game.deepIndex = 0;
      game.deepTotal = total;
      game.deepAnswers = {};
      game.screen = 'deep-writing';
      result.changed = true;
      result.announce = '深い問いです。';
      return result;
    }
    case 'submit-deep': {
      if (game.screen !== 'deep-writing') return result;
      const answer = trimField(msg.answer, MAX_ENTRIES);
      if (!answer) return result;
      const index = game.deepIndex;
      game.deepAnswers[index] ??= {};
      game.deepAnswers[index][playerId] = answer;
      result.changed = true;
      if (bothSubmitted(room, game.deepAnswers[index])) {
        game.screen = 'deep-revealed';
        result.announce = 'ふたりの答えがそろいました。';
      }
      return result;
    }
    case 'next-deep': {
      if (game.screen !== 'deep-revealed' || playerId !== room.hostId) return result;
      if (game.deepIndex + 1 >= game.deepTotal) return result;
      game.deepIndex += 1;
      game.screen = 'deep-writing';
      result.changed = true;
      result.announce = '次の深い問いです。';
      return result;
    }
    case 'next': {
      const deepFinished = game.screen === 'deep-revealed' && game.deepIndex + 1 >= game.deepTotal;
      if ((game.screen !== 'revealed' && !deepFinished) || playerId !== room.hostId) return result;
      const questionId = typeof msg?.questionId === 'string' ? msg.questionId.trim() : '';
      archiveCurrentRound(room);
      if (questionId) {
        // 「次の問いへ」は待機画面を挟まず、そのまま次の問いを始める。
        room.game = emptyRound(questionId, msg.deep, msg.skipTo);
        result.changed = true;
        result.announce = '次の問いです。';
        return result;
      }
      // 種類を変えたいときだけ、これまでどおり選択画面へ戻す。
      room.game = {
        screen: 'waiting',
        questionId: null,
        deep: false,
        entries: {},
        predictions: {},
        deepIndex: 0,
        deepTotal: 0,
        deepAnswers: {},
        endedBy: null,
      };
      result.changed = true;
      return result;
    }
    case 'end': {
      if (game.screen === 'ended') return result;
      archiveCurrentRound(room);
      room.game = { screen: 'ended', endedBy: playerId };
      result.changed = true;
      result.announce = '今日はここまでにしました。';
      return result;
    }
    default:
      return result;
  }
}

// The view is the only state that leaves the server, and each partner gets
// their own. Before the reveal an entry exists only for its author; the other
// side sees a submitted/un-submitted marker alone.
export function viewFor(room, playerId) {
  normalize(room);
  const you = room.players.find(player => player.id === playerId) || null;
  const game = room.game;
  const both = room.players.map(player => player.id);
  const partnerId = both.find(id => id !== playerId) ?? null;
  const partnerName = room.players.find(player => player.id === partnerId)?.name ?? null;
  const view = {
    screen: game.screen,
    kind: 'couples',
    questionId: ['waiting', 'ended'].includes(game.screen) ? null : game.questionId ?? null,
    deep: game.deep === true,
    ...(game.skipTo ? { canSkip: true } : {}),
    you: you ? { id: you.id, name: you.name, host: you.id === room.hostId, online: you.online } : null,
    players: room.players.map(player => ({ id: player.id, name: player.name, host: player.id === room.hostId, online: player.online })),
  };
  if (game.screen.startsWith('quiz-') && you) return { ...view, ...quizView(room, playerId) };
  if (game.screen === 'waiting') {
    // The host's length selection belongs to the upcoming match.
    return game.quizSelected ? { ...view, ...quizLobbyView(room) } : view;
  }
  if (game.screen === 'ended') {
    return {
      ...view,
      endedBy: game.endedBy,
      endedByName: room.players.find(player => player.id === game.endedBy)?.name ?? null,
      rounds: room.history,
    };
  }
  if (game.screen === 'writing') {
    return {
      ...view,
      ownEntry: game.entries[playerId] ?? null,
      partnerSubmitted: Boolean(game.entries[partnerId]),
      partnerName,
    };
  }
  if (game.screen === 'predicting') {
    return {
      ...view,
      ownEntry: game.entries[playerId] ?? null,
      ownPrediction: game.predictions[playerId] ?? null,
      partnerPredictionSubmitted: Boolean(game.predictions[partnerId]),
      partnerName,
    };
  }
  // Both sides can revisit the published opinions throughout the follow-ups.
  // Never include the current follow-up answers until both players have sent.
  if (['revealed', 'deep-writing', 'deep-revealed'].includes(game.screen)) {
    const summary = roundSummary(room, game);
    const revealed = {
      ...view,
      entries: summary?.entries ?? [],
      predictions: summary?.predictions ?? [],
      partnerName,
    };
    if (game.screen === 'revealed') return revealed;
    const index = game.deepIndex;
    const followUp = { ...revealed, deepIndex: index, deepTotal: game.deepTotal };
    if (game.screen === 'deep-revealed') {
      return { ...followUp, deepAnswers: summary?.deepAnswers[index] ?? [] };
    }
    return {
      ...followUp,
      deepOwnAnswer: game.deepAnswers[index]?.[playerId] ?? null,
      deepPartnerSubmitted: Boolean(game.deepAnswers[index]?.[partnerId]),
    };
  }
  return view;
}

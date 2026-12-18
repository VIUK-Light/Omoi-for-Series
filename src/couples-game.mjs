// Pure flow for Couples online rooms. ふたり専用: both partners read the same
// question, write their own opinion privately, then predict the partner's
// stance (or thought, for Lite) while the opinions stay hidden. The round is
// revealed when both predictions are in. Deep (episode) questions then continue
// with up to three follow-up questions, each written and revealed one at a time.
// No Workers or DOM APIs live here, so node --test and the Durable Object run
// the exact same code. Lite and Deep clients look up question IDs locally.
// The separate quiz flow deals a shared prompt and scores the pair on the server.
import { playQuiz, quizView } from './couples-quiz.mjs';

const MAX_ENTRIES = 200;
const STANCES = ['賛成', '反対'];
const MAX_DEEP_QUESTIONS = 3;

function emptyRound(questionId, deep) {
  return {
    screen: 'writing', // writing | predicting | revealed | deep-writing | deep-revealed
    questionId,
    deep: deep === true,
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
  game.entries ??= {};
  game.predictions ??= {};
  game.deepAnswers ??= {};
  game.deepIndex ??= 0;
  game.deepTotal ??= 0;
  room.history ??= [];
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

function nameFor(room, playerId) {
  return room.players.find(player => player.id === playerId)?.name ?? playerId;
}

// A plain snapshot used by the result screen and by the room history. Only
// what both partners already saw is included.
function roundSummary(room) {
  const game = room?.game;
  if (!game?.questionId) return null;
  const ids = room.players.map(player => player.id);
  const entries = ids.filter(id => game.entries?.[id]).map(id => ({ playerId: id, name: nameFor(room, id), ...game.entries[id] }));
  if (!entries.length) return null;
  return {
    questionId: game.questionId,
    deep: game.deep === true,
    entries,
    predictions: ids.filter(id => game.predictions?.[id]).map(id => ({ playerId: id, name: nameFor(room, id), ...game.predictions[id] })),
    deepAnswers: Array.from({ length: game.deepTotal ?? 0 }, (_, index) => ids
      .filter(id => game.deepAnswers?.[index]?.[id])
      .map(id => ({ playerId: id, name: nameFor(room, id), answer: game.deepAnswers[index][id] }))),
  };
}

function archiveCurrentRound(room) {
  const summary = roundSummary(room);
  if (summary) room.history.push(summary);
}

// The host selects the question from the usual Couples UI and hands its id
// over; the question text lives on the clients, never in the room state.
export function setQuestion(room, playerId, { questionId, deep } = {}) {
  const result = { changed: false, announce: '' };
  if (!room || room.hostId !== playerId) return result;
  if (room.game?.screen === 'ended' || room.game?.screen.startsWith('quiz-')) return result;
  if (typeof questionId !== 'string' || !questionId.trim()) return result;
  normalize(room);
  archiveCurrentRound(room);
  room.game = emptyRound(questionId.trim(), deep);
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
  if (typeof type === 'string' && type.startsWith('quiz-')) {
    result.changed = playQuiz(room, playerId, msg);
    return result;
  }
  switch (type) {
    case 'set-question': {
      Object.assign(result, setQuestion(room, playerId, msg));
      return result;
    }
    case 'submit-entry': {
      if (game.screen !== 'writing') return result;
      const entry = entryFor(game.deep === true, msg);
      if (!entry) return result;
      game.entries[playerId] = entry;
      result.changed = true;
      if (room.players.every(player => game.entries[player.id])) {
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
      if (room.players.every(player => game.predictions[player.id])) {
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
      if (room.players.every(player => game.deepAnswers[index][player.id])) {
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
        room.game = emptyRound(questionId, msg.deep);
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
      // Only completed quiz rounds are archived. Discard private drafts on exit.
      if (game.screen.startsWith('quiz-')) room.game = {};
      room.game.screen = 'ended';
      room.game.endedBy = playerId;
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
    you: you ? { id: you.id, name: you.name, host: you.id === room.hostId, online: you.online } : null,
    players: room.players.map(player => ({ id: player.id, name: player.name, host: player.id === room.hostId, online: player.online })),
  };
  if (game.screen.startsWith('quiz-') && you) return { ...view, ...quizView(room, playerId) };
  if (game.screen === 'waiting') {
    // Use the upcoming match number so entering the lobby and pressing start
    // do not cause two tutorials for the same game.
    return game.quizSelected ? { ...view, quizSelected: true, match: (room.quizMatch ?? 0) + 1 } : view;
  }
  if (game.screen === 'ended') {
    const current = roundSummary(room);
    return {
      ...view,
      endedBy: game.endedBy,
      endedByName: room.players.find(player => player.id === game.endedBy)?.name ?? null,
      rounds: [...room.history, ...(current ? [current] : [])],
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
  if (game.screen === 'revealed') {
    return {
      ...view,
      entries: both.map(id => ({ playerId: id, name: nameFor(room, id), ...(game.entries[id] ?? { thought: '', stance: null }) })),
      predictions: both.map(id => ({ playerId: id, name: nameFor(room, id), ...(game.predictions[id] ?? { prediction: '', stancePrediction: null }) })),
      partnerName,
    };
  }
  if (game.screen === 'deep-writing') {
    const index = game.deepIndex;
    return {
      ...view,
      deepIndex: index,
      deepTotal: game.deepTotal,
      deepOwnAnswer: game.deepAnswers[index]?.[playerId] ?? null,
      deepPartnerSubmitted: Boolean(game.deepAnswers[index]?.[partnerId]),
      partnerName,
    };
  }
  if (game.screen === 'deep-revealed') {
    const index = game.deepIndex;
    return {
      ...view,
      deepIndex: index,
      deepTotal: game.deepTotal,
      deepAnswers: both.map(id => ({ playerId: id, name: nameFor(room, id), answer: game.deepAnswers[index]?.[id] ?? '' })),
      partnerName,
    };
  }
  return view;
}

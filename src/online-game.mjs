// Pure flow for online rooms: joining, starting, per-turn messages and the
// per-player views that are the only thing the server ever sends. No Workers
// or DOM APIs live here, so node --test and the Durable Object run the exact
// same code.
//
// The room outlives individual games. The host chooses a game in the lobby,
// then predict runs here and the other games use the shared sync round rules.
import { syncView, isSyncGame, isLastWord, canContinue, resumeSyncRound } from '../shared/us-sync-round.mjs';
import { handleSyncMessage } from './us-sync-game.mjs';
import { isUsDeck } from '../us/deck.mjs';

const ROUNDS = [1, 5, 10];
const MAX_REASON = 100;
const CANDIDATES = 5;
const VOICE_KEY = /^voice\/[A-Z2-9]{6}\/p\d+\/[\w-]+\.webm$/;

// An explicit null means the host has not chosen a game. Older rooms without
// a category played predict, and older sync matches already had a counter.
const categoryOf = room => room.category === undefined ? 'predict' : room.category;
const gameNumberOf = room => room.gameNumber ?? room.game?.match ?? 0;

export function createRoom({ code, category, maxPlayers = 6 } = {}) {
  return {
    code,
    category: category === null || isSyncGame(category) ? category : 'predict',
    gameNumber: 0,
    maxPlayers,
    hostId: null,
    players: [],
    audience: null,
    rounds: null,
    game: null,
    guesses: {}, // turnIndex -> playerId -> { choice, reason, voiceKey }
    voiceKeys: [], // every key registered for this room, deleted as turns end
    createdAt: Date.now(),
  };
}

export function joinRoom(room, name) {
  if (!room) throw new Error('ルームが見つかりません。');
  if (room.game) throw new Error('このルームはすでに始まっています。');
  if (room.players.length >= room.maxPlayers) throw new Error('このルームは満席です。');
  const label = typeof name === 'string' ? name.trim() : '';
  if (!label) throw new Error('名前を入力してください。');
  if ([...label].length > 16) throw new Error('名前は16文字以内で入力してください。');
  if (room.players.some(player => player.name === label)) throw new Error('その名前は使われています。別の名前にしてください。');
  // A removed seat must never be reclaimed by an old tab or its queued messages.
  room.lastSeat = (room.lastSeat ?? room.players.length) + 1;
  const playerId = `p${room.lastSeat}`;
  room.players.push({ id: playerId, name: label, online: false });
  if (!room.hostId) room.hostId = playerId;
  return { playerId };
}

export function registerVoiceKey(room, playerId) {
  if (!room || !room.players.some(player => player.id === playerId)) throw new Error('ルームに参加していません。');
  const key = `voice/${room.code}/${playerId}/${crypto.randomUUID()}.webm`;
  room.voiceKeys.push(key);
  return { key };
}

function shuffle(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

// Five questions for the main player: unused ones first, refilled from played
// ones when the pool runs low.
function drawCandidates(room, cards, random) {
  const pool = cards.filter(card => card.audience === room.game.audience).map(card => card.id);
  const all = pool.length > CANDIDATES ? pool.filter(id => id !== room.game.questionId) : pool;
  const played = new Set(room.game.completedTurns.map(turn => turn.questionId));
  const fresh = shuffle(all.filter(id => !played.has(id)), random);
  const picked = fresh.slice(0, CANDIDATES);
  if (picked.length < CANDIDATES) {
    for (const id of shuffle(all, random)) {
      if (picked.length >= CANDIDATES) break;
      if (!picked.includes(id)) picked.push(id);
    }
  }
  return picked;
}

function newGame(room, { audience, rounds }, cards, random) {
  return {
    screen: 'pick',
    step: 0,
    turnIndex: 0,
    rounds,
    initialRounds: rounds,
    schedule: makeSchedule(room.players, rounds),
    audience,
    candidates: drawCandidates({ ...room, game: { audience, completedTurns: [] } }, cards, random),
    questionId: null,
    answer: null,
    mainReason: null,
    ask: null,
    guesses: {},
    completedTurns: [],
    endedEarly: false,
  };
}

export function startGame(room, playerId, { audience, rounds } = {}, cards, random = Math.random) {
  const result = { changed: false, announce: '', voiceKeys: [] };
  if (!room || room.game || categoryOf(room) !== 'predict' || room.hostId !== playerId) return result;
  if (!isUsDeck(audience) || !ROUNDS.includes(Number(rounds))) return result;
  if (room.players.length < 2 || room.players.length > Math.min(room.maxPlayers, 6)) {
    result.error = '参加者は2〜6人で設定してください。';
    return result;
  }
  try {
    room.game = newGame(room, { audience, rounds: Number(rounds) }, cards, random);
    room.gameNumber = gameNumberOf(room) + 1;
    room.audience = audience;
    room.rounds = Number(rounds);
    room.guesses = {};
    result.changed = true;
  } catch (error) {
    result.error = error.message;
  }
  return result;
}

// Keep the original order of unfinished turns when the group shrinks.
// Rooms created before this field existed still use the same rotation.
function makeSchedule(players, rounds) {
  return Array.from({ length: rounds }, (_, index) =>
    players.map(({ id }) => ({ id, round: index + 1 }))).flat();
}

function schedule(room) {
  return room.game.schedule ?? makeSchedule(room.players, room.game.rounds);
}

function mainOf(room) {
  const id = schedule(room)[room.game.turnIndex]?.id;
  return room.players.find(player => player.id === id) ?? room.players[0];
}

// One question for the main player, asked by a different guesser each round.
function newAsk(room) {
  const { players, game } = room;
  const main = mainOf(room);
  const from = players.findIndex(p => p.id === main.id);
  const guessers = [...players.slice(from + 1), ...players.slice(0, from)];
  const round = schedule(room)[game.turnIndex]?.round ?? 1;
  const { id, name } = guessers[(round - 1) % guessers.length];
  return { askerId: id, askerName: name, question: null, reply: null };
}

function clearTurn(room, result, turnIndex) {
  // A recording may have been replaced or never sent as a guess. The room
  // registers every upload, including those drafts, until deletion succeeds.
  result.voiceKeys = [...room.voiceKeys];
  delete room.guesses[turnIndex];
}

function completeTurn(room, result) {
  const game = room.game;
  game.completedTurns.push({
    playerId: mainOf(room).id, questionId: game.questionId, answer: game.answer,
    mainReason: game.mainReason, correctIds: [...(game.correctIds ?? [])],
  });
  clearTurn(room, result, game.turnIndex);
}

function nextTurn(room, cards, random) {
  const game = room.game;
  game.questionId = game.answer = game.mainReason = game.ask = null;
  game.correctIds = [];
  if (game.completedTurns.length >= schedule(room).length) {
    game.screen = 'results';
    return;
  }
  game.turnIndex = game.completedTurns.length;
  game.step = (game.step ?? 0) + 1;
  game.screen = 'pick';
  game.candidates = drawCandidates(room, cards, random);
}

function turnView(room) {
  const { game, players } = room;
  const turns = schedule(room);
  const { id, name } = mainOf(room);
  return {
    screen: game.screen,
    turnIndex: game.turnIndex,
    step: game.step ?? 0,
    round: turns[game.turnIndex]?.round ?? game.rounds,
    nextRound: turns[game.turnIndex + 1]?.round,
    completedCount: game.completedTurns.length,
    teamPoints: game.completedTurns.reduce((sum, turn) => sum + (turn.correctIds?.length ?? 0), 0),
    totalTurns: turns.length,
    // Completed questions retain the points possible when they were played.
    maxPoints: turns.length * (players.length - 1) + (game.pastExtraPoints ?? 0),
    endedEarly: game.endedEarly,
    main: { id, name },
  };
}

function recoveryOwner(room) {
  return room.players.find(p => p.id === room.hostId && p.online) ?? room.players.find(p => p.online);
}

// A socket closing never removes a seat. Only an explicit confirmation for
// the exact disconnected set can change the roster, after checking it again.
function recoverRoom(room, playerId, msg, cards, random, result) {
  const absent = room.players.filter(p => !p.online);
  if (!absent.length || recoveryOwner(room)?.id !== playerId ||
      msg.gameNumber !== gameNumberOf(room) || !Array.isArray(msg.absent) ||
      msg.absent.length !== absent.length || !absent.every(p => msg.absent.includes(p.id))) return result;
  const remaining = room.players.filter(p => p.online);
  const game = room.game;
  const revision = gameNumberOf(room) + 1;
  const hostChanged = room.hostId !== playerId;
  let asking = false;
  if (game && !canContinue(game.mode === 'sync' ? game : {}, remaining.length)) {
    clearTurn(room, result, game.turnIndex);
    room.game = null;
    room.guesses = {};
    room.category = null;
  } else if (game?.mode === 'sync') {
    // Once the last votes are revealed the winner is final, even if the
    // winner leaves before the host opens the results or changes games.
    const scored = isLastWord(game);
    const totals = game.totals;
    if (!resumeSyncRound(game, remaining, random)) return result;
    if (game.category !== 'split' && scored && !game.endedEarly) {
      game.standings ??= room.players.map(({ id, name }) => ({ name, points: totals[id] }));
    }
    game.match = revision;
  } else if (game) {
    const turns = schedule(room);
    const revealed = game.screen === 'score';
    const lostMain = !mainOf(room).online;
    if (revealed) completeTurn(room, result);
    const done = game.completedTurns.length;
    game.pastExtraPoints = (game.pastExtraPoints ?? 0) + done * absent.length;
    game.schedule = turns.filter(({ id }, i) => i < done || remaining.some(p => p.id === id));
    game.formerNames ??= {};
    for (const p of absent) game.formerNames[p.id] = p.name;
    if (game.screen !== 'results') {
      if (revealed || lostMain) {
        // A private answer from a missing main must never be revealed.
        if (!revealed) clearTurn(room, result, game.turnIndex);
        nextTurn(room, cards, random);
      } else {
        const guesses = room.guesses[game.turnIndex];
        if (guesses) for (const p of absent) delete guesses[p.id];
        asking = game.screen === 'ask' && game.ask.question === null && absent.some(p => p.id === game.ask.askerId);
        result.voiceKeys = room.voiceKeys.filter(key => absent.some(p => key.startsWith(`voice/${room.code}/${p.id}/`)));
      }
    }
  }
  room.lastSeat ??= room.players.length;
  room.players = remaining;
  if (asking) game.ask = newAsk(room);
  room.hostId = playerId;
  room.gameNumber = revision;
  result.changed = true;
  result.announce = hostChanged ? `${remaining[0].name}さんがホストを引き継ぎました。` : '参加者を更新しました。';
  return result;
}

// Every mutation flows through this module, so the server enforces the same
// turn rules for everyone. The answer and the main's reason stay on the server
// until the reveal; guess contents stay until the reveal too — views carry
// only guessed/un-guessed markers before that.
export function handleMessage(room, playerId, msg, cards, random = Math.random, now = Date.now()) {
  const result = { changed: false, announce: '', voiceKeys: [] };
  if (!room || !room.players.some(player => player.id === playerId)) return result;
  // A reconnect can flush actions queued while a previous game was visible.
  if (msg?.gameNumber !== undefined && msg.gameNumber !== gameNumberOf(room)) return result;
  const game = room.game;
  const type = msg?.type;
  // Rooms saved with the old retry rules cannot accept the new scoring protocol.
  if (game?.mode === 'sync' && !isSyncGame(game.category)) return result;
  if (type === 'recover-room') return recoverRoom(room, playerId, msg, cards, random, result);
  if (type === 'leave-lobby' && !game && msg.gameNumber === gameNumberOf(room)) {
    room.lastSeat ??= room.players.length;
    room.players = room.players.filter(p => p.id !== playerId);
    if (room.hostId === playerId) room.hostId = recoveryOwner(room)?.id ?? room.players[0]?.id ?? null;
    room.gameNumber = gameNumberOf(room) + 1;
    return { ...result, changed: true };
  }
  if (type === 'lobby') {
    if (playerId !== room.hostId || !['results', 'sync-results'].includes(game?.screen)) return result;
    // Keep seats, the room code and the last predict settings between games.
    room.gameNumber = gameNumberOf(room);
    room.game = null;
    room.category = null;
    room.guesses = {};
    result.voiceKeys = room.voiceKeys;
    room.voiceKeys = [];
    result.changed = true;
    return result;
  }
  if (type === 'select-game') {
    if (game || playerId !== room.hostId || msg.category === categoryOf(room)) return result;
    if (msg.category !== null && msg.category !== 'predict' && !isSyncGame(msg.category)) return result;
    room.category = msg.category;
    result.changed = true;
    return result;
  }
  if (game?.mode === 'sync' || (!game && type === 'sync-start')) return handleSyncMessage(room, playerId, msg, random, now);
  if (!game) {
    if (type === 'start' && playerId === room.hostId) return startGame(room, playerId, msg, cards, random);
    return result;
  }
  // A pass can redraw even the same card on the same player's turn.
  if (['pick', 'answer', 'ask', 'ask-skip', 'reply', 'guess', 'guess-pass', 'pass', 'reveal', 'advance'].includes(type)
      && (msg.step !== (game.step ?? 0) || msg.gameNumber !== gameNumberOf(room))) {
    return { ...result, error: '問いが変わったため、前の操作は反映されませんでした。今の問いで入力し直してください。' };
  }
  const main = mainOf(room);
  const isMain = main.id === playerId;
  const turn = room.guesses[game.turnIndex] ?? {};
  const guesserIds = () => room.players.filter(player => player.id !== main.id).map(player => player.id);

  switch (type) {
    case 'pick': {
      if (game.screen !== 'pick' || !isMain || !game.candidates.includes(msg.questionId)) return result;
      game.step = (game.step ?? 0) + 1;
      game.questionId = msg.questionId;
      game.screen = 'answer';
      result.changed = true;
      return result;
    }
    case 'answer': {
      if (game.screen !== 'answer' || !isMain || !['1', '2'].includes(msg.choice)) return result;
      const reason = typeof msg.reason === 'string' ? msg.reason.trim() : '';
      if (!reason || reason.length > MAX_REASON) return result;
      game.answer = msg.choice;
      game.mainReason = reason;
      game.ask = newAsk(room);
      game.screen = 'ask';
      result.changed = true;
      return result;
    }
    case 'ask':
    case 'reply': {
      const { ask } = game;
      const mine = type === 'ask' ? playerId === ask?.askerId && ask.question === null
        : isMain && ask?.question != null;
      const text = typeof msg.text === 'string' ? msg.text.trim() : '';
      if (game.screen !== 'ask' || !mine || !text || text.length > MAX_REASON) return result;
      if (type === 'ask') {
        ask.question = text;
        result.announce = '主役に質問が届きました。';
      } else {
        ask.reply = text;
        game.screen = 'guess';
        result.announce = '主役が質問に答えました。予想を選んでください。';
      }
      result.changed = true;
      return result;
    }
    // Groups on a call can talk instead. Whoever's turn it is to type decides.
    case 'ask-skip': {
      if (game.screen !== 'ask' || playerId !== (game.ask.question === null ? game.ask.askerId : main.id)) return result;
      game.screen = 'guess';
      result.changed = true;
      return result;
    }
    case 'guess-pass':
    case 'guess': {
      if (game.screen !== 'guess' || isMain || Object.hasOwn(turn, playerId)) return result;
      const pass = type === 'guess-pass';
      if (!pass && !['1', '2'].includes(msg.choice)) return result;
      if (!pass && msg.reason != null && typeof msg.reason !== 'string') return result;
      const reason = pass ? '' : (msg.reason ?? '').trim();
      if (reason.length > MAX_REASON) return result;
      const voiceKey = pass ? null : msg.voiceKey ?? null;
      if (voiceKey !== null && (typeof voiceKey !== 'string' || !VOICE_KEY.test(voiceKey)
          || !voiceKey.startsWith(`voice/${room.code}/${playerId}/`) || !room.voiceKeys.includes(voiceKey))) return result;
      turn[playerId] = { choice: pass ? null : msg.choice, reason, voiceKey };
      room.guesses[game.turnIndex] = turn;
      result.changed = true;
      if (guesserIds().every(id => Object.hasOwn(turn, id))) {
        result.announce = '全員の予想がそろいました。主役が答えを公開します。';
      }
      return result;
    }
    case 'reveal': {
      if (game.screen !== 'guess' || !isMain || !guesserIds().every(id => Object.hasOwn(turn, id))) return result;
      game.screen = 'score';
      game.correctIds = guesserIds().filter(id => turn[id].choice === game.answer);
      result.changed = true;
      return result;
    }
    case 'advance': {
      if (game.screen !== 'score' || !isMain) return result;
      completeTurn(room, result);
      nextTurn(room, cards, random);
      result.changed = true;
      return result;
    }
    case 'pass': {
      // パスは主役の権限。他の人が予想や回答の途中でターンを潰せないようにする。
      if (!isMain || !['pick', 'answer', 'ask', 'guess'].includes(game.screen)) return result;
      clearTurn(room, result, game.turnIndex);
      game.step = (game.step ?? 0) + 1;
      game.candidates = drawCandidates(room, cards, random);
      game.screen = 'pick';
      game.questionId = null;
      game.answer = null;
      game.mainReason = null;
      game.ask = null;
      result.changed = true;
      result.announce = '同じ主役で、新しい候補を引きました。';
      return result;
    }
    case 'finish': {
      if (game.screen === 'results' || playerId !== room.hostId) return result;
      if (game.screen === 'score') completeTurn(room, result);
      else clearTurn(room, result, game.turnIndex);
      game.screen = 'results';
      game.endedEarly = true;
      game.answer = null;
      game.mainReason = null;
      game.ask = null;
      result.changed = true;
      return result;
    }
    case 'continue': {
      if (game.screen !== 'results' || game.endedEarly || playerId !== room.hostId) return result;
      if (game.schedule) game.schedule.push(...room.players.map(({ id }) => ({ id, round: game.rounds + 1 })));
      game.rounds++;
      nextTurn(room, cards, random);
      result.changed = true;
      return result;
    }
    case 'again': {
      if (game.screen !== 'results' || playerId !== room.hostId) return result;
      try {
        room.game = newGame(room, { audience: room.audience, rounds: room.rounds }, cards, random);
        room.gameNumber = gameNumberOf(room) + 1;
        room.guesses = {};
        result.voiceKeys = [...room.voiceKeys];
        room.voiceKeys = [];
        result.changed = true;
      } catch {
        result.error = 'ゲームをやり直せませんでした。';
      }
      return result;
    }
    default:
      return result;
  }
}

// The view is the only state that leaves the server, and every session gets
// its own. The five candidates reach the main player alone; the answer and the
// main's reason leave the server only after the reveal; the contents of any
// guess stay hidden until then — before it, views carry guessed markers only.
export function viewFor(room, playerId, cards) {
  const you = room.players.find(player => player.id === playerId) || null;
  const game = room.game;
  const view = {
    screen: game ? game.screen : 'lobby',
    category: categoryOf(room),
    canRecover: room.players.some(p => !p.online) && recoveryOwner(room)?.id === playerId,
    gameNumber: gameNumberOf(room),
    you: you ? { id: you.id, name: you.name, host: you.id === room.hostId, online: you.online } : null,
    players: room.players.map(player => ({ id: player.id, name: player.name, host: player.id === room.hostId, online: player.online })),
    audience: room.audience,
    rounds: game ? game.rounds : room.rounds,
  };
  if (!game) return view;
  if (game.mode === 'sync') {
    if (!isSyncGame(game.category)) return { ...view, screen: 'retired' };
    const sync = syncView(game, playerId);
    if (game.screen === 'sync-results' && game.standings) sync.standings = game.standings;
    return { ...view, ...sync };
  }
  const main = mainOf(room);
  const turn = room.guesses[game.turnIndex] || {};
  const guesserIds = room.players.filter(player => player.id !== main.id).map(player => player.id);
  const card = cards.find(entry => entry.id === game.questionId);
  const isMain = main.id === playerId;
  return {
    ...view,
    ...turnView(room),
    questionId: game.screen === 'pick' ? null : game.questionId,
    card: card && ['answer', 'ask', 'guess', 'score'].includes(game.screen)
      ? { id: card.id, prompt: card.prompt, options: card.options.map(option => ({ id: option.id, text: option.text })) }
      : null,
    candidates: game.screen === 'pick' && isMain
      ? game.candidates.map(id => {
        const candidate = cards.find(entry => entry.id === id);
        return { id, prompt: candidate?.prompt || id };
      })
      : null,
    ask: ['ask', 'guess', 'score'].includes(game.screen) ? game.ask ?? null : null,
    answer: game.screen === 'score' ? game.answer : null,
    mainReason: game.screen === 'score' ? game.mainReason ?? '' : null,
    correctIds: game.screen === 'score' ? [...(game.correctIds ?? [])] : [],
    completedTurns: game.screen === 'results'
      ? game.completedTurns.map(turn => ({ playerId: turn.playerId, formerName: game.formerNames?.[turn.playerId], questionId: turn.questionId, answer: turn.answer, mainReason: turn.mainReason ?? '', correctIds: [...(turn.correctIds ?? [])] }))
      : [],
    guesses: game.screen === 'score'
      ? guesserIds.map(id => ({ playerId: id, choice: turn[id]?.choice ?? null, reason: turn[id]?.reason ?? '', voiceKey: turn[id]?.voiceKey ?? null }))
      : guesserIds.map(id => ({ playerId: id, guessed: Boolean(turn[id]) })),
    ownAnswer: isMain && ['answer', 'ask', 'guess'].includes(game.screen) && game.answer
      ? { choice: game.answer, reason: game.mainReason }
      : null,
    ownGuess: turn[playerId] ? { choice: turn[playerId].choice, reason: turn[playerId].reason, voiceKey: turn[playerId].voiceKey ?? null } : null,
  };
}

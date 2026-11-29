// Pure flow for Couples online rooms. ふたり専用: both partners answer the
// selected question on their own device — each writes how they really think
// and predicts what the other must think, then both entries are revealed
// together. Deep (episode) questions add a 賛成/反対 stance vote on the case.
// No Workers or DOM APIs live here, so node --test and the Durable Object run
// the exact same code. The question text itself never passes through this
// module — clients render it from their own couples.json copy.
const MAX_ENTRIES = 200;
const STANCES = ['賛成', '反対'];

export function createRoom({ code, maxPlayers = 2 } = {}) {
  return {
    code,
    kind: 'couples',
    maxPlayers: Math.min(maxPlayers, 2),
    hostId: null,
    players: [],
    game: {
      screen: 'waiting', // waiting | writing | revealed
      questionId: null,
      deep: false,
      entries: {}, // playerId -> { stance?, thought, prediction?, stancePrediction? }
    },
    createdAt: Date.now(),
  };
}

export function joinRoom(room, name) {
  if (!room) throw new Error('ルームが見つかりません。');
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

// The host selects the question from the usual Couples UI and hands its id
// over; the question text lives on the clients, never in the room state.
export function setQuestion(room, playerId, { questionId, deep } = {}) {
  const result = { changed: false, announce: '' };
  if (!room || room.hostId !== playerId) return result;
  if (typeof questionId !== 'string' || !questionId) return result;
  room.game = {
    screen: 'writing',
    questionId,
    deep: deep === true,
    entries: {},
  };
  result.changed = true;
  return result;
}

function entryFor(room, msg) {
  const deep = room.game.deep === true;
  const thought = trimField(msg.thought, MAX_ENTRIES);
  if (!thought) return null;
  const entry = { thought };
  if (deep) {
    // Deep: 立場の投票と、相手の立場の予想が必須。prediction はlite専用。
    if (!STANCES.includes(msg.stance) || !STANCES.includes(msg.stancePrediction)) return null;
    entry.stance = msg.stance;
    entry.stancePrediction = msg.stancePrediction;
  } else {
    const prediction = trimField(msg.prediction, MAX_ENTRIES);
    if (!prediction) return null;
    entry.prediction = prediction;
  }
  return entry;
}

// Every entry stays on the server until both are in; then the reveal is
// broadcast and both entries travel together.
export function handleMessage(room, playerId, msg) {
  const result = { changed: false, announce: '' };
  if (!room || !room.players.some(player => player.id === playerId)) return result;
  const game = room.game;
  const type = msg?.type;
  switch (type) {
    case 'set-question': {
      Object.assign(result, setQuestion(room, playerId, msg));
      return result;
    }
    case 'submit-entry': {
      if (game.screen !== 'writing') return result;
      const entry = entryFor(room, msg);
      if (!entry) return result;
      game.entries[playerId] = entry;
      result.changed = true;
      if (room.players.every(player => game.entries[player.id])) {
        game.screen = 'revealed';
        result.announce = 'ふたりの答えがそろいました。';
      }
      return result;
    }
    case 'next': {
      if (game.screen !== 'revealed' || playerId !== room.hostId) return result;
      game.screen = 'waiting';
      game.questionId = null;
      game.deep = false;
      game.entries = {};
      result.changed = true;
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
  const you = room.players.find(player => player.id === playerId) || null;
  const game = room.game;
  const view = {
    screen: game.screen,
    kind: 'couples',
    questionId: game.screen === 'waiting' ? null : game.questionId,
    deep: game.deep,
    you: you ? { id: you.id, name: you.name, host: you.id === room.hostId, online: you.online } : null,
    players: room.players.map(player => ({ id: player.id, name: player.name, host: player.id === room.hostId, online: player.online })),
  };
  if (game.screen === 'waiting') return view;
  const both = room.players.map(player => player.id);
  const own = game.entries[playerId] ?? null;
  const partnerId = both.find(id => id !== playerId) ?? null;
  const partnerName = room.players.find(player => player.id === partnerId)?.name ?? null;
  const revealed = game.screen === 'revealed';
  return {
    ...view,
    ownEntry: own,
    partnerSubmitted: Boolean(game.entries[partnerId]),
    partnerName,
    entries: revealed
      ? both.map(id => ({
        playerId: id,
        name: room.players.find(player => player.id === id)?.name ?? id,
        ...(game.entries[id] ?? { thought: '', prediction: '', stance: null, stancePrediction: null }),
      }))
      : null,
  };
}

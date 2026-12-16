// Us Live: one simultaneous pick per person, with one optional retry for
// collisions. Only this turn is kept. Persist plain data for room rehydration.
import { SYNC_CARDS, SYNC_HAND_SIZE, drawSyncCards } from '../shared/us-sync-cards.mjs';

// Rooms created before the first random deal used these three cards in order.
const legacyCardIds = ['base', 'outage', 'future'];

function startTurn(cardIds, turnIndex, locked = null) {
  return {
    mode: 'sync', screen: 'sync-choose', cardIds, turnIndex,
    attempt: locked === null ? 1 : 2,
    locked: locked ?? [], picks: {},
  };
}

function choices(room) {
  const { turnIndex, locked, cardIds = legacyCardIds } = room.game;
  const source = SYNC_CARDS.find(card => card.id === cardIds[turnIndex]);
  const options = source.options.slice(0, room.players.length)
    .map((text, i) => ({ id: String(i + 1), text }));
  return {
    card: { id: source.id, prompt: source.prompt, followup: source.followup, options },
    eligibleIds: room.players.map(p => p.id).filter(id => !locked.some(entry => entry.playerId === id)),
    allowedChoices: options.map(option => option.id).filter(id => !locked.some(entry => entry.choice === id)),
  };
}

function revealed(room) {
  const { locked, picks } = room.game;
  return room.players.map(({ id }) => ({
    playerId: id,
    choice: Object.hasOwn(picks, id) ? picks[id] : locked.find(entry => entry.playerId === id).choice,
  }));
}

// Passing doesn't collide, and doesn't claim an option. Retrying players can
// still pick their original number as well as any number that no one picked.
function undisputed(submissions) {
  return submissions.filter(({ choice }) =>
    choice === null || submissions.filter(entry => entry.choice === choice).length === 1);
}

export function handleSyncMessage(room, playerId, msg, random = Math.random) {
  const result = { changed: false, announce: '', voiceKeys: [] };
  const game = room.game;
  const isHost = room.hostId === playerId;
  if (!game) {
    if (!isHost || msg?.type !== 'sync-start') return result;
    if (room.players.length < 2 || room.players.length > Math.min(room.maxPlayers, 6)) {
      result.error = '参加者は2〜6人で設定してください。';
      return result;
    }
    const { questions } = drawSyncCards(new Set(), random);
    room.game = startTurn(questions.map(card => card.id), 0);
  } else {
    const cardIds = game.cardIds ?? legacyCardIds;
    if (game.screen === 'sync-results' || msg?.turnIndex !== game.turnIndex || msg.attempt !== game.attempt) return result;
    if (msg.type === 'sync-submit' && game.screen === 'sync-choose') {
      const { eligibleIds, allowedChoices } = choices(room);
      if (!eligibleIds.includes(playerId) || Object.hasOwn(game.picks, playerId)) return result;
      if (msg.choice !== null && !allowedChoices.includes(msg.choice)) return result;
      game.picks[playerId] = msg.choice;
      if (eligibleIds.every(id => Object.hasOwn(game.picks, id))) {
        game.screen = 'sync-reveal';
        result.announce = 'みんなの選択を公開しました。';
      }
    } else if (isHost && msg.type === 'sync-retry' && game.screen === 'sync-reveal' && game.attempt === 1) {
      const locked = undisputed(revealed(room));
      if (locked.length === room.players.length) return result;
      room.game = startTurn(cardIds, game.turnIndex, locked);
    } else if (isHost && (msg.type === 'sync-finish' || (msg.type === 'sync-next' && game.screen === 'sync-reveal'))) {
      const endedEarly = msg.type === 'sync-finish';
      room.game = !endedEarly && game.turnIndex + 1 < cardIds.length
        ? startTurn(cardIds, game.turnIndex + 1)
        : { mode: 'sync', screen: 'sync-results', turnIndex: game.turnIndex, attempt: game.attempt, endedEarly };
    } else return result;
  }
  result.changed = true;
  return result;
}

export function syncView(room) {
  const game = room.game;
  const done = game.screen === 'sync-results';
  const { card, eligibleIds, allowedChoices } = done
    ? { card: null, eligibleIds: [], allowedChoices: [] }
    : choices(room);
  // Never include a current pick (even a pass) before simultaneous reveal.
  // "locked" contains only choices revealed to the group in the prior attempt.
  const submissions = game.screen === 'sync-reveal' ? revealed(room) : [];
  return {
    mode: 'sync', turnIndex: game.turnIndex, attempt: game.attempt,
    totalTurns: SYNC_HAND_SIZE, endedEarly: Boolean(game.endedEarly),
    card, eligibleIds, allowedChoices,
    submittedIds: eligibleIds.filter(id => Object.hasOwn(game.picks, id)),
    submissions,
    locked: done ? [] : game.locked.map(entry => ({ ...entry })),
    canRetry: game.attempt === 1 && undisputed(submissions).length < submissions.length,
  };
}

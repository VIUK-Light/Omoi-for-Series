// Adults has personal questions on both levels. Only the current prompt's
// answers are retained. Each seat's random ID is a private reconnect key.
import { chooseSessionQuestions } from '../shared/question-engine.mjs';

export function createRoom({ code, category, style }) {
  return {
    code, kind: 'adults',
    intensity: category === 'deep' ? 'deep' : 'lite',
    style: style === 'deep-dive' ? 'deep-dive' : 'normal',
    players: [], usedIds: [], round: 0, completed: 0,
    game: { screen: 'waiting', step: 0 },
  };
}

export function joinRoom(room, name) {
  if (room.game.screen === 'ended') throw new Error('このルームは終了しました。');
  const label = typeof name === 'string' ? name.trim() : '';
  if (!label) throw new Error('名前を入力してください。');
  if ([...label].length > 16) throw new Error('名前は16文字以内で入力してください。');
  if (room.players.length >= 2) throw new Error('このルームはふたり専用です。');
  if (room.players.some(p => p.name === label)) throw new Error('その名前は使われています。別の名前にしてください。');
  const playerId = crypto.randomUUID();
  room.players.push({ id: playerId, name: label, online: false, ready: false });
  return { playerId };
}

function transition(room, screen, fields = {}) {
  room.game = { screen, step: room.game.step + 1, ...fields };
  for (const player of room.players) player.ready = false;
}

function draw(room, cards, passed = false) {
  const pool = cards.filter(card => card.series === 'adults' && card.intensity === room.intensity && card.reviewStatus === 'approved');
  const { questions: [card], usedIds } = chooseSessionQuestions(pool, 1, new Set(room.usedIds));
  if (!card) return { error: 'この種類の質問を準備できませんでした。' };
  room.usedIds = [...usedIds];
  room.round++;
  transition(room, 'writing', { questionId: card.id, followUp: false, answers: {}, passed });
  return { changed: true };
}

export function handleMessage(room, playerId, msg, cards) {
  const you = room.players.find(p => p.id === playerId);
  const game = room.game;
  const unchanged = { changed: false };
  if (!you || game.screen === 'ended') return unchanged;
  if (msg.type === 'end') {
    transition(room, 'ended');
    room.usedIds = [];
    for (const player of room.players) delete player.name;
    return { changed: true };
  }

  // Ignore repeated taps and messages queued before a pass or a reveal.
  if (msg.step !== game.step || room.players.length !== 2) return unchanged;
  if (msg.type === 'pass' && game.screen === 'writing') return draw(room, cards, true);
  if (msg.type === 'submit-entry' && game.screen === 'writing') {
    if (game.answers[playerId]) return unchanged;
    const answer = typeof msg.answer === 'string' ? msg.answer.trim() : '';
    if (!answer || answer.length > 200) return { error: '答えを1〜200文字で入力してください。' };
    game.answers[playerId] = answer;
    if (room.players.every(p => game.answers[p.id])) {
      if (!game.followUp) room.completed++;
      transition(room, 'revealed', { questionId: game.questionId, followUp: game.followUp, answers: game.answers });
    }
    return { changed: true };
  }
  if (msg.type === 'withdraw' && game.screen === 'writing' && game.answers[playerId]) {
    delete game.answers[playerId];
    return { changed: true };
  }
  const starting = game.screen === 'waiting' && msg.type === 'ready';
  const advancing = game.screen === 'revealed' && msg.type === 'next';
  if (!starting && !advancing) return unchanged;
  if (msg.ready === false && you.ready) {
    you.ready = false;
    return { changed: true };
  }
  if (msg.ready !== true || you.ready || !room.players.every(p => p.online)) return unchanged;
  if (!room.players.every(p => p === you || p.ready)) {
    you.ready = true;
    return { changed: true };
  }
  if (advancing && room.style === 'deep-dive' && !game.followUp) {
    transition(room, 'writing', { questionId: game.questionId, followUp: true, answers: {} });
    return { changed: true };
  }
  return draw(room, cards);
}

export function viewFor(room, playerId) {
  const you = room.players.find(p => p.id === playerId);
  if (!you) return null;
  const game = room.game;
  const view = { kind: 'adults', screen: game.screen, step: game.step, completed: room.completed };
  if (game.screen === 'ended') return view;
  const seat = player => player && { name: player.name, online: player.online, ready: player.ready };
  const partner = room.players.find(p => p !== you);
  Object.assign(view, {
    intensity: room.intensity, style: room.style,
    you: seat(you), partner: seat(partner),
  });
  if (game.screen === 'waiting') return view;
  Object.assign(view, { questionId: game.questionId, round: room.round, followUp: game.followUp });
  if (game.screen === 'writing') {
    view.ownAnswer = game.answers[playerId] ?? null;
    view.partnerSubmitted = Boolean(game.answers[partner.id]);
    view.passed = game.passed === true;
  } else if (game.screen === 'revealed') {
    view.answers = room.players.map(p => ({ name: p.name, answer: game.answers[p.id] }));
  }
  return view;
}

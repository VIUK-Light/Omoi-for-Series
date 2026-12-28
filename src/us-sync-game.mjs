import { advance, deal, declare, finish, isSyncGame, minPlayers, press, ring, startClock, submit, vote } from '../shared/us-sync-round.mjs';

function enoughPlayers(room, result) {
  const min = minPlayers(room.category);
  if (room.players.length >= min && room.players.length <= Math.min(6, room.maxPlayers)) return true;
  result.error = `参加者は${min}〜6人で設定してください。`;
  return false;
}

export const BELL = 'ボーン！ 鐘が鳴りました。';

export function handleSyncMessage(room, playerId, msg, random = Math.random, now = Date.now()) {
  const result = { changed: false, announce: '', voiceKeys: [] };
  const host = room.hostId === playerId;
  const game = room.game;
  if (!game) {
    if (!host || msg.type !== 'sync-start' || !isSyncGame(room.category)) return result;
    if (!enoughPlayers(room, result)) return result;
    // Match IDs must not repeat when the group leaves a game for the lobby.
    room.game = deal(room.category, room.players, { match: room.gameNumber ?? 0 }, random);
    room.gameNumber = room.game.match;
    result.changed = true;
    return result;
  }
  if (msg?.turnIndex !== game.turnIndex || msg.match !== game.match) return result;
  // The room's alarm rings the bell. Anything that arrives first settles it too.
  if (ring(game, now)) return { ...result, changed: true, announce: BELL };
  if (host && msg.type === 'sync-clock') {
    result.changed = startClock(game, now);
  } else if (msg.type === 'sync-press') {
    result.changed = press(game, playerId, now);
    if (result.changed && game.screen === 'sync-reveal') result.announce = '全員が押しました。結果を公開しました。';
  } else if (msg.type === 'sync-declare') {
    result.changed = declare(game, playerId, msg.choice);
    if (result.changed && game.screen === 'sync-choose') result.announce = '全員の宣言がそろいました。こっそりひとつ選んでください。';
  } else if (msg.type === 'sync-submit') {
    result.changed = submit(game, playerId, msg.choice);
    if (result.changed && game.screen !== 'sync-choose') result.announce = 'みんなの選択を公開しました。';
  } else if (msg.type === 'sync-vote') {
    result.changed = vote(game, playerId, msg.target);
    if (result.changed && game.screen === 'sync-reveal') result.announce = '全員が投票しました。答え合わせです。';
  } else if (host && msg.type === 'sync-next') {
    result.changed = advance(game, random);
  } else if (host && msg.type === 'sync-finish' && game.screen !== 'sync-results') {
    finish(game, true);
    result.changed = true;
  } else if (host && msg.type === 'sync-again' && game.screen === 'sync-results') {
    // People may have left since the last match.
    if (!enoughPlayers(room, result)) return result;
    room.game = deal(room.category, room.players, game, random);
    room.gameNumber = room.game.match;
    result.changed = true;
  }
  return result;
}

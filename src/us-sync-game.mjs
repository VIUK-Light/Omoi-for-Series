import { advance, deal, finish, isSyncGame, submit } from '../shared/us-sync-round.mjs';

export function handleSyncMessage(room, playerId, msg, random = Math.random) {
  const result = { changed: false, announce: '', voiceKeys: [] };
  const host = room.hostId === playerId;
  const game = room.game;
  if (!game) {
    if (!host || msg.type !== 'sync-start' || !isSyncGame(room.category)) return result;
    if (room.players.length < 2 || room.players.length > Math.min(6, room.maxPlayers)) {
      result.error = '参加者は2〜6人で設定してください。';
      return result;
    }
    // Match IDs must not repeat when the group leaves a game for the lobby.
    room.game = deal(room.category, room.players, { match: room.gameNumber ?? 0 }, random);
    room.gameNumber = room.game.match;
    result.changed = true;
    return result;
  }
  if (msg?.turnIndex !== game.turnIndex || msg.match !== game.match) return result;
  if (msg.type === 'sync-submit') {
    result.changed = submit(game, playerId, msg.choice);
    if (result.changed && game.screen === 'sync-reveal') result.announce = 'みんなの選択を公開しました。';
  } else if (host && msg.type === 'sync-next') {
    result.changed = advance(game, random);
  } else if (host && msg.type === 'sync-finish' && game.screen !== 'sync-results') {
    finish(game, true);
    result.changed = true;
  } else if (host && msg.type === 'sync-again' && game.screen === 'sync-results') {
    room.game = deal(room.category, room.players, game, random);
    room.gameNumber = room.game.match;
    result.changed = true;
  }
  return result;
}

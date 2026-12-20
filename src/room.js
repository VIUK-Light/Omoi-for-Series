// Durable Object: one instance per room. It owns the room state, persists it
// to storage so the room survives restarts and WebSocket hibernation, and
// pushes one sanitized view per session after every change. The turn rules all
// live in the per-kind flow modules.
import * as usGame from './online-game.mjs';
import * as couplesGame from './couples-game.mjs';
import * as adultsGame from './adults-game.mjs';
import { isDevelopmentHost, isPrivateLanHost } from '../shared/question-engine.mjs';
import adultsData from '../shared/questions/adults.json' with { type: 'json' };
import usData from '../shared/questions/us.json' with { type: 'json' };
import everyoneData from '../shared/questions/us-everyone.json' with { type: 'json' };

const CARDS = [...usData.questions, ...everyoneData.questions];

const ADULTS_IDLE_MS = 60 * 60 * 1000;
const flowFor = room => room.kind === 'adults' ? adultsGame : room.kind === 'couples' ? couplesGame : usGame;
const cardsFor = room => room.kind === 'adults' ? adultsData.questions : CARDS;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

// Only Adults Live is limited to the local network.
export function checkAdultsHost(url, kind) {
  if (kind !== 'adults' || isDevelopmentHost(url) || isPrivateLanHost(url)) return null;
  return json({ error: '各自の端末で遊べるのは開発環境か同じLAN内だけです。' }, 403);
}

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // WebSocket -> playerId
    this.room = null;
    // A sleeping room loses its JS map, but connected sockets keep their seat.
    for (const ws of state.getWebSockets()) {
      const playerId = ws.deserializeAttachment()?.playerId;
      if (playerId) this.sessions.set(ws, playerId);
    }
    this.ready = state.storage.get('room').then(saved => {
      if (!saved) return;
      this.room = saved;
      // A restart can lose a close event. Only attached sockets are still
      // connected, even if the last stored snapshot marked everyone online.
      const connected = new Set(this.sessions.values());
      for (const player of saved.players) player.online = connected.has(player.id);
    });
  }

  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);

    if (url.pathname === '/internal/create' && request.method === 'POST') {
      const options = await request.json().catch(() => ({}));
      const { code, maxPlayers, kind, name } = options;
      if (this.room) return json({ error: 'もう一度部屋を作ってください。' }, 409);
      const game = flowFor(options);
      const room = game.createRoom({ ...options, maxPlayers: kind === 'couples' ? 2 : Number(maxPlayers) || 6 });
      // Older Us and Couples clients omit the name and join separately.
      let seat;
      if (kind === 'adults' || name !== undefined) {
        try { seat = game.joinRoom(room, name); }
        catch (error) { return json({ error: error.message }, 400); }
      }
      this.room = room;
      await this.save(true);
      return json({ roomId: code, playerId: seat?.playerId });
    }

    // Reconnects and socket upgrades carry no kind. Check the stored room
    // against the original request host, even if a join omitted its kind.
    const blocked = checkAdultsHost(url, this.room?.kind);
    if (blocked) return blocked;

    if (url.pathname === '/internal/join' && request.method === 'POST') {
      if (!this.room) return json({ error: 'ルームが見つかりません。' }, 404);
      const { name, kind } = await request.json().catch(() => ({}));
      if ((this.room.kind === 'adults') !== (kind === 'adults')) {
        return json({ error: '別のシリーズのルームです。コードを確認してください。' }, 409);
      }
      try {
        const { playerId } = flowFor(this.room).joinRoom(this.room, name);
        await this.save(true);
        this.pushViews();
        return json({ playerId });
      } catch (error) {
        return json({ error: error.message }, 409);
      }
    }

    if (url.pathname === '/internal/view' && request.method === 'GET') {
      if (!this.room) return json({ error: 'ルームが見つかりません。' }, 404);
      const playerId = this.room.kind === 'adults'
        ? request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1]
        : url.searchParams.get('playerId');
      if (!this.room.players.some(player => player.id === playerId)) return json({ error: 'このルームには参加していません。' }, 404);
      const view = flowFor(this.room).viewFor(this.room, playerId, cardsFor(this.room));
      return json({ view });
    }

    if (url.pathname === '/internal/voice-key' && request.method === 'POST') {
      if (!this.room) return json({ error: 'ルームが見つかりません。' }, 404);
      const { playerId } = await request.json().catch(() => ({}));
      try {
        if (this.room.game?.screen !== 'guess') {
          return json({ error: '予想の受付は終了しました。' }, 409);
        }
        const key = usGame.registerVoiceKey(this.room, playerId);
        await this.save();
        return json(key);
      } catch (error) {
        return json({ error: error.message }, 404);
      }
    }

    if (request.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      // acceptWebSocket enables hibernation; incoming frames are delivered to
      // the webSocketMessage/webSocketClose handlers below, not to listeners.
      this.state.acceptWebSocket(server);
      if (!this.room) {
        server.send(JSON.stringify({ type: 'room_gone' }));
        server.close(1000, 'missing');
      }
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(ws, message) {
    try {
      await this.onMessage(ws, message);
    } catch (error) {
      console.error('[room] message handler failed:', error);
    }
  }

  async webSocketClose(ws) {
    try {
      await this.handleClose(ws);
    } catch (error) {
      console.error('[room] close handler failed:', error);
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }

  async onMessage(ws, data) {
    await this.ready;
    let msg;
    try { msg = JSON.parse(data); } catch { return; }
    if (typeof msg !== 'object' || msg === null) return;

    let playerId = this.sessions.get(ws);
    if (!playerId) {
      if (!this.room?.players.some(player => player.id === msg.playerId)) {
        ws.send(JSON.stringify({ type: 'room_gone' }));
        return;
      }
      playerId = msg.playerId;
      ws.serializeAttachment({ playerId });
      this.sessions.set(ws, playerId);
      this.setOnline(playerId, true);
      await this.save();
      this.pushViews();
    }
    if (msg.type === 'ping') { ws.send(JSON.stringify({ type: 'pong' })); return; }

    const result = flowFor(this.room).handleMessage(this.room, playerId, msg, cardsFor(this.room));
    if (result.error) { ws.send(JSON.stringify({ type: 'error', message: result.error })); return; }
    if (!result.changed) return;
    await this.save(true);
    await this.deleteVoice(result.voiceKeys);
    this.pushViews(null, result.announce);
  }

  async handleClose(ws) {
    await this.ready;
    const playerId = this.sessions.get(ws) ?? ws.deserializeAttachment?.()?.playerId;
    this.sessions.delete(ws);
    if (!playerId || !this.room) return;
    if ([...this.sessions.values()].includes(playerId)) return;
    this.setOnline(playerId, false);
    await this.save();
    this.pushViews();
  }

  setOnline(playerId, online) {
    const player = this.room?.players.find(entry => entry.id === playerId);
    if (player) player.online = online;
  }

  save(activity = false) {
    const storage = this.state.storage;
    // Heartbeats and reconnects must not keep abandoned answers alive.
    if (activity && this.room.kind === 'adults') {
      this.room.expiresAt = Date.now() + ADULTS_IDLE_MS;
      return Promise.all([storage.put('room', this.room), storage.setAlarm(this.room.expiresAt)]);
    }
    return storage.put('room', this.room);
  }

  async alarm() {
    await this.ready;
    if (this.room?.kind !== 'adults') return;
    if (this.room.expiresAt > Date.now()) return this.state.storage.setAlarm(this.room.expiresAt);
    this.room = null;
    this.sessions.clear();
    for (const ws of this.state.getWebSockets()) {
      if (ws.readyState !== 1) continue;
      ws.send(JSON.stringify({ type: 'room_gone' }));
      ws.close(1000, 'expired');
    }
    await this.state.storage.deleteAll();
  }

  async deleteVoice(keys) {
    if (!keys?.length || !this.env.VOICE) return;
    try {
      await this.env.VOICE.delete(keys);
    } catch {
      return; // Keep the keys registered so a later sweep can retry.
    }
    this.room.voiceKeys = this.room.voiceKeys.filter(key => !keys.includes(key));
    await this.save();
  }

  pushViews(excludeWs = null, announce = '') {
    if (!this.room) return;
    for (const [ws, playerId] of this.sessions) {
      if (ws === excludeWs || ws.readyState !== 1) continue;
      const view = flowFor(this.room).viewFor(this.room, playerId, cardsFor(this.room));
      const payload = { type: 'view', view };
      if (announce) payload.announce = announce;
      ws.send(JSON.stringify(payload));
    }
  }
}

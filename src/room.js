// Durable Object: one instance per room. It owns the room state, persists it
// to storage so the room survives restarts and WebSocket hibernation, and
// pushes one sanitized view per session after every change. The turn rules all
// live in the per-kind flow modules (online-game.mjs for Us, couples-game.mjs
// for Couples); nothing here decides game rules.
import * as usGame from './online-game.mjs';
import * as couplesGame from './couples-game.mjs';
import usData from '../shared/questions/us.json';
import everyoneData from '../shared/questions/us-everyone.json';

const CARDS = [...usData.questions, ...everyoneData.questions];

// Room kinds: 'us' (2〜6人, 賛成/反対予想ゲーム) and 'couples' (ふたり専用,
// 思いと予想の比較). The kind decides which pure flow module drives the room.
const flowFor = room => (room?.kind === 'couples' ? couplesGame : usGame);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // WebSocket -> playerId
    this.room = null;
    this.ready = state.storage.get('room').then(saved => { if (saved) this.room = saved; }).catch(() => {});
  }

  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);

    if (url.pathname === '/internal/create' && request.method === 'POST') {
      if (!this.room) {
        const { code, maxPlayers, kind, category } = await request.json().catch(() => ({}));
        const couples = kind === 'couples';
        this.room = couples
          ? couplesGame.createRoom({ code, category, maxPlayers: 2 })
          : usGame.createRoom({ code, category, maxPlayers: Number(maxPlayers) || 6 });
        await this.save();
      }
      return json({ ok: true });
    }

    if (url.pathname === '/internal/join' && request.method === 'POST') {
      if (!this.room) return json({ error: 'ルームが見つかりません。' }, 404);
      const { name } = await request.json().catch(() => ({}));
      try {
        const { playerId } = flowFor(this.room).joinRoom(this.room, name);
        await this.save();
        this.pushViews();
        return json({ playerId });
      } catch (error) {
        return json({ error: error.message }, 409);
      }
    }

    if (url.pathname === '/internal/view' && request.method === 'GET') {
      if (!this.room) return json({ error: 'ルームが見つかりません。' }, 404);
      const playerId = url.searchParams.get('playerId');
      if (!this.room.players.some(player => player.id === playerId)) return json({ error: 'このルームには参加していません。' }, 404);
      const view = this.room.kind === 'couples'
        ? couplesGame.viewFor(this.room, playerId)
        : usGame.viewFor(this.room, playerId, CARDS);
      return json({ view });
    }

    if (url.pathname === '/internal/voice-key' && request.method === 'POST') {
      if (!this.room) return json({ error: 'ルームが見つかりません。' }, 404);
      const { playerId } = await request.json().catch(() => ({}));
      try {
        if (this.room.kind === 'couples' || this.room.game?.screen !== 'guess') {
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

  async onMessage(ws, data) {
    await this.ready;
    let msg;
    try { msg = JSON.parse(data); } catch { return; }
    if (!this.room || typeof msg !== 'object' || msg === null) return;

    let playerId = this.sessions.get(ws);
    if (!playerId) {
      // Hibernation clears this.sessions while sockets stay open. Every client
      // message carries its playerId, so a woken session re-attaches itself.
      if (!this.room.players.some(player => player.id === msg.playerId)) return;
      playerId = msg.playerId;
      this.sessions.set(ws, playerId);
      this.setOnline(playerId, true);
      await this.save();
      this.pushViews();
    }
    if (msg.type === 'ping') { ws.send(JSON.stringify({ type: 'pong' })); return; }

    const result = flowFor(this.room).handleMessage(this.room, playerId, msg, CARDS);
    if (result.error) { ws.send(JSON.stringify({ type: 'error', message: result.error })); return; }
    if (!result.changed) return;
    await this.save();
    await this.deleteVoice(result.voiceKeys);
    this.pushViews(null, result.announce);
  }

  async handleClose(ws) {
    await this.ready;
    const playerId = this.sessions.get(ws);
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

  save() {
    return this.state.storage.put('room', this.room);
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
      const view = this.room.kind === 'couples'
        ? couplesGame.viewFor(this.room, playerId)
        : usGame.viewFor(this.room, playerId, CARDS);
      const payload = { type: 'view', view };
      if (announce) payload.announce = announce;
      ws.send(JSON.stringify(payload));
    }
  }
}

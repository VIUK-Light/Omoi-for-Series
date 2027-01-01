// Durable Object: one instance per room. It owns the room state, persists it
// to storage so the room survives restarts and WebSocket hibernation, and
// pushes one sanitized view per session after every change. The turn rules all
// live in the per-kind flow modules.
import { questionTurn, finishedQuestion } from './question-report.mjs';
import { PROBE_CODE } from './probe.mjs';
import { LIVE_PROTOCOL, LIVE_VERSION_CODE, LIVE_UPDATE_MESSAGE, LEGACY_ROOM_MESSAGE, liveVersionProblem } from '../shared/live-version.mjs';
import * as usGame from './online-game.mjs';
import * as couplesGame from './couples-game.mjs';
import * as adultsGame from './adults-game.mjs';
import { BELL } from './us-sync-game.mjs';
import { ring, ringsAt } from '../shared/us-sync-round.mjs';
import { playableCards } from '../us/deck.mjs';
import manifest from '../shared/series-manifest.json' with { type: 'json' };
import adultsData from '../shared/questions/adults.json' with { type: 'json' };
import usData from '../shared/questions/us.json' with { type: 'json' };
import everyoneData from '../shared/questions/us-everyone.json' with { type: 'json' };

const CARDS = [usData, everyoneData].flatMap(data => playableCards(data, manifest.series.us).cards);

const ROOM_IDLE_MS = 60 * 60 * 1000;
const flowFor = room => room.kind === 'adults' ? adultsGame : room.kind === 'couples' ? couplesGame : usGame;
const cardsFor = room => room.kind === 'adults' ? adultsData.questions : CARDS;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

// Public seat IDs appear in Us and Couples views. Only the joining browser
// gets the independent credential. Adults already uses private UUID seats.
function reserveSeat(room, name) {
  const { playerId } = flowFor(room).joinRoom(room, name);
  if (room.kind === 'adults') return { playerId };
  const seatToken = crypto.randomUUID();
  room.seatTokens[playerId] = seatToken;
  return { playerId, seatToken };
}

function authenticatedSeat(room, token) {
  if (!room || typeof token !== 'string' || !token) return;
  return room.players.find(({ id }) =>
    (room.kind === 'adults' ? id : room.seatTokens?.[id]) === token
  )?.id;
}

const bearer = request => request.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // WebSocket -> playerId
    this.room = null;
    this.ready = state.storage.get('room').then(async saved => {
      if (!saved) return;
      this.room = saved;
      // Rooms without an expiry predate private seats. Never restore those
      // sessions or assign their old answers to a new participant.
      if (!saved.expiresAt || saved.expiresAt <= Date.now()) return this.expire();
      // A persisted room from a different release must never be interpreted by
      // this version's game rules. Let it expire on the original deadline.
      if (!this.isCurrentRoom()) {
        for (const ws of state.getWebSockets()) this.closeForUpdate(ws, LEGACY_ROOM_MESSAGE);
        await state.storage.setAlarm(saved.expiresAt);
        return;
      }
      for (const ws of state.getWebSockets()) {
        const attachment = ws.deserializeAttachment();
        if (!attachment?.playerId) continue; // A newly accepted, unauthenticated socket.
        if (attachment.liveProtocol !== LIVE_PROTOCOL) {
          this.closeForUpdate(ws);
          continue;
        }
        const playerId = attachment.playerId;
        if (saved.players.some(p => p.id === playerId)) this.sessions.set(ws, playerId);
      }
      // A restart can lose a close event. Only attached sockets are still
      // connected, even if the last stored snapshot marked everyone online.
      const connected = new Set(this.sessions.values());
      for (const player of saved.players) player.online = connected.has(player.id);
    });
  }

  isCurrentRoom() {
    return this.room?.liveProtocol === LIVE_PROTOCOL;
  }

  closeForUpdate(ws, message = LIVE_UPDATE_MESSAGE) {
    this.sessions.delete(ws);
    if (ws.readyState !== 1) return;
    try {
      // Old clients already know room_gone as a terminal event; new clients
      // also show the explicit update message. No view or answer is sent.
      ws.send(JSON.stringify({ type: 'room_gone', code: LIVE_VERSION_CODE, message }));
      ws.close(1008, 'live protocol mismatch');
    } catch { /* The peer may already have disconnected. */ }
  }

  async fetch(request) {
    await this.ready;
    if (this.room && this.room.expiresAt <= Date.now()) await this.expire();
    const url = new URL(request.url);

    if (url.pathname === '/internal/probe-cleanup' && request.method === 'POST') {
      if (this.room && this.room.code !== PROBE_CODE) return new Response(null, { status: 404 });
      if (this.room) await this.expire();
      return json({ deleted: true });
    }

    if (url.pathname === '/internal/create' && request.method === 'POST') {
      const options = await request.json().catch(() => ({}));
      const { code, maxPlayers, kind, name } = options;
      if (this.room) return json({ error: 'もう一度部屋を作ってください。' }, 409);
      const game = flowFor(options);
      const room = game.createRoom({ ...options, maxPlayers: kind === 'couples' ? 2 : Number(maxPlayers) || 6 });
      room.liveProtocol = LIVE_PROTOCOL;
      if (kind !== 'adults') room.seatTokens = {};
      // A two-step creation can omit the name and reserve a seat separately.
      let seat;
      if (kind === 'adults' || name !== undefined) {
        try { seat = reserveSeat(room, name); }
        catch (error) { return json({ error: error.message }, 400); }
      }
      this.room = room;
      await this.save(true);
      return json({ roomId: code, ...seat, liveProtocol: LIVE_PROTOCOL });
    }

    if (url.pathname === '/internal/join' && request.method === 'POST') {
      if (!this.room) return json({ error: 'ルームが見つかりません。' }, 404);
      if (!this.isCurrentRoom()) return json(liveVersionProblem(LEGACY_ROOM_MESSAGE), 409);
      const { name, kind } = await request.json().catch(() => ({}));
      const series = this.room.kind ?? 'us';
      if ((kind !== undefined || series === 'adults') && kind !== series) {
        return json({ error: '別のシリーズのルームです。コードを確認してください。' }, 409);
      }
      try {
        const seat = reserveSeat(this.room, name);
        await this.save(true);
        this.pushViews();
        return json({ ...seat, liveProtocol: LIVE_PROTOCOL });
      } catch (error) {
        return json({ error: error.message }, 409);
      }
    }

    if (url.pathname === '/internal/view' && request.method === 'GET') {
      if (!this.room) return json({ error: 'ルームが見つかりません。' }, 404);
      const playerId = authenticatedSeat(this.room, bearer(request));
      if (!playerId) return json({ error: 'このルームには参加していません。' }, 404);
      if (!this.isCurrentRoom()) return json(liveVersionProblem(LEGACY_ROOM_MESSAGE), 409);
      const view = flowFor(this.room).viewFor(this.room, playerId, cardsFor(this.room));
      return json({ view, liveProtocol: LIVE_PROTOCOL });
    }

    if (url.pathname === '/internal/voice-key' && request.method === 'POST') {
      if (!this.room) return json({ error: 'ルームが見つかりません。' }, 404);
      const playerId = authenticatedSeat(this.room, bearer(request));
      if (!playerId || !this.room.voiceKeys) return json({ error: 'このルームには参加していません。' }, 404);
      if (!this.isCurrentRoom()) return json(liveVersionProblem(LEGACY_ROOM_MESSAGE), 409);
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
      } else if (!this.isCurrentRoom()) this.closeForUpdate(server, LEGACY_ROOM_MESSAGE);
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

    if (!this.room) return;
    if (this.room.expiresAt <= Date.now()) return this.expire();
    if (!this.isCurrentRoom()) return this.closeForUpdate(ws, LEGACY_ROOM_MESSAGE);
    let playerId = this.sessions.get(ws);
    if (!playerId) {
      if (msg.liveProtocol !== LIVE_PROTOCOL) return this.closeForUpdate(ws);
      const token = this.room.kind === 'adults' ? msg.playerId : msg.seatToken;
      playerId = authenticatedSeat(this.room, token);
      if (msg.type !== 'auth' || !playerId || playerId !== msg.playerId) {
        ws.send(JSON.stringify({ type: 'room_gone' }));
        ws.close(1008, 'invalid session');
        return;
      }
      ws.serializeAttachment({ playerId, liveProtocol: LIVE_PROTOCOL });
      this.sessions.set(ws, playerId);
      this.setOnline(playerId, true);
      await this.save();
      this.pushViews();
      return;
    }
    if (msg.type === 'ping') { ws.send(JSON.stringify({ type: 'pong' })); return; }

    const turn = this.env.QUESTION_REPORTS && this.room.code !== PROBE_CODE ? questionTurn(this.room) : null;
    const result = flowFor(this.room).handleMessage(this.room, playerId, msg, cardsFor(this.room));
    if (result.error) { ws.send(JSON.stringify({ type: 'error', message: result.error })); return; }
    if (!result.changed) {
      // A retry can arrive after the original acknowledgement was lost.
      if (msg.type === 'end' && this.room.game?.screen === 'ended') {
        ws.send(JSON.stringify({ type: 'view', liveProtocol: LIVE_PROTOCOL, view: flowFor(this.room).viewFor(this.room, playerId, cardsFor(this.room)) }));
      }
      return;
    }
    if (['recover-room', 'leave-lobby'].includes(msg.type) && this.room.seatTokens) {
      for (const id of Object.keys(this.room.seatTokens)) {
        if (!this.room.players.some(p => p.id === id)) delete this.room.seatTokens[id];
      }
    }
    const outcome = finishedQuestion(turn, msg.type, this.room.game?.screen);
    await this.save(true);
    if (outcome) {
      // An optional, one-shot aggregate. Never delay the room, retry an
      // ambiguous increment, or log an exception with game data.
      this.state.waitUntil(this.recordQuestion(outcome));
    }
    for (const [client, id] of this.sessions) {
      if (this.room.players.some(p => p.id === id)) continue;
      this.sessions.delete(client);
      if (client.readyState === 1) {
        client.send(JSON.stringify({ type: 'seat_released' }));
        client.close(1000, 'seat released');
      }
    }
    await this.deleteVoice(result.voiceKeys);
    this.pushViews(null, result.announce);
  }

  async recordQuestion(outcome) {
    try { await this.env.QUESTION_REPORTS.useQuestion(outcome); }
    catch { /* Workspace availability is independent of play. */ }
  }

  async handleClose(ws) {
    await this.ready;
    const playerId = this.sessions.get(ws) ?? ws.deserializeAttachment?.()?.playerId;
    this.sessions.delete(ws);
    if (!playerId || !this.isCurrentRoom()) return;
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
    if (activity) {
      this.room.expiresAt = Date.now() + (this.room.code === PROBE_CODE ? 60_000 : ROOM_IDLE_MS);
      return Promise.all([storage.put('room', this.room), this.setAlarm()]);
    }
    return storage.put('room', this.room);
  }

  // An object has one alarm. The Us clock borrows it while its bell is due.
  setAlarm() {
    return this.state.storage.setAlarm(this.isCurrentRoom()
      ? Math.min(this.room.expiresAt, ringsAt(this.room.game) ?? Infinity) : this.room.expiresAt);
  }

  async alarm() {
    await this.ready;
    if (!this.room) return;
    if (this.room.expiresAt <= Date.now()) return this.expire();
    if (!this.isCurrentRoom()) return this.setAlarm();
    const rang = ring(this.room.game);
    await this.setAlarm();
    if (!rang) return;
    // The bell is nobody's activity, so the room does not live any longer for it.
    await this.save();
    this.pushViews(null, BELL);
  }

  async expire() {
    const keys = this.room.voiceKeys;
    this.room = null;
    this.sessions.clear();
    for (const ws of this.state.getWebSockets()) {
      if (ws.readyState !== 1) continue;
      try {
        ws.send(JSON.stringify({ type: 'room_gone' }));
        ws.close(1000, 'expired');
      } catch { /* A disconnected peer cannot prevent storage cleanup. */ }
    }
    await this.state.storage.deleteAll();
    if (keys?.length && this.env.VOICE) await this.env.VOICE.delete(keys);
  }

  async deleteVoice(keys) {
    if (!keys?.length || !this.env.VOICE) return;
    const room = this.room;
    try {
      await this.env.VOICE.delete(keys);
    } catch {
      return; // Keep the keys registered so a later sweep can retry.
    }
    if (!room || room !== this.room) return;
    this.room.voiceKeys = this.room.voiceKeys.filter(key => !keys.includes(key));
    await this.save();
  }

  pushViews(excludeWs = null, announce = '') {
    if (!this.isCurrentRoom()) return;
    for (const [ws, playerId] of this.sessions) {
      if (ws === excludeWs || ws.readyState !== 1) continue;
      const view = flowFor(this.room).viewFor(this.room, playerId, cardsFor(this.room));
      const payload = { type: 'view', liveProtocol: LIVE_PROTOCOL, view };
      if (announce) payload.announce = announce;
      ws.send(JSON.stringify(payload));
    }
  }
}

// Durable Object: Room state + WebSocket real-time sync
// One instance per room. Ephemeral (no persistence after room ends).

import { createGame, advanceGame, currentCard, mainPlayer, totalTurns } from './game-engine.js';

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // WebSocket -> { playerId, name }
    this.room = null; // { series, players, game, questionIds, ... }
    this.lastActivity = Date.now();
  }

  async fetch(request) {
    const url = new URL(request.url);

    // Internal init
    if (url.pathname === '/internal/init' && request.method === 'POST') {
      const body = await request.json();
      this.room = {
        series: body.series || 'us',
        maxPlayers: body.maxPlayers || 6,
        players: [],
        game: null,
        questionIds: [],
        createdAt: Date.now(),
      };
      return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
    }

    // Join
    if (url.pathname === '/internal/join' && request.method === 'POST') {
      const body = await request.json();
      const { name } = body;
      if (!this.room) return new Response(JSON.stringify({ error: 'Room not initialized' }), { status: 404 });
      if (this.room.players.length >= this.room.maxPlayers) {
        return new Response(JSON.stringify({ error: 'Room full' }), { status: 403 });
      }
      // Check duplicate name
      if (this.room.players.some(p => p.name === name)) {
        return new Response(JSON.stringify({ error: 'Name taken' }), { status: 409 });
      }
      const playerId = `p${this.room.players.length + 1}`;
      this.room.players.push({ id: playerId, name });
      this.broadcast({ type: 'player_joined', playerId, name, playerCount: this.room.players.length });
      return new Response(JSON.stringify({ playerId, name }), { headers: { 'Content-Type': 'application/json' } });
    }

    // State
    if (url.pathname === '/internal/state') {
      if (!this.room) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
      return new Response(JSON.stringify({
        series: this.room.series,
        players: this.room.players,
        game: this.room.game,
        playerCount: this.room.players.length,
      }), { headers: { 'Content-Type': 'application/json' } });
    }

    // WebSocket upgrade
    if (request.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.state.acceptWebSocket(server);
      server.addEventListener('message', (event) => this.handleMessage(server, event.data));
      server.addEventListener('close', () => this.handleClose(server));
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Not found', { status: 404 });
  }

  handleMessage(ws, data) {
    let msg;
    try { msg = JSON.parse(data); } catch { return; }
    const session = this.sessions.get(ws);
    if (!session && msg.type !== 'auth') return;

    switch (msg.type) {
      case 'auth':
        // Associate WebSocket with player
        const player = this.room?.players.find(p => p.id === msg.playerId);
        if (player) {
          this.sessions.set(ws, { playerId: msg.playerId, name: player.name });
          ws.send(JSON.stringify({ type: 'auth_ok', playerId: msg.playerId }));
          this.broadcast({ type: 'player_online', playerId: msg.playerId }, ws);
        }
        break;

      case 'start':
        if (!this.room || this.room.game) return;
        if (this.room.players.length < 2) return;
        // Load questions (series-specific)
        // For now, questions are loaded client-side; server just tracks state
        this.room.game = {
          screen: 'choose',
          turnIndex: 0,
          rounds: msg.rounds || 3,
          initialRounds: msg.rounds || 3,
          questionId: null,
          remainingIds: [],
          usedIds: [],
          answer: null,
          correctIds: [],
          conditionOpen: false,
          completedTurns: [],
          endedEarly: false,
          catalog: null,
          audience: this.room.series === 'us' ? 'family' : 'family',
        };
        this.broadcast({ type: 'game_started', game: this.room.game });
        break;

      case 'answer':
        if (!this.room?.game || this.room.game.screen !== 'choose') return;
        const { choice } = msg;
        if (!['1', '2'].includes(choice)) return;
        this.room.game.answer = choice;
        this.room.game.screen = 'guess';
        // Don't broadcast the answer; only notify that main player has answered
        this.broadcast({ type: 'player_answered', playerId: session.playerId });
        break;

      case 'reveal':
        if (!this.room?.game || this.room.game.screen !== 'guess') return;
        this.room.game.screen = 'score';
        // Broadcast the revealed answer to all
        this.broadcast({ type: 'revealed', answer: this.room.game.answer });
        break;

      case 'advance':
        if (!this.room?.game || this.room.game.screen !== 'score') return;
        // Record completed turn
        this.room.game.completedTurns.push({
          playerId: this.room.players[this.room.game.turnIndex % this.room.players.length].id,
          questionId: this.room.game.questionId,
          correctIds: [...this.room.game.correctIds],
        });
        this.room.game.answer = null;
        this.room.game.correctIds = [];
        this.room.game.conditionOpen = false;
        if (this.room.game.turnIndex + 1 >= this.room.players.length * this.room.game.rounds) {
          this.room.game.screen = 'results';
          this.broadcast({ type: 'game_over', game: this.room.game });
        } else {
          this.room.game.turnIndex++;
          this.room.game.screen = 'choose';
          this.room.game.questionId = null; // Client picks next question
          this.broadcast({ type: 'turn_advanced', game: this.room.game });
        }
        break;

      case 'pass':
        if (!this.room?.game) return;
        this.room.game.answer = null;
        this.room.game.correctIds = [];
        this.room.game.conditionOpen = false;
        this.room.game.screen = 'choose';
        this.room.game.questionId = null;
        this.broadcast({ type: 'passed', game: this.room.game });
        break;

      case 'toggle_condition':
        if (!this.room?.game || this.room.game.screen !== 'score') return;
        this.room.game.conditionOpen = !this.room.game.conditionOpen;
        this.broadcast({ type: 'condition_toggled', conditionOpen: this.room.game.conditionOpen });
        break;

      case 'guess':
        // Player submits a prediction
        if (!this.room?.game || this.room.game.screen !== 'guess') return;
        if (!this.room.game.guesses) this.room.game.guesses = {};
        this.room.game.guesses[session.playerId] = {
          choice: msg.choice,
          reason: msg.reason || '',
          timestamp: Date.now(),
        };
        this.broadcast({ type: 'guess_submitted', playerId: session.playerId }, ws);
        // Check if all non-main players have guessed
        const mainPlayerId = this.room.players[this.room.game.turnIndex % this.room.players.length].id;
        const guessers = this.room.players.filter(p => p.id !== mainPlayerId);
        const allGuessed = guessers.every(p => this.room.game.guesses[p.id]);
        if (allGuessed) {
          this.broadcast({ type: 'all_guessed' });
        }
        break;

      case 'ping':
        ws.send(JSON.stringify({ type: 'pong' }));
        break;
    }
  }

  handleClose(ws) {
    const session = this.sessions.get(ws);
    if (session) {
      this.sessions.delete(ws);
      this.broadcast({ type: 'player_offline', playerId: session.playerId });
    }
  }

  broadcast(msg, excludeWs = null) {
    const data = JSON.stringify(msg);
    for (const [ws] of this.sessions) {
      if (ws !== excludeWs && ws.readyState === 1) {
        ws.send(data);
      }
    }
  }
}

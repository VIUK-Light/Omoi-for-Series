// Cloudflare Worker entry point for Omoi for Us online mode
// Handles HTTP routing and WebSocket upgrade to Durable Objects

export { Room } from './room.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    // API routes
    if (url.pathname.startsWith('/api/')) {
      return handleApi(request, env, url);
    }

    // WebSocket upgrade for room
    if (url.pathname.startsWith('/ws/')) {
      const roomId = url.pathname.split('/')[2];
      if (!roomId) return new Response('Room ID required', { status: 400 });

      const id = env.ROOM.idFromName(roomId);
      const stub = env.ROOM.get(id);
      return stub.fetch(request);
    }

    // Static assets are served by Cloudflare Pages
    return new Response('Not found', { status: 404 });
  },
};

async function handleApi(request, env, url) {
  const path = url.pathname;

  // Create room
  if (path === '/api/room/create' && request.method === 'POST') {
    const body = await request.json();
    const series = body.series || 'us';
    const roomId = generateRoomCode();
    const id = env.ROOM.idFromName(roomId);
    const stub = env.ROOM.get(id);
    await stub.fetch(new Request('http://internal/init', {
      method: 'POST',
      body: JSON.stringify({ series, maxPlayers: parseInt(env.MAX_PLAYERS) }),
    }));
    return jsonResponse({ roomId, series });
  }

  // Join room
  if (path === '/api/room/join' && request.method === 'POST') {
    const body = await request.json();
    const { roomId, name } = body;
    if (!roomId || !name) return jsonResponse({ error: 'roomId and name required' }, 400);

    const id = env.ROOM.idFromName(roomId);
    const stub = env.ROOM.get(id);
    const res = await stub.fetch(new Request('http://internal/join', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }));
    return res;
  }

  // Get room state
  if (path === '/api/room/state' && request.method === 'GET') {
    const roomId = url.searchParams.get('roomId');
    if (!roomId) return jsonResponse({ error: 'roomId required' }, 400);

    const id = env.ROOM.idFromName(roomId);
    const stub = env.ROOM.get(id);
    const res = await stub.fetch(new Request('http://internal/state'));
    return res;
  }

  // Voice upload
  if (path === '/api/voice/upload' && request.method === 'POST') {
    const formData = await request.formData();
    const roomId = formData.get('roomId');
    const playerId = formData.get('playerId');
    const audio = formData.get('audio');
    if (!roomId || !playerId || !audio) return jsonResponse({ error: 'missing fields' }, 400);

    // Store in R2 with room-scoped key (ephemeral)
    const key = `voice/${roomId}/${playerId}/${Date.now()}.webm`;
    await env.VOICE.put(key, audio.stream());
    return jsonResponse({ url: `/api/voice/${key}` });
  }

  // Voice playback
  if (path.startsWith('/api/voice/') && request.method === 'GET') {
    const key = path.replace('/api/voice/', '');
    const object = await env.VOICE.get(key);
    if (!object) return new Response('Not found', { status: 404 });
    return new Response(object.body, {
      headers: { 'Content-Type': 'audio/webm', 'Cache-Control': 'no-cache' },
    });
  }

  return new Response('Not found', { status: 404, headers: CORS_HEADERS });
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

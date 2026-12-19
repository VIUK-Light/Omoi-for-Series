// Cloudflare Worker entry point for the series' Live previews.
// HTTP routing, WebSocket upgrades to room Durable Objects, and ephemeral
// voice storage. Static files fall through to the ASSETS binding.
export { Room } from './room.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const MAX_VOICE_BYTES = 1024 * 1024;
// Live rooms exist on loopback and on the operator's
// own private LAN (192.168.x.x, 10.x.x.x, 172.16-31.x.x, *.local) so a group
// can play from phones on the same Wi-Fi. Public origins stay blocked.
const DEV_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '::1']);
const DEV_HOST = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)(?:\d{1,3}\.){0,3}\d{1,3}$|^[a-z0-9-]+\.local$/i;
const ROOM_CODE = /^[A-Z2-9]{6}$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS });
    if (url.pathname.startsWith('/api/')) return withCors(await handleApi(request, env, url));
    if (url.pathname.startsWith('/ws/')) return handleRoomSocket(request, env, url);
    // Pages are served by GitHub Pages; this Worker only speaks /api and /ws.
    return new Response('Not found', { status: 404 });
  },
};

// Durable Object replies and error paths must all carry CORS headers, or the
// browser blocks them before any code can see the status.
function withCors(response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}

// Live rooms only ever exist on loopback or a private LAN.
function ensureDevHost(url) {
  if (DEV_HOSTNAMES.has(url.hostname) || DEV_HOST.test(url.hostname)) return null;
  return jsonResponse({ error: '各自の端末で遊べるのは開発環境か同じLAN内だけです。' }, 403);
}

function roomStub(env, roomId) {
  return env.ROOM.get(env.ROOM.idFromName(roomId));
}

function handleRoomSocket(request, env, url) {
  const blocked = ensureDevHost(url);
  if (blocked) return blocked;
  const roomId = url.pathname.split('/')[2];
  if (!roomId || !ROOM_CODE.test(roomId)) return new Response('Room ID required', { status: 400 });
  return roomStub(env, roomId).fetch(request);
}


async function verifyTurnstile(env, token, expectedAction, clientIp) {
  const secret = env.TURNSTILE_SECRET;
  if (!secret) return true; // dev: secret 未設定ならスキップ
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const hostnames = (env.TURNSTILE_HOSTNAMES || '')
    .split(',').map(h => h.trim()).filter(Boolean);
  if (hostnames.length === 0) return true; // hostnames 未設定なら hostname チェックをスキップ (dev)
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: clientIp || '',
      }),
    });
    if (!res.ok) return false;
    const result = await res.json();
    if (result.success !== true) return false;
    // テストキー (result_with_testing_key) のときは hostname チェックをスキップ。
    const testingKey = result?.metadata?.result_with_testing_key === true;
    if (!testingKey && hostnames.length > 0 && !hostnames.includes(result.hostname)) return false;
    if (expectedAction && result.action && result.action !== expectedAction) return false;
    return true;
  } catch {
    return false;
  }
}

async function handleApi(request, env, url) {
  const path = url.pathname;

  if (path === '/api/config' && request.method === 'GET') {
    return jsonResponse({
      maxPlayers: Number(env.MAX_PLAYERS) || 6,
      voiceMaxSeconds: Number(env.VOICE_MAX_SECONDS) || 30,
      voiceAvailable: Boolean(env.VOICE),
      turnstileSiteKey: env.TURNSTILE_SITE_KEY || '1x00000000000000000000AA',
      turnstileEnabled: Boolean(env.TURNSTILE_SECRET),
    });
  }

  // Adults reserves the creator's private seat in the same request.
  if (path === '/api/room/create' && request.method === 'POST') {
    const blocked = ensureDevHost(url);
    if (blocked) return blocked;
    const body = await request.json().catch(() => ({}));
    const kind = ['couples', 'adults'].includes(body.kind) ? body.kind : 'us';
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const ok = await verifyTurnstile(env, body.turnstileToken, 'create-room', ip);
    if (!ok) return jsonResponse({ error: 'bot check failed' }, 403);
    const roomId = generateRoomCode();
    const created = await roomStub(env, roomId).fetch(new Request('http://internal/internal/create', {
      method: 'POST',
      body: JSON.stringify({ code: roomId, kind, category: body.category, name: body.name, style: body.style, maxPlayers: Number(env.MAX_PLAYERS) || 6 }),
    }));
    if (!created.ok || kind === 'adults') return created;
    return jsonResponse({ roomId });
  }

  // Join room
  if (path === '/api/room/join' && request.method === 'POST') {
    const blocked = ensureDevHost(url);
    if (blocked) return blocked;
    const body = await request.json().catch(() => ({}));
    const { roomId, name } = body;
    if (!roomId || !ROOM_CODE.test(roomId)) return jsonResponse({ error: 'ルームコードを確認してください。' }, 400);
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const ok = await verifyTurnstile(env, body.turnstileToken, 'join-room', ip);
    if (!ok) return jsonResponse({ error: 'bot check failed' }, 403);
    return roomStub(env, roomId).fetch(new Request('http://internal/internal/join', {
      method: 'POST',
      body: JSON.stringify({ name, kind: body.kind }),
    }));
  }

  // The caller's own sanitized view (used on load and after reconnects)
  if (path === '/api/room/view' && request.method === 'GET') {
    const blocked = ensureDevHost(url);
    if (blocked) return blocked;
    const roomId = url.searchParams.get('roomId');
    if (!roomId || !ROOM_CODE.test(roomId)) return jsonResponse({ error: 'roomId required' }, 400);
    // Keep private seats out of request URLs and access logs.
    const playerId = url.searchParams.get('playerId') || '';
    const headers = { Authorization: request.headers.get('Authorization') || '' };
    return roomStub(env, roomId).fetch(new Request(`http://internal/internal/view?playerId=${encodeURIComponent(playerId)}`, { headers }));
  }

  // Voice upload: ephemeral, room-scoped, size-capped
  if (path === '/api/voice/upload' && request.method === 'POST') {
    if (!env.VOICE) return jsonResponse({ error: '音声の保存先が設定されていません。' }, 503);
    const formData = await request.formData();
    const roomId = formData.get('roomId');
    const playerId = formData.get('playerId');
    const audio = formData.get('audio');
    if (!roomId || !ROOM_CODE.test(roomId) || !playerId || !audio) return jsonResponse({ error: 'missing fields' }, 400);
    if (audio.size > MAX_VOICE_BYTES) return jsonResponse({ error: '音声が大きすぎます。30秒以内で録音し直してください。' }, 413);
    const keyResponse = await roomStub(env, roomId).fetch(new Request('http://internal/internal/voice-key', {
      method: 'POST',
      body: JSON.stringify({ playerId }),
    }));
    if (!keyResponse.ok) return jsonResponse({ error: 'ルームに参加していません。' }, 404);
    const { key } = await keyResponse.json();
    await env.VOICE.put(key, await audio.arrayBuffer(), {
      httpMetadata: { contentType: audio.type || 'audio/webm' },
    });
    return jsonResponse({ key, url: `/api/voice/${key}` });
  }

  // Voice playback
  if (path.startsWith('/api/voice/') && request.method === 'GET') {
    const key = path.slice('/api/voice/'.length);
    if (!key.startsWith('voice/')) return new Response('Not found', { status: 404 });
    if (!env.VOICE) return new Response('Voice storage unavailable', { status: 503 });
    const object = await env.VOICE.get(key);
    if (!object) return new Response('Not found', { status: 404 });
    return new Response(object.body, {
      headers: { 'Content-Type': object.httpMetadata?.contentType || 'audio/webm', 'Cache-Control': 'no-store' },
    });
  }

  return new Response('Not found', { status: 404, headers: CORS_HEADERS });
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...CORS_HEADERS } });
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => chars[byte % chars.length]).join('');
}

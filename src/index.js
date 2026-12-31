// Cloudflare Worker entry point for the series' Live games.
// HTTP routing, WebSocket upgrades to room Durable Objects, and ephemeral
// voice storage. GitHub Pages serves the static files.
import { LIVE_PROTOCOL, LIVE_VERSION_CODE, LIVE_UPDATE_MESSAGE, liveVersionProblem } from '../shared/live-version.mjs';
import { feedbackValues, insertFeedback, expireFeedback } from './feedback.mjs';
import { readReport, workspaceReport } from './question-report.mjs';
export { Room } from './room.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const MAX_VOICE_BYTES = 1024 * 1024;
const ROOM_CODE = /^[A-Z2-9]{6}$/;

export default {
  async scheduled(_event, env) {
    await env.FEEDBACK.prepare(expireFeedback).run();
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (env.ENVIRONMENT === 'production') {
      const hosts = turnstileHosts(env);
      if (!env.TURNSTILE_SECRET || !env.TURNSTILE_SITE_KEY || !hosts.length) {
        return jsonResponse({ error: '参加の確認を準備中です。' }, 503);
      }
      const origin = request.headers.get('Origin');
      if (origin && !hosts.some(host => origin === `https://${host}`)) {
        return jsonResponse({ error: '公式サイトから参加してください。' }, 403);
      }
    }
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

function roomStub(env, roomId) {
  return env.ROOM.get(env.ROOM.idFromName(roomId));
}

function handleRoomSocket(request, env, url) {
  const roomId = url.pathname.split('/')[2];
  if (!roomId || !ROOM_CODE.test(roomId)) return new Response('Room ID required', { status: 400 });
  return roomStub(env, roomId).fetch(request);
}

function turnstileHosts(env) {
  return (env.TURNSTILE_HOSTNAMES || '').split(',').map(h => h.trim()).filter(Boolean);
}

async function verifyTurnstile(env, token, expectedAction, clientIp) {
  const secret = env.TURNSTILE_SECRET;
  if (!secret) return true; // dev: secret 未設定ならスキップ
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const hostnames = turnstileHosts(env);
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
    // Test keys can omit the action and return a synthetic hostname.
    const testingKey = result?.metadata?.result_with_testing_key === true;
    if (testingKey && env.ENVIRONMENT === 'production') return false;
    if (!testingKey && hostnames.length > 0 && !hostnames.includes(result.hostname)) return false;
    return result.action === expectedAction || (testingKey && !result.action);
  } catch {
    return false;
  }
}

async function handleApi(request, env, url) {
  const path = url.pathname;

  if (path === '/api/config' && request.method === 'GET') {
    return jsonResponse({
      liveProtocol: LIVE_PROTOCOL,
      maxPlayers: Number(env.MAX_PLAYERS) || 6,
      voiceMaxSeconds: Number(env.VOICE_MAX_SECONDS) || 30,
      voiceAvailable: Boolean(env.VOICE),
      turnstileSiteKey: env.TURNSTILE_SITE_KEY || '1x00000000000000000000AA',
      turnstileEnabled: Boolean(env.TURNSTILE_SECRET),
    });
  }

  const feedback = path === '/api/feedback';
  if ((feedback || path === '/api/report-question') && request.method === 'POST') {
    const ip = request.headers.get('CF-Connecting-IP');
    const unavailable = () => jsonResponse({ error: '送信を受け付けられません。' }, 503);
    try {
      if (env.ENVIRONMENT === 'production' && (!env.REPORT_LIMIT || !ip)) return unavailable();
      if (env.REPORT_LIMIT) {
        const rate = await env.REPORT_LIMIT.limit({ key: ip || 'local' });
        if (!rate.success) return jsonResponse({ error: 'しばらくお待ちください。' }, 429);
      }
      const body = await readReport(request);
      const report = feedback ? feedbackValues(body) : workspaceReport(body);
      if (!report) return jsonResponse({ error: '報告内容を確認してください。' }, 400);
      if (!await verifyTurnstile(env, body.turnstileToken, feedback ? 'series-feedback' : 'report-question', ip)) {
        return jsonResponse({ error: 'bot check failed' }, 403);
      }
      if (feedback) {
        const saved = await env.FEEDBACK.prepare(insertFeedback).bind(...report).run();
        return saved.success ? jsonResponse({ ok: true }) : unavailable();
      }
      const result = await env.QUESTION_REPORTS.submit(report);
      return result?.ok === true ? jsonResponse({ ok: true }) : unavailable();
    } catch {
      // Never log the note, forward it to a public fallback, or claim delivery.
      return unavailable();
    }
  }

  // A single Turnstile token covers creation and the creator's seat.
  if (path === '/api/room/create' && request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    if (body?.liveProtocol !== LIVE_PROTOCOL) return versionMismatch();
    const kind = ['couples', 'adults'].includes(body.kind) ? body.kind : 'us';
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const ok = await verifyTurnstile(env, body.turnstileToken, 'create-room', ip);
    if (!ok) return jsonResponse({ error: 'bot check failed' }, 403);
    const roomId = generateRoomCode();
    return roomStub(env, roomId).fetch(new Request('http://internal/internal/create', {
      method: 'POST',
      body: JSON.stringify({ code: roomId, kind, category: body.category, exclude: body.exclude === true, name: body.name, style: body.style, maxPlayers: Number(env.MAX_PLAYERS) || 6 }),
    }));
  }

  // Join room
  if (path === '/api/room/join' && request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    if (body?.liveProtocol !== LIVE_PROTOCOL) return versionMismatch();
    const { roomId, name } = body;
    if (!roomId || !ROOM_CODE.test(roomId)) return jsonResponse({ error: 'ルームコードを確認してください。' }, 400);
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const ok = await verifyTurnstile(env, body.turnstileToken, 'join-room', ip);
    if (!ok) return jsonResponse({ error: 'bot check failed' }, 403);
    return roomStub(env, roomId).fetch(new Request(new URL('/internal/join', url), {
      method: 'POST',
      body: JSON.stringify({ name, kind: body.kind }),
    }));
  }

  // The caller's own sanitized view (used on load and after reconnects)
  if (path === '/api/room/view' && request.method === 'GET') {
    if (url.searchParams.get('liveProtocol') !== String(LIVE_PROTOCOL)) return versionMismatch();
    const roomId = url.searchParams.get('roomId');
    if (!roomId || !ROOM_CODE.test(roomId)) return jsonResponse({ error: 'roomId required' }, 400);
    // Keep private seats out of request URLs and access logs.
    const headers = { Authorization: request.headers.get('Authorization') || '' };
    return roomStub(env, roomId).fetch(new Request(new URL('/internal/view', url), { headers }));
  }

  // Voice upload: ephemeral, room-scoped, size-capped
  if (path === '/api/voice/upload' && request.method === 'POST') {
    if (!env.VOICE) return jsonResponse({ error: '音声の保存先が設定されていません。' }, 503);
    const formData = await request.formData();
    if (formData.get('liveProtocol') !== String(LIVE_PROTOCOL)) return versionMismatch();
    const roomId = formData.get('roomId');
    const audio = formData.get('audio');
    if (!roomId || !ROOM_CODE.test(roomId) || !(audio instanceof File)) return jsonResponse({ error: 'missing fields' }, 400);
    if (!audio.type.startsWith('audio/')) return jsonResponse({ error: '音声ファイルを送ってください。' }, 400);
    if (audio.size > MAX_VOICE_BYTES) return jsonResponse({ error: '音声が大きすぎます。30秒以内で録音し直してください。' }, 413);
    const keyResponse = await roomStub(env, roomId).fetch(new Request('http://internal/internal/voice-key', {
      method: 'POST',
      headers: { Authorization: request.headers.get('Authorization') || '' },
    }));
    if (keyResponse.status === 409) {
      const problem = await keyResponse.clone().json().catch(() => null);
      if (problem?.code === LIVE_VERSION_CODE) return keyResponse;
    }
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

function versionMismatch() {
  return jsonResponse(liveVersionProblem(LIVE_UPDATE_MESSAGE), 409);
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS_HEADERS } });
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => chars[byte % chars.length]).join('');
}

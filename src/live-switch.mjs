// 元日公開専用。通常の src/worker.js はこのモジュールを読み込まない。
import previous, { Room as PreviousRoom } from '../.wrangler/live-v4/src/index.js';
import current, { Room as CurrentRoom } from './index.js';
import { LIVE_PROTOCOL, LIVE_UPDATE_MESSAGE, liveVersionProblem } from '../shared/live-version.mjs';

const releaseAt = Date.parse('2027-01-01T00:00:00+09:00');
import marker from '../.wrangler/live-v4/ready.mjs';
const {liveSwitchId} = JSON.parse(marker);
const registryName = '@live-switch-2027-' + liveSwitchId;
const checkUrl = 'https://internal/internal/live-switch-2027';
const markerUrl = 'https://omoi-for.viuk-light.org/new-year-2027-ready.json';
const active = new WeakSet();

// 公開コードの6文字の部屋とは別の、1つの内部用オブジェクトで判定する。
// 一致を確認済みなら、以後ネットワーク障害で仕様4に戻さない。
export async function isReleased(env) {
  if (Date.now() < releaseAt) return false;
  const namespace = env.ROOM;
  if (active.has(namespace)) return true;
  const response = await namespace.get(namespace.idFromName(registryName)).fetch(checkUrl);
  if (!response.ok) throw new Error('Live release registry unavailable');
  const version = await response.text();
  if (version === '4') return false;
  if (version !== '6') throw new Error('Invalid Live release registry response');
  active.add(namespace);
  return true;
}

async function confirmed(state) {
  if (await state.storage.get('released') === liveSwitchId) return true;
  try {
    const response = await fetch(markerUrl, {
      method: 'GET', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(3500),
    });
    if (response.status !== 200 || response.redirected || await response.text() !== marker) return false;
  } catch (error) {
    console.warn('Live unchanged: unable to verify the Pages release', error.message);
    return false;
  }
  await state.storage.put('released', liveSwitchId);
  return true;
}
const legacyHeader = 'X-Omoi-Previous-Protocol';

function updateRequired() {
  return Response.json(liveVersionProblem(LIVE_UPDATE_MESSAGE), {
    status: 409, headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' },
  });
}

// Turnstile や音声処理で待っている間に切り替わった旧リクエストを、
// 新しい DO による受付や保存の前に停止する。
function legacyRooms(namespace) {
  return {
    idFromName: name => namespace.idFromName(name),
    get(id) {
      const stub = namespace.get(id);
      return {
        async fetch(input) {
          if (await isReleased({ ROOM: namespace })) return updateRequired();
          const request = new Request(input);
          request.headers.set(legacyHeader, '4');
          return stub.fetch(request);
        },
      };
    },
  };
}

export default {
  async scheduled(event, env, ctx) {
    return (await isReleased(env) ? current : previous).scheduled(event, env, ctx);
  },
  async fetch(request, env, ctx) {
    if (await isReleased(env)) return current.fetch(request, env, ctx);
    const response = await previous.fetch(request, { ...env, ROOM: legacyRooms(env.ROOM) }, ctx);
    if (request.method !== 'GET' || new URL(request.url).pathname !== '/api/config' || !response.ok) return response;
    const config = await response.json();
    return Response.json({ ...config, nextLiveProtocol: LIVE_PROTOCOL, releaseAt, liveSwitchId }, { headers: response.headers });
  },
};

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.pending = new Set();
  }

  async #dispatch(method, ...args) {
    if (!this.current && !await isReleased(this.env) && !this.current) {
      this.previous ??= new PreviousRoom(this.state, this.env);
      const operation = this.previous[method](...args);
      this.pending.add(operation);
      try {
        return await operation;
      } finally {
        this.pending.delete(operation);
      }
    }

    // 休止していない DO も、切替後の最初のイベントで一度だけ復元する。
    // 進行中の旧処理は元の呼出元へ結果を返す。保存を待ってから v6 が
    // 旧ルームを保護し、元の期限を維持して旧ソケットへ終了を通知する。
    this.current ??= Promise.allSettled(this.pending).then(() => {
      this.previous = null;
      return new CurrentRoom(this.state, this.env);
    });
    const room = await this.current;
    await room.ready;
    if (method === 'fetch' && args[0].headers.has(legacyHeader)) return updateRequired();
    return room[method](...args);
  }

  async fetch(request) {
    if (request.url === checkUrl) {
      if (this.state.id.toString() !== this.env.ROOM.idFromName(registryName).toString()) {
        return new Response(null, { status: 404 });
      }
      if (Date.now() < releaseAt || Date.now() < this.retryAt) return new Response('4');
      const available = await this.state.blockConcurrencyWhile(async () => {
        if (Date.now() < this.retryAt) return false;
        const ready = await confirmed(this.state);
        if (!ready) this.retryAt = Date.now() + 5000;
        return ready;
      });
      return new Response(available ? '6' : '4');
    }
    return this.#dispatch('fetch', request);
  }
  webSocketMessage(ws, data) { return this.#dispatch('webSocketMessage', ws, data); }
  webSocketClose(ws, code, reason, clean) { return this.#dispatch('webSocketClose', ws, code, reason, clean); }
  webSocketError(ws, error) { return this.#dispatch('webSocketError', ws, error); }
  alarm(info) { return this.#dispatch('alarm', info); }
}

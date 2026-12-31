// 元日公開専用。通常の src/worker.js はこのモジュールを読み込まない。
import previous, { Room as PreviousRoom } from '../.wrangler/live-v4/src/index.js';
import current, { Room as CurrentRoom } from './index.js';
import { LIVE_PROTOCOL, LIVE_UPDATE_MESSAGE, liveVersionProblem } from '../shared/live-version.mjs';

const releaseAt = Date.parse('2027-01-01T00:00:00+09:00');
export const isReleased = () => Date.now() >= releaseAt;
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
        fetch(input) {
          if (isReleased()) return updateRequired();
          const request = new Request(input);
          request.headers.set(legacyHeader, '4');
          return stub.fetch(request);
        },
      };
    },
  };
}

export default {
  scheduled(event, env, ctx) {
    return (isReleased() ? current : previous).scheduled(event, env, ctx);
  },
  async fetch(request, env, ctx) {
    if (isReleased()) return current.fetch(request, env, ctx);
    const response = await previous.fetch(request, { ...env, ROOM: legacyRooms(env.ROOM) }, ctx);
    if (request.method !== 'GET' || new URL(request.url).pathname !== '/api/config' || !response.ok) return response;
    const config = await response.json();
    return Response.json({ ...config, nextLiveProtocol: LIVE_PROTOCOL, releaseAt }, { headers: response.headers });
  },
};

export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.pending = new Set();
  }

  async #dispatch(method, ...args) {
    if (!this.current && !isReleased()) {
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

  fetch(request) { return this.#dispatch('fetch', request); }
  webSocketMessage(ws, data) { return this.#dispatch('webSocketMessage', ws, data); }
  webSocketClose(ws, code, reason, clean) { return this.#dispatch('webSocketClose', ws, code, reason, clean); }
  webSocketError(ws, error) { return this.#dispatch('webSocketError', ws, error); }
  alarm(info) { return this.#dispatch('alarm', info); }
}

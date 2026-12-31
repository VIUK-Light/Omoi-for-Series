// 明示的にこのエントリーポイントを選んだデプロイだけで時刻を判定する。
import { LiveHealth as PreviousHealth } from '../.wrangler/live-v4/src/worker.js';
import { LiveHealth as CurrentHealth } from './worker.js';
import { isReleased } from './live-switch.mjs';

export { default, Room } from './live-switch.mjs';

export class LiveHealth extends CurrentHealth {
  async fetch(request) {
    if (await isReleased(this.env)) return super.fetch(request);
    return PreviousHealth.prototype.fetch.call(this, request);
  }
}

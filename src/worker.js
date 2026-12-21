import { WorkerEntrypoint } from 'cloudflare:workers';
import { probeRoom } from './probe.mjs';

export { default, Room } from './index.js';

// Named entrypoint for Workspace's service binding only. The public fetch handler
// has no route to this entrypoint and keeps its normal Turnstile checks.
export class LiveHealth extends WorkerEntrypoint {
  async fetch(request) {
    const { pathname, search } = new URL(request.url);
    const kind = pathname.match(/^\/check\/(us|couples|adults)$/)?.[1];
    if (request.method !== 'POST' || !kind || search || (request.body && request.headers.get('Content-Length') !== '0')) {
      return new Response(null, { status: 404 });
    }
    return Response.json(await probeRoom(this.env.ROOM, kind), {
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}

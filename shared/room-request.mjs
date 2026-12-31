import { LIVE_PROTOCOL, LIVE_UPDATE_MESSAGE } from './live-version.mjs';

export class RoomRequestError extends Error {}

// Cancel the HTTP request and the body read together. A late response must
// never replace a newer form or silently enter a room after cancellation.
export async function requestSeat(container, base, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort('timeout'), 20000);
  const status = document.createElement('div');
  status.className = 'online-form-actions';
  status.innerHTML = '<p role="status">' + (body.roomId ? '部屋に合流しています…' : '部屋を作っています…') +
    '</p><button class="text-button" type="button">キャンセル</button>';
  status.querySelector('button').onclick = () => controller.abort('cancel');
  container.append(status);
  try {
    // The form's earlier configuration can be stale when a release changes
    // while it is open. Recheck immediately before reserving a seat.
    const configResponse = await fetch(base + '/api/config', { cache: 'no-store', signal: controller.signal });
    if (!configResponse.ok) throw new RoomRequestError('参加の確認を読み込めませんでした。');
    const config = await configResponse.json();
    if (config?.liveProtocol !== LIVE_PROTOCOL) throw new RoomRequestError(LIVE_UPDATE_MESSAGE);
    const res = await fetch(base + '/api/room/' + (body.roomId ? 'join' : 'create'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, liveProtocol: LIVE_PROTOCOL }), signal: controller.signal,
    });
    const data = await res.json();
    controller.signal.throwIfAborted();
    // Protect the reverse rollout/rollback race, where an older Worker may
    // accept the new request but cannot acknowledge the current protocol.
    if (res.ok && data?.liveProtocol !== LIVE_PROTOCOL) throw new RoomRequestError(LIVE_UPDATE_MESSAGE);
    return { res, data };
  } catch (error) {
    if (!controller.signal.aborted) throw error;
    throw new RoomRequestError(controller.signal.reason === 'timeout'
      ? '応答がありません。通信状況を確認して、もう一度お試しください。'
      : '接続をキャンセルしました。');
  } finally {
    clearTimeout(timeout);
    status.remove();
  }
}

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
    const res = await fetch(base + '/api/room/' + (body.roomId ? 'join' : 'create'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: controller.signal,
    });
    const data = await res.json();
    controller.signal.throwIfAborted();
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

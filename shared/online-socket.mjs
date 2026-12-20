// 各シリーズのLiveが共有するWebSocket下回り。
// 接続・再接続(指数バックオフ)・ハートビート(ping/pong)・接続確立前の送信キュー
// をここに集約し、画面側は onMessage でビューを受け取るだけにする。
const RECONNECT_MAX_MS = 10000;
const OUTBOX_MAX = 20;

export function createOnlineSocket({ apiBase = '', roomId, playerId, seatToken, onMessage, onStatus }) {
  let ws = null;
  let reconnectAttempt = 0;
  let reconnectTimer = 0;
  let pingTimer = 0;
  let awaitingPong = false;
  let outbox = [];
  let lost = false;
  let closedByUs = false;

  const rawSend = msg => {
    if (ws?.readyState !== 1) return false;
    ws.send(JSON.stringify(msg));
    return true;
  };

  // ビューはHTTPフォールバックで先に描画されることがあるため、接続確立前の
  // 操作はここで溜め、auth のあとに順に流す。
  function send(msg) {
    if (!rawSend(msg) && outbox.length < OUTBOX_MAX) outbox.push(msg);
  }
  function flushOutbox() {
    const queued = outbox;
    outbox = [];
    for (const msg of queued) {
      if (!rawSend(msg)) {
        outbox.unshift(msg);
        return;
      }
    }
  }
  function stopHeartbeat() {
    clearInterval(pingTimer);
    awaitingPong = false;
  }
  function startHeartbeat() {
    // 半開きのソケットは onclose を出さない。pong が来ない拍で強制再接続する。
    pingTimer = setInterval(() => {
      if (ws?.readyState !== 1) return;
      if (awaitingPong) {
        try { ws.close(); } catch { /* Already closed. */ }
        return;
      }
      awaitingPong = true;
      rawSend({ type: 'ping' });
    }, 8000);
  }
  function connect() {
    clearTimeout(reconnectTimer);
    const base = apiBase
      ? apiBase.replace(/^http/, 'ws')
      : `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}`;
    ws = new WebSocket(`${base}/ws/${roomId}`);
    ws.onopen = () => {
      reconnectAttempt = 0;
      awaitingPong = false;
      // Only this frame carries the credential. The socket stays bound to the seat.
      ws.send(JSON.stringify({ type: 'auth', playerId, seatToken }));
      flushOutbox();
      startHeartbeat();
      if (lost) {
        lost = false;
        onStatus?.({ lost: false });
      }
    };
    ws.onmessage = event => {
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      if (msg?.type === 'pong') {
        awaitingPong = false;
        return;
      }
      if (msg?.type === 'room_gone') close();
      onMessage?.(msg);
    };
    ws.onclose = () => {
      stopHeartbeat();
      if (closedByUs) return;
      lost = true;
      onStatus?.({ lost: true });
      reconnectAttempt++;
      reconnectTimer = setTimeout(connect, Math.min(1000 * 2 ** Math.min(reconnectAttempt - 1, 4), RECONNECT_MAX_MS));
    };
    ws.onerror = () => { /* onclose follows. */ };
  }
  function close() {
    closedByUs = true;
    clearTimeout(reconnectTimer);
    stopHeartbeat();
    try { ws?.close(); } catch { /* Already closed. */ }
    ws = null;
    outbox = [];
    lost = false;
  }

  return { connect, close, send };
}

export async function fetchOnlineView({ apiBase = '', roomId, seatToken }) {
  if (!seatToken) return null;
  const params = new URLSearchParams({ roomId });
  const headers = { Authorization: `Bearer ${seatToken}` };
  const res = await fetch(`${apiBase}/api/room/view?${params}`, { cache: 'no-store', headers });
  if (res.status >= 500) throw new Error('Live room unavailable');
  if (!res.ok) return null;
  return (await res.json()).view;
}

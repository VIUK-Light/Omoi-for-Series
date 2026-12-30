import { LIVE_PROTOCOL } from '../shared/live-version.mjs';
import { couplesPool } from '../couples/pool.mjs';
import cards from '../shared/questions/couples.json' with { type: 'json' };

// Only generated test seats enter this object. No public code, room ID, seat
// token, prompt or socket frame is accepted from or returned to the caller.
export const PROBE_CODE = '@health';

function requireState(ok) {
  if (!ok) throw new Error('Unexpected probe state');
}

async function post(stub, path, body) {
  const response = await stub.fetch('https://internal/internal/' + path, {
    method: 'POST', body: JSON.stringify(body),
  });
  requireState(response.ok);
  return response.json();
}

async function connect(stub, seat, sockets) {
  const response = await stub.fetch('https://internal/ws/', { headers: { Upgrade: 'websocket' } });
  const socket = response.webSocket;
  requireState(response.status === 101 && socket);
  sockets.push(socket);
  let view, failure, listener;
  const fail = () => {
    failure = new Error('Socket failed');
    listener?.();
  };
  socket.addEventListener('close', fail);
  socket.addEventListener('error', fail);
  socket.addEventListener('message', ({ data }) => {
    try {
      const message = JSON.parse(data);
      if (message.type !== 'view' || message.liveProtocol !== LIVE_PROTOCOL || !message.view) return fail();
      view = message.view;
      listener?.();
    } catch { fail(); }
  });
  socket.accept();
  const send = message => socket.send(JSON.stringify(message));
  send({ type: 'auth', liveProtocol: LIVE_PROTOCOL, playerId: seat.playerId, seatToken: seat.seatToken });
  return {
    send,
    wait(predicate) {
      return new Promise((resolve, reject) => {
        listener = () => {
          if (failure) reject(failure);
          else if (view && predicate(view)) resolve(view);
          else return;
          listener = undefined;
        };
        listener();
      });
    },
  };
}

async function start(kind, a, b) {
  if (kind === 'adults') {
    a.send({ type: 'ready', ready: true, step: 0 });
    await b.wait(view => view.partner?.ready);
    b.send({ type: 'ready', ready: true, step: 0 });
  } else if (kind === 'couples') {
    // As on the website, the guest accepts the host's settings before the start.
    const { settings } = await b.wait(view => view.settings);
    b.send({ type: 'confirm-settings', version: settings.version, ready: true });
    await a.wait(view => view.settings?.confirmed);
    const [{ id: questionId }] = couplesPool(cards, settings.intensity, settings.exclude);
    a.send({ type: 'set-question', questionId, version: settings.version });
    return questionId;
  } else {
    const { gameNumber } = await a.wait(view => view.gameNumber !== undefined);
    a.send({ type: 'start', audience: 'everyone', rounds: 1, gameNumber });
    const [picker] = await Promise.all([a, b].map(client => client.wait(v => v.screen === 'pick')));
    const questionId = picker.candidates?.[0]?.id;
    requireState(questionId);
    a.send({ type: 'pick', questionId, step: picker.step, gameNumber: picker.gameNumber });
    return questionId;
  }
}

export async function probeRoom(namespace, kind, timeoutMs = 8000) {
  // Production routes can only address idFromName() of a six-character code.
  // An opaque new ID cannot resolve to any of those rooms.
  const id = namespace.newUniqueId();
  const stub = namespace.get(id);
  const sockets = [];
  let stage = 'create', timer, stopped = false;
  const check = async () => {
    const host = await post(stub, 'create', { name: 'Probe A', kind, code: PROBE_CODE, maxPlayers: 2 });
    requireState(!stopped && host.roomId === PROBE_CODE && host.playerId);
    stage = 'join';
    const guest = await post(stub, 'join', { name: 'Probe B', kind });
    requireState(!stopped && guest.playerId && host.playerId !== guest.playerId);
    stage = 'connect';
    const a = await connect(stub, host, sockets);
    if (stopped) return;
    const b = await connect(stub, guest, sockets);
    const connected = view => view.you?.online && (kind === 'adults'
      ? view.partner?.online
      : view.players?.length === 2 && view.players.every(player => player.online));
    const [first, second] = await Promise.all([a.wait(connected), b.wait(connected)]);
    requireState(!stopped && first.you.name === 'Probe A' && second.you.name === 'Probe B');
    stage = 'start';
    const expected = await start(kind, a, b);
    if (stopped) return;
    stage = 'sync';
    const started = v => v.screen === (kind === 'us' ? 'answer' : 'writing');
    const [left, right] = await Promise.all([a.wait(started), b.wait(started)]);
    requireState(left.questionId && left.questionId === right.questionId);
    if (expected) requireState(expected === left.questionId);
  };
  let issue = null;
  try {
    await Promise.race([check(), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Deadline')), timeoutMs);
    })]);
  } catch {
    issue = stage;
  } finally {
    stopped = true;
    clearTimeout(timer);
    for (const socket of sockets) {
      try { socket.close(1000, 'done'); } catch { /* The object also closes its peers. */ }
    }
    try {
      // Use a fresh stub so a failed connection cannot prevent deletion.
      const result = await post(namespace.get(id), 'probe-cleanup', {});
      requireState(result.deleted === true);
    } catch { issue = 'cleanup'; }
  }
  return { kind, issue };
}

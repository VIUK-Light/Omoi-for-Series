import { createOnlineSocket, fetchOnlineView } from './online-socket.mjs?v=adults-1';
import { questionCardMarkup, updateQuestionCardText, focusQuestionCard } from './question-card.mjs?v=adults-live-1';
import { displayTextForQuestion, MOBILE_COPY_QUERY } from './display-copy.mjs';

const SESSION_KEY = 'omoi-for-adults:online:v1';

function readSeat() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; }
}

function rememberSeat(seat) {
  // Only a room code can be shared. The seat key stays in this tab.
  const url = new URL(location.href);
  if (seat) url.searchParams.set('room', seat.roomId);
  else url.searchParams.delete('room');
  history.replaceState(null, '', url);
  try {
    if (seat) sessionStorage.setItem(SESSION_KEY, JSON.stringify(seat));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch { /* The current connection still works without session storage. */ }
}

export function createAdultsOnline({ app, apiBase, brandMarkup, escapeHtml: escape }) {
  const mobile = matchMedia(MOBILE_COPY_QUERY);
  let options, seat, socket, view;
  let lost = false;
  let ending = false;
  const find = selector => app.querySelector(selector);

  function shell() {
    ending = lost = false;
    app.innerHTML = `<div class="site-shell adults-live">
      <header class="site-header"><a class="wordmark" href="../">${brandMarkup({ live: true })}</a>
        <button hidden class="text-button" data-action="online-finish" type="button">今日はここまで</button>
      </header>
      <p class="selection-note adults-notice" role="status"></p>
      <main class="content-column"><p class="page-intro">部屋に接続しています…</p></main>
      <button hidden type="button" class="text-button" data-action="online-reset-local">この端末で終了する</button>
      <dialog class="adults-end" aria-labelledby="end-title">
        <h2 id="end-title">ここで終わりますか？</h2>
        <p class="page-intro">ふたりの部屋を閉じて、今の答えを消します。</p>
        <div class="online-form-actions">
          <button type="button" class="primary-button" data-action="online-confirm-finish">部屋を閉じる</button>
          <button type="button" autofocus class="text-button" data-action="online-cancel-finish">まだ続ける</button>
        </div>
      </dialog>
    </div>`;
  }

  function waiting(v) {
    const mode = `${v.intensity === 'deep' ? 'Deep' : 'Lite'}・${v.style === 'deep-dive' ? '深掘り' : '通常'}`;
    if (!v.partner) return `<h1 class="page-title" tabindex="-1">ふたりのルーム</h1>
      <p class="page-intro">相手にこのルームコードを伝えてください。</p>
      <p class="online-code" aria-label="ルームコード">${escape(seat.roomId)}</p>
      <p class="selection-note" role="status">${mode}　相手の参加を待っています…</p>`;
    const deep = v.intensity === 'deep';
    return `<p class="section-label">${mode}　18歳以上向け</p>
      <h1 class="page-title" tabindex="-1">${escape(v.partner.name)}さんと<br>話しますか？</h1>
      ${deep
        ? '<p class="adults-warning"><strong>刺激的な内容があります。</strong><br>性癖や妄想に踏み込む質問です。</p>'
        : '<p class="page-intro">セックスの好みや誘い方を聞きます。</p>'}
      <p class="page-intro">ふたりが送ると答えが同時に開きます。<br>どちらからでもパスできます。</p>
      ${advance(v, 'online-ready', '18歳以上です')}`;
  }

  function advance(v, action, label) {
    const status = v.you.ready ? '相手を待っています。' : v.partner.ready ? '相手の準備ができました。'
      : v.screen === 'waiting' ? 'ふたりが確認すると始まります。' : 'ふたりが押すと進みます。';
    return `<div class="online-form-actions">
      <button class="${v.you.ready ? 'secondary-button' : 'primary-button'}" type="button" data-action="${action}" ${!v.partner.online && !v.you.ready ? 'disabled' : ''}>${v.you.ready ? '準備を取り消す' : label}</button>
      <p class="selection-note" role="status">${v.partner.online ? status : '相手の再接続を待っています。'}</p>
    </div>`;
  }

  function cardData(v) {
    const card = options.questions.find(q => q.id === v.questionId && q.intensity === v.intensity);
    if (!card) return null;
    return {
      id: card.id, target: 'Adults', revealed: v.followUp, contentNotes: card.contentNotes,
      text: displayTextForQuestion(card, 'text', options.copies, mobile.matches),
      followUp: displayTextForQuestion(card, 'followUp', options.copies, mobile.matches),
    };
  }

  function conversation(v) {
    const card = cardData(v);
    if (!card) return '<p class="error-message" role="alert">質問を表示できません。ページを再読み込みしてください。</p>';
    const writing = v.screen === 'writing';
    const another = v.style === 'deep-dive' && !v.followUp;
    const content = writing ? `<div class="online-reason">
        <label for="adults-answer" class="online-reason-label">あなたの答え</label>
        <textarea id="adults-answer" maxlength="200" rows="3" autocomplete="off" placeholder="話したいことだけで大丈夫です"></textarea>
      </div>
      <div class="online-form-actions">
        <button type="button" class="primary-button" data-action="online-submit-entry" disabled>答えを送る</button>
        <button type="button" class="secondary-button" data-action="online-withdraw" hidden>送信を取り消す</button>
        <p class="selection-note adults-status" role="status"></p>
      </div>`
      : `<ul class="couples-compare" aria-label="ふたりの答え">${v.answers.map(p =>
        `<li><strong>${escape(p.name)}</strong><p class="couples-entry-text">${escape(p.answer)}</p></li>`).join('')}</ul>
        ${advance(v, 'online-next', another ? '深掘りへ' : '次の質問へ')}`;
    return `<div class="adults-progress">
        <p class="progress">質問 ${v.round}${v.followUp ? '・深掘り' : ''}${writing ? '' : '　ふたりの答え'}</p>
        ${writing ? '<button class="text-button" data-action="online-pass" type="button">パス</button>' : ''}
      </div>
      <div class="card-stage">${questionCardMarkup(card)}</div>${content}`;
  }

  function syncSubmit(input) {
    find('[data-action="online-submit-entry"]').disabled = !input.value.trim() || lost;
  }

  function syncWriting() {
    const input = find('#adults-answer');
    if (!input) return;
    const sent = Boolean(view.ownAnswer);
    input.readOnly = sent;
    if (sent) input.value = view.ownAnswer;
    const submit = find('[data-action="online-submit-entry"]');
    submit.hidden = sent;
    syncSubmit(input);
    find('[data-action="online-withdraw"]').hidden = !sent;
    find('.adults-status').textContent = !view.partner.online ? '相手の再接続を待っています。'
      : sent ? '送信しました。相手の答えを待っています。'
      : view.partnerSubmitted ? '相手は送信済みです。送るとふたりの答えが開きます。'
      : 'ふたりが送るまで、相手には見えません。';
  }

  function show(next) {
    // If a disconnect swallowed the finish, the first view after reconnect
    // lets us request it again without putting private text back on screen.
    if (ending && next.screen !== 'ended') return socket.send({ type: 'end' });
    const same = view && next.step === view.step && Boolean(next.partner) === Boolean(view.partner);
    view = next;
    find('.adults-notice').textContent = lost ? '再接続しています…' : '';
    find('[data-action="online-finish"]').hidden = view.screen === 'ended';
    find('[data-action="online-reset-local"]').hidden = true;
    // A partner submitting or reconnecting must not interrupt Japanese IME.
    if (same && view.screen === 'writing') return syncWriting();
    const main = find('main');
    if (view.screen === 'ended') {
      ending = false;
      disconnect();
      options.onEnded();
      find('dialog').close();
      main.innerHTML = `<h1 class="page-title" tabindex="-1">おつかれさま</h1>
        <p class="page-intro">${view.completed ? `${view.completed}問、話しました。` : '部屋を閉じました。'}答えは残りません。</p>
        <div class="online-form-actions"><button class="primary-button" data-action="online-reset" type="button">あそびかたに戻る</button></div>`;
    } else if (view.screen === 'waiting') {
      main.innerHTML = waiting(view);
    } else {
      main.innerHTML = conversation(view);
      if (view.screen === 'writing') syncWriting();
      if (view.passed && !same) find('.adults-notice').textContent = 'パスしました。';
    }
    if (same) return;
    main.classList.toggle('adults-playing', !!view.questionId);
    main.classList.remove('is-arriving');
    void main.offsetWidth;
    main.classList.add('is-arriving');
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (find('dialog').open) return;
    if (view.questionId) focusQuestionCard(find('#question-card'), view.followUp);
    else find('h1')?.focus({ preventScroll: true });
  }

  function disconnect() {
    socket?.close();
    socket = null;
    seat = null;
    rememberSeat(null);
  }

  function leave(reason = '') {
    disconnect();
    const stop = options.onStopped;
    options = view = null;
    stop(reason, '', true, !reason);
  }

  function connect() {
    const current = seat;
    rememberSeat(seat);
    socket = createOnlineSocket({
      apiBase, ...seat,
      onMessage(msg) {
        if (seat !== current) return;
        if (msg.type === 'view') show(msg.view);
        if (msg.type === 'room_gone') leave('部屋の有効期限が切れました。');
        if (msg.type === 'error') find('.adults-notice').textContent = msg.message;
      },
      onStatus(status) {
        if (seat !== current) return;
        lost = status.lost;
        find('.adults-notice').textContent = lost ? '再接続しています…' : '';
        find('[data-action="online-reset-local"]').hidden = !lost || Boolean(view && !ending);
        if (view?.screen === 'writing') syncWriting();
      },
    });
    socket.connect();
  }

  async function start(config) {
    options = config;
    shell();
    const { code, name, turnstileToken, selectedIntensity, selectedStyle } = options;
    const body = { kind: 'adults', name, turnstileToken };
    if (code) body.roomId = code;
    else Object.assign(body, { category: selectedIntensity, style: selectedStyle });
    try {
      const res = await fetch(`${apiBase}/api/room/${code ? 'join' : 'create'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.playerId) throw new Error(data.error || '部屋に入れませんでした。');
      seat = { roomId: code || data.roomId, playerId: data.playerId };
      connect();
    } catch (error) {
      options = null;
      config.onStopped(error instanceof TypeError || error instanceof SyntaxError
        ? '接続できませんでした。同じWi-Fiに接続しているか確認してください。' : error.message);
    }
  }

  async function resume(config) {
    const saved = readSeat();
    if (!saved?.playerId || saved.roomId !== new URL(location.href).searchParams.get('room')) return false;
    options = config;
    seat = saved;
    shell();
    try {
      const current = await fetchOnlineView({ apiBase, ...seat, privateSeat: true });
      if (current?.kind !== 'adults') leave('部屋の有効期限が切れました。');
      else {
        show(current);
        if (current.screen !== 'ended') connect();
      }
    } catch { connect(); } // On network loss the socket retries, keeping the seat.
    return true;
  }

  mobile.addEventListener('change', () => {
    const card = find('#question-card');
    if (view?.questionId && card) updateQuestionCardText(card, cardData(view));
  });
  app.addEventListener('input', event => {
    if (event.target.id === 'adults-answer') syncSubmit(event.target);
  });
  app.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!options || !button || button.disabled) return;
    if (button.dataset.action === 'online-reset-local') return leave();
    if (!view) return;
    const send = (type, fields = {}) => socket?.send({ type, step: view.step, ...fields });
    switch (button.dataset.action) {
      case 'online-ready': return send('ready', { ready: !view.you.ready });
      case 'online-next': return send('next', { ready: !view.you.ready });
      case 'online-submit-entry': return send('submit-entry', { answer: find('#adults-answer').value.trim() });
      case 'online-withdraw': return send('withdraw');
      case 'online-pass': return send('pass');
      case 'online-finish': return find('dialog').showModal();
      case 'online-cancel-finish': return find('dialog').close();
      case 'online-confirm-finish':
        ending = true;
        find('dialog').close();
        find('[data-action="online-finish"]').hidden = true;
        find('[data-action="online-reset-local"]').hidden = !lost;
        find('main').innerHTML = '<p class="page-intro" role="status">部屋を閉じています…</p>';
        return send('end');
      case 'online-reset': return leave();
    }
  });

  return { start, resume, isActive: () => Boolean(options) };
}

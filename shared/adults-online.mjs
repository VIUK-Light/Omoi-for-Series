import { confirmAction, closeActionConfirm } from './action-confirm.mjs?v=1';
import { requestSeat } from './room-request.mjs?v=live-wire-1';
import { createOnlineSocket, fetchOnlineView, LiveVersionError } from './online-socket.mjs?v=live-wire-1';
import { feedbackButton, reportButton } from './question-report.mjs?v=feedback-6';
import { questionCardMarkup, updateQuestionCardText, focusQuestionCard } from './question-card.mjs?v=card-ui-1';
import { displayTextForQuestion, MOBILE_COPY_QUERY } from './display-copy.mjs';
import { mountRoomInvite } from './room-invite.mjs';
import { tabState } from './tab-state.mjs';

const savedSeat = tabState('omoi-for-adults:online:v1');
const draft = tabState('omoi-for-adults:draft:v1');

function rememberSeat(seat) {
  // Only a room code can be shared. The seat key stays in this tab.
  const url = new URL(location.href);
  if (seat) url.searchParams.set('room', seat.roomId);
  else url.searchParams.delete('room');
  history.replaceState(null, '', url);
  savedSeat.write(seat);
  if (!seat) draft.write(null);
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
      <button hidden type="button" class="text-button" data-action="online-reset-local" aria-haspopup="dialog">この端末で終了する</button>
      <dialog class="adults-dialog adults-end" aria-labelledby="end-title">
        <h2 id="end-title">ここで終わりますか？</h2>
        <p class="page-intro">ふたりの部屋を閉じて、今の答えを消します。</p>
        <div class="online-form-actions">
          <button type="button" class="primary-button" data-action="online-confirm-finish">部屋を閉じる</button>
          <button type="button" autofocus class="text-button" data-action="online-cancel-finish">まだ続ける</button>
        </div>
      </dialog>
      <dialog class="adults-dialog adults-pass" aria-labelledby="pass-title">
        <h2 id="pass-title">この質問をパスしますか？</h2>
        <p class="page-intro"></p>
        <div class="online-form-actions">
          <button type="button" class="primary-button" data-action="online-accept-pass">パスする</button>
          <button type="button" autofocus class="text-button" data-action="online-cancel-pass">この質問を続ける</button>
        </div>
      </dialog>
    </div>`;
    find('.adults-pass').addEventListener('cancel', event => {
      event.preventDefault();
      socket?.send({ type: 'cancel-pass', step: view.step });
    });
    find('.adults-end').addEventListener('close', syncWriting);
  }

  function waiting(v) {
    const settings = `<p class="selection-note">Adults · ${v.intensity === 'deep' ? 'Deep' : 'Lite'} · ${v.style === 'deep-dive' ? '深掘り（追加の質問あり）' : '通常（追加の質問なし）'}<br>性や身体に関する質問を含みます。</p>`;
    if (!v.partner) return `<h1 class="page-title" tabindex="-1">ふたりのルーム</h1>
      ${settings}<p class="online-code" aria-label="ルームコード">${escape(seat.roomId)}</p>
      <p class="selection-note" role="status">相手の参加を待っています…</p>`;
    return `<h1 class="page-title" tabindex="-1">${escape(v.partner.name)}さんと<wbr>話しますか？</h1>
      ${settings}
      <p class="selection-note">ふたりが答えると、同時に公開されます。答えにくい質問は、ふたりの同意でパスできます。</p>
      ${advance(v, 'online-ready', '話す')}`;
  }

  function advance(v, action, label) {
    const status = !v.partner.online ? '相手の再接続を待っています。'
      : v.you.ready ? '相手を待っています。'
      : v.screen === 'waiting' ? ''
      : v.partner.ready ? '相手の準備ができました。' : 'ふたりが押すと進みます。';
    return `<div class="online-form-actions">
      <button class="${v.you.ready ? 'secondary-button' : 'primary-button'}" type="button" data-action="${action}" ${!v.partner.online && !v.you.ready ? 'disabled' : ''}>${v.you.ready ? '準備を取り消す' : label}</button>
      ${status ? `<p class="selection-note" role="status">${status}</p>` : ''}
    </div>`;
  }

  function cardData(v) {
    const card = options.questions.find(q => q.id === v.questionId && q.intensity === v.intensity);
    if (!card) return null;
    return {
      id: card.id, target: 'Adults', revealed: v.followUp,
      text: displayTextForQuestion(card, 'text', options.copies, mobile.matches),
      followUp: displayTextForQuestion(card, 'followUp', options.copies, mobile.matches),
    };
  }

  function answerFields(choices) {
    if (!choices) return `<div class="online-reason">
      <label for="adults-answer" class="online-reason-label">あなたの答え</label>
      <textarea id="adults-answer" maxlength="200" rows="3" autocomplete="off" placeholder="話したいことだけで大丈夫です"></textarea>
    </div>`;
    return `<fieldset class="adults-choices">
        <legend class="us-sr-only">あなたの答え</legend>
        ${choices.map(label => `<label><input type="radio" name="adults-choice" value="${escape(label)}"><span>${escape(label)}</span></label>`).join('')}
      </fieldset>
      <div class="online-reason adults-detail">
        <textarea id="adults-answer" maxlength="200" rows="1" autocomplete="off" aria-label="詳細（任意）" placeholder="詳細（任意）"></textarea>
      </div>`;
  }

  function conversation(v) {
    const card = cardData(v);
    if (!card) return '<p class="error-message" role="alert">質問を表示できません。ページを再読み込みしてください。</p>';
    const writing = v.screen === 'writing';
    const another = v.style === 'deep-dive' && !v.followUp;
    const content = writing ? `${answerFields(v.choices)}
      <div class="online-form-actions">
        <button type="button" class="primary-button" data-action="online-submit-entry" disabled>答えを送る</button>
        <button type="button" class="secondary-button" data-action="online-withdraw" hidden>送信を取り消す</button>
        <p class="selection-note adults-status" role="status"></p>
      </div>`
      : `<ul class="couples-compare" aria-label="ふたりの答え">${v.answers.map(p =>
        `<li><strong>${escape(p.name)}</strong>
          ${p.choice ? `<p class="adults-choice-answer">${escape(p.choice)}</p>` : ''}
          ${p.answer ? `<p class="couples-entry-text">${escape(p.answer)}</p>` : ''}</li>`).join('')}</ul>
        ${advance(v, 'online-next', another ? '深掘りへ' : '次の質問へ')}`;
    return `<div class="adults-progress">
        <p class="progress">質問 ${v.round}${v.followUp ? '・深掘り' : ''}${writing ? '' : '　ふたりの答え'}</p>
        ${writing ? '<button class="text-button" data-action="online-pass" type="button">パス</button>' : ''}
      </div>
      <div class="card-stage">
        ${reportButton(card.id, v.followUp ? 'follow-up' : 'main', v.followUp ? card.followUp : card.text)}
        ${questionCardMarkup(card)}
      </div>${content}`;
  }

  const selectedChoice = () => find('input[name="adults-choice"]:checked')?.value;

  function saveDraft() {
    const answer = find('#adults-answer').value;
    const choice = selectedChoice();
    draft.write(answer || choice ? {
      roomId: seat.roomId, questionId: view.questionId, round: view.round,
      followUp: view.followUp, answer, choice,
    } : null);
  }

  function restoreDraft() {
    const saved = draft.read();
    if (!saved) return;
    if (saved.roomId !== seat.roomId || saved.questionId !== view.questionId ||
        saved.round !== view.round || saved.followUp !== view.followUp ||
        typeof saved.answer !== 'string' || saved.answer.length > 200) {
      draft.write(null);
      return;
    }
    find('#adults-answer').value = saved.answer;
    for (const radio of app.querySelectorAll('input[name="adults-choice"]')) {
      radio.checked = radio.value === saved.choice;
    }
  }

  function syncSubmit() {
    const answered = view.choices ? selectedChoice() : find('#adults-answer').value.trim();
    find('[data-action="online-submit-entry"]').disabled = !answered || lost || Boolean(view.passRequest);
  }

  function syncWriting() {
    const input = find('#adults-answer');
    if (!input) return;
    const requested = view.passRequest === 'sent';
    const pass = find('[data-action="online-pass"]');
    pass.textContent = requested ? 'パスを取り消す' : 'パス';
    pass.disabled = lost || (!requested && !view.partner.online);
    const dialog = find('.adults-pass');
    if (view.passRequest === 'received') {
      dialog.querySelector('p').textContent = lost || !view.partner.online
        ? '再接続を待っています。' : `${view.partner.name}さんがパスを希望しています。`;
      find('[data-action="online-accept-pass"]').disabled = lost || !view.partner.online;
      if (!dialog.open && !find('.adults-end').open) dialog.showModal();
    } else {
      dialog.close();
    }
    const sent = view.ownAnswer != null;
    const withdrawn = input.readOnly && !sent;
    for (const radio of app.querySelectorAll('input[name="adults-choice"]')) {
      if (sent) radio.checked = radio.value === view.ownChoice;
      radio.disabled = sent;
    }
    input.readOnly = sent;
    if (sent) {
      input.value = view.ownAnswer;
      draft.write(null);
    } else if (withdrawn) saveDraft();
    const submit = find('[data-action="online-submit-entry"]');
    submit.hidden = sent;
    syncSubmit();
    find('[data-action="online-withdraw"]').hidden = !sent;
    find('.adults-status').textContent = !view.partner.online ? '相手の再接続を待っています。'
      : requested ? 'パスを提案しました。相手の返事を待っています。'
      : sent ? '送信しました。相手の答えを待っています。'
      : view.partnerSubmitted ? '相手は送信済みです。送るとふたりの答えが開きます。'
      : 'ふたりが送るまで、相手には見えません。';
  }

  function show(next) {
    // If a disconnect swallowed the finish, the first view after reconnect
    // lets us request it again without putting private text back on screen.
    if (ending && next.screen !== 'ended') return socket.send({ type: 'end' });
    const samePrompt = view?.screen === 'writing' && next.screen === 'writing'
      && view.round === next.round && view.followUp === next.followUp;
    const same = view && next.step === view.step && Boolean(next.partner) === Boolean(view.partner);
    view = next;
    find('.adults-notice').textContent = lost ? '再接続しています…' : '';
    find('[data-action="online-finish"]').hidden = view.screen === 'ended';
    find('[data-action="online-reset-local"]').hidden = true;
    // A partner submitting or reconnecting must not interrupt Japanese IME.
    if (samePrompt) return syncWriting();
    if (view.screen !== 'writing') draft.write(null);
    find('.adults-pass').close();
    const main = find('main');
    if (view.screen === 'ended') {
      ending = false;
      disconnect();
      options.onEnded();
      find('.adults-end').close();
      main.innerHTML = `<h1 class="page-title" tabindex="-1">おつかれさま</h1>
        <p class="page-intro">${view.completed ? `${view.completed}問、話しました。` : '部屋を閉じました。'}答えは残りません。</p>
        <div class="online-form-actions"><button class="primary-button" data-action="online-reset" type="button">あそびかたに戻る</button></div>${feedbackButton}`;
    } else if (view.screen === 'waiting') {
      main.innerHTML = waiting(view);
      if (!view.partner) mountRoomInvite(main, seat.roomId);
    } else {
      main.innerHTML = conversation(view);
      if (view.screen === 'writing') {
        if (view.ownAnswer == null) restoreDraft();
        syncWriting();
      }
      if (view.passed && !same) find('.adults-notice').textContent = 'パスしました。';
    }
    if (same) return;
    main.classList.toggle('adults-playing', !!view.questionId);
    main.classList.remove('is-arriving');
    void main.offsetWidth;
    main.classList.add('is-arriving');
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (find('dialog[open]')) return;
    if (view.questionId) focusQuestionCard(find('#question-card'), view.followUp);
    else find('h1')?.focus({ preventScroll: true });
  }

  function disconnect() {
    closeActionConfirm();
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
        if (msg.type === 'room_gone') leave(msg.message || '部屋の有効期限が切れました。');
        if (msg.type === 'error') find('.adults-notice').textContent = msg.message;
      },
      onStatus(status) {
        if (seat !== current) return;
        lost = status.lost;
        if (!lost) closeActionConfirm();
        find('.adults-notice').textContent = lost ? '再接続しています…' : '';
        find('[data-action="online-reset-local"]').hidden = !lost || Boolean(view && !ending);
        if (view?.screen === 'writing') syncWriting();
      },
    });
    socket.connect();
  }

  async function start(config) {
    draft.write(null);
    options = config;
    shell();
    const { code, name, turnstileToken, selectedIntensity, selectedStyle } = options;
    const body = { kind: 'adults', name, turnstileToken };
    if (code) body.roomId = code;
    else Object.assign(body, { category: selectedIntensity, style: selectedStyle });
    try {
      const { res, data } = await requestSeat(find('main'), apiBase, body);
      if (!res.ok || !data.playerId) throw new Error(data.error || '部屋に入れませんでした。');
      seat = { roomId: code || data.roomId, playerId: data.playerId };
      connect();
    } catch (error) {
      options = null;
      config.onStopped(error instanceof TypeError || error instanceof SyntaxError
        ? '接続できませんでした。通信状況を確認して、もう一度お試しください。' : error.message);
    }
  }

  async function resume(config) {
    const saved = savedSeat.read();
    if (!saved?.playerId || saved.roomId !== new URL(location.href).searchParams.get('room')) return false;
    options = config;
    seat = saved;
    shell();
    try {
      const current = await fetchOnlineView({ apiBase, roomId: seat.roomId, seatToken: seat.playerId });
      if (current?.kind !== 'adults') leave('部屋の有効期限が切れました。');
      else {
        show(current);
        if (current.screen !== 'ended') connect();
      }
    } catch (error) {
      if (error instanceof LiveVersionError) leave(error.message);
      else connect(); // On network loss retry, keeping the seat.
    }
    return true;
  }

  mobile.addEventListener('change', () => {
    const card = find('#question-card');
    if (view?.questionId && card) updateQuestionCardText(card, cardData(view));
  });
  app.addEventListener('input', event => {
    if (event.target.id !== 'adults-answer' && event.target.name !== 'adults-choice') return;
    saveDraft();
    syncSubmit();
  });
  app.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!options || !button || button.disabled) return;
    if (button.dataset.action === 'online-reset-local') {
      return confirmAction({
        title: 'この端末で終了しますか？',
        description: '再接続をやめて、最初の画面に戻ります。',
        confirmLabel: '終了する',
        cancelLabel: '再接続を待つ',
        onConfirm: () => leave(),
      });
    }
    if (!view) return;
    const send = (type, fields = {}) => socket?.send({ type, step: view.step, ...fields });
    switch (button.dataset.action) {
      case 'online-ready': return send('ready', { ready: !view.you.ready });
      case 'online-next': return send('next', { ready: !view.you.ready });
      case 'online-submit-entry': return send('submit-entry', { choice: selectedChoice(), answer: find('#adults-answer').value.trim() });
      case 'online-withdraw': return send('withdraw');
      case 'online-pass': return send(view.passRequest === 'sent' ? 'cancel-pass' : 'request-pass');
      case 'online-accept-pass': return send('accept-pass');
      case 'online-cancel-pass': return send('cancel-pass');
      case 'online-finish': return find('.adults-end').showModal();
      case 'online-cancel-finish': return find('.adults-end').close();
      case 'online-confirm-finish':
        ending = true;
        find('.adults-end').close();
        find('[data-action="online-finish"]').hidden = true;
        find('[data-action="online-reset-local"]').hidden = !lost;
        find('main').innerHTML = '<p class="page-intro" role="status">部屋を閉じています…</p>';
        return send('end');
      case 'online-reset': return leave();
    }
  });

  const hasSeat = code => {
    const saved = savedSeat.read();
    return Boolean(code && saved?.playerId && saved.roomId === code);
  };
  return { start, resume, hasSeat, isActive: () => Boolean(options) };
}

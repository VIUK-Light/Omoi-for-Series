// Couplesオンライン: ふたり専用セッションのクライアント。shared/app.js の選択UIで
// 「オンラインでやる」にチェックして開始すると、ここへ委譲される。ふたりが同じ問いの
// カードを見て、各自「自分の考え」と「相手の考えの予想」を書き、両者送信で自動公開。
// Deep(エピソード)の問いでは、さらにこの事案への賛成/反対と、相手の立場の予想をお互いやる。
// 問いの本文は各端末が自分の couples.json のコピーから描画する(サーバーはIDだけ扱う)。
import { questionCardMarkup, focusQuestionCard } from './question-card.mjs';
import { displayTextForQuestion, MOBILE_COPY_QUERY } from './display-copy.mjs';
import { chooseSessionQuestions } from './question-engine.mjs';
import { createOnlineSocket, fetchOnlineView } from './online-socket.mjs';

const SESSION_KEY = 'omoi-for-couples:online:v1';
const MAX_ENTRY = 200;
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const escapeHtml = escape;

// Couplesページは静的サーバー(またはhttps)で配信される。2サーバー構成の開発では
// 同一ホストの8790番(Worker)を、それ以外では同一オリジンを見に行く。Usと同じ規約。
const apiBase = location.port && location.port !== '8790'
  ? `${location.protocol}//${location.hostname}:8790`
  : '';

let app = null;
let socket = null;
let session = null; // { roomId, playerId, name }
let view = null;
let questions = []; // 選択対象のプール(app.jsが選択UIで絞り込んだもの)
let displayCopies = {};
let intensity = 'lite';
let usedIds = [];
let copyViewport = window.matchMedia(MOBILE_COPY_QUERY);
let lastScreen = null;
let notice = '';
let active = false;
let inputBound = false;
let announcer = null;
let onStop = null; // Couplesオンラインをやめた時にapp.jsへ再描画してもらう

export function isCouplesOnlineActive() {
  return active;
}

// --- 共通部品 ---------------------------------------------------------------

function shell(content) {
  const template = document.createElement('template');
  template.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content">${content}${notices()}</main></div>`;
  app.replaceChildren(template.content);
}
function header() {
  return `<header class="site-header"><a class="wordmark" href="../"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Couples</span></a><span class="header-actions"><button class="text-button" data-action="online-leave" type="button">オンラインをやめる</button></span></header>`;
}
function notices() {
  return notice ? `<p class="selection-note" role="status">${escapeHtml(notice)}</p>` : '';
}
function cardById(questionId) {
  return questions.find(question => question.id === questionId) ?? null;
}
function partnerOf(v) {
  return v.players.find(player => player.id !== v.you.id) ?? null;
}
function announceOnline(message) {
  announcer ??= (() => {
    const node = document.createElement('p');
    node.className = 'us-sr-only';
    node.setAttribute('role', 'status');
    node.setAttribute('aria-live', 'polite');
    document.body.appendChild(node);
    return node;
  })();
  announcer.textContent = message;
}

// --- 画面 -------------------------------------------------------------------

function render() {
  if (!view) return shell('<h1 class="page-title">ルームに接続しています。</h1>');
  if (view.screen === 'waiting') return waitingScreen(view);
  if (view.screen === 'writing') return writingScreen(view);
  return revealedScreen(view);
}

function waitingScreen(v) {
  const partner = partnerOf(v);
  const joined = v.players.length >= 2;
  const partnerRow = partner
    ? `<li><span>${escape(partner.name)}</span>${partner.online ? '' : '<span class="online-tag offline">未接続</span>'}</li>`
    : '<li><span class="couples-entry-text">相手の参加を待っています…</span></li>';
  shell(`<h1 class="page-title">ふたりのルーム</h1><p class="online-code">${escape(session.roomId)}</p><p class="selection-note">${joined ? 'ふたりそろいました。' : 'このコードを相手に伝えて、同じページから参加してもらってください。'}</p>
    <ul class="couples-players"><li><span>${escape(v.you.name)}</span><span class="online-tag you">あなた</span>${v.you.host ? '<span class="online-tag host">ホスト</span>' : ''}</li>${partnerRow}</ul>
    ${joined && v.you.host ? '<div class="selection-actions"><button class="primary-button" data-action="online-draw" type="button">問いを選ぶ</button></div>' : ''}
    ${joined && !v.you.host ? '<p class="selection-note">ホストが問いを選ぶと始まります。</p>' : ''}`);
}

function stanceButtons(group, selected) {
  return `<div class="choice-list choice-pair" role="group" aria-label="${group}">${['賛成', '反対'].map(stance => `<button class="choice-card${selected === stance ? ' is-selected' : ''}" data-stance="${group}" data-value="${stance}" type="button" aria-pressed="${selected === stance}"><span class="choice-copy"><strong>${stance}</strong></span><span class="choice-mark" aria-hidden="true"></span></button>`).join('')}</div>`;
}

function cardMarkup(card, revealed) {
  if (!card) return '';
  return `<div class="card-stage"><div class="online-card-holder">${questionCardMarkup({
    id: card.id,
    target: 'Couples',
    text: displayTextForQuestion(card, 'text', displayCopies, copyViewport.matches),
    followUp: displayTextForQuestion(card, 'followUp', displayCopies, copyViewport.matches),
    textFormat: card.textFormat,
    revealed,
  })}</div></div>`;
}

function writingScreen(v) {
  const card = cardById(v.questionId);
  const deep = v.deep === true;
  const draft = v.ownEntry ?? {};
  const fields = deep
    ? `<div class="couples-form-block"><p class="online-reason-label">この事案に賛成？反対？</p>${stanceButtons('自分の立場', draft.stance)}</div>
       <div class="online-reason"><p class="online-reason-label">あなたの考え</p><textarea id="couples-thought" maxlength="200" placeholder="ふたりの事案を、あなたはこう考える">${escape(draft.thought ?? '')}</textarea></div>
       <div class="couples-form-block"><p class="online-reason-label">相手の立場の予想</p>${stanceButtons('相手の立場', draft.stancePrediction)}</div>`
    : `<div class="online-reason"><p class="online-reason-label">あなたの考え</p><textarea id="couples-thought" maxlength="200" placeholder="この問いについて、あなたはどう思っている？">${escape(draft.thought ?? '')}</textarea></div>
       <div class="online-reason"><p class="online-reason-label">相手の考えの予想</p><textarea id="couples-prediction" maxlength="200" placeholder="相手はこう考えているはず…">${escape(draft.prediction ?? '')}</textarea></div>`;
  shell(`<p class="progress" aria-label="オンラインセッション">オンライン</p>${cardMarkup(card, false)}
    ${fields}<div class="selection-actions"><button class="primary-button" data-action="online-submit" type="button">答えを送る</button></div>
    <p class="selection-note">${v.partnerSubmitted ? '相手は記入ずみです。あなたの記入で自動公開します。公開までは送り直せます。' : '相手の記入を待って、ふたりぶんを自動で公開します。公開までは送り直せます。'}</p>`);
  syncSubmitState();
}

function revealedScreen(v) {
  const card = cardById(v.questionId);
  const hint = card ? displayTextForQuestion(card, 'followUp', displayCopies, copyViewport.matches) ?? card.followUp ?? '' : '';
  const rows = (v.entries ?? []).map(entry => `<li><strong>${escape(entry.name)}</strong>${v.deep ? `<span class="online-tag ${entry.stance === '賛成' ? 'host' : 'you'}">${entry.stance}</span>` : ''}<p class="couples-entry-text">${escape(entry.thought)}</p></li>`).join('');
  const predictions = (v.entries ?? []).map(entry => {
    const partnerEntry = (v.entries ?? []).find(candidate => candidate.playerId !== entry.playerId);
    const hit = v.deep && entry.stancePrediction && entry.stancePrediction === partnerEntry?.stance;
    return `<li><strong>${escape(entry.name)}さんの予想</strong>${hit ? '<span class="online-tag host">的中</span>' : ''}${v.deep ? `<span class="online-tag offline">予想: ${escape(entry.stancePrediction ?? '')}</span>` : ''}<p class="couples-entry-text">${escape(entry.prediction)}</p></li>`;
  }).join('');
  shell(`<p class="progress" aria-label="オンラインセッション">ふたりの答え</p>${cardMarkup(card, true)}
    <section class="us-discoveries" aria-labelledby="couples-thoughts-title"><h2 id="couples-thoughts-title">ふたりの考え</h2><ul class="couples-compare">${rows}</ul></section>
    <section class="us-discoveries" aria-labelledby="couples-predictions-title"><h2 id="couples-predictions-title">お互いの予想</h2><ul class="couples-compare">${predictions}</ul></section>
    ${hint ? `<p class="selection-note">話し合いのヒント：${escapeHtml(hint)}</p>` : ''}
    <div class="selection-actions">${v.you.host ? '<button class="primary-button" data-action="online-next" type="button">次の問いへ</button>' : '<p class="selection-note">ホストが次を選びます。</p>'}</div>`);
  app.querySelector('#question-card')?.focus?.({ preventScroll: true });
}

function renderView(next, announce) {
  view = next;
  notice = '';
  const changed = view.screen !== lastScreen;
  lastScreen = view.screen;
  render();
  if (announce) announceOnline(announce);
  if (changed) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (view.screen === 'writing') app.querySelector('#couples-thought')?.focus({ preventScroll: true });
    else focusQuestionCard(app.querySelector('#question-card'));
  }
}

// --- 送受信 -----------------------------------------------------------------

function send(msg) {
  socket?.send(msg);
}

function drawQuestion() {
  const selection = chooseSessionQuestions(questions, 1, new Set(usedIds));
  if (!selection.questions.length) { notice = '問いのプールが空です。'; render(); return; }
  usedIds = selection.usedIds;
  send({ type: 'set-question', questionId: selection.questions[0].id, deep: intensity === 'deep' });
}

// --- 開始・終了 -------------------------------------------------------------

function saveSession(next) {
  try {
    if (next) sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch { /* セッションはこのタブのメモリには残る。 */ }
}

function readSavedSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}

async function createOrJoin(code, name) {
  if (!code) {
    const res = await fetch(`${apiBase}/api/room/create`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'couples' }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { notice = data.error || 'サーバーに接続できませんでした。npm run devが起動しているか確認してください。'; render(); return null; }
    code = data.roomId;
  }
  const res = await fetch(`${apiBase}/api/room/join`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roomId: code, name }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { notice = data.error || '参加に失敗しました。'; render(); return null; }
  return { roomId: code, playerId: data.playerId, name: name.trim() };
}

function attachSocket() {
  socket = createOnlineSocket({
    apiBase,
    roomId: session.roomId,
    playerId: session.playerId,
    onMessage: msg => {
      if (msg.type === 'view') renderView(msg.view, msg.announce);
      else if (msg.type === 'error') { notice = msg.message; render(); }
      else if (msg.type === 'room_gone') { stopCouplesOnline(); onStop?.(); }
    },
    onStatus: ({ lost }) => {
      if (lost) { notice = '接続が切れています。再接続しています…'; render(); }
      else { notice = ''; render(); }
    },
  });
  socket.connect();
}

function bindInputs() {
  if (inputBound) return;
  inputBound = true;
  app.addEventListener('input', event => {
    if (event.target.id === 'couples-thought' || event.target.id === 'couples-prediction') syncSubmitState();
  });
  app.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || !app.contains(button)) return;
    if (button.dataset.stance) {
      const group = button.dataset.stance;
      app.querySelectorAll(`[data-stance="${group}"]`).forEach(candidate => candidate.setAttribute('aria-pressed', String(candidate === button)));
      syncSubmitState();
      return;
    }
    switch (button.dataset.action) {
      case 'online-draw':
        if (view?.players.length >= 2 && view.you.host) drawQuestion();
        return;
      case 'online-submit': {
        if (view?.screen !== 'writing') return;
        const deep = view.deep === true;
        const thought = app.querySelector('#couples-thought')?.value.trim() ?? '';
        const prediction = deep ? '' : app.querySelector('#couples-prediction')?.value.trim() ?? '';
        const stance = deep ? app.querySelector('[data-stance="自分の立場"][aria-pressed="true"]')?.dataset.value ?? '' : '';
        const stancePrediction = deep ? app.querySelector('[data-stance="相手の立場"][aria-pressed="true"]')?.dataset.value ?? '' : '';
        send({ type: 'submit-entry', thought, prediction, stance, stancePrediction });
        return;
      }
      case 'online-next':
        send({ type: 'next' });
        return;
      case 'online-leave':
        stopCouplesOnline();
        onStop?.();
        return;
      default:
        return;
    }
  });
}

function syncSubmitState() {
  if (view?.screen !== 'writing') return;
  const deep = view.deep === true;
  const thought = app.querySelector('#couples-thought')?.value.trim() ?? '';
  const button = app.querySelector('[data-action="online-submit"]');
  if (!button) return;
  if (deep) {
    const stance = app.querySelector('[data-stance="自分の立場"][aria-pressed="true"]')?.dataset.value ?? '';
    const stancePrediction = app.querySelector('[data-stance="相手の立場"][aria-pressed="true"]')?.dataset.value ?? '';
    button.disabled = !(stance && thought && stancePrediction);
  } else {
    const prediction = app.querySelector('#couples-prediction')?.value.trim() ?? '';
    button.disabled = !(thought && prediction);
  }
}

// --- 公開API(app.jsから使う) ----------------------------------------------

// オンラインセッションを開始する。code が空ならホストとして部屋を作り、
// 入力されていればその部屋に参加する。questions/copies/intensity は選択UIの状態。
export async function startCouplesOnline({ code = '', name, questions: pool, copies, selectedIntensity, appElement, onStopped }) {
  onStop = onStopped ?? null;
  app = appElement;
  questions = pool;
  displayCopies = copies;
  intensity = selectedIntensity;
  usedIds = [];
  lastScreen = null;
  notice = '';
  view = null;
  active = true;
  bindInputs();
  copyViewport.addEventListener('change', () => { if (view) render(); });
  shell('<h1 class="page-title">ルームに接続しています。</h1>');
  session = await createOrJoin(code, name);
  if (!session) {
    active = false;
    render();
    return false;
  }
  saveSession(session);
  view = await fetchOnlineView({ apiBase, roomId: session.roomId, playerId: session.playerId });
  attachSocket();
  render();
  return true;
}

// 再読み込み時の復帰: 保存済みセッションがあれば同じ座席に戻る。
export async function resumeCouplesOnline({ questions: pool, copies, selectedIntensity, appElement, onStopped }) {
  onStop = onStopped ?? null;
  const saved = readSavedSession();
  if (!saved?.roomId || !saved?.playerId) return false;
  app = appElement;
  questions = pool;
  displayCopies = copies;
  intensity = saved.intensity ?? selectedIntensity;
  usedIds = [];
  lastScreen = null;
  notice = '';
  view = null;
  active = true;
  session = saved;
  bindInputs();
  copyViewport.addEventListener('change', () => { if (view) render(); });
  shell('<h1 class="page-title">ルームに接続しています。</h1>');
  view = await fetchOnlineView({ apiBase, roomId: saved.roomId, playerId: saved.playerId });
  if (!view) {
    active = false;
    session = null;
    saveSession(null);
    return false;
  }
  attachSocket();
  render();
  return true;
}

export function stopCouplesOnline() {
  socket?.close();
  socket = null;
  session = null;
  view = null;
  active = false;
  notice = '';
  lastScreen = null;
  saveSession(null);
}

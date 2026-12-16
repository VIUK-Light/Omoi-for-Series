// Shared Omoi Live client for Omoi for Us (used by both /us/ and /online/).
// Every state change arrives as a per-player sanitized view from the server
// (src/online-game.mjs); this module only renders views with the shared card
// UI and forwards actions. It never receives the answer before the reveal.
import { majority, syncExample, teamResult } from './score.mjs';
import { DECK_LABELS } from './deck.mjs';
import { gameCardMarkup } from './card-view.mjs?v=us-games-2';
import { questionCardFrameMarkup, focusQuestionCard, updateQuestionCardSide } from '../shared/question-card.mjs?v=couples-live-2';
import { createOnlineSocket, fetchOnlineView } from '../shared/online-socket.mjs';
import { fetchSiteKey, mountSlots, resetAllSlots, ensureScript } from '../shared/turnstile.mjs';

const SESSION_KEY = 'omoi-for-us:online:v1';
const LARGE_TEXT_KEY = 'omoi-for-us:large-text';
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const mic = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6"/></svg>';
const checkSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Two-server development (static files + `npm run dev`) points the page at
// the Worker origin; ?api=<url> or ?api=auto can set it explicitly. Without a
// parameter, a page served on any other port (the static preview server) talks
// to the Worker on the same host's 8790, while the Worker itself and a
// same-origin deployment stay on relative paths.
function resolveApiBase() {
  const apiParam = new URLSearchParams(location.search).get('api');
  if (apiParam) {
    return apiParam === 'auto' ? `${location.protocol}//${location.hostname}:8790` : apiParam.replace(/\/$/, '');
  }
  return location.port && location.port !== '8790' ? `${location.protocol}//${location.hostname}:8790` : '';
}

export function createUsOnlineController({
  app,
  dialog,
  announcement,
  getCards,
  onExit = null,
  howtoHref = 'howto.html',
  backHref = '../us/',
}) {
  const API_BASE = resolveApiBase();
  const VOICE_URL = key => `${API_BASE}/api/voice/${key.split('/').map(encodeURIComponent).join('/')}`;

  let cfg = { maxPlayers: 6, voiceMaxSeconds: 30, voiceAvailable: false };
  let configPromise = null;
  let active = false;
  let liveAction = null; // null | 'create' | 'join'
  let notice = '';
  let session = null; // { roomId, playerId, name }
  let view = null;
  let socket = null;
  let connectionLost = false;
  let audience = 'everyone';
  let rounds = 1;
  let preparingSync = false;
  let joinCode = new URLSearchParams(location.search).get('room')?.trim().toUpperCase() || '';
  let joinName = '';
  let turnstileToken = '';
  let turnstileSiteKey = '1x00000000000000000000AA';
  let mainDraft = { turn: -1, choice: null, reason: '' };
  let guessDraft = { turn: -1, choice: null, reason: '', voice: null };
  let recorder = null;
  let recordChunks = [];
  let recordSeconds = 0;
  let recordTimer = 0;
  let lastScreen = null;
  let lastTurnIndex = null;
  let lastCardId = null;
  let conditionOpen = false;

  function isLargeText() {
    try { return sessionStorage.getItem(LARGE_TEXT_KEY) === 'true'; } catch { return false; }
  }
  function cardById(id) {
    return getCards().find(card => card.id === id);
  }
  function primary(label, action, extra = '') {
    return `<button class="us-primary" data-action="${action}" type="button" ${extra}>${label}</button>`;
  }
  const liveFrameMarkup = props => `<div class="card-stage">${questionCardFrameMarkup({ ...props, brandSuffix: 'Live' })}</div>`;
  function notices() {
    const items = [];
    if (connectionLost) items.push('<p class="us-notice" role="status">接続が切れています。再接続しています…</p>');
    if (notice) items.push(`<p class="us-notice" role="status">${escape(notice)}</p>`);
    return items.join('');
  }
  function header(inSession = false) {
    const finish = inSession && view?.you?.host && !['lobby', 'results'].includes(view.screen)
      ? '<button class="us-text-button" data-action="finish" type="button">ここで終える</button>' : '';
    const largeText = isLargeText();
    return `<header class="us-header"><a class="us-brand" href="../"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Us</span> <span class="brand-live">Live</span></a>${inSession
      ? `<div class="us-header-actions"><button class="us-text-button" data-action="toggle-large-text" type="button" aria-pressed="${largeText}">${largeText ? '標準に戻す' : '大きく表示'}</button>${finish}</div>`
      : `<a class="us-text-link" href="${escape(howtoHref)}">遊び方</a>`}</header>`;
  }
  function shell(content, inSession = false, noticesFirst = false) {
    const template = document.createElement('template');
    const noticeHtml = notices();
    template.innerHTML = `${header(inSession)}<main id="us-main"${inSession ? ' class="us-session"' : ''}>${noticesFirst ? noticeHtml : ''}${content}${noticesFirst ? '' : noticeHtml}</main>`;
    const card = template.content.querySelector('#question-card');
    if (card && card.dataset.questionId !== lastCardId) card.closest('.card-stage')?.classList.add('is-entering');
    lastCardId = card?.dataset.questionId || null;
    app.classList.toggle('us-session-shell', inSession);
    app.classList.toggle('us-large-text', isLargeText());
    app.setAttribute('aria-busy', 'false');
    app.replaceChildren(template.content);
  }
  function nameOf(v, playerId) { return v.players.find(player => player.id === playerId)?.name || 'プレイヤー'; }
  function optionText(card, choice) { return card?.options.find(option => option.id === choice)?.text || ''; }
  function tag(label, kind) { return `<span class="online-tag ${kind}">${label}</span>`; }
  function passButton(v, label = 'この問いをパス') {
    return v.main.id === v.you.id ? `<button class="us-text-button" data-action="pass" type="button">${label}</button>` : '';
  }

  function ensureConfig() {
    if (configPromise) return configPromise;
    configPromise = fetch(`${API_BASE}/api/config`, { cache: 'no-cache' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && typeof data === 'object') {
          cfg = { ...cfg, ...data };
          if (active && view?.screen === 'lobby') render();
        }
      })
      .catch(() => { /* Fall back to default config until room API is called. */ });
    return configPromise;
  }

  // --- Screens ----------------------------------------------------------------

  function modeChoiceCard({ action, title, description }) {
    return `<button class="choice-card mode-card" data-action="${action}" type="button"><span class="choice-copy"><strong>${escape(title)}</strong><small>${escape(description)}</small></span><span class="mode-card-arrow" aria-hidden="true">→</span></button>`;
  }

  async function mountTurnstileForUs(action) {
    turnstileSiteKey = await fetchSiteKey(API_BASE);
    let enabled = false;
    try {
      const res = await fetch(`${API_BASE}/api/config`, { cache: 'no-cache' });
      if (res.ok) { const d = await res.json(); enabled = Boolean(d.turnstileEnabled); }
    } catch { /* treat as disabled (skip) */ }
    const btn = app.querySelector('button[data-action="create-room"], button[data-action="join-room"]');
    if (!enabled) {
      turnstileToken = 'XXXX.DUMMY.TOKEN.XXXX';
      if (btn) btn.disabled = false;
      return;
    }
    const enable = () => { const b = app.querySelector('button[data-action="create-room"], button[data-action="join-room"]'); if (b) b.disabled = !turnstileToken; };
    ensureScript().then(() => {
      const tryMount = () => {
        if (!window.turnstile) { setTimeout(tryMount, 200); return; }
        mountSlots({ sitekey: turnstileSiteKey, action, onToken: (t) => { turnstileToken = t; enable(); } });
        enable();
        if (navigator.webdriver) {
          setTimeout(() => { if (!turnstileToken) { turnstileToken = 'XXXX.DUMMY.TOKEN.XXXX'; enable(); } }, 3000);
        }
      };
      tryMount();
    }).catch(() => { turnstileToken = 'XXXX.DUMMY.TOKEN.XXXX'; if (btn) btn.disabled = false; });
  }

  function startLobby() {
    const backToMode = onExit
      ? '<button class="us-text-button" data-action="back-to-mode" type="button">← あそびかたに戻る</button>'
      : `<a class="us-text-link" href="${escape(backHref)}">← あそびかたに戻る</a>`;

    if (liveAction === 'create') {
      shell(`<h1 class="us-page-title" tabindex="-1">部屋を作る</h1><p class="us-intro">作った人が、「なんて答える？」か「かぶらず選べ！」を選べます。</p>
        <fieldset class="us-fieldset"><legend>あなたの名前</legend><div class="online-join-form"><input id="online-name" maxlength="16" placeholder="あなたの名前" value="${escape(joinName)}"></div></fieldset>
        <fieldset class="us-fieldset"><legend>bot 確認</legend>${turnstileToken ? '<p class="us-helper" role="status">✓ 確認済み</p>' : '<div class="turnstile-slot" data-action="create-room"></div>'}</fieldset>
        <div class="us-start">${primary('部屋を作る', 'create-room', turnstileToken ? '' : 'disabled')}</div>
        <div class="us-actions"><button class="us-text-button" data-action="back-to-live-action" type="button">← ルームの入り方に戻る</button></div>`, false, true);
      mountTurnstileForUs('create-room');
      return;
    }

    if (liveAction === 'join') {
      shell(`<h1 class="us-page-title" tabindex="-1">部屋に合流する</h1><p class="us-intro">ホストから共有されたルームコードを入力して参加します。</p>
        <fieldset class="us-fieldset"><legend>あなたの名前</legend><div class="online-join-form"><input id="online-name" maxlength="16" placeholder="あなたの名前" value="${escape(joinName)}"></div></fieldset>
        <fieldset class="us-fieldset"><legend>ルームコード</legend><div class="online-join-form"><input id="online-code" maxlength="6" placeholder="ルームコード" value="${escape(joinCode)}" autocomplete="off"></div></fieldset>
        <fieldset class="us-fieldset"><legend>bot 確認</legend>${turnstileToken ? '<p class="us-helper" role="status">✓ 確認済み</p>' : '<div class="turnstile-slot" data-action="join-room"></div>'}</fieldset>
        <div class="us-start">${primary('合流する', 'join-room', turnstileToken ? '' : 'disabled')}</div>
        <div class="us-actions"><button class="us-text-button" data-action="back-to-live-action" type="button">← ルームの入り方に戻る</button></div>`, false, true);
      mountTurnstileForUs('join-room');
      if (joinCode) app.querySelector('#online-name')?.focus({ preventScroll: true });
      return;
    }

    shell(`<h1 class="us-page-title" tabindex="-1">Omoi Live</h1><p class="us-intro">オンライン版は、みんながそれぞれの端末から参加します。<br>「かぶらず選べ！」と「なんて答える？」で遊べます。</p>
      <fieldset class="us-fieldset"><legend>ルームの入り方</legend><div class="choice-list mode-choice-pair" role="group" aria-label="ルームの入り方">${modeChoiceCard({ action: 'live-create', title: '部屋を作る', description: 'ルームコードを発行してみんなを待つ' })}${modeChoiceCard({ action: 'live-join', title: '合流する', description: 'ルームコードを入力して部屋に入る' })}</div></fieldset>
      <div class="us-actions">${backToMode}</div>`, false, true);
  }

  function roomLobby(v) {
    const players = v.players.map(player => `<li><span class="us-option-text">${escape(player.name)}</span>${player.host ? tag('ホスト', 'host') : ''}${player.id === v.you.id ? tag('あなた', 'you') : ''}${player.online ? '' : tag('未接続', 'offline')}</li>`).join('');
    const decks = Object.entries(DECK_LABELS).map(([value, label]) => `<button class="us-deck" type="button" data-deck="${value}" aria-pressed="${audience === value}">${audience === value ? checkSvg : ''}${label}${value === 'everyone' ? '' : '用'}</button>`).join('');
    const lengths = [1, 5, 10].map(value => `<button class="us-deck us-round" type="button" data-rounds="${value}" aria-pressed="${rounds === value}">${value}周</button>`).join('');
    if (v.you.host && preparingSync) {
      shell(`<h1 class="us-page-title" tabindex="-1">かぶらず選べ！</h1>
        <p class="us-goal">全員ちがう番号なら1点。3問中2点で勝ち！</p>
        <p class="us-intro">相談せずに自分の端末でひとつ選ぼう。全員が選んだら一斉に公開。パスがある回は0点です。</p>
        ${syncExample()}
        <ul class="online-players">${players}</ul>
        <div class="us-actions">${primary(`${v.players.length}人ではじめる`, 'sync-start', v.players.length >= 2 ? '' : 'disabled')}
        <button class="us-text-button" data-action="sync-cancel" type="button">ルームに戻る</button></div>`);
      return;
    }
    const hostControls = v.you.host
      ? `<div class="online-room-actions">
           ${primary('かぶらず選べ！ の遊び方', 'sync-prepare', v.players.length >= 2 ? '' : 'disabled')}
           <p class="us-helper">全員ちがう番号なら1点。3問中2点で勝ち！</p>
         </div>
         <h2 class="online-guess-title">なんて答える？</h2>
         <p class="us-helper">主役以外が各自で答えを予想。的中1人につき1点。全員分の予想の半分より多く当てたら勝ち！</p>
         <fieldset class="us-fieldset"><legend>誰と遊ぶ？</legend><div class="us-decks">${decks}</div></fieldset>
         <fieldset class="us-fieldset"><legend>何周遊ぶ？</legend><div class="us-rounds" aria-describedby="us-rounds-help">${lengths}</div><p class="us-helper" id="us-rounds-help" aria-live="polite">1人${rounds}回ずつ主役・全${v.players.length * rounds}問</p></fieldset>
         <div class="online-room-actions">${primary(v.players.length >= 2 ? '「なんて答える？」をはじめる' : '2人そろったらはじめられます', 'start', v.players.length >= 2 ? '' : 'disabled')}</div>`
      : '<p class="us-instruction">ホストが遊びを選びます。<br>「かぶらず選べ！」は相談なしで全員ちがう番号を選ぶと1点。3問中2点で勝ち！<br>「なんて答える？」は主役の答えを各自で予想。全員分の半分より多く当てたら勝ち！</p>';
    shell(`<h1 class="us-page-title" tabindex="-1">ルームに集まろう</h1><p class="online-code">${escape(session.roomId)}</p><p class="us-helper online-code-hint">このコードをみんなに伝えてください。<br>同じURLに「?room=コード」が付いた状態で開いてもらっても参加できます。</p>
      <fieldset class="us-fieldset"><legend>参加者 ${v.players.length} / ${cfg.maxPlayers}人</legend><ul class="online-players">${players}</ul></fieldset>
      ${hostControls}<div class="online-room-actions"><button class="us-text-button" data-action="leave" type="button">退出する</button></div>`);
  }

  function syncScreen(v) {
    if (v.screen === 'sync-results') {
      shell(`<h1 class="us-page-title" tabindex="-1">${v.endedEarly ? '今日はここまで' : '3枚のカードをめくりました'}</h1>
        ${!v.endedEarly && v.score != null ? teamResult(v.score, v.totalTurns) : ''}
        <div class="us-actions">${v.you.host ? primary('もう一度遊ぶ', 'sync-again') : '<p class="us-helper">ホストがもう一度始められます。</p>'}
          <button class="us-secondary" type="button" data-action="leave">ルームを出る</button></div>`);
      return;
    }

    const choices = v.submissions.map(item => item.choice).filter(Boolean);
    const hit = new Set(choices).size === v.players.length;
    const progress = `<p class="us-progress">${v.score != null ? `<span>${v.score + Number(hit)}点・2点で勝ち</span>` : ''}<span>${v.turnIndex + 1} / ${v.totalTurns} 枚目</span>${v.attempt === 2 ? '<span>もう一度</span>' : ''}</p>`;
    const heading = `<h1 id="main-question" class="question-text" tabindex="-1">${escape(v.card.prompt)}</h1>`;
    const frame = body => liveFrameMarkup({
      id: v.card.id, target: 'Us', className: 'us-question', frontLabel: 'かぶらず選べ！',
      frontContent: heading + body, backContent: '',
    });
    const answers = items => `<ul class="online-guess-list" aria-label="みんなの選択">${items.map(({ playerId, choice }) =>
      `<li><p class="online-guess-choice"><span class="us-choice-number">${choice ? escape(choice) : '–'}</span><span class="us-option-text">${escape(nameOf(v, playerId))}：${choice ? escape(optionText(v.card, choice)) : 'パス'}</span></p></li>`
    ).join('')}</ul>`;

    if (v.screen === 'sync-choose') {
      const waiting = !v.eligibleIds.includes(v.you.id) || v.submittedIds.includes(v.you.id);
      const instruction = waiting
        ? (v.submittedIds.includes(v.you.id) ? '送信しました。全員が選ぶかパスしたら、一斉に開きます。' : '今回は選び直しなし。みんなの答えを待とう。')
        : v.attempt === 2 ? 'かぶった人だけ、残った候補からもう一度。一つ選ぶと送信します。'
          : '相談せずに一つ選ぶと、そのまま送信。全員違えば成功！';
      const options = v.card.options.filter(option => v.allowedChoices.includes(option.id)).map(option =>
        `<li><button class="us-option" type="button" data-action="sync-submit" data-sync-choice="${escape(option.id)}"><span class="us-choice-number">${escape(option.id)}</span><span class="us-option-text">${escape(option.text)}</span></button></li>`
      ).join('');
      const body = `<p class="us-reason" tabindex="-1" id="sync-instruction">${instruction}</p>
        ${waiting ? '' : `<ol class="us-options" aria-label="一つ選んで送信">${options}</ol>`}
        ${v.locked.length ? `<h2 class="online-guess-title">そのままの選択</h2>${answers(v.locked)}` : ''}`;
      shell(`${progress}${frame(body)}
        <div class="us-actions"><p class="us-helper" role="status">${v.submittedIds.length} / ${v.eligibleIds.length} 人が送信済み</p>
        ${waiting ? '' : '<button class="us-text-button" data-action="sync-pass" type="button">パスする</button>'}</div>`, true);
      return;
    }

    const outcome = new Set(choices).size < choices.length ? (v.canRetry ? 'かぶった！ 一度だけ再挑戦できるよ。' : 'またかぶった！ 0点')
      : hit ? '全員ちがう！ ＋1点' : 'パスがあるので0点';
    const next = v.turnIndex + 1 < v.totalTurns ? '次のカードへ' : '遊びを終える';
    const controls = v.you.host
      ? `${v.canRetry ? primary('かぶった人だけもう一度', 'sync-retry') : ''}
         <button class="${v.canRetry ? 'us-secondary' : 'us-primary'}" type="button" data-action="sync-next">${next}</button>`
      : '<p class="us-helper">ホストが次に進めます。</p>';
    shell(`${progress}${frame(`<p class="question-category">${outcome}</p>${answers(v.submissions)}
      <p class="us-question-reference">${escape(v.card.followup)}</p>`)}
      <div class="us-actions">${controls}</div>`, true);
  }

  function progress(v) {
    return `<p class="us-progress"><span>${Math.floor(v.turnIndex / v.players.length) + 1} / ${v.rounds} 周目</span><span>${v.turnIndex % v.players.length + 1} / ${v.players.length} 人目</span><span>${escape(v.main.name)}の番</span><span>${(v.teamPoints ?? 0) + v.correctIds.length}点・${majority(v.totalTurns * (v.players.length - 1))}点で勝ち</span></p>`;
  }

  function pickScreen(v) {
    const isMain = v.main.id === v.you.id;
    const instruction = isMain
      ? '<span>あなたが主役です。5つの問いから、答える一つを選んでください。</span>'
      : `<span>${escape(v.main.name)}さんが問いを選んでいます。待ちましょう。</span>`;
    if (isMain) {
      const list = v.candidates.map((candidate, index) => `<li><button class="us-option online-pick" data-pick="${candidate.id}" type="button"><span class="us-choice-number">${index + 1}</span><span class="us-option-text">${escape(candidate.prompt)}</span></button></li>`).join('');
      shell(`${progress(v)}<p class="us-instruction">${instruction}</p><ol class="us-options online-pick-list" aria-label="候補の問い">${list}</ol>
        <div class="us-actions">${passButton(v, '候補を引き直す')}</div>`, true);
      return;
    }
    shell(`${progress(v)}<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: 'waiting', target: 'Us', className: 'us-question', revealed: false, frontLabel: '問いを選択中', backLabel: 'おまけの会話', frontContent: '<h1 class="question-text" id="main-question" tabindex="-1">問いが決まると、予想に進みます。</h1>', backContent: '<p class="us-reason">おまけの会話は公開のあとに。</p>' })}
      <div class="us-actions">${passButton(v, '候補を引き直す')}</div>`, true);
  }

  function answerScreen(v) {
    const card = cardById(v.card.id);
    const isMain = v.main.id === v.you.id;
    const instruction = isMain
      ? '<span>選んだ問いに、賛成か反対かと理由を書いてください。公開まで隠れます。</span>'
      : `<span>${escape(v.main.name)}さんが答えを書いています。待ちましょう。</span>`;
    if (isMain) {
      const options = v.card.options.map((option, index) => `<li><button class="us-option" data-answer-choice="${option.id}" type="button" aria-pressed="${mainDraft.choice === option.id}"><span class="us-choice-number">${index + 1}</span><span class="us-option-text">${escape(option.text)}</span></button></li>`).join('');
      const front = `<h1 id="main-question" class="question-text" tabindex="-1">${escape(v.card.prompt)}</h1><ol class="us-options" aria-label="2つの選択肢">${options}</ol>
        <div class="online-reason"><label class="online-reason-label" for="online-reason">あなたの理由</label><textarea id="online-reason" maxlength="100" placeholder="どうしてそう思った？">${escape(mainDraft.reason)}</textarea></div>`;
      const ready = mainDraft.choice && mainDraft.reason.trim();
      shell(`${progress(v)}<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', revealed: false, frontLabel: '主役だけが答える', backLabel: 'おまけの会話', frontContent: front, backContent: '' })}
        <div class="us-actions">${primary(v.ownAnswer ? '答えを送り直す' : '答えを送る', 'send-answer', ready ? '' : 'disabled')}<p class="us-helper">${v.ownAnswer ? '送信済みです。公開までは送り直せます。' : '送ると、答えと理由は隠れます。'}</p>${passButton(v)}</div>`, true);
      return;
    }
    shell(`${progress(v)}<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', revealed: false, frontLabel: '主役だけが答える', backLabel: 'おまけの会話', frontContent: `<h1 id="main-question" class="question-text" tabindex="-1">${escape(v.card.prompt)}</h1><p class="us-reason">答えと理由は公開まで表示されません。</p>`, backContent: '' })}
      <div class="us-actions">${passButton(v)}</div>`, true);
  }

  function guessScreen(v) {
    const card = cardById(v.card.id);
    const isMain = v.main.id === v.you.id;
    const instruction = isMain
      ? '<span>答えは決まりました。みんなの予想を待ちましょう。</span>'
      : '<span>答えと、主役がどう考えているかを予想して送ってください。</span>';
    if (isMain) {
      const waiting = v.guesses.map(guess => `<li><span>${escape(nameOf(v, guess.playerId))}</span><span class="online-mark${guess.guessed ? ' is-guessed' : ''}">${guess.guessed ? '予想ずみ' : '予想まち'}</span></li>`).join('');
      shell(`${progress(v)}<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', revealed: false, frontLabel: 'みんなで予想する', backLabel: 'おまけの会話', frontContent: `<h1 id="main-question" class="question-text" tabindex="-1">${escape(v.card.prompt)}</h1><p class="us-reason">答えとあなたの理由は、公開まで表示されません。</p>`, backContent: '' })}
        <h2 class="online-guess-title">予想の進み</h2><ul class="online-waiting" aria-live="polite">${waiting}</ul>
        <div class="us-actions">${primary('答えを公開', 'reveal')}<p class="us-helper">みんなの予想がそろったらタップしてください。</p>${passButton(v)}</div>`, true);
      return;
    }
    const options = v.card.options.map((option, index) => `<li><button class="us-option" data-guess-choice="${option.id}" type="button" aria-pressed="${guessDraft.choice === option.id}"><span class="us-choice-number">${index + 1}</span><span class="us-option-text">${escape(option.text)}</span></button></li>`).join('');
    const front = `<h1 id="main-question" class="question-text" tabindex="-1">${escape(v.card.prompt)}</h1><ol class="us-options online-guess-form" aria-label="予想を選ぶ">${options}</ol>
      <div class="online-reason"><label class="online-reason-label" for="online-reason">主役の考えの予想</label><textarea id="online-reason" maxlength="100" placeholder="主役はこう考えているはず…">${escape(guessDraft.reason)}</textarea></div>${recorderMarkup(v)}`;
    const sent = Boolean(v.ownGuess);
    shell(`${progress(v)}<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', revealed: false, frontLabel: 'みんなで予想する', backLabel: 'おまけの会話', frontContent: front, backContent: '' })}
      <div class="us-actions">${primary(sent ? '予想を送り直す' : '予想を送る', 'send-guess', guessDraft.choice && !recorder && !guessDraft.uploading ? '' : 'disabled')}<p class="us-helper">${sent ? '送信済みです。公開までは送り直せます。' : '選んでから送ってください。'}</p>${passButton(v)}</div>`, true);
  }

  function recorderMarkup(v) {
    if (guessDraft.uploading) return '<p class="online-voice-hint" role="status">音声を準備しています。</p>';
    const playing = guessDraft.voice || v.ownGuess?.voiceKey;
    if ((!cfg.voiceAvailable || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) && !playing) return '';
    return `<div class="online-recorder"><button class="online-record-button${recorder ? ' is-recording' : ''}" data-action="toggle-record" type="button">${mic}${recorder ? '録音を止める' : '声で予想を録音'}</button>${recorder ? `<span class="online-record-time">${recordSeconds} / ${cfg.voiceMaxSeconds}秒</span>` : ''}</div>
      ${playing ? `<audio class="online-voice-preview" controls preload="none" src="${VOICE_URL(playing)}"></audio>` : ''}
      <p class="online-voice-hint">テキストで書いても構いません。録音は公開後に全員に再生され、ターンが終わると削除されます。</p>`;
  }

  function conditionLabel() {
    return conditionOpen ? '答えに戻る' : 'この条件ならどう？（おまけ）';
  }

  function scoreScreen(v) {
    const card = cardById(v.card.id);
    const next = v.turnIndex + 1 === v.totalTurns ? '結果を見る' : (v.turnIndex + 1) % v.players.length === 0 ? '次の周へ' : '次の人へ';
    const guesses = v.guesses.map(guess => {
      const correct = v.correctIds.includes(guess.playerId);
      return `<li class="online-guess"><p class="online-guess-choice"><span class="us-choice-number">${guess.choice ?? '–'}</span><span class="us-option-text">${escape(guess.choice ? optionText(card, guess.choice) : '予想なし')}</span>${correct ? '<span class="online-correct">的中</span>' : ''}</p>
        ${guess.reason ? `<p class="online-guess-reason">${escape(guess.reason)}</p>` : ''}
        ${guess.voiceKey ? `<audio class="online-guess-audio" controls preload="none" src="${VOICE_URL(guess.voiceKey)}"></audio>` : ''}</li>`;
    }).join('');
    shell(`${progress(v)}${gameCardMarkup(card, { screen: 'score', answer: v.answer, conditionOpen }, { name: v.main.name }, 'Live')}
      <button type="button" class="us-text-button" data-action="toggle-condition" aria-pressed="${conditionOpen}">${conditionLabel()}</button>
      <div class="online-main-reason"><p class="online-reason-label">主役の理由</p><p class="online-main-reason-text">${escape(v.mainReason || '')}</p></div>
      <h2 class="online-guess-title">みんなの予想</h2><ul class="online-guess-list">${guesses}</ul>
      <div class="us-actions">${primary(next, 'advance')}<p class="us-helper">話が落ち着いたら次へ進みます。</p>${passButton(v)}</div>`, true);
  }

  function resultsScreen(v) {
    const review = v.completedCount
      ? `<section class="us-discoveries" aria-labelledby="us-discoveries-title"><h2 id="us-discoveries-title">今日の問い</h2><details><summary>問いを振り返る</summary><ul>${v.completedTurns.map(turn => {
        const card = cardById(turn.questionId);
        return `<li><strong>${escape(nameOf(v, turn.playerId))}</strong><span>${turn.correctIds.length ? `的中 ${turn.correctIds.length}人` : ''}</span><p>${escape(card?.prompt || turn.questionId)}</p><p class="online-review-answer">${escape(turn.answer ? optionText(card, turn.answer) : '')} — ${escape(turn.mainReason || '')}</p></li>`;
      }).join('')}</ul></details></section>`
      : '';
    const hostActions = v.you.host
      ? `${v.endedEarly ? '' : primary('もう1周', 'continue')}<button class="us-secondary" data-action="again" type="button">同じメンバーで最初から</button>`
      : '<p class="us-helper">ホストが次を選びます。</p>';
    shell(`<h1 class="us-page-title" tabindex="-1">${v.endedEarly ? 'ここまでの結果' : '今回の結果'}</h1><p class="us-intro">${v.endedEarly ? `${v.completedCount}問を終えました。` : `${v.rounds}周、全${v.completedCount}問を遊びました。<br>みんなの、意外な一面は見つかった？`}</p>
      ${v.endedEarly ? '' : teamResult(v.teamPoints ?? v.completedTurns.reduce((sum, turn) => sum + turn.correctIds.length, 0), v.totalTurns * (v.players.length - 1))}
      ${review}<div class="us-actions">${hostActions}<button class="us-text-button" data-action="leave" type="button">ルームを出る</button></div>`);
  }

  function render() {
    if (!active) return;
    if (!session) return startLobby();
    if (!view) return shell('<h1 class="us-page-title" tabindex="-1">ルームに接続しています。</h1>');
    if (view.screen === 'lobby') return roomLobby(view);
    if (view.mode === 'sync') return syncScreen(view);
    if (view.screen === 'pick') return pickScreen(view);
    if (view.screen === 'answer') return answerScreen(view);
    if (view.screen === 'guess') return guessScreen(view);
    if (view.screen === 'score') return scoreScreen(view);
    return resultsScreen(view);
  }

  function renderView(next, announce) {
    // A peer's submission replaces the view. Stay on the same numbered choice,
    // not the first button on the page, while the player is still deciding.
    const activeControl = app.contains(document.activeElement) ? document.activeElement : null;
    const sameScreen = next.screen === lastScreen && next.turnIndex === lastTurnIndex;
    if (!sameScreen) conditionOpen = false;
    const preserve = sameScreen && (next.mode === 'sync' || next.screen === 'lobby');
    // Replacing the textarea while another player submits interrupts Japanese
    // composition. Other players' markers don't change this form.
    const editing = sameScreen && activeControl?.id === 'online-reason' && next.card?.id === view?.card?.id;
    if (next.screen !== 'lobby') preparingSync = false;
    view = next;
    notice = '';
    adoptDraft();
    if (announce) announcement.textContent = announce;
    if (editing) return;
    render();
    if (preserve && activeControl && !dialog.open) {
      const equivalent = [...app.querySelectorAll('button, a, [tabindex]')].find(element =>
        (activeControl.id && element.id === activeControl.id) ||
        (activeControl.matches('button') && element.matches('button') && ['action', 'syncChoice', 'deck', 'rounds']
          .every(key => element.dataset[key] === activeControl.dataset[key])) ||
        (activeControl.matches('a') && element.matches('a') && element.href === activeControl.href));
      (equivalent || app.querySelector('#sync-instruction'))?.focus({ preventScroll: true });
    }
    if (!sameScreen) {
      lastScreen = view.screen;
      lastTurnIndex = view.turnIndex;
      window.scrollTo({ top: 0, behavior: 'instant' });
      const card = app.querySelector('#question-card');
      if (view.screen === 'score') app.querySelector('.us-score-title')?.focus({ preventScroll: true });
      else if (card) focusQuestionCard(card, false);
      else app.querySelector('#us-main h1')?.focus({ preventScroll: true });
    }
  }

  function adoptDraft() {
    if (view.screen !== 'answer' && mainDraft.turn !== -1) mainDraft = { turn: -1, choice: null, reason: '' };
    if (view.screen !== 'guess' && guessDraft.turn !== -1) {
      stopRecording(true);
      guessDraft = { turn: -1, choice: null, reason: '', voice: null };
    }
    if (view.screen === 'answer' && mainDraft.turn !== view.turnIndex) {
      mainDraft = { turn: view.turnIndex, choice: view.ownAnswer?.choice ?? null, reason: view.ownAnswer?.reason ?? '' };
    }
    if (view.screen === 'guess' && guessDraft.turn !== view.turnIndex) {
      guessDraft = { turn: view.turnIndex, choice: view.ownGuess?.choice ?? null, reason: view.ownGuess?.reason ?? '', voice: view.ownGuess?.voiceKey ?? null };
    }
  }

  // --- Server connection ----------------------------------------------------

  function send(msg) {
    socket?.send(msg);
  }

  function connect() {
    socket = createOnlineSocket({
      apiBase: API_BASE,
      roomId: session.roomId,
      playerId: session.playerId,
      onMessage: msg => {
        if (msg.type === 'view') renderView(msg.view, msg.announce);
        else if (msg.type === 'announce') announcement.textContent = msg.message;
        else if (msg.type === 'error') { notice = msg.message; render(); }
        else if (msg.type === 'room_gone') leave('ルームが見つかりませんでした。新しいルームを作るか、コードで参加してください。');
      },
      onStatus: ({ lost }) => {
        connectionLost = lost;
        if (!lost) notice = '';
        render();
      },
    });
    socket.connect();
  }

  async function fetchView() {
    return fetchOnlineView({ apiBase: API_BASE, roomId: session.roomId, playerId: session.playerId });
  }

  // --- Room lifecycle -------------------------------------------------------

  function saveSession(next) {
    session = next;
    try {
      if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch { /* The session still lives in memory for this tab. */ }
  }

  async function createRoom() {
    if (!turnstileToken) { notice = 'bot 確認を完了してください。'; render(); return; }
    let res;
    try {
      res = await fetch(`${API_BASE}/api/room/create`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ turnstileToken }) });
    } catch {
      notice = 'サーバーに接続できませんでした。npm run devが起動しているか確認してください。';
      render();
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { notice = data.error || 'サーバーに接続できませんでした。npm run devが起動しているか確認してください。'; render(); return; }
    await joinRoom(data.roomId);
  }

  async function joinRoom(roomId) {
    let res;
    if (!turnstileToken) { notice = 'bot 確認を完了してください。'; render(); return; }
    try {
      res = await fetch(`${API_BASE}/api/room/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId, name: joinName, turnstileToken }),
      });
    } catch {
      notice = 'サーバーに接続できませんでした。通信状態を確認してください。';
      render();
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { notice = data.error || '参加に失敗しました。'; render(); return; }
    resetAllSlots();
    turnstileToken = '';
    saveSession({ roomId, playerId: data.playerId, name: joinName.trim() });
    lastScreen = null;
    view = await fetchView();
    const url = new URL(location.href);
    url.searchParams.set('room', roomId);
    history.replaceState(null, '', url);
    connect();
    render();
  }

  function leave(message = '') {
    socket?.close();
    socket = null;
    stopRecording(true);
    view = null;
    preparingSync = false;
    connectionLost = false;
    saveSession(null);
    lastScreen = null;
    lastTurnIndex = null;
    conditionOpen = false;
    liveAction = null;
    mainDraft = { turn: -1, choice: null, reason: '' };
    guessDraft = { turn: -1, choice: null, reason: '', voice: null };
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url);
    if (message) notice = message;
    render();
  }

  // --- Voice recording ------------------------------------------------------

  async function toggleRecord() {
    if (recorder) return stopRecording();
    if (!navigator.mediaDevices?.getUserMedia) {
      notice = 'この画面では録音を利用できません。テキストで書いてください。';
      render();
      return;
    }
    let stream;
    const draft = guessDraft;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (draft !== guessDraft || recorder) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      recorder = new MediaRecorder(stream);
      recordChunks = [];
      recorder.ondataavailable = event => { if (event.data.size) recordChunks.push(event.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        clearInterval(recordTimer);
        const blob = new Blob(recordChunks, { type: recorder.mimeType || 'audio/webm' });
        recorder = null;
        recordChunks = [];
        uploadVoice(blob);
      };
      recorder.start();
      recordSeconds = 0;
      render();
      recordTimer = setInterval(() => {
        recordSeconds++;
        app.querySelector('.online-record-time')?.replaceChildren(`${recordSeconds} / ${cfg.voiceMaxSeconds}秒`);
        if (recordSeconds >= cfg.voiceMaxSeconds) stopRecording();
      }, 1000);
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      if (draft !== guessDraft) return;
      recorder = null;
      notice = 'マイクにアクセスできませんでした。テキストで理由を書いてください。';
      render();
    }
  }

  function stopRecording(silent = false) {
    clearInterval(recordTimer);
    if (!recorder) return;
    if (silent) recorder.onstop = recorder.ondataavailable = null;
    if (recorder.state === 'recording') recorder.stop();
    if (silent) {
      recorder.stream.getTracks().forEach(track => track.stop());
      recorder = null;
      recordChunks = [];
    }
  }

  async function uploadVoice(blob) {
    const draft = guessDraft;
    const form = new FormData();
    form.append('roomId', session.roomId);
    form.append('playerId', session.playerId);
    form.append('audio', new File([blob], 'reason.webm', { type: blob.type || 'audio/webm' }));
    draft.uploading = true;
    render();
    try {
      const res = await fetch(`${API_BASE}/api/voice/upload`, { method: 'POST', body: form });
      const data = await res.json();
      if (draft !== guessDraft) return;
      if (res.ok && data.key) draft.voice = data.key;
      else notice = data.error || '音声を送れませんでした。テキストで書いてください。';
    } catch {
      if (draft === guessDraft) notice = '音声を送れませんでした。テキストで書いてください。';
    } finally {
      draft.uploading = false;
      if (draft === guessDraft) render();
    }
  }

  // --- Events ---------------------------------------------------------------

  app.addEventListener('input', event => {
    if (!active) return;
    if (event.target.id === 'online-name') joinName = event.target.value;
    else if (event.target.id === 'online-code') joinCode = event.target.value.toUpperCase();
    else if (event.target.id === 'online-reason') {
      if (view?.screen === 'answer') {
        mainDraft.reason = event.target.value;
        const button = app.querySelector('[data-action="send-answer"]');
        if (button) button.disabled = !(mainDraft.choice && mainDraft.reason.trim());
      } else if (view?.screen === 'guess') {
        guessDraft.reason = event.target.value;
      }
    }
    if ((event.target.id === 'online-name' || event.target.id === 'online-code')
      && ['名前を入力してください。', 'ルームコードを入力してください。', '名前とルームコードを入力してください。'].includes(notice)) {
      notice = '';
      app.querySelector('.us-notice')?.remove();
    }
  });

  document.addEventListener('click', event => {
    if (!active) return;
    const button = event.target.closest('button');
    if (!button || button.disabled || (!app.contains(button) && !dialog.contains(button))) return;
    if (button.dataset.deck && view?.screen === 'lobby') { audience = button.dataset.deck; render(); app.querySelector(`[data-deck="${audience}"]`)?.focus({ preventScroll: true }); return; }
    if (button.dataset.rounds && view?.screen === 'lobby') { rounds = Number(button.dataset.rounds); render(); app.querySelector(`[data-rounds="${rounds}"]`)?.focus({ preventScroll: true }); return; }
    if (button.dataset.pick) { send({ type: 'pick', questionId: button.dataset.pick }); return; }
    if (button.dataset.answerChoice) { mainDraft.choice = button.dataset.answerChoice; render(); app.querySelector(`[data-answer-choice="${mainDraft.choice}"]`)?.focus({ preventScroll: true }); return; }
    if (button.dataset.guessChoice) { guessDraft.choice = button.dataset.guessChoice; render(); app.querySelector(`[data-guess-choice="${guessDraft.choice}"]`)?.focus({ preventScroll: true }); return; }
    switch (button.dataset.action) {
      case 'live-create':
        liveAction = 'create';
        notice = '';
        turnstileToken = '';
        render();
        app.querySelector('#online-name')?.focus({ preventScroll: true });
        break;
      case 'live-join':
        liveAction = 'join';
        notice = '';
        turnstileToken = '';
        render();
        app.querySelector('#online-name')?.focus({ preventScroll: true });
        break;
      case 'back-to-live-action':
        liveAction = null;
        notice = '';
        render();
        break;
      case 'back-to-mode':
        if (onExit) {
          active = false;
          liveAction = null;
          notice = '';
          onExit();
        }
        break;
      case 'create-room':
        if (joinName.trim()) createRoom();
        else { notice = '名前を入力してください。'; render(); app.querySelector('#online-name')?.focus(); }
        break;
      case 'join-room': {
        const nameVal = (app.querySelector('#online-name')?.value || joinName).trim();
        const codeVal = (app.querySelector('#online-code')?.value || joinCode).trim().toUpperCase();
        if (nameVal) joinName = nameVal;
        if (codeVal) joinCode = codeVal;
        if (joinName.trim() && joinCode.trim()) joinRoom(joinCode.trim());
        else {
          notice = !joinName.trim() && !joinCode.trim()
            ? '名前とルームコードを入力してください。'
            : !joinName.trim() ? '名前を入力してください。' : 'ルームコードを入力してください。';
          render();
          app.querySelector(!joinName.trim() ? '#online-name' : '#online-code')?.focus();
        }
        break;
      }
      case 'sync-prepare':
      case 'sync-cancel':
        preparingSync = button.dataset.action === 'sync-prepare';
        render();
        app.querySelector(preparingSync ? 'main h1' : '[data-action="sync-prepare"]')?.focus();
        break;
      case 'sync-start':
      case 'sync-again': send({ type: button.dataset.action }); break;
      case 'sync-submit':
      case 'sync-pass':
        send({ type: 'sync-submit', turnIndex: view.turnIndex, attempt: view.attempt, choice: button.dataset.syncChoice ?? null });
        break;
      case 'sync-retry':
      case 'sync-next':
        send({ type: button.dataset.action, turnIndex: view.turnIndex, attempt: view.attempt });
        break;
      case 'start': send({ type: 'start', audience, rounds }); break;
      case 'send-answer':
        if (!mainDraft.choice || !mainDraft.reason.trim()) break;
        send({ type: 'answer', choice: mainDraft.choice, reason: mainDraft.reason });
        break;
      case 'reveal': send({ type: 'reveal' }); break;
      case 'toggle-condition': {
        // A local, optional flip. Keep audio and other players' views intact.
        if (view?.screen !== 'score') break;
        conditionOpen = !conditionOpen;
        const card = app.querySelector('#question-card');
        updateQuestionCardSide(card, conditionOpen);
        card.querySelector('.us-card-condition').classList.toggle('us-condition', conditionOpen);
        button.textContent = conditionLabel();
        button.setAttribute('aria-pressed', String(conditionOpen));
        if (conditionOpen) focusQuestionCard(card, true);
        else card.querySelector('.us-score-title').focus();
        break;
      }
      case 'advance': send({ type: 'advance' }); break;
      case 'pass': send({ type: 'pass' }); break;
      case 'continue': send({ type: 'continue' }); break;
      case 'again': send({ type: 'again' }); break;
      case 'send-guess':
        if (!guessDraft.choice) break;
        send({ type: 'guess', choice: guessDraft.choice, reason: guessDraft.reason, voiceKey: guessDraft.voice });
        break;
      case 'toggle-record': toggleRecord(); break;
      case 'finish':
        if (view && !['lobby', 'results', 'sync-results'].includes(view.screen) && view.you.host) {
          if (view.mode === 'sync') {
            const copy = dialog.querySelector('p');
            const original = copy.textContent;
            copy.textContent = '全員の遊びを終えます。途中の答えは公開しません。';
            dialog.addEventListener('close', () => { copy.textContent = original; }, { once: true });
          }
          dialog.showModal();
        }
        break;
      case 'confirm-finish':
        dialog.close();
        send(view.mode === 'sync' ? { type: 'sync-finish', turnIndex: view.turnIndex, attempt: view.attempt } : { type: 'finish' });
        break;
      case 'cancel-finish': dialog.close(); break;
      case 'toggle-large-text': {
        const nextLarge = !isLargeText();
        try { sessionStorage.setItem(LARGE_TEXT_KEY, String(nextLarge)); } catch { /* The display still changes in memory. */ }
        render();
        app.querySelector('[data-action="toggle-large-text"]')?.focus({ preventScroll: true });
        break;
      }
      case 'leave': leave(); break;
    }
  });

  // --- Public controller API ------------------------------------------------

  return {
    isActive: () => active,
    enter({ action = null, roomCode = '', keepNotice = false } = {}) {
      active = true;
      liveAction = action;
      if (roomCode) joinCode = roomCode.trim().toUpperCase();
      if (!keepNotice) notice = '';
      ensureConfig();
      render();
    },
    async tryResume() {
      let saved = null;
      try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { /* No saved session. */ }
      if (!saved?.roomId || !saved?.playerId) return false;
      ensureConfig();
      session = saved;
      view = await fetchView();
      if (view) {
        active = true;
        joinName = view.you?.name || saved.name || '';
        adoptDraft();
        connect();
        render();
        return true;
      }
      saveSession(null);
      notice = '前のルームに戻れませんでした。新しいルームを作るか、コードで参加してください。';
      return false;
    },
    getNotice: () => notice,
  };
}

import { LIVE_PROTOCOL } from '../shared/live-version.mjs';
import { requestSeat, RoomRequestError } from '../shared/room-request.mjs?v=live-wire-1';
import { installQuestionReports, reportButton } from '../shared/question-report.mjs?v=feedback-6';
import { confirmAction, closeActionConfirm } from '../shared/action-confirm.mjs?v=1';
import { prepareBell, ringBell, setBell, watchClock } from './clock.mjs?v=1';
import { termsLink } from '../shared/series-menu.mjs?v=series-13';
import { usQuestionMarkup } from '../shared/display-copy/us.mjs?v=clock-1';
import { sessionTools, closeSessionTools, largeText, setTextSize } from './display.mjs?v=4';
// Shared Omoi Live client for Omoi for Us (used by both /us/ and /online/).
// Every state change arrives as a per-player sanitized view from the server
// (src/online-game.mjs); this module only renders views with the shared card
// UI and forwards actions. It never receives the answer before the reveal.
import { majority, teamResult } from './score.mjs?v=clock-1';
import { confirmVote, roundMarkup, roundProgress } from './play-together.mjs?v=series-13';
import { canContinue, minPlayers } from '../shared/us-sync-round.mjs?v=series-13';
import { openGuide, closeGuide, guideButton } from './rules.mjs?v=clock-1';
import { games, gameArt, gameMenu, resultHeading } from './menu.mjs?v=series-13';
import { DECK_LABELS, isUsDeck } from './deck.mjs?v=live-auth-1';
import { ASK_IDEAS, choiceOptions, gameCardMarkup, usReportButton } from './card-view.mjs?v=series-13';
import { questionCardFrameMarkup, focusQuestionCard, updateQuestionCardSide } from '../shared/question-card.mjs?v=card-ui-1';
import { createOnlineSocket, fetchOnlineView, LiveVersionError } from '../shared/online-socket.mjs?v=live-wire-1';
import { liveApiBase, checkLiveProtocol } from '../shared/live-api.mjs?v=series-6';
import { mountRoomInvite } from '../shared/room-invite.mjs?v=invite-3';
import { mountSlots, resetAllSlots, ensureScript } from '../shared/turnstile.mjs?v=live-check-1';

const SESSION_KEY = 'omoi-for-us:online:v1';
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const mic = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6"/></svg>';
const checkSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function createUsOnlineController({
  app,
  dialog,
  announcement,
  getCards,
  onExit = null,
  howtoHref = 'howto.html',
  backHref = '../us/',
}) {
  const API_BASE = liveApiBase({ allowOverride: true });
  installQuestionReports(app);
  const VOICE_URL = key => `${API_BASE}/api/voice/${key.split('/').map(encodeURIComponent).join('/')}`;

  let cfg = { maxPlayers: 6, voiceMaxSeconds: 30, voiceAvailable: false };
  let configPromise = null;
  let active = false;
  let liveAction = null; // null | 'create' | 'join'
  let notice = '';
  let session = null; // { apiBase, roomId, playerId, seatToken, name }
  let view = null;
  let socket = null;
  let connectionLost = false;
  const deck = new URLSearchParams(location.search).get('deck');
  let audience = 'everyone';
  let rounds = 1;
  let joinCode = new URLSearchParams(location.search).get('room')?.trim().toUpperCase() || '';
  let joinName = '';
  let turnstileToken = '';
  let submitting = false;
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
  let askDraft = { key: '', text: '' };
  // When this device saw the clock start. The server alone decides the bell.
  let clock = { key: '', start: 0 };
  let settledAt = -Infinity;

  function cardById(id) {
    return getCards().find(card => card.id === id);
  }
  function primary(label, action, extra = '') {
    return `<button class="us-primary" data-action="${action}" type="${['create-room', 'join-room'].includes(action) ? 'submit' : 'button'}" ${extra}>${label}</button>`;
  }
  const liveFrameMarkup = props => {
    const card = cardById(props.id);
    return `<div class="card-stage">${card ? usReportButton(card) : ''}${questionCardFrameMarkup(props)}</div>`;
  };
  function notices() {
    const items = [];
    if (connectionLost) items.push('<p class="us-notice" role="status">接続が切れています。再接続しています…</p>');
    if (notice) items.push(`<p class="us-notice" role="status">${escape(notice)}</p>`);
    return items.join('');
  }
  function header(inSession = false) {
    const canReview = view?.category && view.screen !== 'retired';
    const tools = inSession ? sessionTools(view.mode === 'sync' ? roundProgress(view) : progress(view), view.you.host) : '';
    return `<header class="us-header"><a class="us-brand" href="../"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Us</span> <span class="brand-live">Live</span></a>${canReview ? guideButton : `<a class="us-text-link" href="${escape(howtoHref)}" target="_blank" rel="noopener">遊び方</a>`}${tools}</header>`;
  }
  function recoveryNotice() {
    if (!view?.you?.online || connectionLost || view.screen === 'retired') return '';
    const absent = view.players.filter(p => !p.online);
    if (!absent.length) return '';
    const count = view.players.length - absent.length;
    const ends = !canContinue(view, count);
    const names = absent.map(p => escape(p.name) + 'さん').join('、');
    const label = view.screen === 'lobby' ? '未接続の席を外す' : ends ? '待機画面に戻る' : '残った人で続ける';
    const host = view.you.host ? '' : 'あなたがホストを引き継ぎます。';
    let detail = '外した人は待機画面で再び参加できます。';
    if (ends && view.screen !== 'lobby') detail = '今のゲームを終了し、同じコードで参加者を募集できます。';
    else if (['sync-declare', 'sync-choose'].includes(view.screen)) detail = '今のお題は全員で選び直します。これまでの得点は残ります。';
    else if (['clock-ready', 'clock-run'].includes(view.screen)) detail = '今のお題は最初から計り直します。これまでの得点は残ります。';
    else if (view.screen === 'sync-vote') detail = '今のお題は得点なしで終わります。これまでの得点は残ります。';
    else if (['score', 'sync-reveal'].includes(view.screen)) detail = '公開した結果を残して次へ進みます。';
    else if (view.main && absent.some(p => p.id === view.main.id) && view.screen !== 'results') detail = '今の問いは公開せず、次の人に進みます。';
    return `<section class="us-notice online-recovery">
      <p role="status">${names}が未接続です。再接続を待てます。</p>
      ${view.canRecover ? `<details><summary data-action="recover-room">${label}</summary>
        <p>${host}${names}の席を外しますか？ ${detail}</p>
        ${primary('席を外して進む', 'confirm-recovery')}
        <button type="button" class="us-text-button" data-action="cancel-recovery">再接続を待つ</button>
      </details>` : ''}
    </section>`;
  }
  function shell(content, inSession = false, noticesFirst = false) {
    const template = document.createElement('template');
    if (view?.category) app.dataset.game = view.category;
    else delete app.dataset.game;
    const noticeHtml = notices();
    template.innerHTML = `${header(inSession)}<main id="us-main"${inSession ? ' class="us-session"' : ''}>${recoveryNotice()}${noticesFirst ? noticeHtml : ''}${content}${noticesFirst ? '' : noticeHtml}</main>`;
    const card = template.content.querySelector('#question-card');
    if (card && card.dataset.questionId !== lastCardId) card.closest('.card-stage')?.classList.add('is-entering');
    lastCardId = card?.dataset.questionId || null;
    app.classList.toggle('us-session-shell', inSession);
    app.classList.toggle('us-large-text', largeText);
    app.setAttribute('aria-busy', 'false');
    // A peer's submission can update the board while the menu is in use.
    // Keep the open menu and keyboard focus when its contents are unchanged.
    const tools = app.querySelector('#us-tools');
    if (inSession && view.screen === lastScreen && view.turnIndex === lastTurnIndex &&
        tools?.isEqualNode(template.content.querySelector('#us-tools'))) {
      app.querySelector('#us-main').replaceWith(template.content.querySelector('#us-main'));
    } else {
      app.replaceChildren(template.content);
    }
  }
  function nameOf(v, playerId) { return v.players.find(player => player.id === playerId)?.name || 'プレイヤー'; }
  function optionText(card, choice) { return card?.options.find(option => option.id === choice)?.text || ''; }
  function tag(label, kind) { return `<span class="online-tag ${kind}">${label}</span>`; }
  function passButton(v, label = 'この問いをパス') {
    return v.main.id === v.you.id ? `<button class="us-text-button" data-action="pass" aria-haspopup="dialog" type="button">${label}</button>` : '';
  }

  function ensureConfig() {
    if (configPromise) return configPromise;
    configPromise = fetch(`${API_BASE}/api/config`, { cache: 'no-cache', signal: AbortSignal.timeout?.(10000) })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && typeof data === 'object') {
          cfg = { ...cfg, ...data };
          if (active && view?.screen === 'lobby') render();
        }
        return data;
      })
      .catch(() => null);
    return configPromise;
  }

  // --- Screens ----------------------------------------------------------------

  async function mountTurnstileForUs(action) {
    const btn = app.querySelector(`button[data-action="${action}"]`);
    if (!btn || turnstileToken || submitting) return;
    const config = await ensureConfig();
    if (!btn.isConnected) return;
    const slot = app.querySelector('.turnstile-slot');
    const failed = (message = '参加の確認を読み込めませんでした。') => {
      if (!slot.isConnected || submitting) return;
      configPromise = null;
      turnstileToken = '';
      btn.disabled = true;
      slot.outerHTML = `<p role="alert">${escape(message)}</p><button class="us-text-button" data-action="retry-check" type="button">もう一度試す</button>`;
    };
    const issue = checkLiveProtocol(config);
    if (issue) return failed(issue);
    if (cfg.turnstileEnabled === false) {
      btn.disabled = false;
      slot.closest('fieldset')?.remove();
      return;
    }
    try {
      if (cfg.turnstileEnabled !== true || !cfg.turnstileSiteKey) return failed();
      await ensureScript();
      if (!slot.isConnected) return;
      mountSlots({ sitekey: cfg.turnstileSiteKey, action, onToken: token => {
        if (!slot.isConnected || submitting) return;
        if (!token) return failed();
        turnstileToken = token;
        btn.disabled = false;
      } });
    } catch {
      failed();
    }
  }

  function renderEntry() {
    render();
    app.querySelector('main')?.classList.add('is-arriving');
  }

  function startLobby() {
    const backToMode = onExit
      ? '<button class="us-text-button" data-action="back-to-mode" type="button">← 端末を選び直す</button>'
      : `<a class="us-text-link" href="${escape(backHref)}">← 端末を選び直す</a>`;
    const canResume = liveAction === 'join' && savedSeat();
    const entryLinks = `<div class="us-actions live-links">
      ${liveAction ? '<button class="us-text-button" data-action="back-to-live-action" type="button">← ルームの入り方に戻る</button>' : backToMode}
      ${termsLink}
    </div>`;
    const art = `<div class="us-group-art">${Object.keys(games).map(key => gameArt(key)).join('')}</div>`;

    if (liveAction === 'create') {
      shell(`${art}<h1 class="us-page-title" tabindex="-1">部屋を作る</h1>
        <p class="us-intro">あなたがホストになります。部屋を作ったら、遊び方を選びましょう。</p>
        <form id="us-start-form"><fieldset class="us-fieldset"><legend><label for="online-name">あなたの名前</label></legend><div class="online-join-form"><input id="online-name" maxlength="16" placeholder="あなたの名前" value="${escape(joinName)}"></div></fieldset>
        <fieldset class="us-fieldset"><legend>参加の確認</legend>${turnstileToken ? '<p class="us-helper" role="status">✓ 確認済み</p>' : '<div class="turnstile-slot" data-action="create-room"></div>'}</fieldset>
        <div class="us-start">${primary('部屋を作る', 'create-room', turnstileToken ? '' : 'disabled')}</div>
        </form>${entryLinks}`, false, true);
      mountTurnstileForUs('create-room');
      return;
    }

    if (liveAction === 'join') {
      shell(`${art}
        <h1 class="us-page-title" tabindex="-1">部屋に合流する</h1><p class="us-intro">${joinCode ? '名前を入力して参加します。' : 'ホストから共有されたルームコードを入力して参加します。'}</p>
        <form id="us-start-form"><fieldset class="us-fieldset"><legend><label for="online-name">あなたの名前</label></legend><div class="online-join-form"><input id="online-name" maxlength="16" placeholder="あなたの名前" value="${escape(joinName)}"></div></fieldset>
        <fieldset class="us-fieldset"><legend><label for="online-code">ルームコード</label></legend><div class="online-join-form"><input id="online-code" maxlength="6" placeholder="ルームコード" value="${escape(joinCode)}" autocomplete="off"></div></fieldset>
        <fieldset class="us-fieldset"><legend>参加の確認</legend>${turnstileToken ? '<p class="us-helper" role="status">✓ 確認済み</p>' : '<div class="turnstile-slot" data-action="join-room"></div>'}</fieldset>
        <div class="us-start">${primary('合流する', 'join-room', turnstileToken ? '' : 'disabled')}</div>
        </form>${canResume ? primary('このタブの席に戻る', 'resume-seat') : ''}${entryLinks}`, false, true);
      mountTurnstileForUs('join-room');
      if (joinCode) app.querySelector('#online-name')?.focus({ preventScroll: true });
      return;
    }

    shell(`<h1 class="us-hero-title us-menu-title" tabindex="-1">Omoi Live</h1>
      <div class="us-modes" role="group" aria-label="ルームの入り方">
        <button type="button" data-action="live-create"><strong>部屋を作る</strong><span>みんなを招待する</span></button>
        <button type="button" data-action="live-join"><strong>合流する</strong><span>ルームコードで参加</span></button>
      </div>
      ${entryLinks}`, false, true);
  }

  function gameSetup(v) {
    if (!v.category) return '';
    const min = minPlayers(v.category);
    const ready = v.players.length >= min && v.players.every(player => player.online);
    const startButton = (label, action) => `<div class="online-room-actions">${primary(ready ? label : v.players.length < min ? `${min}人そろったらはじめられます` : '参加者の接続を待っています', action, ready ? '' : 'disabled')}</div>`;
    if (v.category !== 'predict') return startButton(`${v.players.length}人ではじめる`, 'sync-start');

    const decks = Object.entries(DECK_LABELS).map(([value, label]) => `<button class="us-deck" type="button" data-deck="${value}" aria-pressed="${audience === value}">${audience === value ? checkSvg : ''}${label}${value === 'everyone' ? '' : '用'}</button>`).join('');
    const lengths = [1, 5, 10].map(value => `<button class="us-deck us-round" type="button" data-rounds="${value}" aria-pressed="${rounds === value}">${value}周</button>`).join('');
    return `<fieldset class="us-fieldset"><legend>誰と遊ぶ？</legend><div class="us-decks">${decks}</div></fieldset>
      <fieldset class="us-fieldset"><legend>何周遊ぶ？</legend><div class="us-rounds" aria-describedby="us-rounds-help">${lengths}</div><p class="us-helper" id="us-rounds-help" aria-live="polite">1人${rounds}回ずつ主役・全${v.players.length * rounds}問</p></fieldset>
      ${startButton(`「${games[v.category].title}」をはじめる`, 'start')}`;
  }

  function roomLobby(v) {
    const players = v.players.map(player => `<li><span class="us-option-text">${escape(player.name)}</span>${player.host ? tag('ホスト', 'host') : ''}${player.id === v.you.id ? tag('あなた', 'you') : ''}${player.online ? '' : tag('未接続', 'offline')}</li>`).join('');
    const selection = v.you.host
      ? `<fieldset class="us-fieldset"><legend>遊び方を選ぶ</legend>${gameMenu({ selected: v.category })}</fieldset>${gameSetup(v)}`
      : `<p class="us-instruction">${v.category ? 'ホストが始めるまで待ってね。' : 'ホストが遊び方を選んでいます。'}</p>`;
    shell(`<div class="us-game-heading online-lobby">
        ${v.category ? gameArt(v.category) : ''}
        <h1 class="us-hero-title" tabindex="-1" aria-live="polite">${games[v.category]?.title ?? 'ルームコード'}</h1>
        <p class="online-code" aria-label="ルームコード">${escape(session.roomId)}</p>
      </div>
      <fieldset class="us-fieldset"><legend>参加者 ${v.players.length} / ${cfg.maxPlayers}人</legend><ul class="online-players">${players}</ul></fieldset>
      ${selection}<div class="online-room-actions"><button class="us-text-button" data-action="leave" type="button">ルームを出る</button></div>`);
    if (v.players.length < cfg.maxPlayers) {
      mountRoomInvite(app, session.roomId, { path: 'invite/', title: 'Omoi for Us｜ルームへの招待' });
    }
  }

  function progress(v) {
    return {
      round: `${v.round} / ${v.rounds} 周目`,
      turn: `${escape(v.main.name)}の番`,
      score: `${(v.teamPoints ?? 0) + v.correctIds.length}点・${majority(v.maxPoints)}点で勝ち`,
    };
  }

  function pickScreen(v) {
    const isMain = v.main.id === v.you.id;
    const instruction = isMain
      ? '<span>主役です。答えたいカードを１枚選んでね</span>'
      : `<span>${escape(v.main.name)}さんが問いを選んでいます。</span>`;
    if (isMain) {
      const list = v.candidates.map((candidate, index) => {
        const prompt = cardById(candidate.id)?.prompt ?? candidate.prompt;
        return `<li><button class="us-option online-pick" data-pick="${candidate.id}" type="button"><span class="us-choice-number">${index + 1}</span><span class="us-option-text">${usQuestionMarkup(prompt)}</span></button>
          ${reportButton(candidate.id, 'main', prompt, index + 1)}</li>`;
      }).join('');
      shell(`${gameArt(v.category)}<p class="us-instruction">${instruction}</p><ol class="us-options online-pick-list" aria-label="候補の問い">${list}</ol>
        <div class="us-actions">${passButton(v, '候補を引き直す')}</div>`, true);
      return;
    }
    shell(`<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: 'waiting', target: 'Us', className: 'us-question', revealed: false, frontLabel: '問いを選択中', backLabel: 'おまけの会話', frontContent: '<h1 class="question-text" id="main-question" tabindex="-1">問いが決まると、予想に進みます。</h1>', backContent: '<p class="us-reason">おまけの会話は公開のあとに。</p>' })}
      <div class="us-actions">${passButton(v, '候補を引き直す')}</div>`, true);
  }

  function answerScreen(v) {
    const card = cardById(v.card.id);
    const isMain = v.main.id === v.you.id;
    const instruction = isMain
      ? '<span>自分に近いほうを選んで、理由をひとこと書いてね</span>'
      : `<span>${escape(v.main.name)}さんが答えを書いています。</span>`;
    if (isMain) {
      const front = `<h1 id="main-question" class="question-text" tabindex="-1">${usQuestionMarkup(card.prompt)}</h1>${choiceOptions(card, 'answer', mainDraft.choice)}
        <div class="online-reason"><label class="online-reason-label" for="online-reason">あなたの理由</label><textarea id="online-reason" maxlength="100" placeholder="どんなときにそう感じる？">${escape(mainDraft.reason)}</textarea></div>`;
      const ready = mainDraft.choice && mainDraft.reason.trim();
      shell(`<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', revealed: false, frontLabel: '主役だけが答える', backLabel: 'おまけの会話', frontContent: front, backContent: '' })}
        <div class="us-actions">${primary('答えを送る', 'send-answer', ready ? '' : 'disabled')}<p class="us-helper">送信すると答えと理由が確定します。</p>${passButton(v)}</div>`, true);
      return;
    }
    shell(`<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', revealed: false, frontLabel: '主役だけが答える', backLabel: 'おまけの会話', frontContent: `<h1 id="main-question" class="question-text" tabindex="-1">${usQuestionMarkup(card.prompt)}</h1><p class="us-reason">答えと理由は公開まで表示されません。</p>`, backContent: '' })}
      <div class="us-actions">${passButton(v)}</div>`, true);
  }

  // What was asked stays in view while the others decide, and after the reveal.
  function askedMarkup({ ask }) {
    if (!ask?.question) return '';
    return `<dl class="us-questions online-asked"><div><dt>${escape(ask.askerName)}さんの質問</dt><dd>${escape(ask.question)}</dd></div>
      <div><dt>主役の返事</dt><dd>${ask.reply ? escape(ask.reply) : '声で答えました'}</dd></div></dl>`;
  }

  function askScreen(v) {
    const card = cardById(v.card.id);
    const { askerId, askerName, question } = v.ask;
    const isMain = v.main.id === v.you.id;
    const asking = question === null;
    const mine = asking ? askerId === v.you.id : isMain;
    const instruction = mine
      ? asking ? `${escape(v.main.name)}さんに、ひとつだけ質問しよう` : 'うそはつかず、はぐらかして答えよう'
      : asking ? `${escape(askerName)}さんが質問を考えています` : `${escape(v.main.name)}さんが返事を考えています`;
    const field = asking
      ? { label: '主役への質問', hint: '主役に聞いてみたいこと', send: '質問を送る', skip: '声で聞いた・質問しない' }
      : { label: 'あなたの返事', hint: 'それは、ときと場合によるかな', send: '返事を送る', skip: '声で答えた' };
    const body = mine
      ? `${asking ? `<p class="us-reason">「そう？ ちがう？」と直接聞くのはなし。</p>
          <ul class="us-ask-ideas" aria-label="質問の例">${ASK_IDEAS.map(text => `<li><button type="button" data-ask-idea="${text}">${text}</button></li>`).join('')}</ul>`
        : `<p class="us-perspective">${escape(askerName)}さんの質問</p><p class="us-condition-copy">${escape(question)}</p>`}
        <div class="online-reason"><label class="online-reason-label" for="online-reason">${field.label}</label><textarea id="online-reason" maxlength="100" placeholder="${field.hint}">${escape(askDraft.text)}</textarea></div>`
      : asking ? '<p class="us-reason">通話中なら、声で聞いてもOK。<br>質問のあとに予想します。</p>'
        : `<p class="us-perspective">${escape(askerName)}さんの質問</p><p class="us-condition-copy">${escape(question)}</p>`;
    const actions = mine ? `${primary(field.send, asking ? 'send-ask' : 'send-reply', askDraft.text.trim() ? '' : 'disabled')}
        <button class="us-text-button" data-action="ask-skip" type="button">${field.skip}</button>` : '';
    shell(`<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', revealed: false, frontLabel: '質問タイム', backLabel: 'おまけの会話', frontContent: `<h1 id="main-question" class="question-text" tabindex="-1">${usQuestionMarkup(card.prompt)}</h1>${body}`, backContent: '' })}
      <div class="us-actions">${actions}${passButton(v)}</div>`, true);
  }

  function guessScreen(v) {
    const card = cardById(v.card.id);
    const isMain = v.main.id === v.you.id;
    const instruction = isMain
      ? '<span>みんなの予想を待っています</span>'
      : `<span>${escape(v.main.name)}さんの答えと理由を予想しよう</span>`;
    if (isMain) {
      const waiting = v.guesses.map(guess => `<li><span>${escape(nameOf(v, guess.playerId))}</span><span class="online-mark${guess.guessed ? ' is-guessed' : ''}">${guess.guessed ? '予想ずみ' : '予想まち'}</span></li>`).join('');
      shell(`<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', revealed: false, frontLabel: 'みんなで予想する', backLabel: 'おまけの会話', frontContent: `<h1 id="main-question" class="question-text" tabindex="-1">${usQuestionMarkup(card.prompt)}</h1>${askedMarkup(v)}<p class="us-reason">答えとあなたの理由は、公開まで表示されません。</p>`, backContent: '' })}
        <h2 class="online-guess-title">予想の進み</h2><ul class="online-waiting" aria-live="polite">${waiting}</ul>
        <div class="us-actions">${primary('答えを公開', 'reveal', v.guesses.every(g => g.guessed) ? '' : 'disabled')}<p class="us-helper">全員が予想を送るかパスすると公開できます。</p>${passButton(v)}</div>`, true);
      return;
    }
    if (v.ownGuess) {
      const front = `<h1 id="main-question" class="question-text" tabindex="-1">${usQuestionMarkup(card.prompt)}</h1>
        ${askedMarkup(v)}<p class="us-reason">${v.ownGuess.choice ? '予想を確定しました。' : 'この問はパスしました。'}<br>主役が答えを公開するまで待とう。</p>`;
      shell(`${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', frontLabel: '予想を確定', frontContent: front, backContent: '' })}
        <p class="us-helper" role="status">送信済み　${v.guesses.filter(g => g.guessed).length} / ${v.guesses.length} 人</p>`, true);
      return;
    }
    const front = `<h1 id="main-question" class="question-text" tabindex="-1">${usQuestionMarkup(card.prompt)}</h1>${askedMarkup(v)}${choiceOptions(card, 'guess', guessDraft.choice)}
      <div class="online-reason"><label class="online-reason-label" for="online-reason">そう予想した理由</label><textarea id="online-reason" maxlength="100" placeholder="主役のどんなところからそう思った？">${escape(guessDraft.reason)}</textarea></div>${recorderMarkup(v)}`;
    shell(`<p class="us-instruction">${instruction}</p>${liveFrameMarkup({ id: card.id, target: 'Us', className: 'us-question', revealed: false, frontLabel: 'みんなで予想する', backLabel: 'おまけの会話', frontContent: front, backContent: '' })}
      <div class="us-actions">${primary('予想を送る', 'send-guess', guessDraft.choice && !recorder && !guessDraft.uploading ? '' : 'disabled')}<p class="us-helper">一度送ると変更できません。</p>
        <button class="us-text-button" data-action="guess-pass" aria-haspopup="dialog" type="button" ${recorder || guessDraft.uploading ? 'disabled' : ''}>自分の予想をパス（0点）</button></div>`, true);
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
    const next = v.turnIndex + 1 === v.totalTurns ? '結果を見る' : v.nextRound !== v.round ? '次の周へ' : '次の人へ';
    const guesses = v.guesses.map(guess => {
      const correct = v.correctIds.includes(guess.playerId);
      return `<li class="online-guess"><p class="online-guess-choice"><span>${escape(nameOf(v, guess.playerId))}さん</span><span class="us-choice-number" aria-hidden="true">${guess.choice ?? '–'}</span><span class="us-option-text">${escape(guess.choice ? optionText(card, guess.choice) : 'パス')}</span>${correct ? '<span class="online-correct">的中</span>' : ''}</p>
        ${guess.reason ? `<p class="online-guess-reason">${escape(guess.reason)}</p>` : ''}
        ${guess.voiceKey ? `<audio class="online-guess-audio" controls preload="none" src="${VOICE_URL(guess.voiceKey)}"></audio>` : ''}</li>`;
    }).join('');
    shell(`${gameCardMarkup(card, { screen: 'score', answer: v.answer, conditionOpen }, { name: v.main.name })}
      <button type="button" class="us-text-button" data-action="toggle-condition" aria-pressed="${conditionOpen}">${conditionLabel()}</button>
      <div class="online-main-reason"><p class="online-reason-label">主役の理由</p><p class="online-main-reason-text">${escape(v.mainReason || '')}</p>${askedMarkup(v)}</div>
      <h2 class="online-guess-title">みんなの予想</h2><ul class="online-guess-list">${guesses}</ul>
      <div class="us-actions">${v.you.id === v.main.id ? primary(next, 'advance') : '<p class="us-helper">主役が次へ進めます。</p>'}</div>`, true);
  }

  function resultsScreen(v) {
    const review = v.completedCount
      ? `<section class="us-discoveries" aria-labelledby="us-discoveries-title"><h2 id="us-discoveries-title">今日の問い</h2><details><summary>問いを振り返る</summary><ul>${v.completedTurns.map(turn => {
        const card = cardById(turn.questionId);
        return `<li><strong>${escape(turn.formerName ?? nameOf(v, turn.playerId))}</strong><span>${turn.correctIds.length ? `的中 ${turn.correctIds.length}人` : ''}</span><p>${escape(card?.prompt || turn.questionId)}</p><p class="online-review-answer">${escape(turn.answer ? optionText(card, turn.answer) : '')} — ${escape(turn.mainReason || '')}</p></li>`;
      }).join('')}</ul></details></section>`
      : '';
    const hostActions = v.you.host
      ? `${primary('次のゲームを選ぶ', 'lobby')}
        ${v.endedEarly ? '' : '<button class="us-secondary" data-action="continue" type="button">もう1周</button>'}
        <button class="us-secondary" data-action="again" type="button">同じメンバーで最初から</button>`
      : '<p class="us-helper">ホストが次を選びます。</p>';
    shell(`${resultHeading(v.category, v.endedEarly)}<p class="us-intro">${v.endedEarly ? `${v.completedCount}問を終えました。合計${v.teamPoints}点です。` : `${v.rounds}周、全${v.completedCount}問を遊びました。<br>みんなの、意外な一面は見つかった？`}</p>
      ${v.endedEarly ? '' : teamResult(v.teamPoints ?? v.completedTurns.reduce((sum, turn) => sum + turn.correctIds.length, 0), v.maxPoints)}
      ${review}<div class="us-actions">${hostActions}<button class="us-text-button" data-action="leave" type="button">ルームを出る</button></div>`);
  }

  function clockWait() {
    if (!session || view?.screen !== 'clock-run') return null;
    const passed = performance.now() - clock.start;
    // Ask after the bell should have rung, in case the room's alarm is late.
    return { startsIn: Math.max(0, -passed), bellIn: Math.max(0, view.target * 1000 + 1500 - passed) };
  }

  function render() {
    if (!active) return watchClock(app, null, {});
    draw();
    watchClock(app, clockWait(), {
      onStart: render,
      onBell: () => send({ type: 'sync-ring', turnIndex: view.turnIndex, match: view.match }),
    });
  }

  function draw() {
    if (!session) return startLobby();
    if (!view) return shell('<h1 class="us-page-title" tabindex="-1">ルームに接続しています。</h1>');
    if (view.screen === 'retired') {
      return shell(`<h1 class="us-page-title" tabindex="-1">ゲームが更新されました</h1>
        <p class="us-intro">以前のルールで始めたゲームは再開できません。新しく部屋を作ってください。</p>
        <div class="us-actions">${primary('ルームを出る', 'leave')}</div>`);
    }
    if (view.screen === 'lobby') return roomLobby(view);
    if (view.mode === 'sync') return shell(roundMarkup({ ...view, startsIn: clockWait()?.startsIn }, { primary, escape }), view.screen !== 'sync-results');
    if (view.screen === 'pick') return pickScreen(view);
    if (view.screen === 'answer') return answerScreen(view);
    if (view.screen === 'ask') return askScreen(view);
    if (view.screen === 'guess') return guessScreen(view);
    if (view.screen === 'score') return scoreScreen(view);
    return resultsScreen(view);
  }

  function renderView(next, announce) {
    // A still-running older Worker sends a fixed rotation without recovery fields.
    if (next.category === 'predict' && next.totalTurns && next.round == null) {
      next.round = Math.floor(next.turnIndex / next.players.length) + 1;
      next.nextRound = Math.floor((next.turnIndex + 1) / next.players.length) + 1;
      next.maxPoints = next.totalTurns * (next.players.length - 1);
    }
    // A peer's submission replaces the view. Stay on the same numbered choice,
    // not the first button on the page, while the player is still deciding.
    const activeControl = app.contains(document.activeElement) ? document.activeElement : null;
    const recovered = view && next.gameNumber !== view.gameNumber && next.players.length < view.players.length;
    const newMatch = view && next.gameNumber !== view.gameNumber && !recovered;
    const newStep = next.step !== view?.step;
    const sameScreen = !newMatch && !newStep && next.screen === lastScreen && next.turnIndex === lastTurnIndex;
    if (!sameScreen || recovered || next.ownGuess) closeActionConfirm();
    if (!sameScreen) conditionOpen = false;
    const preserve = sameScreen && (next.mode === 'sync' || next.screen === 'lobby');
    // Replacing the textarea while another player submits interrupts Japanese
    // composition. Other players' markers don't change this form.
    const editing = sameScreen && !next.ownGuess && next.ask?.question === view?.ask?.question && activeControl?.id === 'online-reason' && next.card?.id === view?.card?.id;
    const starting = (newMatch || ['lobby', 'results', 'sync-results'].includes(view?.screen))
      && ['pick', 'sync-declare', 'sync-choose', 'clock-ready'].includes(next.screen) && next.turnIndex === 0;
    const gameChanged = next.category !== view?.category;
    if (newMatch || gameChanged || ['clock-run', 'results', 'sync-results', 'retired'].includes(next.screen)) closeGuide();
    if (next.screen === 'lobby' && !sameScreen) {
      audience = isUsDeck(session.audience) ? session.audience : next.audience ?? (isUsDeck(deck) ? deck : 'everyone');
      rounds = [1, 5, 10].includes(session.rounds) ? session.rounds : next.rounds ?? 1;
    }
    if (next.screen === 'clock-run') {
      const key = [next.match, next.turnIndex].join();
      if (key !== clock.key || next.startsIn) clock = { key, start: performance.now() + next.startsIn };
    } else if (view?.screen === 'clock-run' && next.screen === 'sync-reveal') {
      settledAt = performance.now();
      if (next.pressedIds.length < next.players.length) ringBell();
    }
    view = next;
    notice = '';
    adoptDraft(newMatch || newStep);
    if (announce) announcement.textContent = announce;
    if (editing) {
      // Preserve an in-progress IME composition, but make recovery available
      // even if the disconnect happened while a player was typing.
      app.querySelector('.online-recovery')?.remove();
      app.querySelector('#us-main').insertAdjacentHTML('afterbegin', recoveryNotice());
      return;
    }
    render();
    if (preserve && activeControl && !activeControl.isConnected && !dialog.open) {
      const equivalent = [...app.querySelectorAll('button, a, [tabindex]')].find(element =>
        (activeControl.id && element.id === activeControl.id) ||
        (activeControl.matches('button') && element.matches('button') && ['action', 'category', 'syncChoice', 'syncTarget', 'deck', 'rounds']
          .every(key => element.dataset[key] === activeControl.dataset[key])) ||
        (activeControl.matches('a') && element.matches('a') && element.href === activeControl.href));
      (equivalent || app.querySelector('#sync-instruction'))?.focus({ preventScroll: true });
    }
    if (sameScreen && gameChanged && view.screen === 'lobby' && view.you.host) {
      app.querySelector('[data-action="start"], [data-action="sync-start"]')?.scrollIntoView({ block: 'nearest' });
    }
    if (!sameScreen) {
      lastScreen = view.screen;
      lastTurnIndex = view.turnIndex;
      window.scrollTo({ top: 0, behavior: 'instant' });
      const card = app.querySelector('#question-card');
      if (!card) app.querySelector('main')?.classList.add('is-arriving');
      if (view.screen === 'score') app.querySelector('.us-score-title')?.focus({ preventScroll: true });
      else if (card) focusQuestionCard(card, false);
      else app.querySelector('#us-main h1')?.focus({ preventScroll: true });
    }
    if (starting) openGuide(view.category, true);
  }

  function adoptDraft(newMatch) {
    const askKey = view.screen === 'ask' ? [view.turnIndex, view.step, view.ask.question !== null].join() : '';
    if (newMatch || askKey !== askDraft.key) askDraft = { key: askKey, text: '' };
    if ((newMatch || view.screen !== 'answer') && mainDraft.turn !== -1) mainDraft = { turn: -1, choice: null, reason: '' };
    if ((newMatch || view.screen !== 'guess') && guessDraft.turn !== -1) {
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
    // A message queued by a disconnected device belongs to the game it saw.
    socket?.send({ ...msg, gameNumber: view?.gameNumber, step: view?.step });
  }

  function connect() {
    socket = createOnlineSocket({
      apiBase: API_BASE,
      roomId: session.roomId,
      playerId: session.playerId,
      seatToken: session.seatToken,
      onMessage: msg => {
        if (msg.type === 'seat_released') return leave();
        if (msg.type === 'view') renderView(msg.view, msg.announce);
        else if (msg.type === 'announce') announcement.textContent = msg.message;
        else if (msg.type === 'error') { notice = msg.message; render(); }
        else if (msg.type === 'room_gone') leave(msg.message || 'ルームが見つかりませんでした。新しいルームを作るか、コードで参加してください。');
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
    return fetchOnlineView({ apiBase: API_BASE, roomId: session.roomId, seatToken: session.seatToken });
  }

  // --- Room lifecycle -------------------------------------------------------

  function saveSession(next) {
    session = next;
    try {
      if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch { /* The session still lives in memory for this tab. */ }
  }

  async function enterRoom(code = '') {
    if (submitting || checkLiveProtocol(cfg) || (cfg.turnstileEnabled !== false && !turnstileToken)) return;
    submitting = true;
    const button = app.querySelector('button[data-action="create-room"], button[data-action="join-room"]');
    button.disabled = true;
    app.querySelector('[data-action="back-to-live-action"]').disabled = true;
    for (const field of app.querySelectorAll('#online-name, #online-code')) field.disabled = true;
    const name = joinName.trim();
    const body = code ? { kind: 'us', roomId: code, name, turnstileToken } : { kind: 'us', category: null, name, turnstileToken };
    let data;
    try {
      // The creator's seat is reserved by create. A Turnstile token is single-use.
      const response = await requestSeat(app.querySelector('#us-start-form'), API_BASE, body);
      const { res } = response;
      data = response.data;
      if (!res.ok || !data.playerId || !data.seatToken || !(code || data.roomId)) {
        notice = data.error === 'bot check failed' ? '確認に失敗しました。もう一度お試しください。'
          : data.error || (code ? '参加に失敗しました。' : 'ルームを作れませんでした。');
        data = null;
      }
    } catch (error) {
      notice = error instanceof RoomRequestError ? error.message : 'サーバーに接続できませんでした。通信状態を確認してください。';
    } finally {
      resetAllSlots();
      turnstileToken = '';
      submitting = false;
    }
    if (!data) { render(); return; }
    const roomId = code || data.roomId;
    saveSession({ apiBase: API_BASE, roomId, playerId: data.playerId, seatToken: data.seatToken, name });
    lastScreen = null;
    const url = new URL(location.href);
    url.searchParams.set('room', roomId);
    history.replaceState(null, '', url);
    // A dropped HTTP response after joining can still recover over the socket.
    let initialView;
    try { initialView = await fetchView(); }
    catch (error) {
      if (error instanceof LiveVersionError) { leave(error.message); return; }
    }
    connect();
    if (initialView) renderView(initialView);
    else render();
  }

  function clearRoomCode() {
    joinCode = '';
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url);
  }

  function leave(message = '') {
    closeActionConfirm();
    closeGuide();
    socket?.close();
    socket = null;
    stopRecording(true);
    view = null;
    connectionLost = false;
    saveSession(null);
    lastScreen = null;
    lastTurnIndex = null;
    conditionOpen = false;
    liveAction = null;
    mainDraft = { turn: -1, choice: null, reason: '' };
    guessDraft = { turn: -1, choice: null, reason: '', voice: null };
    clearRoomCode();
    notice = message;
    renderEntry();
    window.scrollTo({ top: 0, behavior: 'instant' });
    app.querySelector('main h1')?.focus({ preventScroll: true });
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
    form.append('liveProtocol', String(LIVE_PROTOCOL));
    form.append('audio', new File([blob], 'reason.webm', { type: blob.type || 'audio/webm' }));
    draft.uploading = true;
    render();
    try {
      const headers = { Authorization: `Bearer ${session.seatToken}` };
      const res = await fetch(`${API_BASE}/api/voice/upload`, { method: 'POST', headers, body: form });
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
    else if (event.target.id === 'online-code') {
      joinCode = event.target.value.toUpperCase();
      const resume = app.querySelector('[data-action="resume-seat"]');
      if (resume) resume.hidden = !savedSeat();
    }
    else if (event.target.id === 'online-reason') {
      if (view?.screen === 'answer') {
        mainDraft.reason = event.target.value;
        const button = app.querySelector('[data-action="send-answer"]');
        if (button) button.disabled = !(mainDraft.choice && mainDraft.reason.trim());
      } else if (view?.screen === 'guess') {
        guessDraft.reason = event.target.value;
      } else if (view?.screen === 'ask') {
        askDraft.text = event.target.value;
        const button = app.querySelector('[data-action="send-ask"], [data-action="send-reply"]');
        if (button) button.disabled = !askDraft.text.trim();
      }
    }
    if ((event.target.id === 'online-name' || event.target.id === 'online-code')
      && ['名前を入力してください。', 'ルームコードを入力してください。', '名前とルームコードを入力してください。'].includes(notice)) {
      notice = '';
      app.querySelector('.us-notice')?.remove();
    }
  });

  app.addEventListener('submit', event => {
    if (event.target.id !== 'us-start-form') return;
    event.preventDefault();
    if (!active || submitting || event.target.querySelector('button[type="submit"]').disabled) return;
    switch (liveAction) {
      case 'create':
        if (joinName.trim()) enterRoom();
        else { notice = '名前を入力してください。'; render(); app.querySelector('#online-name')?.focus(); }
        break;
      case 'join': {
        const nameVal = (app.querySelector('#online-name')?.value || joinName).trim();
        const codeVal = (app.querySelector('#online-code')?.value || joinCode).trim().toUpperCase();
        if (nameVal) joinName = nameVal;
        if (codeVal) joinCode = codeVal;
        if (joinName.trim() && joinCode.trim()) enterRoom(joinCode.trim());
        else {
          notice = !joinName.trim() && !joinCode.trim()
            ? '名前とルームコードを入力してください。'
            : !joinName.trim() ? '名前を入力してください。' : 'ルームコードを入力してください。';
          render();
          app.querySelector(!joinName.trim() ? '#online-name' : '#online-code')?.focus();
        }
        break;
      }
    }
  });

  document.addEventListener('click', event => {
    if (!active) return;
    if (view?.category === 'clock') prepareBell();
    const button = event.target.closest('button');
    if (!button || button.disabled || (!app.contains(button) && !dialog.contains(button))) return;
    if (button.dataset.action === 'show-intro') {
      openGuide(view.category, true);
      return;
    }
    if (button.dataset.deck && view?.screen === 'lobby') { audience = button.dataset.deck; saveSession({ ...session, audience, rounds }); render(); app.querySelector(`[data-deck="${audience}"]`)?.focus({ preventScroll: true }); return; }
    if (button.dataset.rounds && view?.screen === 'lobby') { rounds = Number(button.dataset.rounds); saveSession({ ...session, audience, rounds }); render(); app.querySelector(`[data-rounds="${rounds}"]`)?.focus({ preventScroll: true }); return; }
    if (button.dataset.pick) { send({ type: 'pick', questionId: button.dataset.pick }); return; }
    if (button.dataset.answerChoice) { mainDraft.choice = button.dataset.answerChoice; render(); app.querySelector(`[data-answer-choice="${mainDraft.choice}"]`)?.focus({ preventScroll: true }); return; }
    if (button.dataset.guessChoice) { guessDraft.choice = button.dataset.guessChoice; render(); app.querySelector(`[data-guess-choice="${guessDraft.choice}"]`)?.focus({ preventScroll: true }); return; }
    if (button.dataset.askIdea) { askDraft.text = button.dataset.askIdea; render(); app.querySelector('#online-reason')?.focus({ preventScroll: true }); return; }
    switch (button.dataset.action) {
      case 'confirm-recovery':
        if (view?.canRecover) send({ type: 'recover-room', absent: view.players.filter(p => !p.online).map(p => p.id) });
        break;
      case 'cancel-recovery':
        button.closest('details').open = false;
        app.querySelector('[data-action="recover-room"]')?.focus();
        break;
      case 'choose-game':
        if (view?.screen === 'lobby' && view.you.host) {
          send({ type: 'select-game', category: button.dataset.category });
        }
        break;
      case 'lobby':
        send({ type: 'lobby' });
        break;
      case 'resume-seat':
        if (submitting) break;
        submitting = true;
        button.disabled = true;
        controller.tryResume().then(ok => { if (!ok) render(); }).finally(() => { submitting = false; });
        break;
      case 'live-create':
        liveAction = 'create';
        notice = '';
        turnstileToken = '';
        renderEntry();
        app.querySelector('#online-name')?.focus({ preventScroll: true });
        break;
      case 'live-join':
        liveAction = 'join';
        notice = '';
        turnstileToken = '';
        renderEntry();
        app.querySelector('#online-name')?.focus({ preventScroll: true });
        break;
      case 'back-to-live-action':
        if (submitting) break;
        if (liveAction === 'join') clearRoomCode();
        liveAction = null;
        notice = '';
        renderEntry();
        break;
      case 'back-to-mode':
        if (onExit) {
          active = false;
          liveAction = null;
          notice = '';
          onExit();
        }
        break;
      case 'retry-check': render(); break;
      case 'sync-start': send({ type: 'sync-start' }); break;
      case 'sync-next':
        // The result can appear under a finger that was going for the clock.
        if (performance.now() < settledAt + 700) break;
      case 'sync-again':
      case 'sync-clock':
      case 'sync-press':
      case 'sync-declare':
      case 'sync-submit':
        send({ type: button.dataset.action, turnIndex: view.turnIndex, match: view.match,
          choice: button.dataset.syncChoice == null ? undefined : Number(button.dataset.syncChoice) });
        break;
      case 'sync-vote': {
        const { turnIndex, match, players } = view;
        confirmVote(button, players, () => send({ type: 'sync-vote', turnIndex, match, target: button.dataset.syncTarget }));
        break;
      }
      case 'start': send({ type: 'start', audience, rounds }); break;
      case 'send-answer':
        if (!mainDraft.choice || !mainDraft.reason.trim()) break;
        send({ type: 'answer', choice: mainDraft.choice, reason: mainDraft.reason });
        break;
      case 'send-ask':
      case 'send-reply':
        if (askDraft.text.trim()) send({ type: button.dataset.action.slice(5), text: askDraft.text });
        break;
      case 'ask-skip': send({ type: 'ask-skip' }); break;
      case 'reveal': send({ type: 'reveal' }); break;
      case 'toggle-condition': {
        // A local, optional flip. Keep audio and other players' views intact.
        if (view?.screen !== 'score') break;
        conditionOpen = !conditionOpen;
        const card = app.querySelector('#question-card');
        updateQuestionCardSide(card, conditionOpen);
        app.querySelector('.report-button').outerHTML = usReportButton(cardById(view.card.id), conditionOpen);
        card.querySelector('.us-card-condition').classList.toggle('us-condition', conditionOpen);
        button.textContent = conditionLabel();
        button.setAttribute('aria-pressed', String(conditionOpen));
        if (conditionOpen) focusQuestionCard(card, true);
        else card.querySelector('.us-score-title').focus();
        break;
      }
      case 'advance': send({ type: 'advance' }); break;
      case 'pass': {
        const redraw = view.screen === 'pick';
        confirmAction({
          title: redraw ? '候補を引き直しますか？' : 'この問いをパスしますか？',
          description: redraw ? '同じ主役でもう一度、候補を5枚引きます。' : 'この問いの答えと全員の予想が消えます。同じ主役で新しい候補を引きます。',
          confirmLabel: redraw ? '引き直す' : 'パスする',
          onConfirm: () => send({ type: 'pass' }),
        });
        break;
      }
      case 'continue': send({ type: 'continue' }); break;
      case 'again': send({ type: 'again' }); break;
      case 'guess-pass':
        confirmAction({
          title: '自分の予想をパスしますか？',
          description: 'この問いの得点は0点になり、あとから予想を送ることはできません。',
          confirmLabel: 'パスする',
          onConfirm: () => send({ type: 'guess-pass' }),
        });
        break;
      case 'send-guess':
        if (!guessDraft.choice) break;
        send({ type: 'guess', choice: guessDraft.choice, reason: guessDraft.reason, voiceKey: guessDraft.voice });
        break;
      case 'toggle-record': toggleRecord(); break;
      case 'finish':
        if (view && !['lobby', 'results', 'sync-results'].includes(view.screen) && view.you.host) {
          if (view.mode === 'sync' || view.screen === 'score') {
            const copy = dialog.querySelector('p');
            const original = copy.textContent;
            copy.textContent = view.mode === 'sync' ? '全員の遊びを終えます。途中の答えは公開しません。'
              : '今の問いを含めて、ここまでの結果を表示します。';
            dialog.addEventListener('close', () => { copy.textContent = original; }, { once: true });
          }
          closeSessionTools(app);
          dialog.showModal();
        }
        break;
      case 'confirm-finish':
        dialog.close();
        send(view.mode === 'sync' ? { type: 'sync-finish', turnIndex: view.turnIndex, match: view.match } : { type: 'finish' });
        break;
      case 'cancel-finish': dialog.close(); break;
      case 'set-text-size': setTextSize(app, button.dataset.size); break;
      case 'set-bell': setBell(app, button.dataset.bell === 'on'); break;
      case 'leave':
        if (view?.screen === 'lobby') {
          send({ type: 'leave-lobby' });
          notice = '退出を確認しています…';
          render();
        } else leave();
        break;
    }
  });

  // --- Public controller API ------------------------------------------------

  function savedSeat() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; }
    return saved?.roomId && saved.playerId && saved.seatToken && saved.apiBase === API_BASE && saved.roomId === joinCode ? saved : null;
  }

  const controller = {
    isActive: () => active,
    enter({ action = null, roomCode = '', keepNotice = false } = {}) {
      active = true;
      liveAction = action;
      if (roomCode) joinCode = roomCode.trim().toUpperCase();
      if (!keepNotice) notice = '';
      ensureConfig();
      renderEntry();
      if (!roomCode) {
        window.scrollTo({ top: 0, behavior: 'instant' });
        app.querySelector('main h1')?.focus({ preventScroll: true });
      }
    },
    async tryResume() {
      const saved = savedSeat();
      if (!saved) return false;
      ensureConfig();
      session = saved;
      let initialView;
      try {
        initialView = await fetchView();
      } catch (error) {
        if (error instanceof LiveVersionError) {
          active = true;
          leave(error.message);
          return true;
        }
        // A temporary HTTP failure can still recover over the authenticated socket.
        active = true;
        render();
        connect();
        return true;
      }
      if (initialView) {
        active = true;
        joinName = initialView.you?.name || saved.name || '';
        connect();
        renderView(initialView);
        return true;
      }
      saveSession(null);
      notice = '前のルームに戻れませんでした。新しいルームを作るか、コードで参加してください。';
      return false;
    },
    getNotice: () => notice,
  };
  return controller;
}

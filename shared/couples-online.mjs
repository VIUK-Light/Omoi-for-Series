// Couplesオンライン: ふたり専用セッションのクライアント。shared/app.js の選択UIで
// 「Omoi Live」で入室すると、ここへ委譲される。流れは 質問 → 意見 → 相手の予想 →
// 公開 → (Deepなら)深い問いを1問ずつ → 次の問いへ。意見と予想は公開まで隠れる。
// Lite・Deepの問いは端末側で取得し、ふたりクイズのお題と選択肢はルームから受け取る。
import { closeQuizGuide, openQuizGuide, quizHelp } from './couples-quiz-guide.mjs?v=4';
import { mountRoomInvite } from './room-invite.mjs?v=cats-1';
import { couplesPage, gameHeading, gameMenu } from '../couples/menu.mjs?v=cats-2';
import { createQuizUI } from './couples-quiz.mjs?v=card-ui-1';
import { questionCardMarkup, focusQuestionCard } from './question-card.mjs?v=card-ui-1';
import { displayTextForQuestion, MOBILE_COPY_QUERY } from './display-copy.mjs';
import { discussionQuestionMarkup } from './display-copy/discussion.mjs';
import { chooseSessionQuestions, filterQuestions, discussionPromptsForQuestion, COUPLES_SHARED_DISCUSSION_OPENING } from './question-engine.mjs';
import { createOnlineSocket, fetchOnlineView } from './online-socket.mjs?v=heartbeat-2';

const SESSION_KEY = 'omoi-for-couples:online:v1';
const MAX_DEEP_QUESTIONS = 3;
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const escapeHtml = escape;
const quiz = createQuizUI({ escape, send, render });

// Couplesページは静的サーバー(またはhttps)で配信される。2サーバー構成の開発では
// 同一ホストの8790番(Worker)を、それ以外では同一オリジンを見に行く。Usと同じ規約。
const apiBase = location.port && location.port !== '8790'
  ? `${location.protocol}//${location.hostname}:8790`
  : '';

let app = null;
let socket = null;
let session = null; // { roomId, playerId, name, intensity, quizGuideShown? }
let view = null;
let questions = []; // 選択対象のプール(app.jsが選択UIで絞り込んだもの)
let displayCopies = {};
let intensity = 'lite';
let usedIds = [];
let copyViewport = window.matchMedia(MOBILE_COPY_QUERY);
let lastScreen = null;
let notice = '';
let draft = { questionId: null, thought: '', stance: '', prediction: '', stancePrediction: '', deepIndex: -1, deepAnswer: '' };
let active = false;
let inputBound = false;
let viewportBound = false;
let announcer = null;
let onStop = null; // Couplesオンラインをやめた時にapp.jsへ再描画してもらう
let onEnd = null; // 保存済みのあそびかた(play-mode)を消してもらう
let changingGame = false;
let confirmingFinish = false;
let ending = false;
let endTimer = null;

export function isCouplesOnlineActive() {
  return active;
}

// --- 共通部品 ---------------------------------------------------------------

function shell(content, { canFinish = true } = {}) {
  const template = document.createElement('template');
  template.innerHTML = `<div class="site-shell">${header({ canFinish })}<main class="content-column selection-content">${content}${notices()}</main></div>`;
  app.replaceChildren(template.content);
}
function header({ canFinish = true } = {}) {
  const playingQuiz = canFinish && view?.screen.startsWith('quiz-');
  const help = playingQuiz ? '<button class="text-button" data-quiz="help" type="button" aria-haspopup="dialog">遊び方</button>' : '';
  const finish = canFinish ? `<button class="text-button" data-action="online-finish" type="button">${playingQuiz ? '終了' : '今日はここまで<span class="finish-suffix">にする</span>'}</button>` : '';
  return `<header class="site-header"><a class="wordmark" href="../"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Couples</span> <span class="brand-live">Live</span></a><span class="header-actions">${help}${finish}</span></header>`;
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

// 深い問いは「あなたはどう考える？」(カード裏の共通の問い)より後ろを使う。
// データ上は最大3問。Deepの出来事質問は shared/followups/couples.json の
// discussionQuestions がカードへマージされている。
function deepPromptsFor(card) {
  if (!card) return [];
  const prompts = discussionPromptsForQuestion(card, 'couples');
  const start = prompts[0] === COUPLES_SHARED_DISCUSSION_OPENING ? 1 : 0;
  return prompts.slice(start, start + MAX_DEEP_QUESTIONS);
}

// --- 画面 -------------------------------------------------------------------

function showQuizGuide({ automatic = false } = {}) {
  if (!session || (automatic && session.quizGuideShown)) return;
  // 表示済みの記録はこの端末の座席に残す。再戦やモード変更で消さない。
  if (!session.quizGuideShown) {
    session.quizGuideShown = true;
    saveSession({ ...session, intensity });
  }
  openQuizGuide(view.screen === 'waiting' ? undefined : view.total);
}

function render() {
  if (!view) return shell('<h1 class="page-title">ルームに接続しています。</h1>', { canFinish: false });
  if (ending) return shell('<h1 class="page-title">今日はここまで</h1><p class="page-intro" role="status">ルームを終了しています…</p>', { canFinish: false });
  if (confirmingFinish) return finishWarningScreen();
  if (view.screen.startsWith('quiz-')) {
    shell(quiz.markup(view) + `<div class="online-partner-status">${partnerConnectionNote(view)}</div>`);
    if (view.screen === 'quiz-ready' && !view.ready) showQuizGuide({ automatic: true });
    return;
  }
  switch (view.screen) {
    case 'waiting': return waitingScreen(view);
    case 'writing': return writingScreen(view);
    case 'predicting': return predictingScreen(view);
    case 'revealed': return revealedScreen(view);
    case 'deep-writing': return deepWritingScreen(view);
    case 'deep-revealed': return deepRevealedScreen(view);
    case 'ended': return endedScreen(view);
    default: return waitingScreen(view);
  }
}

function finishWarningScreen() {
  if (view.screen === 'waiting') {
    shell(`<h1 class="page-title">退出しますか？</h1>
      <p class="page-intro">このルームを終了します。招待リンクとルームコードは使えなくなります。</p>
      <div class="finish-actions"><button class="primary-button" data-action="online-confirm-finish" type="button">退出する</button><button class="text-button" data-action="online-cancel-finish" type="button">戻る</button></div>`, { canFinish: false });
  } else shell(`<h1 class="page-title">今日はここまでにしますか？</h1>
    <p class="page-intro">ルームを終了します。結果画面では、公開済みの答えだけをふたりで振り返れます。</p>
    <div class="finish-actions"><button class="primary-button" data-action="online-confirm-finish" type="button">今日はここまでにする</button><button class="text-button" data-action="online-cancel-finish" type="button">まだ続ける</button></div>`, { canFinish: false });
  app.querySelector('[data-action="online-cancel-finish"]')?.focus({ preventScroll: true });
}

function quizSettings(v) {
  if (!v.quizSelected) return '';
  if (!v.lengths) return quizHelp;
  const controls = v.you.host ? `<div class="quiz-lengths" role="group" aria-labelledby="quiz-length-label">
    ${v.lengths.map(n => `<button class="secondary-button" type="button" data-quiz="length" data-index="${n}" aria-pressed="${v.total === n}">${n}問</button>`).join('')}
  </div>` : '';
  return `<div class="quiz-settings">
    <div><span id="quiz-length-label" role="status">${v.you.host ? '何問遊ぶ？' : `全${v.total}問で勝負`}</span>${quizHelp}</div>
    ${controls}</div>`;
}

function waitingScreen(v) {
  const host = v.you.host;
  if (changingGame && host) {
    app.innerHTML = gameMenu(intensity);
    return;
  }
  const partner = partnerOf(v);
  const waiting = host && !partner;
  const code = `<div class="couples-code">ルームコード <span class="online-code">${escape(session.roomId)}</span>
    ${waiting ? '<button type="button" data-copy-room-code aria-label="ルームコードをコピー"></button>' : ''}
  </div>`;
  const change = host ? '<button type="button" class="couples-link" data-action="online-change-game">ゲームを変更</button>' : '';
  const mode = '<p class="couples-mode">Omoi Live</p>';
  const options = { action: 'online-finish', label: '退出' };
  if (waiting) {
    app.innerHTML = couplesPage('waiting', `
      <p class="couples-wait" role="status">相手の参加を待っています</p>
      ${notices()}${quizSettings(v)}${change}
    `, {
      ...options,
      heading: `${gameHeading(intensity, { waiting: true })}${mode}${code}<div data-room-invite></div>`,
    });
    mountRoomInvite(app, session.roomId);
  } else {
    // The server only announces the quiz selection before the first card.
    const heading = host || v.quizSelected
      ? gameHeading(host ? intensity : 'quiz')
      : '<h1 tabindex="-1">ふたりのルーム</h1>';
    const start = host
      ? `<div class="selection-actions"><button class="primary-button" data-action="online-draw" type="button">${intensity === 'quiz' ? 'ふたりでクイズへ' : '問いを選ぶ'}</button></div>`
      : '<p class="selection-note">ホストが選ぶまでお待ちください。</p>';
    app.innerHTML = couplesPage('setup', `
      ${partner?.online ? '<p class="page-intro" role="status">ふたりそろいました。</p>' : ''}
      <ul class="couples-players">
        <li><span>${escape(v.you.name)}</span><span class="online-tag you">あなた</span>${host ? '<span class="online-tag host">ホスト</span>' : ''}</li>
        ${partner ? `<li><span>${escape(partner.name)}</span>${partner.online ? '' : '<span class="online-tag offline">未接続</span>'}</li>` : ''}
      </ul>
      ${partnerConnectionNote(v)}${notices()}${quizSettings(v)}${start}${change}
    `, { ...options, heading: heading + mode + code });
  }
  if (v.quizSelected) showQuizGuide({ automatic: true });
}

function stanceButtons(group, selected) {
  return `<div class="choice-list choice-pair" role="group" aria-label="${group}">${['賛成', '反対'].map(stance => `<button class="choice-card${selected === stance ? ' is-selected' : ''}" data-stance="${group}" data-value="${stance}" type="button" aria-pressed="${selected === stance}"><span class="choice-copy"><strong>${stance}</strong></span><span class="choice-mark" aria-hidden="true"></span></button>`).join('')}</div>`;
}

function cardMarkup(card, revealed) {
  if (!card) return '';
  const followUp = displayTextForQuestion(card, 'followUp', displayCopies, copyViewport.matches) ?? discussionPromptsForQuestion(card, 'couples')[0];
  return `<div class="card-stage"><div class="online-card-holder">${questionCardMarkup({
    id: card.id,
    target: 'Couples',
    text: displayTextForQuestion(card, 'text', displayCopies, copyViewport.matches),
    followUp,
    textFormat: card.textFormat,
    revealed,
  })}</div></div>`;
}

function partnerConnectionNote(v) {
  const partner = partnerOf(v);
  if (!partner || partner.online) return '';
  return '<p class="selection-note online-resume-note" role="status">相手は接続を切っています。相手が同じ名前とルームコードで合流すると、続きから再開できます。</p>';
}

function writingStatusText(v) {
  const sent = Boolean(v.ownEntry);
  const edited = sent && (v.ownEntry.thought !== draft.thought || (v.deep && v.ownEntry.stance !== draft.stance));
  if (sent && edited) {
    return v.partnerSubmitted
      ? '送信済みの意見から変更があります。送り直すと、相手も送信済みなので予想の画面へ進みます。'
      : '送信済みの意見から変更があります。「意見を送り直す」で更新できます。';
  }
  if (sent) {
    return v.partnerSubmitted
      ? 'あなたも相手も送信済みです。まもなく予想の画面へ進みます。'
      : 'あなたの意見は送信済みです。相手の記入を待っています。公開までは送り直せます。';
  }
  if (v.partnerSubmitted) return '相手は送信済みです。あなたが送ると予想の画面へ進みます。';
  return 'まだ送信していません。ふたりとも送ると、相手の予想を書く画面へ進みます。';
}

function writingStatusMarkup(v) {
  const sent = Boolean(v.ownEntry);
  const edited = sent && (v.ownEntry.thought !== draft.thought || (v.deep && v.ownEntry.stance !== draft.stance));
  const chip = sent ? `<span class="online-tag you">${edited ? '送信済み・変更あり' : '送信済み'}</span> ` : '';
  return `${chip}${escape(writingStatusText(v))}`;
}

function writingScreen(v) {
  const card = cardById(v.questionId);
  const deep = v.deep === true;
  const stance = deep
    ? `<div class="couples-form-block"><p class="online-reason-label">この事案に賛成？反対？</p>${stanceButtons('自分の立場', draft.stance)}</div>`
    : '';
  shell(`<p class="progress" aria-label="オンラインセッション">オンライン<span class="online-room-code">ルーム ${escape(session.roomId)}</span></p>${cardMarkup(card, false)}
    <div class="online-partner-status">${partnerConnectionNote(v)}</div>${stance}
    <div class="online-reason"><p class="online-reason-label">あなたの意見</p><textarea id="couples-thought" maxlength="200" placeholder="${deep ? 'この事案を、あなたはどう考える？' : 'この問いについて、あなたはどう思っている？'}">${escape(draft.thought)}</textarea></div>
    <div class="selection-actions"><button class="primary-button${v.ownEntry ? ' is-sent' : ''}" data-action="online-submit-entry" type="button">${v.ownEntry ? '意見を送り直す' : '意見を送る'}</button></div>
    <p class="selection-note couples-writing-status" role="status">${writingStatusMarkup(v)}</p>`);
  syncSubmitState();
}

function predictionStatusText(v) {
  const sent = Boolean(v.ownPrediction);
  const edited = sent && (v.deep
    ? v.ownPrediction.stancePrediction !== draft.stancePrediction
    : v.ownPrediction.prediction !== draft.prediction);
  if (sent && edited) {
    return v.partnerPredictionSubmitted
      ? '送信済みの予想から変更があります。送り直すと、相手も送信済みなので公開されます。'
      : '送信済みの予想から変更があります。「予想を送り直す」で更新できます。';
  }
  if (sent) {
    return v.partnerPredictionSubmitted
      ? 'あなたも相手も送信済みです。まもなく公開されます。'
      : 'あなたの予想は送信済みです。相手の記入を待っています。公開までは送り直せます。';
  }
  if (v.partnerPredictionSubmitted) return '相手は送信済みです。あなたが送ると公開されます。';
  return 'まだ送信していません。ふたりとも送ると答えが公開されます。';
}

function predictionStatusMarkup(v) {
  const sent = Boolean(v.ownPrediction);
  const edited = sent && (v.deep
    ? v.ownPrediction.stancePrediction !== draft.stancePrediction
    : v.ownPrediction.prediction !== draft.prediction);
  const chip = sent ? `<span class="online-tag you">${edited ? '送信済み・変更あり' : '送信済み'}</span> ` : '';
  return `${chip}${escape(predictionStatusText(v))}`;
}

function predictingScreen(v) {
  const card = cardById(v.questionId);
  const deep = v.deep === true;
  const own = v.ownEntry
    ? `<section class="online-own-note" aria-label="あなたの意見"><p class="online-reason-label">あなたの意見</p>${deep && v.ownEntry.stance ? `<span class="online-tag you">${escape(v.ownEntry.stance)}</span> ` : ''}<p class="couples-entry-text">${escape(v.ownEntry.thought)}</p></section>`
    : '';
  const fields = deep
    ? `<div class="couples-form-block"><p class="online-reason-label">相手の立場の予想</p>${stanceButtons('相手の立場', draft.stancePrediction)}</div>`
    : `<div class="online-reason"><p class="online-reason-label">相手の考えの予想</p><textarea id="couples-prediction" maxlength="200" placeholder="相手はこう考えているはず…">${escape(draft.prediction)}</textarea></div>`;
  shell(`<p class="progress" aria-label="オンラインセッション">相手の予想<span class="online-room-code">ルーム ${escape(session.roomId)}</span></p>${cardMarkup(card, false)}
    <p class="selection-note">ふたりの意見がそろいました。${deep ? '相手の立場を' : '相手の考えを'}予想してみましょう。意見は公開まで隠れています。</p>
    ${own}
    <div class="online-partner-status">${partnerConnectionNote(v)}</div>${fields}
    <div class="selection-actions"><button class="primary-button${v.ownPrediction ? ' is-sent' : ''}" data-action="online-submit-prediction" type="button">${v.ownPrediction ? '予想を送り直す' : '予想を送る'}</button></div>
    <p class="selection-note couples-prediction-status" role="status">${predictionStatusMarkup(v)}</p>`);
  syncSubmitState();
}

function revealedScreen(v) {
  const card = cardById(v.questionId);
  const deep = v.deep === true;
  const prompts = deep ? deepPromptsFor(card) : [];
  const hasDeep = prompts.length > 0;
  const rows = (v.entries ?? []).map(entry => `<li><strong>${escape(entry.name)}</strong>${deep && entry.stance ? `<span class="online-tag ${entry.stance === '賛成' ? 'stance-pro' : 'stance-con'}">${escape(entry.stance)}</span>` : ''}<p class="couples-entry-text">${escape(entry.thought)}</p></li>`).join('');
  const predictions = (v.predictions ?? []).map(entry => {
    const partnerEntry = (v.entries ?? []).find(candidate => candidate.playerId !== entry.playerId);
    const hit = deep && entry.stancePrediction && entry.stancePrediction === partnerEntry?.stance;
    return `<li><strong>${escape(entry.name)}さんの予想</strong>${hit ? '<span class="online-tag hit">的中</span>' : ''}${deep ? `<span class="online-tag offline">予想: ${escape(entry.stancePrediction ?? '')}</span>` : ''}<p class="couples-entry-text">${escape(entry.prediction ?? '')}</p></li>`;
  }).join('');
  const actions = v.you.host
    ? hasDeep
      ? `<button class="primary-button" data-action="online-start-deep" data-total="${prompts.length}" type="button">深い問いへ</button>`
      : '<button class="primary-button" data-action="online-next" type="button">次の問いへ</button>'
    : `<p class="selection-note">${hasDeep ? 'ホストが深い問いへ進みます。' : 'ホストが次を選びます。'}</p>`;
  shell(`<p class="progress" aria-label="オンラインセッション">ふたりの答え<span class="online-room-code">ルーム ${escape(session.roomId)}</span></p>${cardMarkup(card, true)}
    <div class="online-partner-status">${partnerConnectionNote(v)}</div>
    <section class="us-discoveries" aria-labelledby="couples-thoughts-title"><h2 id="couples-thoughts-title">ふたりの考え</h2><ul class="couples-compare">${rows}</ul></section>
    <section class="us-discoveries" aria-labelledby="couples-predictions-title"><h2 id="couples-predictions-title">お互いの予想</h2><ul class="couples-compare">${predictions}</ul></section>
    ${hasDeep ? `<p class="selection-note">このあと、深い問いを${prompts.length}問話します。</p>` : ''}
    <div class="selection-actions">${actions}</div>
    ${v.you.host && !hasDeep ? '<div class="selection-subactions"><button class="text-button" data-action="online-change-type" type="button">問いの種類を変えて選ぶ</button></div>' : ''}`);
  app.querySelector('#question-card')?.focus?.({ preventScroll: true });
}

function deepStatusText(v) {
  const sent = Boolean(v.deepOwnAnswer);
  const edited = sent && v.deepOwnAnswer !== draft.deepAnswer;
  if (sent && edited) {
    return v.deepPartnerSubmitted
      ? '送信済みの答えから変更があります。送り直すと、相手も送信済みなので公開されます。'
      : '送信済みの答えから変更があります。「答えを送り直す」で更新できます。';
  }
  if (sent) {
    return v.deepPartnerSubmitted
      ? 'あなたも相手も送信済みです。まもなく公開されます。'
      : 'あなたの答えは送信済みです。相手の記入を待っています。';
  }
  if (v.deepPartnerSubmitted) return '相手は送信済みです。あなたが送ると公開されます。';
  return 'まだ送信していません。ふたりとも送ると公開されます。';
}

function deepStatusMarkup(v) {
  const sent = Boolean(v.deepOwnAnswer);
  const edited = sent && v.deepOwnAnswer !== draft.deepAnswer;
  const chip = sent ? `<span class="online-tag you">${edited ? '送信済み・変更あり' : '送信済み'}</span> ` : '';
  return `${chip}${escape(deepStatusText(v))}`;
}

function deepWritingScreen(v) {
  const card = cardById(v.questionId);
  const prompts = deepPromptsFor(card);
  const prompt = prompts[v.deepIndex] ?? '';
  const total = v.deepTotal || prompts.length;
  shell(`<p class="progress" aria-label="深い問い">深い問い ${v.deepIndex + 1} / ${total}<span class="online-room-code">ルーム ${escape(session.roomId)}</span></p>
    <section class="online-deep" aria-labelledby="deep-question">
      <p class="online-reason-label">深い問い</p>
      <h1 id="deep-question" class="deep-question-text" tabindex="-1">${discussionQuestionMarkup(prompt)}</h1>
      <div class="online-reason"><p class="online-reason-label">あなたの答え</p><textarea id="couples-deep" maxlength="200" placeholder="この問いについて、あなたはどう考える？">${escape(draft.deepAnswer)}</textarea></div>
      <div class="online-partner-status">${partnerConnectionNote(v)}</div>
      <div class="selection-actions"><button class="primary-button${v.deepOwnAnswer ? ' is-sent' : ''}" data-action="online-submit-deep" type="button">${v.deepOwnAnswer ? '答えを送り直す' : '答えを送る'}</button></div>
      <p class="selection-note couples-deep-status" role="status">${deepStatusMarkup(v)}</p>
    </section>`);
  syncSubmitState();
}

function deepRevealedScreen(v) {
  const card = cardById(v.questionId);
  const prompts = deepPromptsFor(card);
  const prompt = prompts[v.deepIndex] ?? '';
  const total = v.deepTotal || prompts.length;
  const more = v.deepIndex + 1 < total;
  const answers = (v.deepAnswers ?? []).map(answer => `<li><strong>${escape(answer.name)}</strong><p class="couples-entry-text">${escape(answer.answer)}</p></li>`).join('');
  const action = v.you.host
    ? more
      ? '<button class="primary-button" data-action="online-next-deep" type="button">次の深い問いへ</button>'
      : '<button class="primary-button" data-action="online-next" type="button">次の問いへ</button>'
    : `<p class="selection-note">ホストが${more ? '次の深い問いへ' : '次の問いへ'}進みます。</p>`;
  shell(`<p class="progress" aria-label="深い問い">深い問い ${v.deepIndex + 1} / ${total}<span class="online-room-code">ルーム ${escape(session.roomId)}</span></p>
    <h1 class="deep-question-text">${discussionQuestionMarkup(prompt)}</h1>
    <section class="us-discoveries" aria-labelledby="deep-answers-title"><h2 id="deep-answers-title">ふたりの答え</h2><ul class="couples-compare">${answers}</ul></section>
    <div class="selection-actions">${action}</div>`);
  app.querySelector('.deep-question-text')?.focus?.({ preventScroll: true });
}

function recapMarkup(rounds) {
  if (!rounds.length) return '';
  return `<section class="us-discoveries couples-recap-section" aria-labelledby="recap-title"><h2 id="recap-title">今日の問い</h2><ul class="couples-recap">${rounds.map(round => {
    const card = cardById(round.questionId);
    const text = card ? (displayTextForQuestion(card, 'text', displayCopies, copyViewport.matches) ?? card.text) : round.quizPrompt ?? '';
    const prompts = card && round.deep ? deepPromptsFor(card) : [];
    const entries = (round.entries ?? []).map(entry => `<li><strong>${escape(entry.name)}</strong>${round.deep && entry.stance ? `<span class="online-tag ${entry.stance === '賛成' ? 'stance-pro' : 'stance-con'}">${escape(entry.stance)}</span>` : ''}<p class="couples-entry-text">${escape(entry.thought)}</p></li>`).join('');
    const deep = (round.deepAnswers ?? []).map((answers, index) => {
      const prompt = prompts[index];
      if (!prompt || !answers.length) return '';
      return `<div class="recap-deep"><p class="recap-deep-prompt">深い問い：${discussionQuestionMarkup(prompt)}</p><ul class="couples-compare">${answers.map(answer => `<li><strong>${escape(answer.name)}</strong><p class="couples-entry-text">${escape(answer.answer)}</p></li>`).join('')}</ul></div>`;
    }).join('');
    return `<li><p class="recap-question">${escape(text)}</p><ul class="couples-compare">${entries}</ul>${deep}</li>`;
  }).join('')}</ul></section>`;
}

function endedScreen(v) {
  const rounds = v.rounds ?? [];
  const partnerEnded = v.endedBy && v.you && v.endedBy !== v.you.id;
  shell(`<h1 class="page-title">今日はここまで</h1>
    <p class="page-intro">${rounds.length ? `${rounds.length}問、話しました。` : '今日はここまでにしました。'}</p>
    ${partnerEnded ? '<p class="selection-note" role="status">相手が今日はここまでにしました。</p>' : ''}
    ${recapMarkup(rounds)}
    <div class="finish-actions"><button class="primary-button" data-action="online-reset" type="button">最初へ戻る</button></div>`, { canFinish: false });
  app.querySelector('[data-action="online-reset"]')?.focus({ preventScroll: true });
}

function adoptDraft(next) {
  if (next.screen === 'writing') {
    if (draft.questionId !== next.questionId) {
      draft = {
        questionId: next.questionId,
        thought: next.ownEntry?.thought ?? '',
        stance: next.ownEntry?.stance ?? '',
        prediction: '',
        stancePrediction: '',
        deepIndex: -1,
        deepAnswer: '',
      };
    }
    return;
  }
  if (next.screen === 'predicting') {
    if (draft.questionId !== next.questionId || draft.phase !== 'predicting') {
      draft = {
        ...draft,
        questionId: next.questionId,
        prediction: next.ownPrediction?.prediction ?? '',
        stancePrediction: next.ownPrediction?.stancePrediction ?? '',
        phase: 'predicting',
      };
    }
    return;
  }
  if (next.screen === 'deep-writing') {
    if (draft.questionId !== next.questionId || draft.deepIndex !== next.deepIndex) {
      draft = { ...draft, questionId: next.questionId, deepIndex: next.deepIndex, deepAnswer: next.deepOwnAnswer ?? '', phase: 'deep' };
    }
  }
}

function refreshStatus(next) {
  if (next.screen === 'writing') {
    const status = app.querySelector('.couples-writing-status');
    if (status) status.innerHTML = writingStatusMarkup(next);
    const submit = app.querySelector('[data-action="online-submit-entry"]');
    if (submit) {
      submit.textContent = next.ownEntry ? '意見を送り直す' : '意見を送る';
      submit.classList.toggle('is-sent', Boolean(next.ownEntry));
    }
  } else if (next.screen === 'predicting') {
    const status = app.querySelector('.couples-prediction-status');
    if (status) status.innerHTML = predictionStatusMarkup(next);
    const submit = app.querySelector('[data-action="online-submit-prediction"]');
    if (submit) {
      submit.textContent = next.ownPrediction ? '予想を送り直す' : '予想を送る';
      submit.classList.toggle('is-sent', Boolean(next.ownPrediction));
    }
  } else if (next.screen === 'deep-writing') {
    const status = app.querySelector('.couples-deep-status');
    if (status) status.innerHTML = deepStatusMarkup(next);
    const submit = app.querySelector('[data-action="online-submit-deep"]');
    if (submit) {
      submit.textContent = next.deepOwnAnswer ? '答えを送り直す' : '答えを送る';
      submit.classList.toggle('is-sent', Boolean(next.deepOwnAnswer));
    }
  }
  refreshPartnerStatus(next);
  syncSubmitState();
}

function refreshPartnerStatus(next) {
  const partnerStatus = app.querySelector('.online-partner-status');
  if (partnerStatus) partnerStatus.innerHTML = partnerConnectionNote(next);
}

function renderView(next, announce) {
  const sameTurn = view
    && next.screen === view.screen
    && next.questionId === view.questionId
    && (next.deepIndex ?? null) === (view.deepIndex ?? null);
  // A partner submitting must not replace an input during IME composition.
  const keepQuiz = sameTurn && next.screen.startsWith('quiz-') && next.turn === view.turn
    && next.match === view.match && next.ready === view.ready && next.submitted === view.submitted
    && next.guess === view.guess && !notice;
  if (!next.screen.startsWith('quiz-') && !next.quizSelected) {
    closeQuizGuide();
    quiz.reset();
  }
  if (view?.screen === 'quiz-results' && next.screen === 'waiting' && next.you.host) {
    intensity = next.quizSelected ? 'quiz' : 'lite';
    saveSession({ ...session, intensity });
  }
  if (next.screen !== 'waiting') changingGame = false;
  view = next;
  notice = '';
  if (keepQuiz) return refreshPartnerStatus(next);
  adoptDraft(next);
  if (next.screen === 'ended') {
    clearEndFallback();
    ending = false;
    confirmingFinish = false;
    clearSavedState();
  }
  if (sameTurn && ['writing', 'predicting', 'deep-writing'].includes(next.screen)) {
    refreshStatus(next);
    if (announce) announceOnline(announce);
    return;
  }
  const changed = next.screen !== lastScreen;
  lastScreen = next.screen;
  const focusedLength = app.querySelector('[data-quiz="length"]:focus')?.dataset.index;
  render();
  if (focusedLength) app.querySelector(`[data-quiz="length"][data-index="${focusedLength}"]`)?.focus({ preventScroll: true });
  if (announce) announceOnline(announce);
  if (changed) {
    app.querySelector("main")?.classList.add("is-arriving");
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (next.screen.startsWith('quiz-')) app.querySelector('.couples-quiz h1')?.focus({ preventScroll: true });
    else if (next.screen === 'writing') app.querySelector('#couples-thought')?.focus({ preventScroll: true });
    else if (next.screen === 'predicting') app.querySelector('#couples-prediction')?.focus({ preventScroll: true });
    else if (next.screen === 'deep-writing') app.querySelector('#couples-deep')?.focus({ preventScroll: true });
    else if (next.screen === 'deep-revealed') app.querySelector('.deep-question-text')?.focus?.({ preventScroll: true });
    else focusQuestionCard(app.querySelector('#question-card'));
  }
}

// --- 送受信 -----------------------------------------------------------------

function send(msg) {
  socket?.send(msg);
}

function nextQuestionSelection() {
  return chooseSessionQuestions(filterQuestions(questions, { intensity }), 1, new Set(usedIds));
}

function drawQuestion() {
  const selection = nextQuestionSelection();
  if (!selection.questions.length) { notice = '問いのプールが空です。'; render(); return; }
  usedIds = selection.usedIds;
  send({ type: 'set-question', questionId: selection.questions[0].id, deep: intensity === 'deep' });
}

// --- 終了 -------------------------------------------------------------------

function clearSavedState() {
  saveSession(null);
  forgetRoomInUrl();
  onEnd?.();
}

function clearEndFallback() {
  if (endTimer) {
    clearTimeout(endTimer);
    endTimer = null;
  }
}

function startEndFallback(retryQuiz = view?.screen.startsWith('quiz-')) {
  clearEndFallback();
  // A dropped finish message must not leave the partner in a new round.
  // The room ignores a repeated end. Cancel this retry on acknowledgement.
  if (retryQuiz) {
    endTimer = setTimeout(() => {
      if (!ending) return;
      send({ type: 'end' });
      startEndFallback(false);
    }, 1000);
    return;
  }
  endTimer = setTimeout(() => {
    endTimer = null;
    if (!ending) return;
    ending = false;
    view = { ...(view ?? {}), screen: 'ended', questionId: null, endedBy: session?.playerId ?? null, rounds: [] };
    render();
  }, 3000);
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

function rememberRoomInUrl(roomId) {
  const url = new URL(location.href);
  url.searchParams.set('room', roomId);
  history.replaceState(null, '', url);
}

function forgetRoomInUrl() {
  const url = new URL(location.href);
  url.searchParams.delete('room');
  history.replaceState(null, '', url);
}

async function createOrJoin(code, name, turnstileToken = '') {
  try {
    const body = code ? { roomId: code, name, turnstileToken }
      : { kind: 'couples', category: intensity, name, turnstileToken };
    const res = await fetch(`${apiBase}/api/room/${code ? 'join' : 'create'}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    const roomId = code || data.roomId;
    if (!res.ok || !roomId || !data.playerId) {
      notice = data.error === 'bot check failed' ? '確認に失敗しました。もう一度お試しください。'
        : data.error || (code ? '参加に失敗しました。' : 'ルームを作れませんでした。');
      return null;
    }
    return { roomId, playerId: data.playerId, name: name.trim(), intensity };
  } catch {
    notice = 'サーバーに接続できませんでした。通信状態を確認してください。';
    return null;
  }
}

function attachSocket() {
  socket = createOnlineSocket({
    apiBase,
    roomId: session.roomId,
    playerId: session.playerId,
    onMessage: msg => {
      if (msg.type === 'view') renderView(msg.view, msg.announce);
      else if (msg.type === 'error') { notice = msg.message; render(); }
      else if (msg.type === 'room_gone') { forgetRoomInUrl(); stopCouplesOnline(); onStop?.('ルームが見つかりませんでした。', '', true); }
    },
    onStatus: ({ lost }) => {
      if (lost) { notice = '接続が切れています。再接続しています…'; render(); }
      else { notice = ''; render(); }
    },
  });
  socket.connect();
}

function bindInputs() {
  if (!viewportBound) {
    viewportBound = true;
    // Only question cards use alternative copy on mobile. Leave the live
    // quiz form, focus and open recap alone when a device rotates.
    copyViewport.addEventListener('change', () => {
      if (view && !view.quizSelected && !view.screen.startsWith('quiz-')) render();
    });
  }
  if (inputBound) return;
  inputBound = true;
  app.addEventListener('submit', event => {
    if (!active || !event.target.matches('.quiz-custom, .quiz-free')) return;
    event.preventDefault();
    quiz.handle(view, event.target.matches('.quiz-free') ? 'enter' : 'custom');
  });
  app.addEventListener('input', event => {
    if (!active) return;
    if (event.target.matches('.quiz-custom input, .quiz-free input')) return quiz.setInput(event.target);
    if (event.target.id === 'couples-thought') {
      draft.thought = event.target.value;
      const status = app.querySelector('.couples-writing-status');
      if (status && view) status.innerHTML = writingStatusMarkup(view);
      syncSubmitState();
    } else if (event.target.id === 'couples-prediction') {
      draft.prediction = event.target.value;
      const status = app.querySelector('.couples-prediction-status');
      if (status && view) status.innerHTML = predictionStatusMarkup(view);
      syncSubmitState();
    } else if (event.target.id === 'couples-deep') {
      draft.deepAnswer = event.target.value;
      const status = app.querySelector('.couples-deep-status');
      if (status && view) status.innerHTML = deepStatusMarkup(view);
      syncSubmitState();
    }
  });
  app.addEventListener('click', event => {
    if (!active) return;
    const button = event.target.closest('button');
    if (!button || button.disabled || !app.contains(button)) return;
    if (button.dataset.quiz === 'help') return showQuizGuide();
    if (button.dataset.quiz) {
      quiz.handle(view, button.dataset.quiz, Number(button.dataset.index));
      return;
    }
    if (button.dataset.onlineIntensity && changingGame && view.you.host) {
      changingGame = false;
      const wasQuiz = intensity === 'quiz';
      intensity = button.dataset.onlineIntensity;
      if (wasQuiz !== (intensity === 'quiz')) send({ type: 'quiz-select', selected: intensity === 'quiz' });
      if (session) saveSession({ ...session, intensity });
      render();
      app.querySelector('h1')?.focus();
      return;
    }
    if (button.dataset.stance) {
      const group = button.dataset.stance;
      if (group === '自分の立場') draft.stance = button.dataset.value;
      else if (group === '相手の立場') draft.stancePrediction = button.dataset.value;
      app.querySelectorAll(`[data-stance="${group}"]`).forEach(candidate => {
        const selected = candidate === button;
        candidate.setAttribute('aria-pressed', String(selected));
        candidate.classList.toggle('is-selected', selected);
      });
      syncSubmitState();
      return;
    }
    switch (button.dataset.action) {
      case 'online-change-game':
      case 'online-back':
        if (view?.screen !== 'waiting' || !view.you.host) return;
        changingGame = button.dataset.action === 'online-change-game';
        render();
        window.scrollTo(0, 0);
        app.querySelector(changingGame ? 'h1' : '[data-action="online-change-game"]')?.focus();
        return;
      case 'online-draw':
        if (view?.players.length >= 2 && view.you.host) {
          if (intensity === 'quiz') send({ type: 'quiz-start' });
          else drawQuestion();
        }
        return;
      case 'online-submit-entry': {
        if (view?.screen !== 'writing') return;
        const thought = app.querySelector('#couples-thought')?.value.trim() ?? '';
        const stance = view.deep ? app.querySelector('[data-stance="自分の立場"][aria-pressed="true"]')?.dataset.value ?? '' : '';
        send({ type: 'submit-entry', thought, stance });
        return;
      }
      case 'online-submit-prediction': {
        if (view?.screen !== 'predicting') return;
        if (view.deep) {
          const stancePrediction = app.querySelector('[data-stance="相手の立場"][aria-pressed="true"]')?.dataset.value ?? '';
          send({ type: 'submit-prediction', stancePrediction });
        } else {
          const prediction = app.querySelector('#couples-prediction')?.value.trim() ?? '';
          send({ type: 'submit-prediction', prediction });
        }
        return;
      }
      case 'online-start-deep': {
        if (view?.screen !== 'revealed' || !view.you.host) return;
        send({ type: 'start-deep', total: Number(button.dataset.total) || 0 });
        return;
      }
      case 'online-submit-deep': {
        if (view?.screen !== 'deep-writing') return;
        const answer = app.querySelector('#couples-deep')?.value.trim() ?? '';
        send({ type: 'submit-deep', answer });
        return;
      }
      case 'online-next-deep':
        if (view?.screen === 'deep-revealed' && view.you.host) send({ type: 'next-deep' });
        return;
      case 'online-next': {
        const selection = nextQuestionSelection();
        if (!selection.questions.length) { notice = '問いのプールが空です。'; render(); return; }
        usedIds = selection.usedIds;
        send({ type: 'next', questionId: selection.questions[0].id, deep: intensity === 'deep' });
        return;
      }
      case 'online-change-type':
        send({ type: 'next' });
        return;
      case 'online-finish':
        confirmingFinish = true;
        render();
        return;
      case 'online-cancel-finish':
        confirmingFinish = false;
        render();
        app.querySelector('[data-action="online-finish"]')?.focus();
        return;
      case 'online-confirm-finish':
        confirmingFinish = false;
        ending = true;
        clearSavedState();
        send({ type: 'end' });
        startEndFallback();
        render();
        return;
      case 'online-reset':
        stopCouplesOnline();
        onStop?.('', '', true, true);
        return;
      default:
        return;
    }
  });
}

function syncSubmitState() {
  if (!view) return;
  if (view.screen === 'writing') {
    const thought = app.querySelector('#couples-thought')?.value.trim() ?? '';
    const button = app.querySelector('[data-action="online-submit-entry"]');
    if (!button) return;
    if (view.deep) {
      const stance = app.querySelector('[data-stance="自分の立場"][aria-pressed="true"]')?.dataset.value ?? '';
      button.disabled = !(stance && thought);
    } else {
      button.disabled = !thought;
    }
    return;
  }
  if (view.screen === 'predicting') {
    const button = app.querySelector('[data-action="online-submit-prediction"]');
    if (!button) return;
    if (view.deep) {
      const stance = app.querySelector('[data-stance="相手の立場"][aria-pressed="true"]')?.dataset.value ?? '';
      button.disabled = !stance;
    } else {
      const prediction = app.querySelector('#couples-prediction')?.value.trim() ?? '';
      button.disabled = !prediction;
    }
    return;
  }
  if (view.screen === 'deep-writing') {
    const button = app.querySelector('[data-action="online-submit-deep"]');
    if (button) button.disabled = !(app.querySelector('#couples-deep')?.value.trim() ?? '');
  }
}

// --- 公開API(app.jsから使う) ----------------------------------------------

// オンラインセッションを開始する。code が空ならホストとして部屋を作り、
// 入力されていればその部屋に参加する。questions/copies/intensity は選択UIの状態。
export async function startCouplesOnline({ code = '', name, questions: pool, copies, selectedIntensity = 'lite', quizPreviewed = false, appElement, onStopped, onEnded, turnstileToken = '' }) {
  onStop = onStopped ?? null;
  onEnd = onEnded ?? null;
  app = appElement;
  questions = pool;
  displayCopies = copies;
  intensity = code ? 'lite' : selectedIntensity;
  usedIds = [];
  lastScreen = null;
  changingGame = false;
  notice = '';
  view = null;
  active = true;
  confirmingFinish = false;
  ending = false;
  clearEndFallback();
  bindInputs();
  shell('<h1 class="page-title">ルームに接続しています。</h1>', { canFinish: false });
  session = await createOrJoin(code, name, turnstileToken);
  if (!session) {
    const err = notice;
    active = false;
    notice = '';
    onStop?.(err);
    return false;
  }
  const previous = readSavedSession();
  const sameSeat = previous?.roomId === session.roomId && previous.playerId === session.playerId;
  if (sameSeat && ['lite', 'deep', 'quiz'].includes(previous.intensity)) {
    intensity = previous.intensity;
    session.intensity = intensity;
  }
  if (quizPreviewed || (sameSeat && previous.quizGuideShown)) session.quizGuideShown = true;
  saveSession(session);
  rememberRoomInUrl(session.roomId);
  view = await fetchOnlineView({ apiBase, roomId: session.roomId, playerId: session.playerId });
  if (!view) {
    stopCouplesOnline();
    onStop?.('ルームに接続できませんでした。');
    return false;
  }
  if (view.you.host && view.quizSelected) intensity = 'quiz';
  attachSocket();
  render();
  return true;
}

// 再読み込み時の復帰: 保存済みセッションがあれば同じ座席に戻る。
export async function resumeCouplesOnline({ questions: pool, copies, selectedIntensity = 'lite', appElement, onStopped, onEnded }) {
  onStop = onStopped ?? null;
  onEnd = onEnded ?? null;
  const saved = readSavedSession();
  if (!saved?.roomId || !saved?.playerId || saved.roomId !== new URL(location.href).searchParams.get('room')) return false;
  app = appElement;
  questions = pool;
  displayCopies = copies;
  intensity = saved.intensity ?? selectedIntensity;
  usedIds = [];
  lastScreen = null;
  changingGame = false;
  notice = '';
  view = null;
  active = true;
  confirmingFinish = false;
  ending = false;
  clearEndFallback();
  session = saved;
  rememberRoomInUrl(saved.roomId);
  bindInputs();
  shell('<h1 class="page-title">ルームに接続しています。</h1>', { canFinish: false });
  view = await fetchOnlineView({ apiBase, roomId: saved.roomId, playerId: saved.playerId });
  if (!view) {
    active = false;
    session = null;
    saveSession(null);
    return false;
  }
  adoptDraft(view);
  if (view.you.host && view.quizSelected) intensity = 'quiz';
  attachSocket();
  render();
  return true;
}

export function stopCouplesOnline() {
  closeQuizGuide();
  quiz.reset();
  const roomId = session?.roomId ?? '';
  socket?.close();
  socket = null;
  session = null;
  view = null;
  active = false;
  notice = '';
  lastScreen = null;
  changingGame = false;
  confirmingFinish = false;
  ending = false;
  clearEndFallback();
  draft = { questionId: null, thought: '', stance: '', prediction: '', stancePrediction: '', deepIndex: -1, deepAnswer: '' };
  saveSession(null);
  return roomId;
}

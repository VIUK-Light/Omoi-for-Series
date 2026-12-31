import { confirmAction, closeActionConfirm } from './action-confirm.mjs?v=1';
import { feedbackButton, reportButton } from './question-report.mjs?v=feedback-6';
import { showChoiceGuide } from './choice-guide.mjs?v=2';
// Couplesオンライン: ふたり専用セッションのクライアント。shared/app.js の選択UIで
// 「Omoi Live」で入室すると、ここへ委譲される。流れは 質問 → 意見 → 相手の予想 →
// 公開 → (Deepなら)深い問いを1問ずつ → 次の問いへ。意見と予想は公開まで隠れる。
// Lite・Deepの問いは端末側で取得し、ふたりクイズのお題と選択肢はルームから受け取る。
import { closeQuizGuide, openQuizGuide, quizHelp } from './couples-quiz-guide.mjs?v=4';
import { mountRoomInvite } from './room-invite.mjs?v=invite-3';
import { couplesPage, couplesWordmark, gameHeading, gameMenu } from '../couples/menu.mjs?v=filter-3';
import { requestSeat, RoomRequestError } from './room-request.mjs?v=live-wire-1';
import { couplesPool, topicFilterButton, excludesSexualTopics } from '../couples/topic-filter.mjs?v=series-6';
import { createQuizUI } from './couples-quiz.mjs?v=feedback-6';
import { questionCardMarkup, focusQuestionCard } from './question-card.mjs?v=topics-2';
import { displayTextForQuestion, MOBILE_COPY_QUERY } from './display-copy.mjs';
import { consultationMarkup, consultationStatus, stanceMarkup } from '../couples/consultation.mjs?v=series-8';
import { discussionQuestionMarkup } from './display-copy/discussion.mjs?v=topics-2';
import { chooseSessionQuestions, discussionPromptsForQuestion, COUPLES_SHARED_DISCUSSION_OPENING } from './question-engine.mjs?v=topics-1';
import { createOnlineSocket, fetchOnlineView, LiveVersionError } from './online-socket.mjs?v=live-wire-1';
import { liveApiBase } from './live-api.mjs?v=series-6';

const SESSION_KEY = 'omoi-for-couples:online:v1';
const MAX_DEEP_QUESTIONS = 3;
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const escapeHtml = escape;
const quiz = createQuizUI({ escape, send, render });

const apiBase = liveApiBase();

let app = null;
let socket = null;
let guestGuide;
let session = null; // { apiBase, roomId, playerId, seatToken, name, intensity, quizGuideShown? }
let view = null;
let questions = []; // 選択対象のプール(app.jsが選択UIで絞り込んだもの)
let displayCopies = {};
let intensity = 'lite';
let usedIds = [];
let copyViewport = window.matchMedia(MOBILE_COPY_QUERY);
let lastScreen = null;
let notice = '';
let draft = {};
let panel = {}; // Local reading, review and prediction editing never advance the other seat.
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

function shell(content, { canFinish = true, consultation = false } = {}) {
  const template = document.createElement('template');
  template.innerHTML = `<div class="site-shell${consultation ? ' live-consultation' : ''}">${header({ canFinish })}<main class="content-column selection-content">${content}${notices()}</main></div>`;
  app.replaceChildren(template.content);
}
function header({ canFinish = true } = {}) {
  const playingQuiz = canFinish && view?.screen.startsWith('quiz-');
  const help = playingQuiz ? '<button class="text-button" data-quiz="help" type="button" aria-haspopup="dialog">遊び方</button>' : '';
  const finish = canFinish ? `<button class="text-button" data-action="online-finish" type="button">${playingQuiz ? '終了' : '今日はここまで<span class="finish-suffix">にする</span>'}</button>` : '';
  return `<header class="site-header">${couplesWordmark({ live: true })}<span class="header-actions">${help}${finish}</span></header>`;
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
  if (ending) return shell('<h1 class="page-title">終了を確認中</h1><p class="page-intro" role="status">ルームの終了を確認しています。通信が切れた場合は再接続して自動で再試行します。</p>', { canFinish: false });
  if (!view) return shell('<h1 class="page-title">ルームに接続しています。</h1>', { canFinish: false });
  if (confirmingFinish) return finishWarningScreen();
  if (view.screen.startsWith('quiz-')) {
    const report = view.followUp ? reportButton(view.quizId, 'follow-up', view.followUp)
      : reportButton(view.quizId, 'main', view.prompt);
    shell(quiz.markup(view) + report + `<div class="online-partner-status">${partnerConnectionNote(view)}</div>`);
    if (view.screen === 'quiz-ready' && !view.ready) showQuizGuide({ automatic: true });
    return;
  }
  if (view.deep && ['writing', 'predicting', 'revealed', 'deep-writing', 'deep-revealed'].includes(view.screen)) {
    const card = cardById(view.questionId);
    const text = card && displayTextForQuestion(card, 'text', displayCopies, copyViewport.matches);
    const content = consultationMarkup(view, draft, panel, text, deepPromptsFor(card));
    shell(`<div class="online-partner-status">${partnerConnectionNote(view)}</div>${content}`, { consultation: true });
    syncSubmitState();
    return;
  }
  switch (view.screen) {
    case 'waiting': return waitingScreen(view);
    case 'writing': return writingScreen(view);
    case 'predicting': return predictingScreen(view);
    case 'revealed': return revealedScreen(view);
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
  const change = host ? '<button type="button" class="couples-link" data-action="online-change-game">選び直す</button>' : '';
  const selected = v.settings?.intensity ?? (v.quizSelected ? 'quiz' : intensity);
  const filter = selected !== 'deep' ? '' : host ? topicFilterButton(v.settings?.exclude)
    : `<p class="selection-note" role="status">追加の問いあり・${v.settings.exclude ? '性的な話題を除外します' : '性的な話題を含みます'}</p>`;
  const mode = '<p class="couples-mode">Omoi Live</p>';
  const options = { action: 'online-finish', label: '退出', live: true };
  if (waiting) {
    app.innerHTML = couplesPage('waiting', `
      <p class="couples-wait" role="status">相手の参加を待っています</p>
      ${notices()}${quizSettings(v)}${filter}${change}
    `, {
      ...options,
      heading: `${gameHeading(intensity, { waiting: true })}${mode}${code}<div data-room-invite></div>`,
    });
    mountRoomInvite(app, session.roomId, { path: 'invite/', title: 'Omoi for Couples｜ルームへの招待' });
  } else {
    const heading = gameHeading(selected);
    const confirmed = v.settings?.confirmed;
    const disabled = !partner?.online || (!v.quizSelected && !confirmed);
    const start = host
      ? `<div class="selection-actions"><button class="primary-button" data-action="online-draw" type="button" ${disabled ? 'disabled' : ''}>${selected === 'quiz' ? 'ふたりでクイズへ' : '問いを選ぶ'}</button></div>
         ${!v.quizSelected && !confirmed ? '<p class="selection-note" role="status">相手が設定を確認するまでお待ちください。</p>' : ''}`
      : v.quizSelected ? '<p class="selection-note">ホストが選ぶまでお待ちください。</p>'
      : `<div class="selection-actions"><button class="${confirmed ? 'secondary' : 'primary'}-button" type="button" data-action="online-confirm-settings">${confirmed ? '準備を取り消す' : 'この設定で遊ぶ'}</button></div>`;
    app.innerHTML = couplesPage('setup', `
      ${partner?.online ? '<p class="page-intro" role="status">ふたりそろいました。</p>' : ''}
      <ul class="couples-players">
        <li><span>${escape(v.you.name)}</span><span class="online-tag you">あなた</span>${host ? '<span class="online-tag host">ホスト</span>' : ''}</li>
        ${partner ? `<li><span>${escape(partner.name)}</span>${partner.online ? '' : '<span class="online-tag offline">未接続</span>'}</li>` : ''}
      </ul>
      ${partnerConnectionNote(v)}${notices()}${quizSettings(v)}${filter}${start}${change}
    `, { ...options, heading: heading + mode + code });
  }
  // The guest learns which game was selected only after joining the room.
  if (!host && !v.quizSelected && !v.settings?.confirmed && session.guidedGame !== selected) {
    session.guidedGame = selected;
    saveSession(session);
    guestGuide = showChoiceGuide(selected, { live: true });
  }
  if (v.quizSelected && !document.querySelector('.choice-guide[open]')) showQuizGuide({ automatic: true });
}

function cardMarkup(card, revealed) {
  if (!card) return '';
  const text = displayTextForQuestion(card, 'text', displayCopies, copyViewport.matches);
  const followUp = displayTextForQuestion(card, 'followUp', displayCopies, copyViewport.matches) ?? discussionPromptsForQuestion(card, 'couples')[0];
  const report = reportButton(card.id, revealed ? 'follow-up' : 'main', revealed ? followUp : text);
  return `<div class="card-stage">${report}<div class="online-card-holder">${questionCardMarkup({
    id: card.id,
    target: 'Couples',
    text,
    followUp,
    textFormat: card.textFormat,
    revealed,
  })}</div></div>`;
}

function partnerConnectionNote(v) {
  const partner = partnerOf(v);
  if (!partner || partner.online) return '';
  return `<p class="selection-note online-resume-note" role="status">相手の接続が切れています。相手に、遊んでいたタブで再読み込みしてもらってください。</p>`;
}

function writingStatusText(v) {
  const sent = Boolean(v.ownEntry);
  const edited = sent && v.ownEntry.thought !== draft.thought.trim();
  if (sent && edited) {
    return v.partnerSubmitted
      ? '送信済みの意見から変更があります。送り直すと、相手も送信済みなので予想の画面へ進みます。'
      : '送信済みの意見から変更があります。相手が意見を送るまでに「意見を送り直す」で更新してください。';
  }
  if (sent) {
    return v.partnerSubmitted
      ? 'あなたも相手も送信済みです。まもなく予想の画面へ進みます。'
      : 'あなたの意見は送信済みです。相手が意見を送るまで変更できます。';
  }
  if (v.partnerSubmitted) return '相手は送信済みです。あなたが送ると予想の画面へ進みます。';
  return 'まだ送信していません。相手が意見を送るまで変更できます。';
}

function writingStatusMarkup(v) {
  const sent = Boolean(v.ownEntry);
  const edited = sent && v.ownEntry.thought !== draft.thought.trim();
  const chip = sent ? `<span class="online-tag you">${edited ? '送信済み・変更あり' : '送信済み'}</span> ` : '';
  return `${chip}${escape(writingStatusText(v))}`;
}

function writingScreen(v) {
  const card = cardById(v.questionId);
  shell(`${cardMarkup(card, false)}
    <div class="online-partner-status">${partnerConnectionNote(v)}</div>
    <div class="online-reason"><label for="couples-thought" class="online-reason-label">あなたの意見</label><textarea id="couples-thought" maxlength="200" placeholder="この問いについて、あなたはどう思っている？">${escape(draft.thought)}</textarea></div>
    <div class="selection-actions"><button class="primary-button${v.ownEntry ? ' is-sent' : ''}" data-action="online-submit-entry" type="button">${v.ownEntry ? '意見を送り直す' : '意見を送る'}</button></div>
    <p class="selection-note couples-writing-status" role="status">${writingStatusMarkup(v)}</p>
    <button type="button" class="text-button" data-action="online-skip-consultation" aria-haspopup="dialog">この問いを飛ばす</button>`);
  syncSubmitState();
}

function predictionStatusText(v) {
  const sent = Boolean(v.ownPrediction);
  const edited = sent && v.ownPrediction.prediction !== draft.prediction.trim();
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
  return 'まだ送信していません。';
}

function predictionStatusMarkup(v) {
  const sent = Boolean(v.ownPrediction);
  const edited = sent && v.ownPrediction.prediction !== draft.prediction.trim();
  const chip = sent ? `<span class="online-tag you">${edited ? '送信済み・変更あり' : '送信済み'}</span> ` : '';
  return `${chip}${escape(predictionStatusText(v))}`;
}

function predictingScreen(v) {
  const card = cardById(v.questionId);
  const own = v.ownEntry
    ? `<section class="online-own-note" aria-label="あなたの意見"><p class="online-reason-label">あなたの意見</p><p class="couples-entry-text">${escape(v.ownEntry.thought)}</p></section>`
    : '';
  const fields = `<div class="online-reason"><label for="couples-prediction" class="online-reason-label">相手の考えの予想</label><textarea id="couples-prediction" maxlength="200" placeholder="相手はこう考えているはず…">${escape(draft.prediction)}</textarea></div>`;
  shell(`${cardMarkup(card, false)}
    <p class="selection-note">ふたりの意見がそろいました。相手の考えを予想してみましょう。下の意見で確定しました。未送信の変更は反映されません。ふたりが予想を送るまで相手には見えません。</p>
    ${own}
    <div class="online-partner-status">${partnerConnectionNote(v)}</div>${fields}
    <div class="selection-actions"><button class="primary-button${v.ownPrediction ? ' is-sent' : ''}" data-action="online-submit-prediction" type="button">${v.ownPrediction ? '予想を送り直す' : '予想を送る'}</button></div>
    <p class="selection-note couples-prediction-status" role="status">${predictionStatusMarkup(v)}</p>
    <button type="button" class="text-button" data-action="online-skip-consultation" aria-haspopup="dialog">この問いを飛ばす</button>`);
  syncSubmitState();
}

function revealedScreen(v) {
  const card = cardById(v.questionId);
  const rows = (v.entries ?? []).map(entry => `<li><strong>${escape(entry.name)}</strong><p class="couples-entry-text">${escape(entry.thought)}</p></li>`).join('');
  const predictions = (v.predictions ?? []).map(entry => `<li><strong>${escape(entry.name)}さんの予想</strong><p class="couples-entry-text">${escape(entry.prediction ?? '')}</p></li>`).join('');
  const actions = v.you.host
    ? '<button class="primary-button" data-action="online-next" type="button">次の問いへ</button>'
    : '<p class="selection-note">ホストが次を選びます。</p>';
  shell(`${cardMarkup(card, true)}
    <div class="online-partner-status">${partnerConnectionNote(v)}</div>
    <section class="us-discoveries" aria-labelledby="couples-thoughts-title"><h2 id="couples-thoughts-title" tabindex="-1">ふたりの考え</h2><ul class="couples-compare">${rows}</ul></section>
    <section class="us-discoveries" aria-labelledby="couples-predictions-title"><h2 id="couples-predictions-title">お互いの予想</h2><ul class="couples-compare">${predictions}</ul></section>
    <div class="selection-actions">${actions}</div>
    ${v.you.host ? '<div class="selection-subactions"><button class="text-button" data-action="online-change-type" type="button">問いの種類を変えて選ぶ</button></div>' : ''}`);
}

function openConsultationPanel(changes) {
  Object.assign(panel, changes);
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
  app.querySelector('main h1')?.focus({ preventScroll: true });
}

function recapMarkup(rounds) {
  if (!rounds.length) return '';
  return `<section class="us-discoveries couples-recap-section" aria-labelledby="recap-title"><h2 id="recap-title">今日の問い</h2><ul class="couples-recap">${rounds.map(round => {
    const card = cardById(round.questionId);
    const text = card ? (displayTextForQuestion(card, 'text', displayCopies, copyViewport.matches) ?? card.text) : round.quizPrompt ?? '';
    const prompts = card && round.deep ? deepPromptsFor(card) : [];
    const entries = (round.entries ?? []).map(entry => {
      const stance = round.deep ? stanceMarkup(entry.stance) : '';
      return `<li><strong>${escape(entry.name)}${stance}</strong><p class="couples-entry-text">${escape(entry.thought)}</p></li>`;
    }).join('');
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
    ${feedbackButton}
    ${recapMarkup(rounds)}
    <div class="finish-actions"><button class="primary-button" data-action="online-reset" type="button">最初へ戻る</button></div>`, { canFinish: false });
  app.querySelector('[data-action="online-reset"]')?.focus({ preventScroll: true });
}

function adoptDraft(next) {
  panel = { reading: next.deep && next.screen === 'writing' && !next.ownEntry };
  draft = {
    thought: next.ownEntry?.thought ?? '',
    stance: next.ownEntry?.stance ?? '',
    prediction: next.ownPrediction?.prediction ?? '',
    stancePrediction: next.ownPrediction?.stancePrediction ?? '',
    deepAnswer: next.deepOwnAnswer ?? '',
  };
}

function refreshStatus(next) {
  if (next.screen === 'writing') {
    const status = app.querySelector('.couples-writing-status');
    if (status && !next.deep) status.innerHTML = writingStatusMarkup(next);
    const submit = app.querySelector('[data-action="online-submit-entry"]');
    if (submit) {
      submit.textContent = next.ownEntry ? '意見を送り直す' : '意見を送る';
      submit.classList.toggle('is-sent', Boolean(next.ownEntry));
    }
  } else if (next.screen === 'predicting') {
    const status = app.querySelector('.couples-prediction-status');
    if (status && !next.deep) status.innerHTML = predictionStatusMarkup(next);
    const submit = app.querySelector('[data-action="online-submit-prediction"]');
    if (submit) {
      submit.textContent = next.ownPrediction ? '予想を送り直す' : '予想を送る';
      submit.classList.toggle('is-sent', Boolean(next.ownPrediction));
    }
  } else if (next.screen === 'deep-writing') {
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
  if (ending && next.screen !== 'ended') return send({ type: 'end' });
  if (next.screen !== 'waiting' || next.quizSelected || next.settings?.intensity !== session.guidedGame) {
    guestGuide?.close();
    guestGuide = null;
  }
  if (next.settings) {
    intensity = next.settings.intensity;
    Object.assign(session, { exclude: next.settings.exclude, intensity });
    saveSession(session);
  }
  const sameTurn = view
    && next.round === view.round && next.screen === view.screen
    && next.questionId === view.questionId
    && (next.deepIndex ?? null) === (view.deepIndex ?? null);
  // A pending skip belongs to the screen and round where it was requested.
  if (!sameTurn || !next.canSkip) closeActionConfirm();
  // A partner submitting must not replace an input during IME composition.
  const keepQuiz = sameTurn && next.screen.startsWith('quiz-') && next.turn === view.turn
    && next.match === view.match && next.ready === view.ready && next.submitted === view.submitted
    && next.guess === view.guess && !notice;
  if (!next.screen.startsWith('quiz-') && !next.quizSelected) {
    closeQuizGuide();
    quiz.reset();
  }
  if (!next.settings && view?.screen === 'quiz-results' && next.screen === 'waiting' && next.you.host) {
    intensity = next.quizSelected ? 'quiz' : 'lite';
    saveSession({ ...session, intensity });
  }
  if (next.screen !== 'waiting') changingGame = false;
  const predictionSent = sameTurn && next.deep && next.screen === 'predicting'
    && next.ownPrediction && next.ownPrediction.stancePrediction !== view.ownPrediction?.stancePrediction;
  // Retain the already published pair when connected to an older room worker.
  if (next.screen.startsWith('deep-') && !next.entries && view?.entries && next.questionId === view.questionId) {
    next = { ...next, entries: view.entries, predictions: view.predictions };
  }
  view = next;
  notice = '';
  if (keepQuiz) return refreshPartnerStatus(next);
  if (!sameTurn) adoptDraft(next);
  if (predictionSent) panel.editingPrediction = false;
  if (next.screen === 'ended') {
    clearEndRetry();
    ending = false;
    confirmingFinish = false;
    clearSavedState();
  }
  if (sameTurn && !predictionSent && ['writing', 'predicting', 'deep-writing'].includes(next.screen)) {
    refreshStatus(next);
    if (announce) announceOnline(announce);
    return;
  }
  const changed = !sameTurn || next.screen !== lastScreen || predictionSent;
  lastScreen = next.screen;
  const focusedLength = app.querySelector('[data-quiz="length"]:focus')?.dataset.index;
  render();
  if (focusedLength) app.querySelector(`[data-quiz="length"][data-index="${focusedLength}"]`)?.focus({ preventScroll: true });
  if (announce) announceOnline(announce);
  if (changed) {
    app.querySelector("main")?.classList.add("is-arriving");
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (next.screen.startsWith('quiz-')) app.querySelector('.couples-quiz h1')?.focus({ preventScroll: true });
    else if (next.deep) app.querySelector('main h1')?.focus({ preventScroll: true });
    else if (next.screen === 'writing') app.querySelector('#couples-thought')?.focus({ preventScroll: true });
    else if (next.screen === 'predicting') app.querySelector('#couples-prediction')?.focus({ preventScroll: true });
    else if (next.screen === 'revealed') app.querySelector('#couples-thoughts-title')?.focus({ preventScroll: true });
    else focusQuestionCard(app.querySelector('#question-card'));
  }
}

// --- 送受信 -----------------------------------------------------------------

function send(msg) {
  if (view?.questionId && msg.type !== 'end') {
    socket?.send({ ...msg, forQuestion: view.questionId, round: view.round });
  } else socket?.send(msg);
}

function drawQuestion(type = 'set-question') {
  const exclude = view.settings?.exclude ?? session.exclude;
  let pool = couplesPool(questions, intensity, exclude);
  // Letters are appended. Older Workers know only the first 32 (20 filtered).
  if (intensity === 'deep') pool = pool.slice(0, view.consultationCount ?? (exclude ? 20 : 32));
  const seen = new Set(usedIds);
  // On rejoin or a skip the current card may not be in the browser's history.
  if (view?.questionId) seen.add(view.questionId);
  const selection = chooseSessionQuestions(pool, 1, seen);
  if (!selection.questions.length) { notice = '問いのプールが空です。'; render(); return; }
  usedIds = selection.usedIds;
  const questionId = selection.questions[0].id;
  const message = { type, questionId, deep: intensity === 'deep', version: view.settings?.version };
  send(message);
}

// --- 終了 -------------------------------------------------------------------

function clearSavedState() {
  saveSession(null);
  forgetRoomInUrl();
  onEnd?.();
}

function clearEndRetry() {
  if (endTimer) {
    clearTimeout(endTimer);
    endTimer = null;
  }
}

function requestEnd() {
  clearEndRetry();
  if (!ending) return;
  send({ type: 'end' });
  endTimer = setTimeout(requestEnd, 3000);
}

// --- 開始・終了 -------------------------------------------------------------

function saveSession(next) {
  try {
    if (next) sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch { /* セッションはこのタブのメモリには残る。 */ }
}

export function hasCouplesSeat(roomId) { return Boolean(readSavedSession(roomId)); }

function readSavedSession(roomId) {
  if (!roomId) return null;
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (saved?.apiBase === apiBase && saved.roomId === roomId && saved.playerId && saved.seatToken && typeof saved.name === 'string') return saved;
  } catch { /* Storage is optional. */ }
  return null;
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
    const body = code ? { kind: 'couples', roomId: code, name, turnstileToken }
      : { kind: 'couples', category: intensity, exclude: excludesSexualTopics(), name, turnstileToken };
    const { res, data } = await requestSeat(app.querySelector('main'), apiBase, body);
    const roomId = code || data.roomId;
    if (!res.ok || !roomId || !data.playerId || !data.seatToken) {
      notice = data.error === 'bot check failed' ? '確認に失敗しました。もう一度お試しください。'
        : data.error || (code ? '参加に失敗しました。' : 'ルームを作れませんでした。');
      return null;
    }
    return { apiBase, roomId, playerId: data.playerId, seatToken: data.seatToken, name: name.trim(), intensity };
  } catch (error) {
    notice = error instanceof RoomRequestError ? error.message : 'サーバーに接続できませんでした。通信状態を確認してください。';
    return null;
  }
}

function attachSocket() {
  socket = createOnlineSocket({
    apiBase,
    roomId: session.roomId,
    playerId: session.playerId,
    seatToken: session.seatToken,
    onMessage: msg => {
      if (msg.type === 'view') renderView(msg.view, msg.announce);
      else if (msg.type === 'error') { notice = msg.message; render(); }
      else if (msg.type === 'room_gone') { forgetRoomInUrl(); stopCouplesOnline(); onStop?.(msg.message || 'ルームが見つかりませんでした。', '', true); }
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
    if (event.target.matches('[data-stance]')) {
      if (view.screen === 'writing') draft.stance = event.target.value;
      else if (view.screen === 'predicting') draft.stancePrediction = event.target.value;
      syncSubmitState();
    } else if (event.target.id === 'couples-thought') {
      draft.thought = event.target.value;
      const status = app.querySelector('.couples-writing-status');
      if (status && view && !view.deep) status.innerHTML = writingStatusMarkup(view);
      syncSubmitState();
    } else if (event.target.id === 'couples-prediction') {
      draft.prediction = event.target.value;
      const status = app.querySelector('.couples-prediction-status');
      if (status && view) status.innerHTML = predictionStatusMarkup(view);
      syncSubmitState();
    } else if (event.target.id === 'couples-deep') {
      draft.deepAnswer = event.target.value;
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
      intensity = button.dataset.onlineIntensity;
      showChoiceGuide(intensity);
      if (intensity === 'quiz') {
        document.querySelector('.choice-guide[open]')?.addEventListener('close', () => {
          if (view?.screen === 'waiting' && view.quizSelected) showQuizGuide({ automatic: true });
        }, { once: true });
      }
      send({ type: 'settings', intensity, exclude: excludesSexualTopics() });
      if (session) saveSession({ ...session, intensity });
      render();
      app.querySelector('h1')?.focus();
      return;
    }
    switch (button.dataset.action) {
      case 'online-read-letter': return openConsultationPanel({ reading: true });
      case 'online-answer-letter': return openConsultationPanel({ reading: false });
      case 'online-review-opinions': return openConsultationPanel({ reviewing: true });
      case 'online-return-to-discussion': return openConsultationPanel({ reviewing: false });
      case 'online-edit-prediction': return openConsultationPanel({ editingPrediction: true });
      case 'online-change-game':
      case 'online-back':
        if (view?.screen !== 'waiting' || !view.you.host) return;
        changingGame = button.dataset.action === 'online-change-game';
        render();
        window.scrollTo(0, 0);
        app.querySelector(changingGame ? 'h1' : '[data-action="online-change-game"]')?.focus();
        return;
      case 'toggle-topic-filter':
        send({ type: 'settings', intensity, exclude: excludesSexualTopics() });
        return;
      case 'online-confirm-settings':
        send({ type: 'confirm-settings', version: view.settings.version, ready: !view.settings.confirmed });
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
        const stance = view.deep ? draft.stance : '';
        send({ type: 'submit-entry', thought, stance });
        return;
      }
      case 'online-submit-prediction': {
        if (view?.screen !== 'predicting') return;
        if (view.deep) {
          if (view.ownPrediction?.stancePrediction === draft.stancePrediction) {
            return openConsultationPanel({ editingPrediction: false });
          }
          send({ type: 'submit-prediction', stancePrediction: draft.stancePrediction });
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
      case 'online-skip-consultation':
        if (!view?.canSkip) return;
        return confirmAction({
          title: view.deep ? 'この相談を飛ばしますか？' : 'この質問を飛ばしますか？',
          description: 'ふたりとも次に進みます。今の回答は振り返りに残りません。',
          confirmLabel: '飛ばす',
          onConfirm: () => send({ type: 'skip-consultation' }),
        });
      case 'online-next':
        if (view?.you.host) drawQuestion('next');
        return;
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
        saveSession({ ...session, ending: true });
        requestEnd();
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
  const submit = app.querySelector('[data-action^="online-submit-"]');
  if (!submit) return;
  const area = app.querySelector('textarea');
  const missingStance = view.deep && (
    (view.screen === 'writing' && !draft.stance) ||
    (view.screen === 'predicting' && !draft.stancePrediction)
  );
  submit.disabled = Boolean(missingStance || (area && !area.value.trim()));
  if (view.deep) {
    const count = app.querySelector('.consultation-count');
    if (count && area) count.textContent = `${area.value.length} / ${area.maxLength}`;
    const status = app.querySelector('.consultation-status');
    const message = consultationStatus(view, draft);
    if (status && status.textContent !== message) status.textContent = message;
  }
}

// --- 公開API(app.jsから使う) ----------------------------------------------

// オンラインセッションを開始する。code が空ならホストとして部屋を作り、
// 入力されていればその部屋に参加する。questions/copies/intensity は選択UIの状態。
export async function startCouplesOnline({ code = '', name, questions: pool, copies, selectedIntensity = 'lite', quizPreviewed = false, appElement, onStopped, onEnded, turnstileToken = '' }, saved = readSavedSession(code)) {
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
  clearEndRetry();
  bindInputs();
  shell('<h1 class="page-title">ルームに接続しています。</h1>', { canFinish: false });
  // A manual return in the original tab uses the same private seat as a reload.
  session = saved?.name === name.trim() ? saved : await createOrJoin(code, name, turnstileToken);
  if (!session) {
    const err = notice;
    active = false;
    notice = '';
    onStop?.(err);
    return false;
  }
  intensity = session.intensity ?? intensity;
  ending = session.ending === true;
  if (quizPreviewed) session.quizGuideShown = true;
  saveSession(session);
  rememberRoomInUrl(session.roomId);
  try {
    view = await fetchOnlineView({ apiBase, roomId: session.roomId, seatToken: session.seatToken });
  } catch (error) {
    if (error instanceof LiveVersionError) {
      forgetRoomInUrl();
      stopCouplesOnline();
      onStop?.(error.message, '', true);
      return true;
    }
    // A temporary HTTP failure must not discard the only credential for this seat.
    attachSocket();
    if (ending) { requestEnd(); render(); }
    return true;
  }
  if (!view) {
    forgetRoomInUrl();
    stopCouplesOnline();
    onStop?.('前のルームに戻れませんでした。新しい部屋を作ってください。', '', true);
    return false;
  }
  const current = view;
  view = null;
  attachSocket();
  if (ending && current.screen !== 'ended') {
    view = current;
    requestEnd();
    render();
  } else renderView(current);
  return true;
}

// Only a saved credential for this room and API can restore a seat on reload.
export async function resumeCouplesOnline(options) {
  const code = new URL(location.href).searchParams.get('room');
  const saved = readSavedSession(code);
  if (!saved) return false;
  return startCouplesOnline({ ...options, code, name: saved.name }, saved);
}

export function stopCouplesOnline() {
  guestGuide?.close();
  guestGuide = null;
  closeActionConfirm();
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
  clearEndRetry();
  draft = {};
  saveSession(null);
  return roomId;
}

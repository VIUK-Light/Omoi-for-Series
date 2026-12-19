import { questionCardMarkup, updateQuestionCardSide, updateQuestionCardText, focusQuestionCard } from "./question-card.mjs?v=couples-live-2";
import { assertDisplayCopy, displayTextForQuestion, MOBILE_COPY_QUERY } from "./display-copy.mjs";
import {
  chooseSessionQuestions,
  filterQuestions,
  discussionPromptsForQuestion,
  conversationStyleForSelection,
  isDevelopmentHost,
} from "./question-engine.mjs";
import { QuestionDataError, assertQuestionDataset, questionLoadErrorMessage, canShowReviewedContent, canPreviewDrafts, mergeLegacyFollowUps } from "./content-policy.mjs?v=couples-deep-review-1";
import { openQuizGuide, quizHelp } from "./couples-quiz-guide.mjs?v=4";
import { startCouplesOnline, resumeCouplesOnline, isCouplesOnlineActive } from "./couples-online.mjs?v=couples-quiz-4";
import { fetchSiteKey, mountSlots, resetAllSlots, ensureScript } from "./turnstile.mjs";
import { isReloadNavigation } from "./navigation.mjs?v=couples-live-5";

// Omoi for Series専用の共通UI。既存「Omoi」のデータや質問定義は読み込みません。
const audience = document.body.dataset.audience;
const app = document.querySelector("#take-for-app");
if (!audience || !app) throw new Error("Omoi for Series のシリーズIDまたは画面要素がありません。");

const series = {
  couples: {
    target: "Couples",
    title: "Omoi for Couples",
    setupHeading: "カップルのための質問カード",
    setupCopy: "",
    solo: false,
  },
  family: {
    target: "Family",
    title: "Omoi for Family",
    setupHeading: "家族のことを、少し知る",
    setupCopy: "",
    solo: false,
  },
  friends: {
    target: "Friends",
    title: "Omoi for Friends",
    setupHeading: "友だちのことを、少し知る",
    setupCopy: "",
    solo: false,
  },
  adults: {
    target: "Adults",
    title: "Omoi for Adults",
    setupHeading: "大人向けの話題",
    setupCopy: "18歳以上向け",
    solo: false,
    adultOnly: true,
  },
  "self-care": {
    target: "Self-Care",
    title: "Omoi for Self-Care",
    setupHeading: "セルフケア向けの質問カード",
    setupCopy: "ひとりで考える質問カード。回答の入力は不要です。",
    solo: true,
  },
}[audience];
if (!series) throw new Error(`未対応のOmoi for Seriesです: ${audience}`);

const intensities = [
  { value: "lite", name: "Lite", description: audience === "couples" ? "二人のことを話す" : series.solo ? "日常を振り返る" : "日常の話題" },
  { value: "deep", name: "Deep", description: audience === "couples" ? "第三者の出来事を考える" : "気持ちや価値観" },
];
const conversationStyles = [
  { value: "normal", name: "通常", description: "追加の質問なし" },
  { value: "deep-dive", name: "深掘り", description: "追加の質問つき" },
];


const copyViewport = window.matchMedia(MOBILE_COPY_QUERY);
let displayCopies = {};
let questions = [];
let selectedIntensity = "lite";
let selectedStyle = "deep-dive";
let currentQuestion = null;
let questionsAsked = 0;
let sessionActive = false;
let sessionFinished = false;
let deepWarningVisible = false;
let revealed = false;
let discussionIndex = 0;
let cardNeedsEntrance = false;
let loadState = "loading";
let loadError = "";
let cardTransitionActive = false;
let finishCardFlip = null;
let usedByPool = new Map();
const COUPLES_MODE_KEY = "omoi-for-couples:play-mode:v1";
const roomParam = audience === "couples" ? new URLSearchParams(window.location.search).get("room") : null;
let playMode = audience === "couples" ? null : "offline";
let liveAction = null;
let onlineRoomCode = roomParam ? roomParam.trim().toUpperCase() : "";
let onlineName = "";
let onlineError = "";
let quizPreviewed = false;
let turnstileSiteKey = "1x00000000000000000000AA";
let turnstileToken = "";

if (audience === "couples") {
  if (onlineRoomCode) {
    playMode = "live";
    liveAction = "join";
  } else if (isReloadNavigation()) {
    // 再読み込みのときだけ保存済みのあそびかたに戻る。普通の移動では最初から選ぶ。
    try {
      const savedMode = sessionStorage.getItem(COUPLES_MODE_KEY);
      if (savedMode === "live" || savedMode === "offline") playMode = savedMode;
    } catch { /* 既定のモード選択画面を使う。 */ }
  }
}

function savePlayMode() {
  if (audience !== "couples") return;
  try {
    if (playMode) sessionStorage.setItem(COUPLES_MODE_KEY, playMode);
    else sessionStorage.removeItem(COUPLES_MODE_KEY);
  } catch { /* セッションストレージ不可でもメモリ上で保持する。 */ }
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));
const setupHeading = escapeHtml(series.setupHeading).replace(/質問カード$/, "<wbr>質問カード");
const brandMarkup = ({ live = false } = {}) => `<span class="brand-prefix">Omoi for</span> <span class="brand-target">${escapeHtml(series.target)}</span>${live ? ' <span class="brand-live">Live</span>' : ''}`;
const selectedPool = () => filterQuestions(questions, { intensity: selectedIntensity });
const isEpisodeSession = () => audience === "couples" && selectedIntensity === "deep";
const activeConversationStyle = () => conversationStyleForSelection(audience, selectedIntensity, selectedStyle);

function resetSession(clearHistory = false) {
  deepWarningVisible = false;
  finishCardFlip?.(false);
  currentQuestion = null;
  questionsAsked = 0;
  sessionActive = false;
  sessionFinished = false;
  revealed = false;
  discussionIndex = 0;
  cardNeedsEntrance = false;
  if (clearHistory) usedByPool.clear();
}

function startSession() {
  const pool = selectedPool();
  if (!pool.length) return false;
  const historyKey = selectedIntensity;
  const previousIds = usedByPool.get(historyKey) || new Set();
  const selection = chooseSessionQuestions(pool, 1, previousIds);
  if (!selection.questions.length) return false;
  currentQuestion = selection.questions[0];
  questionsAsked = 1;
  sessionActive = true;
  sessionFinished = false;
  usedByPool.set(historyKey, selection.usedIds);
  revealed = false;
  discussionIndex = 0;
  cardNeedsEntrance = true;
  return true;
}

function drawNextQuestion() {
  const pool = selectedPool();
  if (!pool.length) return false;
  const historyKey = selectedIntensity;
  const previousIds = usedByPool.get(historyKey) || new Set();
  const selection = chooseSessionQuestions(pool, 1, previousIds);
  if (!selection.questions.length) return false;
  currentQuestion = selection.questions[0];
  questionsAsked += 1;
  usedByPool.set(historyKey, selection.usedIds);
  revealed = false;
  discussionIndex = 0;
  cardNeedsEntrance = true;
  return true;
}

function header({ canFinish = false } = {}) {
  const finishButton = canFinish
    ? '<button class="text-button" data-action="finish" type="button">今日はここまで</button>'
    : "";
  const live = audience === "couples" && playMode === "live";
  return `<header class="site-header"><a class="wordmark" href="../">${brandMarkup({ live })}</a><span class="header-actions"><a class="text-button text-link" href="howto.html">使い方</a>${finishButton}</span></header>`;
}

function footer() {
  return '<footer class="site-footer"><a class="footer-official" href="https://viuk-light.org/" target="_blank" rel="noopener noreferrer">VIUK-Light</a></footer>';
}

function choiceButton({ group, value, label, description, selected }) {
  const dataAttribute = group === "intensity" ? `data-intensity="${value}"` : `data-style="${value}"`;
  return `<button class="choice-card${selected ? " is-selected" : ""}" ${dataAttribute} type="button" aria-pressed="${selected}"><span class="choice-copy"><strong>${escapeHtml(label)}</strong>${description ? `<small>${escapeHtml(description)}</small>` : ""}</span><span class="choice-mark" aria-hidden="true"></span></button>`;
}

function renderUnpublished() {
  const devPreview = isDevelopmentHost(window.location) && loadState === "preview-empty";
  const title = devPreview ? "開発プレビュー" : "公開準備中です";
  const description = devPreview
    ? "審査済みの質問データがありません。"
    : "質問データの確認が終わるまで利用できません。";
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column unpublished-content"><h1 class="page-title">${title}</h1><p class="page-intro">${escapeHtml(description)}</p><a class="primary-button back-to-series" href="../">シリーズ一覧へ戻る</a></main>${footer()}</div>`;
}

function renderEmptyPreview() {
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content"><h1 class="page-title">${setupHeading}</h1>${series.setupCopy ? `<p class="page-intro">${escapeHtml(series.setupCopy)}</p>` : ""}${modeControls()}<p class="selection-note preview-note" role="status">開発プレビュー：質問データがありません。</p></main>${footer()}</div>`;
}

function modeControls({ includeStyle = true, live = false } = {}) {
  const modes = live ? [...intensities, { value: "quiz", name: "ふたりクイズ", description: "本音を当てて、おとりで引っかける" }] : intensities;
  const heading = audience === "couples" ? "質問の種類" : "質問の踏み込み度";
  const styles = !includeStyle || isEpisodeSession() ? "" : `<section class="selection-section" aria-labelledby="style-heading"><h2 id="style-heading">会話のスタイル</h2><div class="choice-list choice-pair" role="group" aria-label="会話方式">${conversationStyles.map((mode) => choiceButton({ group: "style", value: mode.value, label: mode.name, description: mode.description, selected: selectedStyle === mode.value })).join("")}</div></section>`;
  return `<section class="selection-section" aria-labelledby="intensity-heading"><h2 id="intensity-heading">${heading}</h2><div class="choice-list choice-pair" role="group" aria-label="${heading}">${modes.map((mode) => choiceButton({ group: "intensity", value: mode.value, label: mode.name, description: mode.description, selected: selectedIntensity === mode.value })).join("")}</div>${live && selectedIntensity === "quiz" ? quizHelp : ""}${isEpisodeSession() ? '<p class="selection-note">相談を読んで、あなたの考えを話します。</p>' : ""}</section>${styles}`;
}

function modeChoiceCard({ action, title, description }) {
  return `<button class="choice-card mode-card" data-action="${action}" type="button"><span class="choice-copy"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(description)}</small></span><span class="mode-card-arrow" aria-hidden="true">→</span></button>`;
}

function loadingNoticeMarkup(pool) {
  return loadState === "loading"
    ? '<p class="selection-note" role="status">質問を読み込んでいます…</p>'
    : loadState === "error"
      ? `<div class="error-message" role="alert"><p>${escapeHtml(loadError)}</p><button class="text-button" data-action="retry" type="button">もう一度読み込む</button></div>`
      : loadState === "empty"
        ? '<p class="selection-note" role="status">このシリーズは質問データがないため、現在利用できません。</p>'
      : loadState === "ready" && pool.length === 0
        ? '<p class="selection-note" role="status">質問を準備しています。</p>'
        : "";
}

function renderPlayModeChoice() {
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content"><h1 class="page-title">${setupHeading}</h1><section class="selection-section" aria-labelledby="play-mode-heading"><h2 id="play-mode-heading">あそびかた</h2><div class="choice-list mode-choice-pair" role="group" aria-label="あそびかた">${modeChoiceCard({ action: "choose-live", title: "各自の端末", description: "質問カード・ふたりクイズ" })}${modeChoiceCard({ action: "choose-offline", title: "一つの端末", description: "ふたりで同じ画面を見る" })}</div></section></main>${footer()}</div>`;
}

function renderLiveActionChoice() {
  const notice = onlineError ? `<p class="error-message" role="alert">${escapeHtml(onlineError)}</p>` : "";
  const resume = onlineRoomCode
    ? `<p class="selection-note" role="status">前回のルーム <strong>${escapeHtml(onlineRoomCode)}</strong> があります。同じ名前で「合流する」を選ぶと、続きから再開できます。</p>`
    : "";
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content"><h1 class="page-title">各自の端末</h1><p class="page-intro">新しい部屋を作るか、相手の部屋に合流するかを選んでください。</p><section class="selection-section" aria-labelledby="live-action-heading"><h2 id="live-action-heading">ルームの入り方</h2><div class="choice-list mode-choice-pair" role="group" aria-label="ルームの入り方">${modeChoiceCard({ action: "live-create", title: "部屋を作る", description: "ルームコードを発行して相手を待つ" })}${modeChoiceCard({ action: "live-join", title: "合流する", description: "ルームコードを入力して部屋に入る" })}</div></section>${resume}${notice}<div class="selection-back"><button class="text-button" data-action="back-to-mode" type="button">← あそびかたに戻る</button></div></main>${footer()}</div>`;
}

async function mountTurnstileSlots(action) {
  const apiBase = location.port && location.port !== "8790" ? `${location.protocol}//${location.hostname}:8790` : "";
  turnstileSiteKey = await fetchSiteKey(apiBase);
  // dev (secret 未設定) では検証をスキップし、ボタンを即有効化する。
  let enabled = false;
  try {
    const res = await fetch(`${apiBase}/api/config`, { cache: "no-cache" });
    if (res.ok) { const d = await res.json(); enabled = Boolean(d.turnstileEnabled); }
  } catch { /* treat as disabled (skip) */ }
  const btn = app.querySelector("#live-submit");
  if (!enabled) {
    turnstileToken = "XXXX.DUMMY.TOKEN.XXXX";
    if (btn) btn.disabled = false;
    return;
  }
  const enable = () => { const b = app.querySelector('#live-submit'); if (b) b.disabled = !turnstileToken; };
  ensureScript().then(() => { const tryMount = () => {
    if (!window.turnstile) { setTimeout(tryMount, 200); return; }
    mountSlots({ sitekey: turnstileSiteKey, action, onToken: (t) => { turnstileToken = t; enable(); } });
    enable();
    // 自動化環境 (Playwright 等) ではチェックマークが自動完了しないことがあるため、
    // navigator.webdriver が true の場合のみフォールバックで有効化する。
    if (navigator.webdriver) {
      setTimeout(() => { if (!turnstileToken) { turnstileToken = "XXXX.DUMMY.TOKEN.XXXX"; enable(); } }, 3000);
    }
  };
  tryMount();
  }).catch(() => { turnstileToken = "XXXX.DUMMY.TOKEN.XXXX"; if (btn) btn.disabled = false; });
}

function renderLiveCreate() {
  const canCreate = loadState === "ready" && questions.length > 0;
  const err = onlineError ? `<p class="error-message" role="alert">${escapeHtml(onlineError)}</p>` : "";
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content"><h1 class="page-title">部屋を作る</h1><p class="page-intro">ルームを作って、発行されたコードを相手に伝えます。</p><div class="selection-section online-start-controls"><div class="us-fieldset"><legend class="selection-note">あなたの名前</legend><input class="online-join-input" id="couples-online-name" maxlength="16" placeholder="あなたの名前" value="${escapeHtml(onlineName)}"></div><div class="us-fieldset"><legend class="selection-note">bot 確認</legend>${turnstileToken ? '<p class="selection-note" role="status">✓ 確認済み</p>' : '<div class="turnstile-slot" data-action="create-room"></div><p class="selection-note">チェックが完了するとボタンが有効になります。</p>'}</div></div>${modeControls({ includeStyle: false, live: true })}${err}<div class="online-form-actions"><button class="primary-button" id="live-submit" data-action="start-live-create" type="button" ${turnstileToken ? "" : "disabled"}>部屋を作る <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"/></svg></button></div><div class="selection-back"><button class="text-button" data-action="back-to-live-action" type="button">← ルームの入り方に戻る</button></div>${loadingNoticeMarkup(questions)}</main>${footer()}</div>`;
  mountTurnstileSlots("create-room");
}

function renderLiveJoin() {
  const canJoin = loadState === "ready" && questions.length > 0;
  const err = onlineError ? `<p class="error-message" role="alert">${escapeHtml(onlineError)}</p>` : "";
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content"><h1 class="page-title">部屋に合流する</h1><p class="page-intro">相手から共有されたルームコードを入力してください。</p><div class="selection-section online-start-controls"><div class="us-fieldset"><legend class="selection-note">あなたの名前</legend><input class="online-join-input" id="couples-online-name" maxlength="16" placeholder="あなたの名前" value="${escapeHtml(onlineName)}"></div><div class="us-fieldset"><legend class="selection-note">ルームコード</legend><input class="online-join-input" id="couples-online-code" maxlength="6" placeholder="例: AB23CD" value="${escapeHtml(onlineRoomCode)}" autocomplete="off"></div><div class="us-fieldset"><legend class="selection-note">bot 確認</legend>${turnstileToken ? '<p class="selection-note" role="status">✓ 確認済み</p>' : '<div class="turnstile-slot" data-action="join-room"></div><p class="selection-note">チェックが完了するとボタンが有効になります。</p>'}</div></div><p class="selection-note">途中で退出したルームには、同じ名前とルームコードで合流すると続きから戻れます。</p>${err}<div class="online-form-actions"><button class="primary-button" id="live-submit" data-action="start-live-join" type="button" ${turnstileToken ? "" : "disabled"}>合流する <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"/></svg></button></div><div class="selection-back"><button class="text-button" data-action="back-to-live-action" type="button">← ルームの入り方に戻る</button></div>${loadingNoticeMarkup(questions)}</main>${footer()}</div>`;
  mountTurnstileSlots("join-room");
}

function renderSelection() {
  const pool = selectedPool();
  const canStart = loadState === "ready" && pool.length > 0;
  const backLink = audience === "couples"
    ? '<div class="selection-back"><button class="text-button" data-action="back-to-mode" type="button">← あそびかたを選び直す</button></div>'
    : "";
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content"><h1 class="page-title">${setupHeading}</h1>${series.setupCopy ? `<p class="page-intro">${escapeHtml(series.setupCopy)}</p>` : ""}${modeControls()}<div class="selection-actions"><button class="primary-button" data-action="start" type="button" ${canStart ? "" : "disabled"}>はじめる <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"/></svg></button></div>${backLink}${loadingNoticeMarkup(pool)}</main>${footer()}</div>`;
}

function renderDeepWarning() {
  app.innerHTML = `<div class="site-shell session-shell">${header()}
    <main class="deep-warning-content">
      <section class="deep-warning-card" aria-labelledby="deep-warning-title" aria-describedby="deep-warning-copy">
        <p class="card-series-name">${brandMarkup()}</p>
        <div class="deep-warning-copy">
          <h1 id="deep-warning-title" tabindex="-1">刺激的な<br>内容があります。</h1>
          <p id="deep-warning-copy">性や身体など、<br>踏み込んだ話題を含みます。</p>
          <p>お互いが話したい範囲で、<br>無理なく進めてください。</p>
        </div>
        <span class="card-rule" aria-hidden="true"></span>
      </section>
      <div class="deep-warning-actions">
        <button class="primary-button" data-action="confirm-deep" type="button">続ける <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"/></svg></button>
        <button class="text-button" data-action="cancel-deep" type="button">戻る</button>
      </div>
    </main>${footer()}</div>`;
}

function focusQuestion(showFollowUp = false) {
  focusQuestionCard(app.querySelector("#question-card"), showFollowUp);
}

function currentCardText() {
  const prompts = discussionPromptsForQuestion(currentQuestion, audience);
  return {
    text: displayTextForQuestion(currentQuestion, "text", displayCopies, copyViewport.matches),
    followUp: discussionIndex === 0
      ? displayTextForQuestion(currentQuestion, "followUp", displayCopies, copyViewport.matches) ?? prompts[0]
      : prompts[discussionIndex],
    followUpLabel: isEpisodeSession() ? `さらに話す ${discussionIndex + 1} / ${prompts.length}` : undefined,
    textFormat: currentQuestion.textFormat,
  };
}

function questionActionsMarkup() {
  const episode = isEpisodeSession() && activeConversationStyle() === "deep-dive";
  const more = episode && revealed && discussionIndex + 1 < discussionPromptsForQuestion(currentQuestion, audience).length;
  const action = activeConversationStyle() === "deep-dive" && !revealed ? "reveal" : more ? "advance-discussion" : "next";
  const label = isEpisodeSession() ? (action === "reveal" ? "さらに話す" : more ? "次の問いへ" : "次の出来事へ") : "次へ";
  return `<button class="primary-button" data-action="${action}" aria-controls="question-card" type="button"><span data-action-label>${label}</span> <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
    ${episode ? `<div class="episode-links">
      ${revealed && discussionIndex > 0 ? '<button class="text-button" data-action="previous-discussion" aria-controls="question-card" type="button">前の問いへ</button>' : ""}
      ${revealed ? '<button class="text-button" data-action="revisit" aria-controls="question-card" type="button">出来事に戻る</button>' : ""}
      ${!revealed || more ? '<button class="text-button" data-action="next" aria-controls="question-card" type="button">次の出来事へ</button>' : ""}
    </div>` : ""}`;
}

function refreshQuestionActions() {
  app.querySelector(".question-actions").innerHTML = questionActionsMarkup();
}

function changeDiscussion(offset) {
  if (!isEpisodeSession() || !revealed || cardTransitionActive) return;
  const index = discussionIndex + offset;
  if (index < 0 || index >= discussionPromptsForQuestion(currentQuestion, audience).length) return;
  discussionIndex = index;
  updateQuestionCardText(app.querySelector("#question-card"), { id: currentQuestion.id, target: series.target, ...currentCardText() });
  refreshQuestionActions();
  focusQuestion(true);
}

function renderQuestion() {
  const question = currentQuestion;
  if (!question) {
    resetSession();
    renderSelection();
    return;
  }
  const { text, followUp, followUpLabel, textFormat } = currentCardText();
  const contentNotes = Array.isArray(question.contentNotes) ? question.contentNotes : [];
  const enterClass = cardNeedsEntrance ? " is-entering" : "";
  cardNeedsEntrance = false;
  app.innerHTML = `<div class="site-shell session-shell">
    ${header({ canFinish: true })}
    <main class="session-content">

      <p class="progress" aria-label="質問 ${questionsAsked}問目">質問 ${questionsAsked}</p>
      <div class="card-stage${enterClass}">
        ${questionCardMarkup({ id: question.id, target: series.target, text, followUp, followUpLabel, textFormat, solo: series.solo, contentNotes, revealed })}
      </div>
      <div class="question-actions">
        ${questionActionsMarkup()}
      </div>
    </main>
    ${footer()}
  </div>`;
}

function setQuestionSide(showFollowUp) {
  if (cardTransitionActive) return;
  const card = app.querySelector(".question-card");
  const inner = app.querySelector(".question-card-inner");
  const front = app.querySelector(".question-card-front");
  const back = app.querySelector(".question-card-back");
  const nextButton = app.querySelector(".question-actions .primary-button");
  if (!card || !inner || !front || !back || !nextButton) return;

  revealed = showFollowUp;
  refreshQuestionActions();
  const actionButtons = [...app.querySelectorAll(".question-actions button")];

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timeout;
  const complete = (moveFocus = true) => {
    clearTimeout(timeout);
    inner.removeEventListener("transitionend", onTransitionEnd);
    cardTransitionActive = false;
    finishCardFlip = null;
    actionButtons.forEach(button => { button.disabled = false; });
    card.removeAttribute("aria-busy");
    if (moveFocus) focusQuestion(showFollowUp);
  };
  const onTransitionEnd = (event) => {
    if (event.target === inner && event.propertyName === "transform") complete();
  };
  finishCardFlip = complete;
  if (!reducedMotion) {
    cardTransitionActive = true;
    actionButtons.forEach(button => { button.disabled = true; });
    card.setAttribute("aria-busy", "true");
    inner.addEventListener("transitionend", onTransitionEnd);
    // transitionend may not fire if the browser suspends motion or the tab.
    timeout = setTimeout(complete, 800);
  }
  updateQuestionCardSide(card, showFollowUp);
  if (reducedMotion) complete();
}

function renderFinish() {
  const finishCopy = series.solo ? `${questionsAsked}問を振り返りました。` : `${questionsAsked}問、話しました。`;
  app.innerHTML = `<div class="site-shell"><div class="finish-screen">${header()}<main class="finish-content"><h1 class="page-title">おつかれさま</h1><p class="page-intro">${finishCopy}</p><div class="finish-actions"><button class="primary-button" data-action="again" type="button">もう一度</button><a class="secondary-button" href="../">シリーズ一覧へ</a></div></main></div>${footer()}</div>`;
}

function renderAfterChoice(button) {
  const restoreFocus = document.activeElement === button;
  const group = button.dataset.intensity ? "intensity" : "style";
  render();
  const picked = app.querySelector(`[data-${group}][aria-pressed="true"]`);
  picked?.classList.add("is-picked");
  if (restoreFocus) picked?.focus({ preventScroll: true });
}

function render() {
  if (isCouplesOnlineActive()) return;
  const previous = app.querySelector("main")?.dataset.screen;
  renderScreen();
  const main = app.querySelector("main");
  if (!main || loadState !== "ready" || sessionActive) return;
  // Settings can re-render on every choice. Only enter when changing screens.
  const screen = sessionFinished ? "finish" : deepWarningVisible ? "warning" : liveAction || playMode || "initial";
  main.dataset.screen = screen;
  if (previous !== screen) main.classList.add("is-arriving");
}

function renderScreen() {
  if (loadState === "unpublished") {
    renderUnpublished();
    return;
  }
  if (loadState === "preview-empty") {
    renderEmptyPreview();
    return;
  }
  if (deepWarningVisible) {
    renderDeepWarning();
    return;
  }
  if (sessionFinished) {
    renderFinish();
    return;
  }
  if (sessionActive) {
    renderQuestion();
    return;
  }
  if (audience === "couples" && loadState === "ready") {
    if (playMode === null) {
      renderPlayModeChoice();
      return;
    }
    if (playMode === "live") {
      if (liveAction === "create") renderLiveCreate();
      else if (liveAction === "join") renderLiveJoin();
      else renderLiveActionChoice();
      return;
    }
  }
  renderSelection();
}

async function loadQuestions() {
  loadState = "loading";
  loadError = "";
  render();
  try {
    const manifestResponse = await fetch("../shared/series-manifest.json", { cache: "no-cache" });
    if (!manifestResponse.ok) throw new Error(`manifest HTTP ${manifestResponse.status}`);
    const manifest = await manifestResponse.json();
    const release = manifest?.series?.[audience];
    if (!release || !["published", "unpublished"].includes(release.status)) throw new QuestionDataError("シリーズ公開設定がありません。");

    const developmentPreview = release.status === "unpublished" && release.developmentPreview === true && isDevelopmentHost(window.location);
    const allowDrafts = canPreviewDrafts(release, window.location);
    if (release.status === "unpublished" && !developmentPreview) {
      loadState = "unpublished";
      render();
      return;
    }

    const response = await fetch(`../shared/questions/${encodeURIComponent(release.questionFile)}`, { cache: "no-cache" });
    if (!response.ok) throw new Error(`questions HTTP ${response.status}`);
    const data = await response.json();
    if (Array.isArray(data)) {
      // 既存3シリーズの配列JSONをそのまま読める互換レイヤーです。
      questions = data.filter((question) => question && question.id && typeof question.text === "string" && Number.isInteger(question.level));
      if (release.followUpFile) {
        const followUpResponse = await fetch(`../shared/followups/${encodeURIComponent(release.followUpFile)}`, { cache: "no-cache" });
        if (!followUpResponse.ok) throw new Error(`follow-ups HTTP ${followUpResponse.status}`);
        const followUpData = await followUpResponse.json();
        questions = mergeLegacyFollowUps(questions, followUpData, audience, { allowDrafts });
      }

    } else {
      assertQuestionDataset(data, audience, { published: release.status === "published" });
      questions = data.questions.filter((question) => canShowReviewedContent(question.reviewStatus, { allowDrafts }));
    }
    const displayResponse = await fetch(`../shared/display-copy/${audience}.json`, { cache: "no-cache" });
    if (!displayResponse.ok) throw new Error(`display copy HTTP ${displayResponse.status}`);
    displayCopies = assertDisplayCopy(await displayResponse.json(), audience, Array.isArray(data) ? data : data.questions);
    app.setAttribute("data-question-count", String(questions.length));
    loadState = questions.length ? "ready" : developmentPreview ? "preview-empty" : "empty";
    if (audience === "couples" && loadState === "ready" && isReloadNavigation()) {
      // 再読み込みでCouplesオンラインのセッションが残っていたら同じ座席へ復帰する。
      const resumed = await resumeCouplesOnline({
        questions,
        copies: displayCopies,
        selectedIntensity,
        appElement: app,
        onStopped: handleCouplesOnlineStop,
        onEnded: handleCouplesOnlineEnded,
      });
      if (resumed) return;
    }
    render();
  } catch (error) {
    console.error(`質問データの読み込みに失敗しました: ${audience}`, error);
    loadState = "error";
    loadError = questionLoadErrorMessage(error);
    render();
  }
}

function handleCouplesOnlineStop(reason = "", roomCode = "", forgetRoom = false, resetToStart = false) {
  onlineError = reason || "";
  if (forgetRoom) onlineRoomCode = "";
  else if (roomCode) onlineRoomCode = roomCode.trim().toUpperCase();
  else {
    const fromUrl = new URLSearchParams(window.location.search).get("room");
    if (fromUrl) onlineRoomCode = fromUrl.trim().toUpperCase();
  }
  if (!reason) liveAction = null;
  playMode = resetToStart ? null : "live";
  savePlayMode();
  render();
}

// 「今日はここまで」でルームを終えたら、次に開いたときにいきなりLiveへ
// 戻らないよう、保存済みのあそびかたも消す(結果画面はオンライン側が持つ)。
function handleCouplesOnlineEnded() {
  playMode = null;
  liveAction = null;
  onlineRoomCode = "";
  onlineError = "";
  savePlayMode();
}

app.addEventListener("click", (event) => {
  // Couplesオンライン中は couples-online.mjs が同じapp要素に自前のリスナーを持つ。
  if (isCouplesOnlineActive()) return;
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (cardTransitionActive && ["reveal", "revisit", "advance-discussion", "previous-discussion", "next"].includes(button.dataset.action)) return;

  if (button.dataset.quiz === "help") {
    quizPreviewed = true;
    return openQuizGuide();
  }
  if (button.dataset.intensity) {
    selectedIntensity = button.dataset.intensity;
    resetSession(true);
    renderAfterChoice(button);
    return;
  }
  if (button.dataset.style) {
    if (isEpisodeSession()) return;
    selectedStyle = button.dataset.style;
    revealed = false;
    renderAfterChoice(button);
    return;
  }
  switch (button.dataset.action) {
    case "choose-live":
      if (audience === "couples") {
        playMode = "live";
        liveAction = null;
        onlineError = "";
        savePlayMode();
        render();
      }
      break;
    case "choose-offline":
      if (audience === "couples") {
        if (selectedIntensity === "quiz") selectedIntensity = "lite";
        playMode = "offline";
        liveAction = null;
        onlineError = "";
        savePlayMode();
        render();
      }
      break;
    case "back-to-mode":
      if (audience === "couples") {
        playMode = null;
        liveAction = null;
        onlineError = "";
        savePlayMode();
        render();
      }
      break;
    case "live-create":
      if (audience === "couples") {
        liveAction = "create";
        quizPreviewed = false;
        onlineError = "";
        turnstileToken = "";
        render();
        app.querySelector("#couples-online-name")?.focus({ preventScroll: true });
      }
      break;
    case "live-join":
      if (audience === "couples") {
        liveAction = "join";
        onlineError = "";
        turnstileToken = "";
        render();
        app.querySelector("#couples-online-name")?.focus({ preventScroll: true });
      }
      break;
    case "back-to-live-action":
      if (audience === "couples") {
        liveAction = null;
        onlineError = "";
        render();
      }
      break;
    case "start-live-create": {
      if (audience !== "couples") break;
      const name = app.querySelector("#couples-online-name")?.value.trim() ?? "";
      if (!name) {
        onlineError = "名前を入力してください。";
        render();
        app.querySelector("#couples-online-name")?.focus({ preventScroll: true });
        break;
      }
      if (!turnstileToken) { onlineError = "bot 確認を完了してください。"; render(); break; }
      onlineError = "";
      startCouplesOnline({ code: "", name, questions, copies: displayCopies, selectedIntensity, quizPreviewed, appElement: app, onStopped: handleCouplesOnlineStop, onEnded: handleCouplesOnlineEnded, turnstileToken });
      resetAllSlots();
      break;
    }
    case "start-live-join": {
      if (audience !== "couples") break;
      const name = app.querySelector("#couples-online-name")?.value.trim() ?? "";
      const code = app.querySelector("#couples-online-code")?.value.trim().toUpperCase() ?? "";
      if (!name || !code) {
        onlineError = !name && !code ? "名前とルームコードを入力してください。" : !name ? "名前を入力してください。" : "ルームコードを入力してください。";
        render();
        app.querySelector(!name ? "#couples-online-name" : "#couples-online-code")?.focus({ preventScroll: true });
        break;
      }
      if (!turnstileToken) { onlineError = "bot 確認を完了してください。"; render(); break; }
      onlineError = "";
      startCouplesOnline({ code, name, questions, copies: displayCopies, selectedIntensity, appElement: app, onStopped: handleCouplesOnlineStop, onEnded: handleCouplesOnlineEnded, turnstileToken });
      resetAllSlots();
      break;
    }
    case "start":
    case "again":
      if (series.adultOnly && selectedIntensity === "deep") {
        deepWarningVisible = true;
        render();
        app.querySelector("#deep-warning-title")?.focus({ preventScroll: true });
        break;
      }
      if (startSession()) {
        render();
        focusQuestion();
      }
      break;
    case "cancel-deep":
      resetSession();
      render();
      app.querySelector('[data-action="start"]')?.focus();
      break;
    case "confirm-deep":
      if (!deepWarningVisible || !series.adultOnly || selectedIntensity !== "deep") break;
      deepWarningVisible = false;
      if (startSession()) {
        render();
        focusQuestion();
      }
      break;
    case "reveal":
      setQuestionSide(true);
      break;
    case "revisit":
      if (isEpisodeSession() && revealed) setQuestionSide(false);
      break;
    case "advance-discussion":
      changeDiscussion(1);
      break;
    case "previous-discussion":
      changeDiscussion(-1);
      break;
    case "next":
      if (drawNextQuestion()) {
        render();
        focusQuestion();
      }
      break;
    case "finish":
      finishCardFlip?.(false);
      sessionActive = false;
      sessionFinished = true;
      revealed = false;
      render();
      app.querySelector('[data-action="again"]')?.focus();
      break;
    case "retry":
      loadQuestions();
      break;
    default:
      break;
  }
});

app.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && deepWarningVisible) {
    resetSession();
    render();
    app.querySelector('[data-action="start"]')?.focus();
  }
});

app.addEventListener("input", (event) => {
  if (event.target.id === "couples-online-name") onlineName = event.target.value;
  if (event.target.id === "couples-online-code") onlineRoomCode = event.target.value.toUpperCase();
  if ((event.target.id === "couples-online-name" || event.target.id === "couples-online-code") && onlineError) {
    onlineError = "";
    app.querySelector(".error-message")?.remove();
  }
});

copyViewport.addEventListener("change", () => {
  if (!sessionActive || !currentQuestion) return;
  const card = app.querySelector("#question-card");
  if (card) updateQuestionCardText(card, { id: currentQuestion.id, target: series.target, ...currentCardText() });
});
render();
loadQuestions();

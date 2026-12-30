import { confirmAction } from "./action-confirm.mjs?v=1";
import { feedbackButton, installQuestionReports, reportButton } from "./question-report.mjs?v=feedback-2";
import { showChoiceGuide } from './choice-guide.mjs?v=2';
import { showSeriesWelcome } from "./series-welcome.mjs?v=series-4";
import { questionCardMarkup, updateQuestionCardSide, updateQuestionCardText, focusQuestionCard } from "./question-card.mjs?v=topics-3";
import { assertDisplayCopy, displayTextForQuestion, MOBILE_COPY_QUERY } from "./display-copy.mjs";
import {
  chooseSessionQuestions,
  filterQuestions,
  discussionPromptsForQuestion,
  COUPLES_SHARED_DISCUSSION_OPENING,
  conversationStyleForSelection,
  isDevelopmentHost,
} from "./question-engine.mjs";
import { QuestionDataError, assertQuestionDataset, questionLoadErrorMessage, canShowReviewedContent, canPreviewDrafts, mergeLegacyFollowUps } from "./content-policy.mjs?v=live-auth-1";
import { openQuizGuide, quizHelp } from "./couples-quiz-guide.mjs?v=4";
import { startCouplesOnline, resumeCouplesOnline, hasCouplesSeat, isCouplesOnlineActive } from "./couples-online.mjs?v=feedback-2";
import { couplesPage, deviceMenu, gameHeading, gameMenu } from "../couples/menu.mjs?v=terms-2";
import { couplesPool, toggleTopicFilter, topicFilterButton } from "../couples/topic-filter.mjs?v=series-5";
import { createAdultsOnline } from "./adults-online.mjs?v=feedback-2";
import { isLiveHost, liveApiBase, checkLiveProtocol } from "./live-api.mjs?v=series-4";
import { mountSlots, resetAllSlots, ensureScript } from "./turnstile.mjs?v=live-check-1";
import { tabState } from "./tab-state.mjs";
import { seriesPreview, seriesCover, seriesReturn, termsLink } from "./series-menu.mjs?v=terms-1";
import { installSeriesGuide } from "./series-guide.mjs?v=series-4";
import { isReloadNavigation } from "./navigation.mjs?v=couples-live-5";

// Omoi for Series専用の共通UI。既存「Omoi」のデータや質問定義は読み込みません。
const audience = document.body.dataset.audience;
const couples = audience === "couples";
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
    setupCopy: "Lite にも性的な内容が含まれます。",
    solo: false,
    adultOnly: true,
  },
  "self-care": {
    target: "Self-Care",
    title: "Omoi for Self-Care",
    setupHeading: "セルフケア向けの質問カード",
    setupCopy: "",
    solo: true,
  },
}[audience];
if (!series) throw new Error(`未対応のOmoi for Seriesです: ${audience}`);
const restoreGuide = installSeriesGuide(app);
installQuestionReports(app);

const intensities = [
  { value: "lite", name: "Lite", description: series.adultOnly ? "性の好みや誘い方" : series.solo ? "日常を振り返る" : "日常の話題" },
  { value: "deep", name: "Deep", description: series.adultOnly ? "性癖や妄想、嫉妬" : "気持ちや価値観" },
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
const supportsLive = couples || (series.adultOnly && isLiveHost());
const MODE_KEY = `omoi-for-${audience}:play-mode:v1`;
const savedScreen = tabState(`omoi-for-${audience}:screen:v1`);
const nameField = `#${audience}-online-name`;
const codeField = `#${audience}-online-code`;
const apiBase = liveApiBase();
const roomParam = supportsLive ? new URLSearchParams(window.location.search).get("room") : null;
let playMode = supportsLive ? null : "offline";
let liveAction = null;
let onlineRoomCode = roomParam ? roomParam.trim().toUpperCase() : "";
let onlineName = "";
let onlineError = "";
let quizPreviewed = false;
let turnstileConfig;
// null は未確認。空文字で送信できるのは設定が明示的に無効の場合だけ。
let turnstileToken = null;

if (supportsLive) {
  if (onlineRoomCode) {
    playMode = "live";
    liveAction = "join";
  } else if (isReloadNavigation()) {
    // 再読み込みのときだけ保存済みのあそびかたに戻る。普通の移動では最初から選ぶ。
    try {
      const savedMode = sessionStorage.getItem(MODE_KEY);
      if (savedMode === "live" || savedMode === "offline" || (couples && savedMode === "device")) playMode = savedMode;
    } catch { /* 既定のモード選択画面を使う。 */ }
  }
}

function savePlayMode() {
  if (!supportsLive) return;
  try {
    if (playMode) sessionStorage.setItem(MODE_KEY, playMode);
    else sessionStorage.removeItem(MODE_KEY);
  } catch { /* セッションストレージ不可でもメモリ上で保持する。 */ }
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));
const setupHeading = escapeHtml(series.setupHeading).replace(/質問カード$/, "<wbr>質問カード");
const setupIntro = series.setupCopy
  ? `<p class="page-intro">${escapeHtml(series.setupCopy).replace(/。(?!$)/g, "。<wbr>")}</p>`
  : "";
const brandMarkup = ({ live = false } = {}) => `<span class="brand-prefix">Omoi for</span> <span class="brand-target">${escapeHtml(series.target)}</span>${live ? ' <span class="brand-live">Live</span>' : ''}`;
const online = series.adultOnly
  ? createAdultsOnline({ app, apiBase, brandMarkup, escapeHtml })
  : { start: startCouplesOnline, resume: resumeCouplesOnline, hasSeat: hasCouplesSeat, isActive: isCouplesOnlineActive };
const selectedPool = () => couples
  ? couplesPool(questions, selectedIntensity)
  : filterQuestions(questions, { intensity: selectedIntensity });
const isEpisodeSession = () => couples && selectedIntensity === "deep";
const isLastQuestion = () => questionsAsked >= selectedPool().length;
const activeConversationStyle = () => conversationStyleForSelection(audience, selectedIntensity, selectedStyle);

// Store identifiers, not the card text. On reload only the current, approved
// pool can supply the question, its follow-up and its discussion prompts.
function rememberScreen() {
  if (loadState !== "ready" || online.isActive()) return;
  if (!playMode || sessionFinished || (playMode === "live" && !liveAction)) {
    savedScreen.write(null);
    return;
  }
  const settings = { playMode, selectedIntensity, selectedStyle };
  if (playMode === "live") {
    savedScreen.write({ ...settings, liveAction, onlineName, onlineRoomCode });
  } else if (sessionActive) {
    savedScreen.write({ ...settings, questionId: currentQuestion.id, questionsAsked, revealed,
      discussionIndex, usedIds: [...usedByPool.get(selectedIntensity)] });
  } else {
    savedScreen.write({ ...settings, deepWarningVisible });
  }
}

function restoreScreen() {
  const saved = savedScreen.read();
  if (!saved || saved.playMode !== playMode || !playMode) return;
  const quiz = couples && playMode === "live" && saved.selectedIntensity === "quiz";
  if (!quiz && !intensities.some(item => item.value === saved.selectedIntensity)) return;
  if (!conversationStyles.some(item => item.value === saved.selectedStyle)) return;
  selectedIntensity = saved.selectedIntensity;
  selectedStyle = saved.selectedStyle;
  if (playMode === "live") {
    if (onlineRoomCode && saved.onlineRoomCode !== onlineRoomCode) return;
    if (!["create", "join"].includes(saved.liveAction)) return;
    liveAction = saved.liveAction;
    if (typeof saved.onlineName === "string") onlineName = saved.onlineName.slice(0, 16);
    if (typeof saved.onlineRoomCode === "string") onlineRoomCode = saved.onlineRoomCode.slice(0, 6);
    return;
  }
  if (!saved.questionId) {
    deepWarningVisible = !!series.adultOnly && selectedIntensity === "deep" && saved.deepWarningVisible === true;
    return;
  }
  const pool = selectedPool();
  const question = pool.find(item => item.id === saved.questionId);
  if (!question || !Number.isSafeInteger(saved.questionsAsked) || saved.questionsAsked < 1) return;
  const poolIds = new Set(pool.map(item => item.id));
  const savedIds = Array.isArray(saved.usedIds) ? saved.usedIds : [];
  // Older endless sessions carried over the last ID and could clear history
  // before a round ended. Only the counter still records their position.
  const completeHistory = savedIds.length === saved.questionsAsked;
  const roundCount = (saved.questionsAsked - 1) % pool.length + 1;
  const used = completeHistory ? savedIds : savedIds.slice(-roundCount);
  const roundIds = new Set([...used.filter(id => poolIds.has(id)), question.id]);
  usedByPool.set(selectedIntensity, roundIds);
  currentQuestion = question;
  sessionActive = true;
  questionsAsked = completeHistory ? roundIds.size : roundCount;
  revealed = activeConversationStyle() === "deep-dive" && saved.revealed === true;
  if (isEpisodeSession() && Number.isInteger(saved.discussionIndex) && saved.discussionIndex >= 0 &&
      saved.discussionIndex < discussionPromptsForQuestion(question, audience).length) {
    discussionIndex = saved.discussionIndex;
  }
}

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
  // Previous play only influences the first draw. A replay gets a full deck.
  usedByPool.set(historyKey, new Set([currentQuestion.id]));
  revealed = false;
  discussionIndex = 0;
  cardNeedsEntrance = true;
  if (couples) document.dispatchEvent(new Event("couples:first-question"));
  return true;
}

function drawNextQuestion() {
  const pool = selectedPool();
  if (!pool.length) return false;
  const roundIds = usedByPool.get(selectedIntensity);
  const selection = chooseSessionQuestions(pool, 1, roundIds);
  if (!selection.questions.length) return false;
  currentQuestion = selection.questions[0];
  roundIds.add(currentQuestion.id);
  questionsAsked += 1;
  revealed = false;
  discussionIndex = 0;
  cardNeedsEntrance = true;
  return true;
}

function header({ canFinish = false } = {}) {
  const finishButton = canFinish
    ? '<button class="text-button" data-action="finish" aria-haspopup="dialog" type="button">今日はここまで</button>'
    : "";
  const live = supportsLive && playMode === "live";
  return `<header class="site-header"><a class="wordmark" href="../">${brandMarkup({ live })}</a><span class="header-actions"><a class="text-button text-link" href="howto.html" data-series-guide aria-haspopup="dialog">使い方</a>${finishButton}</span></header>`;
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
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column unpublished-content"><h1 class="page-title">${title}</h1><p class="page-intro">${escapeHtml(description)}</p><a class="primary-button back-to-series" href="../">シリーズ選択へ戻る</a></main></div>`;
}

function renderEmptyPreview() {
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content"><h1 class="page-title">${setupHeading}</h1>${setupIntro}${modeControls()}<p class="selection-note preview-note" role="status">開発プレビュー：質問データがありません。</p>${seriesReturn}</main></div>`;
}

function modeControls() {
  const heading = (series.solo || series.adultOnly) ? "レベル" : "質問の踏み込み度";
  const styleHeading = series.solo ? "振り返り方" : "会話のスタイル";
  if (isEpisodeSession()) return topicFilterButton();
  const styles = `<section class="selection-section" aria-labelledby="style-heading"><h2 id="style-heading">${styleHeading}</h2><div class="choice-list choice-pair" role="group" aria-labelledby="style-heading">${conversationStyles.map((mode) => choiceButton({ group: "style", value: mode.value, label: mode.name, description: (series.solo || series.adultOnly) ? "" : mode.description, selected: selectedStyle === mode.value })).join("")}</div></section>`;
  if (couples) return styles;
  const illustrated = ["adults", "self-care"].includes(audience);
  const choices = intensities.map((mode) => illustrated
    ? seriesCover(audience, mode, selectedIntensity === mode.value)
    : choiceButton({ group: "intensity", value: mode.value, label: mode.name, description: mode.description, selected: selectedIntensity === mode.value })).join("");
  return `<section class="selection-section" aria-labelledby="intensity-heading"><h2 id="intensity-heading">${heading}</h2><div class="choice-list ${illustrated ? "series-covers" : "choice-pair"}" role="group" aria-label="${heading}">${choices}</div></section>${styles}`;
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
  if (couples) {
    app.innerHTML = playMode === "device" ? deviceMenu(selectedIntensity) : gameMenu();
    if (onlineError) app.querySelector("h1").insertAdjacentHTML("afterend", `<p class="error-message" role="alert">${escapeHtml(onlineError)}</p>`);
    return;
  }
  app.innerHTML = `<div class="site-shell">${header()}
    <main class="content-column selection-content series-devices">
      <h1 class="page-title${series.adultOnly ? "" : " series-sr-only"}">${setupHeading}</h1>
      ${setupIntro}
      ${seriesPreview(audience, intensities)}
      <section class="selection-section" aria-labelledby="play-mode-heading">
        <h2 id="play-mode-heading" class="series-sr-only">あそびかた</h2>
        <div class="choice-list mode-choice-pair" role="group" aria-label="あそびかた">
          ${modeChoiceCard({ action: "choose-live", title: "Omoi Live", description: "各自の端末で答える" })}
          ${modeChoiceCard({ action: "choose-offline", title: "この端末", description: "ふたりで同じ画面を見る" })}
        </div>
      </section>
      ${seriesReturn}
    </main></div>`;
}

function renderLiveActionChoice() {
  const notice = onlineError ? `<p class="error-message" role="alert">${escapeHtml(onlineError)}</p>` : "";
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content">
    <h1 class="page-title">Omoi Live</h1>
    <p class="page-intro">ふたりの答えがそろうと同時に開きます。</p>
    <section class="selection-section" aria-labelledby="live-action-heading">
      <h2 id="live-action-heading">ルームの入り方</h2>
      <div class="choice-list mode-choice-pair" role="group" aria-label="ルームの入り方">
        ${modeChoiceCard({ action: "live-create", title: "部屋を作る", description: "招待リンクやコードを送る" })}
        ${modeChoiceCard({ action: "live-join", title: "合流する", description: "ルームコードを入力して部屋に入る" })}
      </div>
    </section>${notice}
    <div class="selection-back"><button class="text-button" data-action="back-to-mode" type="button">← あそびかたに戻る</button></div>
  </main></div>`;
}

async function mountTurnstileSlots() {
  const btn = app.querySelector("#live-submit");
  const check = app.querySelector(".live-check");
  if (!btn || !check) return;
  const action = liveAction === "join" ? "join-room" : "create-room";
  turnstileToken = null;
  btn.disabled = true;
  check.innerHTML = `<div class="turnstile-slot" data-action="${action}"></div>`;
  const slot = check.firstElementChild;
  const failed = (message = '参加の確認を読み込めませんでした。') => {
    if (!slot.isConnected) return;
    turnstileConfig = null;
    turnstileToken = null;
    btn.disabled = true;
    check.innerHTML = `<div><p class="selection-note" role="alert">${escapeHtml(message)}</p><button class="text-button" data-action="retry-check" type="button">もう一度試す</button></div>`;
  };
  try {
    turnstileConfig ??= fetch(`${apiBase}/api/config`, { cache: "no-cache", signal: AbortSignal.timeout?.(10000) })
      .then(response => response.ok ? response.json() : null);
    const cfg = await turnstileConfig;
    if (!slot.isConnected) return;
    const issue = checkLiveProtocol(cfg);
    if (issue) return failed(issue);
    if (cfg?.turnstileEnabled === false) {
      turnstileToken = "";
      check.remove();
      btn.disabled = false;
      return;
    }
    if (cfg?.turnstileEnabled !== true || typeof cfg.turnstileSiteKey !== "string" || !cfg.turnstileSiteKey.trim()) return failed();
    await ensureScript();
    if (!slot.isConnected) return;
    mountSlots({ sitekey: cfg.turnstileSiteKey, action, onToken(token) {
      if (!slot.isConnected) return;
      if (typeof token !== "string" || !token.trim()) return failed();
      turnstileToken = token;
      btn.disabled = false;
    } });
  } catch {
    failed();
  }
}

function renderLiveForm(joining) {
  const title = joining ? "部屋に合流する" : "部屋を作る";
  const joinIntro = series.adultOnly ? "大人向けの質問カードです。"
    : onlineRoomCode ? "名前を入力して、相手の部屋に入ります。" : "相手から届いたルームコードを入力します。";
  const intro = joining ? joinIntro : "招待リンクかルームコードで相手を招きます。";
  const resumeHint = '<p class="selection-note">接続が切れたら、遊んでいたタブで再読み込みしてください。</p>';
  const err = `<p class="error-message" id="live-error" role="alert" ${onlineError ? "" : "hidden"}>${escapeHtml(onlineError)}</p>`;
  const fields = `
    <form id="live-form" class="selection-section online-start-controls">
      <div><label class="selection-note" for="${audience}-online-name">あなたの名前</label>
        <input class="online-join-input" id="${audience}-online-name" maxlength="16" placeholder="あなたの名前" value="${escapeHtml(onlineName)}"></div>
      ${joining ? `<div><label class="selection-note" for="${audience}-online-code">ルームコード</label>
        <input class="online-join-input" id="${audience}-online-code" maxlength="6" placeholder="例: AB23CD" value="${escapeHtml(onlineRoomCode)}" autocomplete="off" autocapitalize="characters"></div>` : ""}
      <div class="live-check"></div>
    </form>`;
  const resume = joining && roomParam && online.hasSeat(roomParam)
    ? '<button class="secondary-button" data-action="resume-seat" type="button">このタブの席に戻る</button>' : "";
  const submit = `
    ${resume}${err}<div class="online-form-actions">
      <button class="primary-button" id="live-submit" form="live-form" data-action="start-live-${joining ? "join" : "create"}" type="submit" disabled>${joining ? "合流する" : "部屋を作る"} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"/></svg></button>
    </div>`;
  if (couples) {
    const heading = joining ? `<h1 tabindex="-1">${title}</h1>` : gameHeading(selectedIntensity);
    const help = !joining && selectedIntensity === "quiz" ? quizHelp : "";
    app.innerHTML = couplesPage("setup", `
      <p class="page-intro">${intro}</p>${help}
      ${fields}${submit}${termsLink}${joining ? resumeHint : ""}
    `, {
      live: true,
      heading: `${heading}<p class="couples-mode">Omoi Live</p>`,
      action: joining || selectedIntensity === "quiz" ? "back-to-games" : "back-to-mode",
    });
  } else {
    app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content${joining ? " live-join" : ""}">
      <h1 class="page-title">${title}</h1><p class="page-intro">${intro}</p>
      ${fields}
      ${joining ? "" : `<div class="live-settings">${modeControls()}</div>`}
      ${submit}<div class="selection-back"><button class="text-button" data-action="back-to-live-action" type="button">← ルームの入り方に戻る</button></div>${seriesReturn}
    </main></div>`;
  }
  mountTurnstileSlots();
}

function renderSelection() {
  const pool = selectedPool();
  const canStart = loadState === "ready" && pool.length > 0;
  const start = `<div class="selection-actions"><button class="primary-button" data-action="start" type="button" ${canStart ? "" : "disabled"}>はじめる <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"/></svg></button></div>`;
  if (couples && loadState === "ready") {
    app.innerHTML = couplesPage("setup", `${modeControls()}${start}${loadingNoticeMarkup(pool)}`, {
      heading: `${gameHeading(selectedIntensity)}<p class="couples-mode">この端末</p>`,
    });
    return;
  }
  const backLink = supportsLive
    ? '<div class="selection-back"><button class="text-button" data-action="back-to-mode" type="button">← あそびかたを選び直す</button></div>'
    : "";
  app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content"><h1 class="page-title">${setupHeading}</h1>${modeControls()}${start}${backLink}${seriesReturn}${loadingNoticeMarkup(pool)}</main></div>`;
}

function renderDeepWarning() {
  app.innerHTML = `<div class="site-shell session-shell">${header()}
    <main class="deep-warning-content">
      <section class="deep-warning-card" aria-labelledby="deep-warning-title" aria-describedby="deep-warning-copy">
        <p class="card-series-name">${escapeHtml(series.target)}</p>
        <div class="deep-warning-copy">
          <h1 id="deep-warning-title" tabindex="-1">刺激的な<br>内容があります。</h1>
          <p id="deep-warning-copy">性癖や妄想について、<br>直接的な言葉で聞きます。</p>
          <p>お互いが話したい範囲で、<br>無理なく進めてください。</p>
        </div>
        <span class="card-rule" aria-hidden="true"></span>
      </section>
      <div class="deep-warning-actions">
        <button class="primary-button" data-action="confirm-deep" type="button">続ける <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"/></svg></button>
        <button class="text-button" data-action="cancel-deep" type="button">戻る</button>
      </div>
    </main></div>`;
}

function focusQuestion(showFollowUp = false) {
  focusQuestionCard(app.querySelector("#question-card"), showFollowUp);
}

function currentCardText() {
  const prompts = discussionPromptsForQuestion(currentQuestion, audience);
  const opening = prompts[0] === COUPLES_SHARED_DISCUSSION_OPENING ? 1 : 0;
  const promptLabel = discussionIndex < opening
    ? "はじめの問い"
    : `追加の問い ${discussionIndex + 1 - opening} / ${prompts.length - opening}`;
  return {
    text: displayTextForQuestion(currentQuestion, "text", displayCopies, copyViewport.matches),
    followUp: discussionIndex === 0
      ? displayTextForQuestion(currentQuestion, "followUp", displayCopies, copyViewport.matches) ?? prompts[0]
      : prompts[discussionIndex],
    followUpLabel: isEpisodeSession() ? promptLabel : undefined,
    textFormat: currentQuestion.textFormat,
  };
}

function questionActionsMarkup() {
  const episode = isEpisodeSession();
  const last = isLastQuestion();
  const more = episode && revealed && discussionIndex + 1 < discussionPromptsForQuestion(currentQuestion, audience).length;
  const action = activeConversationStyle() === "deep-dive" && !revealed ? "reveal" : more ? "advance-discussion" : "next";
  const label = action === "reveal" ? (series.solo ? "もう少し考える" : "さらに話す")
    : more ? "次の問いへ" : last ? "終了する" : episode ? "次の相談へ" : "次へ";
  const skipLabel = last ? "飛ばして終了" : episode ? "次の相談へ" : "この問いを飛ばす";
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';
  const primary = `<button class="primary-button" data-action="${action}" aria-controls="question-card" type="button"><span data-action-label>${label}</span> ${arrow}</button>`;
  if (!episode) {
    if (!revealed && action !== "reveal") return primary;
    const altAction = revealed ? "revisit" : "next";
    const altLabel = revealed ? "元の質問に戻る" : skipLabel;
    return `${primary}<div class="episode-links"><button class="text-button" data-action="${altAction}"${revealed ? "" : ' data-skip aria-haspopup="dialog"'} aria-controls="question-card" type="button">${altLabel}</button></div>`;
  }

  const previous = revealed && discussionIndex > 0
    ? `<button class="secondary-button" data-action="previous-discussion" aria-controls="question-card" type="button">${arrow} 前の問いへ</button>` : "";
  const revisit = revealed
    ? '<button class="text-button" data-action="revisit" aria-controls="question-card" type="button">相談を読み返す</button>' : "";
  const skip = action !== "next"
    ? `<button class="text-button" data-action="next" data-skip aria-haspopup="dialog" aria-controls="question-card" type="button">${skipLabel}</button>` : "";
  return `<div class="discussion-actions" role="group" aria-label="問いの移動">${previous}${primary}</div>
    <div class="episode-links" role="group" aria-label="相談の操作">${revisit}${skip}</div>`;
}

function currentReportButton() {
  const { text, followUp } = currentCardText();
  const part = discussionIndex === 0 ? "follow-up" : `extra-${discussionIndex}`;
  return reportButton(currentQuestion.id, revealed ? part : "main", revealed ? followUp : text);
}

function refreshQuestionActions() {
  rememberScreen();
  app.querySelector(".question-actions").innerHTML = questionActionsMarkup();
  app.querySelector(".report-button").outerHTML = currentReportButton();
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
  const progress = isEpisodeSession() ? "相談" : "質問";
  const enterClass = cardNeedsEntrance ? " is-entering" : "";
  cardNeedsEntrance = false;
  app.innerHTML = `<div class="site-shell session-shell">
    ${header({ canFinish: true })}
    <main class="session-content">
      <p class="progress" aria-label="${progress} ${questionsAsked}問目">${progress} ${questionsAsked}</p>
      <div class="card-stage${enterClass}">
        ${currentReportButton()}
        ${questionCardMarkup({ id: question.id, target: series.target, text, followUp, followUpLabel, textFormat, solo: series.solo, revealed })}
      </div>
      <div class="question-actions">
        ${questionActionsMarkup()}
      </div>
    </main>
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
  const actionButtons = [...app.querySelectorAll(".question-actions button, .report-button")];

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

function nextCard() {
  if (isLastQuestion()) return finishSession();
  if (drawNextQuestion()) {
    render();
    focusQuestion();
  }
}

function finishSession() {
  finishCardFlip?.(false);
  sessionActive = false;
  sessionFinished = true;
  revealed = false;
  render();
  app.querySelector('[data-action="again"]')?.focus();
}

function renderFinish() {
  const finishCopy = `カードを${questionsAsked}枚表示しました。`;
  app.innerHTML = `<div class="site-shell"><div class="finish-screen">${header()}<main class="finish-content"><h1 class="page-title">おつかれさま</h1><p class="page-intro">${finishCopy}</p>${feedbackButton}<div class="finish-actions"><button class="primary-button" data-action="again" type="button">もう一度</button><a class="secondary-button" href="../">シリーズ一覧へ</a></div></main></div></div>`;
}

function renderAfterChoice(button) {
  const restoreFocus = document.activeElement === button;
  const group = button.dataset.intensity ? "intensity" : "style";
  const settings = button.closest(".live-settings");
  // Keep the name input and the active Turnstile widget mounted.
  if (settings) {
    settings.innerHTML = modeControls();
    rememberScreen();
  } else render();
  const picked = app.querySelector(`[data-${group}][aria-pressed="true"]`);
  picked?.classList.add("is-picked");
  if (restoreFocus) picked?.focus({ preventScroll: true });
}

function render() {
  if (online.isActive()) return;
  const previous = app.querySelector("main")?.dataset.screen;
  renderScreen();
  rememberScreen();
  const main = app.querySelector("main");
  if (!main || loadState !== "ready" || sessionActive) return;
  // Settings can re-render on every choice. Only enter when changing screens.
  const screen = sessionFinished ? "finish" : deepWarningVisible ? "warning" : liveAction || playMode || "initial";
  main.dataset.screen = screen;
  if (previous !== screen) main.classList.add("is-arriving");
}

function renderScreen() {
  if (supportsLive && loadState === "loading") {
    app.innerHTML = `<div class="site-shell">${header()}<main class="content-column selection-content">${loadingNoticeMarkup([])}</main></div>`;
    return;
  }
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
  if (supportsLive && loadState === "ready") {
    if (playMode === null || playMode === "device") {
      renderPlayModeChoice();
      return;
    }
    if (playMode === "live") {
      if (liveAction) renderLiveForm(liveAction === "join");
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
    const allowDrafts = canPreviewDrafts(release);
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
    if (loadState === "ready" && isReloadNavigation()) {
      if (supportsLive && roomParam && await online.resume(onlineOptions())) return;
      restoreScreen();
      // A room that just ended or an old saved Live chooser has no game setup.
      if (couples && playMode === "live" && !liveAction) playMode = null;
    }
    savePlayMode();
    render();
    restoreGuide();
    const joiningByInvite = roomParam && liveAction === "join";
    if (loadState === "ready" && !sessionActive && (joiningByInvite || !supportsLive || !playMode)) {
      showSeriesWelcome(audience);
    }
  } catch (error) {
    console.error(`質問データの読み込みに失敗しました: ${audience}`, error);
    loadState = "error";
    loadError = questionLoadErrorMessage(error);
    render();
  } finally {
    app.setAttribute("aria-busy", "false");
  }
}

function onlineOptions() {
  return { questions, copies: displayCopies, selectedIntensity, selectedStyle, quizPreviewed,
    appElement: app, onStopped: handleOnlineStop, onEnded: handleOnlineEnded, turnstileToken };
}

function handleOnlineStop(reason = "", roomCode = "", forgetRoom = false, resetToStart = false) {
  turnstileToken = null;
  if (reason) turnstileConfig = null;
  onlineError = reason === "bot check failed" ? "参加の確認に失敗しました。もう一度お試しください。" : reason || "";
  if (forgetRoom) onlineRoomCode = "";
  else if (roomCode) onlineRoomCode = roomCode.trim().toUpperCase();
  else {
    const fromUrl = new URLSearchParams(window.location.search).get("room");
    if (fromUrl) onlineRoomCode = fromUrl.trim().toUpperCase();
  }
  if (!reason || forgetRoom) liveAction = null;
  playMode = resetToStart || (couples && !liveAction) ? null : "live";
  savePlayMode();
  render();
}

// 「今日はここまで」でルームを終えたら、次に開いたときにいきなりLiveへ
// 戻らないよう、保存済みのあそびかたも消す(結果画面はオンライン側が持つ)。
function handleOnlineEnded() {
  playMode = null;
  liveAction = null;
  onlineRoomCode = "";
  onlineName = "";
  onlineError = "";
  savePlayMode();
}

function openCouplesScreen(mode, action = null, focus = "h1") {
  if (liveAction) {
    resetAllSlots();
    turnstileToken = null;
  }
  if (liveAction === "join") {
    const url = new URL(location.href);
    url.searchParams.delete("room");
    history.replaceState(null, "", url);
    onlineRoomCode = "";
  }
  playMode = mode;
  liveAction = action;
  onlineError = "";
  quizPreviewed = false;
  savePlayMode();
  render();
  window.scrollTo(0, 0);
  app.querySelector(focus)?.focus();
}

app.addEventListener("submit", event => {
  if (event.target.id !== "live-form") return;
  event.preventDefault();
  if (!supportsLive || online.isActive() || turnstileToken === null) return;
  const joining = liveAction === "join";
  const name = app.querySelector(nameField)?.value.trim() ?? "";
  const code = app.querySelector(codeField)?.value.trim().toUpperCase() ?? "";
  if (!name || (joining && !code)) {
    onlineError = !name && joining && !code ? "名前とルームコードを入力してください。" : !name ? "名前を入力してください。" : "ルームコードを入力してください。";
    const warning = app.querySelector("#live-error");
    warning.textContent = onlineError;
    warning.hidden = false;
    const invalid = app.querySelector(!name ? nameField : codeField);
    invalid.setAttribute("aria-invalid", "true");
    invalid.setAttribute("aria-describedby", "live-error");
    invalid.focus();
    invalid.scrollIntoView({ block: "center" });
    return;
  }
  onlineError = "";
  const options = onlineOptions();
  resetAllSlots();
  turnstileToken = null;
  savedScreen.write(null);
  online.start({ ...options, code, name });
});

app.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (couples && button.dataset.action === "toggle-topic-filter") return toggleTopicFilter(button);
  // 入室後の操作はシリーズごとのLive画面が処理する。
  if (online.isActive()) return;
  if (button.dataset.action === "resume-seat") {
    online.resume(onlineOptions()).then(ok => { if (!ok) render(); });
    return;
  }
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
    case "choose-game":
      if (!couples) break;
      selectedIntensity = button.dataset.game;
      resetSession(true);
      if (selectedIntensity === "quiz") openCouplesScreen("live", "create");
      else openCouplesScreen("device");
      showChoiceGuide(selectedIntensity);
      break;
    case "back-to-games":
      if (couples) openCouplesScreen(null, null, liveAction === "join" ? '[data-action="live-join"]' : `[data-game="${selectedIntensity}"]`);
      break;
    case "choose-live":
      if (couples) return openCouplesScreen("live", "create");
      if (supportsLive) {
        playMode = "live";
        liveAction = null;
        onlineError = "";
        savePlayMode();
        render();
      }
      break;
    case "choose-offline":
      if (couples) return openCouplesScreen("offline");
      if (supportsLive) {
        playMode = "offline";
        liveAction = null;
        onlineError = "";
        savePlayMode();
        render();
      }
      break;
    case "back-to-mode":
      if (couples) return openCouplesScreen("device", null, `[data-action="choose-${playMode}"]`);
      if (supportsLive) {
        playMode = null;
        liveAction = null;
        onlineError = "";
        savePlayMode();
        render();
      }
      break;
    case "live-create":
      if (supportsLive) {
        liveAction = "create";
        quizPreviewed = false;
        onlineError = "";
        render();
        app.querySelector(nameField)?.focus({ preventScroll: true });
      }
      break;
    case "live-join":
      if (couples) return openCouplesScreen("live", "join");
      if (supportsLive) {
        liveAction = "join";
        onlineError = "";
        render();
        app.querySelector(nameField)?.focus({ preventScroll: true });
      }
      break;
    case "back-to-live-action":
      if (supportsLive) {
        turnstileToken = null;
        if (series.adultOnly && liveAction === "join") {
          onlineRoomCode = "";
          const url = new URL(location.href);
          url.searchParams.delete("room");
          history.replaceState(null, "", url);
        }
        liveAction = null;
        onlineError = "";
        render();
      }
      break;
    case "retry-check":
      mountTurnstileSlots();
      break;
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
      if (revealed) setQuestionSide(false);
      break;
    case "advance-discussion":
      changeDiscussion(1);
      break;
    case "previous-discussion":
      changeDiscussion(-1);
      break;
    case "next":
      if (!button.hasAttribute("data-skip")) return nextCard();
      return confirmAction({
        title: isEpisodeSession() ? "この相談を飛ばしますか？" : "この質問を飛ばしますか？",
        description: isLastQuestion() ? "最後のカードです。飛ばすと終了します。" : "",
        confirmLabel: "飛ばす",
        onConfirm: nextCard,
      });
    case "finish":
      return confirmAction({
        title: "ここで終わりますか？",
        confirmLabel: "終了する",
        cancelLabel: "まだ続ける",
        onConfirm: finishSession,
      });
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
  if (event.target.matches(nameField)) onlineName = event.target.value;
  if (event.target.matches(codeField)) {
    onlineRoomCode = event.target.value.toUpperCase();
    const resume = app.querySelector('[data-action="resume-seat"]');
    if (resume) resume.hidden = onlineRoomCode.trim() !== roomParam;
  }
  if (!event.target.matches(nameField) && !event.target.matches(codeField)) return;
  rememberScreen();
  if (onlineError) {
    onlineError = "";
    app.querySelector("#live-error").hidden = true;
    for (const field of app.querySelectorAll(".online-start-controls [aria-invalid]")) {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
  }
});

copyViewport.addEventListener("change", () => {
  if (!sessionActive || !currentQuestion) return;
  const card = app.querySelector("#question-card");
  if (card) updateQuestionCardText(card, { id: currentQuestion.id, target: series.target, ...currentCardText() });
});
render();
loadQuestions();

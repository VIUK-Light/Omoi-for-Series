import { sessionTools, closeSessionTools, largeText, setTextSize } from './display.mjs?v=4';
import { createGame, advanceGame, correctCount, currentCard, guesserCount, mainPlayer, restoreGame, nextPlayerName, totalTurns, DEFAULT_ROUNDS, STORAGE_KEY } from './game-engine.mjs?v=clock-1';
import { prepareBell, ringBell, setBell, watchClock } from './clock.mjs?v=1';
import { DECK_LABELS, isUsDeck, loadUsCards } from './deck.mjs?v=live-auth-1';
import { gameCardMarkup } from './card-view.mjs?v=series-13';
import { updateQuestionCardSide, focusQuestionCard } from '../shared/question-card.mjs?v=card-ui-1';
import { seriesReturn } from '../shared/series-menu.mjs?v=terms-1';
import { createUsOnlineController } from './us-online.mjs?v=live-wire-1';
import { confirmAction, closeActionConfirm } from '../shared/action-confirm.mjs?v=1';
import { isReloadNavigation } from '../shared/navigation.mjs?v=couples-live-5';

import { openGuide, closeGuide, guideButton } from './rules.mjs?v=clock-1';
import { tabState } from '../shared/tab-state.mjs';
import { isSyncGame } from '../shared/us-sync-round.mjs?v=series-13';
import { gameArt, gameHeading, resultHeading, gameMenu, welcome } from './menu.mjs?v=series-13';
import { majority, teamResult } from './score.mjs?v=clock-1';
import { confirmVote, createTogetherCards } from './play-together.mjs?v=series-13';

const app = document.querySelector('#us-app');
const dialog = document.querySelector('#us-dialog');
const announcement = document.querySelector('#us-announcement');
const search = new URLSearchParams(location.search);
const queryDeck = search.get('deck');
const roomParam = search.get('room')?.trim().toUpperCase() || '';
let audience = isUsDeck(queryDeck) ? queryDeck : null;
let setupStep = 'deck';
let names = ['プレイヤー1', 'プレイヤー2', 'プレイヤー3', 'プレイヤー4'];
let rounds = DEFAULT_ROUNDS;
const MODE_KEY = 'omoi-for-us:play-mode:v1';
let playMode = roomParam ? 'live' : null;
if (!playMode && isReloadNavigation()) {
  // 再読み込みのときだけ保存済みのあそびかたに戻る。普通の移動では最初から選ぶ。
  try {
    const savedMode = sessionStorage.getItem(MODE_KEY);
    if (savedMode === 'live' || savedMode === 'offline') playMode = savedMode;
  } catch { /* Ask play mode on fresh entry when storage is unavailable. */ }
}
let cards = [];
let game = null;
let parkedGame = null;
let together = null;
// Shared-device rounds keep private picks in memory. Only the device, group
// size and prediction setup may be restored between different games.
const offlineState = tabState('omoi-for-us:offline:v1');
const savedSetup = playMode === 'offline' ? offlineState.read() : null;
let selectedGame = playMode === 'offline' && savedSetup?.picker !== true ? 'predict' : null;
let groupSize = [2, 3, 4, 5, 6].includes(savedSetup?.count) ? savedSetup.count : null;
function useGroupSize(count) {
  groupSize = count;
  names = Array.from({ length: count }, (_, index) => `プレイヤー${index + 1}`);
}
if (groupSize) useGroupSize(groupSize);
const defaultFinishCopy = dialog.querySelector('p').textContent;
let loadState = 'loading';
let loadError = '';
let setupError = '';
let notice = '';
let storageAvailable = true;
function savePlayMode() {
  try {
    offlineState.write(playMode === 'offline'
      ? { picker: selectedGame !== 'predict', count: groupSize, parked: Boolean(parkedGame) }
      : null);
    if (playMode) sessionStorage.setItem(MODE_KEY, playMode);
    else sessionStorage.removeItem(MODE_KEY);
  } catch { /* Play mode still lives in memory for this tab. */ }
}

const online = createUsOnlineController({
  app,
  dialog,
  announcement,
  getCards: () => cards,
  onExit: () => {
    selectedGame = null;
    playMode = null;
    savePlayMode();
    render(true);
    app.querySelector('[data-action="choose-live"]')?.focus();
  },
  howtoHref: 'howto.html',
});

const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const plus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
const minus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';

function header(active) {
  const help = selectedGame ? guideButton : '<a class="us-text-link" href="howto.html">遊び方</a>';
  const tools = active ? sessionTools(together ? together.progress : progress()) : '';
  return `<header class="us-header"><a class="us-brand" href="../"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Us</span>${playMode === 'live' ? ' <span class="brand-live">Live</span>' : ''}</a>${help}${tools}</header>`;
}
function notices() { return !together && notice ? `<p class="us-notice" role="status">${escape(notice)}</p>` : ''; }
function shell(content, active = false) {
  const category = selectedGame;
  if (category) app.dataset.game = category;
  else delete app.dataset.game;
  const previous = app.querySelector('#question-card');
  const template = document.createElement('template');
  template.innerHTML = `${header(active)}<main id="us-main"${active ? ' class="us-session"' : ''}>${content}${notices()}</main>`;
  const next = template.content.querySelector('#question-card');
  const sameCard = previous && next && previous.dataset.questionId === next.dataset.questionId;
  const wasRevealed = previous?.classList.contains('is-revealed');
  const reveal = next?.classList.contains('is-revealed');
  if (sameCard) {
    for (const side of ['front', 'back']) {
      const oldFace = previous.querySelector(`.question-card-${side}`);
      const newFace = next.querySelector(`.question-card-${side}`);
      oldFace.replaceChildren(...newFace.childNodes);
      oldFace.setAttribute('aria-label', newFace.getAttribute('aria-label'));
    }
    next.replaceWith(previous);
    updateQuestionCardSide(previous, wasRevealed);
  } else if (next) next.closest('.card-stage').classList.add('is-entering');
  app.classList.toggle('us-session-shell', active);
  app.classList.toggle('us-large-text', largeText);
  app.replaceChildren(template.content);
  if (sameCard) {
    // Keep the actual card and its 3D layer across state changes. Establish the
    // previous side before toggling so the shared flip transition can run.
    previous.getBoundingClientRect();
    updateQuestionCardSide(previous, reveal);
  }
}
function primary(label, action, extra = '') { return `<button class="us-primary" data-action="${action}" type="button" ${extra}>${label}</button>`; }

function readSavedGame() {
  let saved;
  try { saved = sessionStorage.getItem(STORAGE_KEY); } catch { storageAvailable = false; return; }
  if (!saved) return;
  const restored = restoreGame(saved, cards);
  if (restored) {
    const otherDeck = isUsDeck(queryDeck) && restored.audience !== queryDeck;
    // A fresh visit shouldn't expose a previous answer on a shared screen.
    if (roomParam || otherDeck || selectedGame !== 'predict' || savedSetup?.parked) {
      parkedGame = restored;
      if (!groupSize) names = restored.players.map(player => player.name);
      rounds = [1, 3, 5].includes(restored.initialRounds) ? restored.initialRounds : DEFAULT_ROUNDS;
      if (roomParam || playMode === 'live') return;
      if (!otherDeck) {
        savePlayMode();
        return;
      }
      playMode = 'offline';
      selectedGame = 'predict';
      const label = DECK_LABELS[restored.audience];
      notice = `「${label}」のゲームが残っています。前のゲームへ戻るか、新しいゲームをはじめられます。`;
      return;
    }
    game = restored;
    groupSize = game.players.length;
    audience = game.audience;
    names = game.players.map(player => player.name);
    rounds = [1, 3, 5].includes(game.initialRounds) ? game.initialRounds : DEFAULT_ROUNDS;
    // Persist migrated saves (e.g. version 3) so a reload does not repeat it.
    saveGame();
  } else {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { storageAvailable = false; }
    notice = '前のゲームを読み込めませんでした。内容の更新や保存状態の変更があったため、新しくはじめてください。';
  }
}
function saveGame() {
  try {
    if (game) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    storageAvailable = false;
  }
  if (!storageAvailable && game) notice = 'このブラウザでは、再読み込みするとゲームが終了します。';
}

function modeChoice() {
  const picker = playMode === 'offline';
  const content = picker
    ? `<h1 class="us-hero-title us-menu-title" tabindex="-1">遊び方を選ぶ<span>この端末${groupSize ? '・' + groupSize + '人' : ''}</span></h1>
       ${gameMenu()}
       <div class="us-actions"><button class="us-text-button" data-action="back-to-mode" type="button">← 端末を選び直す</button></div>`
    : welcome();
  shell(`${content}
    ${parkedGame ? '<div class="us-actions"><button class="us-secondary" data-action="resume" type="button">前のゲームへ戻る</button></div>' : ''}
    ${seriesReturn}`);
}

function setup() {
  const decks = Object.entries(DECK_LABELS).map(([value, label]) => `<button class="us-deck" type="button" data-deck="${value}" aria-pressed="${audience === value}">${audience === value ? check : ''}${label}</button>`).join('');
  if (setupStep === 'deck' && audience) setupStep = groupSize ? 'rounds' : 'people';
  const peopleChosen = setupStep === 'rounds' || setupStep === 'ready';
  const ready = setupStep === 'ready';
  const people = [2, 3, 4, 5, 6].map(value => `<button class="us-deck us-round" type="button" data-people="${value}" aria-pressed="${peopleChosen && names.length === value}">${value}人</button>`).join('');
  const lengths = [1, 3, 5].map(value => `<button class="us-deck us-round" type="button" data-rounds="${value}" aria-pressed="${ready && rounds === value}">${value}周</button>`).join('');
  const total = names.length * rounds;
  shell(`${gameHeading('predict')}
    <fieldset class="us-fieldset"><legend>誰と遊ぶ？</legend><div class="us-decks">${decks}</div></fieldset>
    ${setupStep !== 'deck' ? `<fieldset class="us-fieldset"><legend>何人で遊ぶ？</legend>
      <div class="us-rounds us-people">${people}</div>
      ${peopleChosen ? `<p class="us-helper" id="us-people-help" aria-live="polite">${names.length}人で遊ぶ</p>` : ''}
    </fieldset>` : ''}
    ${peopleChosen ? `<fieldset class="us-fieldset"><legend>何周遊ぶ？</legend>
      <div class="us-rounds">${lengths}</div>
      ${ready ? `<p class="us-helper" id="us-rounds-help" aria-live="polite">1人${rounds}回ずつ主役・全${total}問</p>` : ''}
    </fieldset>` : ''}
    ${ready ? `<p class="us-goal" aria-live="polite">全${total}問・${total * (names.length - 1)}点満点。${majority(total * (names.length - 1))}点で勝ち！</p>
      ${setupError ? `<p class="us-error" role="alert">${escape(setupError)}</p>` : ''}
      <div class="us-start">${primary('はじめる', 'start')}</div>` : ''}
    <div class="us-actions">${parkedGame ? '<button class="us-secondary" data-action="resume" type="button">前のゲームへ戻る</button>' : ''}<button class="us-text-button" data-action="back-to-games" type="button">← ゲームを選び直す</button></div>`);
}

function chooseSetting(key, value) {
  if (key === 'deck') audience = value;
  if (key === 'people') names = Array.from({ length: Number(value) }, (_, index) => `プレイヤー${index + 1}`);
  if (key === 'rounds') rounds = Number(value);

  // Editing an earlier answer keeps the remaining choices intact.
  const advance = setupStep === key;
  if (advance) setupStep = { deck: groupSize ? 'rounds' : 'people', people: 'rounds', rounds: 'ready' }[key];
  setupError = '';
  render();
  const selected = app.querySelector(`[data-${key}="${value}"]`);
  selected.classList.add('is-picked');
  selected.focus({ preventScroll: true });
  if (advance) {
    const next = setupStep === 'ready' ? app.querySelector('.us-start') : selected.closest('fieldset').nextElementSibling;
    next.scrollIntoView({ block: 'nearest' });
    next.classList.add('is-arriving');
    announcement.textContent = next.querySelector('legend')?.textContent || app.querySelector('.us-goal').textContent;
  }
}

function progress() {
  const goal = majority((game.scoredTurns + totalTurns(game) - game.turnIndex) * guesserCount(game));
  const points = game.teamPoints + correctCount(game);
  return {
    round: `${Math.floor(game.turnIndex / game.players.length) + 1} / ${game.rounds} 周目`,
    turn: `${game.turnIndex % game.players.length + 1} / ${game.players.length} 人目`,
    score: `${points}点・${goal}点で勝ち`,
  };
}
function questionScreen() {
  const choosing = game.screen === 'choose';
  const card = currentCard(game, cards);
  if (game.screen === 'handoff') {
    shell(`<div class="us-turn-art">${gameArt('predict', 'private')}</div>
      <h1 class="us-page-title" tabindex="-1">スマホを渡してね</h1>
      <p class="us-instruction">答えを隠しました。主役以外の人が受け取ったら、質問タイムです。</p>
      <div class="us-actions us-handoff-actions">${primary('質問タイムへ', 'receive')}
        <button class="us-text-button" data-action="reselect" type="button">渡す前に答え直す</button>
        <button class="us-text-button" data-action="pass" aria-haspopup="dialog" type="button">この問いをパス</button></div>`, true);
    return;
  }
  const instruction = choosing
    ? `${escape(mainPlayer(game).name)}さんだけが画面を見て答えてね`
    : `${escape(mainPlayer(game).name)}さんに質問して、答えを予想しよう`;
  shell(`<p class="us-instruction">${instruction}</p>${gameCardMarkup(card, game, mainPlayer(game))}
    <div class="us-actions"><button class="us-text-button" data-action="pass" aria-haspopup="dialog" type="button">この問いをパス</button></div>`, true);
}
function revealScreen() {
  const next = game.turnIndex + 1 === totalTurns(game) ? '結果を見る' : (game.turnIndex + 1) % game.players.length === 0 ? '次の周へ' : '次の人へ';
  shell(`${gameCardMarkup(currentCard(game, cards), game, mainPlayer(game))}
    <div class="us-actions">${primary(next, 'advance')}<button class="us-text-button" data-action="toggle-condition" type="button" aria-pressed="${game.conditionOpen}">${game.conditionOpen ? '答えに戻る' : 'この条件ならどう？（おまけ）'}</button></div>`, true);
}
function results() {
  const questions = game.completedTurns.length ? `<section class="us-discoveries" aria-labelledby="us-discoveries-title"><h2 id="us-discoveries-title">今日の問い</h2><details><summary>問いを振り返る</summary><ul>${game.completedTurns.map(turn => `<li><strong>${escape(game.players.find(player => player.id === turn.playerId).name)}</strong><p>${escape(cards.find(card => card.id === turn.questionId).prompt)}</p></li>`).join('')}</ul></details></section>` : '';
  shell(`${resultHeading('predict', game.endedEarly)}<p class="us-intro">${game.endedEarly ? `${game.completedTurns.length}問を終えました。` : `${game.rounds}周、全${game.completedTurns.length}問を遊びました。<br>みんなの、意外な一面は見つかった？`}</p>
    ${game.scoredTurns && !game.endedEarly ? teamResult(game.teamPoints, game.scoredTurns * guesserCount(game)) : game.scoredTurns ? `<p class="us-goal">${game.scoredTurns * guesserCount(game)}点中${game.teamPoints}点</p>` : ''}
    ${questions}<div class="us-actions">
      ${primary('次のゲームを選ぶ', 'back-to-games')}
      ${game.endedEarly ? '' : '<button class="us-secondary" data-action="continue" type="button">残りの問いでもう1周</button>'}
      <button class="us-secondary" data-action="again" type="button">最初からもう一度</button>
      <button class="us-text-button" data-action="setup" type="button">メンバー・種類・周回数を変える</button>
    </div>`);
}

// Several people share one screen, and they may tap at the same moment.
function tapClock(button) {
  if (!together?.handle(button)) return;
  const done = !together.clock;
  if (together.rang) ringBell();
  render(done);
  if (!done) app.querySelector('[data-action="sync-press"]:enabled')?.focus({ preventScroll: true });
}

function render(moveFocus = false) {
  if (online.isActive()) return;
  draw(moveFocus);
  watchClock(app, together?.clock, {
    onStart: () => render(),
    onBell: () => {
      const rang = together.ring();
      if (rang) ringBell();
      render(rang);
    },
  });
}

function draw(moveFocus) {
  app.setAttribute('aria-busy', String(loadState === 'loading'));
  if (loadState === 'loading') shell('<h1 class="us-page-title" tabindex="-1">問いを読み込んでいます。</h1>');
  else if (loadState === 'unpublished') shell('<h1 class="us-page-title" tabindex="-1">公開準備中です。</h1><p class="us-intro">Omoi for Usは、ただいま公開に向けて準備しています。</p><div class="us-actions"><a class="us-secondary" href="../">シリーズ選択へ戻る</a></div>');
  else if (loadState === 'error') shell(`<h1 class="us-page-title" tabindex="-1">問いを読み込めませんでした。</h1><p class="us-error" role="alert">${escape(loadError)}</p><div class="us-actions">${primary('もう一度読み込む', 'retry')}</div>`);
  else if (together) shell(together.render(), together.active);
  else if (!game) {
    if (!selectedGame) modeChoice();
    else setup();
  }
  else if (game.screen === 'results') results();
  else if (game.screen === 'score') revealScreen();
  else questionScreen();
  if (moveFocus) {
    // The question card has its own flip. Handoffs must hide the answer immediately.
    if (!app.querySelector('#question-card, .us-turn-art, .us-menu-title') && game?.screen !== 'handoff') {
      app.querySelector('main')?.classList.add('is-arriving');
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    const card = app.querySelector('#question-card');
    if (card && (game?.screen !== 'score' || game.conditionOpen)) focusQuestionCard(card, game?.conditionOpen);
    else app.querySelector('.question-card-face[aria-hidden="false"] .us-score-title, main h1')?.focus({ preventScroll: true });
  }
}

function act(action) {
  const next = advanceGame(game, action, cards);
  if (next === game) return;
  game = next;
  notice = '';
  saveGame();
  render(true);
  if (action.type === 'PASS') announcement.textContent = '同じ主役で、新しい問いを引きました。';
}
function returnToGames() {
  const previous = selectedGame;
  selectedGame = null;
  together = null;
  if (game) {
    game = null;
    saveGame();
  }
  if (dialog.open) dialog.close();
  setupStep = 'deck';
  setupError = '';
  if (groupSize) useGroupSize(groupSize);
  savePlayMode();
  render(true);
  app.querySelector(`[data-action="choose-game"][data-category="${previous}"]`)?.focus({ preventScroll: true });
}
window.addEventListener('pagehide', () => {
  closeGuide();
  closeActionConfirm();
  // Do not restore a private vote from the back/forward cache.
  if (together) {
    together = null;
    selectedGame = null;
    render();
  }
});
dialog.addEventListener('close', () => { dialog.querySelector('p').textContent = defaultFinishCopy; });

app.addEventListener('input', event => {
  const input = event.target.closest('[data-name-index]');
  if (input && !game) names[Number(input.dataset.nameIndex)] = input.value;
});

// A second finger never gets a click of its own.
document.addEventListener('pointerdown', event => {
  const button = event.target.closest?.('[data-action="sync-press"]');
  if (button && !button.disabled && event.button === 0 && !online.isActive()) tapClock(button);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && together?.interrupt()) render();
});

document.addEventListener('click', event => {
  if (online.isActive()) return;
  if (selectedGame === 'clock') prepareBell();
  const button = event.target.closest('button');
  if (!button || button.disabled || (!app.contains(button) && !dialog.contains(button))) return;
  if (button.dataset.action === 'sync-press') return tapClock(button);
  if (event.detail > 1 && (together || game)) return;
  if (button.dataset.action === 'show-intro') {
    openGuide(together?.category ?? 'predict');
    return;
  }
  if (together && button.dataset.action === 'sync-accuse') {
    confirmVote(button, together.players, () => { if (together?.handle(button)) render(true); });
    return;
  }
  if (together && button.dataset.action?.startsWith('sync-')) {
    if (!together.handle(button)) return;
    if (button.dataset.action === 'sync-start') {
      useGroupSize(together.count);
      savePlayMode();
    }
    const count = button.dataset.count;
    render(!count);
    if (['sync-start', 'sync-again', 'sync-ready'].includes(button.dataset.action) && together.opening) openGuide(together.category);
    if (count) app.querySelector(`[data-action="sync-count"][data-count="${count}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (!game && playMode === 'offline') {
    for (const key of ['deck', 'people', 'rounds']) {
      if (button.dataset[key]) return chooseSetting(key, button.dataset[key]);
    }
  }
  if (button.dataset.choice && game) { act({ type: 'ANSWER', choice: button.dataset.choice }); return; }
  switch (button.dataset.action) {
    case 'choose-game': {
      if (playMode !== 'offline' || game || loadState !== 'ready') break;
      selectedGame = button.dataset.category;
      if (isSyncGame(selectedGame)) {
        together = createTogetherCards(selectedGame, { primary, escape }, groupSize ?? 4);
      }
      announcement.textContent = '';
      savePlayMode();
      render(true);
      break;
    }
    case 'choose-live':
      if (!game) {
        playMode = 'live';
        savePlayMode();
        online.enter();
      }
      break;
    case 'choose-offline':
      if (!game) {
        playMode = 'offline';
        savePlayMode();
        render(true);
      }
      break;
    case 'back-to-mode':
      if (!game) {
        selectedGame = null;
        setupStep = 'deck';
        audience = isUsDeck(queryDeck) ? queryDeck : null;
        playMode = null;
        savePlayMode();
        render(true);
        app.querySelector('[data-action="choose-offline"]')?.focus();
      }
      break;
    case 'add-player':
      if (!game && names.length < 6) { names.push(nextPlayerName(names)); render(); app.querySelector(`[data-name-index="${names.length - 1}"]`)?.focus(); }
      break;
    case 'remove-player':
      if (!game && names.length > 2) { names.splice(Number(button.dataset.index), 1); render(); app.querySelector('[data-action="add-player"]')?.focus(); }
      break;
    case 'start':
    case 'again':
      if (button.dataset.action === 'start' && setupStep !== 'ready') break;
      if (loadState !== 'ready' || (game && game.screen !== 'results')) break;
      try {
        game = createGame({ names, audience, rounds }, cards);
        parkedGame = null;
        const url = new URL(location.href); url.searchParams.set('deck', audience); history.replaceState(null, '', url);
        names = game.players.map(player => player.name);
        groupSize = names.length;
        setupError = ''; notice = ''; savePlayMode(); saveGame(); render(true);
        openGuide('predict');
      } catch (error) { setupError = error.message; render(); }
      break;
    case 'back-to-games':
      if (!together?.active && (!game || game.screen === 'results')) returnToGames();
      break;
    case 'setup':
      if (game?.screen === 'results') {
        game = null;
        setupStep = 'ready';
        notice = '';
        saveGame();
        render(true);
      }
      break;
    case 'resume':
      if (parkedGame && !game) {
        game = parkedGame; parkedGame = null; audience = game.audience;
        playMode = 'offline';
        selectedGame = 'predict';
        groupSize = game.players.length;
        savePlayMode();
        names = game.players.map(player => player.name);
        rounds = [1, 3, 5].includes(game.initialRounds) ? game.initialRounds : DEFAULT_ROUNDS;
        const url = new URL(location.href); url.searchParams.delete('room'); url.searchParams.set('deck', audience); history.replaceState(null, '', url);
        notice = ''; saveGame(); render(true);
      }
      break;
    case 'set-text-size': setTextSize(app, button.dataset.size); break;
    case 'set-bell': setBell(app, button.dataset.bell === 'on'); break;
    case 'receive': act({ type: 'RECEIVE' }); break;
    case 'reselect': act({ type: 'RESELECT' }); break;
    case 'reveal': act({ type: 'REVEAL', prediction: Number(button.dataset.prediction) }); break;
    case 'toggle-condition': act({ type: 'TOGGLE_CONDITION' }); break;
    case 'advance': act({ type: 'ADVANCE' }); break;
    case 'continue': act({ type: 'CONTINUE' }); break;
    case 'pass':
      confirmAction({
        title: 'この問いをパスしますか？',
        description: '今の答えは残りません。同じ主役で新しい問いを引きます。',
        confirmLabel: 'パスする',
        onConfirm: () => act({ type: 'PASS' }),
      });
      break;
    case 'finish':
      if (together || (game && game.screen !== 'results')) {
        if (together) dialog.querySelector('p').textContent = '選択と得点を消して、ゲーム一覧に戻ります。';
        closeSessionTools(app);
        dialog.showModal();
      }
      break;
    case 'confirm-finish':
      if (together) return returnToGames();
      dialog.close(); act({ type: 'FINISH' }); break;
    case 'cancel-finish': dialog.close(); break;
    case 'retry': load(); break;
  }
});

async function load() {
  loadState = 'loading'; render();
  try {
    const playable = await loadUsCards();
    if (!playable.available) { loadState = 'unpublished'; render(); return; }
    cards = playable.cards;
    readSavedGame();
    if (game) {
      playMode = 'offline';
      savePlayMode();
      loadState = 'ready';
      render();
      return;
    }
    const resumedOnline = playMode === 'live' && isReloadNavigation() && await online.tryResume();
    if (resumedOnline) {
      playMode = 'live';
      savePlayMode();
      loadState = 'ready';
      return;
    }
    if (online.getNotice()) {
      playMode = 'live';
      savePlayMode();
      loadState = 'ready';
      online.enter({ keepNotice: true });
      return;
    }
    if (roomParam) {
      playMode = 'live';
      savePlayMode();
      loadState = 'ready';
      online.enter({ action: 'join', roomCode: roomParam });
      return;
    }
    if (playMode === 'live') {
      loadState = 'ready';
      online.enter();
      return;
    }
    loadState = 'ready'; render();
    app.querySelector('main')?.classList.add('is-arriving');
    if (!playMode) savePlayMode();
  } catch (error) {
    loadState = 'error';
    loadError = error instanceof SyntaxError ? '質問データの形式を確認してください。' : error.message;
    render();
  }
}

load();

import { createGame, advanceGame, currentCard, mainPlayer, restoreGame, nextPlayerName, totalTurns, DEFAULT_ROUNDS, STORAGE_KEY } from './game-engine.mjs?v=us-games-4';
import { DECK_LABELS, isUsDeck, loadUsCards } from './deck.mjs';
import { gameCardMarkup } from './card-view.mjs?v=us-games-4';
import { updateQuestionCardSide, focusQuestionCard } from '../shared/question-card.mjs?v=couples-live-2';
import { createUsOnlineController } from './us-online.mjs?v=us-games-4';
import { isReloadNavigation } from '../shared/navigation.mjs?v=couples-live-5';

import { gameMenu } from './menu.mjs?v=us-games-4';
import { majority, teamResult } from './score.mjs?v=us-games-4';
import { createTogetherCards } from './play-together.mjs?v=us-games-4';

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
const INTRO_KEY = 'omoi-for-us:intro:v1';
const MODE_KEY = 'omoi-for-us:play-mode:v1';
let showIntro = true;
try { showIntro = sessionStorage.getItem(INTRO_KEY) !== 'true'; } catch { /* Show the introduction when storage is unavailable. */ }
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
let selectedGame = null;
const defaultFinishCopy = dialog.querySelector('p').textContent;
let loadState = 'loading';
let loadError = '';
let setupError = '';
let notice = '';
let storageAvailable = true;
let largeText = false;
try { largeText = sessionStorage.getItem('omoi-for-us:large-text') === 'true'; } catch { /* Use the default display when storage is unavailable. */ }

function savePlayMode() {
  try {
    if (playMode && !(playMode === 'offline' && parkedGame)) sessionStorage.setItem(MODE_KEY, playMode);
    else sessionStorage.removeItem(MODE_KEY);
  } catch { /* Play mode still lives in memory for this tab. */ }
}

const online = createUsOnlineController({
  app,
  dialog,
  announcement,
  getCards: () => cards,
  onExit: category => {
    selectedGame = category;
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

function header(active = false) {
  const help = !game && playMode === 'offline' && !showIntro
    ? '<button class="us-text-button" data-action="show-intro" type="button">遊び方</button>'
    : `<a class="us-text-link" href="howto.html">${!game && playMode === 'offline' && showIntro ? '詳しい遊び方' : '遊び方'}</a>`;
  return `<header class="us-header"><a class="us-brand" href="../"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Us</span>${playMode === 'live' ? ' <span class="brand-live">Live</span>' : ''}</a>${active
    ? `<div class="us-header-actions"><button class="us-text-button" data-action="toggle-large-text" type="button" aria-pressed="${largeText}">${largeText ? '標準に戻す' : '大きく表示'}</button><button class="us-text-button" data-action="finish" type="button">ここで終える</button></div>`
    : help}</header>`;
}
function notices() { return !together && notice ? `<p class="us-notice" role="status">${escape(notice)}</p>` : ''; }
function shell(content, active = false) {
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
    if (roomParam || otherDeck || playMode !== 'offline') {
      parkedGame = restored;
      names = restored.players.map(player => player.name);
      rounds = [1, 3, 5].includes(restored.initialRounds) ? restored.initialRounds : DEFAULT_ROUNDS;
      showIntro = false;
      if (roomParam || playMode === 'live') return;
      if (!otherDeck) {
        savePlayMode();
        return;
      }
      playMode = 'offline';
      const label = DECK_LABELS[restored.audience];
      notice = `「${label}」のゲームが残っています。前のゲームへ戻るか、新しいゲームをはじめられます。`;
      return;
    }
    game = restored;
    audience = game.audience;
    names = game.players.map(player => player.name);
    rounds = [1, 3, 5].includes(game.initialRounds) ? game.initialRounds : DEFAULT_ROUNDS;
    showIntro = false;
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
  shell(`${gameMenu(selectedGame)}
    ${parkedGame ? '<div class="us-actions"><button class="us-secondary" data-action="resume" type="button">前のゲームへ戻る</button></div>' : ''}`);
}

function introduction() {
  shell(`<h1 class="us-page-title" tabindex="-1">遊び方</h1><p class="us-goal">主役の答えを当てて、半分より多く正解したら勝ち！</p>
    <ol class="us-tutorial" role="list">
      <li><h2>主役がこっそり答える</h2><p>例「好きなおかずは最後に食べたい」。主役だけが画面を見て、賛成か反対を選びます。</p></li>
      <li><h2>ほかの人にスマホを渡す</h2><p>受け取った人が「予想をはじめる」を押したら、主役の答えは変えられません。みんなで相談して予想をひとつ決めよう。</p></li>
      <li><h2>当たればチームに1点</h2><p>予想を押すと答えが出ます。理由も当たっていたか、主役に聞いてみよう。</p></li>
      <li><h2>次の人が主役に</h2><p>全員が主役になったら1周。たとえば4人で1周なら、4問中3点で勝ち！</p></li>
    </ol><div class="us-start">${primary('メンバーを決める', 'intro-next')}</div><div class="us-actions"><button class="us-text-button" data-action="back-to-mode" type="button">← あそびかたを選び直す</button></div>`);
}

function setup() {
  const decks = Object.entries(DECK_LABELS).map(([value, label]) => `<button class="us-deck" type="button" data-deck="${value}" aria-pressed="${audience === value}">${audience === value ? check : ''}${label}</button>`).join('');
  const peopleChosen = setupStep === 'rounds' || setupStep === 'ready';
  const ready = setupStep === 'ready';
  const people = [2, 3, 4, 5, 6].map(value => `<button class="us-deck us-round" type="button" data-people="${value}" aria-pressed="${peopleChosen && names.length === value}">${value}人</button>`).join('');
  const lengths = [1, 3, 5].map(value => `<button class="us-deck us-round" type="button" data-rounds="${value}" aria-pressed="${ready && rounds === value}">${value}周</button>`).join('');
  const total = names.length * rounds;
  shell(`<h1 class="us-hero-title" tabindex="-1">なんて答える？</h1><p class="us-intro">スマホを持っている人から時計回りに主役を交代。ほかの人で相談して、主役の答えを当てたら1点！</p>
    <fieldset class="us-fieldset"><legend>誰と遊ぶ？</legend><div class="us-decks">${decks}</div></fieldset>
    ${setupStep !== 'deck' ? `<fieldset class="us-fieldset"><legend>何人で遊ぶ？</legend>
      <div class="us-rounds us-people">${people}</div>
      ${peopleChosen ? `<p class="us-helper" id="us-people-help" aria-live="polite">${names.length}人で遊ぶ</p>` : ''}
    </fieldset>` : ''}
    ${peopleChosen ? `<fieldset class="us-fieldset"><legend>何周遊ぶ？</legend>
      <div class="us-rounds">${lengths}</div>
      ${ready ? `<p class="us-helper" id="us-rounds-help" aria-live="polite">1人${rounds}回ずつ主役・全${total}問</p>` : ''}
    </fieldset>` : ''}
    ${ready ? `<p class="us-goal" aria-live="polite">全${total}問中、${majority(total)}点で勝ち！</p>
      ${setupError ? `<p class="us-error" role="alert">${escape(setupError)}</p>` : ''}
      <div class="us-start">${primary('はじめる', 'start')}</div>` : ''}
    <div class="us-actions">${parkedGame ? '<button class="us-secondary" data-action="resume" type="button">前のゲームへ戻る</button>' : ''}<button class="us-text-button" data-action="back-to-mode" type="button">← あそびかたを選び直す</button></div>`);
}

function chooseSetting(key, value) {
  if (key === 'deck') audience = value;
  if (key === 'people') names = Array.from({ length: Number(value) }, (_, index) => `プレイヤー${index + 1}`);
  if (key === 'rounds') rounds = Number(value);

  // Editing an earlier answer keeps the remaining choices intact.
  const advance = setupStep === key;
  if (advance) setupStep = { deck: 'people', people: 'rounds', rounds: 'ready' }[key];
  setupError = '';
  render();
  const selected = app.querySelector(`[data-${key}="${value}"]`);
  selected.focus({ preventScroll: true });
  if (advance) {
    const next = setupStep === 'ready' ? app.querySelector('.us-start') : selected.closest('fieldset').nextElementSibling;
    next.scrollIntoView({ block: 'nearest' });
    announcement.textContent = next.querySelector('legend')?.textContent || app.querySelector('.us-goal').textContent;
  }
}

function progress() {
  const goal = majority(game.scoredTurns + totalTurns(game) - game.turnIndex);
  const points = game.teamPoints + (game.prediction && game.prediction === game.answer ? 1 : 0);
  return `<p class="us-progress"><span>${Math.floor(game.turnIndex / game.players.length) + 1} / ${game.rounds} 周目</span><span>${game.turnIndex % game.players.length + 1} / ${game.players.length} 人目</span><span>${escape(mainPlayer(game).name)}の番</span><span>${points}点・${goal}点で勝ち</span></p>`;
}
function questionScreen() {
  const choosing = game.screen === 'choose';
  const card = currentCard(game, cards);
  if (game.screen === 'handoff') {
    shell(`${progress()}<h1 class="us-page-title" tabindex="-1">スマホを渡してね</h1>
      <p class="us-instruction">答えを隠しました。主役以外の人が受け取ったら、予想を始めてください。</p>
      <div class="us-actions">${primary('予想をはじめる', 'receive')}
        <button class="us-text-button" data-action="reselect" type="button">渡す前に答え直す</button>
        <button class="us-text-button" data-action="pass" type="button">この問いをパス</button></div>`, true);
    return;
  }
  const instruction = choosing
    ? `<span>${escape(mainPlayer(game).name)}さんだけが画面を見て、</span><span>2択から選んでください。選ぶと隠れます。</span>`
    : '<span>主役はヒントを出さずに待ってね。</span><span>ほかの人で相談して、予想をひとつ選ぼう！</span>';
  shell(`${progress()}<p class="us-instruction">${instruction}</p>${gameCardMarkup(card, game, mainPlayer(game))}
    <div class="us-actions">${choosing ? '' : `<div class="us-predictions">${card.options.map((option, i) => primary(`${escape(option.text)}と予想`, 'reveal', `data-prediction="${i + 1}"`)).join('')}</div>`}
    <button class="us-text-button" data-action="pass" type="button">この問いをパス</button></div>`, true);
}
function revealScreen() {
  const next = game.turnIndex + 1 === totalTurns(game) ? '結果を見る' : (game.turnIndex + 1) % game.players.length === 0 ? '次の周へ' : '次の人へ';
  shell(`${progress()}${gameCardMarkup(currentCard(game, cards), game, mainPlayer(game))}
    <div class="us-actions">${primary(next, 'advance')}<button class="us-text-button" data-action="toggle-condition" type="button" aria-pressed="${game.conditionOpen}">${game.conditionOpen ? '答えに戻る' : 'この条件ならどう？（おまけ）'}</button></div>`, true);
}
function results() {
  const questions = game.completedTurns.length ? `<section class="us-discoveries" aria-labelledby="us-discoveries-title"><h2 id="us-discoveries-title">今日の問い</h2><details><summary>問いを振り返る</summary><ul>${game.completedTurns.map(turn => `<li><strong>${escape(game.players.find(player => player.id === turn.playerId).name)}</strong><p>${escape(cards.find(card => card.id === turn.questionId).prompt)}</p></li>`).join('')}</ul></details></section>` : '';
  shell(`<h1 class="us-page-title" tabindex="-1">${game.endedEarly ? 'ここまでの結果' : '今回の結果'}</h1><p class="us-intro">${game.endedEarly ? `${game.completedTurns.length}問を終えました。` : `${game.rounds}周、全${game.completedTurns.length}問を遊びました。<br>みんなの、意外な一面は見つかった？`}</p>
    ${game.scoredTurns && !game.endedEarly ? teamResult(game.teamPoints, game.scoredTurns) : game.scoredTurns ? `<p class="us-goal">${game.scoredTurns}問中${game.teamPoints}点</p>` : ''}
    ${questions}<div class="us-actions">${game.endedEarly ? primary('もう一度', 'again') : `${primary('残りの問いでもう1周', 'continue')}<button class="us-secondary" data-action="again" type="button">最初からもう一度</button>`}<button class="us-text-button" data-action="setup" type="button">メンバー・種類・周回数を変える</button><button class="us-text-button" data-action="exit-results" type="button">あそびかたに戻る</button></div>`);
}

function render(moveFocus = false) {
  if (online.isActive()) return;
  app.setAttribute('aria-busy', String(loadState === 'loading'));
  if (loadState === 'loading') shell('<h1 class="us-page-title" tabindex="-1">問いを読み込んでいます。</h1>');
  else if (loadState === 'unpublished') shell('<h1 class="us-page-title" tabindex="-1">公開準備中です。</h1><p class="us-intro">Omoi for Usは、ただいま公開に向けて準備しています。</p><div class="us-actions"><a class="us-secondary" href="../">シリーズ一覧へ</a></div>');
  else if (loadState === 'error') shell(`<h1 class="us-page-title" tabindex="-1">問いを読み込めませんでした。</h1><p class="us-error" role="alert">${escape(loadError)}</p><div class="us-actions">${primary('もう一度読み込む', 'retry')}</div>`);
  else if (together) shell(together.render(), together.active);
  else if (!game) {
    if (playMode === null) modeChoice();
    else if (showIntro) introduction();
    else setup();
  }
  else if (game.screen === 'results') results();
  else if (game.screen === 'score') revealScreen();
  else questionScreen();
  if (moveFocus) {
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
function exitTogether() {
  const category = together.category;
  together = null;
  if (dialog.open) dialog.close();
  render(true);
  app.querySelector(`[data-action="choose-sync"][data-category="${category}"]`)?.focus();
}
window.addEventListener('pagehide', () => {
  // Do not restore a private vote from the back/forward cache.
  if (together) {
    together = null;
    render();
  }
});
dialog.addEventListener('close', () => { dialog.querySelector('p').textContent = defaultFinishCopy; });

app.addEventListener('input', event => {
  const input = event.target.closest('[data-name-index]');
  if (input && !game) names[Number(input.dataset.nameIndex)] = input.value;
});

document.addEventListener('click', event => {
  if (online.isActive()) return;
  const button = event.target.closest('button');
  if (!button || button.disabled || (!app.contains(button) && !dialog.contains(button))) return;
  if (event.detail > 1 && (together || game)) return;
  if (together && button.dataset.action?.startsWith('sync-')) {
    if (!together.handle(button)) return;
    const count = button.dataset.count;
    render(!count);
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
      const key = button.dataset.category;
      selectedGame = selectedGame === key ? null : key;
      modeChoice();
      const toggle = app.querySelector(`[data-action="choose-game"][data-category="${key}"]`);
      toggle.focus({ preventScroll: true });
      toggle.closest('.us-game-item').scrollIntoView({ block: 'nearest' });
      break;
    }
    case 'choose-sync':
      if (!game && loadState === 'ready') {
        together = createTogetherCards(button.dataset.category, { primary, escape });
        announcement.textContent = '';
        savePlayMode();
        render(true);
      }
      break;
    case 'choose-live':
      if (!game) {
        playMode = 'live';
        savePlayMode();
        online.enter({ category: button.dataset.category });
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
        selectedGame = 'predict';
        setupStep = 'deck';
        audience = isUsDeck(queryDeck) ? queryDeck : null;
        playMode = null;
        savePlayMode();
        render(true);
        app.querySelector('[data-action="choose-offline"]')?.focus();
      }
      break;
    case 'intro-next':
      if (!game) {
        showIntro = false;
        try { sessionStorage.setItem(INTRO_KEY, 'true'); } catch { /* The introduction still closes in memory. */ }
        render(true);
      }
      break;
    case 'show-intro':
      if (!game) { showIntro = true; render(true); }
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
        setupError = ''; notice = ''; savePlayMode(); saveGame(); render(true);
      } catch (error) { setupError = error.message; render(); }
      break;
    case 'setup':
    case 'exit-results':
      if (game?.screen === 'results') {
        game = null;
        parkedGame = null;
        setupStep = 'deck';
        audience = isUsDeck(queryDeck) ? queryDeck : null;
        notice = '';
        saveGame();
        if (button.dataset.action === 'exit-results') {
          selectedGame = 'predict';
          playMode = null;
          savePlayMode();
        }
        render(true);
        app.querySelector('[data-action="choose-offline"]')?.focus();
      }
      break;
    case 'resume':
      if (parkedGame && !game) {
        game = parkedGame; parkedGame = null; audience = game.audience;
        playMode = 'offline';
        savePlayMode();
        names = game.players.map(player => player.name);
        rounds = [1, 3, 5].includes(game.initialRounds) ? game.initialRounds : DEFAULT_ROUNDS;
        const url = new URL(location.href); url.searchParams.delete('room'); url.searchParams.set('deck', audience); history.replaceState(null, '', url);
        notice = ''; saveGame(); render(true);
      }
      break;
    case 'toggle-large-text':
      largeText = !largeText;
      try { sessionStorage.setItem('omoi-for-us:large-text', String(largeText)); } catch { /* The display still changes in memory. */ }
      render(); app.querySelector('[data-action="toggle-large-text"]')?.focus({ preventScroll: true });
      break;
    case 'receive': act({ type: 'RECEIVE' }); break;
    case 'reselect': act({ type: 'RESELECT' }); break;
    case 'reveal': act({ type: 'REVEAL', prediction: button.dataset.prediction }); break;
    case 'toggle-condition': act({ type: 'TOGGLE_CONDITION' }); break;
    case 'advance': act({ type: 'ADVANCE' }); break;
    case 'continue': act({ type: 'CONTINUE' }); break;
    case 'pass': act({ type: 'PASS' }); break;
    case 'finish':
      if (together) {
        if (!together.active) return exitTogether();
        dialog.querySelector('p').textContent = '選択と得点を消して、ゲーム一覧に戻ります。';
        dialog.showModal();
      } else if (game && game.screen !== 'results') dialog.showModal();
      break;
    case 'confirm-finish':
      if (together) return exitTogether();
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
    const resumedOnline = isReloadNavigation() ? await online.tryResume() : false;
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
  } catch (error) {
    loadState = 'error';
    loadError = error instanceof SyntaxError ? '質問データの形式を確認してください。' : error.message;
    render();
  }
}

load();

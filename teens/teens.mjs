import { installSeriesGuide } from '../shared/series-guide.mjs?v=series-4';
import { seriesReturn } from '../shared/series-menu.mjs?v=terms-1';
import { stories, investigations, games, episodeArt, rolePickers } from './library.mjs?v=4';
import { mahoScenes, rikuScenes } from './discovery.mjs?v=10';
import { illustration } from './scenes/index.mjs?v=4';

const main = document.getElementById('take-for-app');
const support = document.getElementById('support');
const restoreGuide = installSeriesGuide(document.querySelector('.site-shell'));
const action = name => main.querySelector(`[data-action="${name}"]`);

function openSupport() {
  support.showModal();
  support.querySelector('.howto-content').scrollTop = 0;
}
const help = document.getElementById('help');
if (typeof support.showModal === 'function') {
  help.setAttribute('aria-haspopup', 'dialog');
  help.setAttribute('aria-controls', support.id);
  help.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    openSupport();
    event.preventDefault();
  });
}

function render(markup, focus = 'h1') {
  main.innerHTML = markup;
  if (!main.hasAttribute('aria-busy')) {
    window.scrollTo(0, 0);
    const target = main.querySelector(focus);
    target.focus({ preventScroll: true });
    if (focus !== 'h1') target.scrollIntoView({ block: 'nearest' });
  }
}

const cover = story => `<img src="covers/${story.id}.svg?v=3" alt="" width="320" height="180">`;
function paragraphs(text, notice) {
  return text.split('\n').map((line, index) => {
    if (index === notice?.paragraph) {
      return `<p class="notice"><strong>${notice.sender}<small>たった今</small></strong>${line}</p>`;
    }
    return /^「.*」$/.test(line) ? `<p class="voice">${line}</p>` : `<p>${line}</p>`;
  }).join('');
}
function closingChat({ intro, messages, draft, closing }) {
  return `<div class="closing-chat">
    <p>${intro}</p>
    <div class="chat-messages">
      ${messages.map(({ from, text }) => `
        <p class="${from === '僕' ? 'outgoing' : 'incoming'}"><span class="chat-sender">${from}：</span>${text}</p>`).join('')}
    </div>
    <p class="chat-draft"><small>未送信</small>${draft}</p>
    ${paragraphs(closing)}
  </div>`;
}

const next = (name, label) => `<button class="primary-button" data-action="${name}">${label}</button>`;

function storyBackground(background) {
  if (!background) return '';
  return `<details class="background">
    <summary>物語の背景と参考資料</summary>
    <p>${background.note}</p>
    <p>登場人物や会話、結末は架空のものです。</p>
    <ul>${background.sources.map(({ name, url }) =>
      `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul>
  </details>`;
}

function menu(previous) {
  render(`
    <section class="shelf">
      <h1 tabindex="-1">あの日、何を見落とした？</h1>
      <p class="intro">全${stories.length}話。言葉を選んで、相手の視点も読んでみよう。</p>
      <details id="topics">
        <summary>性に関する話を含みます。各話の内容を確認</summary>
        <dl>${stories.map(story => `<dt>第${story.number}話　${story.title}</dt><dd>${story.topic}</dd>`).join('')}</dl>
      </details>
      <div class="covers">
        ${stories.map(story => `
          <button data-story="${story.id}">
            ${cover(story)}
            <span><span class="play-type">第${story.number}話　${story.playType}</span>
              <strong>${story.title.replace(/、/g, '、<wbr>')}</strong><small>${story.teaser.replace(/[、。]|日の(?!夜)|のは|くれた|にだけ|いつも/g, '$&<wbr>')}</small></span>
          </button>`).join('')}
      </div>
      <p class="note">選んだ内容は保存も送信もしません。</p>
      ${seriesReturn}
    </section>`, previous ? `[data-story="${previous.id}"]` : 'h1');
  for (const [i, button] of main.querySelectorAll('[data-story]').entries()) {
    button.onclick = () => play(stories[i]);
  }
}

// The handlers for one visit own all progress, including both sides of the show.
function play(episode) {
  function page(heading, stage, content, back, style = '') {
    render(`
      <article class="chapter">
        <nav aria-label="物語のナビゲーション">
          ${back ? `<button class="text-button previous" data-action="back">${back === choose ? '視点を選ぶ' : 'ひとつ戻る'}</button>` : ''}
          ${choose && back && back !== choose ? '<button class="text-button" data-action="roles">視点を選ぶ</button>' : ''}
          <button class="text-button" data-action="menu">物語一覧へ</button>
        </nav>
        <section class="${style}">
          <p class="eyebrow">${stage}</p>
          <h1 tabindex="-1">${heading}</h1>
          ${content}
        </section>
      </article>`);
    action('menu').onclick = () => menu(episode);
    if (back) action('back').onclick = back;
    if (action('roles')) action('roles').onclick = choose;
  }

  const choose = rolePickers[episode.id]?.(episode, { main, page, action, cover, next, createReader });
  const open = choose ?? createReader(episode, page);
  open();
}

// Each reader keeps its own decisions, unlocked response and unfinished game.
function createReader(story, page, roles) {
  const puzzle = investigations[story.id];
  const game = games[story.id];
  const art = episodeArt(story, puzzle);
  const openingTitle = story.opening.title ?? story.title;
  let state = game?.create();
  let unlocked = false;
  const seen = new Set();

  function opening() {
    const scene = story.opening;
    page(openingTitle, scene.time, `
      ${art?.opening ?? illustration('opening')}
      <div class="prose">${paragraphs(scene.text, scene.notification)}</div>
      ${next('read', scene.action)}`, roles?.choose, 'opening');
    action('read').onclick = () => decide();
  }

  function gameAvailable(branch) {
    return puzzle.atFirstChoice ? !branch : Boolean(branch);
  }

  function choicesFor(branch) {
    const choices = (branch ?? story).choices;
    return gameAvailable(branch) && unlocked ? [...choices, puzzle.ending] : choices;
  }

  // Share the unlock, but track a branch-specific reply or follow-up separately.
  function choiceKey(branch, choice) {
    return choice === puzzle.ending && branch?.extraEnding ? branch.extraEnding : choice;
  }

  // Readers of the memory stories can distinguish a reply from a finished reflection.
  const reviewed = new Set();
  const totalEndings = game?.trackReview && story.choices.reduce((count, branch) => count + branch.choices.length, 1);
  function choiceStatus(branch, choice) {
    if (game?.trackReview && (branch || choice === puzzle.ending)) {
      if (reviewed.has(choice)) return '振り返り済み';
    } else if (seen.has(choiceKey(branch, choice))) {
      return '選択済み';
    }
    return choice === puzzle.ending ? '新しい選択肢' : '';
  }

  function choiceButtons(branch) {
    const buttons = choicesFor(branch).map((choice, i) => {
      const status = choiceStatus(branch, choice);
      return `<button data-choice="${i}"${choice === puzzle.ending ? ' class="extra-choice"' : ''}><span>
        ${status ? `<small>${status}</small>` : ''}${choice.label}
      </span></button>`;
    });
    return `<div class="options">${buttons.join('')}</div>`;
  }

  function bindChoices(branch) {
    const options = choicesFor(branch);
    for (const [i, button] of main.querySelectorAll('[data-choice]').entries()) {
      const choice = options[i];
      button.onclick = () => {
        seen.add(choiceKey(branch, choice));
        if (branch || choice === puzzle.ending) outcome(branch, choice);
        else decide(choice);
      };
    }
  }

  function decide(branch) {
    if (story.id === 'dm') return conversation();
    const scene = branch ?? story;
    page(openingTitle, scene.time, `
      ${art.decision(branch)}
      ${story.showReply && branch ? `<p class="outgoing">${branch.label}</p>` : ''}
      <div class="prose">${paragraphs(scene.text)}</div>
      ${gameAvailable(branch) && (!unlocked || game.replayLabel) ? `
        <button class="investigate" data-action="investigate">
          <span>${game.lead}</span><strong>${unlocked ? game.replayLabel : game.action}</strong>
        </button>` : ''}
      ${choiceButtons(branch)}`, branch ? () => decide() : opening);
    if (action('investigate')) action('investigate').onclick = () => investigate(branch);
    bindChoices(branch);
  }

  // The first episode has two conversations, with no puzzle or alternate ending.
  function conversation(index = 0, first, second) {
    const draw = key => illustration(key, first && story.choices.indexOf(first),
      second && puzzle.second.choices.indexOf(second));
    const scene = mahoScenes(story, puzzle, first, second)[index];
    const back = index ? () => conversation(index - 1, first, second) : opening;
    const again = () => conversation(index, first, second);
    const done = scene.key === 'end';
    const controls = scene.choices
      ? '<div class="options">' + scene.choices.map((choice, i) =>
        `<button data-choice="${i}"><span>${choice.label.replace(/([。？、]|……)/g, '$1<wbr>')}</span></button>`).join('') + '</div>'
      : done
        ? `${next('riku', '陸の視点で読む')}
          <button class="text-button rewind" data-action="answer">こたえを見る</button>`
        : next('next', '続きを読む');
    page(scene.title, scene.time, `
      ${draw(scene.key)}
      ${scene.reply ? `<p class="outgoing">${scene.reply}</p>` : ''}
      <div class="prose">${paragraphs(scene.text)}</div>
      ${controls}`, back, 'dm');

    if (scene.choices) {
      for (const [i, button] of main.querySelectorAll('[data-choice]').entries()) {
        const choice = scene.choices[i];
        button.onclick = () => scene.key === 'first'
          ? conversation(index + 1, choice)
          : conversation(index + 1, first, choice);
      }
    } else if (done) {
      action('riku').onclick = () => readRiku(first, second, again, draw);
      action('answer').onclick = () => answer(first, puzzle, { back: again, picture: draw('mahoAnswer') });
    } else {
      action('next').onclick = () => conversation(index + 1, first, second);
    }
  }

  function readRiku(first, second, returnToEnd, draw) {
    const scenes = rikuScenes(puzzle, first, second);
    function show(index) {
      const scene = scenes[index];
      const last = index === scenes.length - 1;
      page(scene.title, scene.time, `
        ${draw(scene.art)}
        <div class="prose">${paragraphs(scene.text)}</div>
        ${last ? next('answer', 'こたえを見る') : next('next', '続きを読む')}`,
        index ? () => show(index - 1) : returnToEnd, 'perspective');
      if (last) action('answer').onclick = () => answer(first, puzzle, { back: () => show(index), picture: draw('rikuAnswer') });
      else action('next').onclick = () => show(index + 1);
    }
    show(0);
  }

  // Only this visit owns the game state. Leaving the board for the story
  // keeps it, but returning to the shelf drops the whole play session.
  function investigate(branch, review) {
    const reopen = () => investigate(branch, review);
    page(game.title, review?.time ?? story.title, `
      ${art.game}
      ${review ? `<div class="prose">${paragraphs(game.lead)}</div>` : ''}
      ${game.guide && !unlocked ? `<p class="game-guide">${game.guide}</p>` : ''}
      <div class="board">${game.render(state)}</div>
      <p class="feedback" role="status"></p>
      ${next('check', game.submit)}
      <div class="game-actions">
        <button class="text-button" data-action="reset">初めから試す</button>
        <button class="text-button" data-action="skip">${review?.choiceLabel ?? '物語に戻る'}</button>
      </div>`, review?.back ?? (() => decide(branch)), `game game-${story.id}`);

    const board = main.querySelector('.board');
    const feedback = main.querySelector('.feedback');

    function showFeedback(text) {
      feedback.textContent = text || '';
      if (text) feedback.scrollIntoView({ block: 'nearest' });
    }
    board.onclick = event => {
      const move = event.target.closest('button[data-move]')?.dataset.move;
      if (!move) return;
      const message = game.move(state, move);
      board.dataset.lastMove = move;
      board.innerHTML = game.render(state);
      // Preserve the current control for repeated moves, including keyboard
      // input. If the scene changed, start at the next available action.
      const control = board.querySelector(`[data-move="${CSS.escape(move)}"]`);
      const target = (control?.disabled ? control.parentElement.querySelector('[data-move]:enabled') : control)
        ?? board.querySelector('[data-move]:enabled') ?? action('check');
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'nearest' });
      const panel = target.closest('.memory-card') ?? board;
      panel.querySelector('[data-reaction]')?.scrollIntoView({ block: 'nearest' });
      showFeedback(message);
    };
    action('reset').onclick = () => {
      state = game.create();
      reopen();
    };
    action('skip').onclick = () => decide(branch);
    action('check').onclick = () => {
      const hint = game.check(state);
      if (hint) showFeedback(hint);
      else discovery(branch, reopen);
    };
  }

  function discovery(branch, reopen) {
    page(game.resultTitle, story.title, `
      ${art.result}
      ${game.resultIntro ?? ''}
      <div class="prose">${paragraphs(game.result)}</div>
      ${next('unlock', unlocked ? '三つ目の選択肢に戻る' : game.unlockLabel ?? '新しい選択肢を開く')}`, reopen);
    action('unlock').onclick = () => {
      unlocked = true;
      decide(branch);
      const added = main.querySelector('[data-choice="2"]');
      added.focus({ preventScroll: true });
      added.scrollIntoView({ block: 'nearest' });
    };
  }

  // Both first choices can lead to the same unlocked ending, with a different reply.
  function endingParagraphs(branch, ending, field) {
    const extra = ending === puzzle.ending && branch?.extraEnding?.[field];
    return paragraphs(extra ? ending[field] + '\n' + extra : ending[field]);
  }

  // Only picking a reply starts a fresh reading of the ending.
  function outcome(branch, ending, laterOpened = false) {
    page(ending.title ?? story.title, ending.time, `
      ${art.outcome(ending)}
      ${story.showReply ? `<p class="outgoing">${ending.label}</p>` : ''}
      <div class="prose">${endingParagraphs(branch, ending, 'text')}</div>
      ${next('perspective', `${ending.perspective.who}の視点で見る`)}`,
      () => decide(branch));
    action('perspective').onclick = () => perspective(branch, ending, laterOpened);
  }

  function perspective(branch, ending, laterOpened = false, expand = false) {
    const other = ending.perspective;
    page(`${other.who}の視点`, other.time, `
      ${art.perspective(ending)}
      <div class="prose">${paragraphs(other.text)}</div>
      <details class="later">
        <summary>一週間後を読む<small>${story.author ?? '主人公'}の視点</small></summary>
        ${ending.laterTitle ? `<h2>${ending.laterTitle}</h2>` : ''}
        ${art.later(ending)}
        <div class="prose">${endingParagraphs(branch, ending, 'later')}</div>
      </details>
      ${story.epilogue ? next('epilogue', 'その後を読む') :
        next('answer', story.reflection ? 'この選択を振り返る' : 'こたえを見る')}`,
      () => outcome(branch, ending, laterOpened || later.open), 'perspective');
    const later = main.querySelector('details.later');
    if (expand) {
      later.open = true;
      later.querySelector('summary').focus();
    }
    if (story.epilogue) {
      action('epilogue').onclick = () => epilogue(branch, ending);
      return;
    }
    later.ontoggle = () => { laterOpened ||= later.open; };
    action('answer').onclick = () => answer(branch, ending, { laterOpened: laterOpened || later.open });
  }

  function epilogue(branch, ending) {
    const scene = story.epilogue;
    const intro = ending.epilogueIntro ?? scene.intro ?? '';
    page(scene.title, scene.time, `
      ${art.epilogue}
      <div class="prose">
        ${paragraphs(intro + scene.text)}
        ${scene.chat ? closingChat(scene.chat) : ''}
      </div>
      ${next('answer', story.reflection ? 'この選択を振り返る' : 'こたえを見る')}`, () => perspective(branch, ending));
    action('answer').onclick = () => answer(branch, ending, { back: () => epilogue(branch, ending) });
  }

  function answer(branch, ending, {
    laterOpened = false,
    back = () => perspective(branch, ending, laterOpened),
    picture = art?.answer(ending),
  } = {}) {
    const { reflection } = story;
    if (game?.trackReview) reviewed.add(ending);
    const showSummary = !laterOpened && ending.laterSummary;
    const heading = reflection ? reflection.question : story.answer;
    const content = reflection ? `
      ${paragraphs(branch?.reflectionContext ?? reflection.context)}
      <h2>この結末で考えたいこと</h2>
      ${showSummary ? `<p class="later-summary">
        ${story.author ? `<strong>一週間後　${story.author}の視点</strong><br>` : ''}${ending.laterSummary}</p>` : ''}
      ${showSummary && story.author ? '<button class="text-button" data-action="later">一週間後を詳しく読む</button>' : ''}
      ${paragraphs(ending.advice)}
      <h2>${reflection.exampleHeading ?? '気持ちを伝えるなら'}</h2>
      <blockquote>${ending.reflectionExample ?? branch?.reflectionExample ?? reflection.example}</blockquote>
      <h2>${reflection.nextHeading ?? 'もう少し考えてみる'}</h2>
      ${paragraphs(reflection.nextStep)}` : `
      <p>${ending.advice}</p>
      <div class="law-note">
        <h2>${story.crime}</h2>
        <p>${story.reason}</p>
        <a class="law" href="${story.lawUrl}" target="_blank" rel="noopener noreferrer">${story.law}（e-Gov）</a>
      </div>
      ${branch?.supportExample ? `
        <h2>${branch.supportExample.heading}</h2>
        <blockquote>${branch.supportExample.text}</blockquote>` : ''}
      <h2>もう関わっていたら</h2>
      <p>${story.repair}</p>`;
    const continuation = roles?.finish(ending);
    page(heading.replace(/([。、])/g, '$1<wbr>'), `「${story.title}」の${reflection ? '振り返り' : 'こたえ'}`, `
      ${picture ?? ''}
      ${content}
      ${storyBackground(story.background)}
      ${continuation ? next('continue', continuation.label) : ''}
      ${game?.trackReview ? `<p class="review-count">振り返った結末　${reviewed.size} / ${totalEndings}</p>` : ''}
      ${game?.trackReview && branch ? next('rechoose', '最後の返事を選び直す') : ''}
      <div class="ending-actions">
        <button class="secondary-button" data-action="support" aria-haspopup="dialog">相談先を見る</button>
        <button class="${continuation ? 'secondary' : 'primary'}-button" data-action="retry">最初の選択に戻る</button>
      </div>
      ${game && (!unlocked || game.replayLabel) ? `<button class="text-button rewind" data-action="search">${unlocked ? game.replayLabel : game.action}</button>` : ''}`,
      back, 'answer');
    if (continuation) action('continue').onclick = continuation.open;
    if (action('later')) action('later').onclick = () => perspective(branch, ending, true, true);
    if (action('rechoose')) action('rechoose').onclick = () => decide(branch);
    action('retry').onclick = () => decide();
    action('support').onclick = openSupport;
    if (game && (!unlocked || game.replayLabel)) {
      const review = game.fromReview && {
        ...game.fromReview,
        back: () => answer(branch, ending, { laterOpened, back, picture }),
      };
      action('search').onclick = () => investigate(puzzle.atFirstChoice ? undefined : branch, review);
    }
  }

  return opening;
}

menu();
main.removeAttribute('aria-busy');
restoreGuide();

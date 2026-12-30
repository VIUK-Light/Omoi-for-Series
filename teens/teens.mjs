import { installSeriesGuide } from '../shared/series-guide.mjs?v=series-4';
import { seriesReturn } from '../shared/series-menu.mjs?v=terms-1';
import { games } from './games/index.mjs?v=14';
import { stories } from './stories.mjs?v=33';
import { investigations } from './investigations.mjs?v=40';
import { mahoScenes, rikuScenes } from './discovery.mjs?v=10';
import { episodeArt, encore } from './scenes/episodes.mjs?v=16';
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

const cover = story => `<img src="covers/${story.id}.svg?v=2" alt="" width="320" height="180">`;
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

const playTypes = {
  dm: '真帆のあとに陸の視点へ', job: '演者とファンで遊ぶ', post: '放送卓を操作する', record: '時間を巻き戻す',
  call: '通話履歴をたどる', account: 'お金のメモを見返す', album: 'しおりを動かす', bike: '会話を地図でたどる',
};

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
      <p class="intro">全8話。言葉を選んで、相手の視点も読んでみよう。</p>
      <details id="topics">
        <summary>性に関する話を含みます。各話の内容を確認</summary>
        <dl>${stories.map(story => `<dt>${story.title}</dt><dd>${story.topic}</dd>`).join('')}</dl>
      </details>
      <div class="covers">
        ${stories.map(story => `
          <button data-story="${story.id}">
            ${cover(story)}
            <span><span class="play-type">${playTypes[story.id]}</span>
              <strong>${story.title.replace(/、/g, '、<wbr>')}</strong><small>${story.teaser.replace(/[、。]|日の(?!夜)|のは|くれた/g, '$&<wbr>')}</small></span>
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
          ${episode.fan && back && back !== choose ? '<button class="text-button" data-action="roles">視点を選ぶ</button>' : ''}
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

  if (!episode.fan) {
    const open = createReader(episode, page);
    return open();
  }

  const roles = {
    performer: { story: episode, name: '演者のレン', day: '金曜', line: 'あと一人予約してくれたら、ソロで歌える。' },
    fan: { story: episode.fan, name: 'ファンのミナ', day: '土曜', line: '推しから初めてのDM。あと三枚、買ってほしいって。' },
  };
  const { performer, fan } = roles;
  const bothRead = () => Boolean(performer.ending && fan.ending);
  for (const role of Object.values(roles)) {
    const other = role === performer ? fan : performer;
    role.open = createReader(role.story, page, {
      episode, choose,
      finish(ending) {
        role.ending = ending;
        return bothRead()
          ? { label: 'ふたりが見ていた景色を読む', open: together }
          : { label: other.name + 'で遊ぶ', open: other.open };
      },
    });
  }

  function choose() {
    const ready = bothRead();
    page('どちらの視点で遊ぶ？', '第2話　あとひとり', `
      ${cover(episode)}
      <p>地下アイドルのレンが迎える一周年ライブ。<br>九人目の予約を入れたのは、ファンのミナ。</p>
      <div class="options role-tickets">
        ${Object.entries(roles).map(([key, role]) => `
          <button data-role="${key}">
            <span class="role-stub">${role.day}</span>
            <span><small>${role.story.title}${role.ending ? '　読了' : ''}</small>
              <strong>${role.name}で遊ぶ</strong>${role.line}</span>
          </button>`).join('')}
      </div>
      <p class="role-note">${ready
        ? 'それぞれの視点で、最後に振り返りまで読んだ結末が反映されます。'
        : '両方の視点で振り返りまで進むと、最後の場面が読めます。'}</p>
      ${ready ? next('together', 'ふたりが見ていた景色を読む') : ''}`,
    null, 'opening roles');
    for (const button of main.querySelectorAll('[data-role]')) button.onclick = roles[button.dataset.role].open;
    if (ready) action('together').onclick = together;
  }

  function together() {
    page('ふたりが見ていた景色', '一周年ライブの夜を振り返る', `
      ${encore}
      <div class="show-view" data-view="fan">
        <h2>ミナから見たレン</h2>
        <p>${performer.ending.otherView}</p>
        <p>アンコールの最後、黄色いペンライトを二回振った。レンちゃん、私に手を振ってくれたのかな。</p>
      </div>
      <div class="show-view" data-view="performer">
        <h2>レンから見たミナ</h2>
        <p>黄色いペンライトが二回跳ねた。ミナだ。私も二回、手を振った。楽屋に戻って、運営から渡された文の最初に「ミナ」って入れて送った。次はリサ。</p>
        <p>${fan.ending.otherView}</p>
      </div>
      <h2>二週間後、ミナのスマホケースには、あの「バイト合格おめでとう！」のチェキが、裏返しで入っていた。</h2>
      ${next('choose', 'もう一度、視点を選ぶ')}`, choose, 'concert');
    action('choose').onclick = choose;
  }

  choose();
}

// Each reader keeps its own decisions, unlocked response and unfinished game.
function createReader(story, page, concert) {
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
      ${next('read', scene.action)}`, concert?.choose, 'opening');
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

  function choiceButtons(branch) {
    return `<div class="options">${choicesFor(branch).map((choice, i) => `
      <button data-choice="${i}"${choice === puzzle.ending ? ' class="extra-choice"' : ''}><span>
        ${seen.has(choiceKey(branch, choice)) ? '<small>選択済み</small>' : choice === puzzle.ending
          ? '<small>新しい選択肢</small>' : ''}
        ${choice.label}
      </span></button>`).join('')}</div>`;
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
      ${gameAvailable(branch) && !unlocked ? `
        <button class="investigate" data-action="investigate">
          <span>${game.lead}</span><strong>${game.action}</strong>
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
      board.querySelector('[data-reaction]')?.scrollIntoView({ block: 'nearest' });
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
      <div class="prose">${paragraphs(game.result)}</div>
      ${next('unlock', '新しい選択肢を開く')}`, reopen);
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

  function perspective(branch, ending, laterOpened = false) {
    const other = ending.perspective;
    page(`${other.who}の視点`, other.time, `
      ${art.perspective(ending)}
      <div class="prose">${paragraphs(other.text)}</div>
      <details class="later">
        <summary>一週間後を読む<small>主人公の視点</small></summary>
        ${ending.laterTitle ? `<h2>${ending.laterTitle}</h2>` : ''}
        ${art.later(ending)}
        <div class="prose">${endingParagraphs(branch, ending, 'later')}</div>
      </details>
      ${story.epilogue ? next('epilogue', 'その後を読む') :
        next('answer', story.reflection ? 'この選択を振り返る' : 'こたえを見る')}`,
      () => outcome(branch, ending, laterOpened || later.open), 'perspective');
    const later = main.querySelector('details.later');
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
    const heading = reflection ? reflection.question : story.answer;
    const content = reflection ? `
      ${paragraphs(branch?.reflectionContext ?? reflection.context)}
      <h2>この結末で考えたいこと</h2>
      ${!laterOpened && ending.laterSummary ? `<p class="later-summary">${ending.laterSummary}</p>` : ''}
      ${paragraphs(ending.advice)}
      <h2>${reflection.exampleHeading ?? '気持ちを伝えるなら'}</h2>
      <blockquote>${ending.reflectionExample ?? branch?.reflectionExample ?? reflection.example}</blockquote>
      <h2>${reflection.nextHeading ?? 'もう少し考えてみる'}</h2>
      <p>${reflection.nextStep}</p>` : `
      <p>${ending.advice}</p>
      <div class="law-note">
        <h2>${story.crime}</h2>
        <p>${story.reason}</p>
        <a class="law" href="${story.lawUrl}" target="_blank" rel="noopener noreferrer">${story.law}（e-Gov）</a>
      </div>
      <h2>${branch?.replyHeading ?? 'こんなふうに伝える'}</h2>
      <blockquote>${story.reply}</blockquote>
      <h2>もう関わっていたら</h2>
      <p>${story.repair}</p>`;
    const continuation = concert?.finish(ending);
    page(heading.replace(/([。、])/g, '$1<wbr>'), `「${story.title}」の${reflection ? '振り返り' : 'こたえ'}`, `
      ${picture ?? ''}
      ${content}
      ${storyBackground(story.background)}
      ${continuation ? next('continue', continuation.label) : ''}
      <div class="ending-actions">
        <button class="secondary-button" data-action="support" aria-haspopup="dialog">相談先を見る</button>
        <button class="${continuation ? 'secondary' : 'primary'}-button" data-action="retry">最初の選択に戻る</button>
      </div>
      ${game && !unlocked ? `<button class="text-button rewind" data-action="search">${game.action}</button>` : ''}`,
      back, 'answer');
    if (continuation) action('continue').onclick = continuation.open;
    action('retry').onclick = () => decide();
    action('support').onclick = openSupport;
    if (game && !unlocked) {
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

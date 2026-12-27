import { installSeriesGuide } from '../shared/series-guide.mjs?v=series-4';
import { seriesReturn } from '../shared/series-menu.mjs?v=terms-1';
import { games } from './games/index.mjs?v=3';
import { stories } from './stories.mjs?v=11';
import { investigations } from './investigations.mjs?v=13';
import { findPair, missingPair, pastSends } from './discovery.mjs?v=2';

const main = document.getElementById('take-for-app');
const support = document.getElementById('support');
const restoreGuide = installSeriesGuide(document.querySelector('.site-shell'));
const action = name => main.querySelector(`[data-action="${name}"]`);

function openSupport() {
  support.showModal();
  support.querySelector('.howto-content').scrollTop = 0;
}
document.getElementById('help').addEventListener('click', openSupport);

function render(markup, focus = 'h1') {
  main.innerHTML = markup;
  if (!main.hasAttribute('aria-busy')) {
    window.scrollTo(0, 0);
    const target = main.querySelector(focus);
    target.focus({ preventScroll: true });
    if (focus !== 'h1') target.scrollIntoView({ block: 'nearest' });
  }
}

const cover = story => `<img src="covers/${story.id}.svg" alt="" width="320" height="180">`;
function paragraphs(text, notice) {
  return text.split('\n').map((line, index) => {
    if (index === notice?.paragraph) {
      return `<p class="notice"><strong>${notice.sender}<small>たった今</small></strong>${line}</p>`;
    }
    return /^「.*」$/.test(line) ? `<p class="voice">${line}</p>` : `<p>${line}</p>`;
  }).join('');
}
const next = (name, label) => `<button class="primary-button" data-action="${name}">${label}</button>`;

const playTypes = {
  dm: '投稿と比べる', job: '演者とファンで遊ぶ', post: '放送卓を操作する', record: '時間を巻き戻す',
  login: '星を灯す', account: '兄弟の立場を入れ替える', album: 'しおりを動かす', bike: '会話を地図でたどる',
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
      <p class="intro">全8話。物語ごとのゲームで、もう一つの結末へ。</p>
      <details id="topics">
        <summary>性に関する話を含みます。各話の内容を確認</summary>
        <dl>${stories.map(story => `<dt>${story.title}</dt><dd>${story.topic}</dd>`).join('')}</dl>
      </details>
      <div class="covers">
        ${stories.map(story => `
          <button data-story="${story.id}">
            ${cover(story)}
            <span><span class="play-type">${playTypes[story.id]}</span>
              <strong>${story.title}</strong><small>${story.teaser.replace('、', '、<wbr>')}</small></span>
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
    performer: { story: episode, name: '演者のレン', day: '金曜', line: 'あと一人来てくれたら、私が歌える。' },
    fan: { story: episode.fan, name: 'ファンのミナ', day: '土曜', line: 'チェキを買わずに帰っても、私の名前を覚えててくれるかな。' },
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
      ${bothRead() ? next('together', 'ふたりが見ていた景色を読む') :
        '<p class="role-note">両方を遊ぶと、最後の場面が読めます。</p>'}`,
    null, 'opening roles');
    for (const button of main.querySelectorAll('[data-role]')) button.onclick = roles[button.dataset.role].open;
    if (bothRead()) action('together').onclick = together;
  }

  function together() {
    page('ふたりが見ていた景色', '土曜　一周年ライブ', `
      <div class="show-view" data-view="fan">
        <h2>ミナから見たレン</h2>
        <p>${performer.ending.otherView}</p>
        <p>アンコールの最後、黄色いペンライトを二回振った。レンちゃん、私に手を振ってくれたのかな。</p>
      </div>
      <div class="show-view" data-view="performer">
        <h2>レンから見たミナ</h2>
        <p>黄色い光が二回、ぴょん、ぴょんって跳ねた。あ、ミナちゃんだ。私も二回、手を振った。</p>
        <p>${fan.ending.otherView}</p>
      </div>
      <h2>次のライブで一言だけ話せるなら、ふたりはそれぞれ何を伝えたい？</h2>
      ${next('choose', 'もう一度、視点を選ぶ')}`, choose, 'concert');
    action('choose').onclick = choose;
  }

  choose();
}

// Each reader keeps its own decisions, unlocked response and unfinished game.
function createReader(story, page, concert) {
  const puzzle = investigations[story.id];
  const game = games[story.id];
  let state = game?.create();
  let unlocked = false;
  const seen = new Set();

  function opening() {
    const scene = story.opening;
    page(story.title, scene.time, `
      ${cover(concert?.episode ?? story)}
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

  function choiceButtons(branch) {
    return `<div class="options">${choicesFor(branch).map((choice, i) => `
      <button data-choice="${i}"><span>
        ${seen.has(choice) ? '<small>選択済み</small>' : choice === puzzle.ending
          ? `<small>新しい選択肢${choice.replay ? '　この先で時間を戻せます' : ''}</small>` : ''}
        ${choice.label}
      </span></button>`).join('')}</div>`;
  }

  function bindChoices(branch) {
    const options = choicesFor(branch);
    for (const [i, button] of main.querySelectorAll('[data-choice]').entries()) {
      const choice = options[i];
      button.onclick = () => {
        seen.add(choice);
        if (branch || choice === puzzle.ending) outcome(branch, choice);
        else decide(choice);
      };
    }
  }

  function decide(branch) {
    if (branch && puzzle.morning) {
      page(story.title, branch.time, `
        <div class="prose">${paragraphs(branch.text)}</div>
        ${next('night', '陸に「おやすみ、また明日」と返す')}`, () => decide());
      action('night').onclick = () => nextMorning(branch);
      return;
    }
    const scene = branch ?? story;
    page(story.title, scene.time, `
      <div class="prose">${paragraphs(scene.text)}</div>
      ${gameAvailable(branch) && !unlocked ? `
        <button class="investigate" data-action="investigate">
          <span>${game.lead}</span><strong>${game.action}</strong>
        </button>` : ''}
      ${choiceButtons(branch)}`, branch ? () => decide() : opening);
    if (action('investigate')) action('investigate').onclick = () => investigate(branch);
    bindChoices(branch);
  }

  let reply;
  let current;
  let doubt;
  const compared = new Set();
  const pairs = [];

  function nextMorning(branch) {
    const { morning } = puzzle;
    page('陸からのメッセージ', morning.time, `
      <div class="prose">${paragraphs(morning.text, { paragraph: 1, sender: '陸' })}</div>
      <div class="options">${morning.replies.map((option, i) =>
        `<button data-reply="${i}">${option.label}</button>`).join('')}</div>`, () => decide(branch));
    for (const button of main.querySelectorAll('[data-reply]')) {
      button.onclick = () => {
        reply = morning.replies[button.dataset.reply];
        talk(branch);
      };
    }
  }

  function talk(branch) {
    const { morning } = puzzle;
    page('陸とのトーク', '日曜　午前7時59分', `
      <div class="prose">
        <p class="outgoing">${reply.label}</p>
        ${paragraphs(reply.response)}
        ${paragraphs(morning.concern)}
        ${paragraphs(morning.thought)}
      </div>
      ${next('respond', morning.answer + 'と返す')}`, () => nextMorning(branch), 'dm');
    action('respond').onclick = () => readPost(branch);
  }

  function readPost(branch) {
    const { morning } = puzzle;
    page('陸とのトーク', '日曜　午前8時00分', `
      <div class="prose">
        <p class="outgoing">${morning.answer}</p>
        ${paragraphs(morning.followUp)}
      </div>
      <blockquote class="post"><small>陸から届いた投稿</small>${puzzle.caseText}</blockquote>
      <p>警察？　この子、何されたんだろう。</p>
      ${next('investigate', '投稿の続きを開く')}`, () => talk(branch), 'dm');
    action('investigate').onclick = () => messages(branch);
  }

  function messages(branch) {
    page(puzzle.question, '日曜　午前8時00分　／　陸への下書き', `
      <p class="lead">${puzzle.lead}</p>
      <p class="instruction" id="compare-help">陸に言いたいことを選んで、投稿と比べよう。</p>
      <div class="drafts" role="group" aria-labelledby="compare-help">
        ${puzzle.differences.map(item => `
          <button data-difference="${item.id}">${item.label}<small></small></button>`).join('')}
      </div>
      <div class="excerpt" role="status"></div>
      ${next('connect', '投稿の最後の一行を読む')}`, () => readPost(branch), 'phone dm');
    const excerpt = main.querySelector('.excerpt');
    const connect = action('connect');
    const buttons = main.querySelectorAll('[data-difference]');

    function update() {
      for (const button of buttons) {
        const id = button.dataset.difference;
        button.setAttribute('aria-pressed', current?.id === id);
        button.querySelector('small').textContent = compared.has(id) ? '同じだった' : '比べる';
      }
      if (current) {
        excerpt.innerHTML = `
          <blockquote class="post"><small>投稿の続き</small>${current.quote}</blockquote>
          <p>${current.thought}</p>`;
      }
      connect.disabled = compared.size < 2;
      connect.textContent = connect.disabled
        ? (compared.size ? 'あと一つ、比べてみよう' : '二つ比べると、先に進めます')
        : '投稿の最後の一行を読む';
    }
    for (const [i, button] of buttons.entries()) {
      button.onclick = () => {
        current = puzzle.differences[i];
        compared.add(current.id);
        update();
        excerpt.scrollIntoView({ block: 'nearest' });
      };
    }
    update();
    connect.onclick = () => sentences(branch);
  }

  function sentences(branch) {
    page('一つだけ、違うところがあった。', '日曜　午前8時03分　／　真帆のメモ', `
      <blockquote class="post"><small>投稿の最後の一行</small>${puzzle.lastLine}</blockquote>
      <p class="lead">やっと、陸に言い返せる。最後の一文を、私たちの名前で書き直してみた。</p>
      <h2>裏アカでのやりとり</h2>
      <p class="instruction" id="pair-help">送った人、受け取った人の順に名前を押して、当てはまる文をすべて作ろう。ミオは真帆の裏アカの名前です。</p>
      <div class="memo" aria-live="polite"></div>
      <div class="names" role="group" aria-labelledby="pair-help">
        ${['ミオ', '陸', 'アオ'].map(name => `<button data-person="${name}">${name}</button>`).join('')}
      </div>
      <p class="hint" role="status"></p>
      ${next('reveal', 'これで全部。陸に返事をする')}
      <button data-action="assist" class="text-button rewind" hidden>一緒に確かめて、先に進む</button>`,
    () => messages(branch), 'phone dm');

    const memo = main.querySelector('.memo');
    const hint = main.querySelector('.hint');
    const buttons = main.querySelectorAll('[data-person]');
    const assist = action('assist');
    let from;
    function update() {
      const done = !missingPair(puzzle.sends, pairs);
      memo.innerHTML = pairs.map(({ sender, recipient }) =>
        `<p data-pair="${sender}-${recipient}"><strong>${sender}</strong>が<strong>${recipient}</strong>に自分の写真を送った。</p>`).join('') +
        (pairs.length && !from ? '' : `<p><span>${from ?? '誰'}</span>が<span>誰</span>に自分の写真を送った。</p>`);
      for (const button of buttons) {
        button.setAttribute('aria-pressed', button.dataset.person === from);
        button.disabled = done;
      }
      if (done) assist.hidden = true;
      action('reveal').textContent = done ? '陸に「私たちはお互いに送った」と返す' : 'これで全部。陸に返事をする';
    }
    update();
    for (const button of buttons) {
      button.onclick = () => {
        hint.textContent = '';
        const name = button.dataset.person;
        if (!from) {
          from = name;
        } else {
          const result = findPair(puzzle.sends, pairs, from, name);
          if (result.match) pairs.push(result.match);
          else hint.textContent = result.hint;
          from = undefined;
        }
        update();
        if (button.disabled) action('reveal').focus();
        if (hint.textContent) hint.scrollIntoView({ block: 'nearest' });
      };
    }
    action('reveal').onclick = () => {
      const feedback = missingPair(puzzle.sends, pairs);
      if (feedback) {
        hint.textContent = feedback;
        assist.hidden = false;
        hint.scrollIntoView({ block: 'nearest' });
        return;
      }
      unlocked = true;
      call(branch);
    };
    assist.onclick = () => call(branch);
  }

  function call(branch) {
    const drafts = puzzle.differences.filter(item => compared.has(item.id));
    page('陸からの電話', '日曜　午前8時05分', `
      <div class="prose">
        <p class="outgoing">「でも、その子と違って、私たちはお互いに送りたくて送ったんだよ」</p>
        <p>そう返したら、すぐに電話が鳴った。</p>
        ${paragraphs(puzzle.call)}
      </div>
      <h2>それでも、陸に言いたかった。</h2>
      <div class="options">${drafts.map(item =>
        `<button data-doubt="${item.id}">「でも、${item.label}」</button>`).join('')}</div>`,
    () => sentences(branch), 'dm');
    for (const [i, button] of main.querySelectorAll('[data-doubt]').entries()) {
      button.onclick = () => {
        doubt = drafts[i];
        recap(branch);
      };
    }
  }

  function senderCounts(before) {
    const sent = pastSends(puzzle.sends, before);
    return ['ミオ', 'アオ'].map(sender => ({
      sender, count: sent.filter(item => item.sender === sender).length,
    }));
  }

  function messageTotals(before = 'notice') {
    const counts = senderCounts(before).map(({ sender, count }) =>
      `<div><dt>${sender}の送信</dt><dd>${count}件</dd></div>`);
    return `<div class="summary">
      <p>裸の写真の送信記録</p>
      <dl class="totals">
        <div><dt>第三者へ転送</dt><dd>0件</dd></div>${counts.join('')}
      </dl>
    </div>`;
  }

  function recap(branch) {
    page('私が送った、一枚目。', '日曜　午前8時10分', `
      <div class="prose">
        <p class="outgoing">「でも、${doubt.label}」</p>
        ${paragraphs(doubt.response)}
        ${paragraphs(puzzle.discovery)}
      </div>
      ${messageTotals()}
      ${choiceButtons(branch)}`, () => call(branch), 'dm recap');
    bindChoices(branch);
  }

  // Only this visit owns the game state. Leaving the board for the story
  // keeps it, but returning to the shelf drops the whole play session.
  function investigate(branch) {
    page(game.title, story.title, `
      <div class="board">${game.render(state)}</div>
      <p class="feedback" role="status"></p>
      ${next('check', game.submit)}
      <div class="game-actions">
        <button class="text-button" data-action="reset">初めから試す</button>
        <button class="text-button" data-action="skip">物語に戻る</button>
      </div>`, () => decide(branch), `game game-${story.id}`);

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
      investigate(branch);
    };
    action('skip').onclick = () => decide(branch);
    action('check').onclick = () => {
      const hint = game.check(state);
      if (hint) showFeedback(hint);
      else discovery(branch);
    };
  }

  function discovery(branch) {
    page(game.resultTitle, story.title, `
      <div class="prose">${paragraphs(game.result)}</div>
      ${next('unlock', '新しい選択肢を開く')}`, () => investigate(branch));
    action('unlock').onclick = () => {
      unlocked = true;
      decide(branch);
      const added = main.querySelector('[data-choice="2"]');
      added.focus({ preventScroll: true });
      added.scrollIntoView({ block: 'nearest' });
    };
  }

  function outcome(branch, ending) {
    page(story.title, ending.time, `
      <div class="prose">${paragraphs(ending.text)}</div>
      ${next('perspective', `${ending.perspective.who}の視点で見る`)}`,
      () => puzzle.morning ? recap(branch) : decide(branch));
    action('perspective').onclick = () => perspective(branch, ending);
  }

  function perspective(branch, ending) {
    const other = ending.perspective;
    page(`${other.who}の視点`, other.time, `
      <div class="prose">${paragraphs(other.text)}</div>
      <details class="later">
        <summary>一週間後を読む<small>主人公の視点</small></summary>
        <div class="prose">${paragraphs(ending.later)}</div>
      </details>
      ${ending.replay ? `
        <h2>あの日、どこまで戻れたら？</h2>
        <div class="options">
          ${ending.replay.map((moment, i) => `
            <button data-shift="${i}">
              <span><small>${moment.time}${seen.has(moment) ? '　選択済み' : ''}</small>${moment.label}
                ${seen.has(moment) && puzzle.morning ? `<small class="replay-result">送信　${senderCounts(moment.before)
                  .map(({ sender, count }) => `${sender} ${count}件`).join(' ／ ')}</small>` : ''}
              </span>
            </button>`).join('')}
        </div>` : ''}
      ${next('answer', story.reflection ? 'この選択を振り返る' : 'こたえを見る')}`, () => outcome(branch, ending), 'perspective');
    for (const [i, button] of main.querySelectorAll('[data-shift]').entries()) {
      button.onclick = () => shiftTime(branch, ending, ending.replay[i]);
    }
    action('answer').onclick = () => answer(branch, ending);
  }

  function shiftTime(branch, ending, moment) {
    seen.add(moment);
    page(`${moment.who}の視点`, moment.time, `
      <div class="prose">${paragraphs(moment.text)}</div>
      ${puzzle.morning ? messageTotals(moment.before) : ''}
      ${next('answer', 'こたえを見る')}
      <button class="text-button rewind" data-action="rewind">別の場面まで戻ってみる</button>`,
      () => perspective(branch, ending), 'perspective');
    action('answer').onclick = () => answer(branch, ending, moment);
    action('rewind').onclick = () => perspective(branch, ending);
  }

  function answer(branch, ending, moment) {
    const { reflection } = story;
    const heading = reflection ? reflection.question : story.answer;
    const content = reflection ? `
      <p>${reflection.context}</p>
      <h2>この結末で考えたいこと</h2>
      <p>${ending.advice}</p>
      <h2>気持ちを伝えるなら</h2>
      <blockquote>${reflection.example}</blockquote>
      <h2>${reflection.nextHeading ?? 'もう少し考えてみる'}</h2>
      <p>${reflection.nextStep}</p>` : `
      <p>${moment?.advice ?? ending.advice}</p>
      <h2>${story.crime}</h2>
      <p>${story.reason}</p>
      <a class="law" href="${story.lawUrl}" target="_blank" rel="noopener noreferrer">${story.law}（e-Gov）</a>
      <h2>こんなふうに伝える</h2>
      <blockquote>${story.reply}</blockquote>
      <h2>もう関わっていたら</h2>
      <p>${story.repair}</p>`;
    const continuation = concert?.finish(ending);
    page(heading.replace(/([。、])/g, '$1<wbr>'), `「${story.title}」の${reflection ? '振り返り' : 'こたえ'}`, `
      ${content}
      ${storyBackground(story.background)}
      ${continuation ? next('continue', continuation.label) : ''}
      <div class="ending-actions">
        <button class="secondary-button" data-action="support" aria-haspopup="dialog">相談先を見る</button>
        <button class="${continuation ? 'secondary' : 'primary'}-button" data-action="retry">最初の選択に戻る</button>
      </div>
      ${!unlocked ? `<button class="text-button rewind" data-action="search">${puzzle.morning ? '真帆のメモに戻る' : game.action}</button>` : ''}`,
      () => moment ? shiftTime(branch, ending, moment) : perspective(branch, ending), 'answer');
    if (continuation) action('continue').onclick = continuation.open;
    action('retry').onclick = () => decide();
    action('support').onclick = openSupport;
    if (!unlocked) {
      action('search').onclick = () => {
        if (puzzle.morning) sentences(branch);
        else investigate(puzzle.atFirstChoice ? undefined : branch);
      };
    }
  }

  return opening;
}

menu();
main.removeAttribute('aria-busy');
restoreGuide();

import { installSeriesGuide } from '../shared/series-guide.mjs?v=series-4';
import { seriesReturn } from '../shared/series-menu.mjs?v=terms-1';
import { stories } from './stories.mjs?v=5';
import { investigations } from './investigations.mjs?v=5';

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
const record = item => `<span><strong>${item.source}</strong><small>${item.time}</small></span>${item.text}`;
const next = (name, label) => `<button class="primary-button" data-action="${name}">${label}</button>`;

function menu(previous) {
  render(`
    <section class="shelf">
      <h1 tabindex="-1">あの日、何を見落とした？</h1>
      <p class="intro">スマホの記録をつないで、別の結末を探そう。</p>
      <details id="topics">
        <summary>性に関する話を含みます。各話の内容を確認</summary>
        <dl>${stories.map(story => `<dt>${story.title}</dt><dd>${story.topic}</dd>`).join('')}</dl>
      </details>
      <div class="covers">
        ${stories.map(story => `
          <button data-story="${story.id}">
            ${cover(story)}
            <span><strong>${story.title}</strong><small>${story.teaser.replace('、', '、<wbr>')}</small></span>
          </button>`).join('')}
      </div>
      <p class="note">選んだ内容は保存も送信もしません。</p>
      ${seriesReturn}
    </section>`, previous ? `[data-story="${previous.id}"]` : 'h1');
  for (const [i, button] of main.querySelectorAll('[data-story]').entries()) {
    button.onclick = () => play(stories[i]);
  }
}

// The current story lives only in these handlers. Leaving it discards the
// choices and the unlocked reply, including on a shared device.
function play(story) {
  const puzzle = investigations[story.id];
  let unlocked = false;
  const seen = new Set();

  function page(heading, stage, content, back, style = '') {
    render(`
      <article class="chapter">
        <nav aria-label="物語のナビゲーション">
          ${back ? '<button class="text-button previous" data-action="back">ひとつ戻る</button>' : ''}
          <button class="text-button" data-action="menu">物語一覧へ</button>
        </nav>
        <section class="${style}">
          <p class="eyebrow">${stage}</p>
          <h1 tabindex="-1">${heading}</h1>
          ${content}
        </section>
      </article>`);
    action('menu').onclick = () => menu(story);
    if (back) action('back').onclick = back;
  }

  function opening() {
    const scene = story.opening;
    page(story.title, scene.time, `
      ${cover(story)}
      <div class="prose">${paragraphs(scene.text, scene.notification)}</div>
      ${next('read', scene.action)}`, null, 'opening');
    action('read').onclick = () => decide();
  }

  function choicesFor(branch) {
    const choices = (branch ?? story).choices;
    return branch && unlocked ? [...choices, puzzle.ending] : choices;
  }

  function choiceButtons(branch) {
    return `<div class="options">${choicesFor(branch).map((choice, i) => `
      <button data-choice="${i}"><span>
        ${seen.has(choice) ? '<small>選択済み</small>' : choice === puzzle.ending ? '<small>新しい選択肢</small>' : ''}
        ${choice.label}
      </span></button>`).join('')}</div>`;
  }

  function bindChoices(branch) {
    const options = choicesFor(branch);
    for (const [i, button] of main.querySelectorAll('[data-choice]').entries()) {
      const choice = options[i];
      button.onclick = () => {
        seen.add(choice);
        if (branch) outcome(branch, choice);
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
      ${branch && !unlocked ? `
        <button class="investigate" data-action="investigate">
          <span>${puzzle.lead}</span><strong>スマホを調べる</strong>
        </button>` : ''}
      ${choiceButtons(branch)}`, branch ? () => decide() : opening);
    if (action('investigate')) action('investigate').onclick = () => investigate(branch);
    bindChoices(branch);
  }

  function nextMorning(branch) {
    const morning = puzzle.morning;
    page('アオからのDM', morning.time, `
      <div class="prose">${paragraphs(morning.text, { paragraph: 1, sender: 'アオ' })}</div>
      ${next('investigate', '二人のDMを見返す')}`, () => decide(branch));
    action('investigate').onclick = () => messages(branch);
  }

  // Both views show the same entries. A received item can only be marked
  // as a send on the other person's screen.
  const marked = new Set();
  const senders = ['ミオ', 'アオ'];
  let viewpoint = senders[0];

  function messages(branch) {
    page(puzzle.question, '二人のDM　／　写真の送受信履歴', `
      <p class="lead">${puzzle.lead}</p>
      <p class="instruction">二人の画面を切り替えて、送った側で選べます。</p>
      <div class="views" role="group" aria-label="表示するDM">
        ${senders.map(name => `<button data-view="${name}">${name}の画面</button>`).join('')}
      </div>
      <div class="messages">
        ${puzzle.clues.map((item, i) => `
          <button data-clue="${i}">
            <span><strong></strong><small>${item.time}</small></span>${item.text}
          </button>`).join('')}
      </div>
      <p role="status" class="hint"></p>
      ${next('connect', '確かめる')}
      <button data-action="assist" class="text-button rewind" hidden>内訳を見て先に進む</button>`,
    () => nextMorning(branch), 'phone dm');
    const views = main.querySelectorAll('[data-view]');
    const bubbles = main.querySelectorAll('[data-clue]');
    const hint = main.querySelector('.hint');
    const connect = action('connect');
    const assist = action('assist');
    function update() {
      for (const button of views) {
        button.setAttribute('aria-pressed', button.dataset.view === viewpoint);
      }
      for (const [i, button] of bubbles.entries()) {
        const sender = puzzle.clues[i].sender;
        button.disabled = sender !== viewpoint;
        button.querySelector('strong').textContent = button.disabled ? `${sender}から受信` : `${sender}が送信`;
        button.setAttribute('aria-pressed', marked.has(i));
      }
      connect.textContent = marked.size
        ? `選んだ送信を確かめる（${marked.size}件）`
        : '「私たちはゼロじゃん」で合ってる？';
    }
    for (const button of views) {
      button.onclick = () => {
        viewpoint = button.dataset.view;
        hint.textContent = '';
        update();
      };
    }
    for (const [i, button] of bubbles.entries()) {
      button.onclick = () => {
        if (marked.has(i)) marked.delete(i);
        else marked.add(i);
        hint.textContent = '';
        update();
      };
    }
    update();
    connect.onclick = () => {
      const extra = puzzle.clues.some((item, i) => !item.relevant && marked.has(i));
      const missing = puzzle.clues.find((item, i) => item.relevant && !marked.has(i));
      if (!extra && !missing) {
        unlocked = true;
        recap(branch);
        return;
      }
      if (!marked.size) {
        hint.textContent = '転送は確かにゼロ。最初に自分の写真を相手に渡したときは、どうだろう。';
      } else if (extra) {
        hint.textContent = '同じ16歳の二人でも、写真の内容によって扱いが変わる。パンや夕焼けも選んでいないかな。';
      } else if (missing.sender !== viewpoint) {
        hint.textContent = `こちらの「受信」は、相手にとっては「送信」。${missing.sender}の画面に切り替えてみよう。`;
      } else {
        hint.textContent = `${viewpoint}が送った記録をもう一度、最初の日から見返してみよう。`;
      }
      assist.hidden = false;
      assist.scrollIntoView({ block: 'nearest' });
    };
    assist.onclick = () => recap(branch);
  }

  function messageTotals(exchanged) {
    const counts = senders.map(sender => {
      const count = exchanged ? puzzle.clues.filter(item => item.sender === sender && item.relevant).length : 0;
      return `<div><dt>${sender}の送信</dt><dd>${count}件</dd></div>`;
    });
    return `<div class="summary">
      <p>裸の写真の送信記録</p>
      <dl class="totals">
        <div><dt>第三者へ転送</dt><dd>0件</dd></div>${counts.join('')}
      </dl>
    </div>`;
  }

  function recap(branch) {
    page('二人の間で、もう渡してた。', '日曜　午前8時05分', `
      ${messageTotals(true)}
      <div class="prose">${paragraphs(puzzle.discovery)}</div>
      ${choiceButtons(branch)}`, () => messages(branch), 'recap');
    bindChoices(branch);
  }

  function investigate(branch) {
    page(puzzle.question, 'スマホの記録', `
      <p class="lead">${puzzle.lead}</p>
      <p class="instruction">手がかりを2つ選んで、つないでみよう。</p>
      <div class="clues">
        ${puzzle.clues.map((item, i) => `
          <button data-clue="${i}" aria-pressed="false">
            ${record(item)}
          </button>`).join('')}
      </div>
      <p role="status" class="hint"></p>
      ${next('connect', '記録をつなぐ')}`, () => decide(branch), 'phone');
    const selected = new Set();
    const clues = main.querySelectorAll('[data-clue]');
    const hint = main.querySelector('.hint');
    const connect = action('connect');
    function update() {
      for (const [i, clue] of clues.entries()) {
        clue.setAttribute('aria-pressed', selected.has(i));
      }
      connect.disabled = selected.size !== 2;
      connect.textContent = `記録をつなぐ　${selected.size} / 2`;
    }
    for (const [i, clue] of clues.entries()) {
      clue.onclick = () => {
        hint.textContent = '';
        if (selected.has(i)) selected.delete(i);
        else {
          if (selected.size === 2) selected.delete(selected.values().next().value);
          selected.add(i);
        }
        update();
      };
    }
    update();
    connect.onclick = () => {
      if (!puzzle.pair.every(i => selected.has(i))) {
        hint.textContent = puzzle.hint;
        hint.scrollIntoView({ block: 'nearest' });
        return;
      }
      const linked = puzzle.pair.map(i => `<li>${record(puzzle.clues[i])}</li>`).join('');
      page('つながった記録', story.title, `
        <ol class="clues">${linked}</ol>
        <div class="prose">${paragraphs(puzzle.discovery)}</div>
        ${next('unlock', '新しい選択肢を開く')}`, () => investigate(branch));
      action('unlock').onclick = () => {
        unlocked = true;
        decide(branch);
        main.querySelector('[data-choice="2"]').scrollIntoView({ block: 'nearest' });
      };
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
      ${ending.replay ? `
        <h2>あの日、どこまで戻れたら？</h2>
        <div class="options">
          ${ending.replay.map((moment, i) => `
            <button data-shift="${i}">
              <span><small>${moment.time}${seen.has(moment) ? '　選択済み' : ''}</small>${moment.label}</span>
            </button>`).join('')}
        </div>` : ''}
      ${next('answer', 'こたえを見る')}`, () => outcome(branch, ending), 'perspective');
    for (const [i, button] of main.querySelectorAll('[data-shift]').entries()) {
      button.onclick = () => shiftTime(branch, ending, ending.replay[i]);
    }
    action('answer').onclick = () => answer(branch, ending);
  }

  function shiftTime(branch, ending, moment) {
    seen.add(moment);
    page(`${moment.who}の視点`, moment.time, `
      <div class="prose">${paragraphs(moment.text)}</div>
      ${puzzle.morning ? messageTotals(moment.exchanged) : ''}
      ${next('answer', 'こたえを見る')}
      <button class="text-button rewind" data-action="rewind">別の場面まで戻ってみる</button>`,
      () => perspective(branch, ending), 'perspective');
    action('answer').onclick = () => answer(branch, ending, moment);
    action('rewind').onclick = () => perspective(branch, ending);
  }

  function answer(branch, ending, moment) {
    page(story.answer.replace(/([。、])/g, '$1<wbr>'), `「${story.title}」のこたえ`, `
      <p>${moment?.advice ?? ending.advice}</p>
      <h2>${story.crime}</h2>
      <p>${story.reason}</p>
      <a class="law" href="${story.lawUrl}" target="_blank" rel="noopener noreferrer">${story.law}（e-Gov）</a>
      <h2>こんなふうに伝える</h2>
      <blockquote>${story.reply}</blockquote>
      <h2>もう関わっていたら</h2>
      <p>${story.repair}</p>
      <div class="ending-actions">
        <button class="secondary-button" data-action="support" aria-haspopup="dialog">相談先を見る</button>
        ${next('retry', '最初の選択に戻る')}
      </div>
      ${!unlocked ? '<button class="text-button rewind" data-action="search">あの場面に戻ってスマホを調べる</button>' : ''}`,
      () => moment ? shiftTime(branch, ending, moment) : perspective(branch, ending), 'answer');
    action('retry').onclick = () => decide();
    action('support').onclick = openSupport;
    if (!unlocked) action('search').onclick = () => puzzle.morning ? messages(branch) : investigate(branch);
  }

  opening();
}

menu();
main.removeAttribute('aria-busy');
restoreGuide();

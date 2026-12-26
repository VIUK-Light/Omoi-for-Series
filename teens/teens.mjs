import { installSeriesGuide } from '../shared/series-guide.mjs?v=series-4';
import { seriesReturn } from '../shared/series-menu.mjs?v=terms-1';
import { reviews } from './reviews.mjs?v=1';
import { stories } from './stories.mjs?v=7';
import { investigations } from './investigations.mjs?v=9';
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
const record = item => `<span><strong>${item.source}</strong><small>${item.time}</small></span>${item.text}`;
const next = (name, label) => `<button class="primary-button" data-action="${name}">${label}</button>`;

function menu(previous) {
  render(`
    <section class="shelf">
      <h1 tabindex="-1">あの日、何を見落とした？</h1>
      <p class="intro">全8話。スマホの記録をつないで、別の結末を探そう。</p>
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
  const review = reviews[story.id];
  const draft = review?.rows.map(() => review.mode === 'cut' ? false : null);
  const selected = new Set();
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
        readPost(branch);
      };
    }
  }

  function readPost(branch) {
    page('陸とのトーク', '日曜　午前7時59分', `
      <div class="prose">
        <p class="outgoing">${reply.label}</p>
        ${paragraphs(reply.response)}
        <p class="voice">「もし出回ったらどうしたらいいか調べてたら、これ見つけた。読んでみて」</p>
      </div>
      <blockquote class="post"><small>陸から届いた投稿</small>${puzzle.caseText}</blockquote>
      <p>警察？　この子、何されたんだろう。</p>
      ${next('investigate', '投稿の続きを開く')}`, () => nextMorning(branch), 'dm');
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
      connected(branch);
    };
  }

  function connected(branch) {
    const linked = puzzle.pair.map(i => `<li>${record(puzzle.clues[i])}</li>`).join('');
    page('つながった記録', story.title, `
      <ol class="clues">${linked}</ol>
      <div class="prose">${paragraphs(puzzle.discovery)}</div>
      ${next('review', review.title)}`, () => investigate(branch));
    action('review').onclick = () => edit(branch);
  }

  function edit(branch) {
    const cutting = review.mode === 'cut';
    const rows = review.rows.map((row, i) => cutting
      ? `<button data-cut="${i}" aria-pressed="${draft[i]}"><span>${row.text}</span></button>`
      : `<fieldset data-row="${i}">
          <legend>${row.text}</legend>
          <div>${review.options.map((option, j) =>
            `<button data-assign="${j}" aria-pressed="${draft[i] === j}">${option}</button>`).join('')}</div>
        </fieldset>`);
    page(review.title, story.title, `
      <p class="lead">${review.lead}</p>
      <p class="instruction">${cutting
        ? '消したい行を押そう。もう一度押すと元に戻せます。'
        : 'それぞれの行に当てはまるものを一つずつ選ぼう。'}</p>
      <div class="worksheet">${rows.join('')}</div>
      <p role="status" class="hint"></p>
      ${next('check', cutting ? '残った文章を読む' : '記録と照らし合わせる')}
      <button class="text-button rewind" data-action="skip">元の選択肢に戻る</button>`,
    () => connected(branch), 'phone review');
    const hint = main.querySelector('.hint');
    const parts = main.querySelectorAll('.worksheet > *');
    function clearHint() {
      hint.textContent = '';
      for (const part of parts) part.classList.remove('reconsider');
    }
    for (const [i, part] of parts.entries()) {
      if (cutting) {
        part.onclick = () => {
          clearHint();
          draft[i] = !draft[i];
          part.setAttribute('aria-pressed', draft[i]);
        };
      } else {
        const options = part.querySelectorAll('button');
        for (const [j, option] of options.entries()) {
          option.onclick = () => {
            clearHint();
            draft[i] = j;
            for (const button of options) button.setAttribute('aria-pressed', button === option);
          };
        }
      }
    }
    action('skip').onclick = () => decide(branch);
    action('check').onclick = () => {
      const missed = review.rows.findIndex((row, i) => row.answer !== draft[i]);
      if (missed === -1) {
        revised(branch);
        return;
      }
      parts[missed].classList.add('reconsider');
      hint.textContent = draft[missed] == null
        ? `${missed + 1}行目がまだ空いている。${review.rows[missed].text}`
        : `${missed + 1}行目　${review.rows[missed].hint}`;
      hint.scrollIntoView({ block: 'nearest' });
    };
  }

  function revised(branch) {
    const lines = review.mode === 'cut'
      ? review.rows.filter((row, i) => !draft[i]).map(row => row.text)
      : review.rows.map((row, i) => `${row.text}　<strong>${review.options[draft[i]]}</strong>`);
    page(review.mode === 'cut' ? '消さずに残った言葉' : 'もう一度、読み返した。', story.title, `
      <div class="memo">${lines.map(line => `<p>${line}</p>`).join('')}</div>
      <div class="prose">${paragraphs(review.result)}</div>
      ${next('unlock', '新しい選択肢を開く')}`, () => edit(branch), 'revised');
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
      ${puzzle.morning ? messageTotals(moment.before) : ''}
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
      ${!unlocked ? `<button class="text-button rewind" data-action="search">${puzzle.morning ? '真帆のメモに戻る' : 'あの場面に戻ってスマホを調べる'}</button>` : ''}`,
      () => moment ? shiftTime(branch, ending, moment) : perspective(branch, ending), 'answer');
    action('retry').onclick = () => decide();
    action('support').onclick = openSupport;
    if (!unlocked) action('search').onclick = () => puzzle.morning ? sentences(branch) : investigate(branch);
  }

  opening();
}

menu();
main.removeAttribute('aria-busy');
restoreGuide();

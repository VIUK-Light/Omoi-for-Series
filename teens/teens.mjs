import { installSeriesGuide } from '../shared/series-guide.mjs?v=series-4';
import { seriesReturn } from '../shared/series-menu.mjs?v=terms-1';
import { stories } from './stories.mjs?v=5';
import { investigations } from './investigations.mjs?v=7';
import { counterexample, compareExample, people, checkPeople, pastSends } from './discovery.mjs?v=1';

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

  function nextMorning(branch) {
    const morning = puzzle.morning;
    page('アオからのDM', morning.time, `
      <div class="prose">${paragraphs(morning.text, { paragraph: 1, sender: 'アオ' })}</div>
      ${next('investigate', 'アオの言うとおりか試す')}`, () => decide(branch));
    action('investigate').onclick = () => messages(branch);
  }

  const rule = new Set(puzzle.conditions?.filter(item => item.initial).map(item => item.id));
  const chosen = new Set();
  const tried = new Set();
  let lastExample;
  let returnTo = messages;

  function toggleGroup(attribute, selection, changed) {
    for (const button of main.querySelectorAll(`[data-${attribute}]`)) {
      const id = button.dataset[attribute];
      button.setAttribute('aria-pressed', selection.has(id));
      button.onclick = () => {
        if (selection.has(id)) selection.delete(id);
        else selection.add(id);
        button.setAttribute('aria-pressed', selection.has(id));
        changed();
      };
    }
  }

  function messages(branch) {
    page(puzzle.question, '日曜　午前8時00分　／　アオへの下書き', `
      <p class="draft">「もらった写真を誰かに回すことだよな？」</p>
      <p class="lead">${puzzle.lead}</p>
      <p class="instruction" id="rule-help">児童ポルノの「提供」に必要だと思う条件を選ぼう。選んだ条件がすべてそろう例だけを含めます。</p>
      <div class="rule-buttons" role="group" aria-label="必要な条件" aria-describedby="rule-help">
        ${puzzle.conditions.map(item => `<button data-condition="${item.id}">${item.label}</button>`).join('')}
      </div>
      ${next('connect', 'この考え方を試す')}
      <div class="examples" role="group" aria-label="試した例を見返す"></div>
      <div class="hint" role="status"></div>
      <button data-action="assist" class="text-button rewind" hidden>解説を読んで先に進む</button>`,
    () => nextMorning(branch), 'phone dm');
    const hint = main.querySelector('.hint');
    const examples = main.querySelector('.examples');
    const assist = action('assist');
    const connect = action('connect');

    function showExample() {
      if (!lastExample) return;
      // Editing the rule can invalidate an earlier example. Keep those cases in view.
      for (const example of tried) {
        let button = examples.querySelector(`[data-example="${example.id}"]`);
        if (!button) {
          button = document.createElement('button');
          button.dataset.example = example.id;
          button.onclick = () => {
            lastExample = example;
            showExample();
          };
          examples.append(button);
        }
        const { fits } = compareExample(puzzle.conditions, rule, example);
        button.setAttribute('aria-pressed', example === lastExample);
        button.setAttribute('aria-label', `${example.title}、${fits ? '一致' : '不一致'}`);
        button.textContent = `${fits ? '✓' : '？'} ${example.title}`;
      }
      const { included, applies, fits } = compareExample(puzzle.conditions, rule, lastExample);
      hint.innerHTML = `
        <div class="example">
          <strong>${fits ? 'この例では、今の条件と法律が一致した。' : lastExample.thought}</strong>
          <p>${lastExample.example}</p>
          <dl class="comparison">
            <div><dt>今の条件だと</dt><dd>${included ? '含める' : '含めない'}</dd></div>
            <div><dt>法律上の「提供」</dt><dd>${applies ? '当たり得る' : '当たらない'}</dd></div>
          </dl>
          <p>${lastExample.explanation}</p>
          <small>ここでは児童ポルノの提供だけを考えます。</small>
        </div>`;
      connect.textContent = fits ? 'ほかの例でも確かめる' : '条件をもう一度試す';
      assist.hidden = false;
    }

    toggleGroup('condition', rule, showExample);
    showExample();
    connect.onclick = () => {
      const example = counterexample(puzzle.conditions, rule);
      if (!example) {
        anonymousCase(branch);
        return;
      }
      lastExample = example;
      tried.add(example);
      showExample();
      hint.scrollIntoView({ block: 'nearest' });
    };
    assist.onclick = () => {
      returnTo = messages;
      recap(branch);
    };
  }

  function anonymousCase(branch) {
    page('名前を隠したら、どう見える？', '日曜　午前8時03分　／　真帆のメモ', `
      <p class="lead">「私」って書くと、どうしても「だって」が続く。試しに、三人の名前を消した。</p>
      <p class="case-note">AとBは二人とも16歳。お互いに望んで、お金のやり取りはない。ここでは二人の画像が法律上の児童ポルノに当たると仮定する。</p>
      <h2 id="people-title">誰が「提供」した可能性がある？</h2>
      <p class="instruction">当てはまる人を選ぼう。ゼロ人でも確かめられます。</p>
      <div class="rule-buttons people" role="group" aria-labelledby="people-title">
        ${people.map(person => `
          <button data-person="${person.id}">
            <strong>${person.id.toUpperCase()}</strong><span>${person.text}</span>
          </button>`).join('')}
      </div>
      <div class="hint" role="status"></div>
      ${next('reveal', '名前を戻して確かめる')}
      <button data-action="assist" class="text-button rewind" hidden>解説を読んで先に進む</button>`,
    () => messages(branch), 'phone dm');
    const hint = main.querySelector('.hint');
    const assist = action('assist');
    toggleGroup('person', chosen, () => { hint.textContent = ''; });
    function reveal() {
      returnTo = anonymousCase;
      recap(branch);
    }
    action('reveal').onclick = () => {
      const feedback = checkPeople(puzzle.sends, chosen);
      if (feedback) {
        hint.textContent = feedback;
        assist.hidden = false;
        hint.scrollIntoView({ block: 'nearest' });
        return;
      }
      unlocked = true;
      reveal();
    };
    assist.onclick = reveal;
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
    page('ゼロなのは、転送だけだった。', '日曜　午前8時05分', `
      ${returnTo === anonymousCase ? `
        <div class="identities">
          ${people.map(person => `<span>${person.id.toUpperCase()}　<strong>${person.name}</strong></span>`).join('')}
        </div>` : ''}
      <div class="unsent"><small>アオへ　未送信</small><del>じゃあ、私たちはゼロじゃん</del></div>
      ${messageTotals()}
      <div class="prose">${paragraphs(puzzle.discovery)}</div>
      ${choiceButtons(branch)}`, () => returnTo(branch), 'recap');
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

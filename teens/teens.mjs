import { installSeriesGuide } from '../shared/series-guide.mjs?v=series-4';
import { seriesReturn } from '../shared/series-menu.mjs?v=terms-1';
import { stories } from './stories.mjs';

const main = document.getElementById('take-for-app');
const support = document.getElementById('support');
const restoreGuide = installSeriesGuide(document.querySelector('.site-shell'));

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

function menu(previous) {
  render(`
    <section class="shelf">
      <p class="eyebrow">日常に隠れた犯罪</p>
      <h1 tabindex="-1">こんなとき、どうする？</h1>
      <p class="intro">あなたの選択で、物語の続きが変わります。</p>
      <div class="covers">
        ${stories.map(story => `
          <button data-story="${story.id}">
            <img src="../shared/art/teens-${story.id}.svg" alt="" width="200" height="160">
            <span><strong>${story.title}</strong><small>${story.topic}</small></span>
          </button>`).join('')}
      </div>
      <p class="note">どの話にも、最後に「こたえ」があります。<br>選んだ内容は保存も送信もしません。</p>
      ${seriesReturn}
    </section>`, previous ? `[data-story="${previous.id}"]` : 'h1');
  for (const [i, button] of main.querySelectorAll('[data-story]').entries()) {
    button.onclick = () => decide(stories[i]);
  }
}

// The current screen's handlers carry only the branch needed to go back.
// Never put a choice in storage, browser history, a request or the URL.
function page(story, stage, content, back) {
  render(`
    <article class="chapter">
      <nav aria-label="物語のナビゲーション">
        ${back ? '<button class="text-button previous" data-action="back">ひとつ戻る</button>' : ''}
        <button class="text-button" data-action="menu">物語一覧へ</button>
      </nav>
      <section>
        <p class="eyebrow">${stage}</p>
        ${content}
      </section>
    </article>`);
  main.querySelector('[data-action="menu"]').onclick = () => menu(story);
  if (back) main.querySelector('[data-action="back"]').onclick = back;
}

function decide(story, branch) {
  const scene = branch ?? story;
  page(story, `選択 ${branch ? 2 : 1} / 2`, `
    <h1 tabindex="-1" aria-describedby="situation">${story.title}</h1>
    <p id="situation">${scene.scene ?? story.intro}</p>
    <blockquote>${scene.message}</blockquote>
    <h2>${scene.prompt}</h2>
    <div class="options">
      ${scene.choices.map((choice, i) => `<button data-choice="${i}">${choice.label}</button>`).join('')}
    </div>`, branch && (() => decide(story)));
  for (const [i, button] of main.querySelectorAll('[data-choice]').entries()) {
    button.onclick = () => branch
      ? outcome(story, branch, scene.choices[i])
      : decide(story, scene.choices[i]);
  }
}

function outcome(story, branch, ending) {
  page(story, story.title, `
    <h1 tabindex="-1">その後</h1>
    <p>${ending.result}</p>
    <figure>
      <figcaption>${ending.perspective.who}の声</figcaption>
      <blockquote>${ending.perspective.text}</blockquote>
    </figure>
    <p>${ending.advice}</p>
    <button class="primary-button" data-action="answer">こたえを見る</button>`,
    () => decide(story, branch));
  main.querySelector('[data-action="answer"]').onclick = () => answer(story, branch, ending);
}

function answer(story, branch, ending) {
  page(story, `「${story.title}」のこたえ`, `
    <h1 class="answer" tabindex="-1">${story.answer.replace(/([。、])/g, '$1<wbr>')}</h1>
    <h2>${story.crime}</h2>
    <p>${story.reason}</p>
    <a class="law" href="${story.lawUrl}" target="_blank" rel="noopener noreferrer">${story.law}（e-Gov）</a>
    <h2>こんなふうに伝える</h2>
    <blockquote>${story.reply}</blockquote>
    <h2>もう関わっていたら</h2>
    <p>${story.repair}</p>
    <div class="ending-actions">
      <button class="secondary-button" data-action="support" aria-haspopup="dialog">相談先を見る</button>
      <button class="primary-button" data-action="retry">初めから選び直す</button>
    </div>`, () => outcome(story, branch, ending));
  main.querySelector('[data-action="retry"]').onclick = () => decide(story);
  main.querySelector('[data-action="support"]').onclick = openSupport;
}

menu();
main.removeAttribute('aria-busy');
restoreGuide();

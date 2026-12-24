import { questionCardMarkup, updateQuestionCardSide } from './question-card.mjs?v=topics-1';

(() => {
  const dialog = document.getElementById('welcome');
  const help = document.getElementById('openGuide');
  if (!dialog.showModal) return; // The regular howto.html link still works.

  const key = 'omoi-for-series:welcome-seen';
  function hasSeenGuide() {
    for (const name of ['localStorage', 'sessionStorage']) {
      try {
        if (window[name].getItem(key)) return true;
      } catch { /* Storage may be blocked. */ }
    }
    return false;
  }

  function finishGuide() {
    for (const name of ['localStorage', 'sessionStorage']) {
      try {
        window[name].setItem(key, '1');
        break;
      } catch { /* Fall back to tab storage or continue without saving. */ }
    }
    dialog.close();
    document.querySelector('.hub-links a').focus({ preventScroll: true });
  }

  const title = dialog.querySelector('#welcome-title');
  const usage = dialog.querySelector('#welcome-usage');
  const intro = dialog.querySelector('#welcome-v3');
  const next = dialog.querySelector('#welcome-continue');
  const usageTitle = title.textContent;

  // Share the game's renderer and flip without starting a session or saving answers.
  const preview = document.getElementById('welcome-preview');
  let card;
  let flipTimer;
  function showExample() {
    if (!card) {
      const sample = {
        id: 'love-1-2', target: 'Couples',
        text: '好きな人と\n行きたい場所は？',
        followUp: 'そこへ行くなら、\n最初に一緒に\n何をしたい？',
      };
      preview.setAttribute('aria-label', `質問例　${sample.text}　${sample.followUp}`);
      const root = preview.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <link rel="stylesheet" href="shared/styles.css?v=terms-1">
        <p class="progress" part="progress">質問 1</p>
        <div class="card-stage is-entering" part="stack" inert>${questionCardMarkup(sample)}</div>`;
      card = root.getElementById('question-card');
    }
    updateQuestionCardSide(card, false);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      flipTimer = setTimeout(() => {
        updateQuestionCardSide(card, true);
        flipTimer = setTimeout(() => updateQuestionCardSide(card, false), 3400);
      }, 2600);
    }
  }

  function showIntro(active) {
    clearTimeout(flipTimer);
    if (!active) showExample();
    usage.hidden = active;
    intro.hidden = !active;
    title.textContent = active ? 'Omoi for Series v3の新機能' : usageTitle;
    next.textContent = active ? 'つかってみる' : '次へ';
    dialog.querySelector('.welcome-body').scrollTop = 0;
    if (dialog.open) title.focus({ preventScroll: true });
  }

  function openGuide() {
    showIntro(false);
    dialog.showModal();
  }

  next.addEventListener('click', () => {
    if (intro.hidden) showIntro(true);
    else finishGuide();
  });

  help.setAttribute('aria-haspopup', 'dialog');
  help.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openGuide();
  });
  // Browsers without closedby support still send cancel on Escape.
  dialog.addEventListener('cancel', event => event.preventDefault());

  if (!hasSeenGuide()) openGuide();
})();

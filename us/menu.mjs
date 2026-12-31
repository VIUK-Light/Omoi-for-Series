import { feedbackButton } from '../shared/question-report.mjs?v=feedback-6';
export const games = {
  solo: {
    genre: '心理戦', title: 'ひとりじめ',
    summary: 'うその宣言もOK。\nかぶると0点！',
  },
  split: {
    genre: '協力戦', title: 'ぴったり半分',
    summary: 'ハートがなくなるまで\n人数ぴったりに挑戦！',
  },
  predict: {
    genre: '理解度', title: 'なんて答える？',
    summary: '質問はひとつだけ。\n答えを見抜こう。',
  },
  odd: {
    genre: '推理戦・3人から', title: 'まぎれもの',
    summary: 'ひとりだけ違う質問。\n誰なのか見つけよう。',
  },
  clock: {
    genre: '集中戦', title: 'おしゃべり時計',
    summary: '話しながら時間を予想。\n鐘が鳴る直前に押そう。',
  },
};

// SVG fragments change the expression without duplicating the drawing.
export function gameArt(key, expression = '') {
  const src = new URL(`./art/${key}.svg?v=2`, import.meta.url);
  src.hash = expression;
  return `<img class="us-game-art" src="${src}" alt="" width="200" height="160">`;
}

export function gameHeading(key, heading) {
  const { title, genre } = games[key];
  return `<div class="us-game-heading">
    ${gameArt(key)}
    <div><small>${heading ? title : genre}</small><h1 class="us-hero-title" tabindex="-1">${heading || title}</h1></div>
  </div>`;
}

export function resultHeading(key, endedEarly) {
  return gameHeading(key, endedEarly ? 'ここまでの結果' : '今回の結果') + feedbackButton;
}

// Keep the introduction brief. Show the full covers once a device is chosen.
export function gameMenu({ preview = false, selected } = {}) {
  const items = Object.entries(games).map(([key, { title, genre, summary }]) => {
    if (preview) return `<li>${gameArt(key)}<strong>${title}</strong></li>`;
    const content = `${gameArt(key)}
      <span class="us-game-copy">
        <small>${genre}</small>
        <strong>${title}</strong>
        <span>${summary.split('\n').map(line => `<span>${line}</span>`).join('')}</span>
      </span>`;
    const pressed = selected === undefined ? '' : `aria-pressed="${selected === key}"`;
    return `<li class="us-game-item" data-game="${key}">
      <button type="button" class="us-cover us-game-toggle" data-action="choose-game" data-category="${key}" ${pressed}>${content}</button>
    </li>`;
  });
  return `<ul class="us-game-list${preview ? ' us-preview' : ''}" aria-label="遊べるゲーム">${items.join('')}</ul>`;
}

export function welcome() {
  return `${gameMenu({ preview: true })}
    <h1 class="us-menu-title us-sr-only" id="device-title" tabindex="-1">端末を選ぶ</h1>
    <div class="us-modes" role="group" aria-labelledby="device-title">
      <button type="button" class="is-recommended" data-action="choose-live">
        <strong>Omoi Live</strong><em>推奨</em><span>各自の端末で参加</span>
      </button>
      <button type="button" data-action="choose-offline">
        <strong>この端末</strong><span>1台を順番に回す</span>
      </button>
    </div>`;
}

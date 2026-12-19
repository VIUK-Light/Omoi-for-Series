export const games = {
  solo: {
    genre: '心理戦', title: 'ひとりじめ',
    summary: '自分だけなら得点。\nかぶると0点！',
  },
  split: {
    genre: '協力戦', title: 'ぴったり半分',
    summary: '相談はなし！\nお題の人数に分かれよう。',
  },
  predict: {
    genre: '理解度', title: 'なんて答える？',
    summary: 'あの人の答えを\n2択で当てよう。',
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
  return gameHeading(key, endedEarly ? 'ここまでの結果' : '今回の結果');
}

function modes(key) {
  return `<div class="us-modes" role="group" aria-label="${games[key].title}の遊び方">
    <button type="button" data-action="choose-live" data-category="${key}" aria-description="それぞれのスマホで参加">
      <strong>Omoi Live</strong>
    </button>
    <button type="button" data-action="${key === 'predict' ? 'choose-offline' : 'choose-sync'}" data-category="${key}" aria-description="順番に回して遊ぶ">
      <strong>一つの端末</strong>
    </button>
  </div>`;
}

export function gameMenu() {
  const items = Object.entries(games).map(([key, { title, genre, summary }]) => {
    return `<section class="us-game-item" data-game="${key}">
      <h2><button type="button" class="us-game-toggle" data-action="choose-game" data-category="${key}"
          aria-expanded="false" aria-controls="modes-${key}">
        ${gameArt(key)}
        <span class="us-game-copy">
          <small>${genre}</small>
          <strong>${title}</strong>
          <span>${summary}</span>
        </span>
      </button></h2>
      <div id="modes-${key}"></div>
    </section>`;
  });
  return `<h1 class="us-hero-title us-menu-title" tabindex="-1">どれで遊ぶ？<span>2〜6人</span></h1>
    <div class="us-game-list">${items.join('')}</div>`;
}

// Keep the focused cover and its artwork mounted when switching games.
export function showGameModes(root, selected) {
  for (const toggle of root.querySelectorAll('.us-game-toggle')) {
    const key = toggle.dataset.category;
    const open = key === selected;
    if (toggle.getAttribute('aria-expanded') === String(open)) continue;
    toggle.setAttribute('aria-expanded', String(open));
    root.querySelector(`#modes-${key}`).innerHTML = open ? modes(key) : '';
  }
}

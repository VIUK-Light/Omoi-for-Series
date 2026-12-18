export const games = {
  solo: {
    genre: '心理戦', title: 'ひとりじめ',
    summary: '自分だけなら得点。かぶると0点！',
  },
  split: {
    genre: '協力戦', title: 'ぴったり半分',
    summary: '相談せずに目標の人数に分かれよう。',
  },
  predict: {
    genre: '理解度', title: 'なんて答える？',
    summary: 'あの人の答えを2択で当てよう。',
  },
};

export function gameIcon(key) {
  return `<span class="us-game-icon us-game-icon--${key}" aria-hidden="true"></span>`;
}

export function gameHeading(key, live = false) {
  const { genre, title } = games[key];
  return `<div class="us-game-heading">
    ${gameIcon(key)}
    <div><span>${genre}・${live ? '各自のスマホ' : 'スマホ1台'}</span>
    <h1 tabindex="-1">${title}</h1></div></div>`;
}

function modes(key, title) {
  return `<div class="us-modes" role="group" aria-label="${title}の遊び方">
    <button type="button" data-action="${key === 'predict' ? 'choose-offline' : 'choose-sync'}" data-category="${key}">
      <strong>スマホ1台</strong><small>順番に回す</small>
    </button>
    <button type="button" data-action="choose-live" data-category="${key}">
      <strong>Omoi Live</strong><small>各自のスマホで遊ぶ</small>
    </button>
  </div>`;
}

export function gameMenu(selected) {
  const items = Object.entries(games).map(([key, { title, genre, summary }]) => {
    const open = key === selected;
    return `<section class="us-game-item">
      <h2><button type="button" class="us-game-toggle" data-action="choose-game" data-category="${key}"
          aria-expanded="${open}" aria-controls="modes-${key}">
        ${gameIcon(key)}
        <span class="us-game-copy">
          <small>${genre}</small>
          <strong>${title}</strong>
          <span>${summary}</span>
        </span>
      </button></h2>
      <div id="modes-${key}">${open ? modes(key, title) : ''}</div>
    </section>`;
  });
  return `<h1 class="us-hero-title us-menu-title" tabindex="-1">どれで遊ぶ？<span>2〜6人</span></h1>
    <div class="us-game-list">${items.join('')}</div>`;
}

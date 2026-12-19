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

// The same covers introduce the collection, open shared-device setup, and
// select a game for everyone in a Live room.
export function gameMenu({ preview = false, selected } = {}) {
  const items = Object.entries(games).map(([key, { title, genre, summary }]) => {
    const content = `${gameArt(key)}
      <span class="us-game-copy">
        <small>${genre}</small>
        <strong>${title}</strong>
        <span>${summary.split('\n').map(line => `<span>${line}</span>`).join('')}</span>
      </span>`;
    const pressed = selected === undefined ? '' : `aria-pressed="${selected === key}"`;
    return `<li class="us-game-item" data-game="${key}">${preview
      ? `<div class="us-cover">${content}</div>`
      : `<button type="button" class="us-cover us-game-toggle" data-action="choose-game" data-category="${key}" ${pressed}>${content}</button>`
    }</li>`;
  });
  return `<ul class="us-game-list${preview ? ' us-preview' : ''}" aria-label="遊べるゲーム">${items.join('')}</ul>`;
}

export function welcome() {
  return `<h1 class="us-hero-title us-menu-title" tabindex="-1">みんなで、何して遊ぶ？</h1>
    <p class="us-lead">家族や友だちと、2〜6人で遊べるゲーム集。</p>
    ${gameMenu({ preview: true })}
    <p class="us-coming">新しいゲームも順次追加予定</p>
    <section aria-labelledby="device-title">
      <h2 id="device-title">どの端末で遊ぶ？</h2>
      <div class="us-modes">
        <button class="choice-card mode-card" type="button" data-action="choose-live">
          <span class="choice-copy"><strong>Omoi Live</strong><small>各自の端末で参加</small></span>
        </button>
        <button class="choice-card mode-card" type="button" data-action="choose-offline">
          <span class="choice-copy"><strong>この端末</strong><small>1台をみんなで回す</small></span>
        </button>
      </div>
    </section>`;
}

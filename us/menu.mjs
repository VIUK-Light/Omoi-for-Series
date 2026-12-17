export const games = {
  solo: {
    genre: '心理戦', title: 'ひとりじめ',
    summary: '自分だけなら得点。かぶると0点！',
    goal: '5回の合計点がいちばん高い人の勝ち！',
    rules: '3つの候補からこっそりひとつ選ぼう。自分だけなら得点、かぶった人は全員0点です。',
    example: '3点の海鮮丼をふたりが選ぶと、どちらも0点。ひとりでトーストを選んだ人は2点！',
  },
  split: {
    genre: '協力戦', title: 'ぴったり半分',
    summary: '相談せずに目標の人数に分かれよう。',
    goal: '目標どおりに分かれたら1点。5回中3点で勝ち！',
    rules: '毎回ひとりが「本音役」。目標を見ずに好きな方を選びます。ほかの人は本音役の好みとみんなの選択を読んで、相談せずに選ぼう。',
    example: '目標が「ごはん2人・パン2人」で、本音役はパン派のはず。残りの3人で、ごはん2人・パン1人に分かれられる？',
  },
  predict: {
    genre: '理解度', title: 'なんて答える？',
    summary: 'あの人の答えを2択で当てよう。',
    goal: '予想が当たると1点。半分より多く当てたら勝ち！',
    rules: '主役がお題を選び、答えと理由を送ります。ほかの人は各自で答えを予想。全員分がそろったら、主役が答えを公開します。',
    example: '「好きなおかずは最後に食べたい」に、あの人は賛成？ 反対？',
  },
};

export function gameIcon(key) {
  return `<span class="us-game-icon us-game-icon--${key}" aria-hidden="true"></span>`;
}

export function gameIntro(key, live = false) {
  const { genre, title, goal, rules, example } = games[key];
  return `<div class="us-game-heading">
    ${gameIcon(key)}
    <div><span>${genre}・${live ? '各自のスマホ' : 'スマホ1台'}</span>
    <h1 tabindex="-1">${title}</h1></div></div>
    <p class="us-goal">${goal}</p><p class="us-intro">${rules}</p>
    <div class="us-example"><strong>たとえば</strong><p>${example}</p></div>`;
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

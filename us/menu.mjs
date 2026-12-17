export const games = {
  solo: {
    genre: '心理戦', title: 'ひとりじめ', art: 'bowl',
    summary: '自分だけなら得点。かぶると0点！',
    goal: '5回の合計点がいちばん高い人の勝ち！',
    rules: '3つの候補からこっそりひとつ選ぼう。自分だけなら得点、かぶった人は全員0点です。',
    example: '3点の海鮮丼をふたりが選ぶと、どちらも0点。ひとりでトーストを選んだ人は2点！',
  },
  split: {
    genre: '協力戦', title: 'ぴったり半分', art: 'breakfast',
    summary: '相談なしで、お題の人数に分かれよう。',
    goal: '目標どおりに分かれたら1点。5回中3点で勝ち！',
    rules: '毎回ひとりが「本音役」。目標を見ずに好きな方を選びます。ほかの人は本音役の好みとみんなの選択を読んで、相談せずに選ぼう。',
    example: '目標が「ごはん2人・パン2人」で、本音役はパン派のはず。残りの3人で、ごはん2人・パン1人に分かれられる？',
  },
  predict: {
    genre: '理解度', title: 'なんて答える？', art: 'cake',
    summary: 'あの人の答えを2択で当てよう。',
    goal: '予想が当たると1点。半分より多く当てたら勝ち！',
    rules: '主役がお題を選び、答えと理由を送ります。ほかの人は各自で答えを予想。全員分がそろったら、主役が答えを公開します。',
    example: '「好きなおかずは最後に食べたい」に、あの人は賛成？ 反対？',
  },
};

export function gameIntro(key, live = false) {
  const { genre, title, art, goal, rules, example } = games[key];
  return `<div class="us-game-heading">
    <img src="../us/art/${art}.webp" alt="" width="96" height="96">
    <div><span>${genre}・${live ? 'Omoi Live' : 'スマホ1台'}</span>
    <h1 tabindex="-1">${title}</h1></div></div>
    <p class="us-goal">${goal}</p><p class="us-intro">${rules}</p>
    <div class="us-example"><strong>たとえば</strong><p>${example}</p></div>`;
}

function choice([key, { title, art, genre, summary }]) {
  return `<section class="us-game-item" aria-labelledby="title-${key}">
    <div class="us-game-heading">
      <img src="art/${art}.webp" width="112" height="112" alt="">
      <div><span>${genre}</span><h2 id="title-${key}">${title}</h2><p>${summary}</p></div>
    </div>
    <div class="us-modes">
      <button type="button" data-action="${key === 'predict' ? 'choose-offline' : 'choose-sync'}" data-category="${key}" aria-label="${title}をスマホ1台で遊ぶ">スマホ1台</button>
      <button type="button" data-action="choose-live" data-category="${key}" aria-label="${title}をOmoi Liveで遊ぶ">Omoi Live</button>
    </div>
  </section>`;
}

export function gameMenu() {
  return `<h1 class="us-hero-title us-menu-title" tabindex="-1">どれで遊ぶ？<span>2〜6人</span></h1>
    <p class="us-intro">各自のスマホで遊ぶなら <b>Omoi Live</b>。</p>
    <div class="us-game-list">${Object.entries(games).map(choice).join('')}</div>`;
}

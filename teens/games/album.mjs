const conversation = [
  ['僕', '母さんは、合成した写真もほしいみたい。'],
  ['僕', 'うまく話せるか、まだ自信がない。'],
  ['僕', '園芸委員のページに花壇の写真を載せたい。'],
  ['僕', '育てた二人の名前を、写真の下に入れたい。'],
  ['僕', '岳はどう思うかな。'],
  ['僕', '卒業したら会えなくなるのかな。'],
];

const members = (size, kind) => `<span class="dots ${kind}" aria-hidden="true">${'<i></i>'.repeat(size)}</span>`;

function groupPhoto({ open }) {
  return `<div class="register">
    <div class="roll">
      <strong>コスモスの前の集合写真</strong>${members(28, 'guests')}
      ${open ? `<span class="fold plate">コスモス<br>4月18日に種まき</span>
        <p>花壇の端に、小さな札が立っている。これ、<strong>僕の字だ</strong>。</p>`
        : `<small>クラスのみんなが笑っている。僕はいない。</small>
          <button data-move="unfold">花壇の端をよく見る</button>`}
    </div>
  </div>`;
}

function frame({ start }) {
  const lines = conversation.map(([who, text]) =>
    `<div class="excerpt-line"><b>${who}</b>${text}</div>`);
  return `<p>あの札を見て、先生に伝えたいことが見えてきた。しおりを動かして、載せたい写真と名前が分かる二行を選ぼう。</p>
    <div class="book-leaf">
      <small>アルバムについて書いた僕のメモ</small>
      ${lines.slice(0, start).join('')}
      <div class="bookmark" role="group" aria-label="先生に伝える範囲">
        ${lines.slice(start, start + 2).join('')}
      </div>
      ${lines.slice(start + 2).join('')}
    </div>
    <div class="slide" role="group" aria-label="しおりを動かす">
      <button data-move="up" ${start === 0 ? 'disabled' : ''}>↑ 一行上へ</button>
      <button data-move="down" ${start === conversation.length - 2 ? 'disabled' : ''}>↓ 一行下へ</button>
    </div>
    <p class="caption" aria-live="polite">伝える範囲　${start + 1}〜${start + 2}行目</p>`;
}

export const game = {
  lead: '集合写真に、まだよく見ていないところがある。',
  action: '写真をもう一度見る',
  title: '僕が見落としていたものは？',
  submit: '選んだ二行を読み返す',
  resultTitle: '写真の端に、僕の字があった。',
  result: '休んだ日の写真にも、岳と二人で種をまいた日のことが写っていた。\n自分が写るか写らないか、そればかり考えていた。僕が残したいのは、一緒に花壇を作ったことだ。\n花壇の写真の下に、僕と岳の名前を並べてほしい。先生にそう伝えたい。',
  create: () => ({ open: false, start: 0 }),
  render(state) {
    return `${groupPhoto(state)}
      ${state.open ? frame(state) : '<p>さっきはすぐに目をそらした写真を、もう一度見てみよう。</p>'}`;
  },
  move(state, key) {
    if (key === 'unfold') state.open = true;
    if (key === 'up' && state.start > 0) state.start--;
    if (key === 'down' && state.start < conversation.length - 2) state.start++;
  },
  check({ open, start }) {
    if (!open) return '僕がいない写真に、何か写っていないかな。「花壇の端をよく見る」を押そう。';
    return [
      'ここにはまだ、どんな写真を載せたいか書いていない。しおりを下へ動かそう。',
      '花壇の写真は選べた。その下に何を入れたい？',
      '',
      '二人の名前を、何の写真に添えたい？　一つ上の行も見てみよう。',
      'ここは岳について考えたこと。先生に伝えたい写真と名前の話はもう少し上にある。',
    ][start];
  },
};

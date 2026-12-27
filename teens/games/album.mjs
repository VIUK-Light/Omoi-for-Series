const conversation = [
  ['僕', '母さんは、合成した写真もほしいみたい。'],
  ['僕', 'うまく話せるか、まだ自信がない。'],
  ['僕', '園芸委員のページに花壇の写真を載せたい。'],
  ['僕', '育てた二人の名前を、写真の下に入れたい。'],
  ['僕', '岳はどう思うかな。'],
  ['僕', '卒業したら会えなくなるのかな。'],
];

const members = (size, kind) => `<span class="dots ${kind}" aria-hidden="true">${'<i></i>'.repeat(size)}</span>`;

function register({ open, desk }) {
  return `<div class="register">
    <div class="roll">
      <strong>卒業アルバムを受け取る人</strong>${members(5, 'hosts')}
      ${open ? `<span class="fold">${members(81, 'guests')}</span>
        <p>委員は5人。受け取るのは学年全員、<strong>86人</strong>。</p>`
        : `<small>アルバム委員の5人が編集している。</small>
          <button data-move="unfold">折りたたんだ名簿を広げる</button>`}
    </div>
    ${open ? `<div class="audience" role="group" aria-label="最初に希望を伝える相手は？">
      <button data-move="group" aria-pressed="${!desk}">学年全員</button>
      <button data-move="desk" aria-pressed="${desk}">担任の先生だけ</button>
    </div>` : ''}
  </div>`;
}

function frame({ start }) {
  const lines = conversation.map(([who, text]) =>
    `<div class="excerpt-line"><b>${who}</b>${text}</div>`);
  return `<p>まずは担任の先生だけに希望を相談したい。しおりを動かして、載せたい写真と名前が分かる二行を選ぼう。</p>
    <div class="book-leaf">
      <small>アルバムについて書いた僕のメモ</small>
      ${lines.slice(0, start).join('')}
      <div class="bookmark" role="group" aria-label="相手に見せる範囲">
        ${lines.slice(start, start + 2).join('')}
      </div>
      ${lines.slice(start + 2).join('')}
    </div>
    <div class="slide" role="group" aria-label="しおりを動かす">
      <button data-move="up" ${start === 0 ? 'disabled' : ''}>↑ 一行上へ</button>
      <button data-move="down" ${start === conversation.length - 2 ? 'disabled' : ''}>↓ 一行下へ</button>
    </div>
    <p class="caption" aria-live="polite">見せる範囲　${start + 1}〜${start + 2}行目</p>`;
}

export const game = {
  lead: '集合写真のほかにも、アルバムに残したいものがあった。',
  action: '先生に伝える二行を選ぶ',
  title: '僕が残したいものは？',
  submit: '選んだ二行を読み返す',
  resultTitle: '二人で種をまいた花壇',
  result: '花壇の写真の下に、僕と岳の名前を並べてほしい。そう書いてみて、初めて気づいた。\n「一緒に写りたい？」と聞かれて迷っていたけど、一緒に何かをしたことは残したい。',
  create: () => ({ open: false, desk: false, start: 0 }),
  render(state) {
    return `${register(state)}
      ${state.open ? frame(state) : '<p>卒業アルバムを開くのは誰だろう。名簿で確認してから、先生に伝える言葉を選ぼう。</p>'}`;
  },
  move(state, key) {
    if (key === 'unfold') state.open = true;
    if (key === 'desk' || key === 'group') state.desk = key === 'desk';
    if (key === 'up' && state.start > 0) state.start--;
    if (key === 'down' && state.start < conversation.length - 2) state.start++;
  },
  check({ open, desk, start }) {
    if (!open) return '「折りたたんだ名簿を広げる」を押そう。';
    if (!desk) return 'メモを最初に見せたいのは担任の先生だけだ。名簿の下で相手を選ぼう。';
    return [
      'ここにはまだ、どんな写真を載せたいか書いていない。しおりを下へ動かそう。',
      '花壇の写真は選べた。その下に何を入れたい？',
      '',
      '二人の名前を、何の写真に添えたい？　一つ上の行も見てみよう。',
      'ここは岳について考えたこと。先生に伝えたい写真と名前の話はもう少し上にある。',
    ][start];
  },
};

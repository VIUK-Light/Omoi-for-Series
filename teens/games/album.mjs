// The register counts everyone in the group, including the narrator.
// Only the two lines inside the bookmark would be shown.
const conversation = [
  ['岳', '昨日のこと、まだ誰にも言ってない'],
  ['僕', 'うん。今日貸した小説、ゆっくりでいいよ'],
  ['僕', '青い押し花、落とすなよ'],
  ['岳', '読んだ。泣けなかった。お前、涙もろすぎ'],
  ['岳', 'もう一晩だけ借りてていい？'],
  ['僕', 'いいよ。明日、うちの母さんもお線香あげに行くって'],
];

const members = (size, kind) => `<span class="dots ${kind}" aria-hidden="true">${'<i></i>'.repeat(size)}</span>`;

function register({ open, desk }) {
  return `<div class="register">
    <div class="roll">
      <strong>幹事からのお知らせ</strong>${members(5, 'hosts')}
      ${open ? `<span class="fold">${members(81, 'guests')}</span>
        <p>幹事は5人。グループには、僕を入れて<strong>86人</strong>。</p>`
        : `<small>去年の冬、幹事5人で作った。</small>
          <button data-move="unfold">折りたたんだ名簿を広げる</button>`}
    </div>
    ${open ? `<div class="audience" role="group" aria-label="どこで見せる？">
      <button data-move="group" aria-pressed="${!desk}">グループ全体</button>
      <button data-move="desk" aria-pressed="${desk}">受付で幹事一人に</button>
    </div>` : ''}
  </div>`;
}

function frame({ start }) {
  const lines = conversation.map(([who, text], i) =>
    `<div class="excerpt-line"><b>${who}</b>${text}</div>`);
  return `<p>岳は「本の話だけなら、見せていいよ」と言う。誰に、どこまで見せる？　青いしおりを動かして、岳があの本を読んだと分かるところを残そう。</p>
    <div class="book-leaf">
      <small>去年の春　／　本を貸した日の会話</small>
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
  lead: '岳の疑いを晴らしたい。幹事だけに見せるつもりだけど、あそこに今、誰がいる？',
  action: '同窓会の名簿を広げる',
  title: 'あの五人に、見せるつもりで。',
  submit: '相手の側から見てみる',
  resultTitle: '澪の名前は、一度も出てこない。',
  result: '「青い押し花、落とすなよ」\n「読んだ。泣けなかった。お前、涙もろすぎ」\nたったこれだけで、幹事は岳に「あの本、借りてたんだね」って聞ける。\n去年、写真を撮るときに澪が言った。\n「見るのは私と君、二人だけね」\n僕も入れて八十六人。その中に、澪の名前もあった。あのまま送ってたら、澪は自分の写真を、同級生と一緒に受け取ってた。',
  create: () => ({ open: false, desk: false, start: 0 }),
  render(state) {
    return `${register(state)}
      ${state.open ? frame(state) : '<p>「見るのは私と君、二人だけね」<br>去年の春、澪とそう約束して撮った。あのグループに送ったら、何人が見られるんだろう。</p>'}`;
  },
  move(state, key) {
    if (key === 'unfold') state.open = true;
    if (key === 'desk' || key === 'group') state.desk = key === 'desk';
    if (key === 'up' && state.start > 0) state.start--;
    if (key === 'down' && state.start < conversation.length - 2) state.start++;
  },
  check({ open, desk, start }) {
    if (!open) return '五人は、グループを作ったときの人数だ。名簿には、まだ折り目がある。';
    if (!desk) return '受付の幹事が一人、顔を上げた。岳と僕の会話まで、学年全員に見せる必要がある？';
    return [
      '「昨日のことって、何？」　一行目を見せたら、岳がまだ誰にも言ってないことを聞かれる。',
      '「本は受け取ったの？」　これだと二行とも僕の言葉だ。岳が読んだと分かる一言を入れたい。',
      '',
      '「それが、ここに出てた本？」　あの本にだけ挟んである、青いものの話はどこだっけ。',
      'お線香のことまで、幹事に話していいって言われてない。あの日、二人でどのページの話をした？',
    ][start];
  },
};

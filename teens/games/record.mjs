// The paper compares what each person knew on the day after the anniversary.
// Stopping at a point replaces that action and everything after it, never a file.
const moments = [
  {
    when: '2月14日　18:10', place: '駅のベンチ',
    memory: '肉まんを半分に割って食べた。二人で撮ろうと決めた記念の動画だ。',
    instead: '記念の動画も撮らずに一日を終える。',
    counts: [0, 0, 0],
    hint: 'ここで止めると、二人で決めた動画も残らない。一つ後の場面を試そう。',
  },
  {
    when: '2月14日　21:46', place: '記念日の夜',
    memory: '駅で撮ったあと、僕はハルに黙って、もう一本撮った。',
    instead: 'あの夜、僕は撮らない。ハルに「今日はあの一本だけ？」と聞かれて、うん、と言える。',
    counts: [1, 1, 1],
  },
  {
    when: '2月14日　22:47', place: 'ハルへの返事',
    memory: '「今日撮ったの、あの一本だけだよね？」\n僕は「うん、あの一本だけだよ」と返した。',
    instead: '「ごめん。もう一本、黙って撮った」と話す。ハルもここで知る。ケイには見せず、送らない。',
    counts: [2, 2, 1],
    hint: 'ハルも二本あると知る。でも、二本目を撮った後に話している。もう一つ前ならどうなる？',
  },
  {
    when: '2月15日　放課後', place: 'ケイと帰った日',
    memory: '「おまえにだけ見せてやるよ」。自慢したくて、二本目をケイに見せた。その場で動画も送った。',
    instead: 'ケイには見せないし、送らない。でも、ハルに黙って撮った二本目は残っている。',
    counts: [2, 1, 1],
    hint: 'ケイが見なくても、僕だけが知ってる一本が残った。ハルに本数を聞かれたのは、いつだっけ。',
  },
];

export const game = {
  action: '僕の行動を巻き戻す',
  lead: 'あの日、二人で撮ろうと決めたのは何本だった？',
  title: '僕は、どこで止まれた？',
  submit: 'この場面で確かめる',
  resultTitle: 'ハルはあの夜、僕に聞いていた。',
  result: '夜の9時46分。僕が黙って二本目を撮った。10時47分。ハルが「今日撮ったの、あの一本だけだよね？」と聞いた。僕は「うん」と答えた。\nケイに送らなければ、ほかの学校には広がらなかった。でも、それだけじゃ、ハルに黙って撮った二本目は残る。',
  create: () => ({ index: moments.length - 1, stopped: false }),
  render({ index, stopped }) {
    const item = moments[index];
    const counts = stopped ? item.counts : [2, 1, 1];
    return `
      <p class="receipt-guide">「前へ」で時間を戻そう。僕の行動をどこで止めたら、二人で撮ろうと決めた一本だけが残る？</p>
      <div class="tabletop">
        <div class="receipt" aria-live="polite">
          <div class="slip-head">翌日の帰り道までに<span>${stopped ? 'もしも' : '実際'}</span></div>
          ${['僕が知っていた', 'ハルが知っていた', '二人で決めて撮った'].map((line, i) =>
            `<div class="slip-line">${line}<strong>${counts[i]} 本</strong></div>`).join('')}
        </div>
      </div>
      <div class="shuttle">
        <button data-move="earlier" ${index === 0 ? 'disabled' : ''}>‹ 前へ</button>
        <div aria-live="polite">${item.when}<strong>${item.place}</strong></div>
        <button data-move="later" ${index === moments.length - 1 ? 'disabled' : ''}>次へ ›</button>
      </div>
      <p class="memory" aria-live="polite">${stopped ? item.instead : item.memory}</p>
      <button data-move="stop" aria-pressed="${stopped}">${stopped ? '実際に起きたことに戻す' : 'ここから先の行動を止めてみる'}</button>`;
  },
  move(state, key) {
    if (key === 'stop') {
      state.stopped = !state.stopped;
    } else if (key === 'earlier' || key === 'later') {
      const index = state.index + (key === 'earlier' ? -1 : 1);
      if (!moments[index]) return;
      state.index = index;
      state.stopped = false;
    }
  },
  check({ index, stopped }) {
    if (!stopped) return '「ここから先の行動を止めてみる」を押して、本数を比べよう。';
    return moments[index].hint ?? '';
  },
};

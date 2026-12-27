// The paper compares what each person knew on the day after the anniversary.
// Stopping at a point replaces that action and everything after it, never a file.
const moments = [
  {
    when: '2月14日　18:10', place: '駅のベンチ',
    memory: '肉まんを半分に割った。二人で決めた十七本目。笑って、十一秒になった。',
    instead: '肉まんの一本も撮らない。「はい、おしまい」って、あの声も残らない。',
    counts: [16, 16, 16],
    hint: 'ハルが笑った十一秒もなくなった。もう一つ先なら、あの十七本目を二人で残せる。',
  },
  {
    when: '2月14日　21:46', place: '記念日の夜',
    memory: 'さっきハルが見つけた一本。僕は、撮ることをハルに言わなかった。',
    instead: 'あの夜、僕は撮らない。ハルに「今日はあの一本だけ？」と聞かれて、うん、と言える。',
    counts: [17, 17, 17],
  },
  {
    when: '2月14日　22:03', place: 'ハルへの返事',
    memory: '「今日撮ったの、あの一本だけだよね？」\n僕は「うん、あの一本だけだよ」と返した。',
    instead: '「ごめん。もう一本、黙って撮った」と話す。ハルもここで知る。ケイには見せない。',
    counts: [18, 18, 17],
    hint: '二人とも十八本と知ってる。じゃあ、十八本目を撮るって、ハルも一緒に決めてた？',
  },
  {
    when: '2月15日　放課後', place: 'ケイと帰った日',
    memory: '僕が差し出したスマホを、ケイはすぐ伏せた。もし、あいつが一秒も見てなかったら。',
    instead: 'ケイには言葉だけで相談する。見たのはゼロ秒。それでも、僕とハルの数が合わない。',
    counts: [18, 17, 17],
    hint: 'ケイが見なくても、僕だけが知ってる一本が残った。ハルに最後に本数を聞かれたのは、いつだっけ。',
  },
];

export const game = {
  action: '僕の行動を巻き戻す',
  lead: 'ケイが一秒も見てなかったら。僕はレシートを裏返した。',
  title: '僕は、どこで止まれた？',
  submit: 'ここで「はい、おしまい」',
  resultTitle: '嘘をつくまで、十七分。',
  result: '夜の九時四十六分。僕が一人で決めた。\n十時三分。ハルは、僕に確かめてた。僕はもう一本あると知ってて、「あの一本だけだよ」と返した。\nレシートの端に書いた「ケイ、何秒？」に二本線を引いた。ハルに最初に聞かれたのは、「これ、いつ撮ったの」だった。',
  create: () => ({ index: moments.length - 1, stopped: false }),
  render({ index, stopped }) {
    const item = moments[index];
    const counts = stopped ? item.counts : [18, 17, 17];
    return `
      <p class="receipt-guide">二人で肉まんを割った、あの一本で「おしまい」にしたい。場面を巻き戻して、そこから先の僕の行動を止めてみよう。</p>
      <div class="tabletop">
        <div class="receipt" aria-live="polite">
          <div class="slip-head">記念日の翌日までに<span>${stopped ? 'もしも' : '実際'}</span></div>
          ${['僕が知っていた', 'ハルが知っていた', '二人で撮ると決めた'].map((line, i) =>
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
    if (!stopped) return '今は、実際に起きたことが書いてある。ここから先を止めたら、レシートの三つの数はどう変わる？';
    return moments[index].hint ?? '';
  },
};

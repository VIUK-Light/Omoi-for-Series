const requests = {
  aug29: '8月29日',
  sep26: '9月26日',
  aug05: '8月5日',
};

const entries = [
  { key: 'july', date: '7月24日', next: 'aug05' },
  { key: 'aug', date: '8月25日', next: 'aug29' },
  { key: 'sep', date: '9月25日　夜10時', next: 'sep26' },
];

export const game = {
  lead: 'お母さんに頼まれた日と、返してもらった日は、スマホに残してある。',
  action: 'お金のメモを見返す',
  title: '次に「貸して」って言われたのは？',
  submit: '間隔を確かめる',
  resultTitle: 'また「貸して」って言われるまで',
  result: '七月に返してもらったときは十二日。八月は四日。今回は、十一時間。\nお母さんに貸してる間も、私はバイトに行ってた。\nふと、私があのレジに立たなくなったら、うち、どうなるんだろうって思った。',
  create: () => ({ july: '', aug: '', sep: '' }),
  render(state) {
    return `<p>丸をつけたのは、返してもらった日。そのあと最初に「貸して」と頼まれた日を、一つずつ選ぼう。</p>
      <div class="loan-memo">
        ${entries.map(({ key, date }) => `
          <fieldset>
            <legend><span>${date}</span> に返ってきた</legend>
            <div>
              ${Object.entries(requests).map(([id, label]) => `
                <button data-move="${key}-${id}" aria-pressed="${state[key] === id}">${label}${id === 'sep26' ? '<small>朝9時</small>' : ''}</button>`).join('')}
            </div>
          </fieldset>`).join('')}
      </div>`;
  },
  move(state, move) {
    const [key, id] = move.split('-');
    if (Object.hasOwn(state, key) && Object.hasOwn(requests, id)) state[key] = id;
  },
  check(state) {
    for (const { key, date, next } of entries) {
      if (!state[key]) return `${date}に返してもらったあとは、いつ頼まれた？`;
      if (state[key] !== next) {
        return `${date}より後で、いちばん近い日を探してみよう。`;
      }
    }
    return '';
  },
};

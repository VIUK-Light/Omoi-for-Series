const memories = {
  ticket: { date: '10月12日', item: '初ライブの半券', text: '初回無料のチェキ一枚。帰り際に「名前、何ていうの？」って聞いてくれた。' },
  chat: { date: '10月26日', item: 'ナツへのメッセージ', text: '開演前、入口で「ミナ、今日も来てくれたんだ」って！　初めて名前で呼ばれた。聞こえた？' },
  diary: { date: '11月9日', item: '手帳のメモ', text: '初めてチェキを三枚買った。三千円で一分半。今日は話したいこと、全部話せた。' },
  photo: { date: '4月5日', item: '二週間前のチェキ', text: '「ミナ、バイト合格おめでとう！」の文字。スマホに挟んだら、ちょっと端が折れた。' },
};

export const game = {
  lead: '名前を呼ばれたのは、三枚買うようになってからだっけ。',
  action: 'ミナの記録をたどる',
  title: '初めて名前を呼ばれたのは？',
  submit: '二つの日付を確かめる',
  resultTitle: 'まだ、開演前だった。',
  result: '初めて「ミナ」って呼んでくれたのは、チェキを三枚買うようになる前だった。\nあのときは、名前を覚えてくれてたのがうれしかった。今は、名前を呼ばれると、何枚買えばいいか考えてる。\n隣のナツには、まだ「ミナにしか頼めない」のところを見せてない。',
  create: () => ({ current: 'ticket', name: '', three: '' }),
  render({ current, name, three }) {
    const memory = memories[current];
    const mark = (key, label, selected) => `<button data-move="${key}" aria-pressed="${selected === current}">
      <span>${label}</span><strong>${memories[selected]?.date ?? 'この日を選ぶ'}</strong>
    </button>`;
    return `<p>日付を押して記録を読み、当てはまる欄にその日を入れよう。何度でも選び直せます。</p>
      <div class="memory-dates" role="group" aria-label="ミナの記録">
        ${Object.entries(memories).map(([key, entry]) =>
          `<button data-move="${key}" aria-pressed="${key === current}">${entry.date}</button>`).join('')}
      </div>
      <div class="memory-note" role="status" data-reaction>
        <strong>${memory.date}　${memory.item}</strong><p>${memory.text}</p>
      </div>
      <div class="memory-answers" role="group" aria-label="${memory.date}の出来事を選ぶ">
        ${mark('name', '初めて名前を呼ばれた日', name)}
        ${mark('three', '初めて三枚買った日', three)}
      </div>`;
  },
  move(state, key) {
    if (Object.hasOwn(memories, key)) state.current = key;
    if (key === 'name' || key === 'three') state[key] = state[key] === state.current ? '' : state.current;
  },
  check({ name, three }) {
    if (!name) return 'レンちゃんが初めて「ミナ」と呼んだ日の記録を探そう。';
    if (name === 'ticket') return '初ライブの日は、名前を聞かれた日。名前を呼ばれたのはいつだろう？';
    if (name !== 'chat') return 'うれしくてナツにメッセージを送ったのは、いつだったかな。';
    if (three !== 'diary') return '初めて三枚買った日、話したかったことを全部話せて、手帳に書き残した。';
    return '';
  },
};

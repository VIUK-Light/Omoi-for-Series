import { snapshots } from '../scenes/call.mjs?v=2';

const calls = [
  { day: 'sat', time: '土曜　午後8時40分', messages: [
    ['奈緒', 'やばい。今テレビに英語の先生そっくりな人出てる'],
    ['航', 'どの番組？'],
    ['奈緒', 'あ、終わった。待って、私がまねする'],
  ] },
  { day: 'sun', time: '日曜　午後9時18分', messages: [
    ['航', 'いま誰かと電話してる？'],
    ['奈緒', 'してないよ'],
    ['航', 'じゃあ今かけてよ'],
  ] },
  { day: 'mon', time: '月曜　午後10時8分', messages: [
    ['奈緒', 'ごめん、あとちょっとだけ待って'],
    ['航', 'もういい'],
    ['奈緒', '待って、今かける'],
  ] },
];

export const game = {
  lead: '「最近、いっつも奈緒からかけてくれるよね」\n昨日、航がうれしそうに言ってた。',
  action: '通話履歴をさかのぼる',
  fromReview: {
    time: '先週の火曜　航に返事をする前',
    choiceLabel: '火曜の選択に戻る',
  },
  title: '私からかけた電話',
  submit: '三日分を振り返る',
  resultTitle: '最初の「もしもし」',
  result: '昨日の夜、航が「もしもし」って言ったときのことを思い出した。\nいつもどおりの、ちょっと鼻にかかった声。\nあ、よかった。怒ってない。\n私、あの時点で、もう切りたかったんだ。',
  create: () => ({ open: '', read: [] }),
  render({ open, read }) {
    return `<p>ほんとだ。土曜も、日曜も、昨日も、私からかけてる。</p>
      <p>三つの発信を開いて、電話の直前のトークを読み返そう。</p>
      <div class="call-log">
        ${calls.map(({ day, time, messages }) => `
          <div class="call-entry">
            <button data-move="${day}" aria-expanded="${open === day}">
              <span>${time}</span><small>${read.includes(day) ? '確認済み' : '発信'}</small>
            </button>
            ${open === day ? `<div class="call-chat" data-reaction>
              <svg viewBox="0 0 480 92" aria-hidden="true" focusable="false">${snapshots[day]}</svg>
              ${messages.map(([name, text]) =>
                `<p class="${name === '奈緒' ? 'from-me' : 'from-him'}"><b>${name}</b>${text}</p>`).join('')}
            </div>` : ''}
          </div>`).join('')}
      </div>`;
  },
  move(state, day) {
    if (!calls.some(entry => entry.day === day)) return;
    state.open = state.open === day ? '' : day;
    if (!state.read.includes(day)) state.read.push(day);
  },
  check({ read }) {
    const missing = calls.find(entry => !read.includes(entry.day));
    return missing ? `${missing.time}の発信を開いてみよう。` : '';
  },
};

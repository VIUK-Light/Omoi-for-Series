import { ticket } from '../scenes/ticket.mjs?v=2';
import { snapshot, lines, progress } from './memories.mjs?v=1';

const cards = [
  {
    title: '「受け取りに行くだけ」',
    speaker: '拓海先輩',
    body: '「バイト。人んちに金受け取りに行くだけで、三万。土曜にもらえるって」\nこのときもう、俺は闇バイトだって分かってた。「笑」までつけて聞き返した。',
  },
  {
    title: '「一回だけでいいなら」',
    speaker: '俺',
    body: '「一回だけでいいなら、やります」\n俺が送った。こっちから言っとけば、二回目は断れると思ってた。',
  },
  {
    title: '「一回でいいよ」',
    speaker: '誰も',
    body: '先輩の返事は「颯太に声かけてよかったわ」。\n紹介された人から来たのは「土日の二日間、よろしくね」。',
  },
];
const names = ['俺', '拓海先輩', '誰も'];

export const game = {
  title: '誰がそう言った？',
  action: '三つの言葉を確かめる',
  lead: '先輩、一回でいいって言ってたよな？',
  info: 'それぞれの言葉を送った人を選ぼう。どちらも言っていなかったら「誰も」。予想が外れても、実際のやりとりを読める。',
  cards,
  resultTitle: '「一回」は俺が言った',
  result:
    '「颯太に声かけてよかったわ」\nあれを読んだとき、俺、うれしくてスクショまで撮った。\nその一枚を何回見直しても、「一回でいいよ」なんて、どこにも書いてない。\n「颯太？　土曜どうする？」\nまだ直樹と電話つながってた。',
  submit: 'やりとりを見返す',
  trackReview: true,
  replayLabel: '三つの言葉をもう一度見る',
  hideLead: ({ guesses }, unlocked) => unlocked || Boolean(guesses[2]),
  fromReview: { time: '木曜の夜　直樹に返事をする前', choiceLabel: '最初の選択に戻る' },
  create: () => ({ guesses: cards.map(() => '') }),
  render({ guesses }) {
    return (
      `<p>${this.info}</p>` +
      cards
        .map(({ title, speaker, body }, i) => {
          const guess = guesses[i];
          const prediction = guess && guess !== speaker ? `予想は「${guess}」。` : '';
          const actual = speaker === '誰も' ? '誰も言っていない。' : `送ったのは、${speaker}。`;
          return `<div class="memory-card">
          <div class="memory-heading"><b>${title}</b>${guess ? '<small>確認済み</small>' : ''}</div>
          ${snapshot(ticket, i)}
          <div class="memory-names" role="group" aria-label="${title}と送ったのは誰？">
            ${names.map((name, j) => `<button data-move="guess-${i}-${j}" aria-pressed="${name === guess}"${guess && name === speaker ? ' class="speaker"' : ''}>${name}</button>`).join('')}
          </div>
          ${guess ? `<div data-reaction><b>${prediction}${actual}</b>${lines(body)}</div>` : ''}
        </div>`;
        })
        .join('') +
      progress(guesses)
    );
  },
  move({ guesses }, key) {
    const hit = /^guess-([0-2])-([0-2])$/.exec(key);
    if (hit) guesses[hit[1]] = names[hit[2]];
  },
  check({ guesses }) {
    const missing = cards[guesses.indexOf('')];
    return missing ? `${missing.title}も確かめてみよう。` : '';
  },
};

import { ticket } from '../scenes/classmates.mjs?v=2';
import { snapshot, lines, progress } from './memories.mjs?v=1';

const ride = {
  title: 'そのとき、最初に話を持ちかけたのは？',
  action: '三つの場面を思い出す',
  lead: '律と俺って、いつからいつも一緒なんだっけ。',
  info: 'それぞれの場面で、最初に話を持ちかけたのは誰だっけ。名前を一つ選ぶと、そのときの様子を思い出せる。',
  cards: [
    {
      tag: '四月',
      title: '筆箱のステッカー',
      speaker: '悠人',
      body: '「そのバンド知ってんの？」\n俺が律の机まで行った。曲の好みは全然合わなかった。俺が好きな曲を言うたびに、律が首をひねるのが面白かった。',
    },
    {
      tag: '五月',
      title: '調理実習の班',
      speaker: '先生',
      body: '「律も誘って四人で組んでくれる？」\n先生が俺に頼みに来た。それで俺が律を誘った。\n卵の割り方であんなに笑うことになるとは、まだ知らない。',
    },
    {
      tag: '先週',
      title: '昼の校内放送',
      speaker: '律',
      body: '「放送室行こうぜ。リクエスト、今日までだって」\n律が俺の机まで来た。\n俺が好きな曲のタイトル、やたら長いのに、もう全部書いてあった。',
    },
  ],
  resultTitle: '俺の机まで',
  result: '先週のあれ、うれしかったな。\nあの日、先生は出張でいなかった。\nじゃあ今日、律は誰と座りたいんだろう。',
  submit: '廊下に戻る',
};
const names = ['悠人', '律', '先生'];

export const game = {
  ...ride,
  trackReview: true,
  replayLabel: '三つの場面を読み返す',
  fromReview: { time: '木曜　廊下で先生に返事をする前', choiceLabel: '最初の選択に戻る' },
  create: () => ({ guesses: ride.cards.map(() => '') }),
  render({ guesses }) {
    return (
      `<p>${ride.info}</p>` +
      ride.cards
        .map(({ tag, title, speaker, body }, i) => {
          const guess = guesses[i];
          const prediction = guess && guess !== speaker ? `予想は「${guess}」。` : '';
          return `<div class="memory-card">
        <div class="memory-heading"><b>${tag}　${title}</b>${guess ? '<small>振り返った</small>' : ''}</div>
        ${snapshot(ticket, i)}
        <div class="memory-names" role="group" aria-label="${title}で最初に話を持ちかけた人">
          ${names.map((name, j) => `<button data-move="guess-${i}-${j}" aria-pressed="${name === guess}"${guess && name === speaker ? ' class="speaker"' : ''}>${name}</button>`).join('')}
        </div>
        ${guess ? `<div data-reaction><b>${prediction}最初に話を持ちかけたのは、${speaker}。</b>${lines(body)}</div>` : ''}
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
    // A different prediction still uncovers the whole memory.
    const missing = ride.cards[guesses.indexOf('')];
    return missing ? `「${missing.title}」も思い出してみよう。` : '';
  },
};

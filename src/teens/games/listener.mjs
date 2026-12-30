import { listener } from '../scenes/listener.mjs';
import { snapshot, lines, progress } from '../../../teens/games/memories.mjs?v=1';

const messages = {
  action: '送る前に消した言葉を思い出す',
  title: '送らなかった三行',
  lead: '日和に私の話をしたの、いつだっけ。',
  info: '紬が送った返事を一つずつ押すと、送る前に消した言葉を思い出せるよ。',
  cards: [
    {
      time: '先週の火曜',
      title: '画材屋で',
      received: '今日も二人だけで先に帰っちゃった',
      sent: 'もう駅？　電車来るまで話そ',
      unsent: '日和が選んだほうの青、買ったよ',
      thought:
        '前に、青いペンを二本並べて日和に写真を送った。選んでくれた一本を買って、袋から出してまた撮った。あとで送ろうって、いったん消した。電車に乗れたよって返事が来たら、安心して、そのまま忘れてた。',
    },
    {
      time: '日曜の夜',
      title: '提出の前の日',
      received: '明日の部活行きたくない',
      sent: '明日のお昼、聞くよ',
      unsent: 'クジラ描けた！　最初に見る？',
      thought: '明日の朝、学校に出す絵。今、私だけ浮かれてたら、日和に悪い気がした。',
    },
    {
      time: '今日の夕方',
      title: '家に帰って',
      received: '頭痛いから今日休む。迎えに来なくていいよ',
      sent: '頭、もう平気？',
      unsent: '表紙だめだった。ちょっと泣いた',
      thought: '朝届いた一通に、夕方まで返事してなかった。先に頭痛のこと聞いてからでいいやって思った。',
    },
  ],
  submit: '消した三行を並べる',
  resultTitle: '一行目',
  result:
    'ペンを買った。絵が描けた。落ちた。\nどれも、日和に一番に言いたかった。\nクジラのことで、最後に私が送ったのって、青いペンを二本並べて「どっちがいい？」って聞いた、あの写真だ。\nあいつ、私がまだ色で迷ってると思ってたりして。',
  guide: '三つの返事を開いたら、消した三行を並べよう。「新しい返事を開く」を押すと、最初の選択肢が一つ増えるよ。',
  unlockLabel: '新しい返事を開く',
};
export const game = {
  ...messages,
  trackReview: true,
  replayLabel: '送らなかった三行を読み返す',
  fromReview: { time: '水曜　日和に返事をする前', choiceLabel: '最初の選択に戻る' },
  resultIntro: `<blockquote>${messages.cards.map((c) => lines(c.unsent)).join('')}</blockquote>`,
  create: () => ({ open: -1, read: messages.cards.map(() => false) }),
  render({ open, read }) {
    return (
      `<p>${messages.info}</p>` +
      messages.cards
        .map(
          (card, i) => `
      <div class="memory-card">
        <div class="memory-heading"><b>${card.time}　${card.title}</b>${read[i] ? '<small>確認済み</small>' : ''}</div>
        <p class="received"><small>日和</small>${card.received}</p>
        <button class="sent" data-move="read-${i}" aria-expanded="${open === i}">
          <small>紬　／　送った返事</small>${card.sent} ${open === i ? '−' : '＋'}
        </button>
        ${
          open === i
            ? `<div data-reaction>${snapshot(listener, i)}
          <small>送る前に消した言葉</small><b>${card.unsent}</b>${lines(card.thought)}
        </div>`
            : ''
        }
      </div>`,
        )
        .join('') +
      progress(read)
    );
  },
  move(state, key) {
    if (!/^read-[0-2]$/.test(key)) return;
    const i = Number(key.slice(-1));
    state.open = state.open === i ? -1 : i;
    state.read[i] = true;
  },
  check({ read }) {
    const missing = messages.cards[read.indexOf(false)];
    return missing ? `「${missing.title}」で、紬が送った返事を押してみよう。` : '';
  },
};

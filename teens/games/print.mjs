import { print } from '../scenes/classmates.mjs?v=1';
import { snapshot, lines, progress } from './memories.mjs?v=1';

const album = {
  title: '茉奈とのアルバム',
  action: '去年の写真をめくってみる',
  lead: 'そういえば、去年の文化祭も、二人で撮ったよね。',
  info: '写真を一枚ずつ裏返すと、その頃のやりとりを思い出せる。',
  cards: [
    {
      tag: '去年の文化祭',
      title: '焼きそば',
      body: '「私、口に青のりついてるじゃん！」\n「取っといたよ。ほら」\n「茉奈、神。今度から毎回お願いしたいわ笑」\n茉奈が載せたツーショットを保存した。私のストーリーには、焼きそばだけ載せた。',
    },
    {
      tag: '冬休み',
      title: '駅前のツリー',
      body: '茉奈が私のスマホを借りて、二人で撮った写真を探してた。\n「あれっ。こっち、目の大きさ違うよ」\n同じ写真を二枚残してたの、忘れてた。\n「……寝不足で、片方だけむくんでさ」\n「へえ、こんな自然にできるんだ」',
    },
    {
      tag: '春の遠足',
      title: 'お弁当',
      body: '「莉子、写真送ってー」\n自分のほっぺだけ、いつものように直してから送った。\n「こっちもやっといてよ笑」\n私だけいじったの、分かっちゃったんだ。\n「次から二人分ね！」\nそう返したのは、私だ。',
    },
  ],
  resultTitle: '二人分',
  result:
    '「次から二人分ね！」\nあのとき茉奈は、なんて返してきたんだっけ。\n思い出した。両手で大きい丸を作ってる、あの猫のスタンプだ。\nあれ、今日も続いてるのかな。',
  submit: '今年の写真に戻る',
};
export const game = {
  ...album,
  trackReview: true,
  replayLabel: '写真をもう一度めくる',
  fromReview: { time: '文化祭の土曜　茉奈に返事をする前', choiceLabel: '最初の選択に戻る' },
  create: () => ({ cards: album.cards.map(() => 'new') }),
  render({ cards }) {
    return (
      `<p>${album.info}</p>` +
      album.cards
        .map(({ tag, title, body }, i) => {
          const open = cards[i] === 'open';
          return `<div class="memory-card">
        <button data-move="flip-${i}" aria-expanded="${open}">
          <span class="memory-heading"><b>${tag}　${title}</b><small>${open ? '写真に戻す' : cards[i] === 'new' ? '裏返す' : 'もう一度読む'} ↻</small></span>
          ${open ? '' : snapshot(print, i)}
        </button>
        ${open ? `<div data-reaction>${lines(body)}</div>` : ''}
      </div>`;
        })
        .join('') +
      progress(cards.map((state) => state !== 'new'))
    );
  },
  move({ cards }, key) {
    if (!/^flip-[0-2]$/.test(key)) return;
    const index = Number(key.slice(-1));
    cards[index] = cards[index] === 'open' ? 'read' : 'open';
  },
  check({ cards }) {
    const missing = album.cards[cards.indexOf('new')];
    return missing ? `「${missing.title}」も裏返してみよう。` : '';
  },
};

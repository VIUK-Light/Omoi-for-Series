import { bank } from '../scenes/bank.mjs?v=1';
import { snapshot, progress } from './memories.mjs?v=1';

const options = ['明細で確認', 'DMの説明', 'まだ不明'];
const cards = [
  ['木曜に一万円、金曜に十万円が入った', 0, '一万円は昨日のお昼に確認した。今日の十万円は別の入金だ。'],
  ['今日の十万円は別の人に送るはずだった', 1, 'そう書いてきたのはお金配りのアカウント。明細に振り込みの理由は書いていない。'],
  ['十万円を振り込んだ人が、本当は何にお金を払ったのか', 2, 'その人とは一度も話していない。私が読んだのは、お金配りの人のDMだけだ。'],
];

export const game = {
  title: '明細とDMを見比べる',
  lead: '昨日の入金から、順番に見直してみる。',
  action: '三つの情報を仕分ける',
  submit: '美緒の気づきを読む',
  resultTitle: '返した、よね？',
  result: '今日の二行。プラス十万円、マイナス十万円。\n金額ばかり見てた。振り込んでくれた人と、私が送った先の名前が違う。\n今日、十万円を振り込んだ人には、私が十万円もらったままに見えてる？',
  trackReview: true,
  create: () => ({ guesses: cards.map(() => '') }),
  render({ guesses }) {
    return `<div class="memory-card">
        <b>銀行アプリの入出金明細</b>
        <p>木曜　入金　＋10,000円</p>
        <p>金曜　入金　＋100,000円　タナカ</p>
        <p>金曜　送金　−100,000円　サトウ</p>
      </div>
      <blockquote>別の方にお送りする分です。返していただけますか</blockquote>
      <p>明細で確かめられること、DMで説明されたこと、まだ分からないことに分けてみよう。</p>` +
      cards.map(([title, answer, detail], i) => {
        const guess = guesses[i];
        return `<div class="memory-card"><b>${title}</b>${snapshot(bank, i)}
          <div class="memory-names" role="group" aria-label="${title}">
          ${options.map((option, j) => `<button data-move="sort-${i}-${j}" aria-pressed="${option === guess}"${guess && j === answer ? ' class="speaker"' : ''}>${option}</button>`).join('')}
          </div>${guess ? `<div data-reaction><b>${options[answer]}</b><p>${detail}</p></div>` : ''}</div>`;
      }).join('') + progress(guesses);
  },
  move({ guesses }, key) {
    const hit = /^sort-([0-2])-([0-2])$/.exec(key);
    if (hit) guesses[hit[1]] = options[hit[2]];
  },
  check({ guesses }) {
    const missing = cards[guesses.indexOf('')];
    return missing ? '「' + missing[0] + '」を選んでみよう。' : '';
  },
};

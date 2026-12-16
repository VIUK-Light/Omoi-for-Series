import { questionCardFrameMarkup } from '../shared/question-card.mjs?v=couples-live-2';
import { drawSyncCards } from '../shared/us-sync-cards.mjs';
import { syncExample, teamResult } from './score.mjs';

// One player enters the numbers everyone showed. No names or saved picks.
export function createTogetherCards({ escape, primary }) {
  let hand;
  let count = 3;
  let index = 0;
  let score = 0;
  let retry = false;
  let locked = [];
  let picks = [];
  let flipped = false;

  function setup() {
    const sizes = [2, 3, 4, 5, 6].map(n =>
      `<button class="us-deck us-round" type="button" data-action="sync-count" data-count="${n}" aria-pressed="${n === count}">${n}人</button>`).join('');
    return `<h1 class="us-page-title" tabindex="-1">かぶらず選べ！</h1>
      <p class="us-goal">全員ちがう番号なら1点。3問中2点で勝ち！</p>
      <p class="us-intro">相談せずにひとつ選んで、せーので指か声で番号を出そう。代表が全員分の番号をタップ。かぶった人だけ一度やり直せます。</p>
      ${syncExample()}
      <fieldset class="us-fieldset"><legend>何人で遊ぶ？</legend><div class="us-rounds us-people">${sizes}</div></fieldset>
      <div class="us-start">${primary(`${count}人ではじめる`, 'sync-start')}</div>
      <div class="us-actions"><button class="us-text-button" data-action="finish" type="button">← あそびかたを選び直す</button></div>`;
  }

  function render() {
    if (!hand) return setup();
    if (index === hand.questions.length) {
      return `<h1 class="us-page-title" tabindex="-1">かぶらず選べ！</h1>${teamResult(score, index)}
        <div class="us-actions">${primary('新しい3問でもう一度', 'sync-start')}
          <button class="us-text-button" data-action="finish" type="button">あそびかたに戻る</button></div>`;
    }
    const card = hand.questions[index];
    const shown = [...locked, ...picks];
    const done = shown.length === count;
    const hit = done && new Set(shown).size === count;
    const collision = done && !hit && !retry;
    const options = card.options.slice(0, count).map((text, i) => {
      const n = i + 1;
      const votes = shown.filter(pick => pick === n).length;
      const label = locked.includes(n) ? '確定' : votes ? `${votes}人` : '';
      return `<li><button type="button" class="us-option" data-action="sync-pick" data-number="${n}" ${done || locked.includes(n) ? 'disabled' : ''}>
        <span class="us-choice-number">${n}</span><span class="us-option-text">${escape(text)}</span>
        <strong class="us-pick-count">${label}</strong></button></li>`;
    }).join('');
    const frame = questionCardFrameMarkup({
      id: 'sync-' + card.id, target: 'Us', className: 'us-question us-sync-card', revealed: flipped,
      frontLabel: 'かぶらず選べ！', backLabel: 'もう少し話す',
      frontContent: `<h1 id="main-question" class="question-text" tabindex="-1"${flipped ? '' : ' aria-describedby="sync-instruction"'}>${escape(card.prompt)}</h1>
        <ol class="us-options" role="list" aria-label="出た番号を人数分タップ">${options}</ol>`,
      backContent: `<p class="question-category">もう少し話す</p>
        <h2 id="follow-up-question" class="follow-up-text" tabindex="-1">${escape(card.followup)}</h2>
        <p class="us-question-reference">${escape(card.prompt)}</p>`,
    });
    const instruction = done
      ? hit ? '全員ちがう！ ＋1点' : collision ? 'かぶった！ 同じ番号の人だけ、もう一度。' : 'またかぶった！ この問は0点。'
      : retry ? `かぶった${count - locked.length}人だけ、残った番号でせーの！`
        : '<span>相談せずに選んで、せーので指か声で出そう！</span><span>出た番号をタップ。1が2人なら、1を2回。</span>';
    const next = index === hand.questions.length - 1 ? '結果を見る' : '次のカードへ';
    return `<p class="us-progress"><span>${index + 1} / ${hand.questions.length} 問目</span><span>${score + Number(hit)}点・2点で勝ち</span></p>
      ${flipped ? '' : `<p id="sync-instruction" class="us-instruction">${instruction}</p>`}
      <div class="card-stage">${frame}</div>
      <div class="us-actions us-sync-actions">
        ${flipped ? primary('問いに戻る', 'sync-flip') : `
          ${done ? collision ? primary('かぶった人だけ選び直す', 'sync-retry') : primary(next, 'sync-next')
            : `<p class="us-helper" role="status">入力済み　${picks.length} / ${count - locked.length} 人</p>`}
          ${picks.length ? '<button class="us-text-button" data-action="sync-undo" type="button">ひとつ戻す</button>' : ''}
          ${done ? '<button class="us-text-button" data-action="sync-flip" type="button">もう少し話す</button>' : ''}
          ${!done || collision ? '<button class="us-text-button" data-action="sync-next" type="button">パス（0点）</button>' : ''}`}
      </div>`;
  }

  function handle(button) {
    switch (button.dataset.action) {
      case 'sync-count': count = Number(button.dataset.count); break;
      case 'sync-start':
        hand = drawSyncCards(hand?.usedIds);
        index = score = 0;
        break;
      case 'sync-pick': picks.push(Number(button.dataset.number)); break;
      case 'sync-undo': picks.pop(); break;
      case 'sync-retry':
        locked = picks.filter(n => picks.indexOf(n) === picks.lastIndexOf(n));
        picks = [];
        retry = true;
        break;
      case 'sync-flip': flipped = !flipped; break;
      case 'sync-next':
        if (new Set([...locked, ...picks]).size === count) score++;
        index++;
        picks = [];
        locked = [];
        retry = false;
        break;
    }
  }
  return { render, handle, get active() { return Boolean(hand && index < hand.questions.length); }, get flipped() { return flipped; } };
}

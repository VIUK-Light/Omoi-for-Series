import { questionCardFrameMarkup } from '../shared/question-card.mjs?v=couples-live-2';
import { drawSyncCards } from '../shared/us-sync-cards.mjs';

// Only the card and the visible instructions change. People choose out loud
// or with their hands; the device never receives anyone's choice.
export function createTogetherCards({ escape, primary }) {
  let hand = drawSyncCards();
  let index = 0;
  let count = 3;
  let retry = false;
  let flipped = false;

  function render() {
    const card = hand.questions[index];
    const options = card.options.slice(0, count).map((text, i) =>
      `<li class="us-option"><span class="us-choice-number">${i + 1}</span><span class="us-option-text">${escape(text)}</span></li>`).join('');
    const frame = questionCardFrameMarkup({
      id: 'sync-' + card.id, target: 'Us', className: 'us-question us-sync-card', revealed: flipped,
      frontLabel: 'せーのでそろえる', backLabel: 'もう少し話す',
      frontContent: `<h1 id="main-question" class="question-text" tabindex="-1"${flipped ? '' : ' aria-describedby="sync-instruction"'}>${escape(card.prompt)}</h1>
        <ol class="us-options" role="list" aria-label="選べる番号">${options}</ol>`,
      backContent: `<p class="question-category">もう少し話す</p>
        <h2 id="follow-up-question" class="follow-up-text" tabindex="-1">${escape(card.followup)}</h2>
        <p class="us-question-reference">${escape(card.prompt)}</p>`,
    });
    const instruction = retry
      ? 'かぶった人だけ、もう一度。かぶった番号と、誰も出さなかった番号から選んで、せーの！'
      : '<span>相談せずに番号を決めて、せーの！</span><span>指か声で出して、全員ちがえば成功！</span>';
    const sizes = [2, 3, 4, 5, 6].map(n =>
      `<button class="us-deck us-round" type="button" data-action="sync-count" data-count="${n}" aria-pressed="${n === count}">${n}人</button>`).join('');
    const next = index === hand.questions.length - 1 ? 'もう3枚' : '次のカードへ';
    return `<p class="us-progress"><span>せーのでそろえる</span><span>${index + 1} / ${hand.questions.length} 枚目</span></p>
      ${flipped ? '' : `<div class="us-rounds us-sync-count" role="group" aria-label="遊ぶ人数">${sizes}</div>
        <p id="sync-instruction" class="us-instruction">${instruction}</p>`}
      <div class="card-stage">${frame}</div>
      <div class="us-actions us-sync-actions">
        ${!flipped && !retry ? '<button class="us-secondary" data-action="sync-retry" type="button">かぶった人だけ、もう一度</button>' : ''}
        ${primary(flipped ? '問いに戻る' : 'もう少し話す', 'sync-flip')}
        <button class="us-text-button" data-action="sync-next" type="button">${next}</button>
        <p class="us-helper">話すだけでも、パスしてもOK。答えの入力は不要です。</p>
      </div>`;
  }

  function handle(button) {
    switch (button.dataset.action) {
      case 'sync-count':
        if (count !== Number(button.dataset.count)) {
          count = Number(button.dataset.count);
          retry = false;
        }
        break;
      case 'sync-retry': retry = true; break;
      case 'sync-flip': flipped = !flipped; break;
      case 'sync-next':
        index++;
        if (index === hand.questions.length) {
          hand = drawSyncCards(hand.usedIds);
          index = 0;
        }
        flipped = false;
        retry = false;
        break;
    }
  }
  return { render, handle, get flipped() { return flipped; } };
}

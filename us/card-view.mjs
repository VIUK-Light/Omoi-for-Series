import { usQuestionMarkup } from '../shared/display-copy/us.mjs';
import { questionCardFrameMarkup } from '../shared/question-card.mjs?v=card-ui-1';

const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

function choiceOptions(card) {
  return `<ol class="us-options" aria-label="2つの選択肢">${card.options.map((option, index) => `<li><button class="us-option" data-choice="${index + 1}" type="button"><span class="us-choice-number">${index + 1}</span><span class="us-option-text">${escape(option.text)}</span></button></li>`).join('')}</ol>`;
}

function revealedAnswer(card, game) {
  const text = card.options[Number(game.answer) - 1]?.text;
  return text ? `<span class="us-choice-number">${game.answer}</span><span class="us-option-text">${escape(text)}</span>` : '';
}

function revealFace(card, game, person) {
  return `<h1 id="main-question" class="us-score-title" tabindex="-1">${escape(person.name)}の答え</h1>
    ${game.prediction ? `<p class="us-goal">${game.prediction === game.answer ? '的中！ ＋1点' : 'はずれ！ 0点'}</p>
      <p class="us-question-reference">みんなの予想は「${escape(card.options[Number(game.prediction) - 1].text)}」</p>` : ''}
    <div class="us-revealed">${revealedAnswer(card, game)}</div>
    <p class="us-question-reference">問い：${usQuestionMarkup(card.prompt)}</p><p class="us-reason">みんなが予想した理由と比べながら、そう答えた理由を話してみよう。</p>`;
}

function conditionFace(card, game) {
  // The committed answer must not enter either face's markup until reveal.
  const publicAnswer = game.screen === 'score' && game.answer
    ? `<div class="us-public-answer"><span class="us-answer-label">主役の答え</span><p>${revealedAnswer(card, game)}</p></div>`
    : '';
  return `<aside class="us-card-condition${game.conditionOpen ? ' us-condition' : ''}" aria-labelledby="follow-up-question"><h2 id="follow-up-question" class="follow-up-text us-condition-title" tabindex="-1">もしも、この条件なら？</h2><p class="us-condition-copy">${usQuestionMarkup(card.condition)}</p></aside>
    <p class="us-question-reference">${usQuestionMarkup(card.prompt)}</p>${publicAnswer}
    <p class="us-reason">ここからは自由に話すおまけ。追加の入力はありません。</p>`;
}

export function gameCardMarkup(card, game, person) {
  const revealed = game.screen === 'score';
  const choosing = !revealed && game.screen === 'choose';
  const hint = game.screen === 'guess'
    ? '<p class="us-reason">主役の答えと理由を予想してみよう。<br>下の予想を押すと答えが出ます。</p>'
    : '';
  const front = revealed
    ? revealFace(card, game, person)
    : `<h1 id="main-question" class="question-text" tabindex="-1">${usQuestionMarkup(card.prompt)}</h1>${choosing ? choiceOptions(card) : hint}`;
  return `<div class="card-stage">${questionCardFrameMarkup({
    id: card.id, target: 'Us', className: 'us-question', revealed: game.conditionOpen,
    frontLabel: revealed ? '主役の答え' : game.screen === 'choose' ? '主役だけが答える' : 'みんなで予想する',
    backLabel: 'おまけの会話',
    frontContent: front,
    backContent: revealed ? conditionFace(card, game) : '',
  })}</div>`;
}

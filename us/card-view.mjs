import { usQuestionMarkup } from '../shared/display-copy/us.mjs?v=us-fit-2';
import { questionCardFrameMarkup } from '../shared/question-card.mjs?v=card-ui-1';
import { reportButton } from '../shared/question-report.mjs';

const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

// Offline answers commit immediately. Live answers and guesses stay editable until sent.
export function choiceOptions(card, mode, selected = null) {
  const attribute = { choose: 'data-choice', answer: 'data-answer-choice', guess: 'data-guess-choice' }[mode];
  const perspective = mode === 'guess' ? '主役にあてはまる？' : '自分にあてはまる？';
  const options = card.options.map(option => {
    const pressed = mode === 'choose' ? '' : ` aria-pressed="${selected === option.id}"`;
    return `<li><button class="us-option" ${attribute}="${option.id}" type="button"${pressed}><span class="us-choice-number" aria-hidden="true">${option.id}</span><span class="us-option-text">${escape(option.text)}</span></button></li>`;
  }).join('');
  return `<p id="us-perspective" class="us-perspective">${perspective}</p>
    <ol class="us-options us-answer-pair" aria-labelledby="us-perspective">${options}</ol>`;
}

function revealedAnswer(card, game) {
  const text = card.options[Number(game.answer) - 1]?.text;
  return text ? `<span class="us-choice-number">${game.answer}</span><span class="us-option-text">${escape(text)}</span>` : '';
}

function revealFace(card, game, person) {
  return `<h1 id="main-question" class="us-score-title" tabindex="-1">${escape(person.name)}の答え</h1>
    <div class="us-revealed">${revealedAnswer(card, game)}</div>
    ${game.prediction ? `<p class="us-prediction">みんなの予想は「${escape(card.options[Number(game.prediction) - 1].text)}」</p>
      <p class="us-goal">${game.prediction === game.answer ? '的中！ ＋1点' : 'はずれ！ 0点'}</p>` : ''}
    <p class="us-question-reference">${usQuestionMarkup(card.prompt)}</p>
    <p class="us-reason">どんな場面を思い浮かべた？<br>みんなの予想と比べてみよう。</p>`;
}

function conditionFace(card, game) {
  // The committed answer must not enter either face's markup until reveal.
  const publicAnswer = game.screen === 'score' && game.answer
    ? `<div class="us-public-answer"><span class="us-answer-label">主役の答え</span><p>${revealedAnswer(card, game)}</p></div>`
    : '';
  return `<aside class="us-card-condition${game.conditionOpen ? ' us-condition' : ''}" aria-labelledby="follow-up-question"><h2 id="follow-up-question" class="follow-up-text us-condition-title" tabindex="-1">この条件なら、答えは変わる？</h2><p class="us-condition-copy">${usQuestionMarkup(card.condition)}</p></aside>
    <p class="us-question-reference">${usQuestionMarkup(card.prompt)}</p>${publicAnswer}
    <p class="us-reason">ここからは自由に話してみよう。</p>`;
}

export function usReportButton(card, conditionOpen) {
  return conditionOpen ? reportButton(card.id, 'condition', card.condition)
    : reportButton(card.id, 'main', card.prompt);
}

export function gameCardMarkup(card, game, person) {
  const revealed = game.screen === 'score';
  const choosing = !revealed && game.screen === 'choose';
  const predictions = game.screen === 'guess'
    ? `<p class="us-perspective">主役にあてはまる？</p>
       <p class="us-reason">主役の答えと理由を予想してみよう。</p>
       <div class="us-predictions">${card.options.map((option, i) =>
         `<button class="us-primary" type="button" data-action="reveal" data-prediction="${i + 1}">${escape(option.text)}と予想</button>`
       ).join('')}</div>`
    : '';
  const front = revealed
    ? revealFace(card, game, person)
    : `<h1 id="main-question" class="question-text" tabindex="-1">${usQuestionMarkup(card.prompt)}</h1>${choosing ? choiceOptions(card, 'choose') : predictions}`;
  return `<div class="card-stage">${usReportButton(card, game.conditionOpen)}${questionCardFrameMarkup({
    id: card.id, target: 'Us', className: 'us-question', revealed: game.conditionOpen,
    frontLabel: revealed ? '主役の答え' : game.screen === 'choose' ? '主役だけが答える' : 'みんなで予想する',
    backLabel: 'おまけの会話',
    frontContent: front,
    backContent: revealed ? conditionFace(card, game) : '',
  })}</div>`;
}

import { usQuestionMarkup } from '../shared/display-copy/us.mjs?v=clock-1';
import { US_CHOICES } from './deck.mjs?v=live-auth-1';
import { questionCardFrameMarkup } from '../shared/question-card.mjs?v=card-ui-1';
import { reportButton } from '../shared/question-report.mjs?v=feedback-6';

const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

// Ways to ask around the subject without asking for the answer itself.
export const ASK_IDEAS = ['最近いつあった？', 'どんなときにそう思う？', '友だちなら、あなたを何て言う？'];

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

function predictionResult({ answer, prediction, players }) {
  const guessers = players.length - 1;
  const correct = answer === '1' ? prediction : guessers - prediction;
  const [yes, no] = US_CHOICES;
  return guessers === 1
    ? `<p class="us-prediction">予想は「${prediction ? yes : no}」</p>
      <p class="us-goal">${correct ? '的中！ ＋1点' : 'はずれ！ 0点'}</p>`
    : `<p class="us-prediction">予想は「${yes}」${prediction}人・「${no}」${guessers - prediction}人</p>
      <p class="us-goal">${correct ? `${correct === guessers ? '全員' : correct + '人が'}的中！ ＋${correct}点` : '全員はずれ！ 0点'}</p>`;
}

function revealFace(card, game, person) {
  return `<h1 id="main-question" class="us-score-title" tabindex="-1">${escape(person.name)}の答え</h1>
    <div class="us-revealed">${revealedAnswer(card, game)}</div>
    ${game.prediction == null ? '' : predictionResult(game)}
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

// Everyone shows a prediction at once. One tap records the count and opens the answer.
function predictionButtons(guessers) {
  const [yes, no] = US_CHOICES;
  const choices = guessers === 1 ? [[1, `${yes}と予想`], [0, `${no}と予想`]]
    : Array.from({ length: guessers + 1 }, (_, n) => [n, `${n}人`]);
  return `<p class="us-perspective" id="us-count-label">${guessers === 1 ? '主役にあてはまる？' : `せーので予想！「${yes}」は何人？`}</p>
    <div class="us-predictions" role="group" aria-labelledby="us-count-label">${choices.map(([n, label]) =>
      `<button class="us-primary" type="button" data-action="reveal" data-prediction="${n}">${label}</button>`).join('')}</div>`;
}

export function usReportButton(card, conditionOpen) {
  return conditionOpen ? reportButton(card.id, 'condition', card.condition)
    : reportButton(card.id, 'main', card.prompt);
}

export function gameCardMarkup(card, game, person) {
  const revealed = game.screen === 'score';
  const choosing = !revealed && game.screen === 'choose';
  const predictions = game.screen === 'guess'
    ? `<p class="us-perspective">質問タイム</p>
       <p class="us-reason">主役にひとつだけ質問しよう。<br>主役はうそをつかず、はぐらかしてね。<br>「そう？」と直接聞くのはなし。</p>
       <ul class="us-ask-examples" aria-label="質問の例">${ASK_IDEAS.map(text => `<li>「${text}」</li>`).join('')}</ul>
       ${predictionButtons(game.players.length - 1)}`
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

// Couples Live – the room syncs answers, each reader controls their own place.
import { questionMarkup as escape } from '../shared/question-text.mjs?v=card-ui-1';
import { discussionQuestionMarkup } from '../shared/display-copy/discussion.mjs?v=topics-2';
import { reportButton } from '../shared/question-report.mjs';

// Short, two-sided questions for the stance picker. Keep the full letter intact.
const topics = {
  'editorial-couples-episode-011': ['名字を変えたいという', '自分の希望を優先していい？'],
  'editorial-couples-episode-013': ['今の彼より、昔の相手との', '結婚を考えてもいい？'],
  'editorial-couples-episode-014': ['彼のために', '別れた方がいい？'],
  'editorial-couples-episode-015': ['中身を見てもらうにも、', 'まず見た目が大事？'],
  'editorial-couples-episode-016': ['元カノの交際を', '止めた方がいい？'],
  'editorial-couples-episode-017': ['結婚相手に求める条件を', '一つに絞れる？'],
  'editorial-couples-episode-019': ['恋愛感情のない同性に', '頼むのも浮気になる？'],
  'editorial-couples-episode-024': ['隠し事があるかもしれなくても、', '恋人を信じる？'],
  'editorial-couples-episode-028': ['誠実さよりも、', '結局は見た目が大事？'],
  'editorial-couples-episode-029': ['恋愛感情がなければ、', '浮気にはならない？'],
  'editorial-couples-episode-133': ['恋人がいても、好みの顔の', '推しを見ていていい？'],
  'editorial-couples-episode-134': ['恋人に内緒で', '推しとDMを続けていい？'],
  'editorial-couples-episode-135': ['恋人が嫌がったら、', '推しとの個人的な連絡は', 'やめるべき？'],
  'editorial-couples-episode-136': ['今は、結婚の話を', 'いったん止めた方がいい？'],
  'editorial-couples-episode-137': ['彼女に「触れ合えなくて', '寂しい」と伝えてもいい？'],
  'editorial-couples-episode-138': ['お金を払ったからこそ、', '相手が特別に', '見えることはある？'],
  'editorial-couples-episode-139': ['ふたりの時間のために、', '推し活を少し減らしてと', '頼んでもいい？'],
  'editorial-couples-episode-140': ['恋人の趣味のよさが', '分からなくても、', '応援はできる？'],
  'editorial-couples-episode-141': ['セックス中にAVを見るなら、', '先に相手に聞く必要がある？'],
  'editorial-couples-episode-142': ['SNSの性的な動画も', '「AVは見ない」の', '約束に含まれる？'],
  'editorial-couples-episode-143': ['ほかの人を', '好きになっただけでも、', '浮気になる？'],
  'editorial-couples-episode-144': ['普段は割り勘でも、', '誕生日はお祝いする側が', 'ごちそうした方がいい？'],
  'editorial-couples-episode-145': ['今は同棲を', '延期した方がいい？'],
  'editorial-couples-episode-146': ['今、次に話す日だけでも', '決めてほしいと頼んでいい？'],
  'editorial-couples-episode-147': ['今度は彼から', '連絡が来るまで', '待ってみてもいい？'],
  'editorial-couples-episode-148': ['この相談で', 'いちばん気になるのは、', '断ったあとの彼の反応？'],
  'editorial-couples-episode-149': ['友達に反対されても、', '今は「別れたくない」を', '優先していい？'],
  'editorial-couples-episode-150': ['別れるか決める前に、', 'しばらく彼と', '距離を置いてもいい？'],
  'editorial-couples-episode-151': ['彼をまだ信じきれなくても、', '位置情報の共有は', 'やめた方がいい？'],
  'editorial-couples-episode-152': ['付き合って安心すると、', '好きなままでも', '連絡は減るもの？'],
  'editorial-couples-episode-153': ['会いたい頻度が違っても、', '好きな気持ちは', '同じくらいってことはある？'],
  'editorial-couples-episode-154': ['「晩ごはん何？」と', '電話したくなるのも', '「好き」のうち？'],
  'editorial-couples-episode-155': ['彼が彼女を', '信用できなくなるのも', '無理はない？'],
};

function primary(action, label, extra = '') {
  return `<button type="button" class="primary-button" data-action="online-${action}" ${extra}>${label}</button>`;
}

function link(action, label) {
  const popup = action === 'skip-consultation' ? ' aria-haspopup="dialog"' : '';
  return `<button type="button" class="text-button" data-action="online-${action}"${popup}>${label}</button>`;
}

function letter(text, v, reviewing, skip) {
  const labels = {
    writing: v.ownEntry ? '意見に戻る' : '意見を書く',
    predicting: '予想に戻る',
    revealed: 'ふたりの意見に戻る',
    'deep-writing': '回答に戻る',
    'deep-revealed': 'ふたりの答えに戻る',
  };
  // Preserve paragraphs and list items, but let prose reflow at the letter width.
  const paragraphs = text.split(/\n{2,}/u).map(p => {
    const lines = p.split(/\n(?=・)/u).map(line => escape(line.replaceAll('\n', '')));
    return `<p>${lines.join('<br>')}</p>`;
  }).join('');
  return `<div class="consultation-heading">
      <div><h1 tabindex="-1">恋の相談室</h1>${skip}</div>
      <img class="couples-art" src="../shared/art/couples-letter.webp" alt="">
    </div>
    <article id="main-question">${paragraphs}</article>
    ${primary('answer-letter', reviewing ? labels.revealed : labels[v.screen])}
    ${reportButton(v.questionId, 'main', text)}`;
}

// Keep the values used by existing rooms and saved rounds.
const stanceLabels = new Map([['賛成', 'そう思う'], ['反対', 'そう思わない']]);

export function stanceMarkup(value) {
  const label = stanceLabels.get(value);
  return label ? `<span class="consultation-stance">「${label}」</span>` : '';
}

function stances(selected, partner) {
  const legend = partner ? `<legend>${escape(partner)}はどっちだと思う？</legend>` : '<legend class="us-sr-only">あなたの答え</legend>';
  return `<fieldset class="consultation-stances">${legend}
    ${[...stanceLabels].map(([value, title]) => `<label>
      <input type="radio" name="stance" data-stance="${partner ? '相手の立場' : '自分の立場'}" value="${value}" ${value === selected ? 'checked' : ''}>
      <span>${title}</span>
    </label>`).join('')}
  </fieldset>`;
}

function input(id, label, value) {
  return `<div class="consultation-input">
    <label for="${id}">${label}<span class="consultation-count" aria-hidden="true">${value.length} / 200</span></label>
    <textarea id="${id}" rows="3" maxlength="200" placeholder="思ったことを書いてね">${escape(value)}</textarea>
  </div>`;
}

function reply(mine, name, text, stance) {
  return `<section class="consultation-reply">
    <h2>${mine ? 'あなた' : escape(name) + 'さん'}${stanceMarkup(stance)}</h2>
    <p class="couples-entry-text">${escape(text)}</p>
  </section>`;
}

function predictionResult(predictions, [mine, theirs]) {
  if (!mine || !theirs) return '';
  const myGuess = predictions?.find(p => p.playerId === mine.playerId)?.stancePrediction;
  const theirGuess = predictions?.find(p => p.playerId === theirs.playerId)?.stancePrediction;
  if (!myGuess || !theirGuess) return '';
  const partner = escape(theirs.name) + 'さん';
  const iGuessed = myGuess === theirs.stance;
  const theyGuessed = theirGuess === mine.stance;
  let result;
  if (iGuessed && theyGuessed) result = 'ふたりとも、相手の答えを当てました';
  else if (iGuessed) result = 'あなたの予想が当たりました';
  else if (theyGuessed) result = `${partner}の予想が当たりました`;
  else result = 'ふたりとも、相手の答えは予想と違いました';
  return `<details class="consultation-predictions">
    <summary>${result}</summary>
    <dl>
      <dt>あなたの予想</dt><dd>${partner}は${stanceMarkup(myGuess)}</dd>
      <dt>${partner}の予想</dt><dd>あなたは${stanceMarkup(theirGuess)}</dd>
    </dl>
  </details>`;
}

function replies(v, followUp = false) {
  const rows = followUp ? v.deepAnswers : v.entries;
  const ordered = [...(rows ?? [])].sort((a, b) => Number(b.playerId === v.you.id) - Number(a.playerId === v.you.id));
  const answers = ordered.map(row =>
    reply(row.playerId === v.you.id, row.name, followUp ? row.answer : row.thought, row.stance)
  ).join('');
  return `<section aria-label="${followUp ? 'ふたりの答え' : 'ふたりの考え'}" class="consultation-replies">
    ${answers}${followUp ? '' : predictionResult(v.predictions, ordered)}
  </section>`;
}

// Also used to refresh only the status when a partner sends during IME input.
export function consultationStatus(v, draft) {
  if (v.screen === 'writing') {
    if (v.ownEntry) return v.ownEntry.thought !== draft.thought.trim() || v.ownEntry.stance !== draft.stance
      ? '送信済みの意見に変更があります。' : '意見は送信済みです。相手が意見を送るまで変更できます。';
    return v.partnerSubmitted ? '相手は送信済みです。あなたが送ると予想に進みます。' : 'ふたりの予想がそろうまで、意見は非公開です';
  }
  if (v.screen === 'predicting') {
    if (v.ownPrediction) return v.ownPrediction.stancePrediction !== draft.stancePrediction
      ? '送信済みの予想に変更があります。' : '予想は送信済みです。';
    return v.partnerPredictionSubmitted ? '相手は送信済みです。あなたが送ると公開されます。' : '予想がそろうと、ふたりの意見が読めます';
  }
  if (v.deepOwnAnswer) return v.deepOwnAnswer !== draft.deepAnswer.trim()
    ? '送信済みの答えに変更があります。' : '答えは送信済みです。相手の記入を待っています。';
  return v.deepPartnerSubmitted ? '相手は送信済みです。あなたが送ると公開されます。' : 'ふたりが送ると、同時に公開されます';
}

function submit(v, draft, action, label, sent, phase) {
  return `${primary(action, label + (sent ? 'を送り直す' : 'を送る'))}
    <p class="selection-note consultation-status couples-${phase}-status" role="status">${consultationStatus(v, draft)}</p>`;
}

function prediction(v, draft, editing) {
  const partner = v.partnerName ? v.partnerName + 'さん' : '相手';
  if (v.ownPrediction && !editing) {
    return `<div class="consultation-wait" role="status">
      <img class="couples-art" src="../shared/art/couples-cups.webp" alt="">
      <p>${escape(partner)}が予想中です</p>
      <p>${escape(partner)}の答えを${stanceMarkup(v.ownPrediction.stancePrediction)}と予想しました</p>
    </div>${link('edit-prediction', '予想を変更する')}`;
  }
  return stances(draft.stancePrediction, partner)
    + submit(v, draft, 'submit-prediction', '予想', v.ownPrediction, 'prediction');
}

function nextAction(v, prompts, followUp) {
  if (!v.you.host) {
    const host = v.partnerName ? escape(v.partnerName) + 'さん' : 'ホスト';
    return `<p class="selection-note consultation-next">${host}が次へ進むのを待っています</p>`;
  }
  if (!followUp && prompts.length) {
    return primary('start-deep', 'さらに話す', `data-total="${prompts.length}"`) + link('next', '次の相談へ') + link('change-type', '選び直す');
  }
  if (followUp && v.deepIndex + 1 < v.deepTotal) return primary('next-deep', '次の問いへ');
  return primary('next', '次の相談へ') + link('change-type', '選び直す');
}

export function consultationMarkup(v, draft, panel, text, prompts) {
  const skip = v.canSkip ? link('skip-consultation', 'この相談を飛ばす') : '';
  if (panel.reading && text) return letter(text, v, panel.reviewing, skip);
  const followUp = v.screen.startsWith('deep-') && !panel.reviewing;
  const topic = topics[v.questionId] ?? ['この相談をどう思う？'];
  const title = followUp ? discussionQuestionMarkup(prompts[v.deepIndex] ?? '')
    : topic.map(part => `<span class="question-line">${escape(part)}</span>`).join('');
  const report = followUp ? reportButton(v.questionId, `extra-${v.deepIndex + 1}`, prompts[v.deepIndex])
    : reportButton(v.questionId, 'stance', topic.join(''));
  const header = `<div class="consultation-ref"><strong>恋の相談室</strong>
    ${text ? link('read-letter', '相談を読み返す') : ''}${report}</div>
    <h1 tabindex="-1"${followUp ? ' class="deep-question-text"' : ''}>${title}</h1>`;
  if (panel.reviewing) {
    return header + replies(v) + primary('return-to-discussion', v.screen === 'deep-writing' ? '回答に戻る' : 'ふたりの答えに戻る') + skip;
  }
  if (v.screen === 'writing') {
    return header + stances(draft.stance)
      + input('couples-thought', 'あなたの意見', draft.thought)
      + submit(v, draft, 'submit-entry', '意見', v.ownEntry, 'writing') + skip;
  }
  if (v.screen === 'predicting') return header + prediction(v, draft, panel.editingPrediction) + skip;
  const review = followUp && v.entries?.length ? link('review-opinions', 'ふたりの意見を見返す') : '';
  if (v.screen === 'deep-writing') {
    return header + input('couples-deep', 'あなたの答え', draft.deepAnswer)
      + submit(v, draft, 'submit-deep', '答え', v.deepOwnAnswer, 'deep') + review + skip;
  }
  return header + replies(v, followUp) + nextAction(v, prompts, followUp) + review + (v.you.host ? '' : skip);
}

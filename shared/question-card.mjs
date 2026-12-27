import { discussionQuestionMarkup } from "./display-copy/discussion.mjs?v=topics-2";
import { questionMarkup } from "./question-text.mjs?v=card-ui-1";

const isEpisode = (id, target) => target === "Couples" && id.startsWith("editorial-couples-episode-");
// These two authored character names stay intact even on narrow screens.
const episodeMarkup = text => discussionQuestionMarkup(text).replace(/アキさん|ユウさん/gu, name => `<span class="episode-name">${name}</span>`);

function followUpMarkup(id, target, text) {
  if (isEpisode(id, target)) return episodeMarkup(text);
  return target === "Couples" ? discussionQuestionMarkup(text) : questionMarkup(text);
}

function mainQuestionMarkup({ id, target, text, textFormat }) {
  if (["verbatim-consultation", "edited-consultation"].includes(textFormat)) {
    return `<span class="episode-scenario ${textFormat}">${questionMarkup(text)}</span>`;
  }
  // Episode authors put the question on the final line. Keep every character
  // while giving the narrated event and the question separate visual weight.
  const episode = isEpisode(id, target);
  const paragraphBreak = episode ? text.lastIndexOf("\n\n") : -1;
  const questionBreak = paragraphBreak >= 0 ? paragraphBreak : episode ? text.lastIndexOf("\n") : -1;
  const separator = paragraphBreak >= 0 ? "\n\n" : "\n";
  return questionBreak >= 0
    ? `<span class="episode-scenario">${episodeMarkup(text.slice(0, questionBreak))}</span>${separator}<span class="episode-prompt">${episodeMarkup(text.slice(questionBreak + separator.length))}</span>`
    : questionMarkup(text);
}

export function updateQuestionCardText(card, { id, target, text, followUp, followUpLabel, textFormat }) {
  card.querySelector("#main-question").innerHTML = mainQuestionMarkup({ id, target, text, textFormat });
  card.querySelector("#follow-up-question").innerHTML = followUpMarkup(id, target, followUp);
  if (followUpLabel) card.querySelector(".question-category").textContent = followUpLabel;
}

// One card surface for the conversation decks and the Us game. Callers escape
// their content before passing it here; the frame owns both accessible faces.
export function questionCardFrameMarkup({ id, target, frontContent, backContent, revealed = false, className = '', frontLabel = 'メインの質問', backLabel = '深掘り質問' }) {
  const seriesName = questionMarkup(target);
  return `<article id="question-card" data-question-id="${questionMarkup(id)}" class="question-card${className ? ` ${questionMarkup(className)}` : ''}${revealed ? " is-revealed" : ""}" aria-labelledby="${revealed ? "follow-up-question" : "main-question"}">
    <div class="question-card-inner">
      <section class="question-card-face question-card-front" aria-label="${questionMarkup(frontLabel)}" aria-hidden="${revealed}" ${revealed ? "inert" : ""}>
        <p class="card-series-name">${seriesName}</p>
        <div class="card-copy"><div class="card-copy-content">${frontContent}</div></div>
        <span class="card-rule" aria-hidden="true"></span>
      </section>
      <section class="question-card-face question-card-back" aria-label="${questionMarkup(backLabel)}" aria-hidden="${!revealed}" ${revealed ? "" : "inert"}>
        <p class="card-series-name">${seriesName}</p>
        <div class="card-copy"><div class="card-copy-content">${backContent}</div></div>
        <span class="card-rule" aria-hidden="true"></span>
      </section>
    </div>
  </article>`;
}

// Shared by the product and the localhost review screen.
export function questionCardMarkup({ id, target, text, followUp, followUpLabel, textFormat, solo = false, revealed = false }) {
  const followUpText = typeof followUp === 'string' ? followUp : '';
  return questionCardFrameMarkup({ id, target, revealed,
    className: isEpisode(id, target) ? "episode-card" : "",
    frontContent: `<h1 id="main-question" class="question-text" tabindex="-1">${mainQuestionMarkup({ id, target, text, textFormat })}</h1>`,
    backContent: `<p id="follow-up-progress" class="question-category">${questionMarkup(followUpLabel || (solo ? "もう少し考えてみる" : "もう少し話してみる"))}</p><h2 id="follow-up-question" class="follow-up-text" aria-describedby="follow-up-progress" tabindex="-1">${followUpMarkup(id, target, followUpText)}</h2>`,
  });
}

export function focusQuestionCard(card, showFollowUp = false) {
  const target = card?.querySelector(showFollowUp ? ".follow-up-text" : ".question-text");
  if (!target) return;
  target.focus({ preventScroll: true });
  const bounds = target.getBoundingClientRect();
  const tall = bounds.height > window.innerHeight - 32;
  if (bounds.top < 16 || (!tall && bounds.bottom > window.innerHeight - 16)) {
    target.scrollIntoView({ block: tall ? "start" : "center", behavior: "auto" });
  }
}

export function updateQuestionCardSide(card, showFollowUp) {
  const front = card.querySelector(".question-card-front");
  const back = card.querySelector(".question-card-back");
  front.setAttribute("aria-hidden", String(showFollowUp));
  back.setAttribute("aria-hidden", String(!showFollowUp));
  front.inert = showFollowUp;
  back.inert = !showFollowUp;
  card.setAttribute("aria-labelledby", showFollowUp ? "follow-up-question" : "main-question");
  card.classList.toggle("is-revealed", showFollowUp);
}

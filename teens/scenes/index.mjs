// Load all of the first story's scenery together. Fetching individual images
// while reading would disclose which answers led to a particular scene.
import { diner, mahoReplies, rikuReplies } from './diner.mjs?v=2';
import { atGate, mahoGate, rikuGate } from './station.mjs?v=2';
import { train, nurse, mahoEnd, rikuEnd } from './memories.mjs?v=2';
import { midnight, city, clear, forecast, messages, alert, alarm, quiet, noGoodnight, erased, afterWeek } from './evening.mjs?v=2';
import { mahoAnswer, rikuAnswer } from './reflection.mjs?v=1';

// Only after Riku's warning does the station clock return in the train window.
const warnedTrain = train + `
  <g transform="translate(236 85)" opacity=".74">
    <circle r="44" fill="#faf3d2" stroke="#423959" stroke-width="6"/>
    <circle r="36" stroke="#665372" stroke-width="6" stroke-dasharray="3 15.85" fill="none"/>
    <path d="M-6 29 0 0 5 21" stroke="#343454" stroke-width="5" stroke-linecap="round" fill="none"/>
    <circle r="4" fill="#b74956"/>
    <path d="M-41-18-17-41 33 30 13 42Z" fill="#fff" opacity=".3"/>
  </g>`;

const shared = {
  opening: midnight, first: diner, regret: quiet, talk: nurse,
  rikuOpening: forecast, search: alert, proof: alarm, apart: clear,
};

const byChoice = {
  reply: first => mahoReplies[first],
  account: first => first === 3 ? noGoodnight : messages,
  escalation: first => first === 3 ? erased : city,
  second: first => atGate[first],
  breakup: mahoGate,
  later: (first, second) => afterWeek[first === 3 ? 4 : second],
  post: (_, second) => second === 3 ? warnedTrain : train,
  end: mahoEnd,
  rikuFirst: first => rikuReplies[first],
  station: rikuGate,
  last: rikuEnd,
  mahoAnswer, rikuAnswer,
};

export function illustration(key, first, second) {
  const drawing = shared[key] ?? byChoice[key](first, first === 3 ? undefined : second);
  return `<svg class="scene-art" viewBox="0 0 640 200" aria-hidden="true" focusable="false">${drawing}</svg>`;
}

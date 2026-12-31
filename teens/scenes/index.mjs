// Load all of the first story's scenery together. Fetching individual images
// while reading would disclose which answers led to a particular scene.
import { diner, mahoReplies, rikuReplies } from './diner.mjs?v=3';
import { atGate, mahoGate, rikuGate } from './station.mjs?v=3';
import { mahoEnd, rikuEnd } from './memories.mjs?v=5';
import { midnight, city, clear, forecast, messages, alert, alarm } from './evening.mjs?v=4';
import { mahoAnswer, rikuAnswer } from './reflection.mjs?v=4';

const shared = {
  opening: midnight, first: diner, account: messages, escalation: city,
  rikuOpening: forecast, search: alert, proof: alarm, apart: clear,
};

const byChoice = {
  reply: first => mahoReplies[first],
  second: first => atGate[first],
  breakup: mahoGate,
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

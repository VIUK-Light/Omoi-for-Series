// Load all of the first story's scenery together. Fetching individual images
// while reading would disclose which answers led to a particular scene.
import { diner, fries, dinerRiku, dinerExit } from './diner.mjs?v=1';
import { station, stationRiku, goodbye } from './station.mjs?v=1';
import { train, nurse, letter, calendar } from './memories.mjs?v=1';
import { midnight, city, clear, forecast, messages, alert, alarm, notes, quiet } from './evening.mjs?v=1';

const scenes = {
  opening: midnight, first: diner, reply: fries, exit: dinerExit,
  account: messages, escalation: city, second: station, breakup: goodbye,
  later: notes, post: train, regret: quiet, talk: nurse, end: letter,
  rikuOpening: forecast, rikuFirst: dinerRiku, search: alert, proof: alarm,
  station: stationRiku, apart: clear, last: calendar,
};

export function illustration(key) {
  return `<svg class="scene-art" viewBox="0 0 640 200" aria-hidden="true" focusable="false">${scenes[key]}</svg>`;
}

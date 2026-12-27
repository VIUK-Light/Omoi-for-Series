// Static imports keep choices, including unlocks and both concert roles, off the network.
import { job, fan, together } from './concert.mjs?v=1';
import { post } from './broadcast.mjs?v=1';
import { record } from './february.mjs?v=1';
import { login, account } from './choices.mjs?v=1';
import { album, bike } from './school.mjs?v=1';

const sets = { job, fan, post, record, login, account, album, bike };

function frame(drawing) {
  return `<svg class="scene-art" viewBox="0 0 640 200" aria-hidden="true" focusable="false">${drawing}</svg>`;
}

export const encore = frame(together);

export function episodeArt(story, puzzle) {
  const images = sets[story.id];
  if (!images) return null;
  // The extra ending is reachable from either branch (and before branching for Mina).
  const endings = [...story.choices.flatMap(branch => branch.choices), puzzle.ending];
  // The perspective and later scenes share a document. Scope local SVG references.
  const later = images.later.replace(/(id="|href="#|url\(#)/g, '$1later-');
  return {
    opening: frame(images.opening),
    decision: branch => frame(branch ? images.branches[story.choices.indexOf(branch)] : images.choice),
    game: frame(images.game),
    outcome: ending => frame(images.outcomes[endings.indexOf(ending)]),
    perspective: ending => frame(images.perspectives[endings.indexOf(ending)]),
    later: frame(later),
    answer: frame(images.answer),
  };
}

// Static imports keep choices, including unlocks and both concert roles, off the network.
import { job, fan, together } from './concert.mjs?v=9';
import { post } from './broadcast.mjs?v=6';
import { record } from './february.mjs?v=7';
import { call } from './call.mjs?v=1';
import { account } from './account.mjs?v=3';
import { album, bike } from './school.mjs?v=7';

const sets = { job, fan, post, record, call, account, album, bike };

function frame(drawing) {
  return `<svg class="scene-art" viewBox="0 0 640 200" aria-hidden="true" focusable="false">${drawing}</svg>`;
}

export const encore = frame(together);

export function episodeArt(story, puzzle) {
  const images = sets[story.id];
  if (!images) return null;
  // The extra ending is reachable from either branch (and before branching for Mina and episodes 5 and 6).
  const endings = [...story.choices.flatMap(branch => branch.choices), puzzle.ending];
  return {
    opening: frame(images.opening),
    epilogue: images.epilogue && frame(images.epilogue),
    decision: branch => frame(branch ? images.branches[story.choices.indexOf(branch)] : images.choice),
    game: frame(images.game),
    result: frame(images.result),
    outcome: ending => frame(images.outcomes[endings.indexOf(ending)]),
    perspective: ending => frame(images.perspectives[endings.indexOf(ending)]),
    // The perspective and its follow-up share a document, even while collapsed.
    later(ending) {
      const drawing = images.later[endings.indexOf(ending)];
      return frame(drawing.replace(/(id="|href="#|url\(#)/g, '$1later-'));
    },
    answer: ending => frame(images.answer[endings.indexOf(ending)]),
  };
}

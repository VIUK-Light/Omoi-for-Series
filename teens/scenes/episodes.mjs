import { bank } from './bank.mjs?v=1';
// Scenes for all currently available choices load together.
import { record } from './february.mjs?v=7';
import { call } from './call.mjs?v=2';
import { print } from './classmates.mjs?v=5';
import { ticket } from './ticket.mjs?v=2';

const sets = { call, record, print, ticket, bank };

function frame(drawing) {
  return `<svg class="scene-art" viewBox="0 0 640 200" aria-hidden="true" focusable="false">${drawing}</svg>`;
}

export function episodeArt(story, puzzle) {
  const images = sets[story.id];
  if (!images) return null;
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

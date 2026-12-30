// Editorial/test collection only. GitHub Pages ships teens/ and excludes src/.
import * as released from '../../teens/library.mjs';
import { createRolePicker } from './roles.mjs';
import * as concert from './episodes/job.mjs';
import { investigation as fan } from './episodes/fan.mjs';
import * as money from './episodes/account.mjs';
import * as care from './episodes/bike.mjs';
import * as friend from './episodes/listener.mjs';
import { game as jobGame } from './games/job.mjs';
import { game as fanGame } from './games/fan.mjs';
import { game as moneyGame } from './games/account.mjs';
import { game as bikeGame } from './games/bike.mjs';
import { game as listenerGame } from './games/listener.mjs';
import { job, fan as fanArt, together } from './scenes/concert.mjs';
import { account } from './scenes/account.mjs';
import { bike } from './scenes/school.mjs';
import { listener } from './scenes/listener.mjs';
import { frame } from '../../teens/scenes/episodes.mjs';

export const rolePickers = { job: createRolePicker };
export const encore = frame(together);
export const held = [
  { ...concert.story, number: 2, playType: '演者とファンで遊ぶ', encore },
  { ...money.story, number: 6, playType: 'お金のメモを見返す' },
  { ...care.story, number: 8, playType: '会話を地図でたどる' },
  { ...friend.story, number: 9, playType: '消した三行を思い出す' },
];

export const stories = [...released.stories, ...held].sort((a, b) => a.number - b.number);
export const investigations = {
  ...released.investigations, fan,
  job: concert.investigation, account: money.investigation,
  bike: care.investigation, listener: friend.investigation,
};
export const games = {
  ...released.games, job: jobGame, fan: fanGame,
  account: moneyGame, bike: bikeGame, listener: listenerGame,
};

const panels = { job, fan: fanArt, account, bike, listener };
export function episodeArt(story, puzzle) {
  return released.episodeArt(story, puzzle, panels[story.id]);
}

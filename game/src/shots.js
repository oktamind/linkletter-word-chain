// Linkletter — the screenshot scenes behind ?shot=howto|play|chain|end.
// Each one plays the real rules forward from a fresh seeded world, steered by
// a simple autopilot (find the longest forgeable word for the needed letter),
// so every frame is what a short game really looks like and the same seed
// always gives the same frame.
//
// The autopilot plays at a human pace — about one word every 3 seconds —
// so the scenes show believable rounds, not a machine-gun chain. The end
// scene forges for the first 35 seconds, then stalls like a tired player,
// and the clock runs out on its own.
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';
import { findWord } from './words.js';
import {
  SCREEN_END, SCREEN_HOWTO, SCREEN_PLAY,
  forge, neededLetter, newGame, pickTile, shuffleRack, tick,
} from './state.js';

const PLAY_SECONDS = 40; // autopilot plays this long for the play scene
const CHAIN_SECONDS = 75; // longer run, so the chain scene shows a long chain
const END_FORGE_SECONDS = 35; // the end scene forges this long, then stalls
const END_LIMIT_SECONDS = 600; // the end scene plays until the clock runs out
const MOVE_EVERY_SECONDS = 3; // a human-paced word, not a machine-gun chain
const STEP = 0.5; // the world ticks twice a second

/** Play one autopilot move: forge the longest word the rack allows. When no
 * word fits the needed letter, shuffle the rack (free, like a player would)
 * and try again, up to three shuffles, before giving up for this step. */
function autopilotMove(state) {
  for (let tries = 0; tries < 4; tries += 1) {
    const found = findWord(state.rack, neededLetter(state));
    if (found) {
      for (const i of found.indexes) pickTile(state, i);
      forge(state);
      return true;
    }
    shuffleRack(state);
  }
  return false;
}

/**
 * Set `state` to the named scene and return the screen to draw. The state is
 * always a fresh seeded game, so shots are reproducible shot after shot.
 */
export function stageShot(name, seed = 1) {
  const rand = mulberry32(seed);
  const state = newGame(rand, 0);
  if (name === 'howto') {
    state.screen = SCREEN_HOWTO;
    return state;
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'chain' ? CHAIN_SECONDS : PLAY_SECONDS;
  const forgeUntil = name === 'end' ? END_FORGE_SECONDS : limit;
  let elapsed = 0;
  let sinceMove = MOVE_EVERY_SECONDS; // forge at once, then every 3 seconds
  while (elapsed < limit) {
    if (state.screen === SCREEN_END) break;
    if (elapsed < forgeUntil && sinceMove >= MOVE_EVERY_SECONDS) {
      autopilotMove(state);
      sinceMove = 0;
    }
    if (tick(state, STEP)) break;
    elapsed += STEP;
    sinceMove += STEP;
  }
  // The end scene must actually end: keep ticking with no more words.
  if (name === 'end') {
    while (state.screen !== SCREEN_END && elapsed < END_LIMIT_SECONDS) {
      if (tick(state, 1)) break;
      elapsed += 1;
    }
    state.screen = SCREEN_END;
  }
  // The play and chain scenes end mid-word: pick the first tiles of the
  // next word into the forge (without forging), so the frame shows a word
  // being built, not an empty forge.
  if ((name === 'play' || name === 'chain') && state.screen === SCREEN_PLAY) {
    const next = findWord(state.rack, neededLetter(state));
    if (next) {
      for (const i of next.indexes.slice(0, 3)) pickTile(state, i);
      state.feedback = `Building ${next.word.slice(0, 3).toUpperCase()}… — forge it, or keep typing.`;
      state.feedbackKind = '';
    }
  }
  return state;
}

/** The screens a shot name maps to (used by main.js to pick the first paint). */
export const SHOT_SCREENS = { howto: SCREEN_HOWTO, play: SCREEN_PLAY, chain: SCREEN_PLAY, end: SCREEN_END };

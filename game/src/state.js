// Linkletter — the whole game state and its rules, with no DOM in it, so the
// screenshot autopilot can drive the same rules a human plays by.
import { CONFIG, LETTER_BAG } from './config.js';
import { isWord } from './words.js';
import { pick, randInt } from './random.js';

export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** A fresh rack of tiles: random letters from the bag, one of them golden. */
export function makeRack(rand) {
  const rack = [];
  for (let i = 0; i < CONFIG.rackSize; i += 1) {
    rack.push({ letter: pick(rand, LETTER_BAG), golden: false, used: false });
  }
  rack[randInt(rand, rack.length)].golden = true;
  return rack;
}

/** A brand-new round. `rand` is () => [0,1); live play passes Math.random. */
export function newGame(rand, best = 0) {
  return {
    screen: SCREEN_PLAY,
    rand,
    rack: makeRack(rand),
    picked: [], // rack indexes, in the order the player picked them
    chain: [], // forged words, in order
    score: 0,
    best,
    timeLeft: CONFIG.startSeconds,
    goldenWords: 0,
    bestChain: 0,
    feedback: 'Forge your first word.',
    feedbackKind: '',
    lastResult: null, // { word, points, golden } of the last forge, for the HUD
  };
}

/** The word the player is building right now, from the picked tiles. */
export function currentWord(state) {
  return state.picked.map((i) => state.rack[i].letter).join('');
}

/** The letter the next word must start with, or null for the first word. */
export function neededLetter(state) {
  if (state.chain.length === 0) return null;
  // Always uppercase: chain words are stored uppercase, but the rule must
  // hold whatever case a stored word carries.
  return state.chain[state.chain.length - 1].slice(-1).toUpperCase();
}

/** Pick rack tile `index` into the forge (no-op when already used or picked). */
export function pickTile(state, index) {
  const tile = state.rack[index];
  if (!tile || tile.used || state.picked.includes(index)) return false;
  state.picked.push(index);
  return true;
}

/** Take the last picked tile back off the forge. */
export function unpickLast(state) {
  state.picked.pop();
}

/** Clear the whole forge without forging. */
export function clearForge(state) {
  state.picked = [];
}

/**
 * Try to forge the word on the forge. Returns { ok, message, kind, points }.
 * A forged word burns its tiles, drops fresh ones in, pays points and time,
 * and grows the chain — the chain rule is what makes a word a good word here.
 */
export function forge(state) {
  const word = currentWord(state);
  const need = neededLetter(state);
  if (word.length < CONFIG.minWordLength) {
    return fail(state, `Too short — forge at least ${CONFIG.minWordLength} letters.`);
  }
  if (need && word[0].toUpperCase() !== need.toUpperCase()) {
    return fail(state, `The chain needs a word starting with ${need.toUpperCase()} — “${word}” starts with ${word[0]}.`);
  }
  if (!isWord(word)) {
    return fail(state, `“${word.toUpperCase()}” is not in the word list. Try another.`);
  }
  if (state.chain.some((c) => c.toLowerCase() === word.toLowerCase())) {
    return fail(state, `“${word.toUpperCase()}” is already in your chain — each word only once.`);
  }
  const golden = state.picked.some((i) => state.rack[i].golden);
  const chainBefore = state.chain.length;
  // The chain bonus grows with the chain, but caps, so a long round scores
  // in the hundreds, not the millions.
  let points = word.length * word.length + Math.min(CONFIG.chainStepBonus * chainBefore, CONFIG.chainBonusCap);
  if (golden) points *= CONFIG.goldenMultiplier;
  state.score += points;
  state.chain.push(word);
  state.bestChain = Math.max(state.bestChain, state.chain.length);
  if (golden) state.goldenWords += 1;
  state.timeLeft = Math.min(CONFIG.maxSeconds, state.timeLeft + CONFIG.bonusSeconds);
  state.lastResult = { word, points, golden };
  // Burn the forged tiles and drop fresh letters in their place.
  for (const i of state.picked) {
    state.rack[i] = { letter: pick(state.rand, LETTER_BAG), golden: false, used: false };
  }
  state.picked = [];
  // If the golden tile burned, crown a new one.
  if (!state.rack.some((t) => t.golden)) {
    state.rack[randInt(state.rand, state.rack.length)].golden = true;
  }
  const next = neededLetter(state);
  ensureNeededLetter(state);
  state.feedback = `+${points} — ${word.toUpperCase()} forged!${golden ? ' ★ Golden word, doubled!' : ''} Next word starts with ${next.toUpperCase()}.`;
  state.feedbackKind = 'good';
  return { ok: true, message: state.feedback, kind: 'good', points };
}

function fail(state, message) {
  state.feedback = message;
  state.feedbackKind = 'bad';
  return { ok: false, message, kind: 'bad', points: 0 };
}

/** Shuffle the rack: re-deal fresh letters (free), keeping the golden tile golden. */
export function shuffleRack(state) {
  state.rack.forEach((t) => { t.letter = pick(state.rand, LETTER_BAG); });
  state.picked = [];
  ensureNeededLetter(state);
}

/**
 * The chain must always be playable: if no rack tile carries the letter the
 * next word needs, deal that letter onto a plain (non-golden) tile. The
 * player is never stranded by the draw — only by the clock.
 */
function ensureNeededLetter(state) {
  const need = neededLetter(state);
  if (!need) return;
  const letter = need.toUpperCase();
  if (state.rack.some((t) => t.letter === letter)) return;
  const plain = state.rack.map((t, i) => i).filter((i) => !state.rack[i].golden);
  const slot = plain[randInt(state.rand, plain.length)];
  state.rack[slot].letter = letter;
}

/** Advance the clock by `dt` seconds; returns true when time runs out. */
export function tick(state, dt) {
  if (state.screen !== SCREEN_PLAY) return false;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.screen = SCREEN_END;
    state.best = Math.max(state.best, state.score);
    return true;
  }
  return false;
}

/** The one-line verdict shown on the end screen, by how long the chain ran. */
export function verdict(state) {
  const n = state.chain.length;
  if (n >= 15) return 'A fifteen-word chain — you think in links, not letters. Superb.';
  if (n >= 10) return 'Ten words deep. The chain never broke — that is the whole game.';
  if (n >= 6) return 'A solid chain. Next round, end your words on E, S, T or R.';
  if (n >= 3) return 'The chain held for a while. Watch the last letter — it chooses your next word.';
  if (n >= 1) return 'One word forged. The second word is the hard one: it must start where the first ended.';
  return 'No word forged — the rack was waiting. One more round?';
}

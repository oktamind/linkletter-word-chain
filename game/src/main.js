// Linkletter — bootstrap. A live round runs on the wall clock; a ?shot=
// URL stages one fixed scene for a screenshot instead, and sets
// window.__shotReady when the frame is painted.
//
// The live state lives behind a getter: starting a round replaces the state
// object, and every input handler must see the current one, never a stale copy.
import { newGame, tick, pickTile, SCREEN_HOWTO } from './state.js';
import { buildRack, render } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

let state = newGame(Math.random, 0);
let timer = null;

function startRound() {
  const best = Math.max(state.best, state.score);
  state = newGame(Math.random, best);
  state.screen = 'play';
  render(state);
  clearInterval(timer);
  let last = performance.now();
  timer = setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    const ended = tick(state, dt);
    render(state);
    if (ended) clearInterval(timer);
  }, 100);
}

if (shot) {
  // Screenshot mode: stage the scene, paint once, and tell the shooter.
  state = stageShot(shot, seed);
  buildRack(() => {});
  render(state);
  window.__shotReady = true;
} else {
  state.screen = SCREEN_HOWTO;
  buildRack((index) => {
    if (state.screen !== 'play') return;
    if (pickTile(state, index)) render(state);
  });
  bindInput(() => state, { onStart: startRound });
  render(state);
}

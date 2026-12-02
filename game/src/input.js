// Linkletter — mouse and keyboard input. Typing a letter picks the first
// matching free tile; Backspace takes the last tile back; Enter forges.
// Every handler reads the state through `getState`, because starting a round
// replaces the state object and a stale copy would forge into the void.
import { clearForge, forge, pickTile, shuffleRack, unpickLast } from './state.js';
import { render, shakeForge, flashForge, announce } from './render.js';
import { buzzSound, chimeSound, clickSound } from './sound.js';

/** Wire all input for live rounds. `getState` returns the current state. */
export function bindInput(getState, hooks) {
  const onForge = () => {
    const state = getState();
    const result = forge(state);
    if (!result.ok) {
      shakeForge();
      buzzSound();
    } else {
      chimeSound();
      flashForge();
    }
    announce(result.message);
    render(state);
  };
  const onPick = (index) => {
    const state = getState();
    if (pickTile(state, index)) {
      clickSound();
      render(state);
    }
  };

  document.getElementById('btn-forge').addEventListener('click', onForge);
  document.getElementById('btn-clear').addEventListener('click', () => {
    const state = getState();
    clearForge(state);
    render(state);
  });
  document.getElementById('btn-shuffle').addEventListener('click', () => {
    const state = getState();
    shuffleRack(state);
    state.feedback = 'Rack shuffled — same letters, new order.';
    state.feedbackKind = '';
    render(state);
  });
  document.getElementById('btn-start').addEventListener('click', () => hooks.onStart());
  document.getElementById('btn-again').addEventListener('click', () => hooks.onStart());

  document.addEventListener('keydown', (event) => {
    const state = getState();
    if (state.screen !== 'play') {
      if (event.key === 'Enter' || event.key === ' ') hooks.onStart();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      onForge();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      unpickLast(state);
      render(state);
    } else if (event.key === 'Escape') {
      clearForge(state);
      render(state);
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      const letter = event.key.toUpperCase();
      const index = state.rack.findIndex(
        (t, i) => t.letter === letter && !t.used && !state.picked.includes(i),
      );
      if (index !== -1) onPick(index);
    }
  });

  return { onForge, onPick };
}

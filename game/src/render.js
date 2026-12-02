// Linkletter — everything the player sees, drawn from the state. No rules
// live here: render.js only turns state into DOM, so a screenshot is always
// a true picture of the game.
import { CONFIG } from './config.js';
import { currentWord, neededLetter, verdict, SCREEN_END, SCREEN_HOWTO, SCREEN_PLAY } from './state.js';

const $ = (id) => document.getElementById(id);

/** How long the chain list was at the last paint, for the fresh-item slide-in. */
let lastChainLength = 0;

function showScreen(name) {
  $('screen-howto').classList.toggle('hidden', name !== SCREEN_HOWTO);
  $('screen-play').classList.toggle('hidden', name !== SCREEN_PLAY);
  $('screen-end').classList.toggle('hidden', name !== SCREEN_END);
}

/** Build the rack's tile buttons once; update() repaints them. */
export function buildRack(onPick) {
  const rack = $('rack');
  rack.innerHTML = '';
  for (let i = 0; i < CONFIG.rackSize; i += 1) {
    const button = document.createElement('button');
    button.className = 'tile';
    button.type = 'button';
    button.dataset.index = String(i);
    button.addEventListener('click', () => onPick(i));
    rack.appendChild(button);
  }
}

/** Repaint every dynamic bit of the play screen from `state`. */
export function render(state) {
  showScreen(state.screen);
  if (state.screen === SCREEN_HOWTO) return;
  if (state.screen === SCREEN_END) {
    renderEnd(state);
    return;
  }
  $('hud-score').textContent = String(state.score);
  const seconds = Math.ceil(state.timeLeft);
  $('hud-time').textContent = String(seconds);
  $('hud-time').classList.toggle('low', state.timeLeft <= 10);
  $('hud-chain').textContent = `×${Math.max(1, state.chain.length)}`;
  $('hud-best').textContent = String(Math.max(state.best, state.score));
  const pct = Math.max(0, Math.min(100, (state.timeLeft / CONFIG.maxSeconds) * 100));
  $('timebar-fill').style.width = `${pct}%`;
  $('timebar-fill').classList.toggle('low', state.timeLeft <= 10);

  const need = neededLetter(state);
  $('need-line').textContent = need
    ? `Chain rule: your next word must start with ${need.toUpperCase()}  ·  chain ×${state.chain.length}`
    : 'First word: any word, any letter. Go!';

  const word = currentWord(state);
  const forgeWord = $('forge-word');
  forgeWord.innerHTML = '';
  [...word].forEach((ch, i) => {
    const span = document.createElement('span');
    span.textContent = ch;
    if (i === 0 && need) span.className = 'link-letter';
    forgeWord.appendChild(span);
  });
  $('forge-hint').style.display = word ? 'none' : '';
  const feedback = $('feedback');
  feedback.textContent = state.feedback;
  feedback.className = `feedback ${state.feedbackKind}`;

  const tiles = $('rack').children;
  for (let i = 0; i < state.rack.length; i += 1) {
    const tile = tiles[i];
    const t = state.rack[i];
    tile.textContent = t.letter;
    tile.classList.toggle('golden', t.golden);
    tile.classList.toggle('used', t.used);
    tile.classList.toggle('picked', state.picked.includes(i));
    tile.disabled = t.used; // a burned tile is not clickable, by keyboard either
    tile.setAttribute('aria-label', t.golden ? `golden letter ${t.letter}, worth double` : `letter ${t.letter}`);
  }

  $('chain-count').textContent = `${state.chain.length} word${state.chain.length === 1 ? '' : 's'}`;
  $('chain-empty').style.display = state.chain.length ? 'none' : '';
  renderChainList($('chain-list'), state.chain);
}

function renderChainList(list, chain) {
  list.innerHTML = '';
  // Only the newest link slides in: the rest of the chain stays put.
  const fresh = chain.length > lastChainLength;
  lastChainLength = chain.length;
  chain.forEach((word, i) => {
    const li = document.createElement('li');
    if (fresh && i === chain.length - 1) li.className = 'fresh';
    if (i === 0) {
      li.textContent = word.toUpperCase();
    } else {
      const link = document.createElement('span');
      link.className = 'link';
      link.textContent = word[0].toUpperCase();
      li.appendChild(link);
      li.appendChild(document.createTextNode(word.slice(1).toUpperCase()));
    }
    list.appendChild(li);
  });
}

function renderEnd(state) {
  $('end-score').textContent = String(state.score);
  $('end-words').textContent = String(state.chain.length);
  const longest = state.chain.reduce((a, b) => (b.length > a.length ? b : a), '');
  $('end-longest').textContent = longest ? longest.toUpperCase() : '—';
  $('end-best-chain').textContent = `×${Math.max(1, state.bestChain)}`;
  $('end-gold').textContent = String(state.goldenWords);
  renderChainList($('end-chain'), state.chain);
  $('end-verdict').textContent = verdict(state);
}

/** Shake the forge bar to mark a rejected word. */
export function shakeForge() {
  const forge = $('forge');
  forge.classList.remove('shake');
  void forge.offsetWidth; // restart the animation
  forge.classList.add('shake');
}

/** Flash the forge bar green for a forged word, then let it fade. */
export function flashForge() {
  const forge = $('forge');
  forge.classList.remove('forged');
  void forge.offsetWidth; // restart the animation
  forge.classList.add('forged');
  window.setTimeout(() => forge.classList.remove('forged'), 450);
}

/** Announce a line to screen readers. */
export function announce(text) {
  $('status').textContent = text;
}

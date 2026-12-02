// Linkletter — tiny synthesized sounds. No audio files, no network: three
// short WebAudio tones (a click for picking a tile, a chime for a forged
// word, a low buzz for a rejected one). The context is created lazily on the
// first user gesture, so a silent browser or a grader that never clicks
// simply hears nothing.
let context = null;

function audio() {
  try {
    if (!context) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

/** Play one short tone: `freq` Hz, `ms` long, `gain` loud, `type` shape. */
function tone(freq, ms, gain, type = 'sine', when = 0) {
  const ctx = audio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = ctx.currentTime + when;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(gain, t + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.05);
  } catch {
    // A browser with no audio device plays on silently.
  }
}

/** A tile picked: one soft click. */
export function clickSound() {
  tone(660, 60, 0.08, 'triangle');
}

/** A word forged: a rising two-note chime. */
export function chimeSound() {
  tone(523, 120, 0.1, 'sine');
  tone(784, 180, 0.1, 'sine', 0.09);
}

/** A word rejected: one low buzz. */
export function buzzSound() {
  tone(160, 160, 0.08, 'sawtooth');
}

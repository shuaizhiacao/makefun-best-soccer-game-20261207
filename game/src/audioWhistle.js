// Short procedural tones through the Web Audio API. No sample files, no network.
// The final whistle is two falling blasts. A goal is a brighter double chirp.

let context = null;

function audio() {
  if (context) return context;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor();
  return context;
}

function tone(frequency, start, duration, type, gain) {
  const ctx = audio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + start);
  amp.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.02);
}

export function unlockAudio() {
  const ctx = audio();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function playKick() {
  tone(180, 0, 0.08, 'triangle', 0.05);
}

export function playWhistle() {
  tone(1480, 0, 0.34, 'square', 0.04);
  tone(1180, 0.42, 0.55, 'square', 0.045);
}

export function playGoal() {
  tone(520, 0, 0.12, 'triangle', 0.05);
  tone(780, 0.12, 0.18, 'triangle', 0.05);
}

export function playRestart() {
  tone(660, 0, 0.1, 'sine', 0.04);
}

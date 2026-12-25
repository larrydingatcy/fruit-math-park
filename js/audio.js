// WebAudio synthesized sounds. Unlocked on the first user gesture (iPad Safari).
let ctx = null;
let enabled = true;

export function setSoundEnabled(v) { enabled = !!v; }

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
  } catch { /* ignore */ }
}

function tone(freq, start, dur, { type = "sine", gain = 0.18 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// C major pentatonic across two octaves
const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
  2093.0, 2349.32, 2637.02, 3135.96, 3520.0, 4186.01, 4698.63, 5274.04, 6271.93, 7040.0, 8372.02];

export function playCount(n) {
  if (!enabled) return;
  unlockAudio();
  const f = PENTA[Math.max(0, Math.min(PENTA.length - 1, n - 1))];
  tone(f, 0, 0.35, { type: "triangle", gain: 0.2 });
  tone(f * 2, 0, 0.2, { type: "sine", gain: 0.05 });
}

export function playPop() {
  if (!enabled) return;
  unlockAudio();
  tone(660, 0, 0.12, { type: "sine", gain: 0.15 });
  tone(990, 0.06, 0.14, { type: "sine", gain: 0.12 });
}

export function playChomp() {
  if (!enabled) return;
  unlockAudio();
  tone(300, 0, 0.08, { type: "square", gain: 0.06 });
  tone(220, 0.08, 0.1, { type: "square", gain: 0.05 });
}

export function playCorrect() {
  if (!enabled) return;
  unlockAudio();
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.35, { type: "triangle", gain: 0.18 }));
}

export function playGentle() {
  // soft "boop-boop", never a harsh buzzer
  if (!enabled) return;
  unlockAudio();
  tone(440, 0, 0.18, { type: "sine", gain: 0.12 });
  tone(392, 0.16, 0.22, { type: "sine", gain: 0.1 });
}

export function playSticker() {
  if (!enabled) return;
  unlockAudio();
  [659.25, 783.99, 987.77, 1318.51, 1567.98].forEach((f, i) => tone(f, i * 0.08, 0.4, { type: "sine", gain: 0.14 }));
}

export function playTap() {
  if (!enabled) return;
  unlockAudio();
  tone(880, 0, 0.08, { type: "sine", gain: 0.08 });
}

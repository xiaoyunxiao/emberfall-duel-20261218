// Emberfall Duel — tiny WebAudio chimes, no audio files needed.
let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = "sine", gain = 0.12) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

export const sfx = {
  playCard() { tone(520, 0, 0.14, "triangle"); tone(780, 0.07, 0.16, "triangle"); },
  attack() { tone(180, 0, 0.18, "sawtooth", 0.08); tone(90, 0.03, 0.22, "square", 0.06); },
  hurt() { tone(140, 0, 0.2, "square", 0.07); },
  heal() { tone(660, 0, 0.18, "sine"); tone(880, 0.1, 0.22, "sine"); },
  spell() { tone(990, 0, 0.16, "sine", 0.1); tone(1320, 0.09, 0.2, "sine", 0.09); },
  turn() { tone(440, 0, 0.12, "triangle", 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.34, "triangle", 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.36, "sine", 0.12)); },
  denied() { tone(160, 0, 0.14, "square", 0.06); },
};

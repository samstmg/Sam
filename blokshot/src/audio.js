// Sons de synthèse (aucun fichier à charger).
let ctx = null, master = null, noiseBuf = null, vol = 0.6;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = vol; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ctx = null; }
}
export function setVolume(v) { vol = v; if (master) master.gain.value = v; }
// Sortie placée à gauche ou à droite (pan de -1 à 1)
function out(pan) {
  if (!pan || !ctx.createStereoPanner) return master;
  const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(master); return p;
}
let PAN = 0; // pan appliqué aux sons joués pendant un appel SFX
function noise(freq, dur, gain, type = 'lowpass', q = 0.8) {
  if (!ctx) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); const t = ctx.currentTime;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(out(PAN)); s.start(t); s.stop(t + dur + 0.02);
}
function tone(freq, dur, gain, type = 'sine', to) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(out(PAN)); o.start(t); o.stop(t + dur + 0.02);
}
export const SFX = {
  shot(w, dist = 0, pan = 0) {
    PAN = pan;
    if (!w.sound[0]) { noise(3000, 0.08, 0.25 / (1 + dist * 0.06), 'bandpass', 2); PAN = 0; return; }
    const k = 1 / (1 + dist * 0.05), near = 1 / (1 + dist * 0.15), [f, d] = w.sound;
    noise(Math.min(9000, f * 3), 0.035, 0.55 * near, 'highpass', 0.7); // claquement sec (s'entend surtout de près)
    noise(f * (dist > 30 ? 0.6 : 1), d * 1.6, 0.9 * k); tone(f / 8 + 55, d * 1.1, 0.55 * k, 'triangle', 35);
    PAN = pan * 0.4; noise(Math.max(250, f * 0.45), d * 5 + 0.15 + Math.min(0.4, dist * 0.01), 0.13 * k); // écho
    PAN = 0;
  },
  // Pas d'un autre joueur (plus fort s'il est près)
  stepAt(dist, pan) { if (dist > 26) return; PAN = pan; noise(260 + Math.random() * 120, 0.06, 0.16 / (1 + dist * 0.25)); PAN = 0; },
  heart() { tone(55, 0.12, 0.5, 'sine', 40); setTimeout(() => tone(50, 0.14, 0.4, 'sine', 38), 160); },
  killConfirm(head) { tone(head ? 1250 : 980, 0.07, 0.28, 'square'); setTimeout(() => tone(head ? 1650 : 1320, 0.16, 0.26, 'triangle'), 70); },
  hit(head) { tone(head ? 1500 : 1000, 0.06, 0.25, 'square'); },
  kill() { tone(700, 0.09, 0.3, 'square'); setTimeout(() => tone(1100, 0.14, 0.3, 'square'), 90); },
  hurt() { noise(400, 0.15, 0.5); },
  reload() { noise(1500, 0.04, 0.12, 'bandpass', 3); },
  magOut() { noise(1800, 0.05, 0.2, 'bandpass', 3); tone(420, 0.04, 0.12, 'square'); },
  magIn() { tone(240, 0.05, 0.28, 'square'); noise(2600, 0.04, 0.22, 'bandpass', 4); },
  rack() { noise(3000, 0.05, 0.22, 'bandpass', 3); setTimeout(() => noise(2100, 0.06, 0.26, 'bandpass', 3), 90); },
  shell() { tone(760, 0.03, 0.12, 'square'); noise(3500, 0.03, 0.14, 'bandpass', 4); },
  empty() { tone(900, 0.03, 0.15, 'square'); },
  jump() { noise(800, 0.06, 0.12); },
  step() { noise(300, 0.05, 0.06); },
  ui() { tone(660, 0.05, 0.15, 'triangle'); },
  boom(dist = 0, pan = 0) { PAN = pan * 0.7; const k = 1 / (1 + dist * 0.04); noise(260, 0.9, 1.1 * k); tone(90, 0.7, 0.9 * k, 'sine', 28); noise(1600, 0.25, 0.3 * k, 'bandpass', 1); noise(140, 1.6, 0.35 * k); PAN = 0; },
  throw() { noise(1200, 0.12, 0.18, 'bandpass', 1.5); },
  bounce() { tone(900, 0.04, 0.08, 'square'); },
  slide() { noise(500, 0.35, 0.22, 'bandpass', 0.7); },
  streak() { [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.12, 0.22, 'square'), i * 70)); },
  level() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 0.25, 'triangle'), i * 110)); }
};

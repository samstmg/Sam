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
function noise(freq, dur, gain, type = 'lowpass', q = 0.8) {
  if (!ctx) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); const t = ctx.currentTime;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
}
function tone(freq, dur, gain, type = 'sine', to) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
export const SFX = {
  shot(w, dist = 0) {
    if (!w.sound[0]) { noise(3000, 0.08, 0.25 / (1 + dist * 0.06), 'bandpass', 2); return; }
    const k = 1 / (1 + dist * 0.05), near = 1 / (1 + dist * 0.15), [f, d] = w.sound;
    noise(Math.min(9000, f * 3), 0.035, 0.55 * near, 'highpass', 0.7); // claquement sec (s'entend surtout de près)
    noise(f, d * 1.6, 0.9 * k); tone(f / 8 + 55, d * 1.1, 0.55 * k, 'triangle', 35);
    noise(Math.max(250, f * 0.45), d * 5 + 0.15, 0.13 * k); // écho
  },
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
  boom(dist = 0) { const k = 1 / (1 + dist * 0.04); noise(260, 0.5, 1.1 * k); tone(90, 0.45, 0.8 * k, 'sine', 30); noise(1600, 0.2, 0.3 * k, 'bandpass', 1); },
  throw() { noise(1200, 0.12, 0.18, 'bandpass', 1.5); },
  bounce() { tone(900, 0.04, 0.08, 'square'); },
  slide() { noise(500, 0.35, 0.22, 'bandpass', 0.7); },
  streak() { [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.12, 0.22, 'square'), i * 70)); },
  level() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 0.25, 'triangle'), i * 110)); }
};

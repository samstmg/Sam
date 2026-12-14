// Sons de synthèse (aucun fichier à charger).
let ctx = null, master = null, noiseBuf = null, verb = null, vol = 0.6;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    // Limiteur : les tirs claquent sans jamais devenir trop forts
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -16; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.2;
    lim.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = vol; master.connect(lim);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Réverbération (écho d'une pièce / d'une rue), réponse générée
    try {
      const n = Math.floor(ctx.sampleRate * 1.4), ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const b = ir.getChannelData(c);
        for (let i = 0; i < n; i++) { const x = i / n; b[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 3) * (i < 300 ? i / 300 : 1); }
      }
      verb = ctx.createConvolver(); verb.buffer = ir;
      const vf = ctx.createBiquadFilter(); vf.type = 'lowpass'; vf.frequency.value = 2800;
      verb.connect(vf); vf.connect(master);
    } catch (e) { verb = null; }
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
// Bouffée de bruit filtré avec attaque instantanée, partie aléatoire du bruit pour varier chaque tir
function burst(dest, type, freq, q, t, dur, gain) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.9 + Math.random() * 0.2;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq * (0.94 + Math.random() * 0.12); f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f); f.connect(g); g.connect(dest);
  s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.03);
}
export const SFX = {
  shot(w, dist = 0, pan = 0) {
    if (!ctx) return;
    if (!w.sound[0]) { PAN = pan; noise(3000, 0.08, 0.25 / (1 + dist * 0.06), 'bandpass', 2); PAN = 0; return; }
    const [f] = w.sound, t = ctx.currentTime;
    const big = Math.max(0, Math.min(1, (1500 - f) / 1200)); // 0 = petit calibre, 1 = gros calibre
    const k = 1 / (1 + dist * 0.045);
    // Chaîne du tir : filtre de distance (plus sourd au loin) -> panoramique -> sortie + réverb
    const bus = ctx.createGain(); bus.gain.value = k;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(700, 14000 / (1 + dist * 0.09)); lp.Q.value = 0.5;
    bus.connect(lp); lp.connect(out(pan));
    if (verb) { const s = ctx.createGain(); s.gain.value = (0.22 + big * 0.18) * (1 + Math.min(1.5, dist * 0.03)); lp.connect(s); s.connect(verb); }
    const end = t + 1.2;
    if (w.quiet) { // silencieux : « pfout » étouffé + bruit de culasse
      burst(bus, 'bandpass', 900 + (1 - big) * 500, 0.9, t, 0.07 + big * 0.05, 0.38);
      burst(bus, 'lowpass', 260, 0.7, t, 0.09, 0.3);
      burst(bus, 'bandpass', 3800, 4, t + 0.025, 0.02, 0.16);
      burst(bus, 'bandpass', 2400, 5, t + 0.06, 0.025, 0.12);
      return;
    }
    // 1. Claquement supersonique très bref
    burst(bus, 'highpass', 2600 + (1 - big) * 1400, 0.7, t, 0.012 + big * 0.012, 0.42);
    // 2. Souffle de la détonation (bruit large qui s'éteint vite)
    burst(bus, 'lowpass', 1300 + (1 - big) * 2600, 0.6, t, 0.08 + big * 0.22, 0.6);
    // 3. Coup sourd dans la poitrine (basses)
    burst(bus, 'lowpass', 150 + big * 40, 1, t, 0.1 + big * 0.2, 0.55 + big * 0.35);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(95 - big * 30, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.06 + big * 0.1);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5 + big * 0.3, t + 0.003); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07 + big * 0.12);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.3);
    // 4. Mécanique (culasse) si on est près
    if (dist < 12) burst(bus, 'bandpass', 3200, 5, t + 0.03 + big * 0.02, 0.018, 0.1);
    // 5. Queue grave qui roule au loin
    burst(bus, 'lowpass', 450 + (1 - big) * 300, 0.7, t + 0.02, 0.25 + big * 0.45 + Math.min(0.5, dist * 0.012), 0.12 + big * 0.06);
    setTimeout(() => { try { bus.disconnect(); } catch (e) {} }, (end - t) * 1000 + 400);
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

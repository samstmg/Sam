// Sons de synthèse : frappes, sifflet, palissade, poteau, filets, et l'ambiance des supporters.
let ctx = null, master = null, noiseBuf = null, crowdG = null, crowdF = null, vol = 0.7, chantT = 0;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = vol; master.connect(lim);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.5 + b * 3; } // bruit un peu « rose »
    // Fond de foule : bruit filtré en continu, volume selon l'ambiance
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    crowdF = ctx.createBiquadFilter(); crowdF.type = 'bandpass'; crowdF.frequency.value = 520; crowdF.Q.value = 0.6;
    const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 900; f2.gain.value = 6; f2.Q.value = 1.5;
    crowdG = ctx.createGain(); crowdG.gain.value = 0.05;
    src.connect(crowdF); crowdF.connect(f2); f2.connect(crowdG); crowdG.connect(master); src.start();
  } catch (e) { ctx = null; }
}
export function setVolume(v) { vol = v; if (master) master.gain.value = v; }
function noise(freq, dur, gain, type = 'lowpass', q = 0.8, at = 0, attack = 0.002) {
  if (!ctx) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(), t = ctx.currentTime + at;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
function tone(freq, dur, gain, type = 'sine', to, at = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
// Clameur : la foule qui monte puis redescend
function roar(gain, dur, freq = 700) {
  if (!ctx) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7;
  const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = freq * 1.6; f2.gain.value = 8; f2.Q.value = 2;
  const g = ctx.createGain(), t = ctx.currentTime;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.35); g.gain.linearRampToValueAtTime(gain * 0.7, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  f.frequency.setValueAtTime(freq * 0.8, t); f.frequency.linearRampToValueAtTime(freq * 1.15, t + 0.4);
  s.connect(f); f.connect(f2); f2.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.1);
}
function clap(at, gain = 0.25) { for (let k = 0; k < 6; k++) noise(1400 + Math.random() * 900, 0.07, gain * (0.5 + Math.random() * 0.5), 'bandpass', 1.2, at + Math.random() * 0.04); }
function drum(at, gain = 0.5) { tone(110, 0.25, gain, 'sine', 55, at); noise(200, 0.12, gain * 0.4, 'lowpass', 1, at); }

export const SFX = {
  kick(p) { if (!ctx) return; const v = 0.25 + p * 0.6; tone(140 + p * 60, 0.12, v, 'sine', 55); noise(900 + p * 1400, 0.06 + p * 0.04, v * 0.7, 'bandpass', 1.1); },
  bounce(v) { if (!ctx) return; tone(120, 0.08, Math.min(0.25, v * 0.03), 'sine', 60); },
  wall(v) { if (!ctx) return; const g = Math.min(0.8, v * 0.06); noise(260, 0.3, g, 'lowpass', 2); tone(95, 0.25, g * 0.7, 'triangle', 70); noise(1800, 0.08, g * 0.3, 'bandpass', 2); },
  netw(v) { if (!ctx) return; noise(1200, 0.25, Math.min(0.3, v * 0.025), 'bandpass', 0.6, 0, 0.02); tone(160, 0.2, 0.08, 'sine', 120); },
  net(v) { if (!ctx) return; noise(900, 0.45, Math.min(0.45, v * 0.04), 'bandpass', 0.5, 0, 0.03); },
  post(v) { if (!ctx) return; const g = Math.min(0.6, v * 0.04); tone(880, 0.9, g, 'sine'); tone(1320, 0.6, g * 0.5, 'sine'); tone(2210, 0.35, g * 0.3, 'sine'); },
  whistle(n = 1) {
    if (!ctx) return;
    for (let i = 0; i < n; i++) {
      const at = i * (n === 3 ? 0.45 : 0.4), len = n === 2 ? 0.75 : n === 3 && i === 2 ? 0.9 : 0.32;
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.frequency.value = 2900; o2.frequency.value = 3150; o.type = o2.type = 'sine';
      lfo.frequency.value = 32; lg.gain.value = 140; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.02); g.gain.setValueAtTime(0.13, t + len - 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
      o.connect(g); o2.connect(g); g.connect(master); for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + len + 0.05); }
      noise(3000, len, 0.05, 'bandpass', 3, at);
    }
  },
  goal() { if (!ctx) return; roar(0.9, 5.5, 650); for (let i = 0; i < 8; i++) clap(1.2 + i * 0.5, 0.3); for (let i = 0; i < 6; i++) drum(1 + i * 0.5, 0.5); },
  ooh() { if (!ctx) return; roar(0.35, 1.6, 420); },
  cheer(v = 0.3) { if (!ctx) return; roar(v, 1.6, 750); },
  tackle(ok) { if (!ctx) return; noise(400, 0.12, ok ? 0.3 : 0.18, 'lowpass', 1); tone(90, 0.1, 0.2, 'sine', 60); },
  click() { if (!ctx) return; tone(700, 0.05, 0.12, 'square', 500); },
  // Ambiance : la foule réagit à l'action (hype 0 → 1)
  ambience(dt, hype) {
    if (!ctx || !crowdG) return;
    const target = 0.05 + hype * 0.22; crowdG.gain.value += (target - crowdG.gain.value) * Math.min(1, dt * 2);
    crowdF.frequency.value = 480 + hype * 260;
    chantT -= dt;
    if (chantT <= 0) { // de temps en temps, un rythme de tambour et des applaudissements dans la tribune
      chantT = 10 + Math.random() * 14;
      for (let i = 0; i < 4; i++) { drum(i * 0.36, 0.28); if (i % 2) clap(i * 0.36 + 0.18, 0.15); }
      for (let i = 0; i < 3; i++) clap(1.6 + i * 0.3, 0.2);
    }
  }
};

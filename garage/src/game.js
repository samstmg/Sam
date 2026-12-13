import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ================= Langue ================= */
const TX = {
  fr: {
    st: ['Lavage', 'Pneus', 'Vidange', 'Carrosserie', 'Peinture', 'Tuning', 'Électrique', 'Luxe'],
    garage: 'Garage', tabSt: 'Ateliers', tabTeam: 'Équipe', tabTruck: 'Dépanneuse',
    lvl: 'Niv. {n}', perCar: '{v} par voiture · {t}', up: 'Améliorer', open: 'Ouvrir', locked: 'À débloquer', max: 'MAX',
    helpers: 'Dépanneurs', helpersP: 'Chaque dépanneur ramène une voiture au garage toutes les {s} s, même quand tu n\'es pas là.', hire: 'Embaucher',
    engine: 'Moteur', engineP: 'Vitesse max : {v} km/h', clients: 'Clients', clientsP: '{n} voitures en panne en même temps dans la ville',
    modeShop: 'Atelier', modeCity: 'Ville', noCar: 'Aucune voiture dans cet atelier. Va en chercher en ville !', repDone: 'Réparé à la main ! +50 %', tipShop: 'Astuce : appuie sur « Atelier » pour réparer toi-même (+50 %)', free2: 'libre',
    reps: ['Frotte les taches de boue', 'Dévisse les 4 roues (2 coups chacune)', 'Vidange : touche les bidons d\'huile', 'Tape sur les bosses (2 coups)', 'Peins chaque partie de la voiture', 'Installe les pièces de tuning', 'Branche tous les câbles', 'Fais briller chaque détail (2 coups)'],
    kb: ' (flèches ou ZQSD)',
    hint0: 'Suis la flèche jaune et va chercher la voiture en panne', hint1: 'Ramène la voiture au garage (flèche)', hint2: 'Ouvre le garage pour améliorer tes ateliers',
    hooked: 'Voiture accrochée ! Ramène-la au garage', full: 'Garage plein ! Améliore tes ateliers', delivered: 'Voiture déposée : {s}',
    towing: 'En remorque : {s} · {v}', free: 'Libre', away: 'Pendant ton absence', awayP: 'Tes dépanneurs ont travaillé {t}.', take: 'Récupérer', double: 'x2 avec une vidéo',
    turbo: 'Turbo x2', turboAd: 'Turbo x2 (vidéo)', turboOn: 'x2 · {s}', turboMsg: 'Turbo ! Tous les gains sont doublés pendant 3 minutes.',
    sound: 'Son', lang: 'English', close: 'Fermer', reset: 'Tout effacer', resetQ: 'Tout effacer ? Ta partie sera perdue.', yes: 'Oui, effacer', no: 'Annuler',
    unlocked: 'Nouvel atelier : {s} !', vip: 'Client VIP ! x5', lb: '🌍 Classement mondial', stats: 'Total gagné : {t} · Voitures réparées : {c}', perMin: '{v}/min', ctl: 'Joystick : touche et glisse n\'importe où. Clavier : flèches ou ZQSD, H pour klaxonner.',
    unit: ['', 'k', 'M', 'Md', 'T', 'Qa']
  },
  en: {
    st: ['Car wash', 'Tires', 'Oil change', 'Bodywork', 'Paint', 'Tuning', 'Electric', 'Luxury'],
    garage: 'Garage', tabSt: 'Workshops', tabTeam: 'Team', tabTruck: 'Tow truck',
    lvl: 'Lv. {n}', perCar: '{v} per car · {t}', up: 'Upgrade', open: 'Open', locked: 'Locked', max: 'MAX',
    helpers: 'Tow drivers', helpersP: 'Each driver brings a car to the garage every {s} s, even while you are away.', hire: 'Hire',
    engine: 'Engine', engineP: 'Top speed: {v} km/h', clients: 'Customers', clientsP: '{n} broken cars in the city at once',
    modeShop: 'Workshop', modeCity: 'City', noCar: 'No car in this workshop. Go get one in the city!', repDone: 'Repaired by hand! +50%', tipShop: 'Tip: tap “Workshop” to repair cars yourself (+50%)', free2: 'free',
    reps: ['Scrub off the mud stains', 'Unscrew the 4 wheels (2 taps each)', 'Oil change: tap the oil cans', 'Hammer out the dents (2 taps)', 'Paint every part of the car', 'Fit the tuning parts', 'Plug in all the cables', 'Polish every detail (2 taps)'],
    kb: ' (arrow keys or WASD)',
    hint0: 'Follow the yellow arrow and pick up the broken car', hint1: 'Bring the car back to the garage (arrow)', hint2: 'Open the garage to upgrade your workshops',
    hooked: 'Car hooked! Bring it to the garage', full: 'Garage full! Upgrade your workshops', delivered: 'Car dropped: {s}',
    towing: 'Towing: {s} · {v}', free: 'Free', away: 'While you were away', awayP: 'Your drivers worked for {t}.', take: 'Collect', double: 'x2 with an ad',
    turbo: 'Turbo x2', turboAd: 'Turbo x2 (ad)', turboOn: 'x2 · {s}', turboMsg: 'Turbo! All earnings doubled for 3 minutes.',
    sound: 'Sound', lang: 'Français', close: 'Close', reset: 'Reset all', resetQ: 'Reset everything? Your game will be lost.', yes: 'Yes, reset', no: 'Cancel',
    unlocked: 'New workshop: {s}!', vip: 'VIP customer! x5', lb: '🌍 World leaderboard', stats: 'Total earned: {t} · Cars repaired: {c}', perMin: '{v}/min', ctl: 'Joystick: touch and drag anywhere. Keyboard: arrows or WASD, H to honk.',
    unit: ['', 'k', 'M', 'B', 'T', 'Qa']
  }
};
const Q = new URLSearchParams(location.search);
// sur les portails, l'anglais est la langue par défaut (le joueur peut changer dans ⚙️)
const PORTAL = !!(window.CrazyGames || window.PokiSDK);
let lang = (Q.get('lang') || ld('lang', '') || (PORTAL ? 'en' : navigator.language) || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en';
const t = (k, v) => { let s = TX[lang][k]; if (v) for (const n in v) s = s.split('{' + n + '}').join(v[n]); return s; };
function fmt(n) {
  if (!isFinite(n)) n = 0; let u = 0; n = Math.max(0, n);
  while (n >= 1000 && u < TX[lang].unit.length - 1) { n /= 1000; u++; }
  let s = u ? (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n) + '') : Math.floor(n) + '';
  if (lang === 'fr') s = s.replace('.', ',');
  s += u ? ' ' + TX[lang].unit[u] : '';
  return lang === 'fr' ? s + ' €' : '$' + s;
}
const secs = x => { let v = x.toFixed(x < 10 && x % 1 ? 1 : 0); if (lang === 'fr') v = v.replace('.', ','); return v + ' s'; };
const dur = s => s < 3600 ? Math.max(1, Math.floor(s / 60)) + ' min' : Math.floor(s / 3600) + ' h' + (Math.floor(s / 60) % 60 ? ' ' + Math.floor(s / 60) % 60 + ' min' : '');

/* ================= Sauvegarde / économie ================= */
function ld(k, d) { try { const v = localStorage.getItem('gt2-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function sv(k, v) { try { localStorage.setItem('gt2-' + k, JSON.stringify(v)); } catch (e) { } }
const ICON = ['🧽', '🛞', '🛢️', '🔧', '🎨', '🚀', '⚡', '💎'];
// v: valeur de base, t: temps (s), u: prix d'ouverture, c: prix de base des améliorations
const ST = [
  { v: 20, t: 6, u: 0, c: 15 }, { v: 55, t: 8, u: 120, c: 60 }, { v: 150, t: 10, u: 600, c: 250 }, { v: 400, t: 12, u: 2500, c: 900 },
  { v: 1100, t: 14, u: 9000, c: 3200 }, { v: 3000, t: 16, u: 35000, c: 12000 }, { v: 8500, t: 18, u: 140000, c: 45000 }, { v: 25000, t: 20, u: 600000, c: 180000 }];
const MILES = [10, 25, 50, 100];
const HELP_COST = [300, 1500, 7000, 30000, 120000, 500000], HELP_T = 35;
const ENG_COST = [200, 1500, 8000, 40000, 200000], CLI_COST = [150, 1200, 7000, 35000, 150000];
const fresh = () => ({ m: 0, tot: 0, cars: 0, st: [1, 0, 0, 0, 0, 0, 0, 0], h: 0, eng: 0, cli: 0, turbo: 0, turboCd: 0, tut: 0, last: Date.now() });
let G = ld('save', null);
if (!G || !G.st || G.st.length !== 8) G = fresh();
let snd = ld('snd', true);
const boost = () => G.turbo > Date.now() ? 2 : 1;
const stVal = (i, L) => ST[i].v * (1 + .25 * (L - 1)) * Math.pow(2, MILES.filter(m => L >= m).length);
const stTime = (i, L) => ST[i].t * Math.pow(.93, Math.min(L - 1, 20));
const stCost = (i, L) => ST[i].c * Math.pow(1.22, L - 1);
const maxSpeed = () => 26 + 4 * G.eng;
const maxBroken = () => 3 + G.cli;
function pickJob() { const open = G.st.map((l, i) => l ? i : -1).filter(i => i >= 0); let tot = 0; const w = open.map(i => (tot += Math.pow(1.7, i), tot)); const r = Math.random() * tot; return open[w.findIndex(x => r <= x)]; }
function avgJobValue() { const open = G.st.map((l, i) => l ? i : -1).filter(i => i >= 0); let tw = 0, tv = 0; open.forEach(i => { const w = Math.pow(1.7, i); tw += w; tv += w * stVal(i, G.st[i]); }); return tw ? tv / tw : 0; }
function save() { G.last = Date.now(); sv('save', G); }

/* ================= Portail ================= */
const P = {
  kind: 'none',
  async init() { try { if (window.CrazyGames && CrazyGames.SDK) { this.kind = 'cg'; await CrazyGames.SDK.init(); try { CrazyGames.SDK.game.loadingStart(); } catch (e) { } } else if (window.PokiSDK) { this.kind = 'poki'; await PokiSDK.init(); } } catch (e) { this.kind = 'none'; } },
  loaded() { try { if (this.kind === 'cg') CrazyGames.SDK.game.loadingStop(); if (this.kind === 'poki') PokiSDK.gameLoadingFinished(); } catch (e) { } },
  start() { try { if (this.kind === 'cg') CrazyGames.SDK.game.gameplayStart(); if (this.kind === 'poki') PokiSDK.gameplayStart(); } catch (e) { } },
  stop() { try { if (this.kind === 'cg') CrazyGames.SDK.game.gameplayStop(); if (this.kind === 'poki') PokiSDK.gameplayStop(); } catch (e) { } },
  happy() { try { if (this.kind === 'cg') CrazyGames.SDK.game.happytime(); } catch (e) { } },
  midgame() { return new Promise(res => { const d = () => { mute(false); res(); }; try { if (this.kind === 'cg') CrazyGames.SDK.ad.requestAd('midgame', { adStarted: () => mute(true), adFinished: d, adError: d }); else if (this.kind === 'poki') PokiSDK.commercialBreak(() => mute(true)).then(d, d); else res(); } catch (e) { d(); } }); },
  rewarded() { return new Promise(res => { const ok = () => { mute(false); res(true); }, ko = () => { mute(false); res(false); }; try { if (this.kind === 'cg') CrazyGames.SDK.ad.requestAd('rewarded', { adStarted: () => mute(true), adFinished: ok, adError: ko }); else if (this.kind === 'poki') PokiSDK.rewardedBreak(() => mute(true)).then(s => s ? ok() : ko(), ko); else res(true); } catch (e) { ko(); } }); }
};
if (window.CrazyGames || window.PokiSDK) document.querySelectorAll('.site-only').forEach(n => n.remove());

/* ================= Son ================= */
let AC = null, out = null, muted = false, eng = null;
function ai() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); out = AC.createGain(); out.connect(AC.destination); vol();
    const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 40; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0;
    o.connect(f); f.connect(g); g.connect(out); o.start(); eng = { o, g, f };
  } catch (e) { }
}
function vol() { if (out) out.gain.value = snd && !muted && !document.hidden ? .45 : 0; }
function mute(b) { muted = b; vol(); }
function tn(f, d, ty, v, w, sl) { if (!AC || !snd) return; const t0 = AC.currentTime + (w || 0), o = AC.createOscillator(), g = AC.createGain(); o.type = ty || 'square'; o.frequency.setValueAtTime(f, t0); if (sl) o.frequency.exponentialRampToValueAtTime(sl, t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v || .15, t0 + .01); g.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + .02); }
let lastCoin = 0;
const SFX = {
  coin() { const n = performance.now(); if (n - lastCoin < 80) return; lastCoin = n; tn(988, .07, 'square', .05); tn(1319, .12, 'square', .05, .06); },
  hook() { tn(220, .08, 'square', .1); tn(160, .15, 'sawtooth', .08, .06, 90); tn(660, .1, 'triangle', .08, .15); },
  drop() { tn(330, .1, 'triangle', .12); tn(494, .14, 'triangle', .12, .08); },
  big() { [392, 523, 659, 784, 1047].forEach((f, i) => tn(f, .18, 'triangle', .14, i * .08)); },
  no() { tn(180, .14, 'sawtooth', .08, 0, 120); },
  horn() { tn(415, .35, 'square', .07); tn(523, .35, 'square', .05); },
  beep() { tn(700, .12, 'square', .04); tn(560, .14, 'square', .04, .14); },
  bump() { tn(90, .18, 'sawtooth', .12, 0, 50); },
  crash() {
    if (!AC || !snd) return; const n = Math.floor(AC.sampleRate * .4), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
    const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 2200; g.gain.value = .6;
    src.connect(f); f.connect(g); g.connect(out); src.start(); tn(65, .35, 'sawtooth', .2, 0, 35); tn(1400, .08, 'square', .04, .02, 900);
  }
};

/* ================= Rendu ================= */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const mobile = matchMedia('(pointer:coarse)').matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .35;
scene.fog = new THREE.Fog(0x9fd3f0, 120, 330);
const camera = new THREE.PerspectiveCamera(38, 1, 1, 800);
const hemi = new THREE.HemisphereLight(0xdbeeff, 0x4a4a3a, .6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 300 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);

/* ---------- Textures ---------- */
const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .85 });
function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const tx = new THREE.CanvasTexture(c); if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx; }
const R = rng(1234);
function facade(wall, glass, frame, kind) {
  const lit = [];
  const map = canvasTex(512, 512, (c) => {
    c.fillStyle = wall; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const px = x * 64, py = y * 64;
      if (kind === 'glass') { c.fillStyle = frame; c.fillRect(px, py, 64, 64); const g = c.createLinearGradient(px, py, px + 64, py + 64); g.addColorStop(0, glass[0]); g.addColorStop(1, glass[1]); c.fillStyle = g; c.fillRect(px + 3, py + 4, 58, 56); }
      else {
        c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(px + 8, py + 54, 48, 4);
        c.fillStyle = frame; c.fillRect(px + 12, py + 12, 40, 40);
        const g = c.createLinearGradient(px, py + 14, px, py + 50); g.addColorStop(0, glass[0]); g.addColorStop(1, glass[1]); c.fillStyle = g; c.fillRect(px + 15, py + 15, 34, 34);
        c.fillStyle = frame; c.fillRect(px + 31, py + 15, 2, 34);
      }
      lit.push(R() < .42);
    }
    c.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 400; i++) c.fillRect(R() * 512, R() * 512, 2, 2);
  });
  const em = canvasTex(512, 512, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (lit[y * 8 + x]) {
      c.fillStyle = ['#ffd58a', '#ffe7b8', '#cfe6ff', '#ffc46b'][Math.floor(R() * 4)];
      if (kind === 'glass') c.fillRect(x * 64 + 3, y * 64 + 4, 58, 56); else c.fillRect(x * 64 + 15, y * 64 + 15, 34, 34);
    }
  });
  [map, em].forEach(tx => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; });
  return new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: kind === 'glass' ? .25 : .85, metalness: kind === 'glass' ? .5 : 0 });
}
const FACADES = [
  facade('#b55a3c', ['#9fc3d8', '#4d6f86'], '#efe6d8', 'brick'),
  facade('#e4d6bd', ['#a9cbe0', '#557a92'], '#6b5d4f', 'stone'),
  facade('#c9ccd1', ['#a7c7dc', '#4a6a80'], '#3c4249', 'stone'),
  facade('#2f3e4f', ['#7fb0d6', '#2b4d6e'], '#1f2a36', 'glass'),
  facade('#d9a86c', ['#a4c6dc', '#56778d'], '#f3ece1', 'brick'),
  facade('#8a9aa5', ['#bcdff2', '#5a86a6'], '#c8d0d6', 'glass')];
const roofMat = new THREE.MeshStandardMaterial({ color: 0x4a4e55, roughness: .95 });
const ghost = m => { const g = m.clone(); g.transparent = true; g.opacity = .16; g.depthWrite = false; return g; };
const GHOSTS = new Map();
const roofTex = canvasTex(128, 128, (c) => { c.fillStyle = '#6a6f76'; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(0,0,0,.15)'; for (let i = 0; i < 300; i++) c.fillRect(R() * 128, R() * 128, 2, 2); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 6; c.strokeRect(0, 0, 128, 128); });
roofMat.map = roofTex;
const asphaltTex = canvasTex(256, 256, (c) => { c.fillStyle = '#3b3f45'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 45 + R() * 40; c.fillStyle = `rgb(${v},${v + 2},${v + 6})`; c.fillRect(R() * 256, R() * 256, 1.5, 1.5); } });
asphaltTex.wrapS = asphaltTex.wrapT = THREE.RepeatWrapping;
const walkTex = canvasTex(128, 128, (c) => { c.fillStyle = '#b9b6ae'; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 2; for (let i = 0; i <= 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(R() * 128, R() * 128, 2, 2); } });
walkTex.wrapS = walkTex.wrapT = THREE.RepeatWrapping;
const grassTex = canvasTex(128, 128, (c) => { c.fillStyle = '#5f8f3e'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { c.fillStyle = R() < .5 ? '#6c9c48' : '#527f35'; c.fillRect(R() * 128, R() * 128, 2, 2); } });
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;

/* ---------- Ville ---------- */
const N = 7, B = 56, RW = 14, PITCH = B + RW, SIZE = N * PITCH; // routes aux x = i*PITCH
const GI = 3, GJ = 3; // bloc du garage
const GX0 = GI * PITCH + RW / 2, GX1 = (GI + 1) * PITCH - RW / 2, GZ0 = GJ * PITCH + RW / 2, GZ1 = (GJ + 1) * PITCH - RW / 2;
const GFRONT = GZ0 + 21; // façade du garage
const solids = []; // rectangles [x0,z0,x1,z1] : seuls les bâtiments bloquent
const blocksH = [];
function groundY(x, z) { for (const r of blocksH) if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) return r[4] && x > r[0] + 3 && x < r[2] - 3 && z > r[1] + 3 && z < r[3] - 3 ? .4 : .3; return 0; }
const parks = new Set(['1,1', '5,2', '2,5', '0,4', '6,6']);
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  grassTex.repeat.set(160, 160); g.rotation.x = -Math.PI / 2; g.position.set(SIZE / 2, -.05, SIZE / 2); g.receiveShadow = true; scene.add(g);
  const a = new THREE.Mesh(new THREE.PlaneGeometry(SIZE + RW, SIZE + RW), new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: .92 }));
  asphaltTex.repeat.set((SIZE + RW) / 12, (SIZE + RW) / 12); a.rotation.x = -Math.PI / 2; a.position.set(SIZE / 2, 0, SIZE / 2); a.receiveShadow = true; scene.add(a);
}
const walkMat = new THREE.MeshStandardMaterial({ map: walkTex, roughness: .9 });
const curbMat = new THREE.MeshStandardMaterial({ color: 0x9c9a94, roughness: .9 });
const parkMat = new THREE.MeshStandardMaterial({ map: grassTex.clone(), roughness: 1 });
parkMat.map.repeat.set(6, 6); parkMat.map.needsUpdate = true;
function boxUV(geo, w, h, d, sx, sy, ox) {
  const uv = geo.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) { const [fw, fh] = dims[f]; for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * fw / sx + ox, uv.getY(i) * fh / sy); } }
}
const buildings = [];
const treePos = [], lampPos = [];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  const x0 = i * PITCH + RW / 2, z0 = j * PITCH + RW / 2;
  if (i === GI && j === GJ) continue;
  blocksH.push([x0, z0, x0 + B, z0 + B, parks.has(i + ',' + j)]);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(B, .3, B), walkMat); walk.position.set(x0 + B / 2, .15, z0 + B / 2); walk.receiveShadow = true; scene.add(walk);
  const uv = walk.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * B / 8, uv.getY(k) * B / 8);
  [[x0 + 2, z0 + 2], [x0 + B - 2, z0 + 2], [x0 + 2, z0 + B - 2], [x0 + B - 2, z0 + B - 2]].forEach(p => lampPos.push(p));
  for (let k = 1; k < 4; k++) { treePos.push([x0 + B * k / 4, z0 + 1.6, .8]); treePos.push([x0 + B * k / 4, z0 + B - 1.6, .8]); }
  if (parks.has(i + ',' + j)) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(B - 6, .4, B - 6), parkMat); p.position.set(x0 + B / 2, .2, z0 + B / 2); p.receiveShadow = true; scene.add(p);
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, .2, 32), new THREE.MeshStandardMaterial({ color: 0x3f7fa8, roughness: .1, metalness: .3 }));
    pond.position.set(x0 + B / 2 + 6, .35, z0 + B / 2 - 4); scene.add(pond);
    for (let k = 0; k < 16; k++) { const tx = x0 + 6 + R() * (B - 12), tz = z0 + 6 + R() * (B - 12); if (Math.hypot(tx - (x0 + B / 2 + 6), tz - (z0 + B / 2 - 4)) > 9) treePos.push([tx, tz, 1 + R() * .5]); }
    continue;
  }
  // lots : 2x2, 1x2, 2x1 ou 3 bâtiments
  const inset = 4, w0 = B - 2 * inset;
  const mode = Math.floor(R() * 4);
  const lots = [];
  if (mode === 0) { const s = .35 + R() * .3; lots.push([0, 0, s, .5], [s, 0, 1, .5], [0, .5, .5, 1], [.5, .5, 1, 1]); }
  else if (mode === 1) { const s = .4 + R() * .2; lots.push([0, 0, s, 1], [s, 0, 1, 1]); }
  else if (mode === 2) { const s = .4 + R() * .2; lots.push([0, 0, 1, s], [0, s, 1, 1]); }
  else { lots.push([0, 0, .5, .55], [.5, 0, 1, .55], [0, .55, 1, 1]); }
  const centerD = Math.hypot(i - 3, j - 3);
  lots.forEach(([a, b, c, d]) => {
    const gap = 1.2, bw = (c - a) * w0 - gap, bd = (d - b) * w0 - gap;
    const hBase = centerD < 2 ? 22 : centerD < 3.2 ? 14 : 9;
    const h = Math.min(45.5, Math.round((hBase + R() * hBase * 1.2) / 3.5) * 3.5 + 3.5);
    const fm = FACADES[Math.floor(R() * FACADES.length)];
    const geo = new THREE.BoxGeometry(bw, h, bd); boxUV(geo, bw, h, bd, 32, 28, Math.floor(R() * 8) / 8);
    if (!GHOSTS.has(fm)) GHOSTS.set(fm, [ghost(fm), ghost(fm), ghost(roofMat), ghost(roofMat), ghost(fm), ghost(fm)]);
    const m = new THREE.Mesh(geo, [fm, fm, roofMat, roofMat, fm, fm]); m.userData.mats = m.material; m.userData.ghost = GHOSTS.get(fm); m.userData.extra = [];
    m.userData.box = new THREE.Box3();
    m.position.set(x0 + inset + (a + c) / 2 * w0, .3 + h / 2, z0 + inset + (b + d) / 2 * w0); m.castShadow = true; m.receiveShadow = true; scene.add(m); buildings.push(m); solids.push([m.position.x - bw / 2, m.position.z - bd / 2, m.position.x + bw / 2, m.position.z + bd / 2]);
    // toit : rebord + clim
    const rim = new THREE.Mesh(new THREE.BoxGeometry(bw + .4, .6, bd + .4), curbMat); rim.position.set(m.position.x, .3 + h + .1, m.position.z); scene.add(rim); m.userData.extra.push(rim); m.userData.box.setFromObject(m);
    if (R() < .7) { const ac = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 2), new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: .6, metalness: .3 })); ac.position.set(m.position.x + (R() - .5) * bw * .5, .3 + h + 1, m.position.z + (R() - .5) * bd * .5); ac.castShadow = true; scene.add(ac); m.userData.extra.push(ac); }
  });
}
// arbres (instanciés)
{
  const trunkG = new THREE.CylinderGeometry(.18, .26, 2.4, 6), crownG = new THREE.IcosahedronGeometry(1.7, 1);
  const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x5a3e2b, roughness: 1 }), treePos.length);
  const crowns = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true }), treePos.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  treePos.forEach(([x, z, s], k) => {
    m.compose(new THREE.Vector3(x, .3 + 1.2 * s, z), q, new THREE.Vector3(s, s, s)); trunks.setMatrixAt(k, m);
    m.compose(new THREE.Vector3(x, .3 + (2.4 + 1.2) * s, z), q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), new THREE.Vector3(s * (1 + R() * .2), s * (1.1 + R() * .3), s * (1 + R() * .2))); crowns.setMatrixAt(k, m);
    c.setHSL(.25 + R() * .08, .45 + R() * .15, .28 + R() * .1); crowns.setColorAt(k, c); q.identity();
  });
  trunks.castShadow = crowns.castShadow = true; scene.add(trunks, crowns);
}
// lampadaires
const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffd98a, emissiveIntensity: 0 });
{
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.1, .14, 6, 6), new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: .6, roughness: .4 }), lampPos.length);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.42, 10, 8), bulbMat, lampPos.length);
  const m = new THREE.Matrix4();
  lampPos.forEach(([x, z], k) => { m.makeTranslation(x, 3.3, z); poles.setMatrixAt(k, m); m.makeTranslation(x, 6.4, z); bulbs.setMatrixAt(k, m); });
  poles.castShadow = true; scene.add(poles, bulbs);
}
// marquages au sol
{
  const marks = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) {
    // segment vertical (le long de z) en x=i*PITCH entre z=j*P et (j+1)*P, et horizontal
    for (let s = RW / 2 + 3; s < PITCH - RW / 2 - 3; s += 6) { marks.push([i * PITCH, j * PITCH + s + 1.5, .25, 3, 0xf2f2f2]); marks.push([j * PITCH + s + 1.5, i * PITCH, 3, .25, 0xf2f2f2]); }
    for (let k = -2.5; k <= 2.5; k += 1.25) {
      marks.push([i * PITCH + k * 1.1, j * PITCH + RW / 2 + 1.4, .6, 2.6]); marks.push([i * PITCH + k * 1.1, (j + 1) * PITCH - RW / 2 - 1.4, .6, 2.6]);
      marks.push([j * PITCH + RW / 2 + 1.4, i * PITCH + k * 1.1, 2.6, .6]); marks.push([(j + 1) * PITCH - RW / 2 - 1.4, i * PITCH + k * 1.1, 2.6, .6]);
    }
  }
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: .8 }), marks.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  marks.forEach(([x, z, w, d], k) => { m.compose(new THREE.Vector3(x, .02, z), q, new THREE.Vector3(w, d, 1)); im.setMatrixAt(k, m); });
  im.receiveShadow = true; scene.add(im);
}

/* ---------- Garage ---------- */
const bays = [];
const garageSignMat = new THREE.MeshStandardMaterial({ emissive: 0xffffff, emissiveIntensity: .2 });
{
  const lot = new THREE.Mesh(new THREE.BoxGeometry(B, .08, B), new THREE.MeshStandardMaterial({ map: asphaltTex, color: 0xd0d4da, roughness: .92 })); lot.position.set((GX0 + GX1) / 2, .04, (GZ0 + GZ1) / 2); lot.receiveShadow = true; scene.add(lot);
  const bw = B, bd = 21, bh = 9;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe9e4dc, roughness: .8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), [wallMat, wallMat, roofMat, roofMat, wallMat, wallMat]); body.position.set((GX0 + GX1) / 2, bh / 2, GZ0 + bd / 2); body.castShadow = body.receiveShadow = true; scene.add(body);
  solids.push([GX0, GZ0, GX1, GFRONT]);
  const band = new THREE.Mesh(new THREE.BoxGeometry(bw + .6, 1.3, .6), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: .5 })); band.position.set((GX0 + GX1) / 2, bh - .3, GFRONT + .1); band.castShadow = true; scene.add(band);
  // enseigne
  const signTex = canvasTex(1024, 192, (c) => { const g = c.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, '#1e2633'); g.addColorStop(1, '#10151d'); c.fillStyle = g; c.fillRect(0, 0, 1024, 192); c.font = '900 120px "Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ff8a1f'; c.fillText('GARAGE', 512, 100); c.strokeStyle = '#ff8a1f'; c.lineWidth = 8; c.strokeRect(12, 12, 1000, 168); });
  garageSignMat.map = signTex; garageSignMat.emissiveMap = signTex;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(22, 4.1, .5), [roofMat, roofMat, roofMat, roofMat, garageSignMat, roofMat]); sign.position.set((GX0 + GX1) / 2, bh + 2.3, GFRONT - 1); sign.castShadow = true; scene.add(sign);
  // portes / ateliers
  for (let i = 0; i < 8; i++) {
    const x = GX0 + 3.5 + i * 7;
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshStandardMaterial({ color: 0x15181d, emissive: 0xfff0c8, emissiveIntensity: 0, roughness: 1 })); hole.position.set(x, 2.5, GFRONT + .02); scene.add(hole);
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(6, 5, .2), new THREE.MeshStandardMaterial({ color: 0x8d949c, metalness: .6, roughness: .45 })); shutter.position.set(x, 2.5, GFRONT + .12); scene.add(shutter);
    const lab = canvasTex(256, 96, () => { });
    const labMat = new THREE.MeshStandardMaterial({ map: lab, emissive: 0xffffff, emissiveMap: lab, emissiveIntensity: .25, transparent: true });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.25), labMat); label.position.set(x, 6.4, GFRONT + .25); scene.add(label);
    const barBg = new THREE.Mesh(new THREE.PlaneGeometry(5.2, .45), new THREE.MeshBasicMaterial({ color: 0x222831 })); barBg.position.set(x, 5.05, GFRONT + .3); scene.add(barBg);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(5, .3), new THREE.MeshBasicMaterial({ color: 0x3ddc84 })); bar.position.set(x, 5.05, GFRONT + .32); scene.add(bar);
    // lignes au sol
    [-3.4, 3.4].forEach(dx => { const l = new THREE.Mesh(new THREE.PlaneGeometry(.2, 6), new THREE.MeshBasicMaterial({ color: 0xf5c400 })); l.rotation.x = -Math.PI / 2; l.position.set(x + dx, .1, GFRONT + 3); scene.add(l); });
    bays.push({ i, x, shutter, hole, label, lab, bar, barBg, car: null, p: 0, lockedDrawn: null });
  }
  // places d'attente
  for (let k = 0; k < 4; k++) [GX0 + 4.5, GX1 - 4.5].forEach(x => { const l = new THREE.Mesh(new THREE.PlaneGeometry(6, .2), new THREE.MeshBasicMaterial({ color: 0xffffff })); l.rotation.x = -Math.PI / 2; l.position.set(x, .1, GFRONT + 8 + k * 6.5 - 3.25); scene.add(l); });
}
{ // décor du garage
  const tg = new THREE.TorusGeometry(.6, .28, 8, 16).rotateX(Math.PI / 2), bg = new THREE.CylinderGeometry(.55, .55, 1.3, 14);
  [[GX0 + 1.2, GZ1 - 1.5], [GX0 + 1.2, GZ1 - 3.4], [GX1 - 3, GZ1 - 3.4]].forEach(([x, z], k) => { for (let n = 0; n < 3 + k; n++) { const m = new THREE.Mesh(tg, tireMat); m.position.set(x + (n % 2) * .3, .3 + n * .55, z); m.castShadow = true; scene.add(m); } });
  [[GX1 - 1.4, GZ1 - 2, 0xc0392b], [GX1 - 2.8, GZ1 - 2, 0x1f5fa8], [GX1 - 1.4, GZ1 - 3.4, 0xc0392b], [GX0 + 3, GZ1 - 2, 0x2e7d4f]].forEach(([x, z, c]) => { const m = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: c, metalness: .5, roughness: .45 })); m.position.set(x, .65, z); m.castShadow = true; scene.add(m); });
  solids.push([GX0, GZ1 - 5, GX0 + 2.4, GZ1], [GX1 - 3.6, GZ1 - 4.3, GX1, GZ1]);
}
const SPOTS = []; for (let k = 0; k < 4; k++) { SPOTS.push({ x: GX0 + 4.5, z: GFRONT + 8 + k * 6.5, h: 0, car: null }); SPOTS.push({ x: GX1 - 4.5, z: GFRONT + 8 + k * 6.5, h: Math.PI, car: null }); }
function drawBayLabel(b) {
  const L = G.st[b.i], key = lang + L;
  if (b.lockedDrawn === key) return; b.lockedDrawn = key;
  const c = b.lab.image.getContext('2d'); c.clearRect(0, 0, 256, 96);
  c.fillStyle = L ? 'rgba(20,24,30,.92)' : 'rgba(20,24,30,.6)'; c.beginPath(); c.roundRect(4, 4, 248, 88, 14); c.fill();
  c.font = '44px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(L ? ICON[b.i] : '🔒', 14, 50);
  c.fillStyle = L ? '#fff' : '#9aa3ad'; c.font = 'bold 30px system-ui,sans-serif'; c.fillText(TX[lang].st[b.i], 72, 36); c.font = 'bold 24px system-ui,sans-serif'; c.fillStyle = L ? '#ffb15c' : '#9aa3ad'; c.fillText(L ? t('lvl', { n: L }) : t('locked'), 72, 68);
  b.lab.needsUpdate = true;
}

/* ---------- Véhicules ---------- */
const GEO = {};
const geo = (k, f) => GEO[k] || (GEO[k] = f());
const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2430, metalness: .9, roughness: .08 });

const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: .9, roughness: .25 });
const headMat = new THREE.MeshStandardMaterial({ color: 0xfffbe8, emissive: 0xfff2c4, emissiveIntensity: .3 });
const tailMat = new THREE.MeshStandardMaterial({ color: 0x8a0d10, emissive: 0xff2020, emissiveIntensity: .3 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: .7 });
const PAINTS = [0xc0392b, 0x1f5fa8, 0xe8e8e8, 0x1c1c1e, 0x8f9599, 0x2e7d4f, 0xd9a21b, 0x6c2b8f, 0xb5651d, 0x0f3d5e, 0xf2f2f2, 0x5a0f14];
const paintCache = {};
const paint = c => paintCache[c] || (paintCache[c] = new THREE.MeshPhysicalMaterial({ color: c, metalness: .55, roughness: .32, clearcoat: 1, clearcoatRoughness: .08 }));
const CARTYPES = {
  sedan: { L: 4.6, W: 2.0, H: .85, cab: [2.3, .75, 1.75, -.2], wb: 1.45, r: .38 },
  hatch: { L: 3.9, W: 1.9, H: .85, cab: [2.1, .8, 1.72, -.25], wb: 1.25, r: .36 },
  suv: { L: 4.8, W: 2.1, H: 1.15, cab: [2.9, .85, 1.9, -.25], wb: 1.55, r: .45 },
  sport: { L: 4.6, W: 2.05, H: .7, cab: [1.8, .6, 1.7, -.3], wb: 1.5, r: .38 },
  van: { L: 5.2, W: 2.2, H: 1.5, cab: [3.9, .9, 2.05, -.45], wb: 1.75, r: .42 }
};
function addWheels(g, L, W, wb, r) {
  const wg = geo('w' + r, () => new THREE.CylinderGeometry(r, r, .32, 18).rotateX(Math.PI / 2));
  const rg = geo('r' + r, () => new THREE.CylinderGeometry(r * .62, r * .62, .34, 12).rotateX(Math.PI / 2));
  const ws = [];
  [[wb, 1], [wb, -1], [-wb, 1], [-wb, -1]].forEach(([x, s]) => { const w = new THREE.Group(); const tm = new THREE.Mesh(wg, tireMat); tm.castShadow = true; w.add(tm, new THREE.Mesh(rg, rimMat)); w.position.set(x, r, s * (W / 2 - .12)); g.add(w); ws.push(w); });
  return ws;
}
function makeCar(type, color) {
  const T = CARTYPES[type], g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const pm = paint(color);
  const lower = new THREE.Mesh(geo('lo' + type, () => new RoundedBoxGeometry(T.L, T.H, T.W, 3, .3)), pm); lower.position.y = T.r + T.H / 2 + .05; lower.castShadow = true; body.add(lower);
  const [cl, ch, cw, cx] = T.cab;
  const cab = new THREE.Mesh(geo('cb' + type, () => new RoundedBoxGeometry(cl, ch, cw, 3, .25)), pm); cab.position.set(cx, T.r + T.H + ch / 2 - .05, 0); cab.castShadow = true; body.add(cab);
  const gl = new THREE.Mesh(geo('gl' + type, () => new RoundedBoxGeometry(cl + .06, ch * .7, cw + .06, 2, .2)), glassMat); gl.position.set(cx, T.r + T.H + ch * .45, 0); body.add(gl);
  const hl = geo('hl', () => new THREE.BoxGeometry(.12, .18, .45));
  [-1, 1].forEach(s => { const h = new THREE.Mesh(hl, headMat); h.position.set(T.L / 2 - .02, T.r + T.H * .62, s * (T.W / 2 - .38)); body.add(h); const tl = new THREE.Mesh(hl, tailMat); tl.position.set(-T.L / 2 + .02, T.r + T.H * .62, s * (T.W / 2 - .38)); body.add(tl); });
  const bump = new THREE.Mesh(geo('bp' + type, () => new THREE.BoxGeometry(T.L + .1, .22, T.W - .1)), darkMat); bump.position.y = T.r + .2; body.add(bump);
  const wheels = addWheels(g, T.L, T.W, T.wb, T.r);
  g.userData = { body, wheels, r: T.r, L: T.L, W: T.W }; g.scale.setScalar(1.12);
  return g;
}
function makeTruck(color = 0xff7a1a) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const pm = paint(color);
  const chassis = new THREE.Mesh(geo('tch', () => new THREE.BoxGeometry(6.4, .5, 2.1)), darkMat); chassis.position.set(-.3, .85, 0); chassis.castShadow = true; body.add(chassis);
  const cab = new THREE.Mesh(geo('tcab', () => new RoundedBoxGeometry(2.3, 2.1, 2.3, 3, .3)), pm); cab.position.set(1.85, 2.05, 0); cab.castShadow = true; body.add(cab);
  const hood = new THREE.Mesh(geo('thood', () => new RoundedBoxGeometry(1.2, 1.1, 2.25, 3, .25)), pm); hood.position.set(3.0, 1.55, 0); hood.castShadow = true; body.add(hood);
  const gl = new THREE.Mesh(geo('tgl', () => new RoundedBoxGeometry(2.36, .9, 2.36, 2, .2)), glassMat); gl.position.set(1.95, 2.5, 0); body.add(gl);
  const bed = new THREE.Mesh(geo('tbed', () => new THREE.BoxGeometry(3.6, .35, 2.3)), new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: .7, roughness: .4 })); bed.position.set(-1.4, 1.25, 0); bed.castShadow = true; body.add(bed);
  const boom = new THREE.Mesh(geo('tboom', () => new THREE.BoxGeometry(3.4, .35, .35)), new THREE.MeshStandardMaterial({ color: 0xffc400, metalness: .3, roughness: .5 })); boom.position.set(-1.6, 2.2, 0); boom.rotation.z = .42; boom.castShadow = true; body.add(boom);
  const post = new THREE.Mesh(geo('tpost', () => new THREE.BoxGeometry(.4, 1.3, .4)), darkMat); post.position.set(-.2, 1.9, 0); body.add(post);
  const hook = new THREE.Mesh(geo('thook', () => new THREE.TorusGeometry(.25, .07, 6, 12, Math.PI * 1.3)), rimMat); hook.position.set(-3.2, 1.25, 0); body.add(hook);
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xff9a1a, emissive: 0xff8800, emissiveIntensity: 1 });
  const beacon = new THREE.Mesh(geo('tbea', () => new RoundedBoxGeometry(.5, .25, 1.6, 2, .1)), beaconMat); beacon.position.set(1.8, 3.2, 0); body.add(beacon);
  const hl = geo('hl2', () => new THREE.BoxGeometry(.12, .3, .5));
  [-1, 1].forEach(s => { const h = new THREE.Mesh(hl, headMat); h.position.set(3.6, 1.6, s * .75); body.add(h); const tl = new THREE.Mesh(hl, tailMat); tl.position.set(-3.5, 1.0, s * .85); body.add(tl); });
  const wheels = addWheels(g, 6, 2.3, 0, .55); wheels[0].position.x = 2.6; wheels[1].position.x = 2.6; wheels[2].position.x = -2.2; wheels[3].position.x = -2.2;
  const extra = addWheels(g, 6, 2.3, 0, .55).slice(0, 2); extra.forEach(w => w.position.x = -1.0); wheels.push(...extra);
  g.userData = { body, wheels, r: .55, beaconMat };
  return g;
}

/* ---------- Réseau routier ---------- */
const nodePos = (i, j) => [i * PITCH, j * PITCH];
function neighbors(i, j) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a <= N && b <= N); }
const LANE = 3.4;
function lanePos(from, to, tt) {
  const [ax, az] = nodePos(...from), [bx, bz] = nodePos(...to); const dx = Math.sign(bx - ax), dz = Math.sign(bz - az);
  return [lerp(ax, bx, tt) - dz * LANE, lerp(az, bz, tt) + dx * LANE, Math.atan2(dz, dx)];
}

/* ---------- Joueur ---------- */
const truck = makeTruck(); truck.scale.setScalar(1.2); scene.add(truck);
let camOv = null;
const PL = { x: (GX0 + GX1) / 2, z: GFRONT + 20, h: Math.PI / 2, v: 0, tow: null, steer: 0 };
const headlight = new THREE.SpotLight(0xfff1d0, 0, 60, .55, .5, 1.2); headlight.castShadow = false; truck.add(headlight); headlight.position.set(3.5, 1.8, 0); headlight.target.position.set(20, 0, 0); truck.add(headlight.target);
const truckGlow = new THREE.PointLight(0xffa040, 0, 14, 2); truckGlow.position.set(1.8, 3.6, 0); truck.add(truckGlow);

/* ---------- Circulation ---------- */
const traffic = [];
function newAgent(mesh, helper) {
  let i = Math.floor(Math.random() * (N + 1)), j = Math.floor(Math.random() * (N + 1)); const nb = neighbors(i, j); const to = nb[Math.floor(Math.random() * nb.length)];
  const a = { mesh, from: [i, j], to, tt: Math.random(), v: 0, cruise: helper ? 15 : 9 + Math.random() * 5, helper, x: 0, z: 0, h: 0, init: false, honk: 0 };
  scene.add(mesh); traffic.push(a); return a;
}
const TYPES = ['sedan', 'sedan', 'hatch', 'hatch', 'suv', 'sport', 'van'];
for (let k = 0; k < (mobile ? 14 : 20); k++) newAgent(makeCar(TYPES[k % TYPES.length], PAINTS[k % PAINTS.length]), false);
const helpers = [];
function syncHelpers() {
  while (helpers.length < G.h) {
    const m = makeTruck(0x2f6fd6); const c = makeCar(TYPES[helpers.length % TYPES.length], PAINTS[(helpers.length * 5 + 3) % PAINTS.length]);
    c.position.set(-6.3, 1.1, 0); c.rotation.z = .16; m.add(c);
    const a = newAgent(m, true); a.timer = HELP_T * (.3 + Math.random() * .7); helpers.push(a);
  }
}
function stepAgents(dt) {
  for (const a of traffic) {
    const [px, pz] = lanePos(a.from, a.to, a.tt);
    const hx = Math.cos(a.h), hz = Math.sin(a.h);
    // obstacle devant ?
    let block = false;
    const look = (ox, oz, r) => { const dx = ox - a.x, dz = oz - a.z; const f = dx * hx + dz * hz, s = Math.abs(-dx * hz + dz * hx); return f > 0 && f < r && s < 2.6; };
    if (look(PL.x, PL.z, 10)) block = true;
    if (!block) for (const b of traffic) if (b !== a && look(b.x, b.z, 8.5)) { block = true; break; }
    const target = block ? 0 : a.cruise;
    a.v += clamp(target - a.v, -30 * dt, 8 * dt);
    if (block && a.v < 1 && look(PL.x, PL.z, 10)) { a.honk += dt; if (a.honk > 2.5) { a.honk = -4 - Math.random() * 4; if (Math.hypot(PL.x - a.x, PL.z - a.z) < 30) SFX.beep(); } } else a.honk = Math.min(a.honk, 0);
    a.tt += a.v * dt / PITCH;
    if (a.tt >= 1) {
      const cur = a.to; let nb = neighbors(...cur).filter(n => !(n[0] === a.from[0] && n[1] === a.from[1]));
      const straight = nb.find(n => n[0] - cur[0] === cur[0] - a.from[0] && n[1] - cur[1] === cur[1] - a.from[1]);
      a.from = cur; a.to = straight && Math.random() < .5 ? straight : nb[Math.floor(Math.random() * nb.length)]; a.tt -= 1;
    }
    const [nx, nz, nh] = lanePos(a.from, a.to, a.tt);
    if (!a.init) { a.x = nx; a.z = nz; a.h = nh; a.init = true; }
    const k = 1 - Math.exp(-6 * dt);
    a.x = lerp(a.x, nx, k); a.z = lerp(a.z, nz, k); a.h += angDiff(a.h, nh) * k;
    a.mesh.position.set(a.x, 0, a.z); a.mesh.rotation.y = -a.h;
    spinWheels(a.mesh, a.v * dt);
    if (a.helper) { a.timer -= dt; if (a.timer <= 0) { a.timer = HELP_T; helperDeliver(); } }
  }
}
function spinWheels(m, d) { const u = m.userData; if (!u.wheels) return; u.wheels.forEach(w => w.rotation.z -= d / u.r); }

/* ---------- Voitures en panne ---------- */
const broken = [];
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false });
const ringGoldMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false });
const hazardMat = new THREE.MeshStandardMaterial({ color: 0xff9a1a, emissive: 0xff8000, emissiveIntensity: 0 });
const smokeMat = new THREE.MeshStandardMaterial({ color: 0x666a70, transparent: true, opacity: .5, roughness: 1, depthWrite: false });
const smokeGeo = new THREE.SphereGeometry(.5, 8, 6);
function markerTex(job, vip, val) {
  return canvasTex(256, 128, (c) => {
    c.fillStyle = vip ? 'rgba(120,80,0,.95)' : 'rgba(18,22,28,.92)'; c.beginPath(); c.roundRect(6, 6, 244, 100, 22); c.fill();
    c.strokeStyle = vip ? '#ffe066' : '#ffc400'; c.lineWidth = 5; c.stroke();
    c.beginPath(); c.moveTo(108, 104); c.lineTo(128, 124); c.lineTo(148, 104); c.fillStyle = vip ? '#ffe066' : '#ffc400'; c.fill();
    c.font = '54px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif'; c.textBaseline = 'middle'; c.fillText(ICON[job], 18, 58);
    c.fillStyle = '#fff'; c.font = 'bold 38px system-ui,sans-serif'; c.fillText(fmt(val), 88, 58);
  });
}
function roadSpot() {
  for (let tries = 0; tries < 60; tries++) {
    const i = Math.floor(Math.random() * (N + 1)), j = Math.floor(Math.random() * (N + 1)), nb = neighbors(i, j), to = nb[Math.floor(Math.random() * nb.length)];
    const tt = .25 + Math.random() * .5, [ax, az] = nodePos(i, j), [bx, bz] = nodePos(...to), dx = Math.sign(bx - ax), dz = Math.sign(bz - az), side = Math.random() < .5 ? 1 : -1;
    const x = lerp(ax, bx, tt) - dz * 5.4 * side, z = lerp(az, bz, tt) + dx * 5.4 * side;
    if (Math.hypot(x - PL.x, z - PL.z) < 45) continue;
    if (Math.hypot(x - (GX0 + GX1) / 2, z - (GZ0 + GZ1) / 2) < 55) continue;
    if (broken.some(b => Math.hypot(b.x - x, b.z - z) < 25)) continue;
    return { x, z, h: Math.atan2(dz, dx) + (side < 0 ? Math.PI : 0) };
  }
  return null;
}
function spawnBroken() {
  const s = roadSpot(); if (!s) return;
  const job = pickJob(), vip = Math.random() < .07;
  const dist = Math.hypot(s.x - (GX0 + GX1) / 2, s.z - (GZ0 + GZ1) / 2);
  const tip = Math.round(stVal(job, G.st[job]) * (.15 + dist / 500) * (vip ? 5 : 1));
  const type = vip ? 'sport' : TYPES[Math.floor(Math.random() * TYPES.length)];
  const mesh = makeCar(type, vip ? 0xd4a017 : PAINTS[Math.floor(Math.random() * PAINTS.length)]);
  mesh.position.set(s.x, 0, s.z); mesh.rotation.y = -s.h; scene.add(mesh);
  const hz = []; [-1, 1].forEach(sd => { const h = new THREE.Mesh(geo('hz', () => new THREE.BoxGeometry(.14, .16, .3)), hazardMat); h.position.set(CARTYPES[type].L / 2 + .02, .9, sd * .75); mesh.add(h); hz.push(h); });
  const ring = new THREE.Mesh(geo('ring', () => new THREE.RingGeometry(4.2, 4.8, 40).rotateX(-Math.PI / 2)), vip ? ringGoldMat : ringMat); ring.position.set(s.x, .08, s.z); scene.add(ring);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerTex(job, vip, tip), depthTest: false, transparent: true })); sp.scale.set(7, 3.5, 1); sp.position.set(s.x, 6.5, s.z); sp.renderOrder = 10; scene.add(sp);
  broken.push({ x: s.x, z: s.z, h: s.h, mesh, ring, sp, job, vip, tip, smoke: [], st: 0 });
}
function removeBrokenMarkers(b) { scene.remove(b.ring); scene.remove(b.sp); b.sp.material.map.dispose(); b.sp.material.dispose(); b.smoke.forEach(s => scene.remove(s)); b.smoke = []; }

/* ---------- Atelier : file et traitement ---------- */
const moving = []; // voitures animées {mesh, from, to, t, d, done}
function tween(mesh, x, z, h, d, done) { moving.push({ mesh, fx: mesh.position.x, fz: mesh.position.z, fh: -mesh.rotation.y, x, z, h, t: 0, d, done }); }
const waiting = []; // {mesh, job, tip, spot}
function canAccept() { return SPOTS.some(s => !s.car) || bays.some(b => G.st[b.i] && !b.car && !waiting.some(w => w.job === b.i)); }
function acceptCar(mesh, job, tip, vip) {
  mesh.position.y = 0;
  const bay = bays.find(b => b.i === job && G.st[job] && !b.car);
  if (bay && !waiting.some(w => w.job === job)) { bay.car = { mesh, tip, vip }; bay.p = 0; tween(mesh, bay.x, GFRONT + 2.8, -Math.PI / 2, 1.2); return true; }
  const spot = SPOTS.find(s => !s.car); if (!spot) return false;
  const w = { mesh, job, tip, vip, spot }; spot.car = w; waiting.push(w); tween(mesh, spot.x, spot.z, spot.h, 1.2); return true;
}
function helperDeliver() {
  if (!canAccept()) return;
  const job = pickJob(); const mesh = makeCar(TYPES[Math.floor(Math.random() * TYPES.length)], PAINTS[Math.floor(Math.random() * PAINTS.length)]);
  mesh.position.set((GX0 + GX1) / 2, 0, GZ1 + 6); mesh.rotation.y = Math.PI / 2; scene.add(mesh);
  acceptCar(mesh, job, Math.round(stVal(job, G.st[job]) * .2), false);
}
function stepGarage(dt) {
  for (let k = moving.length - 1; k >= 0; k--) {
    const m = moving[k]; m.t += dt / m.d; const e = m.t >= 1 ? 1 : 1 - Math.pow(1 - m.t, 3);
    m.mesh.position.x = lerp(m.fx, m.x, e); m.mesh.position.z = lerp(m.fz, m.z, e); m.mesh.rotation.y = -(m.fh + angDiff(m.fh, m.h) * e);
    spinWheels(m.mesh, dt * 4);
    if (m.t >= 1) { moving.splice(k, 1); m.done && m.done(); }
  }
  bays.forEach(b => {
    const L = G.st[b.i];
    b.shutter.position.y = lerp(b.shutter.position.y, L ? 5.6 : 2.5, .05); b.shutter.scale.y = lerp(b.shutter.scale.y, L ? .25 : 1, .05);
    drawBayLabel(b);
    if (!L) { b.bar.visible = b.barBg.visible = false; return; }
    b.barBg.visible = true;
    if (!b.car) {
      const wi = waiting.findIndex(w => w.job === b.i);
      if (wi >= 0) { const w = waiting.splice(wi, 1)[0]; w.spot.car = null; b.car = { mesh: w.mesh, tip: w.tip, vip: w.vip }; b.p = 0; tween(w.mesh, b.x, GFRONT + 2.8, -Math.PI / 2, 1.4); }
      b.bar.visible = false; return;
    }
    const T = stTime(b.i, L); b.p += dt; b.bar.visible = true;
    const f = clamp(b.p / T, 0, 1); b.bar.scale.x = Math.max(.001, f); b.bar.position.x = b.x - 2.5 + 2.5 * f;
    if (b.p >= T) finishBay(b, 1);
  });
}
function finishBay(b, mult) {
  const L = G.st[b.i];
  const val = (stVal(b.i, L) * (b.car.vip ? 5 : 1) + b.car.tip) * boost() * mult;
  earn(val, new THREE.Vector3(b.x, 7, GFRONT + 3)); G.cars++;
  const mesh = b.car.mesh; b.car = null; b.p = 0;
  if (b.i === 4) mesh.traverse(o => { if (o.material && o.material.clearcoat !== undefined) o.material = paint(PAINTS[Math.floor(Math.random() * PAINTS.length)]); });
  tween(mesh, b.x, GFRONT + 11, -Math.PI / 2, 1.1, () => tween(mesh, (GX0 + GX1) / 2, GZ1 + 6, Math.PI / 2, 1.6, () => scene.remove(mesh)));
}

/* ---------- Mode atelier : réparer soi-même ---------- */
let mode = 'drive', selBay = 0;
const REP = { car: null, bay: -1, targets: [] }, sparks = [];
const REPICON = ['🫧', '🔩', '🛢️', '🔨', '🎨', '⚙️', '🔌', '✨'], REPCOL = [0x8fd3ff, 0xc8ccd2, 0x222222, 0xffb300, 0xff4fa3, 0xa855f7, 0x22d3ee, 0xffe066];
const repTex = REPICON.map(e => canvasTex(128, 128, c => { c.fillStyle = 'rgba(255,186,0,.96)'; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.stroke(); c.font = '66px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, 64, 70); }));
const sparkGeo = new THREE.SphereGeometry(.09, 6, 4);
function clearTargets() { REP.targets.forEach(s => { scene.remove(s); s.material.dispose(); }); REP.targets = []; REP.car = null; REP.bay = -1; }
function buildTargets(b) {
  clearTargets(); REP.car = b.car; REP.bay = b.i;
  const cz = GFRONT + 2.8, pts = [];
  if (b.i === 1) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => pts.push([b.x + sx * 1.3, .5, cz + sz * 1.75, 2]));
  else {
    const n = 4 + Math.floor(b.i / 2); let tries = 0;
    while (pts.length < n && tries++ < 300) {
      const p = b.i === 2 ? [b.x + (Math.random() < .5 ? -1 : 1) * (1.5 + Math.random() * .5), .45, cz + (Math.random() - .5) * 4.2, 1] : [b.x + (Math.random() - .5) * 2.1, 1.05 + Math.random() * .75, cz + (Math.random() - .5) * 4.4, b.i === 3 || b.i === 7 ? 2 : 1];
      if (pts.every(q => Math.hypot(q[0] - p[0], q[2] - p[2]) > 1.15)) pts.push(p);
    }
  }
  pts.forEach(([x, y, z, hp], k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: repTex[b.i], depthTest: false, transparent: true })); s.position.set(x, y + .35, z); s.scale.setScalar(.01); s.renderOrder = 20; s.userData = { hp, born: k * .1, punch: 0, ph: Math.random() * 6 }; scene.add(s); REP.targets.push(s); });
}
const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
function shopTap(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(REP.targets)[0]; if (!hit) return;
  const s = hit.object, b = bays[REP.bay]; s.userData.hp--; s.userData.punch = .45;
  for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: REPCOL[b.i] })); m.position.copy(s.position); m.userData.v = new THREE.Vector3((Math.random() - .5) * 6, Math.random() * 5, (Math.random() - .5) * 6); m.userData.t = .6; scene.add(m); sparks.push(m); }
  tn(500 + Math.random() * 300, .07, 'square', .07);
  if (s.userData.hp <= 0) {
    scene.remove(s); s.material.dispose(); REP.targets.splice(REP.targets.indexOf(s), 1); tn(880, .1, 'triangle', .1, .03);
    if (!REP.targets.length && b && b.car && b.car === REP.car) { finishBay(b, 1.5); toast(t('repDone')); SFX.big(); P.happy(); REP.car = null; }
  }
}
function stepShop(dt) {
  for (let k = sparks.length - 1; k >= 0; k--) { const m = sparks[k]; m.userData.t -= dt; m.userData.v.y -= 12 * dt; m.position.addScaledVector(m.userData.v, dt); if (m.userData.t <= 0) { scene.remove(m); m.material.dispose(); sparks.splice(k, 1); } }
  if (mode !== 'shop') { if (REP.targets.length) clearTargets(); return; }
  let b = bays[selBay];
  if (!G.st[selBay] || (!b.car && bays.some(x => x.car))) { const nb = bays.find(x => x.car && G.st[x.i]); if (nb && nb.i !== selBay) { selBay = nb.i; b = nb; } }
  const settled = b.car && !moving.some(m => m.mesh === b.car.mesh);
  if (settled && REP.car !== b.car) buildTargets(b);
  if (!b.car && REP.targets.length) clearTargets();
  const tm = performance.now() / 1000;
  REP.targets.forEach(s => { const u = s.userData; u.born -= dt; u.punch = Math.max(0, u.punch - dt * 2); const g = u.born > 0 ? .01 : Math.min(1, -u.born * 5); s.scale.setScalar(Math.max(.01, g * (.9 + .07 * Math.sin(tm * 5 + u.ph)) - u.punch * .5)); });
}
function setMode(m) {
  mode = m; joy.id = null; joy.x = joy.y = 0; $('joy').hidden = true;
  if (m === 'shop') { const nb = bays.find(x => x.car && G.st[x.i]); selBay = nb ? nb.i : 0; if (!nb) toast(t('noCar')); }
  shopKey = ''; hud();
}
let shopKey = '';

/* ---------- Argent ---------- */
const pops = [];
function earn(v, pos) {
  G.m += v; G.tot += v; SFX.coin();
  if (pos) { const el = document.createElement('div'); el.className = 'pop'; el.textContent = '+' + fmt(v); document.body.appendChild(el); pops.push({ el, pos: pos.clone(), t: 0 }); }
}

/* ---------- Entrées ---------- */
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true; ai();
  if (e.code === 'KeyH') horn();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && e.target === document.body) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
const joyEl = $('joy'), knob = $('knob');
canvas.addEventListener('pointerdown', e => { ai(); if (mode === 'shop') { shopTap(e); return; } if (joy.id !== null) return; joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; joyEl.style.left = e.clientX + 'px'; joyEl.style.top = e.clientY + 'px'; joyEl.hidden = false; knob.style.transform = 'translate(-50%,-50%)'; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (e.pointerId !== joy.id) return; let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), m = 55; if (d > m) { dx *= m / d; dy *= m / d; } joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`; });
const joyEnd = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; joyEl.hidden = true; };
canvas.addEventListener('pointerup', joyEnd); canvas.addEventListener('pointercancel', joyEnd);
function inputVec() {
  let x = joy.x, z = joy.y;
  if (keys.ArrowLeft || keys.KeyA || keys.KeyQ) x -= 1; if (keys.ArrowRight || keys.KeyD) x += 1;
  if (keys.ArrowUp || keys.KeyW || keys.KeyZ) z -= 1; if (keys.ArrowDown || keys.KeyS) z += 1;
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; }
  return [x, z, Math.min(1, m)];
}
let hornT = 0;
function horn() { if (hornT > 0) return; hornT = .5; ai(); SFX.horn(); }

/* ---------- Physique du joueur ---------- */
function stepPlayer(dt) {
  const [ix, iz, im] = mode === 'shop' ? [0, 0, 0] : inputVec();
  const ms = maxSpeed();
  let desired = 0;
  if (im > .15) {
    const th = Math.atan2(iz, ix), d = angDiff(PL.h, th);
    const rate = 2.6 * (.45 + .55 * Math.min(1, Math.abs(PL.v) / 8));
    const turn = clamp(d, -rate * dt, rate * dt); PL.h += turn; PL.steer = lerp(PL.steer, clamp(d, -.6, .6), .2);
    desired = ms * im * Math.max(.35, Math.cos(d) * .5 + .5);
  } else PL.steer = lerp(PL.steer, 0, .2);
  if (PL.stun > 0) { PL.stun -= dt; desired = 0; }
  PL.v += clamp(desired - PL.v, -32 * dt, (desired > PL.v ? 22 : 32) * dt);
  const c = Math.cos(PL.h), s = Math.sin(PL.h);
  const A = { x: PL.x + c * PL.v * dt, z: PL.z + s * PL.v * dt, c, s, hl: 4.3, hw: 1.45 };
  let hitN = null, hitD = 0, hitO = null;
  const resolve = (B, o) => { const r = sat(A, B); if (!r) return; A.x -= r.nx * r.d; A.z -= r.nz * r.d; if (!hitN || r.d > hitD) { hitN = [r.nx, r.nz]; hitD = r.d; hitO = o; } };
  const obs = obstacles();
  for (let pass = 0; pass < 2; pass++) {
    for (const [x0, z0, x1, z1] of solids) { const hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, cx = x0 + hx, cz = z0 + hz; if (Math.abs(cx - A.x) < hx + 5 && Math.abs(cz - A.z) < hz + 5) resolve({ x: cx, z: cz, c: 1, s: 0, hl: hx, hw: hz }, null); }
    for (const o of obs) if (Math.abs(o.x - A.x) < 13 && Math.abs(o.z - A.z) < 13) resolve(o, o);
  }
  let nx = clamp(A.x, -RW / 2 + 2, SIZE + RW / 2 - 2), nz = clamp(A.z, -RW / 2 + 2, SIZE + RW / 2 - 2);
  if (hitN) {
    const into = c * hitN[0] + s * hitN[1], impact = PL.v * into;
    if (impact > 7) crash(impact, hitO, nx + hitN[0] * 3, nz + hitN[1] * 3);
    else if (impact > 0) PL.v *= 1 - .9 * Math.min(1, Math.abs(into));
  }
  PL.x = nx; PL.z = nz;
  PL.y = lerp(PL.y || 0, groundY(PL.x, PL.z), .35);
  truck.position.set(PL.x, PL.y, PL.z); truck.rotation.y = -PL.h;
  truck.userData.body.rotation.x = lerp(truck.userData.body.rotation.x, -PL.steer * Math.min(1, PL.v / ms) * .06, .15);
  spinWheels(truck, PL.v * dt);
  truck.userData.wheels.slice(0, 2).forEach(w => w.rotation.y = -PL.steer * .8);
  if (eng) { eng.o.frequency.value = 38 + Math.abs(PL.v) * 3.2; eng.g.gain.value = .02 + Math.min(.05, Math.abs(PL.v) / 600); }
  // remorque
  if (PL.tow) {
    const m = PL.tow.mesh, bx = PL.x - Math.cos(PL.h) * 6.6, bz = PL.z - Math.sin(PL.h) * 6.6;
    m.position.set(bx, .9 + groundY(bx, bz), bz); m.rotation.set(0, -PL.h, 0); m.rotateZ(.14); spinWheels(m, PL.v * dt);
  }
  // accrocher une voiture
  if (!PL.tow) for (let k = 0; k < broken.length; k++) {
    const b = broken[k]; if (Math.hypot(b.x - PL.x, b.z - PL.z) < 9.5 && Math.abs(PL.v) < 12) {
      broken.splice(k, 1); removeBrokenMarkers(b); b.mesh.children.filter(c => c.material === hazardMat).forEach(c => b.mesh.remove(c));
      PL.tow = b; SFX.hook(); toast(b.vip ? t('vip') : t('hooked')); if (G.tut === 0) G.tut = 1; break;
    }
  }
  // déposer au garage
  if (PL.tow && PL.x > GX0 && PL.x < GX1 && PL.z > GFRONT + 3 && PL.z < GZ1 + 2) {
    if (canAccept()) {
      const b = PL.tow; PL.tow = null;
      b.mesh.rotation.set(0, -PL.h, 0); acceptCar(b.mesh, b.job, b.tip, b.vip); SFX.drop(); toast(t('delivered', { s: TX[lang].st[b.job] }));
      if (G.tut === 1) { G.tut = 2; setTimeout(() => toast(t('tipShop')), 2400); } P.happy();
    } else if (!fullWarn) { fullWarn = 3; toast(t('full')); SFX.no(); }
  }
}
let fullWarn = 0, shake = 0, crashCd = 0;
// collisions : boîtes orientées (axes séparateurs)
function sat(A, B) {
  const dx = B.x - A.x, dz = B.z - A.z; let best = 1e9, nx = 0, nz = 0;
  for (const [ax, az] of [[A.c, A.s], [-A.s, A.c], [B.c, B.s], [-B.s, B.c]]) {
    const rA = A.hl * Math.abs(A.c * ax + A.s * az) + A.hw * Math.abs(-A.s * ax + A.c * az);
    const rB = B.hl * Math.abs(B.c * ax + B.s * az) + B.hw * Math.abs(-B.s * ax + B.c * az);
    const dist = dx * ax + dz * az, ov = rA + rB - Math.abs(dist);
    if (ov <= 0) return null;
    if (ov < best) { best = ov; const sg = dist < 0 ? -1 : 1; nx = ax * sg; nz = az * sg; }
  }
  return { d: best, nx, nz };
}
function carBox(mesh, h, x, z) { const u = mesh.userData; return { x, z, c: Math.cos(h), s: Math.sin(h), hl: u.L * .56, hw: u.W * .56 }; }
function obstacles() {
  const o = [];
  for (const a of traffic) {
    if (a.helper) { const c = Math.cos(a.h), s = Math.sin(a.h); o.push({ x: a.x - c * 2.65, z: a.z - s * 2.65, c, s, hl: 6.25, hw: 1.3, agent: a }); }
    else { const b = carBox(a.mesh, a.h, a.x, a.z); b.agent = a; o.push(b); }
  }
  for (const b of broken) o.push(carBox(b.mesh, b.h, b.x, b.z));
  const lot = m => { if (!moving.some(t => t.mesh === m)) o.push(carBox(m, -m.rotation.y, m.position.x, m.position.z)); };
  waiting.forEach(w => lot(w.mesh)); bays.forEach(b => b.car && lot(b.car.mesh));
  return o;
}
function crash(impact, o, px, pz) {
  PL.v = -Math.min(5, impact * .22); PL.stun = .6; shake = Math.min(.7, .2 + impact / 50);
  if (crashCd > 0) return; crashCd = .4;
  SFX.crash();
  for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: k % 3 ? 0xffb020 : 0xffffff })); m.position.set(px, 1.2 + Math.random(), pz); m.userData.v = new THREE.Vector3((Math.random() - .5) * 14, 3 + Math.random() * 6, (Math.random() - .5) * 14); m.userData.t = .5 + Math.random() * .3; scene.add(m); sparks.push(m); }
  if (o && o.agent) { o.agent.v = 0; setTimeout(() => SFX.horn(), 350); }
  if (impact > 14) { const el = document.createElement('div'); el.className = 'pop'; el.textContent = '💥'; el.style.fontSize = '44px'; document.body.appendChild(el); pops.push({ el, pos: new THREE.Vector3(px, 3, pz), t: 0 }); }
}

/* ---------- Guide (flèche) ---------- */
const arrow = new THREE.Group();
{
  const s = new THREE.Shape(); s.moveTo(0, 1.6); s.lineTo(1.2, 0); s.lineTo(.45, 0); s.lineTo(.45, -1.3); s.lineTo(-.45, -1.3); s.lineTo(-.45, 0); s.lineTo(-1.2, 0); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xffc400, emissive: 0xff9900, emissiveIntensity: .6 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.PI / 2; arrow.add(m); scene.add(arrow);
}
function target() {
  if (PL.tow) return [(GX0 + GX1) / 2, GFRONT + 14];
  let best = null, bd = 1e9; for (const b of broken) { const d = Math.hypot(b.x - PL.x, b.z - PL.z); if (d < bd) { bd = d; best = b; } }
  return best ? [best.x, best.z] : null;
}

/* ---------- Jour / nuit ---------- */
const DAY = 300; let tod = .3; // 0..1, 0.25 = midi
const skyDay = new THREE.Color(0x9fd3f0), skyDusk = new THREE.Color(0xf0a070), skyNight = new THREE.Color(0x0b1328), tmpC = new THREE.Color();
let night = 0;
function stepSky(dt) {
  tod = (tod + dt / DAY) % 1;
  const ang = tod * Math.PI * 2, el = Math.sin(ang); // >0 jour
  const day = clamp(el * 2.2 + .2, 0, 1); night = 1 - clamp(el * 3 + .5, 0, 1);
  const dusk = clamp(1 - Math.abs(el) * 4, 0, 1);
  tmpC.copy(skyNight).lerp(skyDay, day).lerp(skyDusk, dusk * .55);
  scene.background = tmpC.clone(); scene.fog.color.copy(tmpC);
  sun.intensity = .2 + 2.1 * day; sun.color.setHSL(day > .05 ? .09 : .62, day > .05 ? .6 * dusk + .2 : .5, .75 + .2 * day); sun.intensity = day > .05 ? sun.intensity : .35;
  hemi.intensity = .12 + .4 * day; scene.environmentIntensity = .07 + .28 * day; hemi.color.setHSL(.58, .5, .5 + .35 * day);
  renderer.toneMappingExposure = .8 + .2 * day;
  const sx = Math.cos(ang) * 80, sy = 60 + Math.max(0, el) * 60, sz = 50;
  sun.position.set(PL.x + sx, sy, PL.z + sz); sun.target.position.set(PL.x, 0, PL.z);
  FACADES.forEach(f => f.emissiveIntensity = night * 1.4);
  bulbMat.emissiveIntensity = night * 3; headMat.emissiveIntensity = .3 + night * 2.5; tailMat.emissiveIntensity = .3 + night * 1.5;
  headlight.intensity = night * 300; garageSignMat.emissiveIntensity = .25 + night * 1.6;
  bays.forEach(b => { b.hole.material.emissiveIntensity = G.st[b.i] ? .05 + night * .5 : 0; b.label.material.emissiveIntensity = .35 + night * .8; });
}

/* ---------- Caméra ---------- */
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camTP = new THREE.Vector3(), camTL = new THREE.Vector3(); let camInit = false;
function stepCamera(dt) {
  const asp = innerWidth / innerHeight, far = asp < 1 ? 1.45 : 1;
  if (mode === 'shop') {
    const bx = bays[selBay] ? bays[selBay].x : (GX0 + GX1) / 2, port = asp < 1;
    camTP.set(bx, port ? 10.5 : 10, GFRONT + (port ? 14.5 : 17)); camTL.set(bx, port ? .6 : .8, GFRONT + (port ? 3.6 : 3.4));
  } else {
    const lead = Math.min(1, Math.abs(PL.v) / 25) * 12, zoom = far * (1 + Math.min(1, Math.abs(PL.v) / 40) * .18);
    const lx = PL.x + Math.cos(PL.h) * lead, lz = PL.z + Math.sin(PL.h) * lead;
    camTL.set(lx, 0, lz); camTP.set(lx, 58 * zoom, lz + 50 * zoom);
  }
  if (!camInit) { camInit = true; camPos.copy(camTP); camLook.copy(camTL); }
  const k = 1 - Math.exp(-(mode === 'shop' ? 6 : 4) * dt);
  camLook.lerp(camTL, k); camPos.lerp(camTP, k);
  camera.position.copy(camPos);
  if (shake > 0) { shake -= dt; camera.position.x += (Math.random() - .5) * shake * 2; camera.position.y += (Math.random() - .5) * shake * 2; }
  camera.lookAt(camLook);
  // immeubles qui cachent la dépanneuse : transparents
  ray.origin.copy(camera.position); if (mode === 'shop') rayT.copy(camLook); else rayT.set(PL.x, 2, PL.z); ray.direction.copy(rayT).sub(ray.origin); const len = ray.direction.length(); ray.direction.normalize();
  for (const b of buildings) {
    const bx = b.userData.box, d = ray.intersectBox(bx, hitP) ? hitP.distanceTo(ray.origin) : 1e9;
    const occ = d < len || bx.containsPoint(ray.origin);
    if (occ !== !!b.userData.occ) { b.userData.occ = occ; b.material = occ ? b.userData.ghost : b.userData.mats; b.castShadow = true; b.userData.extra.forEach(e => e.visible = !occ); }
  }
}
const ray = new THREE.Ray(), rayT = new THREE.Vector3(), hitP = new THREE.Vector3();

/* ---------- Mini-carte ---------- */
const mm = $('mm'), mc = mm.getContext('2d');
function drawMinimap() {
  const S = mm.width, sc = S / (SIZE + RW), o = RW / 2;
  mc.fillStyle = '#4b5059'; mc.fillRect(0, 0, S, S);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    mc.fillStyle = i === GI && j === GJ ? '#ff8a1f' : parks.has(i + ',' + j) ? '#4f7a36' : '#272b31';
    mc.fillRect((i * PITCH + RW / 2 + o) * sc, (j * PITCH + RW / 2 + o) * sc, B * sc, B * sc);
  }
  mc.font = `${S * .09}px sans-serif`; mc.textAlign = 'center'; mc.textBaseline = 'middle'; mc.fillStyle = '#fff'; mc.fillText('G', ((GX0 + GX1) / 2 + o) * sc, ((GZ0 + GZ1) / 2 + o) * sc);
  helpers.forEach(a => { mc.fillStyle = '#5aa0ff'; mc.beginPath(); mc.arc((a.x + o) * sc, (a.z + o) * sc, S * .018, 0, 7); mc.fill(); });
  const blink = performance.now() % 800 < 500;
  broken.forEach(b => { mc.fillStyle = b.vip ? '#ffe066' : '#ff4d4d'; mc.beginPath(); mc.arc((b.x + o) * sc, (b.z + o) * sc, S * (blink ? .03 : .024), 0, 7); mc.fill(); });
  mc.save(); mc.translate((PL.x + o) * sc, (PL.z + o) * sc); mc.rotate(PL.h); mc.fillStyle = '#fff'; mc.strokeStyle = '#000'; mc.lineWidth = 1.5;
  mc.beginPath(); mc.moveTo(S * .05, 0); mc.lineTo(-S * .03, S * .03); mc.lineTo(-S * .03, -S * .03); mc.closePath(); mc.fill(); mc.stroke(); mc.restore();
}

/* ================= Interface ================= */
function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); }
let tab = 0;
function rowHTML(icon, name, sub, btn, dis, id, extra) { return `<div class="row${extra || ''}"><div class="ic">${icon}</div><div class="tx"><b>${name}</b><span>${sub}</span></div><button class="buy" data-a="${id}" ${dis ? 'disabled' : ''}>${btn}</button></div>`; }
function panelHTML() {
  let h = '';
  if (tab === 0) {
    let shownLocked = false;
    ST.forEach((s, i) => {
      const L = G.st[i];
      if (L) {
        const nx = MILES.find(m => m > L);
        h += rowHTML(ICON[i], TX[lang].st[i] + ' <em>' + t('lvl', { n: L }) + '</em>', t('perCar', { v: fmt(stVal(i, L)), t: secs(stTime(i, L)) }) + (nx ? ' · x2 → ' + nx : ''), t('up') + '<small>' + fmt(stCost(i, L)) + '</small>', G.m < stCost(i, L), 'u' + i);
      } else if (!shownLocked) { shownLocked = true; h += rowHTML(ICON[i], TX[lang].st[i], t('perCar', { v: fmt(stVal(i, 1)), t: secs(stTime(i, 1)) }), t('open') + '<small>' + fmt(s.u) + '</small>', G.m < s.u, 'o' + i, ' new'); }
      else h += `<div class="row lock"><div class="ic">🔒</div><div class="tx"><b>${TX[lang].st[i]}</b><span>${t('locked')}</span></div></div>`;
    });
  } else if (tab === 1) {
    h += `<p class="pp">${t('helpersP', { s: HELP_T })}</p>`;
    const c = HELP_COST[G.h];
    h += rowHTML('🚛', t('helpers') + ' <em>' + G.h + '/' + HELP_COST.length + '</em>', '≈ ' + t('perMin', { v: fmt(G.h * avgJobValue() * 60 / HELP_T) }), c ? t('hire') + '<small>' + fmt(c) + '</small>' : t('max'), !c || G.m < c, 'h');
  } else {
    const ce = ENG_COST[G.eng], cc = CLI_COST[G.cli];
    h += rowHTML('🏎️', t('engine') + ' <em>' + t('lvl', { n: G.eng + 1 }) + '</em>', t('engineP', { v: Math.round(maxSpeed() * 3.6) }), ce ? t('up') + '<small>' + fmt(ce) + '</small>' : t('max'), !ce || G.m < ce, 'e');
    h += rowHTML('📞', t('clients') + ' <em>' + t('lvl', { n: G.cli + 1 }) + '</em>', t('clientsP', { n: maxBroken() }), cc ? t('up') + '<small>' + fmt(cc) + '</small>' : t('max'), !cc || G.m < cc, 'c');
  }
  return h;
}
let panelKey = '';
function renderPanel(force) {
  if ($('panel').hidden) return;
  const html = panelHTML(); if (!force && html === panelKey) return; panelKey = html;
  $('plist').innerHTML = html;
  ['tab0', 'tab1', 'tab2'].forEach((id, k) => $(id).setAttribute('aria-selected', k === tab));
}
$('plist').addEventListener('click', e => {
  const b = e.target.closest('.buy'); if (!b || b.disabled) return; const a = b.dataset.a; ai();
  if (a[0] === 'u') { const i = +a.slice(1), c = stCost(i, G.st[i]); if (G.m >= c) { G.m -= c; G.st[i]++; SFX.big(); if (MILES.includes(G.st[i])) toast('🎉 ' + TX[lang].st[i] + ' x2 !'); } }
  else if (a[0] === 'o') { const i = +a.slice(1); if (G.m >= ST[i].u) { G.m -= ST[i].u; G.st[i] = 1; SFX.big(); P.happy(); toast(t('unlocked', { s: TX[lang].st[i] })); maybeAd(); } }
  else if (a === 'h') { const c = HELP_COST[G.h]; if (c && G.m >= c) { G.m -= c; G.h++; syncHelpers(); SFX.big(); P.happy(); } }
  else if (a === 'e') { const c = ENG_COST[G.eng]; if (c && G.m >= c) { G.m -= c; G.eng++; SFX.big(); } }
  else if (a === 'c') { const c = CLI_COST[G.cli]; if (c && G.m >= c) { G.m -= c; G.cli++; SFX.big(); } }
  save(); renderPanel(true); hud();
});
let lastAd = Date.now();
async function maybeAd() { if (P.kind === 'none' || Date.now() - lastAd < 180000) return; lastAd = Date.now(); P.stop(); await P.midgame(); P.start(); }
['tab0', 'tab1', 'tab2'].forEach((id, k) => $(id).addEventListener('click', () => { tab = k; renderPanel(true); }));
$('bGarage').addEventListener('click', () => { ai(); $('panel').hidden = !$('panel').hidden; if (G.tut === 2) { G.tut = 3; save(); } renderPanel(true); });
$('pClose').addEventListener('click', () => { $('panel').hidden = true; });
$('bHorn').addEventListener('click', horn);
$('bMode').addEventListener('click', () => { ai(); setMode(mode === 'shop' ? 'drive' : 'shop'); });
$('shopBar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; selBay = +b.dataset.b; clearTargets(); shopKey = ''; hud(); });
function hud() {
  $('money').textContent = fmt(G.m);
  $('tow').textContent = PL.tow ? t('towing', { s: ICON[PL.tow.job] + ' ' + TX[lang].st[PL.tow.job], v: fmt(stVal(PL.tow.job, G.st[PL.tow.job]) * (PL.tow.vip ? 5 : 1) + PL.tow.tip) }) : '';
  $('tow').hidden = !PL.tow;
  const tb = $('turbo'), now = Date.now();
  if (G.turbo > now) { tb.className = 'tb on'; tb.disabled = false; tb.textContent = '⚡ ' + t('turboOn', { s: Math.ceil((G.turbo - now) / 1000) + ' s' }); }
  else if (G.turboCd > now && P.kind === 'none') { tb.className = 'tb'; tb.disabled = true; tb.textContent = '⚡ ' + Math.ceil((G.turboCd - now) / 1000) + ' s'; }
  else { tb.className = 'tb'; tb.disabled = false; tb.textContent = '⚡ ' + (P.kind === 'none' ? t('turbo') : t('turboAd')); }
  const sb = bays[selBay];
  const hint = mode === 'shop' ? (sb && sb.car ? TX[lang].reps[selBay] : t('noCar')) : G.tut === 0 ? t('hint0') + (mobile ? '' : t('kb')) : G.tut === 1 ? t('hint1') : G.tut === 2 && G.m >= 15 ? t('hint2') : '';
  document.body.classList.toggle('shop', mode === 'shop');
  $('bModeI').textContent = mode === 'shop' ? '🚛' : '🔧'; $('bModeT').textContent = mode === 'shop' ? t('modeCity') : t('modeShop');
  const nCars = bays.filter(b => b.car).length; $('mdot').textContent = nCars; $('mdot').hidden = !nCars || mode === 'shop';
  if (mode === 'shop') {
    const key = lang + selBay + bays.map(b => G.st[b.i] ? (b.car ? Math.floor(b.p / stTime(b.i, G.st[b.i]) * 10) : 'x') : '-').join('');
    if (key !== shopKey) { shopKey = key; $('shopBar').innerHTML = bays.filter(b => G.st[b.i]).map(b => `<button data-b="${b.i}" class="${b.i === selBay ? 'sel' : ''}${b.car ? ' busy' : ''}">${ICON[b.i]} ${TX[lang].st[b.i]}<small>${b.car ? Math.min(99, Math.floor(b.p / stTime(b.i, G.st[b.i]) * 100)) + ' %' : t('free2')}</small></button>`).join(''); const sel = $('shopBar').querySelector('.sel'); if (sel && sel.scrollIntoView) sel.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  }
  $('hint').textContent = hint; $('hint').hidden = !hint;
  $('bGarage').classList.toggle('pulse', G.tut === 2 && G.m >= 15);
  const can = ST.some((s, i) => G.st[i] ? G.m >= stCost(i, G.st[i]) : (i === G.st.findIndex(l => !l) && G.m >= s.u));
  $('dot').hidden = !can;
  $('bGarageT').textContent = t('garage'); $('tab0').textContent = t('tabSt'); $('tab1').textContent = t('tabTeam'); $('tab2').textContent = t('tabTruck');
}
$('turbo').addEventListener('click', async () => {
  ai(); const now = Date.now(); if (G.turbo > now) return;
  if (P.kind === 'none') { if (G.turboCd > now) return; }
  else { P.stop(); const ok = await P.rewarded(); P.start(); if (!ok) return; }
  G.turbo = Date.now() + 180000; G.turboCd = Date.now() + 600000; SFX.big(); toast(t('turboMsg')); save(); hud();
});
function msg(ti, p, gain, a, b) {
  return new Promise(res => {
    $('mT').textContent = ti; $('mP').textContent = p; $('mG').textContent = gain || ''; $('mG').hidden = !gain;
    $('mA').textContent = a; $('mB').textContent = b || ''; $('mB').hidden = !b; $('mMsg').hidden = false;
    $('mA').onclick = () => { $('mMsg').hidden = true; res('a'); }; $('mB').onclick = () => { $('mMsg').hidden = true; res('b'); };
  });
}
async function offline() {
  const away = (Date.now() - (G.last || Date.now())) / 1000; if (away < 60 || !G.h) return;
  const sec = Math.min(away, 7200), g = G.h * avgJobValue() * sec / HELP_T * .8; if (g < 1) return;
  const ch = await msg(t('away'), t('awayP', { t: dur(sec) }), '+' + fmt(g), t('take'), P.kind !== 'none' ? t('double') : null);
  let k = 1; if (ch === 'b') { P.stop(); const ok = await P.rewarded(); P.start(); if (ok) k = 2; }
  G.m += g * k; G.tot += g * k; SFX.big(); save(); hud();
}
function optTexts() { $('oSnd').textContent = (snd ? '🔊 ' : '🔇 ') + t('sound'); $('oLang').textContent = lang === 'fr' ? '🇬🇧 English' : '🇫🇷 Français'; $('oClose').textContent = t('close'); $('oReset').textContent = t('reset'); $('oStats').textContent = t('stats', { t: fmt(G.tot), c: G.cars }); $('oCtl').textContent = t('ctl'); if ($('oLb')) $('oLb').textContent = t('lb'); }
$('bOpt').addEventListener('click', () => { optTexts(); $('mOpt').hidden = false; });
$('oClose').addEventListener('click', () => { $('mOpt').hidden = true; });
// Classement mondial : uniquement sur le site (pas sur les portails)
let LB = null;
if (!PORTAL) {
  const sc = document.createElement('script'); sc.src = '../lb/lb.js';
  sc.onload = () => { if (!window.SamLB || !SamLB.on) return; LB = SamLB; LB.setLang(lang); $('oLb').hidden = false; if (G.tot >= 1) LB.submit('garage', G.tot, { quiet: 1 }); };
  document.head.appendChild(sc);
  setInterval(() => { if (LB && G.tot >= 1) LB.submit('garage', G.tot, { quiet: 1 }); }, 60000);
}
if ($('oLb')) $('oLb').addEventListener('click', () => { if (!LB) return; LB.setLang(lang); LB.submit('garage', G.tot, { quiet: 1 }); $('mOpt').hidden = true; LB.open('garage'); });
$('oSnd').addEventListener('click', () => { snd = !snd; sv('snd', snd); ai(); vol(); optTexts(); });
$('oLang').addEventListener('click', () => { lang = lang === 'fr' ? 'en' : 'fr'; sv('lang', lang); document.documentElement.lang = lang; optTexts(); hud(); renderPanel(true); });
$('oReset').addEventListener('click', async () => { $('mOpt').hidden = true; const r = await msg(t('reset'), t('resetQ'), '', t('no'), t('yes')); if (r === 'b') { localStorage.removeItem('gt2-save'); location.reload(); } });
document.addEventListener('visibilitychange', () => { vol(); if (document.hidden) { save(); P.stop(); } else { P.start(); lastT = performance.now(); offline(); } });
addEventListener('pagehide', save);

/* ================= Boucle ================= */
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 50 : 38; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
syncHelpers();
let lastT = performance.now(), hudT = 0, saveT = 5, spawnT = 0, mmT = 0;
const v3 = new THREE.Vector3();
function frame(now) {
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
  stepPlayer(dt); stepAgents(dt); stepGarage(dt); stepShop(dt); stepSky(dt); camOv ? camOv(camera) : stepCamera(dt);
  if (hornT > 0) hornT -= dt; if (crashCd > 0) crashCd -= dt; if (fullWarn > 0) fullWarn -= dt;
  spawnT -= dt; if (spawnT <= 0) { spawnT = 1.5; if (broken.length < maxBroken()) spawnBroken(); }
  const tm = now / 1000;
  hazardMat.emissiveIntensity = Math.sin(tm * 8) > 0 ? 2 : 0;
  truck.userData.beaconMat.emissiveIntensity = Math.sin(tm * 10) > 0 ? 2.5 : .2; truckGlow.intensity = (Math.sin(tm * 10) > 0 ? 25 : 0) * (.3 + night);
  helpers.forEach(a => a.mesh.userData.beaconMat.emissiveIntensity = Math.sin(tm * 10 + 1) > 0 ? 2.5 : .2);
  ringMat.opacity = .45 + .35 * Math.sin(tm * 4); ringGoldMat.opacity = .55 + .35 * Math.sin(tm * 6);
  broken.forEach(b => {
    b.sp.position.y = 6.5 + Math.sin(tm * 3 + b.x) * .35; b.ring.scale.setScalar(1 + .08 * Math.sin(tm * 4));
    b.st -= dt; if (b.st <= 0) { b.st = .25; const s = new THREE.Mesh(smokeGeo, smokeMat); s.position.set(b.x + Math.cos(b.h) * 1.8, 1.4, b.z + Math.sin(b.h) * 1.8); s.userData.t = 0; scene.add(s); b.smoke.push(s); }
    b.smoke.forEach(s => { s.userData.t += dt; s.position.y += dt * 1.6; s.scale.setScalar(.6 + s.userData.t * 1.4); });
    b.smoke = b.smoke.filter(s => { if (s.userData.t > 1.6) { scene.remove(s); return false; } return true; });
  });
  const tg = target();
  if (tg && mode === 'drive') { const d = Math.hypot(tg[0] - PL.x, tg[1] - PL.z); arrow.visible = d > 14; const a = Math.atan2(tg[1] - PL.z, tg[0] - PL.x); arrow.position.set(PL.x + Math.cos(a) * 6.5, 4.3 + Math.sin(tm * 5) * .2, PL.z + Math.sin(a) * 6.5); arrow.rotation.y = -a; } else arrow.visible = false;
  renderer.render(scene, camera);
  for (let k = pops.length - 1; k >= 0; k--) {
    const p = pops[k]; p.t += dt; v3.copy(p.pos); v3.y += p.t * 3; v3.project(camera);
    p.el.style.transform = `translate(${(v3.x * .5 + .5) * innerWidth}px,${(-v3.y * .5 + .5) * innerHeight}px) translate(-50%,-50%)`; p.el.style.opacity = Math.min(1, 2.2 - p.t * 1.6);
    if (p.t > 1.4) { p.el.remove(); pops.splice(k, 1); }
  }
  hudT -= dt; if (hudT <= 0) { hudT = .25; hud(); renderPanel(false); }
  mmT -= dt; if (mmT <= 0) { mmT = .1; drawMinimap(); }
  saveT -= dt; if (saveT <= 0) { saveT = 5; save(); }
  requestAnimationFrame(frame);
}
document.documentElement.lang = lang;
hud();
requestAnimationFrame(t0 => { lastT = t0; requestAnimationFrame(frame); });
P.init().then(() => { P.loaded(); P.start(); hud(); offline(); $('load').remove(); });
window.__gt = { get G() { return G; }, setMode, REP, get mode() { return mode; }, get selBay() { return selBay; }, PL, broken, bays, traffic, waiting, renderer, scene, camera, setTod: v => tod = v, set camOv(f) { camOv = f; }, truck, makeCar, THREE, P, helperDeliver };

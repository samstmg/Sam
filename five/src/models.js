// Personnages : corps articulé (hanches, buste, bras, jambes), apparence réglable, animations calculées.
import * as THREE from 'three';
import { SKINS, HAIR_COLORS, SHOE_COLORS, KIT_COLORS, CELEBS } from './data.js';
import { A } from './sim.js';
import { tube, headGeo, headPoint, hairGeo, beardGeo, handGeo, shoeGeo, fabricBump, detail } from './body.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const S = (r, ...a) => new THREE.SphereGeometry(r, ...a);
const capsule = (r, l, seg = 6) => new THREE.CapsuleGeometry(r, l, seg, 14);
const std = (c, r = 0.75, opt = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0 }, opt));
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const joint = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const kitHex = i => KIT_COLORS[i] || '#ffffff';

// Maillot dessiné sur une texture (u : tour du buste, 0 = devant, 0.25 = côté gauche du joueur ; haut de l'image = col) :
// motif, panneaux sur les côtés, écusson et logo d'équipementier sur la poitrine, sponsor, nom et numéro dans le dos.
const TEX = new Map();
const SPONSORS = ['LUCARNE', 'CITY CUP', 'BITUME', 'PETIT PONT', 'SOMBRERO', 'FIVE', 'TOIT 5', 'ASPHALTE'];
export function shirtTexture(kit, num, name = '') {
  const key = JSON.stringify([kit.pat, kit.c1, kit.c2, num, kit.sym, kit.shape, kit.tag, name]);
  if (TEX.has(key)) return TEX.get(key);
  const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), c1 = kitHex(kit.c1), c2 = kitHex(kit.c2);
  g.fillStyle = c1; g.fillRect(0, 0, W, H); g.fillStyle = c2;
  if (kit.pat === 'rayures') for (let x = 0; x < W; x += 64) g.fillRect(x, 0, 28, H);
  else if (kit.pat === 'cerceaux') for (let y = 40; y < H; y += 92) g.fillRect(0, y, W, 40);
  else if (kit.pat === 'moitie') g.fillRect(0, 0, W / 2, H); // moitié gauche / moitié droite
  else if (kit.pat === 'bande') g.fillRect(0, H * 0.42, W, H * 0.16);
  else if (kit.pat === 'diagonale') { g.beginPath(); g.moveTo(0, H * 0.25); g.lineTo(W / 2, H * 0.75); g.lineTo(W / 2, H * 0.95); g.lineTo(0, H * 0.45); g.fill(); g.beginPath(); g.moveTo(W / 2, H * 0.25); g.lineTo(W, H * 0.75); g.lineTo(W, H * 0.95); g.lineTo(W / 2, H * 0.45); g.fill(); }
  else if (kit.pat === 'damier') for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g.fillRect(x * 64, y * 64, 64, 64);
  else if (kit.pat === 'epaules') g.fillRect(0, 0, W, H * 0.24);
  // Léger dégradé (tissu sublimé) et panneaux sur les côtés, sous les bras
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, 'rgba(255,255,255,0.06)'); grd.addColorStop(1, 'rgba(0,0,0,0.1)'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  for (const u of [0.25, 0.75]) { g.fillStyle = c2; g.globalAlpha = kit.pat === 'uni' ? 0.9 : 0.75; g.fillRect(W * u - 9, H * 0.12, 18, H); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(W * u - 11, H * 0.12, 2, H); g.fillRect(W * u + 9, H * 0.12, 2, H); }
  // Col
  g.fillStyle = c2; g.fillRect(0, 0, W, 14);
  const light = new THREE.Color(c1).getHSL({}).l, nc = light > 0.6 ? '#151515' : '#ffffff';
  const sc = kit.pat === 'uni' ? c2 : nc;
  const both = (x, f) => { f(x); if (x < 80) f(x + W); if (x > W - 80) f(x - W); };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // Devant : sponsor au milieu (à cheval sur la couture u = 0), écusson à gauche, logo d'équipementier à droite
  const sp = SPONSORS[[...(kit.tag || 'FIV')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % SPONSORS.length];
  g.font = '900 46px "Arial Black",Impact,sans-serif';
  both(0, x => { g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.strokeText(sp, x, H * 0.43); g.fillStyle = sc; g.fillText(sp, x, H * 0.43); });
  const lg = document.createElement('canvas'); lg.width = lg.height = 64; drawLogo(lg.getContext('2d'), kit, 64);
  g.drawImage(lg, W * 0.085 - 20, H * 0.24 - 22, 40, 44);
  g.save(); g.translate(W * 0.915, H * 0.24); g.strokeStyle = sc; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, -6); g.lineTo(0, 6); g.lineTo(14, -6); g.stroke(); g.restore();
  // Dos : nom puis grand numéro
  const numTxt = String(num ?? ''), nm = String(name || '').toUpperCase().replace(/[^A-Z0-9ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜ' -]/g, '').slice(0, 12);
  if (nm) { g.font = `800 ${nm.length > 9 ? 24 : 28}px "Arial Black",Impact,sans-serif`; g.fillStyle = nc; g.fillText(nm, W * 0.5, H * 0.25); }
  g.font = '900 170px "Arial Black",Impact,system-ui,sans-serif';
  g.lineWidth = 12; g.strokeStyle = kit.pat === 'uni' ? c2 : c1; g.strokeText(numTxt, W * 0.5, H * 0.54); g.fillStyle = nc; g.fillText(numTxt, W * 0.5, H * 0.54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  TEX.set(key, t); return t;
}
// Relief du maillot : mailles fines et plis doux (bas du dos, sous les bras, ventre)
let shirtBumpT = null;
function shirtBump() {
  if (shirtBumpT) return shirtBumpT;
  const W = 512, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, W, W);
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.filter = 'blur(6px)';
  for (let i = 0; i < 70; i++) {
    const u = rnd(), side = Math.abs(((u * 4) % 2) - 1); // plus de plis sur les côtés
    const x = u * W, y = W * (0.45 + rnd() * 0.55), len = 40 + rnd() * 120, a = (rnd() - 0.5) * 0.7 + (side < 0.4 ? 0.9 : 0);
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.45)'; g.lineWidth = 5 + rnd() * 8;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 + 10, x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  g.filter = 'none';
  const im = g.getImageData(0, 0, W, W), d = im.data;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4, v = ((x >> 1) + (y >> 1)) % 2 ? 14 : -10; d[k] += v; d[k + 1] += v; d[k + 2] += v; }
  g.putImageData(im, 0, 0);
  shirtBumpT = new THREE.CanvasTexture(c); return shirtBumpT;
}

// Écusson d'équipe (canvas) : forme + symbole + couleurs
export function drawLogo(g, kit, size) {
  const s = size, c1 = kitHex(kit.c1), c2 = kitHex(kit.c2), tag = (kit.tag || 'FIV').slice(0, 3).toUpperCase();
  g.save(); g.clearRect(0, 0, s, s);
  const path = () => {
    g.beginPath();
    if (kit.shape === 'rond') g.arc(s / 2, s / 2, s * 0.45, 0, Math.PI * 2);
    else if (kit.shape === 'losange') { g.moveTo(s / 2, s * 0.04); g.lineTo(s * 0.94, s / 2); g.lineTo(s / 2, s * 0.96); g.lineTo(s * 0.06, s / 2); g.closePath(); }
    else if (kit.shape === 'hexagone') { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g.lineTo(s / 2 + Math.cos(a) * s * 0.46, s / 2 + Math.sin(a) * s * 0.46); } g.closePath(); }
    else if (kit.shape === 'bouclier') { g.moveTo(s * 0.1, s * 0.08); g.lineTo(s * 0.9, s * 0.08); g.lineTo(s * 0.9, s * 0.5); g.quadraticCurveTo(s * 0.88, s * 0.84, s / 2, s * 0.96); g.quadraticCurveTo(s * 0.12, s * 0.84, s * 0.1, s * 0.5); g.closePath(); }
    else { g.moveTo(s * 0.14, s * 0.06); g.quadraticCurveTo(s / 2, s * 0.14, s * 0.86, s * 0.06); g.lineTo(s * 0.86, s * 0.56); g.quadraticCurveTo(s * 0.8, s * 0.86, s / 2, s * 0.96); g.quadraticCurveTo(s * 0.2, s * 0.86, s * 0.14, s * 0.56); g.closePath(); }
  };
  path(); g.fillStyle = c1; g.fill(); g.lineWidth = s * 0.06; g.strokeStyle = c2; g.stroke();
  g.save(); path(); g.clip();
  g.fillStyle = c2; g.globalAlpha = 0.25; g.fillRect(0, s * 0.62, s, s); g.globalAlpha = 1; g.restore();
  g.fillStyle = c2; g.strokeStyle = c2; const cx = s / 2, cy = s * 0.44, r = s * 0.22;
  g.beginPath();
  if (kit.sym === 'etoile') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill(); }
  else if (kit.sym === 'eclair') { g.moveTo(cx + r * 0.2, cy - r); g.lineTo(cx - r * 0.5, cy + r * 0.1); g.lineTo(cx, cy + r * 0.1); g.lineTo(cx - r * 0.2, cy + r); g.lineTo(cx + r * 0.55, cy - r * 0.15); g.lineTo(cx + r * 0.05, cy - r * 0.15); g.closePath(); g.fill(); }
  else if (kit.sym === 'couronne') { g.moveTo(cx - r, cy + r * 0.6); g.lineTo(cx - r, cy - r * 0.4); g.lineTo(cx - r * 0.5, cy + r * 0.1); g.lineTo(cx, cy - r * 0.7); g.lineTo(cx + r * 0.5, cy + r * 0.1); g.lineTo(cx + r, cy - r * 0.4); g.lineTo(cx + r, cy + r * 0.6); g.closePath(); g.fill(); }
  else if (kit.sym === 'ballon') { g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = s * 0.02; g.stroke(); g.fillStyle = '#111'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; g.lineTo(cx + Math.cos(a) * r * 0.38, cy + Math.sin(a) * r * 0.38); } g.fill(); }
  else if (kit.sym === 'flamme') { g.moveTo(cx, cy - r * 1.1); g.bezierCurveTo(cx + r * 1.1, cy - r * 0.1, cx + r * 0.8, cy + r, cx, cy + r); g.bezierCurveTo(cx - r * 0.8, cy + r, cx - r * 0.9, cy, cx - r * 0.3, cy - r * 0.4); g.quadraticCurveTo(cx - r * 0.1, cy, cx, cy - r * 1.1); g.fill(); }
  g.font = `900 ${Math.round(s * (kit.sym === 'lettres' ? 0.3 : 0.15))}px "Arial Black",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = kit.sym === 'lettres' ? c2 : '#fff'; if (kit.sym !== 'lettres') { g.lineWidth = s * 0.025; g.strokeStyle = 'rgba(0,0,0,.45)'; g.strokeText(tag, cx, s * 0.78); }
  g.fillText(tag, cx, kit.sym === 'lettres' ? s * 0.48 : s * 0.78);
  g.restore();
}
export function logoURL(kit, size = 96) { const c = document.createElement('canvas'); c.width = c.height = size; drawLogo(c.getContext('2d'), kit, size); return c.toDataURL(); }

const geo = {}; const G = (k, f) => geo[k] || (geo[k] = f());
const sym = (o, k = 1) => Object.assign({}, o, { w: o.w * k, d: (o.d ?? o.w) * k });

// Profils des volumes (y vers le haut ; w demi-largeur, d demi-profondeur, n forme de la section)
const TORSO = {
  m: [[-0.17, 0.19, 0.145, 2.7, 0.008], [-0.06, 0.177, 0.13, 2.6, 0.004], [0.04, 0.16, 0.11, 2.3], [0.14, 0.16, 0.11, 2.4], [0.24, 0.177, 0.12, 2.5], [0.32, 0.19, 0.122, 2.6],
    [0.39, 0.19, 0.11, 2.9], [0.44, 0.176, 0.094, 3.1], [0.485, 0.135, 0.08, 2.6], [0.52, 0.086, 0.07, 2.2], [0.545, 0.07, 0.066, 2]],
  f: [[-0.17, 0.198, 0.147, 2.7, 0.008], [-0.06, 0.181, 0.13, 2.6, 0.004], [0.04, 0.16, 0.11, 2.3], [0.14, 0.138, 0.1, 2.4], [0.24, 0.15, 0.118, 2.4, 0.01], [0.31, 0.156, 0.12, 2.5, 0.012],
    [0.38, 0.152, 0.1, 2.7], [0.43, 0.136, 0.085, 2.7], [0.475, 0.1, 0.068, 2.4], [0.51, 0.07, 0.06, 2.2], [0.53, 0.058, 0.056, 2]]
};
const torsoGeo = f => G('torso' + f, () => tube(TORSO[f ? 'f' : 'm'].map(([y, w, d, n, z]) => ({ y, w, d, n, z: z || 0 })), { seg: 32, sub: 5 }));
const shortsGeo = f => G('pelvis' + f, () => tube([{ y: -0.14, w: 0.002, d: 0.002 }, { y: -0.135, w: 0.14, d: 0.098, n: 2.4 }, { y: -0.08, w: f ? 0.176 : 0.165, d: 0.112, n: 2.5 }, { y: 0, w: f ? 0.17 : 0.162, d: 0.108, n: 2.4 }, { y: 0.08, w: f ? 0.152 : 0.152, d: 0.102, n: 2.3 }, { y: 0.13, w: 0.148, d: 0.1 }], { seg: 28 }));
const legShortGeo = f => G('legshort' + f, () => tube([{ y: 0.0, w: 0.074, d: 0.07 }, { y: -0.08, w: f ? 0.1 : 0.098, d: 0.092 }, { y: -0.15, w: 0.1, d: 0.098 }, { y: -0.19, w: 0.102, d: 0.1 }], { seg: 24 }));
const thighGeo = f => G('thigh' + f, () => tube([{ y: 0.02, w: 0.002 }, { y: 0.01, w: 0.05 }, { y: -0.04, w: 0.066 }, { y: -0.12, w: 0.084, d: 0.086 }, { y: -0.25, w: 0.075, d: 0.08, z: 0.004 }, { y: -0.36, w: 0.058, d: 0.062 }, { y: -0.43, w: 0.05, d: 0.052 }, { y: -0.47, w: 0.002 }].map(o => sym(o, f ? 0.95 : 1)), { seg: 22 }));
const CALF = [{ y: 0.04, w: 0.002 }, { y: 0.03, w: 0.047, d: 0.049 }, { y: -0.02, w: 0.05, d: 0.053 }, { y: -0.1, w: 0.059, d: 0.066, z: -0.01 }, { y: -0.17, w: 0.056, d: 0.061, z: -0.01 }, { y: -0.28, w: 0.04, d: 0.042 }, { y: -0.37, w: 0.032, d: 0.033 }, { y: -0.42, w: 0.03, d: 0.032 }, { y: -0.44, w: 0.002 }];
const calfGeo = f => G('calf' + f, () => tube(CALF.map(o => sym(o, f ? 0.93 : 1)), { seg: 22 }));
const sockGeo = (f, high) => G('sock' + f + high, () => tube((high
  ? [{ y: -0.035, w: 0.057, d: 0.06, z: -0.003 }, { y: -0.1, w: 0.065, d: 0.073, z: -0.01 }, { y: -0.17, w: 0.062, d: 0.068, z: -0.01 }, { y: -0.28, w: 0.047, d: 0.049 }, { y: -0.37, w: 0.037, d: 0.038 }, { y: -0.43, w: 0.035, d: 0.037 }]
  : [{ y: -0.3, w: 0.044, d: 0.046 }, { y: -0.37, w: 0.037, d: 0.038 }, { y: -0.43, w: 0.035, d: 0.037 }]).map(o => sym(o, f ? 0.93 : 1)), { seg: 22 }));
const uarmGeo = f => G('uarm' + f, () => tube([{ y: 0.025, w: 0.002 }, { y: 0.018, w: 0.036 }, { y: -0.02, w: 0.058, d: 0.06 }, { y: -0.08, w: 0.058, d: 0.062 }, { y: -0.18, w: 0.048, d: 0.052 }, { y: -0.27, w: 0.038, d: 0.039 }, { y: -0.31, w: 0.036, d: 0.037 }, { y: -0.325, w: 0.002 }].map(o => sym(o, f ? 0.86 : 1)), { seg: 18 }));
// Manche d'une seule pièce : le haut arrondi forme l'épaule (deltoïde)
const sleeveGeo = f => G('sleeve' + f, () => tube([{ y: 0.035, w: 0.002 }, { y: 0.03, w: 0.032, d: 0.036 }, { y: 0.016, w: 0.054, d: 0.058 }, { y: -0.01, w: 0.065, d: 0.068 }, { y: -0.06, w: 0.068, d: 0.07 }, { y: -0.13, w: 0.065, d: 0.067 }, { y: -0.165, w: 0.066, d: 0.068 }].map(o => sym(o, f ? 0.88 : 1)), { seg: 22 }));
const farmGeo = (f, cloth) => G('farm' + f + cloth, () => tube([{ y: 0.03, w: 0.002 }, { y: 0.025, w: 0.036, d: 0.037 }, { y: -0.01, w: 0.041, d: 0.04 }, { y: -0.07, w: 0.043, d: 0.041 }, { y: -0.17, w: 0.031, d: 0.031 }, { y: -0.24, w: 0.022, d: 0.027 }, { y: -0.255, w: 0.022, d: 0.026 }, { y: -0.265, w: 0.002 }].map(o => sym(o, (f ? 0.86 : 1) * (cloth ? 1.12 : 1))), { seg: 18 }));
const neckGeo = f => G('neck' + f, () => tube([{ y: -0.07, w: 0.078, d: 0.072 }, { y: 0, w: 0.068, d: 0.066 }, { y: 0.05, w: 0.06, d: 0.062, z: 0.004 }, { y: 0.1, w: 0.054, d: 0.056, z: 0.006 }].map(o => sym(o, f ? 0.86 : 1)), { seg: 20 }));
const HEAD_C = 0.1; // centre de la tête au-dessus de l'articulation du cou

export class Player {
  // ap : apparence du joueur ; kit : tenue de l'équipe { pat, c1, c2, shorts, socks } ; gk : gardien (gants, maillot à part)
  constructor(ap, kit, num, gk = false, name = '') {
    this.root = new THREE.Group();
    this.ap = ap; this.kit = kit; this.gk = gk; this.num = num; this.name = name;
    this.cur = {}; this.phase = 0; this.lookY = 0; this.lean = 0; this.prevFace = 0;
    this.build();
  }
  build() {
    const ap = this.ap, kit = this.kit, f = ap.sex === 'f', h = ap.h || 1, acc = ap.acc || [];
    const skinHex = SKINS[ap.skin] || SKINS[2], hairHex = HAIR_COLORS[ap.hc] || '#222';
    const HQ = detail() >= 2;
    // Peau : un peu de sheen pour adoucir la lumière (effet de peau, pas de plastique)
    const skinMat = o => !HQ ? std(o.color || skinHex, 0.55, o) : new THREE.MeshPhysicalMaterial(Object.assign({ color: skinHex, roughness: 0.52, metalness: 0, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(skinHex).lerp(new THREE.Color('#ffb59a'), 0.5) }, o));
    const skin = skinMat({}), face = skinMat({ color: '#fff', vertexColors: true }); face.color.set(skinHex);
    const hair = std('#fff', 0.55, { vertexColors: true }); this.skinHex = skinHex; this.hairHex = hairHex;
    const shirtKit = this.gk ? { pat: 'uni', c1: kit.gk != null ? kit.gk : 4, c2: 3, tag: kit.tag, sym: kit.sym, shape: kit.shape } : kit;
    const bump = fabricBump();
    // Maillot synthétique : léger reflet satiné (sheen) comme les tenues modernes
    // (qualité haute seulement : en basse et moyenne, matière standard, bien moins coûteuse sur tablette et téléphone)
    const jersey = (o) => HQ ? new THREE.MeshPhysicalMaterial(Object.assign({ color: '#fff', roughness: 0.62, metalness: 0, sheen: 0.6, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ffffff') }, o)) : std(o.color || '#fff', 0.68, o);
    const shirt = jersey({ map: shirtTexture(shirtKit, this.num, this.name), bumpMap: shirtBump(), bumpScale: 1.4 });
    const shirtPlain = jersey({ color: kitHex(shirtKit.c1), bumpMap: bump, bumpScale: 0.5 }), trim = std(kitHex(shirtKit.c2), 0.6);
    const shorts = std(kitHex(this.gk ? 3 : kit.shorts), 0.78, { bumpMap: bump, bumpScale: 0.3 }), socks = std(kitHex(this.gk ? 3 : kit.socks), 0.88, { bumpMap: bump, bumpScale: 0.6 });
    const shoeM = std('#fff', 0.45, { vertexColors: true });
    this.mats = { skin, hair, shirt, shorts, socks, shoeM };
    const R = this.root; R.scale.setScalar(h);
    const W = f ? 0.9 : 1;
    // Hanches (pivot du corps) à 0.95 m
    const hips = this.hips = joint(0, 0.95, 0); R.add(hips);
    hips.add(mesh(shortsGeo(f), shorts));
    // Buste d'une seule pièce (épaules, poitrine, dos) ; col de la couleur secondaire
    const spine = this.spine = joint(0, 0.06, 0); hips.add(spine);
    spine.add(mesh(torsoGeo(f), shirt));
    const top = TORSO[f ? 'f' : 'm'].at(-1);
    const collar = mesh(G('collar' + f, () => { const g = new THREE.TorusGeometry(1, 0.13, 8, 28); g.rotateX(Math.PI / 2); g.scale(top[1] * 0.95, top[1] * 0.95, top[2] * 0.97); return g; }), trim, 0, top[0] - 0.004, 0);
    spine.add(collar);
    // Cou, tête
    const neck = joint(0, f ? 0.51 : 0.525, 0); spine.add(neck);
    neck.add(mesh(neckGeo(f), skin));
    const head = this.head = joint(0, f ? 0.045 : 0.045, 0); neck.add(head);
    const hc = joint(0, HEAD_C, 0); head.add(hc);
    hc.add(mesh(G(['head', f, ap.skin, ap.hc, ap.beard].join(), () => headGeo({ f, skin: skinHex, hair: hairHex, beard: f ? 'non' : ap.beard })), face));
    this.buildFace(hc, skin, f);
    this.buildHair(hc, hair, f, std(hairHex, 0.55));
    if (!f && ap.beard === 'pleine') hc.add(mesh(G('beardF' + ap.hc, () => beardGeo(hairHex)), hair));
    if (acc.includes('bandeau')) hc.add(mesh(G('band', () => { const g = tube([{ y: 0.03, w: 0.086, d: 0.112 }, { y: 0.058, w: 0.084, d: 0.11 }], { seg: 32 }); g.rotateX(-0.22); return g; }), trim));
    if (acc.includes('lunettes')) {
      const ey = headPoint(0, 0.06, 1, f)[1];
      hc.add(mesh(G('gl' + f, () => { const g = new THREE.CylinderGeometry(1, 1, 0.03, 28, 1, true, -1.0, 2.0); g.scale(f ? 0.079 : 0.083, 1, f ? 0.104 : 0.108); return g; }), std('#2ad1ff', 0.08, { metalness: 0.7, transparent: true, opacity: 0.8, side: THREE.DoubleSide }), 0, ey, 0));
    }
    // Bras : épaule (deltoïde), manche, avant-bras, main
    this.arm = [];
    const longSleeve = acc.includes('manches') || this.gk;
    for (const s of [-1, 1]) {
      const sh = joint(s * (f ? 0.152 : 0.178), f ? 0.405 : 0.42, 0); spine.add(sh);
      sh.add(mesh(sleeveGeo(f), shirtPlain));
      sh.add(mesh(uarmGeo(f), longSleeve ? shirtPlain : skin));
      const el = joint(0, -0.29, 0); sh.add(el);
      el.add(mesh(farmGeo(f, longSleeve), longSleeve ? shirtPlain : skin));
      if (!longSleeve) sh.add(mesh(G('scuff' + f, () => tube([{ y: -0.15, w: 0.067 * (f ? 0.88 : 1), d: 0.069 * (f ? 0.88 : 1) }, { y: -0.168, w: 0.067 * (f ? 0.88 : 1), d: 0.069 * (f ? 0.88 : 1) }], { seg: 22 })), trim));
      if (longSleeve) el.add(mesh(G('cuff' + f, () => tube([{ y: -0.215, w: 0.03, d: 0.034 }, { y: -0.245, w: 0.028, d: 0.032 }], { seg: 16 })), trim));
      const hand = joint(0, -0.245, 0); el.add(hand);
      const hm = mesh(G(this.gk ? 'glove' : 'hand', () => handGeo(this.gk)), this.gk ? std('#f4f4f4', 0.7) : skin);
      hm.rotation.y = -s * Math.PI / 2; if (s < 0) hm.scale.x = -1; hand.add(hm);
      if (acc.includes('poignets') && !this.gk) el.add(mesh(G('wrist', () => tube([{ y: -0.19, w: 0.033, d: 0.036 }, { y: -0.235, w: 0.031, d: 0.034 }], { seg: 16 })), trim));
      if (acc.includes('brassard') && s < 0) sh.add(mesh(G('armb' + f, () => tube([{ y: -0.08, w: 0.067 * W, d: 0.069 * W }, { y: -0.13, w: 0.064 * W, d: 0.066 * W }], { seg: 20 })), std('#ffd21f', 0.6)));
      this.arm.push({ sh, el, hand });
    }
    // Jambes : short, cuisse, mollet, chaussette, chaussure
    this.leg = [];
    const high = acc.includes('chaussettes') || this.gk;
    const shoeKey = ['shoe', ap.shoe, ap.sc].join();
    const sc = SHOE_COLORS[ap.sc] || '#fff', light = new THREE.Color(sc).getHSL({}).l > 0.6;
    for (const s of [-1, 1]) {
      const hp = joint(s * (f ? 0.092 : 0.088), -0.03, 0); hips.add(hp);
      hp.add(mesh(legShortGeo(f), shorts));
      hp.add(mesh(thighGeo(f), skin));
      const kn = joint(0, -0.43, 0); hp.add(kn);
      kn.add(mesh(calfGeo(f), skin));
      kn.add(mesh(sockGeo(f, high), socks));
      if (high) kn.add(mesh(G('sockband' + f, () => tube([{ y: -0.04, w: 0.06 * (f ? 0.93 : 1), d: 0.063 * (f ? 0.93 : 1), z: -0.003 }, { y: -0.068, w: 0.064 * (f ? 0.93 : 1), d: 0.069 * (f ? 0.93 : 1), z: -0.006 }], { seg: 22 })), trim));
      const an = joint(0, -0.41, 0); kn.add(an);
      an.add(mesh(G(shoeKey, () => shoeGeo(ap.shoe, sc, light ? '#1b1b1f' : '#f4f4f4', ap.shoe === 'retro' ? '#d9c9a0' : light ? '#2a2a2e' : '#f2f2f2')), shoeM));
      this.leg.push({ hp, kn, an });
    }
    // Ombre douce sous les pieds
    const bl = new THREE.Mesh(G('blob', () => { const g = new THREE.CircleGeometry(0.42, 20); g.rotateX(-Math.PI / 2); return g; }), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
    bl.position.y = 0.012; bl.renderOrder = 1; this.blob = bl; R.add(bl);
  }
  // Yeux (globe, iris, pupille, paupière), oreilles
  buildFace(hc, skin, f) {
    const lidM = std(new THREE.Color(this.skinHex).multiplyScalar(f ? 0.55 : 0.75), 0.6), white = std('#f3efe8', 0.25), iris = std(['#4a2a14', '#24170f', '#3d6a8e', '#46703f'][(this.ap.skin * 3 + this.ap.hc) % 4], 0.2), pupil = std('#050505', 0.1);
    for (const s of [-1, 1]) {
      const d = new THREE.Vector3(s * 0.37, 0.05, 0).setZ(Math.sqrt(1 - 0.37 * 0.37 - 0.05 * 0.05)), p = headPoint(d.x, d.y, d.z, f);
      const eye = joint(p[0] - s * 0.001, p[1], p[2] - 0.0062); eye.rotation.y = s * 0.12; eye.scale.set(1.3, 1, 1); hc.add(eye);
      const r = f ? 0.0118 : 0.0115;
      const m = mesh(G('eyeW', () => S(0.0118, 12, 8)), white); m.castShadow = false; eye.add(m);
      const ir = mesh(G('iris', () => { const g = S(0.0062, 10, 6); g.scale(1, 1, 0.45); return g; }), iris, 0, 0, r - 0.0012); ir.castShadow = false; eye.add(ir);
      const pu = mesh(G('pupil', () => { const g = S(0.003, 6, 4); g.scale(1, 1, 0.4); return g; }), pupil, 0, 0, r + 0.0006); pu.castShadow = false; eye.add(pu);
      const lid = mesh(G('lid' + f, () => { const g = S(0.0127, 12, 5, 0, Math.PI * 2, 0, Math.PI * (f ? 0.3 : 0.33)); return g; }), lidM); lid.rotation.x = 0.12; lid.castShadow = false; eye.add(lid);
      const ep = headPoint(s * 0.99, 0.02, -0.1, f);
      const ear = mesh(G('ear', () => { const g = S(0.03, 10, 8); g.scale(0.3, 1, 0.62); return g; }), skin, ep[0] + s * 0.002, ep[1] - 0.004, ep[2]); ear.rotation.y = s * 0.3; ear.rotation.z = -s * 0.08; hc.add(ear);
    }
    this.eyes = hc;
  }
  buildHair(hc, hairV, f, hair) {
    const id = this.ap.hair, add = (g, x = 0, y = 0, z = 0) => { const m = mesh(g, hair, x, y, z); hc.add(m); return m; };
    const shellG = G(['hair', id, f, this.hairHex, this.skinHex].join(), () => hairGeo(id, f, this.hairHex, this.skinHex));
    if (shellG) hc.add(mesh(shellG, hairV));
    if (id === 'long') add(G('drape' + f, () => tube([{ y: 0.05, w: 0.084, d: 0.072, z: -0.035 }, { y: -0.05, w: 0.088, d: 0.072, z: -0.045 }, { y: -0.15, w: 0.088, d: 0.058, z: -0.06 }, { y: -0.2, w: 0.08, d: 0.045, z: -0.068 }, { y: -0.215, w: 0.012, d: 0.01, z: -0.07 }], { seg: 28 })));
    if (id === 'queue') {
      const t = joint(0, 0.035, -0.112); hc.add(t);
      t.add(mesh(G('tail', () => tube([{ y: 0.02, w: 0.002 }, { y: 0.012, w: 0.028 }, { y: -0.05, w: 0.034, d: 0.031 }, { y: -0.15, w: 0.026, d: 0.024 }, { y: -0.21, w: 0.01, d: 0.009 }, { y: -0.225, w: 0.002 }], { seg: 16 })), hair));
      t.add(mesh(G('tailband', () => new THREE.TorusGeometry(0.022, 0.006, 6, 16).rotateX(Math.PI / 2)), std('#e8312a', 0.6), 0, 0.005, 0));
      this.tail = t;
    }
    if (id === 'tresses') for (let i = 0; i < 6; i++) { const b = add(G('braid', () => tube([{ y: 0, w: 0.002 }, { y: -0.01, w: 0.013 }, { y: -0.12, w: 0.012 }, { y: -0.2, w: 0.009 }, { y: -0.21, w: 0.002 }], { seg: 10 })), (i - 2.5) * 0.026, -0.03, -0.098 + Math.abs(i - 2.5) * 0.006); b.rotation.x = 0.18; }
    if (id === 'chignon') add(G('bun', () => S(0.043, 18, 14)), 0, 0.09, -0.085);
  }
  dispose() { this.root.traverse(o => { if (o.isMesh && o.material && o.material.map == null && !Object.values(geo).includes(o.geometry)) { } }); }

  // Pose du joueur. v : { anim, animT, animV, spd, face, h } ; dt : temps écoulé (fondu des articulations)
  pose(v, dt) {
    const T = {}, an = v.anim, t = v.animT, sp = v.spd || 0;
    // Vitesse dans le repère du joueur : avant / côté (pas chassés, course arrière)
    const lf = v.lf != null ? v.lf : sp, ls = v.ls || 0, back = lf < -0.4 && an === A.RUN, side = Math.abs(ls) > Math.abs(lf) * 1.2 && sp > 0.6 && an === A.RUN;
    this.phase += dt * (sp < 0.3 ? 0 : (2.4 + sp * 0.92) * (back ? -0.85 : 1));
    const ph = this.phase, run = clamp(sp / 7.5, 0, 1), walk = clamp(sp / 2, 0, 1), sprint = clamp((sp - 5.5) / 2.5, 0, 1);
    const sw = Math.sin(ph), cw = Math.cos(ph);
    // Ballon au pied : foulée plus courte, plus bas, bras écartés ; fatigue : foulée lourde, tête basse
    const dr = v.ball && an === A.RUN ? 1 : 0, tired = clamp((0.42 - (v.stam ?? 1)) / 0.3, 0, 1);
    const st = (0.3 + run * 0.7) * (1 - 0.22 * dr) * (1 - 0.12 * tired); // amplitude de la foulée
    let hipsY = 0.95 - run * 0.05 + Math.abs(cw) * 0.035 * walk, lean = run * 0.2 + sprint * 0.1, lx = [0, 0], kn = [0, 0], an_ = [0, 0], shx = [0, 0], shz = [0.1, 0.1], el = [0, 0], spineY = 0, spineZ = 0, rootRx = 0, rootRz = 0, rootY = 0, rootRy = 0, headX = 0, hipYaw = 0, abd = [0, 0];
    if (walk > 0.02 && !side) {
      lx = [sw * 0.8 * st * walk, -sw * 0.8 * st * walk];
      // genou : plié quand la jambe revient, tendu à l'appui
      kn = [Math.max(0, -cw) * (1.1 + sprint * 0.6) * st * walk + 0.12 + Math.max(0, sw) * 0.2 * walk, Math.max(0, cw) * (1.1 + sprint * 0.6) * st * walk + 0.12 + Math.max(0, -sw) * 0.2 * walk];
      an_ = [-sw * 0.3 * walk, sw * 0.3 * walk];
      shx = [sw * (0.55 + sprint * 0.35) * st * walk, -sw * (0.55 + sprint * 0.35) * st * walk]; el = [-0.5 - run * 0.8 - sprint * 0.2, -0.5 - run * 0.8 - sprint * 0.2];
      shz = [0.12 + run * 0.05, 0.12 + run * 0.05];
      hipYaw = sw * 0.14 * walk; spineY = -sw * 0.24 * walk; // les épaules tournent à l'inverse du bassin
      if (back) lean = -0.08;
    } else if (side) { // pas chassés (défenseur face au porteur)
      const k = Math.sign(ls), w = Math.sin(ph * 0.9);
      abd = [0.18 + w * 0.22 * k, 0.18 - w * 0.22 * k]; kn = [0.35 + Math.max(0, w) * 0.3, 0.35 + Math.max(0, -w) * 0.3]; lx = [0.15, 0.15]; an_ = [-0.1, -0.1];
      hipsY = 0.9 + Math.abs(w) * 0.02; lean = 0.18; el = [-0.6, -0.6]; shz = [0.35, 0.35]; shx = [-0.2, -0.2];
    } else if (this.gk && v.ready && an === A.RUN) { // gardien sur ses appuis, mains prêtes
      const br = Math.sin(performance.now() / 300 + this.root.id) * 0.01;
      hipsY = 0.85 + br; kn = [0.62, 0.62]; lx = [0.36, 0.36]; an_ = [-0.32, -0.32]; lean = 0.24; abd = [0.13, 0.13];
      shx = [-0.55, -0.55]; shz = [0.42, 0.42]; el = [-0.75, -0.75];
    } else if (tired > 0.75 && an === A.RUN && !this.gk) { // à bout de souffle : mains sur les genoux
      const br = Math.sin(performance.now() / 260 + this.root.id) * 0.02;
      hipsY = 0.86; kn = [0.5, 0.48]; lx = [0.32, 0.3]; an_ = [-0.2, -0.2]; lean = 0.62 + br; abd = [0.08, 0.08];
      shx = [-0.5, -0.5]; shz = [0.14, 0.14]; el = [-0.25, -0.25]; headX = -0.35;
    } else { // attente : prêt à jouer, appuis qui bougent légèrement, respiration
      const T = performance.now() / 1000 + this.root.id, br = Math.sin(T * (1.4 + tired * 2.2)) * (0.01 + tired * 0.02);
      hipsY = 0.925 + Math.sin(T * 1.5) * 0.006; kn = [0.22, 0.2]; lx = [0.12, 0.08]; an_ = [-0.1, -0.08]; el = [-0.45, -0.4]; shz = [0.17, 0.17]; lean = 0.1 + br; abd = [0.06, 0.06];
    }
    // Défenseur qui contient le porteur : fléchi, bras écartés, sur l'avant des pieds
    if (v.jock && an === A.RUN && !this.gk) {
      if (walk < 0.35 && !side) { hipsY = 0.885; kn = [0.46, 0.42]; lx = [0.26, 0.2]; an_ = [-0.24, -0.2]; lean = 0.22; abd = [0.14, 0.14]; shx = [-0.2, -0.15]; el = [-0.7, -0.65]; }
      else { hipsY -= 0.03; kn = [kn[0] + 0.15, kn[1] + 0.15]; lean += 0.06; }
      shz = [Math.max(shz[0], 0.4), Math.max(shz[1], 0.4)]; headX += 0.08;
    }
    if (dr) { hipsY -= 0.035; lean += 0.12; shz = [shz[0] + 0.2, shz[1] + 0.2]; el = [el[0] - 0.15, el[1] - 0.15]; headX += 0.12; }
    if (tired && walk > 0.02 && !side) { headX += 0.18 * tired; lean += 0.06 * tired; shx = [shx[0] * (1 - 0.3 * tired), shx[1] * (1 - 0.3 * tired)]; }
    // On penche le corps dans les virages
    rootRz = clamp(-(v.turn || 0) * sp * 0.025, -0.3, 0.3);
    const k = (a, b) => clamp((t - a) / (b - a), 0, 1), bell = (a, m, b) => t < m ? k(a, m) : 1 - k(m, b);
    switch (an) {
      case A.KICK: case A.PASS: case A.LOB: case A.HEAD: {
        if (an === A.HEAD) { const e = bell(0, 0.12, 0.4); lean = -0.3 + e * 0.9; headX = e * 0.6; hipsY += e * 0.05; break; }
        const big = an === A.KICK ? 1 : an === A.LOB ? 0.85 : 0.55;
        // élan puis frappe du pied droit
        const back = bell(0, 0.06, 0.16), fwd = bell(0.06, 0.2, 0.42);
        lx[1] = 0.6 * back * big - 1.25 * fwd * big; kn[1] = 1.3 * back * big + 0.2 * fwd;
        lx[0] = -0.15 * fwd; kn[0] = 0.3 * (back + fwd); an_[1] = -0.6 * fwd;
        shx = [0.6 * fwd * big, -0.5 * fwd * big]; shz = [0.5 * fwd, 0.5 * fwd]; spineY = -0.35 * fwd * big; lean = an === A.LOB ? -0.25 * fwd : 0.15 + 0.15 * fwd;
        break;
      }
      case A.TACKLE: { const e = bell(0, 0.12, 0.5); lx[1] = -1.1 * e; kn[1] = 0.2; lx[0] = 0.5 * e; kn[0] = 0.9 * e; hipsY -= 0.22 * e; lean = 0.3 * e; shz = [0.6 * e, 0.6 * e]; break; }
      case A.CHARGE: { const e = bell(0, 0.1, 0.4); spineZ = -0.35 * e; lean = 0.2; shz[0] = 0.05; shx[0] = -0.3 * e; break; }
      case A.STUMBLE: { const e = bell(0, 0.15, 0.55); lean = 0.55 * e; hipsY -= 0.12 * e; shx = [-1 * e, -1.2 * e]; shz = [0.6 * e, 0.6 * e]; kn = [0.6 * e, 0.3 * e]; break; }
      case A.TRICK: {
        const id = v.animV | 0;
        if (id === 0) { const e = Math.sin(clamp(t / 0.5, 0, 1) * Math.PI); lx[1] = -0.5 * e; kn[1] = 0.6 * e; shz[1] = 0.2 + 0.5 * e; rootRy = 0; spineZ = 0.25 * e; hipsY -= 0.05 * e; }
        else if (id === 1) { const e = bell(0, 0.1, 0.35); lean = 0.3 * e; spineZ = 0.4 * e; lx[0] = -0.6 * e; kn[0] = 0.8 * e; }
        else if (id === 2) { const e = clamp(t / 0.7, 0, 1); rootRy = e * Math.PI * 2; lx[1] = -0.4 * Math.sin(e * Math.PI); kn[1] = 0.6; shz = [0.6, 0.6]; }
        else if (id === 3) { const e = bell(0, 0.08, 0.35); lx[1] = -0.7 * e; kn[1] = 0.3; an_[1] = -0.6 * e; }
        else if (id === 4) { const e = bell(0, 0.12, 0.4); lx[1] = 0.8 * e; kn[1] = 1.8 * e; an_[1] = 0.8 * e; lean = -0.1 * e; }
        else { // feinte de frappe : grand armé de la jambe, puis le pied passe au-dessus du ballon
          const e = bell(0, 0.13, 0.26), f = bell(0.13, 0.24, 0.4);
          lx[1] = 0.75 * e - 0.35 * f; kn[1] = 1.4 * e + 0.5 * f; an_[1] = -0.3 * f; lx[0] = -0.12 * e; kn[0] = 0.3 * (e + f);
          shx = [0.5 * e, -0.45 * e]; shz = [0.45 * (e + f), 0.45 * (e + f)]; spineY = 0.3 * e - 0.15 * f; lean = 0.12 + 0.1 * f;
        }
        break;
      }
      case A.DIVE: {
        const e = k(0, 0.22), side = v.side || 0, h = clamp(v.h || 1, 0.3, 2.1);
        if (!side) { hipsY += 0.3 * bell(0, 0.2, 0.6); shx = [-2.9 * e, -2.9 * e]; shz = [0.3, 0.3]; break; }
        rootRz = -side * (Math.PI / 2 - (h - 0.3) * 0.35) * e * (t < 0.85 ? 1 : 1 - k(0.85, 1.0));
        rootY = (h > 0.9 ? (h - 0.9) * 0.5 : 0) * bell(0, 0.25, 0.8) - 0.55 * e * (t < 0.85 ? 1 : 1 - k(0.85, 1));
        shz = side > 0 ? [0.2, 2.8 * e] : [2.8 * e, 0.2]; shx = [-0.4 * e, -0.4 * e]; el = [-0.1, -0.1];
        kn = [0.4 * e, 0.2 * e]; lx = [-0.2 * e, 0.3 * e];
        break;
      }
      case A.HOLD: { shx = [-1.1, -1.1]; el = [-1.2, -1.2]; shz = [-0.05, -0.05]; break; }
      case A.THROW: { const e = bell(0, 0.1, 0.45); shx[1] = -2.6 + 2.2 * k(0.08, 0.3); el[1] = -0.3; spineY = -0.3 * e; lean = 0.2 * e; break; }
      case A.CELEB: {
        const c = (CELEBS[v.animV | 0] || CELEBS[0]).id, run2 = t < 1.6;
        if (c === 'bras') { shx = [-2.8, -2.8]; shz = [0.4, 0.4]; el = [-0.2, -0.2]; headX = -0.3; }
        else if (c === 'avion') { shz = [1.5, 1.5]; shx = [0, 0]; el = [0, 0]; rootRz = Math.sin(t * 2.5) * 0.3; lean = 0.25; }
        else if (c === 'genoux') { if (t > 0.9) { const e = k(0.9, 1.2); hipsY = 0.95 - 0.42 * e; lx = [-0.1 * e, -0.1 * e]; kn = [1.7 * e, 1.7 * e]; an_ = [0.6 * e, 0.6 * e]; lean = -0.45 * e; shx = [-2.4 * e, -2.4 * e]; shz = [0.7, 0.7]; headX = -0.4 * e; } }
        else if (c === 'salut') { if (!run2) { shx[1] = -1.4; shz[1] = 1.4; el[1] = -2.3; headX = -0.1; lean = 0; } }
        else if (c === 'danse') { if (!run2) { const w = Math.sin(t * 9); hipsY = 0.9 + Math.abs(w) * 0.04; spineZ = w * 0.25; shx = [-0.8 + w * 0.6, -0.8 - w * 0.6]; el = [-1.5, -1.5]; kn = [0.3 + w * 0.2, 0.3 - w * 0.2]; } }
        else if (c === 'chut') { if (!run2) { shx[1] = -1.7; shz[1] = 0.55; el[1] = -2.2; headX = 0.1; lean = 0; } }
        else if (c === 'salto') { if (t > 1.6 && t < 2.4) { const e = k(1.6, 2.3); rootRx = -e * Math.PI * 2; rootY = Math.sin(e * Math.PI) * 0.9; kn = [1.6 * Math.sin(e * Math.PI), 1.6 * Math.sin(e * Math.PI)]; lx = [-1 * Math.sin(e * Math.PI), -1 * Math.sin(e * Math.PI)]; } else if (!run2) { shx = [-2.8, -2.8]; shz = [0.3, 0.3]; } }
        if (run2 && c !== 'avion' && c !== 'genoux') { shx = [-2.6 + Math.sin(t * 12) * 0.3, -2.6 - Math.sin(t * 12) * 0.3]; shz = [0.35, 0.35]; }
        break;
      }
    }
    // Fondu vers la pose cible
    T.hipsY = hipsY; T.lean = lean; T.spineY = spineY; T.hipYaw = hipYaw; T.spineZ = spineZ; T.rootRx = rootRx; T.rootRz = rootRz; T.rootY = rootY; T.rootRy = rootRy; T.headX = headX;
    for (let i = 0; i < 2; i++) { T['ab' + i] = abd[i]; T['lx' + i] = lx[i]; T['kn' + i] = kn[i]; T['an' + i] = an_[i]; T['shx' + i] = shx[i]; T['shz' + i] = shz[i]; T['el' + i] = el[i]; }
    const fast = an === A.RUN ? 18 : 26, a = 1 - Math.exp(-fast * dt), C = this.cur;
    for (const key in T) C[key] = C[key] == null ? T[key] : C[key] + (T[key] - C[key]) * (key === 'rootRy' || key === 'rootRx' ? 1 : a);
    this.hips.position.y = C.hipsY + C.rootY; this.hips.rotation.set(C.lean * 0.4 + C.rootRx, C.rootRy + C.hipYaw, C.rootRz);
    this.spine.rotation.set(C.lean * 0.6, C.spineY, C.spineZ);
    this.head.rotation.set(-C.lean * 0.7 + C.headX, -(C.spineY + C.hipYaw) * 0.85 + this.lookY, 0);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1, L = this.leg[i], R = this.arm[i];
      L.hp.rotation.set(-C['lx' + i] - C.lean * 0.4, -C.hipYaw, s * (0.03 + C['ab' + i])); L.kn.rotation.x = C['kn' + i]; L.an.rotation.x = -C['an' + i] - C['kn' + i] * 0.25;
      R.sh.rotation.set(C['shx' + i], 0, s * C['shz' + i]); R.el.rotation.x = C['el' + i]; R.hand.rotation.x = C['el' + i] * -0.15;
    }
    if (this.tail) this.tail.rotation.x = 0.35 + run * 0.6 + Math.sin(ph * 2) * 0.15 * run;
  }
}

// Ballon : texture de ballon de futsal (pentagones dessinés)
export function ballMesh() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#16161a';
  const pent = (x, y, r) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); };
  for (let i = 0; i < 5; i++) { pent(i * 51 + 25, 30, 13); pent(i * 51 + 50, 96, 13); }
  g.fillStyle = '#ff4d2e'; for (let i = 0; i < 5; i++) g.fillRect(i * 51 + 10, 60, 30, 6);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(i * 25.6, 0); g.lineTo(i * 25.6 + 12, 128); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }));
  m.castShadow = true; return m;
}

// Personnages : corps articulé (hanches, buste, bras, jambes), apparence réglable, animations calculées.
import * as THREE from 'three';
import { SKINS, HAIR_COLORS, SHOE_COLORS, KIT_COLORS, CELEBS } from './data.js';
import { A } from './sim.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const S = (r, ...a) => new THREE.SphereGeometry(r, ...a);
const capsule = (r, l, seg = 6) => new THREE.CapsuleGeometry(r, l, seg, 14);
const std = (c, r = 0.75, opt = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0 }, opt));
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const joint = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const kitHex = i => KIT_COLORS[i] || '#ffffff';

// Maillot dessiné sur une texture : motif, couleurs, numéro au dos, petit numéro devant.
const TEX = new Map();
export function shirtTexture(kit, num) {
  const key = JSON.stringify([kit.pat, kit.c1, kit.c2, num, kit.sym, kit.shape]);
  if (TEX.has(key)) return TEX.get(key);
  const W = 256, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), c1 = kitHex(kit.c1), c2 = kitHex(kit.c2);
  g.fillStyle = c1; g.fillRect(0, 0, W, H); g.fillStyle = c2;
  // u : tour du buste (0 = devant pour une CapsuleGeometry tournée), v : hauteur
  if (kit.pat === 'rayures') for (let x = 0; x < W; x += 32) g.fillRect(x, 0, 14, H);
  else if (kit.pat === 'cerceaux') for (let y = 20; y < H; y += 46) g.fillRect(0, y, W, 20);
  else if (kit.pat === 'moitie') { g.fillRect(0, 0, W / 4, H); g.fillRect(W * 3 / 4, 0, W / 4, H); }
  else if (kit.pat === 'bande') g.fillRect(0, H * 0.42, W, H * 0.16);
  else if (kit.pat === 'diagonale') { g.beginPath(); g.moveTo(0, H * 0.25); g.lineTo(W / 2, H * 0.75); g.lineTo(W / 2, H * 0.95); g.lineTo(0, H * 0.45); g.fill(); g.beginPath(); g.moveTo(W / 2, H * 0.25); g.lineTo(W, H * 0.75); g.lineTo(W, H * 0.95); g.lineTo(W / 2, H * 0.45); g.fill(); }
  else if (kit.pat === 'damier') for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g.fillRect(x * 32, y * 32, 32, 32);
  else if (kit.pat === 'epaules') g.fillRect(0, 0, W, H * 0.24);
  // Col
  g.fillStyle = c2; g.fillRect(0, 0, W, 8);
  // Numéro dans le dos (u = 0.5 → milieu du dos)
  const light = new THREE.Color(c1).getHSL({}).l, nc = light > 0.6 ? '#151515' : '#ffffff';
  const numTxt = String(num ?? '');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 96px "Arial Black",Impact,system-ui,sans-serif';
  g.lineWidth = 8; g.strokeStyle = kit.pat === 'uni' ? c2 : c1; g.strokeText(numTxt, W * 0.5, H * 0.5); g.fillStyle = nc; g.fillText(numTxt, W * 0.5, H * 0.5);
  // Devant : petit numéro et écusson
  g.font = '900 30px "Arial Black",Impact,sans-serif'; g.fillText(numTxt, W * 0.93, H * 0.3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  TEX.set(key, t); return t;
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
// Volume de révolution : points [rayon, hauteur], aplati en x / z (forme du corps). open : tube sans fond (manches, short).
function lathe(pts, sx = 1, sz = 1, seg = 16, open = false) {
  if (pts[0][1] > pts[pts.length - 1][1]) pts = pts.slice().reverse(); // de bas en haut : faces vers l'extérieur
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, open ? r : 0.0001), y)), seg);
  g.scale(sx, 1, sz); g.computeVertexNormals(); return g;
}
// Chaussure : profil de côté (talon → pointe) extrudé dans la largeur, bords arrondis
function shoeGeo(kind) {
  const sh = new THREE.Shape(), hi = kind === 'montante' ? 0.11 : 0.05, toe = kind === 'vitesse' ? 0.2 : 0.185;
  sh.moveTo(-0.07, -0.056); sh.lineTo(toe - 0.02, -0.056); sh.quadraticCurveTo(toe + 0.012, -0.05, toe, -0.022);
  sh.quadraticCurveTo(toe - 0.02, 0.0, 0.1, 0.006); sh.quadraticCurveTo(0.04, 0.02, 0.03, hi); sh.lineTo(-0.045, hi);
  sh.quadraticCurveTo(-0.085, hi * 0.4, -0.075, -0.03); sh.quadraticCurveTo(-0.074, -0.056, -0.07, -0.056);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.062, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -0.031); g.rotateY(-Math.PI / 2); g.scale(0.92, 0.95, 0.92); g.computeVertexNormals(); return g;
}

export class Player {
  // ap : apparence du joueur ; kit : tenue de l'équipe { pat, c1, c2, shorts, socks } ; gk : gardien (gants, maillot à part)
  constructor(ap, kit, num, gk = false, name = '') {
    this.root = new THREE.Group();
    this.ap = ap; this.kit = kit; this.gk = gk; this.num = num;
    this.cur = {}; this.phase = 0; this.lookY = 0; this.lean = 0; this.prevFace = 0;
    this.build();
  }
  build() {
    const ap = this.ap, kit = this.kit, f = ap.sex === 'f', h = ap.h || 1;
    const skin = std(SKINS[ap.skin] || SKINS[2], 0.55), hair = std(HAIR_COLORS[ap.hc] || '#222', 0.85);
    const shirtKit = this.gk ? { pat: 'uni', c1: kit.gk != null ? kit.gk : 4, c2: 3 } : kit;
    const shirt = std('#fff', 0.78, { map: shirtTexture(shirtKit, this.num) });
    const shirtPlain = std(kitHex(shirtKit.c1), 0.78), shorts = std(kitHex(this.gk ? 3 : kit.shorts), 0.75), socks = std(kitHex(this.gk ? 3 : kit.socks), 0.85);
    const shoeM = std(SHOE_COLORS[ap.sc] || '#fff', 0.4), sole = std(ap.shoe === 'retro' ? '#e9e2cf' : '#16171a', 0.7);
    this.mats = { skin, hair, shirt, shorts, socks, shoeM };
    const R = this.root; R.scale.setScalar(h);
    const W = f ? 0.92 : 1; // carrure
    // Hanches (pivot du corps) à 0.95 m
    const hips = this.hips = joint(0, 0.95, 0); R.add(hips);
    hips.add(mesh(G('pelvis' + f, () => lathe([[0, -0.13], [0.13, -0.12], [f ? 0.165 : 0.155, -0.06], [f ? 0.165 : 0.155, 0.02], [0.15, 0.09], [0, 0.1]], 1.05, 0.72)), shorts));
    // Buste : taille fine, poitrine, épaules (le maillot recouvre le haut du short)
    const spine = this.spine = joint(0, 0.06, 0); hips.add(spine);
    const torso = mesh(G('torso' + f, () => lathe(f
      ? [[0.15, -0.12], [0.14, 0.0], [0.13, 0.1], [0.15, 0.22], [0.16, 0.3], [0.155, 0.38], [0.14, 0.44], [0.09, 0.5], [0.055, 0.52]]
      : [[0.155, -0.12], [0.15, 0.0], [0.15, 0.1], [0.165, 0.22], [0.18, 0.32], [0.18, 0.4], [0.16, 0.46], [0.1, 0.51], [0.058, 0.53]], f ? 1.05 : 1.16, f ? 0.68 : 0.66, 20)), shirt);
    spine.add(torso);
    for (const s of [-1, 1]) spine.add(mesh(G('delt' + f, () => { const g = S(0.068 * W, 14, 10); g.scale(1, 0.9, 1); return g; }), shirtPlain, s * (f ? 0.165 : 0.195), 0.445, 0));
    // Cou, tête
    const neck = joint(0, 0.52, 0); spine.add(neck);
    neck.add(mesh(G('neck' + f, () => new THREE.CylinderGeometry(f ? 0.042 : 0.05, f ? 0.05 : 0.06, 0.12, 12)), skin, 0, 0.04, 0));
    const head = this.head = joint(0, 0.1, 0); neck.add(head);
    head.add(mesh(G('skull' + f, () => { const g = S(0.102, 24, 18); g.scale(f ? 0.88 : 0.92, 1.08, 1.02); return g; }), skin, 0, 0.085, -0.008));
    head.add(mesh(G('face' + f, () => lathe([[0, -0.07], [0.03, -0.065], [f ? 0.055 : 0.064, -0.035], [f ? 0.072 : 0.08, 0.0], [0.085, 0.04], [0.082, 0.07], [0, 0.075]], f ? 0.95 : 1.0, 0.95, 18)), skin, 0, 0.045, 0.018));
    head.add(mesh(G('nose', () => { const g = S(0.016, 8, 6); g.scale(0.9, 1.6, 1.1); return g; }), skin, 0, 0.06, 0.107));
    head.add(mesh(G('mouth', () => { const g = new THREE.CapsuleGeometry(0.004, 0.026, 2, 6); g.rotateZ(Math.PI / 2); return g; }), std('#6b2b2b', 0.6), 0, 0.024, 0.091)).children.at(-1).castShadow = false;
    const white = std('#f4f1ea', 0.3), iris = std(['#3a2414', '#1d1410', '#3c5a7a', '#3e6b3a'][(ap.skin + ap.hc) % 4], 0.25);
    for (const s of [-1, 1]) {
      head.add(mesh(G('ear', () => { const g = S(0.024, 10, 8); g.scale(0.45, 1, 0.75); return g; }), skin, s * 0.092, 0.07, -0.005));
      const e = mesh(G('eyeW', () => { const g = S(0.015, 12, 8); g.scale(1.2, 0.85, 0.6); return g; }), white, s * 0.034, 0.083, 0.095); e.castShadow = false; head.add(e);
      const ir = mesh(G('iris', () => S(0.0085, 10, 8)), iris, s * 0.034, 0.083, 0.1035); ir.castShadow = false; head.add(ir);
      const brow = mesh(G('brow', () => { const g = new THREE.CapsuleGeometry(0.004, 0.028, 2, 6); g.rotateZ(Math.PI / 2); return g; }), hair, s * 0.035, 0.104, 0.102); brow.rotation.z = -s * 0.12; brow.castShadow = false; head.add(brow);
    }
    this.buildHair(head, hair, f);
    if (ap.beard && ap.beard !== 'non' && !f) {
      const bm = ap.beard === 'pleine' ? G('beardF', () => { const g = S(0.084, 16, 10, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54); g.scale(1.06, 0.95, 1.12); return g; })
        : ap.beard === 'bouc' ? G('beardG', () => { const g = S(0.028, 10, 8); g.scale(1, 1.25, 0.8); return g; }) : G('beardL', () => { const g = S(0.081, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5); g.scale(1.04, 0.92, 1.1); return g; });
      head.add(mesh(bm, std(HAIR_COLORS[ap.hc] || '#222', 0.95, { transparent: ap.beard === 'legere', opacity: 0.7 }), 0, ap.beard === 'bouc' ? 0.0 : 0.035, ap.beard === 'bouc' ? 0.085 : 0.012));
    }
    const acc = ap.acc || [];
    if (acc.includes('bandeau')) head.add(mesh(G('band', () => new THREE.TorusGeometry(0.098, 0.013, 6, 24)), std(kitHex(shirtKit.c2), 0.8), 0, 0.13, -0.005)).children.at(-1).rotation.x = Math.PI / 2 - 0.25;
    if (acc.includes('lunettes')) { head.add(mesh(G('gl', () => { const g = new THREE.CapsuleGeometry(0.02, 0.12, 4, 8); g.rotateZ(Math.PI / 2); g.scale(1, 1, 0.5); return g; }), std('#2ad1ff', 0.1, { metalness: 0.6, transparent: true, opacity: 0.85 }), 0, 0.085, 0.1)); head.add(mesh(G('glb', () => new THREE.TorusGeometry(0.1, 0.005, 4, 20, Math.PI)), std('#111', 0.3), 0, 0.09, 0.0)).children.at(-1).rotation.x = Math.PI / 2; }
    // Bras : épaule, coude, main (pouce)
    this.arm = [];
    for (const s of [-1, 1]) {
      const sh = joint(s * (f ? 0.175 : 0.205), 0.43, 0); spine.add(sh);
      const sleeve = acc.includes('manches') || this.gk;
      sh.add(mesh(G('sleeve' + f, () => lathe([[0.07 * W, 0.04], [0.068 * W, -0.06], [0.062 * W, -0.17], [0.058 * W, -0.18]], 1, 1, 14, true)), shirtPlain));
      sh.add(mesh(G('uarm' + f, () => lathe([[0, 0.03], [0.05 * W, 0.0], [0.055 * W, -0.1], [0.048 * W, -0.22], [0.042 * W, -0.29], [0, -0.32]], 1, 1, 12)), skin));
      const el = joint(0, -0.29, 0); sh.add(el);
      el.add(mesh(G('farm' + f, () => lathe([[0, 0.025], [0.042 * W, 0.0], [0.048 * W, -0.06], [0.04 * W, -0.17], [0.032 * W, -0.25], [0, -0.26]], 1, 1, 12)), sleeve ? shirtPlain : skin));
      const hand = joint(0, -0.25, 0); el.add(hand);
      const hm = this.gk ? std('#f2f2f2', 0.6) : skin;
      hand.add(mesh(G(this.gk ? 'glove' : 'palm', () => { const g = S(this.gk ? 0.055 : 0.042, 10, 8); g.scale(0.55, 1.35, 1); g.translate(0, -0.045, 0.005); return g; }), hm));
      hand.add(mesh(G(this.gk ? 'gthumb' : 'thumb', () => { const g = new THREE.CapsuleGeometry(this.gk ? 0.016 : 0.012, 0.03, 2, 6); g.rotateX(-0.5); g.translate(0, -0.03, 0.04); return g; }), hm));
      if (acc.includes('poignets') && !this.gk) el.add(mesh(G('wrist', () => new THREE.CylinderGeometry(0.042, 0.042, 0.05, 12)), std(kitHex(shirtKit.c2), 0.8), 0, -0.2, 0));
      if (acc.includes('brassard') && s < 0) sh.add(mesh(G('armb', () => new THREE.CylinderGeometry(0.069, 0.067, 0.05, 14)), std('#ffd21f', 0.6), 0, -0.13, 0));
      this.arm.push({ sh, el, hand });
    }
    // Jambes : short, cuisse, mollet, chaussette, chaussure
    this.leg = [];
    const high = acc.includes('chaussettes') || this.gk;
    for (const s of [-1, 1]) {
      const hp = joint(s * (f ? 0.092 : 0.088), -0.03, 0); hips.add(hp);
      hp.add(mesh(G('short' + f, () => lathe([[0.092, 0.06], [0.094, -0.06], [0.09, -0.2], [0.087, -0.22]], 1, 1, 14, true)), shorts));
      hp.add(mesh(G('thigh' + f, () => lathe([[0, 0.03], [0.08, 0.0], [0.082, -0.1], [0.074, -0.25], [0.06, -0.38], [0.052, -0.44], [0, -0.47]], 1, 0.95, 14)), skin));
      const kn = joint(0, -0.43, 0); hp.add(kn);
      kn.add(mesh(G('calf' + f, () => lathe([[0, 0.03], [0.052, 0.0], [0.06, -0.1], [0.055, -0.18], [0.042, -0.3], [0.034, -0.4], [0, -0.43]], 1, 1, 14)), skin));
      kn.add(mesh(G(high ? 'sockH' : 'sockL', () => lathe(high ? [[0.062, -0.06], [0.064, -0.1], [0.059, -0.18], [0.046, -0.3], [0.039, -0.43]] : [[0.046, -0.3], [0.039, -0.43]], 1, 1, 14, true)), socks));
      const an = joint(0, -0.41, 0); kn.add(an);
      an.add(mesh(G('shoe' + ap.shoe, () => shoeGeo(ap.shoe)), shoeM));
      an.add(mesh(G('sole' + ap.shoe, () => { const g = new THREE.BoxGeometry(0.085, 0.016, 0.255); g.translate(0, -0.064, 0.055); return g; }), sole));
      this.leg.push({ hp, kn, an });
    }
    // Ombre douce sous les pieds
    const sh = new THREE.Mesh(G('blob', () => { const g = new THREE.CircleGeometry(0.42, 20); g.rotateX(-Math.PI / 2); return g; }), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
    sh.position.y = 0.012; sh.renderOrder = 1; this.blob = sh; R.add(sh);
  }
  buildHair(head, hair, f) {
    const id = this.ap.hair, add = (g, x = 0, y = 0, z = 0) => { const m = mesh(g, hair, x, y, z); head.add(m); return m; };
    const cap = (k, sc = 1.06, phi = 0.62) => G('cap' + k, () => { const g = S(0.107, 20, 14, 0, Math.PI * 2, 0, Math.PI * phi); g.scale(0.95 * sc, 1.12 * sc, 1.02 * sc); g.rotateX(-0.38); return g; });
    if (id === 'chauve') return;
    if (id === 'rase') { const m = add(cap('r', 1.01, 0.5), 0, 0.085, -0.005); m.material = std(HAIR_COLORS[this.ap.hc], 0.95, { transparent: true, opacity: 0.55 }); return; }
    if (id === 'court' || id === 'degrade') { add(cap('c', id === 'degrade' ? 1.03 : 1.07, id === 'degrade' ? 0.4 : 0.47), 0, 0.09, -0.008); if (id === 'degrade') add(cap('d2', 1.01, 0.5), 0, 0.085, -0.004).material = std(HAIR_COLORS[this.ap.hc], 0.95, { transparent: true, opacity: 0.6 }); return; }
    if (id === 'boucles') { add(cap('b', 1.12, 0.47), 0, 0.1, -0.01); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(G('curl', () => S(0.03, 8, 6)), Math.cos(a) * 0.09, 0.16 + Math.sin(i * 2.1) * 0.02, Math.sin(a) * 0.09 - 0.01); } return; }
    if (id === 'afro') { add(G('afro', () => { const g = S(0.17, 18, 14); g.scale(1, 0.85, 1); return g; }), 0, 0.15, -0.02); return; }
    if (id === 'crete') { add(cap('r2', 1.01, 0.5), 0, 0.085, -0.005).material = std(HAIR_COLORS[this.ap.hc], 0.95, { transparent: true, opacity: 0.4 }); add(G('crest', () => { const g = new THREE.BoxGeometry(0.035, 0.07, 0.22); g.translate(0, 0.02, 0); return g; }), 0, 0.19, -0.01); return; }
    if (id === 'meches') { add(cap('m', 1.08, 0.48), 0, 0.09, -0.008); for (let i = 0; i < 5; i++) add(G('spike', () => new THREE.ConeGeometry(0.03, 0.09, 6)), (i - 2) * 0.035, 0.2, 0.03 - Math.abs(i - 2) * 0.01).rotation.x = 0.5; return; }
    // Coiffures longues
    add(cap('l', 1.08, 0.52), 0, 0.09, -0.008);
    if (id === 'long') { add(G('longback', () => { const g = capsule(0.1, 0.16); g.scale(1.05, 1, 0.55); return g; }), 0, -0.02, -0.06); }
    if (id === 'queue') { const t = add(G('tail', () => { const g = capsule(0.035, 0.2); return g; }), 0, 0.03, -0.14); t.rotation.x = 0.35; this.tail = t; }
    if (id === 'tresses') for (let i = 0; i < 6; i++) { const t = add(G('braid', () => capsule(0.016, 0.24, 3)), (i - 2.5) * 0.03, -0.02, -0.085); t.rotation.x = 0.15; }
    if (id === 'chignon') add(G('bun', () => S(0.055, 12, 10)), 0, 0.17, -0.08);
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
    const st = 0.3 + run * 0.7; // amplitude de la foulée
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
    } else { // attente : prêt à jouer, appuis qui bougent légèrement
      const br = Math.sin(performance.now() / 650 + this.root.id) * 0.012;
      hipsY = 0.925 + br; kn = [0.22, 0.2]; lx = [0.12, 0.08]; an_ = [-0.1, -0.08]; el = [-0.45, -0.4]; shz = [0.17, 0.17]; lean = 0.1; abd = [0.06, 0.06];
    }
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
        else { const e = bell(0, 0.12, 0.4); lx[1] = 0.8 * e; kn[1] = 1.8 * e; an_[1] = 0.8 * e; lean = -0.1 * e; }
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

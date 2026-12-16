// Géométrie des joueurs : volumes lisses calculés (corps, tête sculptée, cheveux, mains, chaussures).
// Tout est construit par programme : aucune image ni aucun modèle externe.
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (d2, s) => Math.exp(-d2 / s);

// Interpolation de Catmull-Rom d'une suite de valeurs (courbe lisse qui passe par chaque point)
function cr(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
function sampleProfile(P, sub) {
  const out = [], keys = Object.keys(P[0]);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < sub; k++) { const t = k / sub, o = {}; for (const key of keys) o[key] = cr(a[key] ?? b[key], b[key], c[key], d[key] ?? c[key], t); out.push(o); }
  }
  out.push(Object.assign({}, P[P.length - 1]));
  return out;
}

// Volume « tube » le long de l'axe y : chaque section est une super-ellipse (n = 2 : ellipse ; plus grand : plus carré).
// Profil : [{ y, w, d, n, x, z }] (demi-largeur, demi-profondeur, exposant, décalage du centre).
// u = 0 devant (+z), comme les maillots. Les bouts se ferment si w et d y valent ~0.
// Niveau de détail (réglage Qualité) : 0 bas, 1 moyen, 2 haut
let DETAIL = 2;
export function setDetail(q) { DETAIL = q === 'low' ? 0 : q === 'med' ? 1 : 2; }
export const detail = () => DETAIL;
const det = (n, min) => Math.max(min, Math.round(n * [0.55, 0.75, 1][DETAIL]));
export function tube(profile, { seg = 28, sub = 3, uvScale = 1 } = {}) {
  seg = det(seg, 8); sub = Math.min(sub, DETAIL ? 3 : 2);
  const P = sampleProfile(profile.map(p => Object.assign({ n: 2, x: 0, z: 0, d: p.w }, p)), sub);
  const rings = P.length, cols = seg + 1;
  const pos = new Float32Array(rings * cols * 3), uv = new Float32Array(rings * cols * 2), idx = [];
  const y0 = P[0].y, y1 = P[rings - 1].y;
  for (let i = 0; i < rings; i++) {
    const p = P[i], e = 2 / Math.max(1, p.n);
    for (let j = 0; j < cols; j++) {
      const f = j / seg * Math.PI * 2, s = Math.sin(f), c = Math.cos(f);
      const sx = Math.sign(s) * Math.abs(s) ** e, sz = Math.sign(c) * Math.abs(c) ** e, k = (i * cols + j);
      pos[k * 3] = p.x + Math.max(0.0004, p.w) * sx; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z + Math.max(0.0004, p.d) * sz;
      uv[k * 2] = j / seg; uv[k * 2 + 1] = ((p.y - y0) / ((y1 - y0) || 1)) * uvScale;
    }
  }
  const up = y1 > y0;
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
    if (up) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  // Couture (u = 0 et u = 1) : même normale des deux côtés, sinon on voit une ligne devant
  const n = g.attributes.normal.array;
  for (let i = 0; i < rings; i++) {
    const a = (i * cols) * 3, b = (i * cols + seg) * 3;
    for (let k = 0; k < 3; k++) { const m = (n[a + k] + n[b + k]) / 2; n[a + k] = n[b + k] = m; }
  }
  return g;
}

/* ---------- Tête ---------- */
// Point de la tête pour une direction (x, y, z) de la sphère unité (z : devant). f : visage féminin.
export function headPoint(x, y, z, f) {
  const sx = f ? 0.073 : 0.077, sy = f ? 0.116 : 0.121, sz = f ? 0.096 : 0.1;
  // Avant de la tête aplati : le visage est presque vertical du front au menton
  const zf = z > 0 ? Math.pow(z, 0.6 - 0.12 * Math.max(0, -y)) : z;
  let px = x * sx, py = y * sy, pz = zf * sz * (z > 0 ? 0.97 : 1);
  const front = sstep(0.35, 0.85, z);
  if (y < 0) {
    const t = -y;
    px *= 1 - (f ? 0.26 : 0.17) * t ** 1.6;                       // mâchoire qui s'affine vers le menton
    if (z < 0.2) pz *= 1 - 0.5 * t ** 1.3 * sstep(0.2, -0.5, z);   // l'arrière du bas de la tête rentre dans la nuque
    pz *= 1 - 0.1 * t * t * front;
  }
  if (z < 0 && y > -0.3) pz *= 1 + 0.07 * sstep(-0.3, 0.2, y) * sstep(0, -0.6, z); // occiput
  px *= 1 - 0.05 * Math.max(0, y);                                 // tempes
  // Mâchoire plus carrée chez les hommes (angle de la mâchoire sous les oreilles)
  if (!f) { const ja = gauss((y + 0.55) ** 2, 0.03) * sstep(-0.2, 0.45, z) * sstep(0.35, 0.8, Math.abs(x)); px += Math.sign(x) * 0.006 * ja; }
  // Arête du nez, bout, narines (ailes)
  const nb = gauss(x * x, 0.0028) * sstep(0.05, -0.08, y) * sstep(-0.33, -0.2, y) * front;
  pz += (f ? 0.018 : 0.022) * nb * (0.55 + 0.45 * sstep(0.0, -0.26, y));
  pz += (f ? 0.008 : 0.011) * gauss(x * x, 0.004) * gauss((y + 0.27) ** 2, 0.0035) * front;          // bout du nez
  const al = gauss((Math.abs(x) - 0.085) ** 2, 0.0018) * gauss((y + 0.3) ** 2, 0.0022) * front;   // ailes du nez
  px += Math.sign(x) * 0.003 * al; pz += 0.007 * al;
  pz -= 0.002 * gauss(x * x, 0.006) * gauss((y + 0.345) ** 2, 0.0015) * front;                       // sous le nez
  pz += 0.0025 * gauss(x * x, 0.0015) * gauss((y + 0.4) ** 2, 0.004) * front;                       // sillon au-dessus de la lèvre
  // Orbites creusées, arcade sourcilière, pommettes
  for (const s of [-1, 1]) pz -= 0.008 * gauss((x - s * 0.36) ** 2, 0.016) * gauss((y - 0.05) ** 2, 0.01) * front;
  pz += (f ? 0.003 : 0.007) * gauss((y - 0.16) ** 2, 0.004) * sstep(0.6, 0.95, z) * (Math.abs(x) < 0.6 ? 1 : 0.4);
  pz -= 0.002 * gauss(x * x, 0.004) * gauss((y - 0.13) ** 2, 0.004) * front;                      // entre les sourcils
  const cb = gauss((Math.abs(x) - 0.55) ** 2, 0.04) * gauss((y + 0.08) ** 2, 0.03) * sstep(0.2, 0.7, z);
  px += Math.sign(x) * 0.003 * cb; pz += 0.002 * cb;
  // Lèvres (haut et bas), fente de la bouche, coins, menton
  pz += (f ? 0.005 : 0.0038) * gauss(x * x, 0.05) * gauss((y + 0.465) ** 2, 0.0016) * front;
  pz += (f ? 0.0055 : 0.0045) * gauss(x * x, 0.045) * gauss((y + 0.535) ** 2, 0.0018) * front;
  pz -= 0.0025 * gauss(x * x, 0.06) * gauss((y + 0.5) ** 2, 0.0003) * front;
  pz -= 0.003 * gauss(x * x, 0.02) * gauss((y + 0.62) ** 2, 0.002) * front;                       // creux sous la lèvre
  pz += (f ? 0.005 : 0.009) * gauss(x * x, f ? 0.02 : 0.045) * gauss((y + 0.74) ** 2, 0.012) * front; // menton
  return [px, py, pz];
}
const sphereDirs = (() => { const c = {}; return (w, h) => c[w + 'x' + h] || (c[w + 'x' + h] = new THREE.SphereGeometry(1, w, h)); })();

// Construit une surface à partir de la sphère : fn(dir) → [x, y, z, r, g, b]
function fromSphere(w, h, fn) {
  const base = sphereDirs(w, h), src = base.attributes.position.array, n = src.length / 3;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // Plus de sommets sur le visage : on resserre les directions vers l'avant (azimut) et vers la hauteur des yeux (latitude)
    const x0 = src[i * 3], y0 = src[i * 3 + 1], z0 = src[i * 3 + 2];
    const a = Math.atan2(x0, z0), pol = Math.acos(clamp(y0, -1, 1)) - Math.PI * 0.53;
    const a2 = Math.sign(a) * Math.PI * Math.pow(Math.abs(a) / Math.PI, 1.6);
    const lim = pol < 0 ? Math.PI * 0.53 : Math.PI * 0.47, p2 = Math.sign(pol) * lim * Math.pow(Math.abs(pol) / lim, 1.3) + Math.PI * 0.53;
    const sp = Math.sin(p2), o = fn(Math.sin(a2) * sp, Math.cos(p2), Math.cos(a2) * sp);
    pos[i * 3] = o[0]; pos[i * 3 + 1] = o[1]; pos[i * 3 + 2] = o[2];
    col[i * 3] = o[3] ?? 1; col[i * 3 + 1] = o[4] ?? 1; col[i * 3 + 2] = o[5] ?? 1;
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(base.index.clone());
  g = mergeVertices(g, 1e-6); g.computeVertexNormals();
  return g;
}

// Hauteur de la limite des cheveux selon l'angle autour de la tête (0 : front, ±π : nuque)
function hairline(a, low) {
  const t = Math.abs(a);
  const k = [[0, 0.6], [0.55, 0.54], [1.0, 0.3], [1.35, 0.2], [1.62, 0.24], [1.95, 0.0], [2.4, -0.3], [Math.PI, -0.42]];
  let v = k[k.length - 1][1];
  for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) { const u = sstep(k[i][0], k[i + 1][0], t); v = k[i][1] + (k[i + 1][1] - k[i][1]) * u; break; }
  return v - (low || 0);
}

// Tête complète (visage, sourcils, lèvres, barbe de quelques jours en couleur de sommet)
export function headGeo(o) {
  const { f, skin, hair, beard } = o, sk = new THREE.Color(skin), hc = new THREE.Color(hair);
  const rel = (c, k) => [clamp(c.r / Math.max(0.02, sk.r), 0, 2.2) * k + (1 - k), clamp(c.g / Math.max(0.02, sk.g), 0, 2.2) * k + (1 - k), clamp(c.b / Math.max(0.02, sk.b), 0, 2.2) * k + (1 - k)];
  const lip = new THREE.Color(f ? '#b8545a' : '#a8625a').lerp(sk, f ? 0.25 : 0.45);
  return fromSphere(det(64, 32), det(52, 24), (x, y, z) => {
    const p = headPoint(x, y, z, f);
    let c = [1, 1, 1];
    const mix = (t, k) => { if (k <= 0) return; for (let i = 0; i < 3; i++) c[i] = c[i] * (1 - k) + t[i] * k; };
    const front = sstep(0.4, 0.85, z);
    // Joues légèrement rosées, cernes plus sombres
    mix([1.03, 0.94, 0.92], 0.5 * gauss((Math.abs(x) - 0.42) ** 2, 0.03) * gauss((y + 0.2) ** 2, 0.02) * front);
    mix([0.92, 0.88, 0.9], 0.25 * gauss((Math.abs(x) - 0.33) ** 2, 0.008) * gauss((y + 0.04) ** 2, 0.0015) * front);
    // Narines, coin intérieur des yeux, ombre du sillon nez-joue
    mix([0.62, 0.5, 0.5], 0.55 * gauss((Math.abs(x) - 0.05) ** 2, 0.0004) * gauss((y + 0.33) ** 2, 0.0003) * sstep(0.85, 0.97, z));
    // Lèvres
    mix(rel(lip, 1), sstep(0.2, 0.6, gauss(x * x, f ? 0.05 : 0.045) * gauss((y + 0.5) ** 2, f ? 0.0032 : 0.0026)) * front);
    mix([0.7, 0.52, 0.5], 0.5 * gauss(x * x, 0.055) * gauss((y + 0.5) ** 2, 0.00025) * front); // fente de la bouche
    // Sourcils
    for (const s of [-1, 1]) {
      const dx = x - s * 0.37, arch = 0.165 + 0.025 * gauss(dx * dx, 0.03) - 0.02 * (dx * s > 0.14 ? (dx * s - 0.14) * 4 : 0);
      mix(rel(hc, 1), (f ? 0.85 : 0.95) * sstep(0.2, 0.6, gauss(dx * dx, 0.04) * gauss((y - arch) ** 2, f ? 0.0008 : 0.0014)) * front);
    }
    // Barbe : légère (ombre), bouc, pleine (la pleine a aussi un volume à part)
    if (beard && beard !== 'non' && !f) {
      const jaw = sstep(-0.3, -0.5, y) * sstep(-0.35, 0.1, z), mouthHole = gauss(x * x, 0.02) * gauss((y + 0.5) ** 2, 0.002);
      let m = 0;
      if (beard === 'legere') m = 0.42 * jaw * (1 - mouthHole);
      else if (beard === 'pleine') m = 0.85 * Math.max(jaw, sstep(-0.05, -0.3, y) * gauss((Math.abs(x) - 0.75) ** 2, 0.06)) * (1 - mouthHole);
      else m = 0.9 * (gauss(x * x, 0.035) * sstep(-0.42, -0.6, y) * front + gauss(x * x, 0.06) * gauss((y + 0.43) ** 2, 0.002) * front) * (1 - mouthHole);
      mix(rel(hc, 1), clamp(m, 0, 1));
    }
    return [p[0], p[1], p[2], c[0], c[1], c[2]];
  });
}

// Coque posée sur la tête (cheveux, barbe pleine) : épaisseur selon la direction ; hors de la zone, elle passe sous la peau
function shell(f, thick, color, w = 48, h = 36, skin = null, fade = null) {
  const hc = new THREE.Color(color), sk = skin ? new THREE.Color(skin) : hc, c = new THREE.Color();
  return fromSphere(w, h, (x, y, z) => {
    const p = headPoint(x, y, z, f), r = Math.hypot(p[0], p[1], p[2]) || 1;
    const t = thick(x, y, z), o = t - 0.012 * (1 - clamp(t / 0.0025, 0, 1)); // passe doucement sous la peau au bord
    // Petites variations de teinte (mèches) ; fondu vers la peau sur les côtés rasés
    const v = 0.88 + 0.12 * Math.sin(x * 61 + Math.sin(y * 13) * 2) * Math.sin(z * 37) + 0.05 * Math.sin(y * 140 + x * 30);
    c.copy(hc).multiplyScalar(v); if (fade) c.lerp(sk, clamp(fade(x, y, z), 0, 1));
    return [p[0] + p[0] / r * o, p[1] + p[1] / r * o, p[2] + p[2] / r * o, c.r, c.g, c.b];
  });
}
// Coiffures : épaisseur de la coque selon la direction (x, y, z) sur la tête
export function hairGeo(id, f, color, skin) {
  const az = (x, z) => Math.atan2(x, z);
  const inside = (x, y, z, low = 0, soft = 0.05) => sstep(hairline(az(x, z), low) - soft, hairline(az(x, z), low) + soft, y);
  let fn, fade = null;
  switch (id) {
    case 'chauve': return null;
    case 'rase': fn = (x, y, z) => inside(x, y, z) * 0.0022; fade = () => 0.45; break;
    case 'court': fn = (x, y, z) => inside(x, y, z, 0, 0.08) * (0.005 + 0.007 * sstep(0, 0.8, y)); break;
    case 'degrade': fn = (x, y, z) => { const m = inside(x, y, z, 0, 0.08); return m * (0.0018 + 0.011 * sstep(0.3, 0.75, y)); }; fade = (x, y) => 0.55 * (1 - sstep(0.2, 0.6, y)); break;
    case 'boucles': fn = (x, y, z) => inside(x, y, z, 0.05) * (0.017 + 0.007 * sstep(0.2, 0.9, y) + 0.006 * Math.sin(x * 23) * Math.sin(y * 21 + 1) * Math.sin(z * 19 + 2)); break;
    case 'afro': fn = (x, y, z) => inside(x, y, z, 0.08) * (0.03 + 0.03 * sstep(-0.3, 0.6, y) + 0.003 * Math.sin(x * 29) * Math.sin(y * 27) * Math.sin(z * 31)); break;
    case 'crete': fn = (x, y, z) => { const m = inside(x, y, z); return m * (0.002 + 0.04 * gauss(x * x, 0.012) * sstep(-0.1, 0.5, y) * (z > -0.7 ? 1 : 0.7)); }; fade = x => 0.5 * (1 - gauss(x * x, 0.01)); break;
    case 'meches': fn = (x, y, z) => { const m = inside(x, y, z); return m * (0.01 + 0.022 * sstep(0.35, 0.85, y) * Math.abs(Math.sin(Math.atan2(x, z) * 5) * Math.sin(y * 7 + x * 4))); }; break;
    case 'tresses': fn = (x, y, z) => inside(x, y, z) * (0.006 + 0.006 * Math.max(0, Math.sin(x * 32))); break;
    default: fn = (x, y, z) => inside(x, y, z, 0.12) * (0.012 + 0.006 * sstep(0.2, 0.9, y)); // long, queue, chignon
  }
  return shell(f, fn, color, det(72, 36), det(56, 26), skin, fade);
}
export function beardGeo(color) {
  return shell(false, (x, y, z) => {
    const jaw = sstep(-0.32, -0.5, y) * sstep(-0.3, 0.1, z), side = sstep(0, -0.3, y) * gauss((Math.abs(x) - 0.8) ** 2, 0.05) * sstep(-0.3, 0.2, z);
    const mouth = gauss(x * x, 0.02) * gauss((y + 0.5) ** 2, 0.003);
    const m = Math.max(jaw, side) * (1 - mouth * 1.5);
    return m > 0.05 ? 0.004 + 0.007 * m : 0;
  }, color, det(44, 24), det(34, 18));
}

/* ---------- Main ---------- */
export function handGeo(glove) {
  const k = glove ? 1.3 : 1.12;
  const palm = tube([
    { y: 0.005, w: 0.002, d: 0.002 },
    { y: 0, w: 0.026 * k, d: 0.016 * k, n: 2.4 },
    { y: -0.035, w: 0.037 * k, d: 0.018 * k, n: 3 },
    { y: -0.072, w: 0.039 * k, d: 0.015 * k, n: 3 },
    { y: -0.1, w: 0.035 * k, d: 0.012 * k, n: 2.6 },
    { y: -0.116, w: 0.022 * k, d: 0.009 * k, n: 2.2 },
    { y: -0.121, w: 0.002, d: 0.002 }
  ], { seg: 18, sub: 3 });
  // Doigts légèrement repliés vers la paume (+z)
  const p = palm.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i); if (y > -0.07) continue;
    const a = (-0.07 - y) * (glove ? 5 : 9), r = y + 0.07, z = p.getZ(i);
    p.setY(i, -0.07 + r * Math.cos(a) + z * Math.sin(a)); p.setZ(i, z * Math.cos(a) - r * Math.sin(a));
  }
  palm.computeVertexNormals();
  const thumb = tube([{ y: 0, w: 0.002, d: 0.002 }, { y: -0.004, w: 0.012 * k, d: 0.011 * k }, { y: -0.035, w: 0.01 * k, d: 0.009 * k }, { y: -0.05, w: 0.008 * k, d: 0.007 * k }, { y: -0.054, w: 0.001, d: 0.001 }], { seg: 12, sub: 3 });
  thumb.rotateZ(0.55); thumb.rotateX(-0.6); thumb.translate(0.022 * k, -0.025, 0.012 * k);
  const out = mergeGeometries([palm, thumb]); out.computeVertexNormals();
  return out;
}

/* ---------- Chaussure ---------- */
// Profil du talon à la pointe ; couleurs dans les sommets : tige, semelle, bande décorative.
export function shoeGeo(kind, color, accent, soleCol) {
  const L = kind === 'vitesse' ? 1.04 : 1, hi = kind === 'montante' ? 0.03 : 0;
  // Section : demi-largeur w, demi-hauteur d ; le dessous reste plat (centre décalé de -d)
  const K = [[-0.082, 0.003, 0.003], [-0.078, 0.027, 0.03 + hi * 0.4], [-0.06, 0.038, 0.048 + hi * 0.8], [-0.025, 0.042, 0.054 + hi], [0.02, 0.044, 0.044 + hi * 0.3],
    [0.075 * L, kind === 'vitesse' ? 0.045 : 0.049, 0.032], [0.13 * L, kind === 'vitesse' ? 0.041 : 0.045, 0.024], [0.165 * L, 0.033, 0.019], [0.185 * L, 0.018, 0.013], [0.192 * L, 0.003, 0.004]];
  const prof = K.map(([y, w, d], i) => ({ y, w, d, z: -d, n: i === 0 || i === K.length - 1 ? 2 : 3.1 }));
  const g = tube(prof, { seg: 26, sub: 4 });
  // Le tube est le long de y : on le couche le long de z (pointe vers l'avant), le dessus vers le haut
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  const C = new THREE.Color(color), Ac = new THREE.Color(accent), S = new THREE.Color(soleCol);
  let minY = 1e9; for (let i = 0; i < n; i++) minY = Math.min(minY, p.getY(i));
  for (let i = 0; i < n; i++) {
    let y = p.getY(i); const z = p.getZ(i), x = p.getX(i);
    // Semelle plate
    if (y < minY + 0.012) { y = minY + 0.004 + (y - minY) * 0.5; p.setY(i, y); }
    let c = C;
    if (y < minY + 0.016) c = S;
    else if (Math.abs(x) > 0.03 && Math.abs((y - minY) - 0.03 - (z - 0.02) * 0.25) < 0.006 && z > -0.05 && z < 0.13) c = Ac; // bande sur le côté
    else if (Math.abs(x) < 0.016 && z > 0.0 && z < 0.09 && y - minY > 0.045) c = Ac; // lacets
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.translate(0, -minY - 0.078, 0.035); // la cheville est à l'origine, le dessous à -0.078
  g.computeVertexNormals();
  return g;
}

// Petite texture de tissu (mailles) pour donner du grain aux maillots
let fabric = null;
export function fabricBump() {
  if (fabric) return fabric;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) { const v = 110 + ((x + y) % 4 ? 40 : 0) + Math.random() * 30; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 1.4, 1.4); }
  fabric = new THREE.CanvasTexture(c); fabric.wrapS = fabric.wrapT = THREE.RepeatWrapping; fabric.repeat.set(18, 14);
  return fabric;
}

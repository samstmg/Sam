// Modèles 3D des armes, dessinés d'après de vraies armes.
// Chaque pièce principale (boîtier, crosse, poignée, garde-main, chargeur…) est la vraie silhouette de profil
// de l'arme, extrudée sur son épaisseur, aux vraies proportions (en mètres).
// Repère : l'avant est vers -z, le haut vers +y. Les modèles sont dessinés avec l'axe du canon à y = 0 et la
// détente vers z = 0, puis remontés (DY) pour tomber dans la main du joueur.
// Points nommés utilisés par le jeu : tip (bouche), sight (point de visée), eye (si présent : profondeur de la caméra quand on vise), optic (dessus du rail où se posent les viseurs), hR / hL (mains), port (éjection),
// et les groupes mag (chargeur), pump (pompe), bolt (culasse).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const _m = new THREE.Matrix4(), _e = new THREE.Euler();
const HP = Math.PI / 2;

// Contour de profil : liste de points [z, y], ou [zc, yc, z, y] pour une courbe (point de contrôle puis point d'arrivée).
function outline(pts, path) {
  pts.forEach((p, i) => {
    if (i === 0) path.moveTo(-p[0], p[1]);
    else if (p.length === 4) path.quadraticCurveTo(-p[0], p[1], -p[2], p[3]);
    else path.lineTo(-p[0], p[1]);
  });
  return path;
}

// Pièces d'un même objet, fusionnées par matériau
class Parts {
  constructor() { this.m = new Map(); }
  put(mat, geo, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (rx || ry || rz) geo.applyMatrix4(_m.makeRotationFromEuler(_e.set(rx, ry, rz)));
    geo.translate(x, y, z);
    const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
    g.clearGroups();
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
  }
  box(mat, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.put(mat, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  rbox(mat, w, h, d, r, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.put(mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)), x, y, z, rx, ry, rz); }
  // Cylindre le long de z, de z0 (avant) à z1 (arrière) ; r0 à l'avant, r1 à l'arrière
  tube(mat, r0, z0, z1, x = 0, y = 0, seg = 16, r1 = r0) { const L = Math.abs(z1 - z0); return this.put(mat, new THREE.CylinderGeometry(r0, r1, L, seg), x, y, (z0 + z1) / 2, -HP); }
  xcyl(mat, r, len, x = 0, y = 0, z = 0, seg = 16) { return this.put(mat, new THREE.CylinderGeometry(r, r, len, seg), x, y, z, 0, 0, HP); }
  ycyl(mat, r, len, x = 0, y = 0, z = 0, seg = 12) { return this.put(mat, new THREE.CylinderGeometry(r, r, len, seg), x, y, z); }
  // Profil extrudé : silhouette pts (dans le plan z-y), épaisseur w, centrée sur x. holes : trous (même format).
  ext(mat, pts, w, x = 0, holes = null, b = null) {
    const s = outline(pts, new THREE.Shape());
    if (holes) for (const h of holes) s.holes.push(outline(h, new THREE.Path()));
    b = b === null ? Math.min(0.0025, w * 0.16) : b;
    const d = Math.max(0.0004, w - 2 * b);
    const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 8 });
    geo.translate(0, 0, -d / 2);
    return this.put(mat, geo, x, 0, 0, 0, HP, 0);
  }
  into(group) {
    for (const [mat, list] of this.m) { const g = mergeGeometries(list); list.forEach(x => x.dispose()); group.add(new THREE.Mesh(g, mat)); }
    this.m.clear(); return group;
  }
}

/* ---------- Pièces communes ---------- */
// Rail Picatinny de z0 à z1 posé à la hauteur y (dents tous les 1 cm)
function rail(P, mat, z0, z1, y, x = 0, side = 0) {
  const len = z1 - z0, w = 0.021;
  if (!side) { P.box(mat, w * 0.75, 0.006, len, x, y + 0.003, (z0 + z1) / 2); for (let z = z0 + 0.004; z < z1 - 0.002; z += 0.01) P.box(mat, w, 0.004, 0.0052, x, y + 0.008, z); }
  else { const s = Math.sign(x); P.box(mat, 0.006, w * 0.75, len, x + s * 0.003, y, (z0 + z1) / 2); for (let z = z0 + 0.004; z < z1 - 0.002; z += 0.01) P.box(mat, 0.004, w, 0.0052, x + s * 0.008, y, z); }
}
// Pontet : z0 avant, z1 arrière, yt haut (sous le boîtier), yb bas
function guard(P, mat, z0, z1, yt, yb, t = 0.0045, w = 0.012) {
  const r = Math.min(0.012, (yt - yb) * 0.4);
  P.ext(mat, [[z0, yt + 0.003], [z0, yb + r], [z0, yb, z0 + r, yb], [z1, yb], [z1, yt + 0.003]], w, 0,
    [[[z0 + t, yt], [z0 + t, yb + t + r * 0.6], [z0 + t, yb + t, z0 + t + r * 0.6, yb + t], [z1 - t, yb + t], [z1 - t, yt]]], 0.001);
}
// Queue de détente courbée (haut à y, à z)
function trigger(P, M, z, y, len = 0.024) {
  P.ext(M.steel, [[z - 0.004, y], [z + 0.004, y], [z + 0.001, y - len * 0.5], [z + 0.007, y - len], [z + 0.002, y - len - 0.002], [z - 0.004, y - len * 0.5]], 0.006, 0, null, 0.0008);
}
// Poignée pistolet (contour donné), avec quadrillage sombre au milieu
function grip(P, mat, dark, pts, w = 0.03, tex = null) {
  P.ext(mat, pts, w);
  if (tex) P.ext(dark, tex, w + 0.0016, 0, null, 0.0005);
}
// Cache-flamme « cage » : tube avec fentes
function birdcage(P, M, y, z, r = 0.011, len = 0.045) {
  P.tube(M.metal, r, z, z + len, 0, y);
  for (let a = 0; a < 5; a++) { const ang = a * 1.257 + 0.3; if (Math.sin(ang) < -0.5) continue; P.box(M.dark, 0.003, 0.003, len * 0.6, Math.cos(ang) * r, y + Math.sin(ang) * r, z + len * 0.42); }
}
// Hausse en anneau : trou centré sur (y, z)
function aperture(P, M, y, z, r = 0.006, base = null) {
  const b = base === null ? y - r - 0.008 : base;
  P.ext(M.metal, [[z - 0.005, b], [z + 0.005, b], [z + 0.005, y + r + 0.004], [z - 0.005, y + r + 0.004]], 0.008);
  P.box(M.metal, 0.03, 0.006, 0.02, 0, b + 0.003, z);
  for (const s of [-1, 1]) P.box(M.metal, 0.004, y + r - b, 0.012, s * 0.013, (y + r + b) / 2, z);
  P.box(M.dark, 0.0085, 0.004, 0.011, 0, y, z);
}
// Guidon : poteau dont la pointe est à y, sur une base à « base », avec ses oreilles de protection
function post(P, M, y, z, base, ears = true) {
  P.box(M.metal, 0.003, y - base, 0.004, 0, (y + base) / 2, z);
  if (ears) for (const s of [-1, 1]) P.ext(M.metal, [[z - 0.007, base], [z + 0.007, base], [z + 0.004, y + 0.003], [z - 0.004, y + 0.003]], 0.003, s * 0.009);
}
// Lunette : tube, objectif, oculaire, anneaux et tourelles (centre à y, de z0 à z1)
function scope(P, M, g, y, z0, z1, r = 0.0135, ro = 0.025, re = 0.02, mountY = null, x = 0) {
  const len = z1 - z0;
  P.tube(M.scope, r, z0 + 0.075, z1 - 0.07, x, y, 20);
  P.tube(M.scope, ro, z0, z0 + 0.045, x, y, 22); P.tube(M.scope, r, z0 + 0.045, z0 + 0.075, x, y, 22, ro);
  P.tube(M.scope, re, z1 - 0.045, z1, x, y, 22); P.tube(M.scope, r, z1 - 0.07, z1 - 0.045, x, y, 22, re);
  P.tube(M.dark, ro + 0.0008, z0 + 0.006, z0 + 0.01, x, y, 22);
  const zt = z0 + len * 0.47;
  P.ycyl(M.scope, 0.012, 0.016, x, y + r + 0.006, zt, 16); P.ycyl(M.dark, 0.0125, 0.004, x, y + r + 0.01, zt, 16);
  P.xcyl(M.scope, 0.012, 0.016, x + r + 0.006, y, zt, 16); P.box(M.scope, 0.03, 0.02, 0.04, x, y, zt);
  if (mountY !== null) for (const k of [0.3, 0.7]) {
    const z = z0 + len * k;
    P.ext(M.metal, [[z - 0.01, mountY], [z + 0.01, mountY], [z + 0.008, y], [z - 0.008, y]], 0.022, x);
    P.tube(M.metal, r + 0.003, z - 0.009, z + 0.009, x, y, 20);
    P.box(M.dark, 0.004, 0.006, 0.012, x + 0.013, mountY + 0.006, z);
  }
  const lens = new THREE.Mesh(new THREE.CircleGeometry(ro * 0.86, 22), M.lens); lens.rotation.y = Math.PI; lens.position.set(x, y, z0 - 0.001); g.add(lens);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(re * 0.82, 22), M.lens); eye.position.set(x, y, z1 + 0.001); g.add(eye);
}
// Bipied replié vers l'avant sous le canon (z = articulation)
function bipod(P, M, y, z, len = 0.2, sp = 0.014) {
  P.box(M.metal, 0.034, 0.016, 0.026, 0, y, z);
  for (const s of [-1, 1]) { P.tube(M.metal, 0.0045, z - len, z, s * sp, y - 0.01, 8); P.box(M.dark, 0.012, 0.01, 0.018, s * sp, y - 0.012, z - len); }
}
// Stries (bandes sombres verticales) le long d'une pièce
function stripes(P, M, x, y, h, z0, z1, step, w = 0.0018) { for (let z = z0; z < z1; z += step) for (const s of [-1, 1]) P.box(M.dark, 0.0012, h, w, s * x, y, z); }
const mark = (g, n, x, y, z) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); g.add(o); return o; };
function named(g, n, x, y, z, rx, fn) { const G = new THREE.Group(); G.name = n; G.position.set(x, y, z); G.rotation.x = rx; const Q = new Parts(); fn(Q); Q.into(G); g.add(G); return G; }

// Chargeur droit ou courbe, dessiné depuis son haut (0, 0) : profondeur d (en z), longueur L, courbure c (décalage vers l'avant du bas).
function magPts(d, L, c = 0, foot = 0.006) {
  const f = -d / 2, r = d / 2;
  if (!c) return [[f, 0.002], [r, 0.002], [r + 0.002, -L], [r + 0.002, -L - foot], [f - 0.003, -L - foot], [f - 0.003, -L]];
  return [[f, 0.002], [r, 0.002], [r, -L * 0.3], [r - c * 0.15, -L * 0.75, r - c, -L], [r - c + 0.003, -L - foot], [f - c - 0.003, -L - foot], [f - c - 0.003, -L + 0.004],
    [f - c * 0.3, -L * 0.6, f, -L * 0.18]];
}
function magazine(Q, M, d, L, c, w, ribs = 2) {
  Q.ext(M.mag, magPts(d, L, c, 0), w);
  Q.ext(M.dark, [[-d / 2 - c - 0.004, -L + 0.003], [d / 2 - c + 0.004, -L + 0.003], [d / 2 - c + 0.004, -L - 0.008], [-d / 2 - c - 0.004, -L - 0.008]], w + 0.004);
  for (let i = 1; i <= ribs; i++) { const k = i / (ribs + 1), y = -L * k * 0.9 - 0.012, cz = -c * k * k; Q.box(M.dark, w + 0.0012, 0.0035, d * 0.7, 0, y, cz); }
}

/* ---------- Fusils d'assaut ---------- */
// Famille AR-15 (M4, M16) : boîtier supérieur plat à rail, boîtier inférieur avec puits de chargeur évasé,
// tube de crosse, garde-main à rail (M4) ou rond (M16), guidon en triangle, cache-flamme A2.
function AR(g, P, M, o) {
  const long = !!o.long, zH = -0.175, zF = long ? -0.44 : -0.355, zFSB = zF - 0.01, zT = long ? -0.68 : -0.54, SY = 0.066;
  // Boîtier supérieur
  P.ext(M.body, [[zH, -0.02], [zH, 0.032], [0.075, 0.032], [0.075, 0.004], [0.062, -0.012], [0.03, -0.02]], 0.032);
  rail(P, M.metal, zH + 0.002, 0.073, 0.032);
  P.ext(M.body, [[-0.1, 0.0], [-0.02, 0.0], [0.0, -0.008], [-0.1, -0.012]], 0.036);
  P.box(M.dark, 0.002, 0.016, 0.06, 0.017, 0.008, -0.07); P.box(M.metal, 0.003, 0.004, 0.058, 0.0175, 0.017, -0.07);
  P.tube(M.metal, 0.0075, 0.012, 0.05, 0.02, 0.012, 12); P.tube(M.metal, 0.009, 0.0, 0.012, 0.02, 0.012, 12);
  P.ext(M.body, [[-0.012, 0.004], [0.006, 0.004], [0.012, 0.026], [0.0, 0.03]], 0.012, 0.018);
  P.ext(M.metal, [[0.06, 0.026], [0.09, 0.026], [0.092, 0.034], [0.06, 0.034]], 0.014); P.box(M.metal, 0.04, 0.007, 0.012, 0, 0.03, 0.088);
  // Boîtier inférieur : puits de chargeur, pontet, tampon de crosse
  P.ext(M.body, [[-0.155, -0.02], [0.075, -0.02], [0.075, -0.034], [0.062, -0.045], [0.02, -0.045], [0.018, -0.038], [-0.056, -0.038], [-0.056, -0.072],
    [-0.06, -0.078], [-0.137, -0.078], [-0.142, -0.07], [-0.136, -0.05], [-0.15, -0.034]], 0.03);
  P.ext(M.body, [[-0.058, -0.06], [-0.058, -0.079], [-0.139, -0.079], [-0.139, -0.06]], 0.036);
  P.box(M.dark, 0.0012, 0.03, 0.06, 0.0185, -0.058, -0.098); P.box(M.dark, 0.0012, 0.03, 0.06, -0.0185, -0.058, -0.098);
  guard(P, M.body, -0.056, 0.018, -0.038, -0.072);
  trigger(P, M, -0.02, -0.038);
  P.xcyl(M.metal, 0.005, 0.034, 0, -0.03, 0.03, 10); P.box(M.metal, 0.003, 0.006, 0.02, -0.017, -0.028, 0.035, 0.3);
  P.box(M.metal, 0.004, 0.01, 0.014, 0.017, -0.03, -0.045); P.ext(M.metal, [[-0.04, -0.01], [-0.01, -0.005], [-0.01, -0.016], [-0.04, -0.02]], 0.004, -0.017);
  grip(P, M.poly, M.dark, [[-0.003, -0.036], [0.042, -0.036], [0.05, -0.06], [0.08, -0.136], [0.076, -0.147], [0.04, -0.147], [0.034, -0.14], [0.028, -0.11],
    [0.019, -0.098], [0.02, -0.088], [0.008, -0.07], [0.006, -0.055]], 0.03, [[0.022, -0.06], [0.044, -0.06], [0.066, -0.125], [0.046, -0.13]]);
  // Garde-main et canon
  P.tube(M.metal, 0.031, zH - 0.008, zH, 0, 0, 20);
  if (o.hg === 'round') {
    P.ext(M.poly, [[zF, -0.026], [zF, 0.026], [zH - 0.01, 0.03], [zH - 0.01, -0.03]], 0.054, 0, null, 0.012);
    for (let z = zF + 0.02; z < zH - 0.02; z += 0.016) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.03, 0.006, s * 0.0272, 0.0, z);
    P.tube(M.metal, 0.027, zF - 0.006, zF, 0, 0, 20);
  } else {
    P.ext(M.poly, [[zF, -0.025], [zF, 0.025], [zH - 0.008, 0.025], [zH - 0.008, -0.025]], 0.05, 0, null, 0.006);
    rail(P, M.metal, zF + 0.002, zH - 0.01, 0.025);
    rail(P, M.metal, zF + 0.01, zH - 0.02, 0.0, 0.025, 1); rail(P, M.metal, zF + 0.01, zH - 0.02, 0.0, -0.025, 1);
    P.box(M.metal, 0.02, 0.006, -zF + zH - 0.03, 0, -0.028, (zF + zH) / 2 - 0.004);
    for (let z = zF + 0.02; z < zH - 0.02; z += 0.025) P.box(M.dark, 0.0015, 0.008, 0.012, 0.0252, -0.012, z);
  }
  P.tube(M.steel, 0.0085, zT + 0.04, zF, 0, 0, 14); P.tube(M.steel, 0.0095, zF, zH, 0, 0, 14);
  // Embase de guidon (triangle) et tenon de baïonnette
  P.ext(M.metal, [[zFSB + 0.012, -0.012], [zFSB + 0.012, 0.014], [zFSB + 0.002, 0.044], [zFSB + 0.002, 0.052], [zFSB - 0.012, 0.052], [zFSB - 0.016, 0.044],
    [zFSB - 0.018, 0.014], [zFSB - 0.018, -0.012], [zFSB - 0.012, -0.024], [zFSB + 0.008, -0.024]], 0.018);
  P.ext(M.metal, [[zFSB - 0.018, -0.012], [zFSB - 0.045, -0.012], [zFSB - 0.045, -0.02], [zFSB - 0.018, -0.024]], 0.008);
  post(P, M, SY, zFSB - 0.007, 0.052);
  birdcage(P, M, 0, zT, 0.0105, 0.045);
  // Hausse repliable sur le rail
  P.ext(M.metal, [[0.035, 0.034], [0.068, 0.034], [0.064, 0.044], [0.04, 0.044]], 0.024);
  aperture(P, M, SY, 0.05, 0.005, 0.042);
  // Crosse
  if (o.stk === 'a2') {
    P.ext(M.poly, [[0.075, 0.02], [0.36, 0.02], [0.372, 0.014], [0.372, -0.1], [0.36, -0.105], [0.13, -0.052], [0.075, -0.04]], 0.04);
    P.ext(M.dark, [[0.372, 0.018], [0.384, 0.018], [0.384, -0.104], [0.372, -0.104]], 0.044);
    P.box(M.dark, 0.042, 0.002, 0.25, 0, -0.03, 0.24, -0.2);
  } else {
    P.tube(M.metal, 0.0145, 0.075, 0.27, 0, 0.0, 16); P.tube(M.metal, 0.017, 0.075, 0.09, 0, 0.0, 16);
    P.ext(M.poly, [[0.17, 0.02], [0.29, 0.02], [0.302, 0.012], [0.302, -0.088], [0.29, -0.093], [0.235, -0.04], [0.2, -0.03], [0.17, -0.022]], 0.04,
      0, [[[0.225, -0.03], [0.275, -0.025], [0.282, -0.06], [0.26, -0.065]]]);
    P.ext(M.poly, [[0.2, -0.018], [0.24, -0.018], [0.24, -0.038], [0.2, -0.038]], 0.014);
    P.ext(M.dark, [[0.302, 0.016], [0.318, 0.016], [0.318, -0.092], [0.302, -0.092]], 0.044);
  }
  // Chargeur STANAG 30 coups (légèrement courbe)
  named(g, 'mag', 0, -0.074, -0.098, 0.06, Q => magazine(Q, M, 0.062, 0.17, 0.028, 0.023, 3));
  mark(g, 'port', 0.02, 0.01, -0.06); mark(g, 'tip', 0, 0, zT); mark(g, 'hR', 0, -0.09, 0.04);
  mark(g, 'hL', 0, -0.045, -0.27); mark(g, 'sight', 0, SY, 0.05); mark(g, 'optic', 0, 0.043, -0.01);
}

// AK-47 / AKM : boîtier en tôle et couvercle arrondi, hausse à curseur, tube de gaz et garde-main bois,
// guidon dans son capuchon, frein de bouche en biseau, chargeur banane, crosse bois.
function AK(g, P, M, o) {
  const SY = 0.046;
  P.ext(M.body, [[-0.17, -0.031], [-0.17, 0.02], [0.2, 0.02], [0.205, 0.0], [0.205, -0.031]], 0.04);
  P.ext(M.body, [[-0.09, 0.012], [0.19, 0.012], [0.205, 0.022], [0.205, 0.03], [0.19, 0.034], [-0.085, 0.034]], 0.038, 0, null, 0.008);
  P.box(M.metal, 0.012, 0.006, 0.012, 0, 0.035, 0.198);
  for (const z of [0.12, 0.15]) P.box(M.dark, 0.039, 0.0016, 0.006, 0, 0.033, z);
  // Bloc de hausse et curseur
  P.ext(M.metal, [[-0.17, 0.018], [-0.17, 0.036], [-0.14, 0.04], [-0.085, 0.03], [-0.085, 0.018]], 0.032);
  P.ext(M.metal, [[-0.155, 0.038], [-0.09, 0.031], [-0.09, 0.036], [-0.15, SY]], 0.02); P.box(M.metal, 0.022, 0.008, 0.008, 0, SY - 0.002, -0.152);
  P.box(M.dark, 0.004, 0.004, 0.009, 0, SY + 0.001, -0.152);
  // Côté droit : fenêtre d'éjection, levier d'armement, sélecteur, rivets
  P.box(M.dark, 0.002, 0.016, 0.07, 0.0201, 0.006, -0.035);
  P.ext(M.steel, [[-0.11, 0.004], [-0.04, 0.004], [-0.04, 0.016], [-0.11, 0.016]], 0.006, 0.022);
  P.ext(M.steel, [[-0.115, 0.002], [-0.1, 0.002], [-0.1, 0.022], [-0.112, 0.022]], 0.02, 0.032);
  P.ext(M.metal, [[-0.1, 0.012], [-0.08, 0.016], [0.06, 0.012], [0.07, 0.004], [0.06, 0.0], [-0.08, 0.004], [-0.1, -0.012]], 0.003, 0.021);
  for (const [z, y] of [[-0.14, -0.018], [-0.12, -0.022], [0.16, -0.02], [0.18, -0.02], [-0.02, -0.022], [0.04, -0.022]]) for (const s of [-1, 1]) P.xcyl(M.metal, 0.003, 0.041, 0, y, z, 6);
  // Pontet, détente, poignée
  guard(P, M.metal, -0.058, 0.018, -0.031, -0.068, 0.004, 0.011);
  trigger(P, M, -0.022, -0.031);
  P.ext(M.metal, [[-0.068, -0.03], [-0.058, -0.03], [-0.058, -0.048], [-0.066, -0.048]], 0.012);
  grip(P, M.wood2, M.dark, [[0.018, -0.03], [0.054, -0.03], [0.06, -0.045], [0.096, -0.128], [0.09, -0.137], [0.058, -0.137], [0.05, -0.128], [0.03, -0.075], [0.022, -0.06]], 0.03,
    [[0.034, -0.05], [0.05, -0.05], [0.078, -0.115], [0.062, -0.118]]);
  // Crosse (bois) ou crosse repliable (métal)
  if (o.fold) {
    for (const s of [-1, 1]) P.ext(M.metal, [[0.2, 0.012], [0.44, -0.008], [0.44, -0.016], [0.2, 0.002]], 0.006, s * 0.016);
    for (const s of [-1, 1]) P.ext(M.metal, [[0.2, -0.025], [0.44, -0.1], [0.44, -0.11], [0.2, -0.035]], 0.006, s * 0.016);
    P.ext(M.metal, [[0.43, -0.002], [0.445, -0.002], [0.445, -0.112], [0.43, -0.112]], 0.04);
  } else {
    P.ext(M.wood, [[0.2, 0.018], [0.23, 0.016], [0.425, -0.012], [0.428, -0.022], [0.428, -0.128], [0.412, -0.134], [0.26, -0.07], [0.205, -0.05], [0.2, -0.03]], 0.042);
    P.ext(M.metal, [[0.428, -0.01], [0.436, -0.012], [0.436, -0.132], [0.428, -0.13]], 0.044);
    P.box(M.dark, 0.043, 0.0016, 0.1, 0, -0.045, 0.31, 0.17);
  }
  // Garde-main inférieur (avec renflement), garde-main supérieur sur le tube de gaz
  P.ext(M.wood, [[-0.168, -0.006], [-0.168, -0.038], [-0.18, -0.046], [-0.205, -0.048], [-0.34, -0.04], [-0.352, -0.032], [-0.352, -0.006]], 0.048);
  P.box(M.dark, 0.0482, 0.0016, 0.13, 0, -0.03, -0.27);
  P.ext(M.wood, [[-0.18, 0.006], [-0.18, 0.034], [-0.19, 0.037], [-0.325, 0.034], [-0.34, 0.012]], 0.036);
  for (const z of [-0.2, -0.24, -0.28]) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.008, 0.012, s * 0.018, 0.022, z);
  P.tube(M.metal, 0.03, -0.168, -0.16, 0, -0.016, 14);
  P.ext(M.metal, [[-0.352, -0.042], [-0.362, -0.042], [-0.362, 0.004], [-0.352, 0.004]], 0.05);
  P.tube(M.metal, 0.011, -0.385, -0.335, 0, 0.022, 14);
  // Bloc de gaz, canon, baguette, guidon, frein
  P.ext(M.metal, [[-0.38, -0.012], [-0.38, 0.034], [-0.405, 0.034], [-0.405, 0.012], [-0.395, -0.014]], 0.028);
  P.tube(M.steel, 0.0085, -0.45, -0.168, 0, 0, 14);
  P.tube(M.steel, 0.003, -0.44, -0.2, 0, -0.016, 6); P.box(M.steel, 0.008, 0.006, 0.01, 0, -0.014, -0.44);
  P.ext(M.metal, [[-0.425, -0.014], [-0.425, 0.012], [-0.43, 0.026], [-0.445, 0.026], [-0.448, 0.012], [-0.448, -0.016], [-0.44, -0.02]], 0.024);
  for (const s of [-1, 1]) P.ext(M.metal, [[-0.434, 0.022], [-0.446, 0.022], [-0.446, SY + 0.006], [-0.44, SY + 0.008], [-0.434, SY + 0.004]], 0.003, s * 0.009);
  post(P, M, SY, -0.44, 0.024, false);
  P.ext(M.metal, [[-0.448, -0.011], [-0.448, 0.011], [-0.475, 0.011], [-0.48, -0.011]], 0.022, 0, null, 0.003);
  P.box(M.dark, 0.016, 0.003, 0.014, 0, 0.011, -0.468, 0.4);
  // Chargeur banane
  named(g, 'mag', 0, -0.031, -0.104, 0.04, Q => magazine(Q, M, 0.074, 0.19, 0.075, 0.026, 3));
  mark(g, 'port', 0.022, 0.006, -0.035); mark(g, 'tip', 0, 0, -0.48); mark(g, 'hR', 0, -0.085, 0.06);
  mark(g, 'hL', 0, -0.05, -0.27); mark(g, 'sight', 0, SY, -0.152); mark(g, 'optic', 0, 0.034, 0.0);
}

// FAMAS F1 : bullpup en polymère noir, grande poignée de transport (« clairon ») avec les organes de visée,
// grand pontet, chargeur derrière la poignée, crosse et appui-joue, bipied replié, cache-flamme lance-grenade.
function FAMAS(g, P, M, o) {
  const SY = 0.034;
  // Coque : crosse, puits de chargeur, partie avant à dents
  P.ext(M.body, [[0.39, -0.03], [0.275, -0.024], [0.258, -0.034], [0.22, -0.034], [0.2, -0.022], [0.12, -0.02], [-0.03, -0.004], [-0.24, 0.014], [-0.252, 0.01],
    [-0.256, -0.03], [-0.248, -0.05], [-0.18, -0.056], [-0.03, -0.062], [0.06, -0.062], [0.085, -0.075], [0.105, -0.103], [0.195, -0.103], [0.215, -0.112],
    [0.36, -0.156], [0.388, -0.156], [0.395, -0.15]], 0.05);
  P.ext(M.dark, [[0.393, -0.028], [0.404, -0.03], [0.404, -0.154], [0.393, -0.154]], 0.052);
  // Appui-joue et capot d'éjection (des deux côtés)
  P.ext(M.poly, [[0.33, -0.025], [0.205, -0.02], [0.2, -0.027], [0.33, -0.031]], 0.052);
  for (const s of [-1, 1]) P.ext(M.metal, [[0.205, -0.01], [0.13, -0.006], [0.125, -0.024], [0.205, -0.028]], 0.003, s * 0.025);
  // Dents (aérations) sous l'avant
  for (let z = -0.225; z < -0.05; z += 0.03) for (const s of [-1, 1]) P.ext(M.dark, [[z, -0.052], [z - 0.024, -0.052], [z - 0.012, -0.036]], 0.002, s * 0.0252, null, 0);
  P.ext(M.dark, [[-0.235, -0.012], [-0.05, -0.022], [-0.05, -0.026], [-0.235, -0.016]], 0.0505);
  // Poignée de transport (clairon) avec la fenêtre de visée
  P.ext(M.body, [[0.122, -0.022], [0.122, 0.06], [0.11, 0.08], [0.08, 0.084], [-0.21, 0.084], [-0.232, 0.08], [-0.245, 0.06], [-0.245, 0.012], [-0.212, 0.012], [-0.212, 0.042],
    [-0.2, 0.054], [0.06, 0.054], [0.075, 0.046], [0.078, -0.012]], 0.026);
  P.xcyl(M.metal, 0.006, 0.03, 0, 0.028, 0.1, 10); P.xcyl(M.metal, 0.006, 0.03, 0, 0.065, -0.227, 10);
  P.box(M.dark, 0.0265, 0.004, 0.26, 0, 0.079, -0.07);
  // Levier d'armement (sous la poignée) et organes de visée
  P.ext(M.metal, [[-0.06, 0.0], [-0.08, 0.0], [-0.088, 0.03], [-0.082, 0.044], [-0.074, 0.044], [-0.078, 0.03], [-0.072, 0.012]], 0.012);
  P.box(M.metal, 0.016, 0.004, 0.06, 0, 0.004, -0.07);
  aperture(P, M, SY, 0.06, 0.005, 0.0);
  P.ext(M.metal, [[-0.2, 0.012], [-0.214, 0.012], [-0.214, 0.03], [-0.2, 0.02]], 0.014);
  post(P, M, SY, -0.207, 0.022, true);
  // Poignée pistolet et grand pontet
  grip(P, M.poly, M.dark, [[-0.012, -0.06], [0.06, -0.06], [0.064, -0.09], [0.06, -0.172], [0.052, -0.178], [0.012, -0.178], [0.006, -0.17], [0.004, -0.15],
    [-0.004, -0.14], [0.0, -0.13], [-0.006, -0.12], [-0.002, -0.11], [-0.008, -0.1], [-0.006, -0.08]], 0.032, [[0.02, -0.08], [0.05, -0.08], [0.05, -0.16], [0.02, -0.16]]);
  P.ext(M.steel, [[-0.012, -0.065], [-0.08, -0.065], [-0.09, -0.075], [-0.085, -0.093], [-0.07, -0.1], [-0.005, -0.1], [-0.005, -0.094], [-0.068, -0.094],
    [-0.08, -0.088], [-0.082, -0.076], [-0.074, -0.07], [-0.012, -0.07]], 0.006, 0, null, 0.001);
  trigger(P, M, -0.04, -0.062, 0.026);
  // Canon, anneaux du lance-grenade et cache-flamme
  P.tube(M.steel, 0.008, -0.38, -0.24, 0, 0.0, 14);
  P.tube(M.metal, 0.0105, -0.3, -0.25, 0, 0.0, 16); for (let z = -0.298; z < -0.252; z += 0.006) P.tube(M.dark, 0.011, z, z + 0.002, 0, 0, 16);
  P.tube(M.metal, 0.013, -0.315, -0.3, 0, 0, 16);
  P.tube(M.metal, 0.0115, -0.38, -0.315, 0, 0, 16); for (const z of [-0.37, -0.355, -0.34]) P.tube(M.dark, 0.012, z, z + 0.005, 0, 0, 16);
  // Bipied replié le long des flancs
  P.xcyl(M.metal, 0.007, 0.064, 0, 0.004, -0.232, 10);
  for (const s of [-1, 1]) { P.ext(M.metal, [[-0.236, 0.008], [-0.228, 0.008], [-0.02, -0.018], [-0.03, -0.026]], 0.006, s * 0.031); P.box(M.metal, 0.012, 0.01, 0.016, s * 0.031, -0.024, -0.015); }
  named(g, 'mag', 0, -0.103, 0.152, 0.0, Q => {
    Q.ext(M.mag, [[-0.034, 0.004], [0.034, 0.004], [0.034, -0.118], [-0.03, -0.122]], 0.024);
    for (const z of [-0.016, 0.0, 0.016]) Q.box(M.dark, 0.0255, 0.1, 0.003, 0, -0.06, z);
    Q.box(M.dark, 0.028, 0.008, 0.07, 0, -0.12, 0.002);
  });
  mark(g, 'port', 0.026, -0.015, 0.165); mark(g, 'tip', 0, 0, -0.38); mark(g, 'hR', 0, -0.11, 0.03);
  mark(g, 'hL', 0, -0.07, -0.15); mark(g, 'sight', 0, SY, 0.06); mark(g, 'eye', 0, SY, 0.07 - 0.46); mark(g, 'optic', 0, 0.084, -0.08);
}

// FN SCAR-H : grand boîtier supérieur en alu avec rail intégral et rails latéraux, boîtier inférieur polymère,
// levier d'armement à gauche, crosse repliable réglable, chargeur 20 coups 7,62.
function SCAR(g, P, M, o) {
  const SY = 0.07, zT = -0.56;
  P.ext(M.body, [[-0.37, -0.03], [-0.37, 0.034], [0.095, 0.034], [0.095, -0.02], [0.03, -0.02], [-0.16, -0.022], [-0.18, -0.03]], 0.05);
  rail(P, M.metal, -0.368, 0.093, 0.034);
  rail(P, M.metal, -0.36, -0.22, -0.004, 0.025, 1); rail(P, M.metal, -0.36, -0.22, -0.004, -0.025, 1);
  P.box(M.metal, 0.02, 0.006, 0.12, 0, -0.033, -0.3);
  P.box(M.dark, 0.0505, 0.002, 0.25, 0, 0.012, -0.12);
  P.box(M.dark, 0.002, 0.016, 0.055, 0.0252, 0.006, -0.06);
  P.ext(M.metal, [[-0.2, 0.012], [-0.185, 0.012], [-0.185, 0.02], [-0.2, 0.022]], 0.03, -0.035); P.box(M.metal, 0.014, 0.014, 0.014, -0.05, 0.018, -0.192);
  // Boîtier inférieur (polymère)
  P.ext(M.poly, [[-0.16, -0.02], [0.095, -0.02], [0.095, -0.04], [0.075, -0.048], [0.022, -0.048], [-0.05, -0.042], [-0.055, -0.08], [-0.14, -0.08], [-0.15, -0.05]], 0.048);
  guard(P, M.poly, -0.05, 0.022, -0.042, -0.074, 0.005, 0.014);
  trigger(P, M, -0.018, -0.042);
  P.xcyl(M.metal, 0.005, 0.05, 0, -0.03, 0.03, 10);
  grip(P, M.poly, M.dark, [[0.0, -0.045], [0.046, -0.045], [0.054, -0.068], [0.082, -0.14], [0.078, -0.151], [0.042, -0.151], [0.036, -0.142], [0.03, -0.112],
    [0.022, -0.1], [0.022, -0.09], [0.01, -0.07]], 0.032, [[0.024, -0.066], [0.046, -0.066], [0.068, -0.13], [0.048, -0.134]]);
  // Canon, bloc de gaz, cache-flamme
  P.tube(M.steel, 0.0095, zT + 0.04, -0.37, 0, 0, 14);
  P.ext(M.metal, [[-0.37, -0.016], [-0.37, 0.016], [-0.395, 0.016], [-0.395, -0.016]], 0.03, 0, null, 0.004);
  birdcage(P, M, 0, zT, 0.012, 0.048);
  // Organes de visée rabattables sur le rail
  P.ext(M.metal, [[-0.33, 0.042], [-0.36, 0.042], [-0.356, SY + 0.004], [-0.338, SY + 0.004]], 0.006); post(P, M, SY, -0.348, 0.052);
  P.ext(M.metal, [[0.05, 0.042], [0.085, 0.042], [0.08, 0.05], [0.055, 0.05]], 0.024); aperture(P, M, SY, 0.07, 0.005, 0.048);
  // Crosse repliable : charnière, tube, appui-joue réglable, plaque de couche
  P.ext(M.poly, [[0.095, 0.03], [0.125, 0.03], [0.125, -0.035], [0.095, -0.04]], 0.05);
  P.ext(M.poly, [[0.125, 0.028], [0.36, 0.028], [0.372, 0.018], [0.372, -0.092], [0.36, -0.098], [0.3, -0.065], [0.18, -0.03], [0.125, -0.025]], 0.04,
    0, [[[0.2, -0.012], [0.33, -0.008], [0.34, -0.055], [0.3, -0.05], [0.22, -0.025]]]);
  P.ext(M.poly, [[0.2, 0.028], [0.33, 0.028], [0.33, 0.046], [0.205, 0.046]], 0.034);
  P.ext(M.dark, [[0.372, 0.02], [0.385, 0.02], [0.385, -0.096], [0.372, -0.096]], 0.044);
  named(g, 'mag', 0, -0.078, -0.098, 0.04, Q => magazine(Q, M, 0.082, 0.12, 0.012, 0.028, 2));
  mark(g, 'port', 0.026, 0.006, -0.06); mark(g, 'tip', 0, 0, zT); mark(g, 'hR', 0, -0.095, 0.045);
  mark(g, 'hL', 0, -0.045, -0.29); mark(g, 'sight', 0, SY, 0.07); mark(g, 'optic', 0, 0.045, -0.03);
}

/* ---------- Pistolets-mitrailleurs ---------- */
// HK MP5 : boîtier tubulaire en tôle, tube d'armement au-dessus du canon, garde-main fin, hausse à tambour,
// guidon dans un anneau, chargeur très courbe, carcasse polymère. sd : silencieux intégré.
function MP5(g, P, M, o) {
  const SY = 0.05;
  P.ext(M.body, [[-0.215, -0.024], [-0.215, 0.022], [-0.2, 0.03], [0.07, 0.03], [0.082, 0.022], [0.082, -0.024]], 0.046, 0, null, 0.006);
  P.box(M.dark, 0.0465, 0.002, 0.27, 0, 0.0, -0.065);
  P.box(M.dark, 0.002, 0.014, 0.05, 0.0232, 0.01, -0.075);
  P.tube(M.body, 0.012, -0.355, -0.2, 0, 0.033, 14);
  P.ext(M.metal, [[-0.3, 0.03], [-0.29, 0.03], [-0.28, 0.05], [-0.29, 0.052]], 0.006, -0.012);
  // Hausse à tambour et guidon dans son anneau
  P.ext(M.metal, [[0.02, 0.028], [0.07, 0.028], [0.065, 0.04], [0.025, 0.04]], 0.03);
  P.xcyl(M.metal, 0.013, 0.026, 0, SY, 0.045, 18); P.box(M.dark, 0.0265, 0.003, 0.006, 0, SY, 0.034);
  P.ext(M.metal, [[-0.34, 0.03], [-0.36, 0.03], [-0.36, 0.045], [-0.34, 0.045]], 0.02);
  const ring = new THREE.TorusGeometry(0.0115, 0.0028, 8, 18); P.put(M.metal, ring, 0, SY, -0.352, 0, HP, 0);
  post(P, M, SY, -0.352, 0.044, false);
  // Carcasse : puits de chargeur, pontet, poignée
  P.ext(M.body, [[-0.125, -0.024], [-0.06, -0.024], [-0.06, -0.042], [-0.125, -0.042]], 0.04);
  P.ext(M.poly, [[-0.05, -0.024], [0.082, -0.024], [0.082, -0.044], [0.07, -0.05], [0.03, -0.05], [-0.05, -0.04]], 0.044);
  guard(P, M.poly, -0.05, 0.03, -0.045, -0.084, 0.006, 0.016);
  trigger(P, M, -0.014, -0.045);
  P.ext(M.metal, [[0.0, -0.03], [0.02, -0.03], [0.02, -0.038], [0.0, -0.038]], 0.002, 0.023);
  grip(P, M.poly, M.dark, [[0.028, -0.046], [0.07, -0.046], [0.076, -0.06], [0.1, -0.142], [0.094, -0.152], [0.06, -0.152], [0.054, -0.14], [0.046, -0.11], [0.038, -0.1],
    [0.038, -0.09], [0.03, -0.07]], 0.032, [[0.044, -0.065], [0.064, -0.065], [0.086, -0.135], [0.066, -0.138]]);
  if (o.sd) {
    P.tube(M.dark, 0.026, -0.56, -0.215, 0, -0.002, 20); P.tube(M.metal, 0.0262, -0.56, -0.548, 0, -0.002, 20);
    P.ext(M.poly, [[-0.215, 0.016], [-0.215, -0.032], [-0.34, -0.03], [-0.34, 0.016]], 0.058, 0, null, 0.01);
    for (let z = -0.33; z < -0.225; z += 0.014) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.026, 0.006, s * 0.029, -0.008, z);
  } else {
    P.ext(M.poly, [[-0.215, 0.018], [-0.215, -0.034], [-0.235, -0.038], [-0.33, -0.028], [-0.345, -0.018], [-0.345, 0.018]], 0.048, 0, null, 0.008);
    for (let z = -0.33; z < -0.225; z += 0.015) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.018, 0.005, s * 0.0242, -0.014, z);
    P.tube(M.steel, 0.0085, -0.39, -0.34, 0, 0, 12);
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; P.box(M.steel, 0.004, 0.004, 0.012, Math.cos(a) * 0.009, Math.sin(a) * 0.009, -0.375); }
  }
  // Crosse : fixe (A2) ou rétractable (A3)
  if (o.a3) {
    for (const s of [-1, 1]) P.tube(M.metal, 0.005, 0.082, 0.26, s * 0.019, 0.016, 8);
    P.ext(M.metal, [[0.25, 0.03], [0.27, 0.03], [0.275, -0.07], [0.255, -0.07]], 0.05);
    P.ext(M.dark, [[0.27, 0.03], [0.28, 0.03], [0.285, -0.07], [0.275, -0.07]], 0.052);
  } else {
    P.ext(M.poly, [[0.082, 0.028], [0.11, 0.028], [0.32, 0.012], [0.33, 0.004], [0.33, -0.092], [0.315, -0.098], [0.12, -0.048], [0.082, -0.03]], 0.042);
    P.ext(M.dark, [[0.33, 0.006], [0.342, 0.006], [0.342, -0.094], [0.33, -0.094]], 0.044);
  }
  named(g, 'mag', 0, -0.03, -0.093, 0.06, Q => magazine(Q, M, 0.045, 0.16, 0.06, 0.022, 3));
  mark(g, 'port', 0.024, 0.01, -0.075); mark(g, 'tip', 0, o.sd ? -0.002 : 0, o.sd ? -0.56 : -0.39); mark(g, 'hR', 0, -0.1, 0.06);
  mark(g, 'hL', 0, -0.045, -0.28); mark(g, 'sight', 0, SY, 0.045); mark(g, 'optic', 0, 0.03, -0.05);
}
// UZI : boîtier rectangulaire en tôle à couvercle rainuré, chargeur dans la poignée, poussoir d'armement sur le dessus,
// garde-main polymère, crosse métallique repliable.
function UZI(g, P, M, o) {
  const SY = 0.052;
  P.ext(M.body, [[-0.2, -0.03], [-0.2, 0.026], [-0.19, 0.034], [0.085, 0.034], [0.095, 0.026], [0.095, -0.03]], 0.05);
  for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.03, 0.27, s * 0.0252, 0.0, -0.05);
  for (const x of [-0.012, 0.0, 0.012]) P.box(M.dark, 0.003, 0.002, 0.25, x, 0.035, -0.06);
  P.ext(M.metal, [[-0.06, 0.034], [-0.035, 0.034], [-0.035, 0.044], [-0.06, 0.044]], 0.03);
  P.box(M.dark, 0.002, 0.016, 0.06, 0.0252, 0.006, -0.05);
  P.ext(M.poly, [[-0.2, -0.03], [-0.06, -0.03], [-0.06, -0.05], [-0.195, -0.052]], 0.054, 0, null, 0.006);
  // Écrou de canon, canon, guidon protégé, hausse
  P.tube(M.metal, 0.019, -0.218, -0.2, 0, 0.0, 16); for (let a = 0; a < 8; a++) { const t = a * 0.785; P.box(M.dark, 0.003, 0.003, 0.016, Math.cos(t) * 0.019, Math.sin(t) * 0.019, -0.209); }
  P.tube(M.steel, 0.0075, -0.25, -0.218, 0, 0, 12);
  P.ext(M.metal, [[-0.17, 0.034], [-0.19, 0.034], [-0.19, 0.04], [-0.17, 0.04]], 0.03);
  post(P, M, SY, -0.18, 0.04);
  P.ext(M.metal, [[0.06, 0.034], [0.085, 0.034], [0.085, 0.04], [0.06, 0.04]], 0.03); aperture(P, M, SY, 0.072, 0.0045, 0.038);
  // Poignée avec le chargeur, sûreté de poignée, grand pontet
  grip(P, M.poly, M.dark, [[-0.004, -0.03], [0.058, -0.03], [0.064, -0.05], [0.066, -0.145], [0.058, -0.152], [0.006, -0.152], [0.0, -0.145], [-0.002, -0.06]], 0.036,
    [[0.008, -0.06], [0.05, -0.06], [0.052, -0.14], [0.01, -0.14]]);
  P.ext(M.metal, [[0.058, -0.04], [0.068, -0.045], [0.07, -0.1], [0.062, -0.1]], 0.02);
  guard(P, M.metal, -0.07, -0.002, -0.03, -0.078, 0.005, 0.014);
  trigger(P, M, -0.03, -0.03);
  // Crosse repliable dépliée
  for (const s of [-1, 1]) P.ext(M.metal, [[0.09, 0.0], [0.36, 0.006], [0.36, -0.002], [0.09, -0.01]], 0.006, s * 0.022);
  for (const s of [-1, 1]) P.ext(M.metal, [[0.09, -0.02], [0.36, -0.07], [0.36, -0.08], [0.09, -0.03]], 0.006, s * 0.022);
  P.ext(M.metal, [[0.355, 0.012], [0.368, 0.012], [0.372, -0.09], [0.359, -0.09]], 0.05);
  named(g, 'mag', 0, -0.152, 0.03, -0.04, Q => {
    Q.ext(M.mag, [[-0.018, 0.03], [0.018, 0.03], [0.02, -0.06], [-0.016, -0.062]], 0.024);
    Q.box(M.dark, 0.028, 0.008, 0.044, 0, -0.064, 0.002);
  });
  mark(g, 'port', 0.025, 0.006, -0.05); mark(g, 'tip', 0, 0, -0.25); mark(g, 'hR', 0, -0.095, 0.03);
  mark(g, 'hL', 0, -0.065, -0.14); mark(g, 'sight', 0, SY, 0.072); mark(g, 'optic', 0, 0.034, -0.02);
}
// FN P90 : bullpup aux formes arrondies, poignée trou de pouce, chargeur translucide couché sur le dessus,
// viseur réflex intégré.
function P90(g, P, M, o) {
  const Z = -0.045; // décalage : la poignée tombe dans la main
  const S = pts => pts.map(p => p.length === 4 ? [p[0] + Z, p[1], p[2] + Z, p[3]] : [p[0] + Z, p[1]]);
  // Coque : crosse arrondie, trou du pouce, poignée, trou de détente, appui avant qui remonte vers le canon
  P.ext(M.body, S([[-0.16, 0.03], [0.235, 0.03], [0.262, 0.028, 0.265, 0.0], [0.265, -0.08], [0.262, -0.12, 0.22, -0.122], [0.15, -0.122], [0.12, -0.128], [0.085, -0.128],
    [0.06, -0.12], [-0.01, -0.118], [-0.06, -0.116, -0.085, -0.085], [-0.13, -0.035], [-0.19, -0.024], [-0.232, -0.018], [-0.238, 0.0], [-0.232, 0.014], [-0.19, 0.022]]), 0.056,
  0, [S([[0.14, -0.04], [0.19, -0.04], [0.205, -0.042, 0.205, -0.058], [0.205, -0.076], [0.205, -0.092, 0.19, -0.094], [0.15, -0.094], [0.134, -0.092, 0.134, -0.076], [0.134, -0.056]]),
    S([[-0.025, -0.04], [0.035, -0.04], [0.05, -0.042, 0.05, -0.058], [0.05, -0.082], [0.05, -0.096, 0.035, -0.096], [-0.03, -0.096], [-0.05, -0.096, -0.058, -0.08], [-0.05, -0.05]])], 0.007);
  P.box(M.dark, 0.0565, 0.002, 0.36, 0, -0.012, 0.05 + Z);
  for (let z = 0.08; z < 0.12; z += 0.008) P.box(M.dark, 0.0565, 0.002, 0.004, 0, -0.1, z + Z);
  trigger(P, M, 0.005 + Z, -0.038, 0.03);
  for (const s of [-1, 1]) P.ext(M.metal, S([[-0.19, -0.006], [-0.17, -0.006], [-0.17, 0.004], [-0.19, 0.004]]), 0.008, s * 0.031);
  // Canon et cache-flamme
  P.tube(M.steel, 0.008, -0.265 + Z, -0.235 + Z, 0, 0, 12); P.tube(M.metal, 0.011, -0.285 + Z, -0.258 + Z, 0, 0, 14);
  // Boîtier du viseur réflex (ouvert devant et derrière)
  P.ext(M.poly, S([[-0.175, 0.028], [-0.05, 0.028], [-0.05, 0.05], [-0.175, 0.05]]), 0.05);
  for (const s of [-1, 1]) P.ext(M.poly, S([[-0.175, 0.05], [-0.05, 0.05], [-0.06, 0.088, -0.1, 0.098], [-0.15, 0.098], [-0.17, 0.088, -0.175, 0.06]]), 0.008, s * 0.021);
  P.ext(M.poly, S([[-0.155, 0.095], [-0.09, 0.095], [-0.09, 0.103], [-0.155, 0.103]]), 0.05);
  P.box(M.glass, 0.034, 0.038, 0.003, 0, 0.072, -0.15 + Z); P.box(M.red, 0.004, 0.004, 0.002, 0, 0.072, -0.152 + Z);
  named(g, 'mag', 0, 0.03, 0.04 + Z, 0, Q => {
    Q.ext(M.mag, [[-0.21, 0.0], [0.19, 0.0], [0.2, 0.012], [0.19, 0.026], [-0.2, 0.026]], 0.054, 0, null, 0.004);
    for (let z = -0.19; z < 0.18; z += 0.012) Q.box(M.brass, 0.05, 0.004, 0.004, 0, 0.012, z);
  });
  mark(g, 'port', 0, -0.124, 0.17 + Z); mark(g, 'tip', 0, 0, -0.285 + Z); mark(g, 'hR', 0, -0.08, 0.1 + Z);
  mark(g, 'hL', 0, -0.06, -0.09 + Z); mark(g, 'sight', 0, 0.072, -0.02 + Z); mark(g, 'eye', 0, 0.072, -0.03 + Z - 0.46); mark(g, 'optic', 0, 0.103, -0.12 + Z);
}
// Thompson M1928 : boîtier usiné, canon à ailettes, compensateur Cutts, poignée avant verticale et crosse en noyer,
// chargeur camembert.
function THOMPSON(g, P, M, o) {
  const SY = 0.056;
  P.ext(M.body, [[-0.14, -0.026], [-0.14, 0.028], [-0.125, 0.04], [0.1, 0.04], [0.125, 0.03], [0.128, -0.026]], 0.046, 0, null, 0.006);
  P.box(M.dark, 0.0465, 0.002, 0.24, 0, 0.01, -0.01);
  P.ycyl(M.metal, 0.006, 0.014, 0, 0.046, -0.04, 10);
  P.ext(M.body, [[-0.04, -0.026], [0.128, -0.026], [0.128, -0.04], [0.11, -0.05], [-0.04, -0.05]], 0.042);
  guard(P, M.body, -0.03, 0.04, -0.05, -0.084, 0.005, 0.012); trigger(P, M, 0.0, -0.05);
  P.ext(M.metal, [[0.05, 0.04], [0.11, 0.04], [0.1, 0.05], [0.06, 0.05]], 0.02); aperture(P, M, SY, 0.08, 0.004, 0.046);
  // Canon à ailettes, compensateur, guidon
  P.tube(M.steel, 0.009, -0.33, -0.14, 0, 0, 14);
  for (let z = -0.3; z < -0.15; z += 0.012) P.tube(M.metal, 0.016, z, z + 0.004, 0, 0, 18);
  P.tube(M.metal, 0.014, -0.4, -0.33, 0, 0, 16); for (const z of [-0.385, -0.37, -0.355]) P.box(M.dark, 0.02, 0.006, 0.006, 0, 0.012, z);
  post(P, M, SY, -0.335, 0.0, false); P.ext(M.metal, [[-0.33, 0.01], [-0.34, 0.01], [-0.338, SY], [-0.333, SY]], 0.004);
  // Poignée avant (rainures pour les doigts), poignée et crosse en bois
  P.ext(M.wood, [[-0.215, -0.012], [-0.27, -0.012], [-0.272, -0.04], [-0.266, -0.052], [-0.274, -0.066], [-0.268, -0.08], [-0.276, -0.094], [-0.27, -0.108], [-0.276, -0.12],
    [-0.268, -0.132], [-0.235, -0.132], [-0.23, -0.04]], 0.036);
  P.box(M.metal, 0.02, 0.012, 0.03, 0, -0.012, -0.245);
  grip(P, M.wood, M.dark, [[0.04, -0.05], [0.09, -0.05], [0.1, -0.08], [0.112, -0.14], [0.1, -0.15], [0.07, -0.15], [0.066, -0.14], [0.056, -0.1], [0.04, -0.075]], 0.034);
  P.ext(M.wood, [[0.128, 0.022], [0.16, 0.022], [0.43, -0.002], [0.436, -0.012], [0.436, -0.134], [0.42, -0.14], [0.17, -0.058], [0.128, -0.046]], 0.044);
  P.ext(M.metal, [[0.436, -0.01], [0.444, -0.01], [0.444, -0.138], [0.436, -0.136]], 0.046);
  named(g, 'mag', 0, -0.03, -0.075, 0, Q => {
    Q.xcyl(M.mag, 0.075, 0.046, 0, -0.072, 0, 28); Q.xcyl(M.metal, 0.024, 0.05, 0, -0.072, 0, 16); Q.xcyl(M.dark, 0.012, 0.052, 0, -0.072, 0, 12);
    Q.ext(M.mag, [[-0.03, 0.0], [0.03, 0.0], [0.03, -0.02], [-0.03, -0.02]], 0.03);
    for (let a = 0; a < 6; a++) Q.box(M.dark, 0.048, 0.002, 0.05, 0, -0.072 + Math.sin(a) * 0.0, 0, a * 0.524);
  });
  mark(g, 'port', 0.024, 0.02, -0.04); mark(g, 'tip', 0, 0, -0.4); mark(g, 'hR', 0, -0.1, 0.075);
  mark(g, 'hL', 0, -0.075, -0.25); mark(g, 'sight', 0, SY, 0.08); mark(g, 'optic', 0, 0.04, 0.0);
}
// HK UMP : boîtier polymère carré, rails, garde-main rainuré, chargeur droit, crosse squelette repliable.
function UMP(g, P, M, o) {
  const SY = 0.058;
  P.ext(M.body, [[-0.23, -0.034], [-0.23, 0.026], [-0.22, 0.032], [0.07, 0.032], [0.075, 0.02], [0.075, -0.034]], 0.05, 0, null, 0.005);
  rail(P, M.metal, -0.2, 0.065, 0.032);
  for (let z = -0.22; z < -0.14; z += 0.015) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.03, 0.005, s * 0.0252, -0.006, z);
  P.box(M.dark, 0.002, 0.016, 0.06, 0.0252, 0.008, -0.05);
  P.ext(M.body, [[-0.135, -0.034], [-0.07, -0.034], [-0.07, -0.05], [-0.135, -0.05]], 0.046);
  guard(P, M.body, -0.06, 0.02, -0.034, -0.072, 0.006, 0.016); trigger(P, M, -0.025, -0.034);
  grip(P, M.body, M.dark, [[0.0, -0.034], [0.05, -0.034], [0.056, -0.055], [0.084, -0.138], [0.078, -0.148], [0.044, -0.148], [0.038, -0.138], [0.028, -0.1], [0.02, -0.08]], 0.032,
    [[0.026, -0.06], [0.046, -0.06], [0.07, -0.13], [0.05, -0.134]]);
  P.tube(M.steel, 0.0085, -0.28, -0.23, 0, 0, 12); P.tube(M.metal, 0.012, -0.29, -0.27, 0, 0, 14);
  P.ext(M.metal, [[-0.2, 0.04], [-0.225, 0.04], [-0.222, SY + 0.004], [-0.205, SY + 0.004]], 0.004); post(P, M, SY, -0.212, 0.04);
  aperture(P, M, SY, 0.055, 0.005, 0.04);
  // Crosse squelette dépliée
  P.ext(M.body, [[0.075, 0.024], [0.1, 0.024], [0.34, 0.016], [0.35, 0.006], [0.35, -0.085], [0.338, -0.09], [0.1, -0.03], [0.075, -0.03]], 0.034,
    0, [[[0.11, 0.008], [0.325, 0.002], [0.325, -0.064], [0.11, -0.016]]]);
  P.ext(M.dark, [[0.35, 0.01], [0.36, 0.01], [0.36, -0.088], [0.35, -0.088]], 0.036);
  named(g, 'mag', 0, -0.044, -0.102, 0.03, Q => magazine(Q, M, 0.058, 0.13, 0.01, 0.028, 2));
  mark(g, 'port', 0.026, 0.008, -0.05); mark(g, 'tip', 0, 0, -0.29); mark(g, 'hR', 0, -0.095, 0.045);
  mark(g, 'hL', 0, -0.06, -0.19); mark(g, 'sight', 0, SY, 0.055); mark(g, 'optic', 0, 0.043, -0.05);
}

/* ---------- Mitrailleuses ---------- */
// FN M249 : boîtier en tôle, capot d'alimentation à rail, garde-main sous le canon, poignée de transport,
// bipied, caisse à munitions et bande, crosse nervurée.
function M249(g, P, M, o) {
  const SY = 0.076;
  P.ext(M.body, [[-0.2, -0.042], [-0.2, 0.032], [0.1, 0.032], [0.105, 0.02], [0.105, -0.042]], 0.06);
  P.ext(M.body, [[-0.19, 0.03], [-0.19, 0.052], [-0.17, 0.06], [0.02, 0.06], [0.04, 0.05], [0.05, 0.03]], 0.064);
  rail(P, M.metal, -0.165, 0.0, 0.06);
  for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.02, 0.2, s * 0.0302, -0.01, -0.05);
  P.ext(M.metal, [[-0.13, -0.004], [-0.06, -0.004], [-0.06, 0.012], [-0.13, 0.012]], 0.012, 0.034);
  P.ext(M.metal, [[0.03, 0.06], [0.06, 0.06], [0.058, 0.068], [0.035, 0.068]], 0.026); aperture(P, M, SY, 0.048, 0.005, 0.064);
  // Logement de bande à gauche, pontet, poignée
  P.ext(M.metal, [[-0.12, -0.03], [-0.02, -0.03], [-0.02, 0.026], [-0.12, 0.026]], 0.016, -0.036);
  guard(P, M.metal, -0.03, 0.03, -0.042, -0.08, 0.005, 0.014); trigger(P, M, 0.0, -0.042);
  grip(P, M.poly, M.dark, [[0.018, -0.042], [0.062, -0.042], [0.068, -0.065], [0.094, -0.142], [0.088, -0.152], [0.054, -0.152], [0.048, -0.142], [0.04, -0.11], [0.032, -0.1],
    [0.03, -0.085], [0.022, -0.065]], 0.032, [[0.036, -0.066], [0.058, -0.066], [0.08, -0.13], [0.06, -0.134]]);
  // Canon, garde-main, bloc de gaz/guidon, cache-flamme, poignée de transport, bipied
  P.tube(M.steel, 0.0105, -0.66, -0.2, 0, 0, 14);
  P.ext(M.poly, [[-0.2, -0.008], [-0.2, -0.062], [-0.21, -0.066], [-0.38, -0.058], [-0.39, -0.045], [-0.39, -0.008]], 0.058, 0, null, 0.008);
  for (let z = -0.37; z < -0.22; z += 0.02) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.03, 0.007, s * 0.0292, -0.036, z);
  P.ext(M.metal, [[-0.2, 0.012], [-0.38, 0.012], [-0.38, 0.018], [-0.2, 0.02]], 0.026);
  P.tube(M.metal, 0.008, -0.53, -0.39, 0, -0.026, 10);
  P.ext(M.metal, [[-0.52, -0.04], [-0.52, 0.012], [-0.548, 0.012], [-0.548, -0.04]], 0.03);
  P.ext(M.metal, [[-0.54, 0.0], [-0.552, 0.0], [-0.556, SY - 0.006], [-0.545, SY - 0.006]], 0.012); post(P, M, SY, -0.55, SY - 0.01, false);
  birdcage(P, M, 0, -0.705, 0.012, 0.05);
  P.tube(M.metal, 0.013, -0.33, -0.3, 0, 0, 14);
  P.ext(M.poly, [[-0.3, 0.012], [-0.29, 0.012], [-0.29, 0.03], [-0.27, 0.05], [-0.14, 0.05], [-0.14, 0.04], [-0.26, 0.04], [-0.28, 0.024], [-0.28, 0.012]], 0.02);
  bipod(P, M, -0.038, -0.535, 0.18, 0.016);
  // Crosse nervurée
  P.ext(M.poly, [[0.105, 0.028], [0.13, 0.03], [0.41, 0.014], [0.42, 0.004], [0.42, -0.102], [0.405, -0.108], [0.14, -0.062], [0.105, -0.04]], 0.05);
  for (const y of [-0.01, -0.03]) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.004, 0.24, s * 0.0252, y, 0.27, 0.0);
  P.ext(M.dark, [[0.42, 0.006], [0.432, 0.006], [0.432, -0.104], [0.42, -0.104]], 0.054);
  named(g, 'mag', -0.006, -0.042, -0.085, 0, Q => {
    Q.ext(M.mag, [[-0.07, 0.0], [0.07, 0.0], [0.07, -0.12], [0.062, -0.13], [-0.062, -0.13], [-0.07, -0.12]], 0.09, 0, null, 0.008);
    Q.box(M.dark, 0.092, 0.004, 0.142, 0, -0.04, 0); Q.box(M.metal, 0.02, 0.03, 0.04, -0.045, -0.06, 0);
    for (let i = 0; i < 6; i++) { Q.box(M.brass, 0.01, 0.01, 0.055, -0.036, 0.004 + i * 0.011, -0.02 + i * 0.0, 0, 0, 0.35); Q.box(M.metal, 0.012, 0.004, 0.03, -0.036, 0.004 + i * 0.011, -0.02, 0, 0, 0.35); }
  });
  mark(g, 'port', 0.031, -0.01, -0.06); mark(g, 'tip', 0, 0, -0.705); mark(g, 'hR', 0, -0.1, 0.06);
  mark(g, 'hL', 0, -0.07, -0.3); mark(g, 'sight', 0, SY, 0.048); mark(g, 'optic', 0, 0.071, -0.08);
}
// PKM : boîtier en tôle, capot d'alimentation nervuré, canon cannelé, cache-flamme conique, tube de gaz dessous,
// poignée de transport en bois, crosse squelette en bois, caisse à bande.
function PKM(g, P, M, o) {
  const SY = 0.058;
  P.ext(M.body, [[-0.2, -0.035], [-0.2, 0.024], [0.16, 0.024], [0.175, 0.012], [0.175, -0.035]], 0.05);
  P.ext(M.body, [[-0.2, 0.022], [-0.2, 0.042], [-0.05, 0.046], [0.06, 0.036], [0.075, 0.024]], 0.052);
  for (let z = -0.18; z < 0.04; z += 0.025) P.box(M.dark, 0.053, 0.002, 0.006, 0, 0.043, z);
  P.ext(M.metal, [[-0.21, 0.04], [-0.17, 0.04], [-0.17, 0.048], [-0.21, 0.054]], 0.03); aperture(P, M, SY, -0.18, 0.0045, 0.05);
  P.ext(M.metal, [[-0.1, -0.006], [-0.04, -0.006], [-0.04, 0.008], [-0.1, 0.008]], 0.014, 0.03);
  P.box(M.dark, 0.002, 0.02, 0.07, 0.0252, -0.008, 0.03);
  guard(P, M.metal, -0.025, 0.035, -0.035, -0.074, 0.005, 0.012); trigger(P, M, 0.005, -0.035);
  grip(P, M.wood, M.dark, [[0.03, -0.035], [0.072, -0.035], [0.078, -0.06], [0.104, -0.138], [0.096, -0.148], [0.064, -0.148], [0.058, -0.138], [0.042, -0.07]], 0.032,
    [[0.046, -0.06], [0.066, -0.06], [0.088, -0.128], [0.07, -0.132]]);
  // Canon cannelé, tube de gaz, bloc de gaz, guidon, cache-flamme
  P.tube(M.steel, 0.012, -0.72, -0.2, 0, 0, 16);
  for (let a = 0; a < 6; a++) { const t = a * 1.047; P.box(M.dark, 0.003, 0.003, 0.42, Math.cos(t) * 0.0115, Math.sin(t) * 0.0115, -0.45); }
  P.tube(M.metal, 0.0085, -0.52, -0.2, 0, -0.026, 12);
  P.ext(M.metal, [[-0.5, -0.04], [-0.5, 0.014], [-0.53, 0.014], [-0.53, -0.04]], 0.028);
  P.ext(M.metal, [[-0.69, -0.008], [-0.69, 0.016], [-0.715, 0.016], [-0.715, -0.008]], 0.02);
  for (const s of [-1, 1]) P.ext(M.metal, [[-0.694, 0.014], [-0.71, 0.014], [-0.708, SY + 0.004], [-0.698, SY + 0.004]], 0.003, s * 0.009);
  post(P, M, SY, -0.703, 0.016, false);
  P.tube(M.metal, 0.012, -0.785, -0.72, 0, 0, 16, 0.016); for (let a = 0; a < 4; a++) { const t = a * 1.57 + 0.78; P.box(M.dark, 0.003, 0.003, 0.04, Math.cos(t) * 0.013, Math.sin(t) * 0.013, -0.76); }
  // Poignée de transport, bipied
  P.tube(M.metal, 0.016, -0.27, -0.25, 0, 0, 14);
  P.ext(M.metal, [[-0.265, 0.012], [-0.255, 0.012], [-0.245, 0.06], [-0.255, 0.06]], 0.012);
  P.ext(M.wood, [[-0.26, 0.056], [-0.16, 0.06], [-0.16, 0.074], [-0.26, 0.07]], 0.02, 0, null, 0.005);
  bipod(P, M, -0.04, -0.51, 0.18, 0.016);
  // Crosse squelette
  P.ext(M.wood, [[0.175, 0.02], [0.2, 0.02], [0.45, 0.0], [0.456, -0.012], [0.456, -0.128], [0.44, -0.134], [0.2, -0.06], [0.175, -0.034]], 0.04,
    0, [[[0.215, 0.002], [0.42, -0.014], [0.42, -0.1], [0.4, -0.106], [0.22, -0.04]]]);
  P.ext(M.metal, [[0.456, -0.01], [0.465, -0.01], [0.465, -0.132], [0.456, -0.13]], 0.042);
  named(g, 'mag', 0.005, -0.035, -0.07, 0, Q => {
    Q.ext(M.mag, [[-0.08, 0.0], [0.08, 0.0], [0.08, -0.105], [0.072, -0.115], [-0.072, -0.115], [-0.08, -0.105]], 0.075, 0, null, 0.006);
    Q.box(M.metal, 0.077, 0.006, 0.162, 0, -0.004, 0); Q.box(M.metal, 0.012, 0.012, 0.08, 0, 0.004, 0);
    for (let i = 0; i < 5; i++) Q.box(M.brass, 0.01, 0.01, 0.055, 0.03, 0.004 + i * 0.009, 0, 0, 0, -0.4);
  });
  mark(g, 'port', 0.026, -0.008, 0.03); mark(g, 'tip', 0, 0, -0.785); mark(g, 'hR', 0, -0.095, 0.075);
  mark(g, 'hL', 0, -0.06, -0.33); mark(g, 'sight', 0, SY, -0.18); mark(g, 'optic', 0, 0.046, -0.06);
}

/* ---------- Fusils de précision ---------- */
// Fusil à verrou moderne (M24 / Remington 700) : crosse synthétique à poignée verticale, boîtier rond,
// canon lourd, lunette sur embase, levier de culasse, bipied.
function BOLT(g, P, M, o) {
  const zT = o.long ? -0.86 : -0.76, SY = 0.058;
  P.ext(M.stock, [[-0.56, -0.006], [-0.56, -0.04], [-0.545, -0.052], [-0.14, -0.058], [-0.125, -0.072], [0.03, -0.072], [0.05, -0.08], [0.06, -0.135], [0.07, -0.145],
    [0.1, -0.145], [0.105, -0.135], [0.1, -0.09], [0.12, -0.082], [0.385, -0.13], [0.395, -0.125], [0.395, 0.005], [0.38, 0.012], [0.17, 0.012], [0.13, -0.002],
    [0.09, -0.016], [0.075, -0.014], [-0.13, -0.014], [-0.14, -0.006]], 0.052);
  P.ext(M.dark, [[0.395, 0.006], [0.412, 0.006], [0.412, -0.128], [0.395, -0.126]], 0.054);
  P.box(M.dark, 0.0525, 0.0016, 0.36, 0, -0.035, -0.34);
  P.ycyl(M.metal, 0.005, 0.01, 0, -0.06, -0.5, 8); P.ycyl(M.metal, 0.005, 0.01, 0, -0.135, 0.33, 8);
  // Boîtier, canon lourd, frein
  P.tube(M.body, 0.017, -0.13, 0.07, 0, 0, 20); P.tube(M.body, 0.013, 0.07, 0.11, 0, 0, 16, 0.011);
  P.box(M.dark, 0.002, 0.012, 0.06, 0.017, 0.006, -0.03);
  P.tube(M.steel, 0.0105, zT, -0.13, 0, 0, 16, 0.0145);
  P.tube(M.metal, 0.012, zT - 0.012, zT + 0.002, 0, 0, 16);
  guard(P, M.metal, -0.03, 0.03, -0.072, -0.1, 0.005, 0.014); trigger(P, M, 0.0, -0.072);
  P.ext(M.metal, [[-0.06, -0.072], [-0.035, -0.072], [-0.035, -0.078], [-0.06, -0.078]], 0.03);
  // Lunette et embase
  rail(P, M.metal, -0.13, 0.08, 0.015);
  scope(P, M, g, SY, -0.21, 0.13, 0.0135, 0.026, 0.02, 0.024);
  bipod(P, M, -0.06, -0.5, 0.2, 0.016);
  named(g, 'bolt', 0.017, 0.004, 0.055, 0, Q => {
    Q.ext(M.steel, [[0.0, 0.004], [0.008, 0.004], [0.016, -0.02], [0.008, -0.02]], 0.04, 0.02);
    Q.put(M.steel, new THREE.SphereGeometry(0.009, 12, 8), 0.04, -0.022, 0.012);
  });
  named(g, 'mag', 0, -0.072, -0.08, 0, Q => { Q.ext(M.metal, [[-0.04, 0.0], [0.04, 0.0], [0.04, -0.006], [-0.04, -0.006]], 0.03); });
  mark(g, 'port', 0.018, 0.008, -0.03); mark(g, 'tip', 0, 0, zT - 0.012); mark(g, 'hR', 0, -0.1, 0.085);
  mark(g, 'hL', 0, -0.07, -0.35); mark(g, 'sight', 0, SY, 0.13);
}
// Mosin-Nagant 91/30 tireur d'élite : crosse bois pleine longueur, deux grenadières, boîtier hexagonal,
// levier de culasse coudé, guidon encapuchonné, lunette PU.
function MOSIN(g, P, M, o) {
  const SY = 0.05;
  P.ext(M.wood, [[-0.64, -0.004], [-0.64, -0.03], [-0.15, -0.038], [-0.13, -0.066], [-0.03, -0.068], [0.0, -0.046], [0.05, -0.046], [0.42, -0.155], [0.43, -0.15],
    [0.43, -0.03], [0.42, -0.024], [0.13, 0.004], [0.07, 0.002], [0.05, -0.01], [-0.13, -0.012], [-0.15, -0.004]], 0.046);
  P.ext(M.wood, [[-0.45, 0.0], [-0.45, 0.012], [-0.16, 0.016], [-0.155, 0.0]], 0.03);
  P.ext(M.metal, [[0.43, -0.026], [0.438, -0.026], [0.438, -0.152], [0.43, -0.152]], 0.048);
  for (const z of [-0.18, -0.6]) P.ext(M.metal, [[z - 0.008, -0.04], [z + 0.008, -0.04], [z + 0.008, 0.018], [z - 0.008, 0.018]], 0.05, 0, null, 0.004);
  P.ext(M.metal, [[-0.13, -0.066], [-0.03, -0.068], [-0.03, -0.074], [-0.13, -0.072]], 0.04);
  guard(P, M.metal, -0.02, 0.035, -0.046, -0.076, 0.004, 0.012); trigger(P, M, 0.008, -0.046);
  // Boîtier hexagonal, canon, guidon, hausse
  P.tube(M.body, 0.016, -0.15, 0.06, 0, 0, 6); P.tube(M.body, 0.013, -0.18, -0.15, 0, 0, 16);
  P.tube(M.steel, 0.009, -0.79, -0.18, 0, 0, 14); P.tube(M.metal, 0.012, -0.8, -0.78, 0, 0, 14);
  P.ext(M.metal, [[-0.785, 0.008], [-0.795, 0.008], [-0.795, 0.03], [-0.785, 0.03]], 0.004); for (const s of [-1, 1]) P.ext(M.metal, [[-0.782, 0.004], [-0.798, 0.004], [-0.798, 0.034], [-0.782, 0.034]], 0.003, s * 0.01);
  P.ext(M.metal, [[-0.24, 0.01], [-0.16, 0.01], [-0.16, 0.026], [-0.235, 0.02]], 0.026);
  // Lunette PU sur montage latéral
  P.ext(M.metal, [[-0.12, -0.004], [0.04, -0.004], [0.04, 0.012], [-0.12, 0.012]], 0.008, -0.02);
  scope(P, M, g, SY, -0.14, 0.1, 0.0115, 0.017, 0.017, 0.012);
  named(g, 'bolt', 0.016, 0.0, 0.05, 0, Q => {
    Q.box(M.steel, 0.008, 0.008, 0.02, 0.0, 0, 0);
    Q.ext(M.steel, [[-0.004, 0.0], [0.004, 0.0], [0.006, -0.04], [-0.002, -0.04]], 0.008, 0.012);
    Q.put(M.steel, new THREE.SphereGeometry(0.009, 12, 8), 0.016, -0.045, 0.002);
  });
  named(g, 'mag', 0, -0.068, -0.08, 0, Q => { Q.ext(M.metal, [[-0.05, 0.0], [0.05, 0.0], [0.04, -0.006], [-0.05, -0.006]], 0.03); });
  mark(g, 'port', 0.017, 0.006, -0.06); mark(g, 'tip', 0, 0, -0.8); mark(g, 'hR', 0, -0.075, 0.06);
  mark(g, 'hL', 0, -0.06, -0.33); mark(g, 'sight', 0, SY, 0.1);
}
// SVD Dragunov : boîtier type AK, garde-main ajouré, long canon fin, cache-flamme à fentes, crosse squelette en bois
// avec appui-joue, lunette PSO décalée à gauche, chargeur 10 coups.
function SVD(g, P, M, o) {
  const SY = 0.066;
  P.ext(M.body, [[-0.16, -0.03], [-0.16, 0.02], [0.175, 0.02], [0.18, 0.0], [0.18, -0.03]], 0.04);
  P.ext(M.body, [[-0.08, 0.012], [0.165, 0.012], [0.18, 0.022], [0.18, 0.03], [0.165, 0.034], [-0.075, 0.034]], 0.038, 0, null, 0.008);
  P.ext(M.metal, [[-0.16, 0.018], [-0.16, 0.034], [-0.08, 0.03], [-0.08, 0.018]], 0.032);
  P.box(M.dark, 0.002, 0.016, 0.06, 0.0201, 0.006, -0.03);
  P.ext(M.steel, [[-0.1, 0.004], [-0.085, 0.004], [-0.085, 0.02], [-0.1, 0.02]], 0.016, 0.028);
  guard(P, M.metal, -0.05, 0.02, -0.03, -0.066, 0.004, 0.011); trigger(P, M, -0.016, -0.03);
  // Garde-main ajouré, bloc de gaz, canon, cache-flamme, guidon
  P.ext(M.wood, [[-0.165, -0.03], [-0.165, 0.032], [-0.42, 0.03], [-0.43, 0.012], [-0.43, -0.012], [-0.42, -0.028]], 0.05, 0, null, 0.008);
  for (let z = -0.4; z < -0.19; z += 0.035) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.026, 0.018, s * 0.0252, 0.002, z);
  P.ext(M.metal, [[-0.43, -0.02], [-0.43, 0.02], [-0.46, 0.02], [-0.46, -0.016]], 0.03);
  P.tube(M.steel, 0.0085, -0.78, -0.43, 0, 0, 14);
  P.tube(M.metal, 0.012, -0.84, -0.78, 0, 0, 16); for (let a = 0; a < 5; a++) { const t = a * 1.257 + 0.3; P.box(M.dark, 0.003, 0.003, 0.04, Math.cos(t) * 0.012, Math.sin(t) * 0.012, -0.815); }
  P.ext(M.metal, [[-0.72, -0.008], [-0.72, 0.012], [-0.74, 0.012], [-0.74, -0.008]], 0.02);
  for (const s of [-1, 1]) P.ext(M.metal, [[-0.722, 0.01], [-0.738, 0.01], [-0.736, 0.036], [-0.724, 0.036]], 0.003, s * 0.009);
  post(P, M, 0.032, -0.73, 0.012, false);
  // Crosse squelette (poignée, appui-joue, barre inférieure)
  P.ext(M.wood, [[0.18, 0.018], [0.32, 0.024], [0.34, 0.012], [0.455, -0.004], [0.462, -0.016], [0.462, -0.138], [0.448, -0.146], [0.12, -0.146], [0.09, -0.142], [0.06, -0.1],
    [0.042, -0.04], [0.02, -0.03], [0.18, -0.03]], 0.042, 0, [[[0.14, -0.005], [0.32, 0.004], [0.42, -0.016], [0.425, -0.11], [0.41, -0.118], [0.13, -0.118], [0.1, -0.06]]]);
  P.ext(M.wood, [[0.19, 0.022], [0.32, 0.026], [0.32, 0.044], [0.2, 0.04]], 0.046);
  P.ext(M.metal, [[0.462, -0.014], [0.47, -0.014], [0.47, -0.144], [0.462, -0.144]], 0.044);
  // Lunette PSO-1 sur montage latéral gauche
  P.ext(M.metal, [[-0.08, -0.012], [0.06, -0.012], [0.06, 0.045], [-0.08, 0.045]], 0.008, -0.024);
  scope(P, M, g, SY, -0.17, 0.12, 0.0135, 0.02, 0.019, null, -0.012);
  P.ext(M.scope, [[-0.04, SY - 0.01], [0.03, SY - 0.01], [0.03, SY + 0.004], [-0.04, SY + 0.004]], 0.02, -0.025);
  named(g, 'bolt', 0.028, 0.012, -0.09, 0, Q => Q.box(M.steel, 0.012, 0.012, 0.016, 0, 0, 0));
  named(g, 'mag', 0, -0.03, -0.1, 0.06, Q => magazine(Q, M, 0.07, 0.1, 0.02, 0.026, 2));
  mark(g, 'port', 0.022, 0.006, -0.03); mark(g, 'tip', 0, 0, -0.84); mark(g, 'hR', 0, -0.09, 0.075);
  mark(g, 'hL', 0, -0.045, -0.3); mark(g, 'sight', -0.012, SY, 0.12);
}
// Barrett M82 : énorme boîtier en tôle ajourée, canon de 12,7 mm, frein de bouche en chevron à deux chambres,
// rail, lunette, poignée de transport, bipied, crosse avec amortisseur.
function M82(g, P, M, o) {
  const SY = 0.088;
  P.ext(M.body, [[-0.42, -0.034], [-0.42, 0.046], [0.3, 0.046], [0.31, 0.03], [0.31, -0.034]], 0.07, 0,
    [[[-0.4, -0.016], [-0.33, -0.016], [-0.33, 0.026], [-0.4, 0.026]], [[-0.31, -0.016], [-0.24, -0.016], [-0.24, 0.026], [-0.31, 0.026]]]);
  P.tube(M.steel, 0.013, -0.42, -0.24, 0, 0.005, 14);
  rail(P, M.metal, -0.3, 0.2, 0.046);
  P.box(M.dark, 0.0705, 0.002, 0.35, 0, -0.02, 0.06);
  // Boîtier inférieur, puits, poignée, crosse
  P.ext(M.body, [[-0.16, -0.034], [0.3, -0.034], [0.31, -0.05], [0.31, -0.07], [0.1, -0.06], [0.04, -0.06], [-0.04, -0.06], [-0.04, -0.075], [-0.14, -0.075], [-0.16, -0.05]], 0.064);
  guard(P, M.body, -0.03, 0.035, -0.06, -0.1, 0.006, 0.016); trigger(P, M, 0.002, -0.06);
  grip(P, M.poly, M.dark, [[0.04, -0.06], [0.086, -0.06], [0.092, -0.08], [0.118, -0.16], [0.11, -0.17], [0.076, -0.17], [0.07, -0.16], [0.054, -0.1]], 0.036,
    [[0.058, -0.08], [0.08, -0.08], [0.102, -0.155], [0.082, -0.158]]);
  P.ext(M.body, [[0.31, 0.04], [0.33, 0.04], [0.4, 0.03], [0.4, -0.12], [0.33, -0.1], [0.31, -0.07]], 0.06);
  P.ext(M.dark, [[0.4, 0.034], [0.43, 0.034], [0.43, -0.124], [0.4, -0.124]], 0.066);
  P.ext(M.poly, [[0.18, 0.046], [0.32, 0.046], [0.32, 0.062], [0.19, 0.06]], 0.05);
  P.ext(M.metal, [[0.28, -0.12], [0.3, -0.12], [0.3, -0.07], [0.28, -0.07]], 0.016);
  // Canon, frein de bouche à deux chambres
  P.tube(M.steel, 0.0175, -0.9, -0.42, 0, 0, 18);
  P.ext(M.metal, [[-0.9, -0.022], [-0.9, 0.022], [-1.02, 0.022], [-1.02, -0.022]], 0.076, 0, null, 0.006);
  for (const z of [-0.93, -0.985]) for (const s of [-1, 1]) P.ext(M.dark, [[z, -0.016], [z, 0.016], [z - 0.035, 0.016], [z - 0.035, -0.016]], 0.002, s * 0.038, null, 0);
  // Poignée de transport, lunette, bipied
  P.ext(M.metal, [[-0.16, 0.046], [-0.15, 0.046], [-0.14, 0.11], [-0.15, 0.11]], 0.012); P.ext(M.metal, [[-0.02, 0.046], [-0.01, 0.046], [-0.02, 0.11], [-0.03, 0.11]], 0.012);
  P.ext(M.poly, [[-0.16, 0.104], [-0.01, 0.104], [-0.01, 0.12], [-0.16, 0.12]], 0.022, 0, null, 0.005);
  scope(P, M, g, SY, 0.0, 0.32, 0.016, 0.03, 0.024, 0.05);
  bipod(P, M, -0.046, -0.4, 0.3, 0.03);
  named(g, 'mag', 0, -0.075, -0.09, 0, Q => {
    Q.ext(M.mag, [[-0.045, 0.006], [0.045, 0.006], [0.045, -0.085], [-0.045, -0.085]], 0.052);
    Q.ext(M.dark, [[-0.048, -0.082], [0.048, -0.082], [0.048, -0.094], [-0.048, -0.094]], 0.056);
  });
  mark(g, 'port', 0.036, 0.01, 0.0); mark(g, 'tip', 0, 0, -1.02); mark(g, 'hR', 0, -0.11, 0.08);
  mark(g, 'hL', 0, -0.06, -0.12); mark(g, 'sight', 0, SY, 0.32);
}

/* ---------- Fusils à pompe ---------- */
// Pompe (Remington 870) : boîtier arrondi, canon à bande ventilée et guidon perle, tube magasin, pompe rainurée,
// crosse bois. tac : crosse et poignée tactiques, rail. long / short : longueur du canon.
function PUMP(g, P, M, o) {
  const zT = o.long ? -0.72 : o.short ? -0.56 : -0.64, BY = 0.006, SY = 0.04;
  P.ext(M.body, [[-0.14, -0.032], [-0.14, 0.024], [-0.13, 0.032], [0.065, 0.032], [0.075, 0.02], [0.08, -0.032]], 0.044, 0, null, 0.006);
  P.box(M.dark, 0.002, 0.024, 0.08, 0.0222, 0.004, -0.06);
  P.ext(M.metal, [[-0.07, -0.032], [0.07, -0.032], [0.065, -0.04], [-0.07, -0.04]], 0.03);
  guard(P, M.metal, -0.045, 0.03, -0.04, -0.07, 0.004, 0.012); trigger(P, M, -0.012, -0.04);
  P.xcyl(M.metal, 0.004, 0.034, 0, -0.033, 0.045, 8);
  // Canon, bande ventilée, guidon perle, tube magasin et son bouchon
  P.tube(M.steel, 0.0115, zT, -0.14, 0, BY, 16);
  P.box(M.metal, 0.008, 0.003, -0.14 - zT, 0, BY + 0.017, (zT - 0.14) / 2);
  for (let z = zT + 0.02; z < -0.15; z += 0.03) P.box(M.metal, 0.004, 0.005, 0.006, 0, BY + 0.0135, z);
  P.put(M.brass, new THREE.SphereGeometry(0.0035, 10, 6), 0, BY + 0.0205, zT + 0.012);
  P.tube(M.metal, 0.0115, zT + 0.05, -0.14, 0, -0.022, 14); P.tube(M.steel, 0.0125, zT + 0.03, zT + 0.05, 0, -0.022, 14);
  P.ext(M.metal, [[zT + 0.055, -0.03], [zT + 0.055, BY], [zT + 0.075, BY], [zT + 0.075, -0.03]], 0.026);
  for (const s of [-1, 1]) P.box(M.metal, 0.003, 0.006, 0.12, s * 0.013, -0.024, -0.2);
  // Crosse
  if (o.tac) {
    rail(P, M.metal, -0.12, 0.06, 0.032);
    grip(P, M.poly, M.dark, [[0.04, -0.034], [0.082, -0.034], [0.088, -0.058], [0.112, -0.135], [0.106, -0.145], [0.072, -0.145], [0.066, -0.135], [0.05, -0.08]], 0.032,
      [[0.054, -0.06], [0.076, -0.06], [0.096, -0.126], [0.078, -0.13]]);
    P.tube(M.metal, 0.0145, 0.08, 0.27, 0, 0.0, 16);
    P.ext(M.poly, [[0.17, 0.02], [0.29, 0.02], [0.302, 0.012], [0.302, -0.088], [0.29, -0.093], [0.235, -0.04], [0.2, -0.03], [0.17, -0.022]], 0.04);
    P.ext(M.dark, [[0.302, 0.016], [0.318, 0.016], [0.318, -0.092], [0.302, -0.092]], 0.044);
  } else {
    P.ext(M.wood, [[0.075, 0.028], [0.1, 0.028], [0.4, 0.004], [0.41, -0.006], [0.41, -0.132], [0.395, -0.138], [0.14, -0.07], [0.09, -0.042], [0.08, -0.032]], 0.044);
    P.ext(M.dark, [[0.41, -0.002], [0.428, -0.002], [0.428, -0.136], [0.41, -0.136]], 0.046);
    P.box(M.dark, 0.045, 0.0016, 0.05, 0, -0.03, 0.12, 0.4);
  }
  named(g, 'pump', 0, -0.012, -0.3, 0, Q => {
    Q.ext(o.tac ? M.poly : M.wood, [[-0.09, 0.012], [0.08, 0.012], [0.09, 0.004], [0.09, -0.024], [0.08, -0.032], [-0.09, -0.032], [-0.095, -0.018]], 0.05, 0, null, 0.01);
    for (let z = -0.075; z < 0.08; z += 0.014) Q.box(M.dark, 0.0505, 0.004, 0.005, 0, -0.026, z);
  });
  named(g, 'mag', 0, -0.04, -0.03, 0, Q => { Q.box(M.metal, 0.02, 0.004, 0.05, 0, 0, 0); });
  mark(g, 'port', 0.022, 0.004, -0.06); mark(g, 'tip', 0, BY, zT); mark(g, 'hR', 0, o.tac ? -0.09 : -0.06, o.tac ? 0.075 : 0.13);
  mark(g, 'hL', 0, -0.05, -0.3); mark(g, 'sight', 0, SY, 0.02); mark(g, 'eye', 0, SY, 0.06 - 0.46); mark(g, 'optic', 0, o.tac ? 0.043 : 0.032, -0.04);
}
// Franchi SPAS-12 : boîtier massif, manchon de canon ajouré, tube magasin, pompe, poignée pistolet,
// crosse repliable en métal avec crochet.
function SPAS(g, P, M, o) {
  const SY = 0.058, BY = 0.006;
  P.ext(M.body, [[-0.155, -0.04], [-0.155, 0.03], [-0.14, 0.038], [0.09, 0.038], [0.105, 0.025], [0.105, -0.04]], 0.05, 0, null, 0.006);
  P.box(M.dark, 0.002, 0.024, 0.08, 0.0252, 0.006, -0.06);
  P.ext(M.metal, [[-0.06, -0.04], [0.08, -0.04], [0.075, -0.048], [-0.06, -0.048]], 0.034);
  guard(P, M.metal, -0.035, 0.03, -0.048, -0.08, 0.005, 0.014); trigger(P, M, -0.004, -0.048);
  grip(P, M.poly, M.dark, [[0.03, -0.044], [0.075, -0.044], [0.08, -0.066], [0.106, -0.146], [0.1, -0.156], [0.066, -0.156], [0.06, -0.146], [0.044, -0.09]], 0.034,
    [[0.046, -0.068], [0.068, -0.068], [0.09, -0.136], [0.072, -0.14]]);
  // Manchon ajouré, canon, tube magasin, guidon
  P.tube(M.metal, 0.021, -0.5, -0.155, 0, BY, 20);
  for (let z = -0.48; z < -0.18; z += 0.03) for (const a of [0.4, 1.57, 2.74]) P.box(M.dark, 0.01, 0.01, 0.014, Math.cos(a) * 0.021, BY + Math.sin(a) * 0.021, z);
  P.tube(M.steel, 0.0125, -0.56, -0.5, 0, BY, 16);
  P.tube(M.metal, 0.0135, -0.52, -0.155, 0, -0.03, 14); P.tube(M.steel, 0.014, -0.535, -0.52, 0, -0.03, 14);
  P.ext(M.metal, [[-0.51, -0.04], [-0.51, 0.026], [-0.53, 0.026], [-0.53, -0.04]], 0.024);
  for (const s of [-1, 1]) P.ext(M.metal, [[-0.512, 0.024], [-0.528, 0.024], [-0.526, SY + 0.004], [-0.514, SY + 0.004]], 0.003, s * 0.01);
  post(P, M, SY, -0.52, 0.026, false);
  P.ext(M.metal, [[0.05, 0.036], [0.09, 0.036], [0.09, 0.044], [0.05, 0.044]], 0.03); aperture(P, M, SY, 0.075, 0.005, 0.042);
  // Crosse repliable dépliée avec crochet
  for (const s of [-1, 1]) P.ext(M.metal, [[0.105, 0.024], [0.38, 0.016], [0.38, 0.006], [0.105, 0.012]], 0.007, s * 0.02);
  for (const s of [-1, 1]) P.ext(M.metal, [[0.105, -0.026], [0.38, -0.088], [0.38, -0.098], [0.105, -0.036]], 0.007, s * 0.02);
  P.ext(M.metal, [[0.375, 0.02], [0.39, 0.02], [0.39, -0.1], [0.375, -0.1]], 0.05);
  P.ext(M.metal, [[0.37, -0.1], [0.39, -0.1], [0.36, -0.13], [0.34, -0.128], [0.35, -0.115]], 0.01);
  named(g, 'pump', 0, -0.022, -0.32, 0, Q => {
    Q.ext(M.poly, [[-0.1, 0.012], [0.1, 0.012], [0.1, -0.03], [-0.1, -0.03]], 0.054, 0, null, 0.01);
    for (let z = -0.085; z < 0.09; z += 0.016) Q.box(M.dark, 0.0545, 0.004, 0.006, 0, -0.022, z);
  });
  named(g, 'mag', 0, -0.048, -0.02, 0, Q => { Q.box(M.metal, 0.02, 0.004, 0.05, 0, 0, 0); });
  mark(g, 'port', 0.026, 0.006, -0.06); mark(g, 'tip', 0, BY, -0.56); mark(g, 'hR', 0, -0.1, 0.07);
  mark(g, 'hL', 0, -0.06, -0.32); mark(g, 'sight', 0, SY, 0.075); mark(g, 'optic', 0, 0.038, -0.03);
}
// Fusil de chasse à deux coups juxtaposés : bascule, deux canons et bande, devant bois, crosse anglaise, clé d'ouverture.
function DOUBLE(g, P, M, o) {
  const BY = 0.008, SY = 0.04;
  P.ext(M.body, [[-0.1, -0.026], [-0.1, 0.02], [0.03, 0.026], [0.06, 0.03], [0.07, 0.02], [0.07, -0.03], [0.0, -0.036], [-0.06, -0.036]], 0.05, 0, null, 0.008);
  P.box(M.dark, 0.0505, 0.0016, 0.1, 0, -0.01, -0.02);
  for (const s of [-1, 1]) P.tube(M.steel, 0.0115, -0.66, -0.1, s * 0.0118, BY, 16);
  P.box(M.metal, 0.008, 0.006, 0.56, 0, BY + 0.012, -0.38); P.box(M.metal, 0.012, 0.01, 0.56, 0, BY - 0.012, -0.38);
  P.put(M.brass, new THREE.SphereGeometry(0.0035, 10, 6), 0, BY + 0.017, -0.65);
  P.ext(M.wood, [[-0.1, -0.004], [-0.1, -0.03], [-0.12, -0.036], [-0.3, -0.03], [-0.31, -0.018], [-0.31, -0.004]], 0.05, 0, null, 0.01);
  P.ext(M.metal, [[0.03, 0.028], [0.065, 0.03], [0.08, 0.036], [0.075, 0.042], [0.035, 0.034]], 0.012, 0.008);
  guard(P, M.metal, -0.03, 0.04, -0.034, -0.064, 0.004, 0.012); trigger(P, M, -0.006, -0.034); trigger(P, M, 0.012, -0.034);
  P.ext(M.wood, [[0.07, 0.026], [0.1, 0.024], [0.42, 0.0], [0.43, -0.012], [0.43, -0.13], [0.415, -0.136], [0.12, -0.058], [0.07, -0.032]], 0.044);
  P.ext(M.dark, [[0.43, -0.008], [0.446, -0.008], [0.446, -0.134], [0.43, -0.134]], 0.046);
  named(g, 'mag', 0, BY, -0.1, 0, Q => { for (const s of [-1, 1]) Q.tube(M.brass, 0.012, -0.004, 0.004, s * 0.0118, 0, 14); });
  mark(g, 'port', 0.026, 0.01, -0.1); mark(g, 'tip', 0, BY, -0.66); mark(g, 'hR', 0, -0.06, 0.12);
  mark(g, 'hL', 0, -0.05, -0.2); mark(g, 'sight', 0, SY, 0.02); mark(g, 'eye', 0, SY, 0.06 - 0.46);
}

/* ---------- Armes de poing ---------- */
// Pistolet : culasse à stries, carcasse avec rail et pontet carré, poignée inclinée, hausse et guidon.
// o.type : 'glock' (Glock 17), 'm9' (Beretta 92 : culasse ouverte, chien), '1911' (Colt : plaquettes bois, chien,
// sûreté de poignée), 'de' (Desert Eagle : grosse culasse, canon fixe à rail).
function PISTOL(g, P, M, o) {
  const t = o.type || 'glock', de = t === 'de', m9 = t === 'm9', c1911 = t === '1911';
  const zF = de ? -0.25 : m9 ? -0.215 : -0.205, sh = de ? 0.036 : 0.03, top = sh - 0.012 + 0.004, sw = de ? 0.034 : 0.028;
  // Culasse
  if (m9) {
    P.ext(M.body, [[0.008, -0.012], [0.008, top - 0.004], [0.0, top], [-0.08, top], [-0.09, top - 0.008], [-0.17, top - 0.008], [-0.18, top - 0.012], [zF + 0.005, top - 0.012],
      [zF, top - 0.018], [zF, -0.012]], sw);
    P.tube(M.steel, 0.0085, -0.175, -0.085, 0, 0.004, 14);
    P.ext(M.metal, [[0.0, 0.004], [0.006, 0.004], [0.006, 0.014], [0.0, 0.014]], 0.004, sw / 2 + 0.002);
  } else if (de) {
    P.ext(M.body, [[0.008, -0.012], [0.008, top - 0.004], [0.0, top], [-0.13, top], [-0.13, top - 0.004], [-0.13, top], [zF + 0.006, top], [zF, top - 0.006], [zF, -0.014]], sw, 0, null, 0.003);
    P.ext(M.body, [[-0.1, top], [zF + 0.004, top], [zF + 0.004, top + 0.008], [-0.1, top + 0.008]], 0.014); rail(P, M.metal, zF + 0.01, -0.105, top + 0.008);
    P.box(M.dark, sw + 0.001, 0.0016, -zF - 0.12, 0, top - 0.012, (zF - 0.12) / 2);
  } else {
    P.ext(M.body, [[0.008, -0.012], [0.008, top - 0.004], [0.0, top], [zF + 0.006, top], [zF, top - 0.006], [zF, -0.012]], sw, 0, null, c1911 ? 0.0015 : 0.003);
    P.box(M.dark, sw * 0.55, 0.0016, 0.05, 0, top + 0.0002, -0.075);
  }
  for (let i = 0; i < (c1911 ? 8 : 7); i++) for (const s of [-1, 1]) P.box(M.dark, 0.0012, sh * 0.62, 0.002, s * (sw / 2 + 0.0002), (top - 0.012) / 2 + 0.002, 0.0 - i * 0.0055);
  P.tube(M.dark, de ? 0.011 : 0.0065, zF - 0.0005, zF + 0.002, 0, 0.002, 14);
  P.box(M.dark, 0.0012, 0.008, 0.006, sw / 2 + 0.0002, top - 0.014, -0.06);
  // Carcasse : cache-poussière (rail), pontet, poignée
  const gT = c1911 ? 0.004 : 0.0;
  const front = c1911 ? [[-0.016, -0.1], [-0.03, -0.064]] : [[-0.014, -0.132], [-0.016, -0.124], [-0.011, -0.114], [-0.021, -0.104], [-0.017, -0.094], [-0.027, -0.084], [-0.024, -0.074], [-0.034, -0.062]];
  const gz = c1911 ? -0.08 : -0.1;
  P.ext(M.frame, [[zF + 0.005, -0.012], [0.012, -0.012], [0.022, -0.018], [0.022, -0.026], [0.01, -0.034], [0.046 + gT, -0.14], [0.042 + gT, -0.148], [0.0, -0.158],
    [-0.007, -0.15], ...front, [gz, -0.062], [gz - 0.01, -0.054], [gz - 0.012, -0.032], [zF + 0.06, -0.028], [zF + 0.005, -0.028]], 0.026,
    0, [[[-0.038, -0.028], [gz - 0.003, -0.028], [gz - 0.003, -0.048], [gz + 0.002, -0.055], [-0.042, -0.055]]]);
  if (!c1911 && !de) for (let z = zF + 0.012; z < zF + 0.06; z += 0.012) P.box(M.dark, 0.0265, 0.003, 0.004, 0, -0.024, z);
  trigger(P, M, -0.05, -0.028, 0.02);
  // Plaquettes / quadrillage de la poignée
  const panel = [[-0.022, -0.068], [0.012, -0.068], [0.034, -0.13], [0.0, -0.14], [-0.012, -0.1]];
  if (c1911) for (const s of [-1, 1]) P.ext(M.wood, panel, 0.003, s * 0.0135, null, 0.001);
  else P.ext(M.dark, panel, 0.0272, 0, null, 0.0006);
  // Chien (M9, 1911, DE) et sûreté de poignée (1911)
  if (!(t === 'glock')) P.ext(M.metal, [[0.006, -0.004], [0.016, -0.004], [0.026, top + 0.004], [0.018, top + 0.006], [0.008, top - 0.004]], 0.008);
  if (c1911) P.ext(M.frame, [[0.012, -0.016], [0.036, -0.022], [0.04, -0.03], [0.02, -0.034]], 0.022);
  // Organes de visée
  P.ext(M.metal, [[-0.012, top - 0.002], [0.002, top - 0.002], [0.002, top + 0.006], [-0.01, top + 0.006]], 0.022);
  P.box(M.dark, 0.0045, 0.006, 0.015, 0, top + 0.006, -0.005);
  P.ext(M.metal, [[zF + 0.006, top - 0.002], [zF + 0.016, top - 0.002], [zF + 0.014, top + 0.006], [zF + 0.008, top + 0.006]], 0.004);
  if (o.dot) { P.box(M.dot, 0.0015, 0.0025, 0.0025, 0, top + 0.003, -0.002); P.box(M.dot, 0.002, 0.002, 0.002, 0, top + 0.0045, zF + 0.0085); }
  named(g, 'mag', 0.0, -0.1, 0.004, -0.33, Q => {
    Q.box(M.metal, 0.02, 0.09, 0.03, 0, 0.0, 0);
    Q.ext(M.frame, [[-0.022, -0.054], [0.02, -0.054], [0.022, -0.063], [-0.02, -0.063]], sw - 0.002, 0, null, 0.002);
  });
  mark(g, 'port', sw / 2, top - 0.006, -0.06); mark(g, 'tip', 0, 0.002, zF - 0.004); mark(g, 'hR', 0, -0.09, 0.02);
  mark(g, 'hL', -0.025, -0.1, 0.0); mark(g, 'sight', 0, top + 0.005, -0.005); mark(g, 'optic', 0, top, -0.045);
}
// Revolver (type Colt Python) : carcasse, barillet cannelé, canon à bande ventilée et tenon d'éjecteur plein,
// chien, crosse bois à rainures.
function REVOLVER(g, P, M, o) {
  const bl = o.long ? 0.2 : 0.15, zF = -0.06 - bl, top = 0.028;
  P.ext(M.body, [[-0.065, -0.026], [-0.065, top], [0.03, top], [0.042, 0.016], [0.044, -0.008], [0.036, -0.03], [0.02, -0.038], [-0.03, -0.038], [-0.06, -0.03]], 0.034, 0,
    [[[-0.044, -0.02], [0.006, -0.02], [0.006, 0.02], [-0.044, 0.02]]]);
  // Canon avec bande ventilée et tenon d'éjecteur
  P.ext(M.body, [[-0.065, top], [zF, top], [zF, -0.026], [zF + 0.012, -0.03], [-0.06, -0.03]], 0.026, 0, null, 0.004);
  P.ext(M.body, [[-0.065, top], [zF + 0.002, top], [zF + 0.002, top + 0.008], [-0.065, top + 0.008]], 0.012, 0, null, 0.001);
  for (let z = zF + 0.016; z < -0.075; z += 0.02) P.box(M.dark, 0.0125, 0.005, 0.009, 0, top + 0.004, z);
  P.tube(M.dark, 0.0065, zF - 0.0005, zF + 0.002, 0, 0.012, 14);
  P.ext(M.metal, [[zF + 0.004, top + 0.006], [zF + 0.018, top + 0.006], [zF + 0.016, top + 0.017], [zF + 0.008, top + 0.017]], 0.004);
  P.ext(M.metal, [[0.012, top - 0.002], [0.03, top - 0.002], [0.03, top + 0.006], [0.014, top + 0.006]], 0.016); P.box(M.dark, 0.004, 0.006, 0.019, 0, top + 0.006, 0.021);
  // Chien, pontet, détente
  P.ext(M.metal, [[0.03, 0.0], [0.04, 0.004], [0.056, 0.03], [0.05, 0.036], [0.036, top + 0.004], [0.028, top - 0.002]], 0.009);
  guard(P, M.body, -0.03, 0.022, -0.036, -0.07, 0.004, 0.01); trigger(P, M, -0.004, -0.036, 0.022);
  // Crosse bois
  P.ext(M.wood, [[0.012, -0.03], [0.046, -0.012], [0.058, -0.03], [0.078, -0.13], [0.07, -0.14], [0.03, -0.14], [0.026, -0.128], [0.018, -0.11], [0.022, -0.1], [0.012, -0.09],
    [0.016, -0.08], [0.008, -0.07], [0.006, -0.05]], 0.036);
  P.xcyl(M.metal, 0.004, 0.038, 0, -0.07, 0.045, 10);
  named(g, 'mag', 0, 0.002, -0.019, 0, Q => {
    Q.tube(M.steel, 0.019, -0.025, 0.025, 0, 0, 24);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; Q.box(M.dark, 0.006, 0.006, 0.034, Math.cos(a) * 0.0185, Math.sin(a) * 0.0185, 0, 0, 0, a); }
    Q.tube(M.metal, 0.006, -0.03, -0.025, 0, 0, 10);
  });
  mark(g, 'port', 0.02, 0.01, -0.02); mark(g, 'tip', 0, 0.012, zF - 0.004); mark(g, 'hR', 0, -0.085, 0.045);
  mark(g, 'hL', -0.025, -0.1, 0.03); mark(g, 'sight', 0, top + 0.01, 0.021); mark(g, 'optic', 0, top + 0.008, -0.06);
}

const BUILD = { AR, AK, FAMAS, SCAR, MP5, UZI, P90, THOMPSON, UMP, M249, PKM, BOLT, MOSIN, SVD, M82, PUMP, SPAS, DOUBLE, PISTOL, REVOLVER };
// Remontée du modèle (l'axe du canon est dessiné à y = 0) pour que la poignée tombe dans la main
const DY = { PISTOL: 0.03, REVOLVER: 0.03, P90: 0.02, UZI: 0.03, PUMP: 0.02, DOUBLE: 0.02 };
// Modèle de chaque arme du jeu : [modèle, options]. wood : couleur du bois, mag : couleur du chargeur, poly : couleur des polymères.
const W_BROWN = 0x6e4426, W_RED = 0x7a3a1e, W_DARK = 0x4a2c18, W_LIGHT = 0x9a6a3a, BLACK = 0x1c1d20, FDE = 0xb59a6a, OD = 0x4a5236;
export const MODELS = {
  // Pistolets et revolvers
  pistol: ['PISTOL', { type: 'glock', dot: 1 }], moineau: ['PISTOL', { type: 'glock' }], g17: ['PISTOL', { type: 'glock', dot: 1, poly: BLACK }], mirage: ['PISTOL', { type: 'glock', dot: 1 }],
  frelon: ['PISTOL', { type: 'glock' }], m9: ['PISTOL', { type: 'm9', poly: BLACK }], ombre: ['PISTOL', { type: 'm9' }], aigle: ['PISTOL', { type: '1911' }], deagle: ['PISTOL', { type: 'de', frame: 0x9a9aa0 }],
  revolver: ['REVOLVER', {}], magnum: ['REVOLVER', {}], colosse: ['REVOLVER', { long: 1 }],
  // Pistolets-mitrailleurs
  smg: ['UMP', {}], mamba: ['UMP', {}], mp5: ['MP5', { poly: BLACK }], cobra: ['MP5', { a3: 1 }], scorpion: ['MP5', { sd: 1, a3: 1 }], uzi: ['UZI', { poly: BLACK }], guepe: ['UZI', {}],
  p90: ['P90', { poly: BLACK, mag: 0x3a3a34 }], tempete: ['THOMPSON', { wood: W_LIGHT }],
  // Fusils d'assaut
  rifle: ['AR', {}], m4a1: ['AR', { poly: BLACK }], tigre: ['AR', {}], lynx: ['AR', {}], chacal: ['AR', {}], m16a4: ['AR', { long: 1, stk: 'a2', hg: 'round', poly: BLACK }],
  ak47: ['AK', { wood: W_RED, mag: 0x2a2b2e }], loup: ['AK', { wood: W_BROWN, mag: 0x7a3a1e, fold: 1 }],
  famas: ['FAMAS', { poly: BLACK, mag: 0x2a2b2e }], scarh: ['SCAR', { poly: FDE, body: FDE, mag: 0x2a2b2e }], vautour: ['SCAR', {}], dragon: ['SCAR', {}],
  // Mitrailleuses
  lmg: ['M249', {}], m249: ['M249', { poly: BLACK, mag: OD }], bison: ['M249', {}], pkm: ['PKM', { wood: W_RED, mag: OD }], rhino: ['PKM', { wood: W_BROWN }], grizzli: ['PKM', { wood: W_DARK }],
  // Précision
  sniper: ['BOLT', {}], eclair: ['BOLT', {}], m24: ['BOLT', { stock: 0x4a5a3a }], sentinelle: ['BOLT', { long: 1 }], mosin: ['MOSIN', { wood: W_RED }],
  svd: ['SVD', { wood: W_RED }], faucheuse: ['SVD', { wood: W_BROWN }], m82: ['M82', { poly: BLACK }], harpon: ['M82', {}],
  // Pompes
  shotgun: ['PUMP', { wood: W_BROWN }], m870: ['PUMP', { wood: W_DARK }], tornade: ['PUMP', { long: 1, wood: W_LIGHT }], barracuda: ['PUMP', { tac: 1, short: 1 }],
  spas12: ['SPAS', { poly: BLACK }], ouragan: ['SPAS', {}], canon: ['DOUBLE', { wood: W_BROWN }]
};
// Le modèle fournit-il déjà le tambour (le jeu n'en ajoute pas un deuxième) ?
export const hasDrum = id => MODELS[id] && ['THOMPSON', 'P90', 'M249', 'PKM'].includes(MODELS[id][0]);

// Construit l'arme. camo : couleur du corps ; L : apparence de l'arme (poly = couleur des polymères).
export function realGun(id, camo, L = {}) {
  const def = MODELS[id]; if (!def) return null;
  const [kind, o] = def, g = new THREE.Group(), P = new Parts();
  const phong = (c, sh = 40, sp = 0x404040) => new THREE.MeshPhongMaterial({ color: c, shininess: sh, specular: sp });
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  // Le revêtement choisi par le joueur colore le corps ; la couleur d'origine (o.body) sert pour le revêtement par défaut
  const body = phong(o.body && camo === 0x23262b ? o.body : camo, 35); body.userData.body = 1;
  const polyC = o.poly || L.poly || 0x1d1f23;
  const M = {
    body, poly: phong(polyC, 18, 0x202020), dark: lam(0x101114), metal: phong(0x2a2d31, 45), steel: phong(0x4f555c, 70, 0x666666),
    wood: phong(o.wood || W_BROWN, 22, 0x2a1a10), wood2: phong(new THREE.Color(o.wood || W_BROWN).multiplyScalar(0.62).getHex(), 15, 0x1a1008),
    mag: phong(o.mag || (kind === 'AK' ? W_RED : kind === 'M249' || kind === 'PKM' ? OD : 0x26282c), 25),
    stock: phong(o.stock || polyC, 15, 0x202020), frame: phong(o.frame || (kind === 'PISTOL' && o.type === '1911' ? camo : polyC), 20),
    scope: phong(0x18191c, 40), brass: phong(0xc9a24a, 70, 0x806020), lens: phong(0x1f4e7a, 100, 0xaaaaaa),
    red: new THREE.MeshBasicMaterial({ color: 0xff2a2a }), dot: new THREE.MeshBasicMaterial({ color: 0x5aff7a }),
    glass: new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.18, depthWrite: false })
  };
  BUILD[kind](g, P, M, o);
  P.into(g);
  const dy = DY[kind] ?? 0.01;
  for (const c of g.children) c.position.y += dy;
  return g;
}
// Lunette posée sur le rail d'un fusil (vise à travers : le point de visée passe au centre).
export function railScope(g, camo) {
  const sight = g.getObjectByName('sight'); if (!sight) return;
  const P = new Parts(), lam = c => new THREE.MeshPhongMaterial({ color: c, shininess: 40 });
  const M = { scope: lam(0x18191c), metal: lam(0x2a2d31), dark: lam(0x101114), lens: new THREE.MeshPhongMaterial({ color: 0x1f4e7a, shininess: 100 }) };
  const y = sight.position.y + 0.015, z1 = sight.position.z + 0.02;
  scope(P, M, g, y, z1 - 0.3, z1, 0.0135, 0.024, 0.02, sight.position.y - 0.03);
  P.into(g);
  sight.position.y = y;
}

// Modèles 3D des armes, dessinés d'après de vraies armes (proportions, pièces, organes de visée).
// Chaque arme du jeu utilise un modèle (AR-15, AK, FAMAS, SCAR, MP5, UZI, P90, M249, PKM, fusils à verrou…)
// avec ses couleurs. Les pièces sont regroupées par matériau (peu d'objets à dessiner).
// Repère : l'avant est vers -z, le haut vers +y ; la poignée est vers z = 0,04.
// Points nommés utilisés par le jeu : tip (bouche), sight (visée), hR / hL (mains), port (éjection),
// et les groupes mag (chargeur), pump (pompe), bolt (culasse).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const _m = new THREE.Matrix4(), _e = new THREE.Euler();
const HP = Math.PI / 2;

// Pièces d'un même objet, fusionnées par matériau
class Parts {
  constructor() { this.m = new Map(); }
  put(mat, geo, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (rx || ry || rz) geo.applyMatrix4(_m.makeRotationFromEuler(_e.set(rx, ry, rz)));
    geo.translate(x, y, z);
    const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
  }
  box(mat, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.put(mat, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  rbox(mat, w, h, d, r, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.put(mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)), x, y, z, rx, ry, rz); }
  // Cylindre le long de z, de z0 (avant) à z1 (arrière) ; r0 à l'avant, r1 à l'arrière
  tube(mat, r0, z0, z1, x = 0, y = 0, seg = 14, r1 = r0) { const L = Math.abs(z1 - z0); return this.put(mat, new THREE.CylinderGeometry(r0, r1, L, seg), x, y, (z0 + z1) / 2, -HP); }
  // Cylindre le long de x (barillet de lunette, tambour…)
  xcyl(mat, r, len, x = 0, y = 0, z = 0, seg = 16) { return this.put(mat, new THREE.CylinderGeometry(r, r, len, seg), x, y, z, 0, 0, HP); }
  // Cylindre vertical
  ycyl(mat, r, len, x = 0, y = 0, z = 0, seg = 12) { return this.put(mat, new THREE.CylinderGeometry(r, r, len, seg), x, y, z); }
  into(group) {
    for (const [mat, list] of this.m) { const g = mergeGeometries(list); list.forEach(x => x.dispose()); group.add(new THREE.Mesh(g, mat)); }
    this.m.clear(); return group;
  }
}

/* ---------- Pièces communes ---------- */
// Rail Picatinny de z0 à z1 (dents tous les 2 cm)
function rail(P, mat, z0, z1, y, x = 0, side = 0) {
  const len = z1 - z0, w = 0.026;
  if (!side) { P.box(mat, w, 0.008, len, x, y, (z0 + z1) / 2); for (let z = z0 + 0.008; z < z1 - 0.004; z += 0.02) P.box(mat, w + 0.006, 0.007, 0.011, x, y + 0.007, z); }
  else { const s = Math.sign(x); P.box(mat, 0.008, w, len, x, y, (z0 + z1) / 2); for (let z = z0 + 0.008; z < z1 - 0.004; z += 0.02) P.box(mat, 0.007, w + 0.006, 0.011, x + s * 0.007, y, z); }
}
// Pontet et détente (y = bas du boîtier, z = centre de la détente)
function trig(P, M, y, z, len = 0.08, mat = M.metal) {
  P.box(mat, 0.012, 0.007, len, 0, y - 0.045, z - 0.005);
  P.box(mat, 0.012, 0.045, 0.008, 0, y - 0.024, z - 0.005 - len / 2);
  P.box(M.steel, 0.008, 0.03, 0.008, 0, y - 0.017, z + 0.004, 0.25);
}
// Poignée pistolet inclinée, avec quadrillage
function pgrip(P, mat, dark, y, z, rake = -0.3, h = 0.11, w = 0.034, d = 0.052) {
  P.rbox(mat, w, h, d, 0.012, 0, y, z, rake);
  P.box(dark, w + 0.002, h * 0.55, d * 0.55, 0, y - 0.005, z + 0.005, rake);
}
// Cache-flamme « cage » (fentes)
function birdcage(P, M, y, z, r = 0.015, len = 0.05) {
  P.tube(M.metal, r, z - len, z, 0, y);
  for (const a of [0, 1, 2, 3]) { const ang = a * HP + 0.4; P.box(M.dark, 0.004, 0.004, len * 0.6, Math.cos(ang) * r, y + Math.sin(ang) * r, z - len * 0.55); }
}
// Frein de bouche à deux chambres
function brake2(P, M, y, z, w = 0.05, h = 0.04, len = 0.09) {
  P.box(M.metal, w, h, len, 0, y, z - len / 2);
  for (const k of [0.3, 0.7]) for (const s of [-1, 1]) P.box(M.dark, 0.004, h * 0.7, len * 0.22, s * (w / 2 + 0.001), y, z - len * k);
}
// Hausse en anneau (repliable) : trou centré sur (y, z)
function aperture(P, M, y, z, r = 0.009) {
  P.box(M.metal, 0.034, 0.014, 0.014, 0, y - r - 0.007, z);
  P.box(M.metal, 0.007, 2 * r + 0.006, 0.01, r + 0.0035, y, z); P.box(M.metal, 0.007, 2 * r + 0.006, 0.01, -r - 0.0035, y, z);
  P.box(M.metal, 2 * r + 0.014, 0.006, 0.01, 0, y + r + 0.003, z);
}
// Guidon (poteau) dont la pointe est à y, avec ses oreilles
function post(P, M, y, z, base, ears = true) {
  P.box(M.metal, 0.004, y - base, 0.005, 0, (y + base) / 2, z);
  if (ears) for (const s of [-1, 1]) P.box(M.metal, 0.005, (y - base) * 0.9, 0.012, s * 0.011, base + (y - base) * 0.45, z);
}
// Lunette : tube, objectif, oculaire, anneaux et tourelles (centre à y, de z0 à z1)
function scope(P, M, g, y, z0, z1, r = 0.02, ro = 0.03, re = 0.026, mountY = null, x = 0) {
  const len = z1 - z0;
  P.tube(M.scope, r, z0 + 0.06, z1 - 0.05, x, y);
  P.tube(M.scope, ro, z0, z0 + 0.03, x, y, 18); P.tube(M.scope, r, z0 + 0.03, z0 + 0.06, x, y, 18, ro);
  P.tube(M.scope, re, z1 - 0.035, z1, x, y, 18); P.tube(M.scope, r, z1 - 0.05, z1 - 0.035, x, y, 18, re);
  P.ycyl(M.scope, 0.011, 0.022, x, y + r + 0.008, z0 + len * 0.5); P.xcyl(M.scope, 0.011, 0.022, x + r + 0.008, y, z0 + len * 0.5);
  if (mountY !== null) for (const k of [0.3, 0.72]) { const z = z0 + len * k; P.box(M.metal, 0.02, y - mountY, 0.018, x, (y + mountY) / 2, z); P.tube(M.metal, r + 0.004, z - 0.009, z + 0.009, x, y); }
  const lens = new THREE.Mesh(new THREE.CircleGeometry(ro * 0.85, 18), M.lens); lens.rotation.y = Math.PI; lens.position.set(x, y, z0 - 0.001); g.add(lens);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(re * 0.8, 18), M.lens); eye.position.set(x, y, z1 + 0.001); g.add(eye);
}
// Bipied replié sous le canon
function bipod(P, M, y, z, len = 0.2) {
  P.box(M.metal, 0.03, 0.02, 0.025, 0, y, z);
  for (const s of [-1, 1]) P.box(M.metal, 0.009, 0.009, len, s * 0.013, y - 0.012, z + len / 2);
}
const mark = (g, n, x, y, z) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); g.add(o); return o; };
function named(g, n, x, y, z, rx, fn) { const G = new THREE.Group(); G.name = n; G.position.set(x, y, z); G.rotation.x = rx; const Q = new Parts(); fn(Q); Q.into(G); g.add(G); return G; }

/* ---------- Fusils ---------- */
// AR-15 / M4 / M16 : boîtier en alu, rail, poignée de garde, hausse et guidon triangulaire, cache-flamme.
function AR(g, P, M, o) {
  const long = !!o.long, hgL = long ? 0.3 : 0.23, zH = -0.21, zF = zH - hgL, zTip = zF - (long ? 0.2 : 0.15);
  P.box(M.body, 0.054, 0.05, 0.27, 0, 0.037, -0.075);
  P.box(M.body, 0.05, 0.056, 0.17, 0, -0.014, -0.05);
  P.box(M.body, 0.058, 0.05, 0.085, 0, -0.06, -0.115);
  rail(P, M.metal, zH + 0.005, 0.06, 0.066);
  P.box(M.dark, 0.002, 0.026, 0.07, 0.028, 0.032, -0.07);
  P.tube(M.metal, 0.009, -0.01, 0.02, 0.031, 0.046);
  P.box(M.body, 0.012, 0.018, 0.024, 0.031, 0.05, -0.015);
  P.box(M.metal, 0.05, 0.01, 0.02, 0, 0.058, 0.072); P.box(M.metal, 0.012, 0.01, 0.025, -0.026, 0.058, 0.075);
  P.box(M.metal, 0.004, 0.012, 0.012, 0.027, -0.012, -0.09);
  P.box(M.metal, 0.004, 0.01, 0.02, -0.026, 0.0, 0.0);
  pgrip(P, M.poly, M.dark, -0.085, 0.045);
  trig(P, M, -0.042, -0.025, 0.085, M.body);
  // Handguard
  if (o.hg === 'round') {
    P.tube(M.poly, 0.034, zF, zH, 0, 0.026, 18);
    for (let z = zF + 0.025; z < zH - 0.01; z += 0.03) P.tube(M.dark, 0.0345, z, z + 0.008, 0, 0.026, 18);
    P.tube(M.metal, 0.037, zH, zH + 0.015, 0, 0.026, 18);
  } else {
    P.box(M.poly, 0.062, 0.062, hgL, 0, 0.026, (zF + zH) / 2);
    rail(P, M.metal, zF + 0.01, zH, 0.062);
    rail(P, M.metal, zF + 0.03, zH - 0.04, 0.026, 0.034, 1); rail(P, M.metal, zF + 0.03, zH - 0.04, 0.026, -0.034, 1);
    P.box(M.metal, 0.026, 0.008, hgL - 0.04, 0, -0.008, (zF + zH) / 2 - 0.01);
  }
  // Canon, guidon triangulaire, cache-flamme
  P.tube(M.steel, 0.011, zTip + 0.05, zF, 0, 0.026);
  P.box(M.metal, 0.022, 0.05, 0.03, 0, 0.046, zF - 0.035); P.box(M.metal, 0.024, 0.018, 0.04, 0, 0.026, zF - 0.035);
  post(P, M, 0.098, zF - 0.035, 0.07);
  birdcage(P, M, 0.026, zTip + 0.05);
  // Hausse repliable, tube de crosse et crosse
  aperture(P, M, 0.098, 0.035);
  P.tube(M.metal, 0.016, 0.06, 0.2, 0, 0.03);
  if (o.stk === 'a2') {
    P.box(M.poly, 0.048, 0.07, 0.12, 0, 0.012, 0.13); P.box(M.poly, 0.05, 0.1, 0.13, 0, -0.005, 0.245, 0.08);
    P.box(M.dark, 0.052, 0.11, 0.015, 0, -0.008, 0.315, 0.08);
  } else {
    P.box(M.poly, 0.05, 0.05, 0.13, 0, 0.033, 0.245); P.box(M.poly, 0.04, 0.04, 0.12, 0, -0.01, 0.245, 0.3);
    P.box(M.poly, 0.02, 0.04, 0.03, 0, 0.0, 0.19);
    P.box(M.dark, 0.054, 0.11, 0.018, 0, 0.005, 0.315);
  }
  // Chargeur STANAG (légèrement courbe)
  named(g, 'mag', 0, -0.085, -0.115, 0.1, Q => {
    Q.box(M.mag, 0.05, 0.12, 0.064, 0, -0.06, 0); Q.box(M.mag, 0.05, 0.07, 0.064, 0, -0.145, -0.008, 0.18);
    Q.box(M.dark, 0.052, 0.012, 0.07, 0, -0.18, -0.016, 0.18);
    for (const y of [-0.04, -0.08, -0.12]) Q.box(M.dark, 0.051, 0.004, 0.05, 0, y, 0);
  });
  mark(g, 'port', 0.032, 0.035, -0.06); mark(g, 'tip', 0, 0.026, zTip); mark(g, 'hR', 0, -0.095, 0.04);
  mark(g, 'hL', 0, -0.035, (zF + zH) / 2); mark(g, 'sight', 0, 0.098, 0.035);
}
// AK-47 / AKM : couvercle de boîtier, tube d'emprunt de gaz, garde-main bois, chargeur banane, frein incliné.
function AK(g, P, M, o) {
  P.box(M.body, 0.048, 0.055, 0.3, 0, 0.018, -0.06);
  P.rbox(M.body, 0.046, 0.024, 0.29, 0.01, 0, 0.05, -0.065);
  P.box(M.metal, 0.03, 0.03, 0.05, 0, 0.045, -0.235);
  P.box(M.metal, 0.03, 0.006, 0.07, 0, 0.066, -0.215, -0.04);
  P.box(M.steel, 0.03, 0.012, 0.012, 0.038, 0.032, -0.05); P.box(M.metal, 0.02, 0.012, 0.03, 0.026, 0.032, -0.05);
  P.box(M.metal, 0.003, 0.012, 0.13, 0.025, 0.018, -0.04);
  P.box(M.metal, 0.006, 0.006, 0.02, 0, 0.069, 0.08);
  // Tube de gaz et garde-main supérieur, garde-main inférieur
  P.tube(M.metal, 0.012, -0.48, -0.26, 0, 0.05);
  P.rbox(M.wood, 0.042, 0.03, 0.17, 0.01, 0, 0.052, -0.35);
  P.rbox(M.wood, 0.056, 0.05, 0.19, 0.016, 0, 0.003, -0.34);
  P.box(M.metal, 0.058, 0.012, 0.015, 0, 0.003, -0.25);
  P.tube(M.steel, 0.01, -0.66, -0.24, 0, 0.016);
  P.box(M.metal, 0.03, 0.055, 0.035, 0, 0.033, -0.5);
  P.box(M.metal, 0.024, 0.035, 0.025, 0, 0.04, -0.6); post(P, M, 0.078, -0.6, 0.055);
  P.tube(M.metal, 0.014, -0.7, -0.66, 0, 0.016); P.box(M.dark, 0.016, 0.006, 0.012, 0, 0.026, -0.695, 0.5);
  P.rbox(M.wood2, 0.034, 0.1, 0.05, 0.012, 0, -0.065, 0.05, -0.32);
  trig(P, M, -0.01, -0.03, 0.09);
  // Crosse bois (fixe) ou repliable en métal
  if (o.fold) {
    P.box(M.metal, 0.012, 0.012, 0.25, 0, 0.03, 0.2); P.box(M.metal, 0.012, 0.012, 0.24, 0, -0.03, 0.2, 0.18);
    P.box(M.metal, 0.04, 0.1, 0.012, 0, -0.01, 0.325);
  } else {
    P.box(M.wood, 0.042, 0.055, 0.28, 0, -0.005, 0.2, 0.13); P.box(M.wood, 0.042, 0.05, 0.16, 0, -0.045, 0.255, 0.22);
    P.box(M.metal, 0.044, 0.11, 0.012, 0, -0.045, 0.333, 0.12);
  }
  // Chargeur banane
  named(g, 'mag', 0, -0.01, -0.105, 0.12, Q => {
    Q.box(M.mag, 0.046, 0.08, 0.075, 0, -0.04, 0); Q.box(M.mag, 0.046, 0.075, 0.072, 0, -0.11, -0.018, 0.25);
    Q.box(M.mag, 0.046, 0.07, 0.068, 0, -0.17, -0.055, 0.5); Q.box(M.dark, 0.048, 0.012, 0.074, 0, -0.205, -0.075, 0.5);
    for (const y of [-0.03, -0.065]) Q.box(M.dark, 0.047, 0.004, 0.05, 0, y, 0);
  });
  mark(g, 'port', 0.03, 0.03, -0.06); mark(g, 'tip', 0, 0.016, -0.7); mark(g, 'hR', 0, -0.095, 0.04);
  mark(g, 'hL', 0, -0.03, -0.34); mark(g, 'sight', 0, 0.078, -0.2);
}
// FAMAS : bullpup, longue poignée de transport avec les organes de visée, pontet intégral, chargeur derrière la poignée.
function FAMAS(g, P, M, o) {
  P.rbox(M.body, 0.058, 0.085, 0.52, 0.018, 0, 0.0, 0.13);
  P.rbox(M.body, 0.056, 0.05, 0.2, 0.016, 0, -0.045, -0.12);
  P.rbox(M.poly, 0.03, 0.03, 0.44, 0.012, 0, 0.108, 0.07);
  P.box(M.poly, 0.03, 0.06, 0.04, 0, 0.068, -0.13); P.box(M.poly, 0.03, 0.06, 0.04, 0, 0.068, 0.25);
  P.box(M.metal, 0.012, 0.01, 0.035, 0, 0.06, 0.03); P.box(M.metal, 0.03, 0.01, 0.01, 0, 0.06, 0.045);
  aperture(P, M, 0.135, 0.22); post(P, M, 0.135, -0.13, 0.123);
  P.box(M.poly, 0.012, 0.01, 0.17, 0, -0.088, -0.03); P.box(M.poly, 0.012, 0.05, 0.012, 0, -0.065, -0.12);
  P.box(M.steel, 0.008, 0.03, 0.008, 0, -0.056, -0.005, 0.25);
  pgrip(P, M.poly, M.dark, -0.095, 0.045, -0.22);
  P.rbox(M.poly, 0.062, 0.035, 0.16, 0.012, 0, 0.055, 0.26);
  P.box(M.dark, 0.064, 0.1, 0.02, 0, 0.0, 0.395);
  P.tube(M.steel, 0.011, -0.36, -0.12, 0, 0.02);
  P.tube(M.metal, 0.017, -0.4, -0.34, 0, 0.02); for (const z of [-0.39, -0.37, -0.35]) P.tube(M.dark, 0.0175, z, z + 0.005, 0, 0.02);
  for (const s of [-1, 1]) P.box(M.metal, 0.008, 0.008, 0.2, s * 0.033, -0.01, -0.12);
  named(g, 'mag', 0, -0.035, 0.17, 0.08, Q => { Q.box(M.mag, 0.048, 0.13, 0.06, 0, -0.065, 0); Q.box(M.dark, 0.05, 0.012, 0.064, 0, -0.13, 0); });
  mark(g, 'port', 0.031, 0.02, 0.15); mark(g, 'tip', 0, 0.02, -0.4); mark(g, 'hR', 0, -0.1, 0.04);
  mark(g, 'hL', 0, -0.05, -0.15); mark(g, 'sight', 0, 0.135, 0.22);
}
// SCAR-H : grand boîtier supérieur avec rail intégral, boîtier inférieur polymère, crosse repliable.
function SCAR(g, P, M, o) {
  P.box(M.body, 0.058, 0.058, 0.38, 0, 0.04, -0.13);
  rail(P, M.metal, -0.32, 0.06, 0.073);
  rail(P, M.metal, -0.31, -0.2, 0.035, 0.033, 1); rail(P, M.metal, -0.31, -0.2, 0.035, -0.033, 1);
  P.box(M.poly, 0.05, 0.05, 0.17, 0, -0.012, -0.05); P.box(M.poly, 0.056, 0.045, 0.08, 0, -0.055, -0.12);
  P.box(M.metal, 0.025, 0.012, 0.02, -0.04, 0.05, -0.2); P.box(M.metal, 0.012, 0.012, 0.012, -0.05, 0.05, -0.2);
  P.box(M.dark, 0.002, 0.024, 0.06, 0.03, 0.035, -0.06);
  pgrip(P, M.poly, M.dark, -0.085, 0.045);
  trig(P, M, -0.037, -0.025, 0.085, M.poly);
  P.tube(M.steel, 0.012, -0.55, -0.32, 0, 0.03); P.box(M.metal, 0.03, 0.035, 0.04, 0, 0.03, -0.34);
  birdcage(P, M, 0.03, -0.55, 0.017, 0.055);
  aperture(P, M, 0.1, 0.035); post(P, M, 0.1, -0.3, 0.08);
  P.box(M.poly, 0.05, 0.07, 0.05, 0, 0.035, 0.085);
  P.box(M.poly, 0.044, 0.045, 0.2, 0, 0.038, 0.2); P.box(M.poly, 0.026, 0.026, 0.17, 0, -0.012, 0.225, 0.32);
  P.box(M.poly, 0.046, 0.02, 0.11, 0, 0.069, 0.23);
  P.box(M.dark, 0.05, 0.1, 0.02, 0, 0.016, 0.31);
  named(g, 'mag', 0, -0.075, -0.12, 0.05, Q => { Q.box(M.mag, 0.05, 0.12, 0.072, 0, -0.06, 0); Q.box(M.dark, 0.052, 0.012, 0.076, 0, -0.123, 0); for (const y of [-0.035, -0.075]) Q.box(M.dark, 0.051, 0.004, 0.056, 0, y, 0); });
  mark(g, 'port', 0.032, 0.035, -0.06); mark(g, 'tip', 0, 0.03, -0.6); mark(g, 'hR', 0, -0.095, 0.04);
  mark(g, 'hL', 0, -0.03, -0.3); mark(g, 'sight', 0, 0.1, 0.035);
}

/* ---------- Pistolets-mitrailleurs ---------- */
// MP5 : boîtier tubulaire, tube d'armement au-dessus du canon, hausse à tambour, chargeur courbe étroit.
function MP5(g, P, M, o) {
  P.rbox(M.body, 0.05, 0.062, 0.31, 0.02, 0, 0.026, -0.08);
  P.tube(M.body, 0.014, -0.4, -0.22, 0, 0.064);
  P.box(M.metal, 0.026, 0.01, 0.012, -0.03, 0.066, -0.33);
  P.box(M.poly, 0.04, 0.045, 0.13, 0, -0.03, 0.02);
  pgrip(P, M.poly, M.dark, -0.08, 0.05);
  P.box(M.poly, 0.012, 0.007, 0.07, 0, -0.06, -0.02); P.box(M.steel, 0.008, 0.025, 0.008, 0, -0.05, -0.01, 0.25);
  if (o.sd) {
    P.tube(M.poly, 0.03, -0.62, -0.22, 0, 0.026, 18); P.tube(M.dark, 0.031, -0.62, -0.61, 0, 0.026, 18);
    for (let z = -0.58; z < -0.26; z += 0.04) P.tube(M.dark, 0.0305, z, z + 0.006, 0, 0.026, 18);
  } else {
    P.rbox(M.poly, 0.058, 0.055, 0.16, 0.02, 0, 0.012, -0.31);
    P.tube(M.steel, 0.01, -0.47, -0.38, 0, 0.026); P.tube(M.metal, 0.014, -0.5, -0.47, 0, 0.026);
  }
  P.box(M.metal, 0.03, 0.03, 0.03, 0, 0.073, -0.4); post(P, M, 0.098, -0.4, 0.085);
  P.xcyl(M.metal, 0.019, 0.03, 0, 0.098, 0.05); P.box(M.metal, 0.024, 0.02, 0.03, 0, 0.068, 0.05);
  P.tube(M.metal, 0.006, 0.06, 0.25, 0.02, 0.03); P.tube(M.metal, 0.006, 0.06, 0.25, -0.02, 0.03);
  P.rbox(M.poly, 0.052, 0.11, 0.025, 0.008, 0, 0.005, 0.26);
  named(g, 'mag', 0, -0.005, -0.13, 0.22, Q => { Q.box(M.mag, 0.03, 0.1, 0.042, 0, -0.05, 0); Q.box(M.mag, 0.03, 0.09, 0.04, 0, -0.135, -0.015, 0.3); Q.box(M.dark, 0.032, 0.01, 0.044, 0, -0.178, -0.028, 0.3); });
  mark(g, 'port', 0.028, 0.03, -0.08); mark(g, 'tip', 0, 0.026, o.sd ? -0.62 : -0.5); mark(g, 'hR', 0, -0.09, 0.045);
  mark(g, 'hL', 0, -0.02, -0.3); mark(g, 'sight', 0, 0.098, 0.05);
}
// UZI : boîtier carré, chargeur dans la poignée, crosse métallique, guidon protégé.
function UZI(g, P, M, o) {
  P.box(M.body, 0.052, 0.068, 0.36, 0, 0.022, -0.1);
  for (let z = -0.26; z < 0.06; z += 0.05) P.box(M.dark, 0.054, 0.004, 0.012, 0, 0.056, z);
  P.box(M.metal, 0.014, 0.016, 0.02, 0, 0.064, -0.16);
  P.tube(M.metal, 0.021, -0.31, -0.28, 0, 0.02); P.tube(M.steel, 0.01, -0.36, -0.31, 0, 0.02);
  P.box(M.metal, 0.03, 0.02, 0.025, 0, 0.065, -0.26); post(P, M, 0.088, -0.26, 0.072);
  aperture(P, M, 0.088, 0.05, 0.007);
  P.rbox(M.poly, 0.042, 0.13, 0.064, 0.012, 0, -0.075, 0.04, -0.06);
  P.box(M.metal, 0.044, 0.03, 0.012, 0, -0.03, 0.075);
  P.box(M.metal, 0.012, 0.007, 0.075, 0, -0.06, -0.03); P.box(M.metal, 0.012, 0.045, 0.008, 0, -0.04, -0.067); P.box(M.steel, 0.008, 0.028, 0.008, 0, -0.032, -0.02, 0.25);
  P.box(M.metal, 0.012, 0.01, 0.24, 0, 0.035, 0.2); P.box(M.metal, 0.012, 0.01, 0.24, 0, -0.025, 0.19, 0.12);
  P.box(M.metal, 0.05, 0.1, 0.012, 0, 0.0, 0.315);
  named(g, 'mag', 0, -0.13, 0.044, -0.06, Q => { Q.box(M.mag, 0.03, 0.1, 0.042, 0, -0.03, 0); Q.box(M.dark, 0.034, 0.012, 0.046, 0, -0.08, 0); });
  mark(g, 'port', 0.028, 0.03, -0.06); mark(g, 'tip', 0, 0.02, -0.37); mark(g, 'hR', 0, -0.09, 0.045);
  mark(g, 'hL', 0, -0.0, -0.22); mark(g, 'sight', 0, 0.088, 0.05);
}
// P90 : bullpup aux formes arrondies, chargeur sur le dessus, viseur réflex intégré.
function P90(g, P, M, o) {
  P.rbox(M.body, 0.06, 0.09, 0.44, 0.03, 0, 0.0, 0.14);
  P.rbox(M.body, 0.054, 0.1, 0.07, 0.025, 0, -0.07, -0.04);
  P.rbox(M.body, 0.054, 0.03, 0.14, 0.012, 0, -0.105, 0.04);
  pgrip(P, M.poly, M.dark, -0.07, 0.05, -0.15, 0.09, 0.036, 0.05);
  P.box(M.steel, 0.008, 0.026, 0.008, 0, -0.05, -0.0, 0.25);
  P.box(M.dark, 0.062, 0.1, 0.02, 0, 0.0, 0.36);
  P.tube(M.steel, 0.012, -0.17, -0.08, 0, 0.01); P.tube(M.metal, 0.016, -0.2, -0.16, 0, 0.01);
  P.box(M.poly, 0.04, 0.02, 0.07, 0, 0.06, -0.04); for (const sd of [-1, 1]) P.box(M.poly, 0.007, 0.05, 0.07, sd * 0.019, 0.09, -0.04); P.box(M.poly, 0.045, 0.008, 0.07, 0, 0.118, -0.04);
  P.box(M.glass, 0.026, 0.026, 0.003, 0, 0.09, -0.06); P.box(M.red, 0.004, 0.004, 0.002, 0, 0.09, -0.062);
  for (const s of [-1, 1]) P.box(M.metal, 0.008, 0.012, 0.03, s * 0.033, 0.02, -0.06);
  named(g, 'mag', 0, 0.052, 0.14, 0, Q => { Q.box(M.mag, 0.05, 0.022, 0.3, 0, 0, 0); Q.box(M.dark, 0.046, 0.006, 0.28, 0, 0.012, 0); });
  mark(g, 'port', 0.0, -0.06, 0.2); mark(g, 'tip', 0, 0.01, -0.2); mark(g, 'hR', 0, -0.09, 0.05);
  mark(g, 'hL', 0, -0.06, -0.06); mark(g, 'sight', 0, 0.09, -0.04);
}
// Thompson : canon à ailettes, compensateur, poignée avant et crosse en bois, chargeur camembert.
function THOMPSON(g, P, M, o) {
  P.box(M.body, 0.05, 0.065, 0.28, 0, 0.03, -0.06); P.box(M.body, 0.046, 0.04, 0.16, 0, -0.018, -0.04);
  P.box(M.metal, 0.014, 0.016, 0.02, 0, 0.07, -0.1);
  P.tube(M.steel, 0.012, -0.42, -0.2, 0, 0.028);
  for (let z = -0.36; z < -0.2; z += 0.014) P.tube(M.metal, 0.019, z, z + 0.007, 0, 0.028);
  P.tube(M.metal, 0.017, -0.48, -0.42, 0, 0.028); P.box(M.dark, 0.03, 0.004, 0.006, 0, 0.044, -0.46); P.box(M.dark, 0.03, 0.004, 0.006, 0, 0.044, -0.45);
  post(P, M, 0.08, -0.43, 0.045, false); aperture(P, M, 0.08, 0.04, 0.007);
  P.rbox(M.wood, 0.036, 0.1, 0.05, 0.014, 0, -0.04, -0.3, -0.12); for (const y of [-0.03, -0.055, -0.08]) P.box(M.wood2, 0.038, 0.006, 0.03, 0, y, -0.32);
  P.rbox(M.wood, 0.036, 0.1, 0.05, 0.012, 0, -0.07, 0.06, -0.3);
  trig(P, M, -0.038, -0.01, 0.08);
  P.box(M.wood, 0.042, 0.06, 0.2, 0, 0.005, 0.18, 0.12); P.box(M.wood, 0.044, 0.1, 0.12, 0, -0.03, 0.27, 0.14);
  P.box(M.metal, 0.046, 0.11, 0.01, 0, -0.035, 0.335, 0.14);
  named(g, 'mag', 0, -0.04, -0.12, 0, Q => { Q.xcyl(M.mag, 0.08, 0.044, 0, -0.08, 0, 22); Q.xcyl(M.dark, 0.02, 0.048, 0, -0.08, 0); Q.box(M.mag, 0.03, 0.04, 0.04, 0, -0.01, 0); });
  mark(g, 'port', 0.03, 0.035, -0.05); mark(g, 'tip', 0, 0.028, -0.48); mark(g, 'hR', 0, -0.09, 0.05);
  mark(g, 'hL', 0, -0.04, -0.3); mark(g, 'sight', 0, 0.08, 0.04);
}
// PM compact moderne (type UMP) : boîtier polymère carré, rail, chargeur droit, crosse squelette.
function UMP(g, P, M, o) {
  P.box(M.body, 0.054, 0.08, 0.34, 0, 0.012, -0.1);
  rail(P, M.metal, -0.24, 0.05, 0.056);
  P.box(M.dark, 0.002, 0.03, 0.06, 0.028, 0.02, -0.05);
  P.box(M.poly, 0.056, 0.04, 0.12, 0, -0.05, -0.2);
  P.tube(M.steel, 0.011, -0.36, -0.27, 0, 0.018); P.tube(M.metal, 0.016, -0.38, -0.34, 0, 0.018);
  P.box(M.poly, 0.012, 0.03, 0.02, 0, 0.075, -0.24); post(P, M, 0.095, -0.24, 0.08);
  aperture(P, M, 0.095, 0.035, 0.007);
  pgrip(P, M.poly, M.dark, -0.08, 0.05);
  trig(P, M, -0.028, -0.02, 0.08, M.poly);
  P.box(M.poly, 0.016, 0.016, 0.22, 0, 0.035, 0.18); P.box(M.poly, 0.016, 0.016, 0.22, 0, -0.03, 0.17, 0.15);
  P.box(M.poly, 0.05, 0.1, 0.02, 0, 0.0, 0.29);
  named(g, 'mag', 0, -0.03, -0.1, 0.05, Q => { Q.box(M.mag, 0.046, 0.14, 0.05, 0, -0.07, 0); Q.box(M.dark, 0.048, 0.012, 0.054, 0, -0.142, 0); });
  mark(g, 'port', 0.03, 0.02, -0.05); mark(g, 'tip', 0, 0.018, -0.38); mark(g, 'hR', 0, -0.09, 0.05);
  mark(g, 'hL', 0, -0.04, -0.29); mark(g, 'sight', 0, 0.095, 0.035);
}

/* ---------- Mitrailleuses ---------- */
// M249 : capot d'alimentation à rail, caisse à munitions, bande, bipied, poignée de transport.
function M249(g, P, M, o) {
  P.box(M.body, 0.07, 0.08, 0.3, 0, 0.02, -0.06);
  P.box(M.body, 0.072, 0.025, 0.2, 0, 0.072, -0.08); rail(P, M.metal, -0.17, 0.01, 0.088);
  P.box(M.metal, 0.03, 0.012, 0.025, 0.045, 0.02, -0.1);
  P.box(M.poly, 0.064, 0.05, 0.2, 0, -0.005, -0.33); rail(P, M.metal, -0.42, -0.24, -0.033);
  P.box(M.metal, 0.034, 0.01, 0.22, 0, 0.044, -0.34);
  P.tube(M.steel, 0.014, -0.76, -0.21, 0, 0.02); P.box(M.metal, 0.03, 0.04, 0.04, 0, 0.0, -0.58);
  post(P, M, 0.112, -0.6, 0.035); birdcage(P, M, 0.02, -0.76, 0.017, 0.05);
  P.box(M.poly, 0.012, 0.012, 0.12, -0.05, 0.075, -0.32); P.box(M.metal, 0.01, 0.04, 0.01, -0.05, 0.05, -0.27); P.box(M.metal, 0.01, 0.04, 0.01, -0.05, 0.05, -0.37);
  bipod(P, M, -0.015, -0.6, 0.2);
  aperture(P, M, 0.112, 0.0);
  pgrip(P, M.poly, M.dark, -0.1, 0.05);
  trig(P, M, -0.04, -0.02, 0.08);
  P.tube(M.metal, 0.016, 0.09, 0.17, 0, 0.02);
  P.box(M.poly, 0.06, 0.09, 0.17, 0, -0.005, 0.22, 0.05); P.box(M.dark, 0.062, 0.1, 0.016, 0, -0.01, 0.31, 0.05);
  named(g, 'mag', -0.005, -0.02, -0.1, 0, Q => {
    Q.box(M.mag, 0.11, 0.11, 0.13, 0, -0.08, 0); Q.box(M.dark, 0.112, 0.012, 0.1, 0, -0.03, 0); Q.box(M.dark, 0.02, 0.06, 0.06, 0.056, -0.08, 0);
    for (let i = 0; i < 5; i++) Q.box(M.brass, 0.012, 0.012, 0.05, -0.04, -0.02 + i * 0.014, 0, 0, 0, 0.3);
  });
  mark(g, 'port', 0.04, 0.0, -0.06); mark(g, 'tip', 0, 0.02, -0.8); mark(g, 'hR', 0, -0.1, 0.05);
  mark(g, 'hL', 0, -0.02, -0.38); mark(g, 'sight', 0, 0.112, 0.0);
}
// PKM : canon cannelé, tube de gaz dessous, crosse squelette en bois, caisse à bande.
function PKM(g, P, M, o) {
  P.box(M.body, 0.058, 0.07, 0.3, 0, 0.02, -0.06);
  P.box(M.body, 0.06, 0.02, 0.19, 0, 0.065, -0.05); for (let z = -0.13; z < 0.04; z += 0.03) P.box(M.dark, 0.062, 0.004, 0.008, 0, 0.074, z);
  P.box(M.metal, 0.03, 0.03, 0.03, 0, 0.08, -0.17); P.box(M.metal, 0.026, 0.008, 0.05, 0, 0.098, -0.165);
  P.tube(M.steel, 0.014, -0.78, -0.21, 0, 0.03);
  for (const a of [0, 1, 2, 3]) { const ang = a * HP + 0.78; P.box(M.dark, 0.004, 0.004, 0.4, Math.cos(ang) * 0.014, 0.03 + Math.sin(ang) * 0.014, -0.45); }
  P.tube(M.metal, 0.01, -0.56, -0.21, 0, -0.005); P.box(M.metal, 0.03, 0.05, 0.03, 0, 0.012, -0.57);
  P.box(M.metal, 0.026, 0.05, 0.02, 0, 0.06, -0.74); post(P, M, 0.1, -0.74, 0.08);
  P.tube(M.metal, 0.019, -0.84, -0.78, 0, 0.03, 14, 0.015);
  P.box(M.wood, 0.024, 0.03, 0.09, 0, 0.095, -0.32); P.box(M.metal, 0.012, 0.05, 0.02, 0, 0.065, -0.3);
  bipod(P, M, -0.01, -0.58, 0.2);
  P.rbox(M.wood, 0.034, 0.1, 0.05, 0.012, 0, -0.065, 0.05, -0.32);
  trig(P, M, -0.015, -0.02, 0.08);
  P.box(M.wood, 0.036, 0.03, 0.25, 0, 0.035, 0.2); P.box(M.wood, 0.036, 0.025, 0.22, 0, -0.04, 0.215, 0.36);
  P.box(M.wood, 0.04, 0.12, 0.05, 0, -0.005, 0.315); P.box(M.metal, 0.042, 0.12, 0.01, 0, -0.005, 0.343);
  named(g, 'mag', 0.005, -0.015, -0.09, 0, Q => {
    Q.box(M.mag, 0.08, 0.11, 0.15, 0, -0.07, 0); Q.box(M.metal, 0.082, 0.01, 0.152, 0, -0.012, 0); Q.box(M.metal, 0.03, 0.012, 0.012, 0, 0.0, 0);
    for (let i = 0; i < 4; i++) Q.box(M.brass, 0.01, 0.01, 0.06, 0.04, -0.01 + i * 0.012, 0, 0, 0, -0.3);
  });
  mark(g, 'port', 0.03, -0.02, -0.04); mark(g, 'tip', 0, 0.03, -0.84); mark(g, 'hR', 0, -0.095, 0.05);
  mark(g, 'hL', 0, -0.02, -0.4); mark(g, 'sight', 0, 0.1, -0.165);
}

/* ---------- Fusils de précision ---------- */
// Fusil à verrou moderne (M24, etc.) : crosse synthétique, canon lourd, grosse lunette, bipied.
function BOLT(g, P, M, o) {
  const zT = o.long ? -0.84 : -0.74;
  P.tube(M.body, 0.022, -0.14, 0.07, 0, 0.022, 16);
  P.tube(M.steel, 0.012, zT + 0.05, -0.14, 0, 0.022, 14, 0.016);
  brake2(P, M, 0.022, zT + 0.05, 0.032, 0.03, 0.06);
  P.rbox(M.stock, 0.054, 0.055, 0.36, 0.016, 0, -0.022, -0.3);
  P.rbox(M.stock, 0.058, 0.07, 0.24, 0.016, 0, -0.025, -0.03);
  P.rbox(M.stock, 0.044, 0.1, 0.05, 0.014, 0, -0.08, 0.09, -0.45);
  P.rbox(M.stock, 0.05, 0.12, 0.22, 0.02, 0, -0.04, 0.24); P.rbox(M.stock, 0.046, 0.03, 0.14, 0.01, 0, 0.032, 0.22);
  P.box(M.dark, 0.052, 0.125, 0.02, 0, -0.04, 0.355);
  trig(P, M, -0.06, 0.035, 0.07);
  scope(P, M, g, 0.095, -0.2, 0.13, 0.021, 0.032, 0.028, 0.035);
  bipod(P, M, -0.05, -0.45, 0.24);
  named(g, 'bolt', 0.03, 0.022, 0.04, 0, Q => { Q.box(M.steel, 0.045, 0.01, 0.01, 0.02, 0, 0, 0, 0, -0.3); Q.box(M.steel, 0.02, 0.02, 0.02, 0.045, -0.012, 0); });
  named(g, 'mag', 0, -0.06, -0.05, 0, Q => { Q.box(M.mag, 0.042, 0.05, 0.08, 0, -0.02, 0); });
  mark(g, 'port', 0.03, 0.03, -0.03); mark(g, 'tip', 0, 0.022, zT); mark(g, 'hR', 0, -0.09, 0.09);
  mark(g, 'hL', 0, -0.06, -0.32); mark(g, 'sight', 0, 0.095, 0.05);
}
// Mosin-Nagant : crosse bois pleine longueur, frettes, culasse à levier coudé, petite lunette.
function MOSIN(g, P, M, o) {
  P.box(M.body, 0.04, 0.04, 0.2, 0, 0.022, -0.03);
  P.tube(M.steel, 0.012, -0.84, -0.13, 0, 0.022);
  P.tube(M.metal, 0.016, -0.86, -0.82, 0, 0.026); post(P, M, 0.05, -0.83, 0.036, false);
  P.box(M.wood, 0.05, 0.05, 0.6, 0, -0.008, -0.38); P.box(M.wood, 0.036, 0.016, 0.3, 0, 0.04, -0.3);
  for (const z of [-0.2, -0.56]) P.box(M.metal, 0.054, 0.072, 0.014, 0, 0.005, z);
  P.box(M.wood, 0.048, 0.06, 0.18, 0, -0.015, 0.06, 0.12);
  P.box(M.wood, 0.046, 0.11, 0.2, 0, -0.055, 0.24, 0.1); P.box(M.metal, 0.048, 0.115, 0.012, 0, -0.06, 0.34, 0.1);
  trig(P, M, -0.025, 0.01, 0.065);
  scope(P, M, g, 0.085, -0.16, 0.1, 0.016, 0.022, 0.02, 0.04);
  named(g, 'bolt', 0.022, 0.022, 0.06, 0, Q => { Q.box(M.steel, 0.05, 0.009, 0.009, 0.022, -0.015, 0, 0, 0, -0.6); Q.box(M.steel, 0.02, 0.02, 0.02, 0.045, -0.03, 0); });
  named(g, 'mag', 0, -0.03, -0.04, 0, Q => { Q.box(M.mag, 0.04, 0.05, 0.1, 0, -0.02, 0); });
  mark(g, 'port', 0.026, 0.03, -0.02); mark(g, 'tip', 0, 0.022, -0.86); mark(g, 'hR', 0, -0.07, 0.08);
  mark(g, 'hL', 0, -0.04, -0.33); mark(g, 'sight', 0, 0.085, 0.05);
}
// SVD Dragunov : crosse squelette en bois, garde-main ajouré, long canon fin, lunette décalée.
function SVD(g, P, M, o) {
  P.box(M.body, 0.048, 0.055, 0.28, 0, 0.022, -0.04);
  P.rbox(M.body, 0.044, 0.022, 0.27, 0.01, 0, 0.052, -0.045);
  P.rbox(M.wood, 0.058, 0.06, 0.22, 0.016, 0, 0.02, -0.3);
  for (let z = -0.38; z < -0.22; z += 0.035) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.012, 0.022, s * 0.03, 0.03, z);
  P.box(M.metal, 0.03, 0.05, 0.03, 0, 0.03, -0.43);
  P.tube(M.steel, 0.01, -0.9, -0.18, 0, 0.022);
  P.tube(M.metal, 0.014, -0.95, -0.88, 0, 0.022); for (const s of [-1, 1]) P.box(M.dark, 0.003, 0.016, 0.05, s * 0.014, 0.022, -0.92);
  P.box(M.metal, 0.02, 0.03, 0.02, 0, 0.04, -0.86); post(P, M, 0.062, -0.86, 0.05);
  P.rbox(M.wood, 0.04, 0.12, 0.045, 0.012, 0, -0.06, 0.07, -0.22);
  trig(P, M, -0.008, 0.01, 0.07);
  P.box(M.wood, 0.04, 0.035, 0.26, 0, 0.04, 0.2); P.rbox(M.wood, 0.05, 0.03, 0.1, 0.01, 0.004, 0.065, 0.22);
  P.box(M.wood, 0.04, 0.03, 0.22, 0, -0.075, 0.215, 0.12); P.box(M.wood, 0.042, 0.15, 0.05, 0, -0.02, 0.315);
  P.box(M.metal, 0.044, 0.15, 0.01, 0, -0.02, 0.343);
  P.box(M.metal, 0.01, 0.05, 0.09, -0.03, 0.06, -0.04);
  scope(P, M, g, 0.1, -0.17, 0.12, 0.019, 0.026, 0.024, null, -0.012);
  P.box(M.metal, 0.02, 0.02, 0.08, -0.02, 0.08, -0.04);
  named(g, 'bolt', 0.03, 0.03, -0.05, 0, Q => { Q.box(M.steel, 0.02, 0.012, 0.012, 0.0, 0, 0); });
  named(g, 'mag', 0, -0.01, -0.08, 0.12, Q => { Q.box(M.mag, 0.036, 0.1, 0.075, 0, -0.05, 0); Q.box(M.dark, 0.038, 0.01, 0.078, 0, -0.1, 0); });
  mark(g, 'port', 0.03, 0.03, -0.03); mark(g, 'tip', 0, 0.022, -0.95); mark(g, 'hR', 0, -0.09, 0.08);
  mark(g, 'hL', 0, -0.0, -0.3); mark(g, 'sight', -0.012, 0.1, 0.05);
}
// M82 : énorme boîtier, canon de 12,7 mm, frein de bouche à deux chambres, poignée de transport, bipied.
function M82(g, P, M, o) {
  P.box(M.body, 0.07, 0.07, 0.52, 0, 0.032, -0.1);
  P.box(M.body, 0.062, 0.05, 0.26, 0, -0.026, -0.02);
  for (let z = -0.33; z < 0.1; z += 0.06) P.box(M.dark, 0.072, 0.004, 0.02, 0, 0.05, z);
  P.tube(M.metal, 0.032, -0.48, -0.35, 0, 0.03, 16); for (let z = -0.46; z < -0.36; z += 0.025) for (const s of [-1, 1]) P.box(M.dark, 0.002, 0.012, 0.012, s * 0.032, 0.03, z);
  P.tube(M.steel, 0.02, -0.92, -0.48, 0, 0.03, 16);
  brake2(P, M, 0.03, -0.92, 0.075, 0.055, 0.12);
  rail(P, M.metal, -0.3, 0.1, 0.071);
  P.box(M.metal, 0.012, 0.05, 0.012, 0, 0.095, -0.3); P.box(M.metal, 0.012, 0.05, 0.012, 0, 0.095, -0.12); P.box(M.poly, 0.02, 0.015, 0.2, 0, 0.125, -0.21);
  scope(P, M, g, 0.115, -0.14, 0.18, 0.024, 0.04, 0.032, 0.078);
  P.rbox(M.poly, 0.04, 0.11, 0.055, 0.012, 0, -0.1, 0.07, -0.25);
  trig(P, M, -0.05, 0.02, 0.08);
  P.box(M.body, 0.06, 0.1, 0.14, 0, 0.0, 0.25); P.box(M.dark, 0.064, 0.14, 0.04, 0, -0.01, 0.34);
  P.rbox(M.poly, 0.05, 0.03, 0.12, 0.01, 0, 0.065, 0.24);
  for (const s of [-1, 1]) P.box(M.metal, 0.012, 0.012, 0.28, s * 0.032, -0.005, -0.56);
  P.box(M.metal, 0.07, 0.025, 0.03, 0, 0.0, -0.7);
  named(g, 'mag', 0, -0.05, -0.08, 0, Q => { Q.box(M.mag, 0.055, 0.1, 0.1, 0, -0.05, 0); Q.box(M.dark, 0.057, 0.012, 0.104, 0, -0.1, 0); });
  mark(g, 'port', 0.036, 0.03, -0.05); mark(g, 'tip', 0, 0.03, -0.98); mark(g, 'hR', 0, -0.11, 0.08);
  mark(g, 'hL', 0, -0.03, -0.3); mark(g, 'sight', 0, 0.115, 0.05);
}

/* ---------- Fusils à pompe ---------- */
// Pompe (type 870) : boîtier, canon à bande ventilée, tube magasin, devant de pompe rainuré, crosse bois ou tactique.
function PUMP(g, P, M, o) {
  const zT = o.long ? -0.72 : o.short ? -0.56 : -0.64;
  P.box(M.body, 0.058, 0.075, 0.22, 0, 0.015, -0.03);
  P.box(M.dark, 0.002, 0.03, 0.08, 0.03, 0.025, -0.04);
  P.tube(M.steel, 0.016, zT, -0.14, 0, 0.034);
  P.box(M.metal, 0.008, 0.006, -0.14 - zT, 0, 0.054, (zT - 0.14) / 2);
  P.ycyl(M.brass, 0.004, 0.008, 0, 0.06, zT + 0.01, 8);
  P.tube(M.metal, 0.015, zT + 0.06, -0.14, 0, -0.004); P.tube(M.steel, 0.016, zT + 0.04, zT + 0.065, 0, -0.004);
  trig(P, M, -0.023, 0.02, 0.075);
  if (o.tac) {
    pgrip(P, M.poly, M.dark, -0.08, 0.06);
    P.tube(M.metal, 0.015, 0.08, 0.22, 0, 0.0); P.box(M.poly, 0.048, 0.05, 0.12, 0, 0.005, 0.24); P.box(M.poly, 0.036, 0.04, 0.11, 0, -0.04, 0.24, 0.3);
    P.box(M.dark, 0.052, 0.1, 0.018, 0, -0.01, 0.31);
    rail(P, M.metal, -0.12, 0.06, 0.054);
  } else {
    P.box(M.wood, 0.046, 0.06, 0.16, 0, -0.025, 0.15, 0.22); P.box(M.wood, 0.048, 0.11, 0.16, 0, -0.06, 0.27, 0.12);
    P.box(M.dark, 0.05, 0.12, 0.016, 0, -0.07, 0.355, 0.12);
  }
  named(g, 'pump', 0, -0.006, -0.32, 0, Q => {
    Q.rbox(o.tac ? M.poly : M.wood, 0.06, 0.05, 0.17, 0.016, 0, 0, 0);
    for (let z = -0.07; z < 0.08; z += 0.025) Q.box(M.dark, 0.062, 0.006, 0.008, 0, -0.012, z);
  });
  named(g, 'mag', 0, -0.06, -0.03, 0, Q => { Q.box(M.metal, 0.03, 0.01, 0.06, 0, 0, 0); });
  mark(g, 'port', 0.033, 0.02, -0.03); mark(g, 'tip', 0, 0.034, zT); mark(g, 'hR', 0, -0.05, 0.14);
  mark(g, 'hL', 0, -0.035, -0.32); mark(g, 'sight', 0, 0.065, -0.05);
}
// SPAS-12 : boîtier massif, manchon de canon ajouré, pompe à poignée, crosse repliable en métal.
function SPAS(g, P, M, o) {
  P.box(M.body, 0.062, 0.085, 0.25, 0, 0.012, -0.03);
  P.tube(M.steel, 0.016, -0.66, -0.15, 0, 0.04);
  P.tube(M.metal, 0.025, -0.56, -0.16, 0, 0.04, 16);
  for (let z = -0.53; z < -0.2; z += 0.035) for (const a of [0.6, 1.57, 2.5]) P.box(M.dark, 0.008, 0.008, 0.012, Math.cos(a) * 0.025, 0.04 + Math.sin(a) * 0.025, z);
  P.tube(M.metal, 0.016, -0.6, -0.15, 0, 0.0);
  P.box(M.metal, 0.03, 0.025, 0.02, 0, 0.065, -0.6); for (const s of [-1, 1]) P.box(M.metal, 0.005, 0.025, 0.015, s * 0.011, 0.08, -0.6);
  aperture(P, M, 0.09, -0.02, 0.008);
  pgrip(P, M.poly, M.dark, -0.08, 0.07);
  trig(P, M, -0.03, 0.02, 0.075);
  P.box(M.metal, 0.012, 0.012, 0.24, 0.02, 0.03, 0.21); P.box(M.metal, 0.012, 0.012, 0.24, -0.02, 0.03, 0.21);
  P.box(M.metal, 0.05, 0.012, 0.012, 0, 0.03, 0.33); P.box(M.metal, 0.012, 0.08, 0.012, 0, -0.005, 0.33); P.box(M.metal, 0.012, 0.012, 0.04, 0, -0.045, 0.315);
  named(g, 'pump', 0, -0.008, -0.3, 0, Q => {
    Q.rbox(M.poly, 0.064, 0.055, 0.16, 0.016, 0, 0, 0);
    for (let z = -0.06; z < 0.07; z += 0.025) Q.box(M.dark, 0.066, 0.006, 0.008, 0, -0.012, z);
    Q.rbox(M.poly, 0.034, 0.07, 0.045, 0.012, 0, -0.06, 0.03, -0.2);
  });
  named(g, 'mag', 0, -0.06, -0.03, 0, Q => { Q.box(M.metal, 0.03, 0.01, 0.06, 0, 0, 0); });
  mark(g, 'port', 0.033, 0.02, -0.03); mark(g, 'tip', 0, 0.04, -0.66); mark(g, 'hR', 0, -0.07, 0.08);
  mark(g, 'hL', 0, -0.035, -0.3); mark(g, 'sight', 0, 0.09, -0.02);
}
// Fusil à deux coups juxtaposés : bascule, deux canons, devant bois, crosse anglaise.
function DOUBLE(g, P, M, o) {
  P.box(M.body, 0.064, 0.06, 0.13, 0, 0.02, -0.08);
  for (const s of [-1, 1]) P.tube(M.steel, 0.016, -0.6, -0.14, s * 0.0165, 0.032);
  P.box(M.metal, 0.012, 0.012, 0.46, 0, 0.05, -0.37); P.ycyl(M.brass, 0.004, 0.008, 0, 0.06, -0.59, 8);
  P.box(M.metal, 0.03, 0.02, 0.44, 0, 0.015, -0.37);
  P.rbox(M.wood, 0.052, 0.035, 0.2, 0.012, 0, -0.002, -0.26);
  P.box(M.metal, 0.012, 0.006, 0.035, 0, 0.054, -0.0); P.box(M.metal, 0.012, 0.016, 0.012, 0.008, 0.055, -0.03);
  trig(P, M, -0.01, -0.02, 0.07);
  P.box(M.wood, 0.042, 0.05, 0.16, 0, -0.005, 0.06, 0.12);
  P.box(M.wood, 0.046, 0.11, 0.18, 0, -0.045, 0.22, 0.1); P.box(M.dark, 0.048, 0.115, 0.014, 0, -0.055, 0.315, 0.1);
  named(g, 'mag', 0, 0.02, -0.12, 0, Q => { for (const s of [-1, 1]) Q.tube(M.brass, 0.012, -0.01, 0.0, s * 0.0165, 0.012); });
  mark(g, 'port', 0.03, 0.03, -0.12); mark(g, 'tip', 0, 0.032, -0.6); mark(g, 'hR', 0, -0.05, 0.1);
  mark(g, 'hL', 0, -0.03, -0.26); mark(g, 'sight', 0, 0.065, -0.05);
}

/* ---------- Armes de poing ---------- */
// Pistolet : culasse avec stries, carcasse polymère à rail, pontet, poignée inclinée, hausse et guidon.
// o.type : 'glock', 'm9' (culasse ouverte, chien), '1911' (plaquettes bois, chien), 'de' (Desert Eagle, rail sur le canon)
function PISTOL(g, P, M, o) {
  const t = o.type || 'glock', de = t === 'de', zF = de ? -0.27 : -0.23, sh = de ? 0.065 : 0.05, sw = de ? 0.06 : 0.052;
  const ys = 0.032, top = ys + sh / 2;
  if (t === 'm9') {
    P.box(M.body, sw, sh, 0.1, 0, ys, -0.02);
    for (const s of [-1, 1]) P.box(M.body, 0.012, sh * 0.75, 0.15, s * (sw / 2 - 0.006), ys - sh * 0.1, zF + 0.075);
    P.tube(M.steel, 0.014, zF, -0.07, 0, ys + 0.004);
    P.box(M.metal, 0.012, 0.012, 0.012, sw / 2 + 0.004, ys + 0.01, 0.015);
  } else {
    P.box(M.body, sw, sh, -zF + 0.03, 0, ys, (zF + 0.03) / 2);
    P.box(M.dark, sw * 0.6, 0.003, 0.05, 0, top + 0.001, -0.07);
    P.tube(M.dark, de ? 0.013 : 0.008, zF - 0.002, zF + 0.002, 0, ys + 0.004);
  }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) P.box(M.dark, 0.002, sh * 0.7, 0.003, s * (sw / 2 + 0.001), ys, 0.012 - i * 0.008);
  if (de) { rail(P, M.metal, zF + 0.01, -0.09, top + 0.004); P.box(M.body, 0.03, 0.01, -zF - 0.09, 0, top + 0.004, (zF - 0.09) / 2); }
  // Carcasse, rail, pontet, détente
  P.box(M.frame, sw - 0.004, 0.03, -zF - 0.01, 0, ys - sh / 2 - 0.013, (zF + 0.01) / 2 + 0.005);
  if (t !== '1911') { P.box(M.frame, 0.03, 0.012, 0.07, 0, ys - sh / 2 - 0.032, zF + 0.05); for (let z = zF + 0.025; z < zF + 0.08; z += 0.015) P.box(M.frame, 0.034, 0.005, 0.006, 0, ys - sh / 2 - 0.04, z); }
  const yg = ys - sh / 2 - 0.028;
  P.box(M.frame, 0.01, 0.008, 0.07, 0, yg - 0.03, -0.06); P.box(M.frame, 0.01, 0.034, 0.01, 0, yg - 0.013, -0.095);
  P.box(M.steel, 0.007, 0.024, 0.007, 0, yg - 0.008, -0.05, 0.2);
  // Poignée et chien
  const grip = new THREE.Group(); grip.position.set(0, yg - 0.038, 0.012); grip.rotation.x = -0.24; g.add(grip);
  const G = new Parts();
  G.rbox(M.frame, sw - 0.002, 0.13, 0.066, 0.012, 0, -0.01, 0);
  if (t === '1911') for (const s of [-1, 1]) G.box(M.wood, 0.004, 0.09, 0.05, s * (sw / 2 + 0.001), -0.01, 0.002);
  else G.box(M.dark, sw + 0.001, 0.08, 0.045, 0, -0.01, 0.004);
  if (t === '1911' || de) G.box(M.frame, sw - 0.01, 0.02, 0.03, 0, 0.06, 0.04, 0.6);
  G.into(grip);
  named(grip, 'mag', 0, -0.075, 0.0, 0, Q => { Q.box(M.metal, sw - 0.012, 0.11, 0.055, 0, 0.05, 0); Q.box(M.frame, sw + 0.002, 0.012, 0.07, 0, -0.008, 0); });
  if (t !== 'glock') P.box(M.metal, 0.012, 0.022, 0.014, 0, top + 0.002, 0.03, 0.5);
  // Organes de visée
  P.box(M.metal, 0.034, 0.012, 0.012, 0, top + 0.006, 0.0); P.box(M.dark, 0.006, 0.006, 0.013, 0, top + 0.009, 0.0);
  P.box(M.metal, 0.006, 0.012, 0.01, 0, top + 0.006, zF + 0.015);
  P.box(o.dot ? M.dot : M.metal, 0.004, 0.004, 0.002, 0, top + 0.009, zF + 0.009);
  mark(g, 'port', 0.03, top - 0.005, -0.06); mark(g, 'tip', 0, ys + 0.004, zF - 0.01); mark(g, 'hR', 0, -0.085, 0.02);
  mark(g, 'hL', -0.025, -0.1, 0.0); mark(g, 'sight', 0, top + 0.009, 0.0);
}
// Revolver : barillet cannelé, canon avec bande ventilée et tenon d'éjecteur, chien, crosse bois.
function REVOLVER(g, P, M, o) {
  const bl = o.long ? 0.22 : 0.16, zF = -0.055 - bl;
  P.box(M.body, 0.042, 0.065, 0.11, 0, 0.022, -0.005);
  P.box(M.body, 0.032, 0.025, 0.09, 0, 0.062, -0.01);
  P.tube(M.body, 0.016, zF, -0.055, 0, 0.045);
  P.box(M.body, 0.022, 0.028, bl, 0, 0.022, (zF - 0.055) / 2);
  P.box(M.body, 0.012, 0.012, bl, 0, 0.065, (zF - 0.055) / 2);
  for (let z = zF + 0.02; z < -0.07; z += 0.02) P.box(M.dark, 0.013, 0.006, 0.008, 0, 0.068, z);
  P.box(M.metal, 0.006, 0.016, 0.016, 0, 0.078, zF + 0.012);
  P.box(M.metal, 0.016, 0.012, 0.01, 0, 0.076, 0.035); P.box(M.dark, 0.005, 0.006, 0.011, 0, 0.079, 0.035);
  P.box(M.metal, 0.012, 0.034, 0.016, 0, 0.068, 0.06, 0.5); P.box(M.metal, 0.012, 0.008, 0.018, 0, 0.085, 0.07, 0.5);
  P.box(M.metal, 0.01, 0.008, 0.06, 0, -0.03, 0.01); P.box(M.metal, 0.01, 0.03, 0.01, 0, -0.016, -0.02);
  P.box(M.steel, 0.007, 0.024, 0.007, 0, -0.013, 0.02, 0.2);
  P.rbox(M.wood, 0.04, 0.12, 0.055, 0.014, 0, -0.07, 0.07, -0.35);
  P.box(M.dark, 0.041, 0.06, 0.03, 0, -0.06, 0.07, -0.35);
  named(g, 'mag', 0, 0.022, -0.02, 0, Q => {
    Q.tube(M.steel, 0.036, -0.038, 0.038, 0, 0, 18);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; Q.box(M.dark, 0.005, 0.005, 0.06, Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0); }
    Q.tube(M.metal, 0.01, -0.06, -0.038, 0, -0.022);
  });
  mark(g, 'port', 0.03, 0.03, -0.02); mark(g, 'tip', 0, 0.045, zF - 0.005); mark(g, 'hR', 0, -0.06, 0.07);
  mark(g, 'hL', -0.025, -0.08, 0.05); mark(g, 'sight', 0, 0.079, 0.035);
}

const BUILD = { AR, AK, FAMAS, SCAR, MP5, UZI, P90, THOMPSON, UMP, M249, PKM, BOLT, MOSIN, SVD, M82, PUMP, SPAS, DOUBLE, PISTOL, REVOLVER };
// Modèle de chaque arme du jeu : [modèle, options]. wood : couleur du bois, mag : couleur du chargeur.
const W_BROWN = 0x6e4426, W_RED = 0x7a3a1e, W_DARK = 0x4a2c18, W_LIGHT = 0x9a6a3a;
export const MODELS = {
  // Pistolets et revolvers
  pistol: ['PISTOL', { type: 'glock', dot: 1 }], moineau: ['PISTOL', { type: 'glock' }], g17: ['PISTOL', { type: 'glock', dot: 1 }], mirage: ['PISTOL', { type: 'glock', dot: 1 }],
  frelon: ['PISTOL', { type: 'glock' }], m9: ['PISTOL', { type: 'm9' }], ombre: ['PISTOL', { type: 'm9' }], aigle: ['PISTOL', { type: '1911' }], deagle: ['PISTOL', { type: 'de', frame: 0x9a9aa0 }],
  revolver: ['REVOLVER', {}], magnum: ['REVOLVER', {}], colosse: ['REVOLVER', { long: 1 }],
  // Pistolets-mitrailleurs
  smg: ['UMP', {}], mamba: ['UMP', {}], mp5: ['MP5', {}], cobra: ['MP5', {}], scorpion: ['MP5', { sd: 1 }], uzi: ['UZI', {}], guepe: ['UZI', {}], p90: ['P90', {}], tempete: ['THOMPSON', { wood: W_LIGHT }],
  // Fusils d'assaut
  rifle: ['AR', {}], m4a1: ['AR', {}], tigre: ['AR', {}], lynx: ['AR', {}], chacal: ['AR', {}], m16a4: ['AR', { long: 1, stk: 'a2', hg: 'round' }],
  ak47: ['AK', { wood: W_RED, mag: 0x2a2b2e }], loup: ['AK', { wood: W_BROWN, mag: 0x7a3a1e, fold: 0 }],
  famas: ['FAMAS', {}], scarh: ['SCAR', {}], vautour: ['SCAR', {}], dragon: ['SCAR', {}],
  // Mitrailleuses
  lmg: ['M249', {}], m249: ['M249', {}], bison: ['M249', {}], pkm: ['PKM', { wood: W_RED }], rhino: ['PKM', { wood: W_BROWN }], grizzli: ['PKM', { wood: W_DARK }],
  // Précision
  sniper: ['BOLT', {}], eclair: ['BOLT', {}], m24: ['BOLT', { stock: 0x4a5a3a }], sentinelle: ['BOLT', { long: 1 }], mosin: ['MOSIN', { wood: W_RED }],
  svd: ['SVD', { wood: W_RED }], faucheuse: ['SVD', { wood: W_BROWN }], m82: ['M82', {}], harpon: ['M82', {}],
  // Pompes
  shotgun: ['PUMP', { wood: W_BROWN }], m870: ['PUMP', { wood: W_DARK }], tornade: ['PUMP', { long: 1, wood: W_LIGHT }], barracuda: ['PUMP', { tac: 1, short: 1 }],
  spas12: ['SPAS', {}], ouragan: ['SPAS', {}], canon: ['DOUBLE', { wood: W_BROWN }]
};
// Le modèle fournit-il déjà le tambour (le jeu n'en ajoute pas un deuxième) ?
export const hasDrum = id => MODELS[id] && ['THOMPSON', 'P90', 'M249', 'PKM'].includes(MODELS[id][0]);

// Construit l'arme. camo : couleur du corps ; L : apparence de l'arme (poly = couleur des polymères).
export function realGun(id, camo, L = {}) {
  const def = MODELS[id]; if (!def) return null;
  const [kind, o] = def, g = new THREE.Group(), P = new Parts();
  const phong = (c, sh = 40, sp = 0x404040) => new THREE.MeshPhongMaterial({ color: c, shininess: sh, specular: sp });
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  const body = phong(camo, 35); body.userData.body = 1;
  const polyC = L.poly || 0x1d1f23;
  const M = {
    body, poly: phong(polyC, 18, 0x202020), dark: lam(0x121316), metal: phong(0x2a2d31, 45), steel: phong(0x5d636b, 70, 0x666666),
    wood: phong(o.wood || W_BROWN, 22, 0x2a1a10), wood2: phong(new THREE.Color(o.wood || W_BROWN).multiplyScalar(0.7).getHex(), 15, 0x1a1008),
    mag: phong(o.mag || (kind === 'AK' ? W_RED : kind === 'M249' || kind === 'PKM' ? 0x3e4630 : 0x26282c), 25),
    stock: phong(o.stock || polyC, 15, 0x202020), frame: phong(o.frame || (kind === 'PISTOL' && o.type === '1911' ? camo : polyC), 20),
    scope: phong(0x1a1b1e, 40), brass: phong(0xc9a24a, 70, 0x806020), lens: phong(0x1f4e7a, 100, 0xaaaaaa),
    red: new THREE.MeshBasicMaterial({ color: 0xff2a2a }), dot: new THREE.MeshBasicMaterial({ color: 0x5aff7a }),
    glass: new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.22, depthWrite: false })
  };
  BUILD[kind](g, P, M, o);
  P.into(g);
  return g;
}
// Lunette posée sur le rail d'un fusil (vise à travers : le point de visée passe au centre).
export function railScope(g, camo) {
  const sight = g.getObjectByName('sight'); if (!sight) return;
  const P = new Parts(), lam = c => new THREE.MeshPhongMaterial({ color: c, shininess: 40 });
  const M = { scope: lam(0x1a1b1e), metal: lam(0x2a2d31), lens: new THREE.MeshPhongMaterial({ color: 0x1f4e7a, shininess: 100 }) };
  const y = sight.position.y + 0.02, z1 = sight.position.z + 0.02;
  scope(P, M, g, y, z1 - 0.3, z1, 0.019, 0.028, 0.025, sight.position.y - 0.03);
  P.into(g);
  sight.position.y = y;
}

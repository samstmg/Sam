// Construction de la carte (rendu + collisions) et lancer de rayons.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PSCALE as S } from './data.js';

const MATS = {
  floor: ['#6f7378', 'grid'], wall: ['#c9c2b4', 'panel'], metal: ['#59626d', 'plate'], crate: ['#b9873f', 'crate'],
  wood: ['#8a5a32', 'plank'], concrete: ['#9a9a95', 'noise'], brick: ['#a5553d', 'brick'], carR: ['#c43a35', 'car'],
  carB: ['#2f6fb8', 'car'], accent: ['#e0a92c', 'stripe'], asphalt: ['#3a3d44', 'road'], sand: ['#c9b083', 'noise'],
  camo: ['#5f6b45', 'camo'], sandbag: ['#b59b6a', 'bag'], contR: ['#a8432f', 'ribs'], contG: ['#4f7a4a', 'ribs']
};
// Matériaux lumineux : pas d'ombrage.
const GLOW = { lamp: 0xffe2a0, neonP: 0xff4fd8, neonB: 0x46d8ff };

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function makeTexture(color, kind, seed) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = color; g.fillRect(0, 0, S, S);
  // Grain
  for (let i = 0; i < 900; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.05 * r()})` : `rgba(255,255,255,${0.05 * r()})`; g.fillRect(r() * S, r() * S, 2, 2); }
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2;
  if (kind === 'grid') { g.strokeRect(1, 1, S - 2, S - 2); }
  if (kind === 'panel') { g.strokeRect(1, 1, S - 2, S - 2); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, S * 0.8, S, S * 0.2); }
  if (kind === 'plate') { g.strokeRect(1, 1, S - 2, S - 2); g.fillStyle = 'rgba(255,255,255,.18)'; for (const [x, y] of [[10, 10], [S - 14, 10], [10, S - 14], [S - 14, S - 14]]) g.fillRect(x, y, 4, 4); }
  if (kind === 'crate') { g.lineWidth = 6; g.strokeStyle = 'rgba(60,35,10,.55)'; g.strokeRect(3, 3, S - 6, S - 6); g.beginPath(); g.moveTo(6, 6); g.lineTo(S - 6, S - 6); g.stroke(); }
  if (kind === 'plank') { for (let y = 0; y < S; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); } }
  if (kind === 'brick') { g.strokeStyle = 'rgba(230,220,200,.35)'; for (let y = 0; y < S; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); for (let x = (y / 32) % 2 ? 32 : 0; x < S; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }
  if (kind === 'car') { g.fillStyle = 'rgba(20,30,45,.55)'; g.fillRect(S * 0.15, S * 0.12, S * 0.7, S * 0.3); }
  if (kind === 'road') { g.strokeStyle = 'rgba(255,255,255,.08)'; g.strokeRect(1, 1, S - 2, S - 2); }
  if (kind === 'ribs') { g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 5; for (let x = 8; x < S; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); } }
  if (kind === 'camo') { for (const c of ['#7d8a5a', '#3e4630', '#8b7a52']) { g.fillStyle = c; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(r() * S, r() * S, 10 + r() * 18, 6 + r() * 12, r() * 3, 0, 7); g.fill(); } } }
  if (kind === 'bag') { g.strokeStyle = 'rgba(70,50,20,.45)'; g.lineWidth = 3; for (let y = 0; y < S; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < S; x += 64) { g.beginPath(); if (g.roundRect) g.roundRect(x + 2, y + 2, 60, 28, 12); else g.rect(x + 2, y + 2, 60, 28); g.stroke(); } }
  if (kind === 'stripe') { g.fillStyle = 'rgba(20,20,20,.55)'; for (let x = -S; x < S; x += 32) { g.beginPath(); g.moveTo(x, S); g.lineTo(x + 16, S); g.lineTo(x + 16 + S, 0); g.lineTo(x + S, 0); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Géométrie de boîte dont les UV suivent la taille réelle (texture de 1 m de côté, ou 2 m pour le sol).
function boxGeo(sx, sy, sz, scale) {
  const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    const w = nx > 0.5 ? sz : sx, h = ny > 0.5 ? sz : sy;
    uv.setXY(i, uv.getX(i) * w / scale, uv.getY(i) * h / scale);
  }
  return g;
}

export class World {
  constructor(scene, map) {
    this.map = map;
    this.boxes = map.boxes.map(([cx, y, cz, sx, sy, sz, m]) => ({
      min: [cx - sx / 2, y, cz - sz / 2], max: [cx + sx / 2, y + sy, cz + sz / 2], m
    }));
    this.group = new THREE.Group();
    const byMat = {};
    map.boxes.forEach(([cx, y, cz, sx, sy, sz, m]) => {
      const g = boxGeo(sx, sy, sz, m === 'floor' ? 2 : 1);
      g.translate(cx, y + sy / 2, cz);
      (byMat[m] = byMat[m] || []).push(g);
    });
    let seed = 7;
    for (const m in byMat) {
      const [col, kind] = MATS[m] || ['#888888', 'noise'];
      const mat = GLOW[m] ? new THREE.MeshBasicMaterial({ color: GLOW[m] }) : new THREE.MeshLambertMaterial({ map: makeTexture(col, kind, seed++) });
      const mesh = new THREE.Mesh(mergeGeometries(byMat[m]), mat);
      this.group.add(mesh);
      byMat[m].forEach(g => g.dispose());
    }
    // Lampadaires : quelques lumières ponctuelles
    for (const l of (map.light && map.light.lamps) || []) { const pl = new THREE.PointLight(0xffd59a, 30, 16, 1.6); pl.position.set(l[0], l[1] - 0.3, l[2]); this.group.add(pl); }
    scene.add(this.group);
    scene.background = new THREE.Color(map.sky);
    scene.fog = new THREE.Fog(map.fog, map.fogNear || 60, map.fogFar || 220);
  }
  dispose(scene) {
    scene.remove(this.group);
    this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  }
  // Une boîte de joueur (pieds en p, demi-largeur r, hauteur h) touche-t-elle le décor ?
  overlaps(x, y, z, r, h) {
    for (const b of this.boxes) {
      if (x + r > b.min[0] && x - r < b.max[0] && y + h > b.min[1] && y < b.max[1] && z + r > b.min[2] && z - r < b.max[2]) return b;
    }
    return null;
  }
  // Rayon contre le décor : distance du premier impact (ou Infinity).
  // lastN : direction de la face touchée (pour les impacts).
  ray(o, d, maxT = 500) {
    let best = maxT, bn = 1;
    for (const b of this.boxes) {
      let t0 = 0, t1 = best, ok = true, ax = 1;
      for (let a = 0; a < 3; a++) {
        if (Math.abs(d[a]) < 1e-9) { if (o[a] < b.min[a] || o[a] > b.max[a]) { ok = false; break; } continue; }
        let ta = (b.min[a] - o[a]) / d[a], tb = (b.max[a] - o[a]) / d[a];
        if (ta > tb) { const s = ta; ta = tb; tb = s; }
        if (ta > t0) { t0 = ta; ax = a; } if (tb < t1) t1 = tb;
        if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 < best) { best = t0; bn = ax; }
    }
    this.lastN = [0, 0, 0]; this.lastN[bn] = d[bn] > 0 ? -1 : 1;
    return best;
  }
  // Ligne de vue entre deux points.
  sees(a, b) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]);
    if (L < 1e-6) return true;
    return this.ray(a, [d[0] / L, d[1] / L, d[2] / L], L) >= L - 0.05;
  }
}

// Rayon contre un joueur (pieds en p) : renvoie {t, head} ou null.
export function rayPlayer(o, d, p, maxT, cr = 0) {
  let best = null;
  const dn = 0.5 * cr * S;
  // Tête : sphère
  const hc = [p[0], p[1] + 1.62 * S - dn, p[2]], R = 0.3 * S;
  const oc = [o[0] - hc[0], o[1] - hc[1], o[2] - hc[2]];
  const bq = oc[0] * d[0] + oc[1] * d[1] + oc[2] * d[2], cq = oc[0] ** 2 + oc[1] ** 2 + oc[2] ** 2 - R * R, disc = bq * bq - cq;
  if (disc >= 0) { const t = -bq - Math.sqrt(disc); if (t > 0 && t < maxT) best = { t, head: true }; }
  // Corps : boîte
  const w = 0.38 * S, mn = [p[0] - w, p[1], p[2] - w], mx = [p[0] + w, p[1] + 1.38 * S - dn, p[2] + w];
  let t0 = 0, t1 = maxT, ok = true;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < mn[a] || o[a] > mx[a]) { ok = false; break; } continue; }
    let ta = (mn[a] - o[a]) / d[a], tb = (mx[a] - o[a]) / d[a];
    if (ta > tb) { const s = ta; ta = tb; tb = s; }
    if (ta > t0) t0 = ta; if (tb < t1) t1 = tb;
    if (t0 > t1) { ok = false; break; }
  }
  if (ok && t0 > 0 && (!best || t0 < best.t)) best = { t: t0, head: false };
  return best;
}

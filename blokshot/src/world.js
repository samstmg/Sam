// Construction de la carte (rendu + collisions) et lancer de rayons.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PSCALE as S } from './data.js';

const MATS = {
  floor: ['#6f7378', 'grid'], wall: ['#c9c2b4', 'panel'], metal: ['#59626d', 'plate'], crate: ['#b9873f', 'crate'],
  wood: ['#8a5a32', 'plank'], concrete: ['#9a9a95', 'noise'], brick: ['#a5553d', 'brick'], carR: ['#c43a35', 'car'],
  carB: ['#2f6fb8', 'car'], accent: ['#e0a92c', 'stripe'], asphalt: ['#3a3d44', 'road'], sand: ['#c9b083', 'noise'],
  camo: ['#5f6b45', 'camo'], sandbag: ['#b59b6a', 'bag'], contR: ['#a8432f', 'ribs'], contG: ['#4f7a4a', 'ribs'],
  snow: ['#eef2f5', 'noise'], ice: ['#a8d8ea', 'grid'], water: ['#2f86c0', 'noise'], leaves: ['#4f8a3a', 'camo'], pine: ['#2f5a34', 'noise'],
  palm: ['#8a6a3a', 'plank'], roof: ['#8a3a2a', 'plank'], rock: ['#7a7470', 'noise'],
  grass: ['#5f8f45', 'noise'], pave: ['#b4aea2', 'grid'], plasY: ['#e2c88e', 'panel'], plasW: ['#e6e0d4', 'panel'], plasB: ['#93b2c8', 'panel'],
  plasP: ['#d9a3a0', 'panel'], tile: ['#a04a32', 'plank'], hedge: ['#3f7a34', 'camo'], awnR: ['#c8403a', 'stripe'], awnG: ['#3f8a4a', 'stripe']
};
export const matColor = m => parseInt(((MATS[m] || ['#888888'])[0]).slice(1), 16) || 0x888888;
// Matériaux lumineux : pas d'ombrage.
const GLOW = { lamp: 0xffe2a0, neonP: 0xff4fd8, neonB: 0x46d8ff };

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
// Textures dessinées (256 px pour 1 m, ou 2 m pour le sol) : couleur, grain, taches, usure, puis le motif.
function makeTexture(color, kind, seed) {
  const R = 256, S = 128, c = document.createElement('canvas'); c.width = c.height = R;
  const g = c.getContext('2d'), r = rnd(seed);
  g.scale(R / S, R / S);
  g.fillStyle = color; g.fillRect(0, 0, S, S);
  // Variations douces (taches claires et sombres)
  for (let i = 0; i < 14; i++) {
    const x = r() * S, y = r() * S, rad = 10 + r() * 34, dark = r() < 0.55;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, dark ? `rgba(0,0,0,${0.05 + r() * 0.06})` : `rgba(255,255,255,${0.04 + r() * 0.05})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Grain fin
  for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.07 * r()})` : `rgba(255,255,255,${0.06 * r()})`; const z = r() < 0.8 ? 0.6 : 1.2; g.fillRect(r() * S, r() * S, z, z); }
  // Rayures
  g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.05 + r() * 0.06})`; g.lineWidth = 0.4 + r() * 0.6; g.beginPath(); const x = r() * S, y = r() * S, a = r() * 6.3, l = 6 + r() * 20; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2;
  const bevel = (x, y, w, h, k = 1) => { g.lineWidth = 1.2; g.strokeStyle = `rgba(255,255,255,${0.16 * k})`; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y); g.lineTo(x + w, y); g.stroke(); g.strokeStyle = `rgba(0,0,0,${0.28 * k})`; g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.stroke(); };
  if (kind === 'grid') { bevel(1, 1, S - 2, S - 2, 1.2); g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(S / 2 - 0.5, 0, 1, S); g.fillRect(0, S / 2 - 0.5, S, 1); }
  if (kind === 'panel') { bevel(1, 1, S - 2, S - 2); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, S * 0.8, S, S * 0.2); for (const [x, y] of [[6, 6], [S - 8, 6], [6, S - 8], [S - 8, S - 8]]) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); } }
  if (kind === 'plate') { bevel(1, 1, S - 2, S - 2, 1.4); for (const [x, y] of [[9, 9], [S - 9, 9], [9, S - 9], [S - 9, S - 9]]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + 0.6, y + 0.6, 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); } g.strokeStyle = 'rgba(255,255,255,.06)'; for (let k = 0; k < S; k += 6) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 30, S); g.stroke(); } }
  if (kind === 'crate') { g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < S; y += 21) g.fillRect(0, y, S, 1); g.lineWidth = 10; g.strokeStyle = 'rgba(70,40,12,.6)'; g.strokeRect(5, 5, S - 10, S - 10); g.beginPath(); g.moveTo(10, 10); g.lineTo(S - 10, S - 10); g.stroke(); bevel(1, 1, S - 2, S - 2, 1.5); bevel(11, 11, S - 22, S - 22, 0.8); g.fillStyle = 'rgba(30,30,30,.5)'; for (const [x, y] of [[5, 5], [S - 5, 5], [5, S - 5], [S - 5, S - 5]]) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); } }
  if (kind === 'plank') { for (let y = 0; y < S; y += 32) { g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.08})`; g.fillRect(0, y, S, 32); bevel(0, y, S, 32, 1.2); for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(40,20,5,.18)'; g.lineWidth = 0.8; g.beginPath(); const yy = y + 5 + r() * 22; g.moveTo(0, yy); g.bezierCurveTo(40, yy + r() * 6 - 3, 90, yy + r() * 6 - 3, S, yy); g.stroke(); } } }
  if (kind === 'brick') { for (let y = 0; y < S; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < S; x += 32) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,230,200'},${r() * 0.1})`; g.fillRect(x + 1, y + 1, 30, 14); } g.strokeStyle = 'rgba(225,215,195,.55)'; g.lineWidth = 2; for (let y = 0; y < S; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); for (let x = (y / 16) % 2 ? 16 : 0; x < S; x += 32) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } } }
  if (kind === 'car') { g.fillStyle = 'rgba(20,30,45,.7)'; g.fillRect(S * 0.12, S * 0.1, S * 0.76, S * 0.32); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(S * 0.2, S * 0.1); g.lineTo(S * 0.35, S * 0.1); g.lineTo(S * 0.2, S * 0.42); g.lineTo(S * 0.12, S * 0.42); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, S * 0.6, S, 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, S * 0.48, S, 3); }
  if (kind === 'road') { bevel(1, 1, S - 2, S - 2, 0.5); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) { g.save(); g.translate(r() * S, r() * S); g.rotate(r() * 6); g.fillRect(0, 0, 12 + r() * 20, 0.8); g.restore(); } }
  if (kind === 'ribs') { for (let x = 0; x < S; x += 16) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, 0, 4, S); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 4, 0, 2, S); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + 10, 0, 6, S); } g.fillStyle = 'rgba(120,60,20,.25)'; for (let i = 0; i < 8; i++) g.fillRect(r() * S, r() * S, 2 + r() * 4, 6 + r() * 20); }
  if (kind === 'camo') { for (const c of ['#7d8a5a', '#3e4630', '#8b7a52']) { g.fillStyle = c; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(r() * S, r() * S, 10 + r() * 18, 6 + r() * 12, r() * 3, 0, 7); g.fill(); } } g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1; for (let y = 0; y < S; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); } }
  if (kind === 'bag') { for (let y = 0; y < S; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < S; x += 64) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = gr; g.beginPath(); if (g.roundRect) g.roundRect(x + 2, y + 2, 60, 28, 12); else g.rect(x + 2, y + 2, 60, 28); g.fill(); g.strokeStyle = 'rgba(70,50,20,.5)'; g.lineWidth = 2; g.stroke(); } }
  if (kind === 'stripe') { g.fillStyle = 'rgba(20,20,20,.65)'; for (let x = -S; x < S; x += 32) { g.beginPath(); g.moveTo(x, S); g.lineTo(x + 16, S); g.lineTo(x + 16 + S, 0); g.lineTo(x + S, 0); g.fill(); } bevel(1, 1, S - 2, S - 2); }
  if (kind === 'noise') { g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 40; i++) g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Géométrie de boîte dont les UV suivent la taille réelle (texture de 1 m de côté, ou 2 m pour le sol),
// avec un assombrissement en bas des faces verticales (ombre de contact) et sous les boîtes.
function boxGeo(sx, sy, sz, scale) {
  const hs = Math.max(1, Math.min(12, Math.ceil(sy / 0.8)));
  const g = new THREE.BoxGeometry(sx, sy, sz, 1, hs, 1), uv = g.attributes.uv, n = g.attributes.normal, pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = n.getY(i);
    const w = nx > 0.5 ? sz : sx, h = Math.abs(ny) > 0.5 ? sz : sy;
    uv.setXY(i, uv.getX(i) * w / scale, uv.getY(i) * h / scale);
    let k = 1;
    if (ny < -0.5) k = 0.55;
    else if (Math.abs(ny) < 0.5 && pos.getY(i) < -sy / 2 + 0.01) k = 0.6;
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Halo lumineux (lampadaires, néons)
let HALO = null;
function haloTex() {
  if (HALO) return HALO;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.3, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); HALO = new THREE.CanvasTexture(c); return HALO;
}

// Véhicule dessiné à la place d'une boîte de voiture (la zone de collision reste la boîte).
const CAR_MATS = {};
function carMats(color) {
  if (CAR_MATS[color]) return CAR_MATS[color];
  return CAR_MATS[color] = {
    paint: new THREE.MeshPhongMaterial({ color, shininess: 90, specular: 0x555555 }),
    glass: new THREE.MeshPhongMaterial({ color: 0x1a2533, shininess: 120, specular: 0x8899aa }),
    tire: new THREE.MeshLambertMaterial({ color: 0x18181a }), rim: new THREE.MeshPhongMaterial({ color: 0xb0b4ba, shininess: 80 }),
    dark: new THREE.MeshLambertMaterial({ color: 0x24262b }), head: new THREE.MeshBasicMaterial({ color: 0xfff4d0 }), tail: new THREE.MeshBasicMaterial({ color: 0xff2a20 })
  };
}
function vehicle(cx, y, cz, sx, sy, sz, color) {
  const g = new THREE.Group(), M = carMats(color), alongX = sx >= sz, L = alongX ? sx : sz, Wd = alongX ? sz : sx, bus = sy > 2;
  const add = (w, h, d, m, x, yy, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, yy, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  // Repère local : longueur sur X, largeur sur Z, avant vers +X
  const wr = Math.min(0.36, sy * 0.25), clear = wr * 0.55;
  if (bus) {
    add(L, sy - clear - 0.05, Wd, M.paint, 0, clear + (sy - clear) / 2, 0);
    add(L * 0.86, sy * 0.28, Wd + 0.02, M.glass, -L * 0.04, sy * 0.68, 0);
    add(0.04, sy * 0.4, Wd * 0.86, M.glass, L / 2 + 0.01, sy * 0.66, 0);
    add(L + 0.02, 0.08, Wd + 0.02, new THREE.MeshLambertMaterial({ color: 0xeeeeee }), 0, sy * 0.45, 0);
  } else {
    const bh = sy * 0.52;
    add(L, bh - clear * 0.5, Wd, M.paint, 0, clear * 0.5 + (bh - clear * 0.5) / 2 + 0.02, 0);
    const ch = sy - bh, cl = L * 0.52;
    add(cl, ch * 0.92, Wd * 0.86, M.paint, -L * 0.06, bh + ch * 0.46, 0);
    add(cl * 1.01, ch * 0.55, Wd * 0.88, M.glass, -L * 0.06, bh + ch * 0.45, 0);
    add(0.04, ch * 0.6, Wd * 0.78, M.glass, -L * 0.06 + cl / 2 + 0.01, bh + ch * 0.42, 0).rotation.z = 0.35;
    add(0.06, 0.1, Wd * 0.9, M.dark, L / 2 + 0.01, bh * 0.45, 0);
    add(0.06, 0.1, Wd * 0.9, M.dark, -L / 2 - 0.01, bh * 0.45, 0);
  }
  for (const s of [-1, 1]) {
    add(0.03, 0.09, 0.22, M.head, L / 2 + 0.02, (bus ? sy * 0.3 : sy * 0.36), s * Wd * 0.33);
    add(0.03, 0.09, 0.18, M.tail, -L / 2 - 0.02, (bus ? sy * 0.3 : sy * 0.36), s * Wd * 0.35);
    for (const f of bus ? [-0.3, 0.32] : [-0.3, 0.3]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.22, 14), M.tire); w.rotation.x = Math.PI / 2; w.position.set(f * L, wr, s * (Wd / 2 - 0.08)); w.castShadow = true; g.add(w);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.55, wr * 0.55, 0.24, 10), M.rim); r.rotation.x = Math.PI / 2; r.position.copy(w.position); g.add(r);
    }
  }
  g.position.set(cx, y, cz); if (!alongX) g.rotation.y = Math.PI / 2;
  // Sens de la voiture : pseudo-aléatoire mais stable
  if (((cx * 7 + cz * 13) | 0) % 2) g.rotation.y += Math.PI;
  return g;
}

export class World {
  // opts : { shadow : taille de la carte d'ombres (0 = sans) }
  constructor(scene, map, opts = {}) {
    this.map = map;
    this.boxes = map.boxes.map(([cx, y, cz, sx, sy, sz, m]) => ({
      min: [cx - sx / 2, y, cz - sz / 2], max: [cx + sx / 2, y + sy, cz + sz / 2], m
    }));
    this.grid(map);
    this.group = new THREE.Group();
    const byMat = {};
    map.boxes.forEach(([cx, y, cz, sx, sy, sz, m]) => {
      if (m === 'carR' || m === 'carB') { this.group.add(vehicle(cx, y, cz, sx, sy, sz, m === 'carR' ? 0xc43a35 : 0x2f6fb8)); return; }
      const g = boxGeo(sx, sy, sz, m === 'floor' || m === 'asphalt' || m === 'sand' ? 2 : 1);
      g.translate(cx, y + sy / 2, cz);
      (byMat[m] = byMat[m] || []).push(g);
    });
    let seed = 7;
    for (const m in byMat) {
      const [col, kind] = MATS[m] || ['#888888', 'noise'];
      const mat = GLOW[m] ? new THREE.MeshBasicMaterial({ color: GLOW[m] }) : new THREE.MeshLambertMaterial({ map: makeTexture(col, kind, seed++), vertexColors: true });
      const mesh = new THREE.Mesh(mergeGeometries(byMat[m]), mat);
      mesh.castShadow = !GLOW[m] && !['floor', 'asphalt', 'sand', 'snow', 'water', 'ice'].includes(m); mesh.receiveShadow = !GLOW[m];
      this.group.add(mesh);
      byMat[m].forEach(g => g.dispose());
    }
    // Halos autour des lampes et des néons
    for (const [cx, y, cz, sx, sy, sz, m] of map.boxes) {
      if (!GLOW[m]) continue;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: GLOW[m], transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      s.position.set(cx, y + sy / 2, cz); s.scale.setScalar(Math.max(sx, sz) * 2.6 + 1.2); this.group.add(s);
    }
    // Lampadaires : quelques lumières ponctuelles
    for (const l of (map.light && map.light.lamps) || []) { const pl = new THREE.PointLight(0xffd59a, 30, 16, 1.6); pl.position.set(l[0], l[1] - 0.3, l[2]); this.group.add(pl); }
    scene.add(this.group);
    scene.background = new THREE.Color(map.sky);
    scene.fog = new THREE.Fog(map.fog, map.fogNear || 60, map.fogFar || 220);
  }
  dispose(scene) {
    scene.remove(this.group);
    this.group.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== HALO) o.material.map.dispose(); o.material.dispose(); } });
  }
  // Grille de recherche (cases de C m) : on ne teste que les boîtes proches.
  grid(map) {
    const C = this.C = 6, [W, H] = map.size; this.gx0 = -W / 2 - 2; this.gz0 = -H / 2 - 2;
    this.nx = Math.ceil((W + 4) / C); this.nz = Math.ceil((H + 4) / C);
    this.cells = Array.from({ length: this.nx * this.nz }, () => []);
    this.stamp = new Uint32Array(this.boxes.length); this.tick = 0;
    this.boxes.forEach((b, i) => {
      const [x0, z0] = this.cell(b.min[0], b.min[2]), [x1, z1] = this.cell(b.max[0], b.max[2]);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) this.cells[x * this.nz + z].push(i);
    });
  }
  cell(x, z) { return [Math.max(0, Math.min(this.nx - 1, Math.floor((x - this.gx0) / this.C))), Math.max(0, Math.min(this.nz - 1, Math.floor((z - this.gz0) / this.C)))]; }
  // Une boîte de joueur (pieds en p, demi-largeur r, hauteur h) touche-t-elle le décor ?
  overlaps(x, y, z, r, h) {
    const [x0, z0] = this.cell(x - r, z - r), [x1, z1] = this.cell(x + r, z + r);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) for (const i of this.cells[cx * this.nz + cz]) {
      const b = this.boxes[i];
      if (x + r > b.min[0] && x - r < b.max[0] && y + h > b.min[1] && y < b.max[1] && z + r > b.min[2] && z - r < b.max[2]) return b;
    }
    return null;
  }
  // Rayon contre le décor : distance du premier impact (ou Infinity).
  // lastN : direction de la face touchée (pour les impacts). Parcourt les cases traversées (DDA).
  ray(o, d, maxT = 500) {
    let best = maxT, bn = 1; this.lastB = null;
    if (++this.tick >= 4294967295) { this.stamp.fill(0); this.tick = 1; }
    const tk = this.tick, C = this.C;
    const test = i => {
      if (this.stamp[i] === tk) return; this.stamp[i] = tk;
      const b = this.boxes[i];
      let t0 = 0, t1 = best, ax = 1;
      for (let a = 0; a < 3; a++) {
        if (Math.abs(d[a]) < 1e-9) { if (o[a] < b.min[a] || o[a] > b.max[a]) return; continue; }
        let ta = (b.min[a] - o[a]) / d[a], tb = (b.max[a] - o[a]) / d[a];
        if (ta > tb) { const s = ta; ta = tb; tb = s; }
        if (ta > t0) { t0 = ta; ax = a; } if (tb < t1) t1 = tb;
        if (t0 > t1) return;
      }
      if (t0 < best) { best = t0; bn = ax; this.lastB = b; }
    };
    // Parcours des cases en x/z
    let [cx, cz] = this.cell(o[0], o[2]);
    const sx = d[0] > 0 ? 1 : -1, sz = d[2] > 0 ? 1 : -1;
    const ddx = Math.abs(d[0]) < 1e-9 ? Infinity : C / Math.abs(d[0]), ddz = Math.abs(d[2]) < 1e-9 ? Infinity : C / Math.abs(d[2]);
    const bx = this.gx0 + (cx + (sx > 0 ? 1 : 0)) * C, bz = this.gz0 + (cz + (sz > 0 ? 1 : 0)) * C;
    let tx = Math.abs(d[0]) < 1e-9 ? Infinity : (bx - o[0]) / d[0], tz = Math.abs(d[2]) < 1e-9 ? Infinity : (bz - o[2]) / d[2];
    if (tx < 0) tx = 0; if (tz < 0) tz = 0;
    for (let guard = 0; guard < 400; guard++) {
      for (const i of this.cells[cx * this.nz + cz]) test(i);
      const tn = Math.min(tx, tz);
      if (tn >= best) break;
      if (tx < tz) { cx += sx; tx += ddx; } else { cz += sz; tz += ddz; }
      if (cx < 0 || cz < 0 || cx >= this.nx || cz >= this.nz) break;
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
  // Réseau de points de passage pour les bots (rues, portes, escaliers).
  buildNav() {
    const N = this.map.nav; if (!N || !N.pts.length) return null;
    const P = N.pts, adj = P.map(() => []);
    const link = (i, j) => { const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1], P[i][2] - P[j][2]); adj[i].push([j, d]); adj[j].push([i, d]); };
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j];
      if (a[3] || b[3] || Math.abs(a[1] - b[1]) > 0.6 || Math.hypot(a[0] - b[0], a[2] - b[2]) > 34) continue;
      if (this.sees([a[0], a[1] + 0.45, a[2]], [b[0], b[1] + 0.45, b[2]]) && this.sees([a[0], a[1] + 1.5, a[2]], [b[0], b[1] + 1.5, b[2]])) link(i, j);
    }
    for (const [i, j] of N.links || []) link(i, j);
    return this.nav = { P, adj };
  }
  // Point du réseau le plus proche et visible depuis p
  navNear(p) {
    const nv = this.nav || this.buildNav(); if (!nv) return -1;
    const order = nv.P.map((q, i) => [Math.hypot(q[0] - p[0], q[2] - p[2]) + Math.abs(q[1] - p[1]) * 3, i]).sort((a, b) => a[0] - b[0]);
    for (let k = 0; k < Math.min(8, order.length); k++) { const q = nv.P[order[k][1]]; if (this.sees([p[0], p[1] + 0.6, p[2]], [q[0], q[1] + 0.6, q[2]])) return order[k][1]; }
    return order[0][1];
  }
  // Chemin (liste de points) de a vers b, ou null sans réseau.
  path(a, b) {
    const nv = this.nav || this.buildNav(); if (!nv) return null;
    const s = this.navNear(a), e = this.navNear(b); if (s < 0 || e < 0) return null;
    const n = nv.P.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    dist[s] = 0;
    for (;;) {
      let u = -1, bd = Infinity; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; }
      if (u < 0 || u === e) break; done[u] = 1;
      for (const [v, w] of nv.adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
    if (!isFinite(dist[e])) return null;
    const out = []; for (let u = e; u >= 0; u = prev[u]) out.unshift(nv.P[u]);
    out.push(b); return out;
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

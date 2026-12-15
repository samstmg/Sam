// Personnages et armes en blocs.
import * as THREE from 'three';
import { PSCALE, WEAPONS, kindOf } from './data.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { realGun, railScope, hasDrum, MODELS } from './guns.js';

const lam = c => new THREE.MeshLambertMaterial({ color: c });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
const named = (n, o) => { o.name = n; return o; };
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const seg = (p, a, b) => ease((p - a) / (b - a));
// Petite barre au-dessus de la tête (toujours face à la caméra).
function barSprite(color, w, h, order) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ color, transparent: true, opacity: 0.92, depthWrite: false }));
  s.scale.set(w, h, 1); s.renderOrder = order; return s;
}

// Arme en blocs. Le canon pointe vers -Z. Pièces nommées : mag (chargeur), pump (pompe), bolt (culasse),
// port (fenêtre d'éjection des douilles), tip (bout du canon).
const phong = (c, sh = 40) => new THREE.MeshPhongMaterial({ color: c, shininess: sh, specular: 0x404040 });
const cyl = (r, len, mat, x = 0, y = 0, z = 0, sg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, sg), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); return m; };
const grp = (x, y, z, rx, ...kids) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = rx; if (kids.length) g.add(...kids); return g; };
const mark = (n, x, y, z) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); return o; };
// Pontet et détente sous la carcasse (y = bas de la carcasse, z = position de la détente)
const trigger = (g, M, y, z) => g.add(box(0.012, 0.006, 0.07, M.metal, 0, y - 0.04, z), box(0.012, 0.04, 0.006, M.metal, 0, y - 0.02, z - 0.035), box(0.007, 0.028, 0.007, M.metal, 0, y - 0.018, z + 0.005));
// Motifs de revêtement (dessinés une fois par revêtement).
const PAT_TEX = {};
function patTex(C) {
  const key = C.id || (C.pat + C.color);
  if (PAT_TEX[key]) return PAT_TEX[key];
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  const hx = v => '#' + new THREE.Color(v).getHexString();
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = hx(C.color); g.fillRect(0, 0, N, N); g.fillStyle = hx(C.c2);
  if (C.pat === 'stripes') for (let i = 0; i < 9; i++) { g.beginPath(); const y = r() * N, w = 4 + r() * 8; g.moveTo(0, y); g.bezierCurveTo(N * 0.3, y - 20 + r() * 40, N * 0.6, y - 20 + r() * 40, N, y + 10 - r() * 20); g.lineTo(N, y + w); g.bezierCurveTo(N * 0.6, y + w, N * 0.3, y + w + 6, 0, y + w * 0.6); g.fill(); }
  if (C.pat === 'pixels') { for (let i = 0; i < 70; i++) { const k = 8; g.fillRect(Math.floor(r() * N / k) * k, Math.floor(r() * N / k) * k, k * (1 + (r() * 2 | 0)), k); } g.fillStyle = hx(new THREE.Color(C.color).multiplyScalar(1.2).getHex()); for (let i = 0; i < 40; i++) g.fillRect(Math.floor(r() * 16) * 8, Math.floor(r() * 16) * 8, 8, 8); }
  if (C.pat === 'waves') { g.strokeStyle = hx(C.c2); g.lineWidth = 5; for (let y = 8; y < N; y += 18) { g.beginPath(); for (let x = 0; x <= N; x += 4) g.lineTo(x, y + Math.sin(x / 10 + y) * 5); g.stroke(); } }
  if (C.pat === 'cracks') { g.strokeStyle = hx(C.c2); g.shadowColor = hx(C.c2); g.shadowBlur = 6; g.lineWidth = 2.5; for (let i = 0; i < 14; i++) { g.beginPath(); let x = r() * N, y = r() * N; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } }
  if (C.pat === 'stars') { const gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, '#2a1650'); gr.addColorStop(0.5, '#6a2a8a'); gr.addColorStop(1, '#1a2a6a'); g.fillStyle = gr; g.fillRect(0, 0, N, N); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const z = r() < 0.85 ? 1 : 2.5; g.fillRect(r() * N, r() * N, z, z); } }
  if (C.pat === 'rainbow') { const cols = ['#ff4a4a', '#ff9a2a', '#ffe14a', '#4ad86a', '#3a9aff', '#8a5aff']; for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % 6]; g.fillRect(0, i * N / 12, N, N / 12 + 1); } }
  if (C.pat === 'check') for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g.fillRect(x * 16, y * 16, 16, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter;
  return PAT_TEX[key] = t;
}
// camo : couleur, ou revêtement { color, c2, pat }. att : accessoires { m, o, g, p }.
export function gunMesh(id, camo = 0x23262b, att = null) {
  const C = typeof camo === 'object' && camo ? camo : { color: camo };
  const g = gunVariant(id, C.color);
  if (C.pat) g.traverse(o => { if (o.isMesh && o.material.userData && o.material.userData.body) { o.material.map = patTex(C); o.material.color.set(0xffffff); o.material.needsUpdate = true; } });
  if (att) addAtts(g, id, att);
  return g;
}
// Accessoires posés sur l'arme : bouche (silencieux, frein, compensateur), viseur, chargeur, poignée.
function addAtts(g, id, att) {
  const W = WEAPONS[id]; if (!W || W.melee) return;
  const mk = n => g.getObjectByName(n), tip = mk('tip'), sight = mk('sight'), mag = g.getObjectByName('mag'), hL = mk('hL');
  const dark = lam(0x1d1f23), metal = phong(0x3a3f46, 60), steel = phong(0x7c838c, 80), k = kindOf(id), pist = W.slot === 2;
  if (tip && att.m) {
    const T = tip.position, r = pist ? 0.02 : 0.026;
    if (att.m === 'sil') { g.add(cyl(r, pist ? 0.15 : 0.2, dark, T.x, T.y, T.z - (pist ? 0.07 : 0.095), 14), cyl(r + 0.003, 0.014, metal, T.x, T.y, T.z + 0.004, 14)); T.z -= pist ? 0.15 : 0.2; }
    if (att.m === 'frein') { g.add(box(r * 2.2, r * 2.2, 0.09, metal, T.x, T.y, T.z - 0.04)); for (const z of [-0.02, -0.045, -0.07]) for (const sd of [-1, 1]) g.add(box(0.004, r * 1.4, 0.012, dark, T.x + sd * r * 1.11, T.y, T.z + z)); T.z -= 0.09; }
    if (att.m === 'comp') { g.add(cyl(r * 1.15, 0.08, metal, T.x, T.y, T.z - 0.035, 12)); for (const z of [-0.015, -0.04, -0.062]) g.add(box(0.016, 0.006, 0.008, dark, T.x, T.y + r * 1.15, T.z + z)); T.z -= 0.08; }
  }
  if (sight && att.o && !W.zoom) {
    // Le viseur se pose sur le dessus de l'arme (rail, poignée de transport…) quand le modèle l'indique
    const S = sight.position, O = mk('optic'), base = !O && !['rifle', 'smg'].includes(k);
    const y = O ? O.position.y + ({ red: 0.034, holo: 0.043, acog: 0.043 }[att.o] || 0.034) : base ? S.y + 0.045 : S.y, z = O ? O.position.z : S.z - (pist ? 0.02 : 0.06);
    if (base) g.add(box(0.026, 0.02, 0.07, metal, 0, y - 0.035, z));
    if (att.o === 'red') { g.add(box(0.05, 0.008, 0.05, dark, 0, y - 0.028, z), box(0.008, 0.05, 0.03, dark, 0.024, y, z), box(0.008, 0.05, 0.03, dark, -0.024, y, z), box(0.05, 0.008, 0.03, dark, 0, y + 0.026, z), box(0.04, 0.04, 0.002, new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.2, depthWrite: false }), 0, y, z - 0.012), box(0.005, 0.005, 0.002, new THREE.MeshBasicMaterial({ color: 0xff2a2a }), 0, y, z - 0.014)); }
    if (att.o === 'holo') { g.add(box(0.064, 0.012, 0.09, dark, 0, y - 0.034, z), box(0.009, 0.064, 0.09, dark, 0.03, y, z), box(0.009, 0.064, 0.09, dark, -0.03, y, z), box(0.064, 0.01, 0.09, dark, 0, y + 0.034, z), box(0.05, 0.05, 0.003, new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.2, depthWrite: false }), 0, y, z - 0.04), box(0.012, 0.002, 0.002, new THREE.MeshBasicMaterial({ color: 0x3aff6a }), 0, y, z - 0.042), box(0.002, 0.012, 0.002, new THREE.MeshBasicMaterial({ color: 0x3aff6a }), 0, y, z - 0.042)); }
    if (att.o === 'acog') {
      // Tube ouvert : on voit à travers quand on vise, avec un réticule au bout
      const tube = (r, l, zz) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 16, 1, true), new THREE.MeshPhongMaterial({ color: 0x1d1f23, side: THREE.DoubleSide })); m.rotation.x = Math.PI / 2; m.position.set(0, y, zz); return m; };
      g.add(tube(0.032, 0.15, z), tube(0.038, 0.035, z - 0.085), tube(0.036, 0.03, z + 0.08));
      const glass = new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.16, depthWrite: false }), ret = new THREE.MeshBasicMaterial({ color: 0x111111 });
      g.add(box(0.064, 0.064, 0.002, glass, 0, y, z - 0.1), box(0.07, 0.0016, 0.001, ret, 0, y, z - 0.098), box(0.0016, 0.07, 0.001, ret, 0, y, z - 0.098), box(0.004, 0.004, 0.001, new THREE.MeshBasicMaterial({ color: 0xff3a2a }), 0, y, z - 0.097));
      g.add(box(0.03, 0.03, 0.05, dark, 0, y - 0.04, z));
    }
    S.y = y;
  }
  if (mag && att.g === 'long') mag.scale.y *= 1.4;
  if (mag && att.g === 'rapide') mag.add(box(0.07, 0.03, 0.075, lam(0xe0a92c), 0, -0.02, 0), box(0.02, 0.05, 0.02, lam(0x1d1f23), 0, -0.07, 0.04));
  if (hL && W.slot === 1 && att.p) {
    const H = hL.position;
    if (att.p === 'grip') g.add(box(0.036, 0.09, 0.04, dark, H.x, H.y - 0.07, H.z), box(0.04, 0.012, 0.05, metal, H.x, H.y - 0.02, H.z));
    if (att.p === 'laser') g.add(box(0.03, 0.03, 0.07, dark, 0.04, H.y + 0.02, H.z), box(0.006, 0.006, 0.002, new THREE.MeshBasicMaterial({ color: 0xff2a2a }), 0.04, H.y + 0.02, H.z - 0.036));
  }
}
function gunVariant(id, camo) {
  const W = WEAPONS[id], L = (W && W.look) || {};
  // Modèle réaliste (d'après une vraie arme), sinon l'ancien modèle en blocs
  const real = realGun(id, camo, L);
  const g = real || baseGun(kindOf(id), camo, L);
  if (!W || (!W.base && !real)) return g;
  // Variante : on agrandit ou raccourcit le corps, puis on ajoute les accessoires.
  const sc = (!real && L.s) || [1, 1, 1], marks = g.children.filter(o => !o.isMesh && !o.isGroup), b = new THREE.Group();
  for (const o of g.children.slice()) if (!marks.includes(o)) b.add(o);
  b.scale.set(...sc); g.add(b);
  for (const m of marks) m.position.multiply(new THREE.Vector3(...sc));
  const mk = n => g.getObjectByName(n), tip = mk('tip'), sight = mk('sight'), mag = b.getObjectByName('mag');
  const dark = lam(L.poly || 0x1d1f23), metal = phong(0x2c3036, 50), steel = phong(0x7c838c, 80);
  if (L.sup && tip) { g.add(cyl(0.024, 0.16, dark, tip.position.x, tip.position.y, tip.position.z - 0.07, 12), cyl(0.026, 0.015, metal, tip.position.x, tip.position.y, tip.position.z + 0.005, 12)); tip.position.z -= 0.16; }
  if (real && L.scope && sight) railScope(g, camo);
  else if (L.scope && sight) {
    const y = sight.position.y, z = sight.position.z;
    g.add(cyl(0.03, 0.13, dark, 0, y, z - 0.02, 14), cyl(0.034, 0.03, dark, 0, y, z - 0.09, 14), box(0.03, 0.03, 0.05, metal, 0, y - 0.035, z - 0.02));
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14), phong(0x3a6ea0, 100)); lens.rotation.y = Math.PI; lens.position.set(0, y, z - 0.106); g.add(lens);
  }
  if (mag && L.ext) mag.scale.y = 1.45;
  if (mag && L.drum && !hasDrum(id)) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 18), dark); d.rotation.z = Math.PI / 2; d.position.set(0, -0.08, 0); mag.add(d, box(0.064, 0.012, 0.03, steel, 0, -0.08, 0)); }
  return g;
}
function baseGun(id, camo, L) {
  const g = new THREE.Group();
  const M = {
    body: (() => { const m = phong(camo, 30); m.userData.body = 1; return m; })(), poly: lam(L.poly || 0x1d1f23), metal: phong(0x2c3036, 50), steel: phong(0x7c838c, 80), wood: lam(0x6e4426),
    brass: phong(0xc9a24a, 70), lens: phong(0x1f4e7a, 100), red: new THREE.MeshBasicMaterial({ color: 0xff2a2a }),
    glass: new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.22, depthWrite: false })
  };
  if (id === 'pistol') {
    g.add(box(0.06, 0.06, 0.27, M.body, 0, 0.02, -0.1));
    for (let i = 0; i < 4; i++) g.add(box(0.062, 0.045, 0.006, M.poly, 0, 0.022, i * 0.01));
    g.add(box(0.054, 0.035, 0.2, M.poly, 0, -0.025, -0.085), cyl(0.011, 0.02, M.steel, 0, 0.025, -0.24));
    g.add(box(0.008, 0.012, 0.01, M.metal, 0, 0.056, -0.215), box(0.036, 0.012, 0.012, M.metal, 0, 0.056, 0.022));
    trigger(g, M, -0.042, -0.045);
    g.add(grp(0, -0.1, 0.012, -0.22, box(0.056, 0.15, 0.072, M.poly), named('mag', grp(0, 0, 0, 0, box(0.048, 0.145, 0.06, M.metal), box(0.058, 0.012, 0.074, M.poly, 0, -0.078, 0)))));
    g.add(mark('port', 0.032, 0.035, -0.06), mark('tip', 0, 0.025, -0.25), mark('hR', 0, -0.085, 0.02), mark('hL', -0.025, -0.1, 0.0), mark('sight', 0, 0.062, 0));
  }
  if (id === 'revolver') {
    g.add(cyl(0.017, 0.2, M.body, 0, 0.03, -0.17, 12), box(0.012, 0.014, 0.2, M.body, 0, 0.05, -0.17), cyl(0.009, 0.12, M.steel, 0, 0.007, -0.13));
    g.add(box(0.008, 0.016, 0.012, M.metal, 0, 0.062, -0.26), box(0.048, 0.075, 0.11, M.body, 0, 0.02, -0.015), box(0.014, 0.028, 0.022, M.metal, 0, 0.062, 0.045));
    g.add(named('mag', grp(0, 0.022, -0.02, 0, cyl(0.036, 0.07, M.steel, 0, 0, 0, 12))));
    trigger(g, M, -0.017, 0.0);
    g.add(grp(0, -0.075, 0.06, -0.35, box(0.044, 0.13, 0.06, M.wood)));
    g.add(mark('tip', 0, 0.03, -0.28), mark('hR', 0, -0.06, 0.07), mark('hL', -0.025, -0.08, 0.05), mark('sight', 0, 0.07, 0));
  }
  if (id === 'smg') {
    g.add(box(0.062, 0.08, 0.3, M.body, 0, 0, -0.1), box(0.028, 0.012, 0.22, M.metal, 0, 0.046, -0.1));
    g.add(box(0.034, 0.008, 0.05, M.poly, 0, 0.056, -0.05), box(0.006, 0.034, 0.05, M.poly, 0.016, 0.077, -0.05), box(0.006, 0.034, 0.05, M.poly, -0.016, 0.077, -0.05), box(0.034, 0.006, 0.05, M.poly, 0, 0.097, -0.05), box(0.026, 0.026, 0.003, M.glass, 0, 0.077, -0.072), box(0.004, 0.004, 0.002, M.red, 0, 0.077, -0.074));
    g.add(box(0.05, 0.05, 0.11, M.poly, 0, -0.004, -0.305), cyl(0.012, 0.1, M.steel, 0, 0, -0.41));
    g.add(named('mag', grp(0, -0.13, -0.12, 0.12, box(0.044, 0.2, 0.054, M.poly), box(0.05, 0.012, 0.06, M.metal, 0, -0.1, 0))));
    trigger(g, M, -0.04, 0.0);
    g.add(grp(0, -0.09, 0.035, -0.25, box(0.044, 0.12, 0.058, M.poly)));
    g.add(box(0.012, 0.012, 0.17, M.metal, 0.022, -0.01, 0.135), box(0.012, 0.012, 0.17, M.metal, -0.022, -0.01, 0.135), box(0.056, 0.08, 0.016, M.poly, 0, -0.025, 0.225), box(0.03, 0.014, 0.022, M.metal, -0.04, 0.02, -0.03));
    g.add(mark('port', 0.032, 0.012, -0.07), mark('tip', 0, 0, -0.46), mark('hR', 0, -0.085, 0.045), mark('hL', 0, -0.03, -0.3), mark('sight', 0, 0.077, -0.07));
  }
  if (id === 'rifle') {
    g.add(box(0.058, 0.058, 0.3, M.body, 0, 0.022, -0.08), box(0.054, 0.05, 0.2, M.body, 0, -0.028, -0.06), box(0.03, 0.012, 0.5, M.metal, 0, 0.057, -0.25));
    g.add(box(0.064, 0.068, 0.26, M.poly, 0, 0.012, -0.36));
    for (const z of [-0.29, -0.34, -0.39, -0.44]) g.add(box(0.066, 0.02, 0.025, M.metal, 0, 0.0, z));
    g.add(cyl(0.011, 0.17, M.steel, 0, 0.02, -0.575), cyl(0.018, 0.05, M.metal, 0, 0.02, -0.675), box(0.018, 0.045, 0.02, M.metal, 0, 0.065, -0.47));
    // Viseur holographique (on voit à travers, point rouge au centre)
    g.add(box(0.05, 0.012, 0.08, M.poly, 0, 0.069, -0.08), box(0.008, 0.045, 0.08, M.poly, 0.021, 0.096, -0.08), box(0.008, 0.045, 0.08, M.poly, -0.021, 0.096, -0.08), box(0.05, 0.01, 0.08, M.poly, 0, 0.123, -0.08), box(0.034, 0.034, 0.003, M.glass, 0, 0.096, -0.115), box(0.005, 0.005, 0.002, M.red, 0, 0.096, -0.117));
    g.add(named('mag', grp(0, -0.075, -0.13, 0.18, box(0.05, 0.13, 0.068, M.poly, 0, -0.04, 0), box(0.05, 0.08, 0.068, M.poly, 0, -0.13, -0.02))));
    trigger(g, M, -0.053, -0.02);
    g.add(grp(0, -0.1, 0.03, -0.3, box(0.044, 0.11, 0.058, M.poly)));
    g.add(cyl(0.02, 0.12, M.metal, 0, 0.01, 0.13), box(0.054, 0.085, 0.16, M.poly, 0, -0.01, 0.23), box(0.056, 0.1, 0.02, M.poly, 0, -0.018, 0.31));
    g.add(box(0.002, 0.022, 0.05, M.poly, 0.03, 0.02, -0.05), box(0.02, 0.012, 0.03, M.metal, 0, 0.068, 0.05));
    g.add(mark('port', 0.032, 0.02, -0.05), mark('tip', 0, 0.02, -0.7), mark('hR', 0, -0.095, 0.04), mark('hL', 0, -0.035, -0.34), mark('sight', 0, 0.096, -0.1));
  }
  if (id === 'shotgun') {
    g.add(box(0.062, 0.08, 0.22, M.body, 0, 0.01, -0.02), cyl(0.016, 0.48, M.steel, 0, 0.032, -0.37, 12), cyl(0.014, 0.4, M.metal, 0, -0.004, -0.33), box(0.008, 0.008, 0.008, M.brass, 0, 0.052, -0.6));
    g.add(named('pump', grp(0, -0.006, -0.3, 0, box(0.058, 0.048, 0.16, M.wood), ...[-0.05, -0.02, 0.01, 0.04].map(z => box(0.06, 0.006, 0.01, M.poly, 0, -0.012, z)))));
    trigger(g, M, -0.03, 0.03);
    g.add(grp(0, -0.03, 0.14, 0.2, box(0.045, 0.07, 0.11, M.wood)), box(0.05, 0.11, 0.16, M.wood, 0, -0.06, 0.25), box(0.052, 0.115, 0.015, M.poly, 0, -0.06, 0.335), box(0.002, 0.03, 0.06, M.poly, 0.032, 0.02, -0.03));
    g.add(mark('port', 0.033, 0.02, -0.03), mark('tip', 0, 0.032, -0.62), mark('hR', 0, -0.05, 0.14), mark('hL', 0, -0.035, -0.3), mark('sight', 0, 0.06, -0.1));
  }
  if (id === 'sniper') {
    g.add(cyl(0.028, 0.22, M.body, 0, 0.022, -0.05, 12));
    g.add(named('bolt', grp(0.03, 0.022, 0.03, 0, box(0.05, 0.012, 0.012, M.steel, 0.02, 0, 0), box(0.022, 0.022, 0.022, M.steel, 0.045, -0.008, 0))));
    g.add(cyl(0.014, 0.52, M.steel, 0, 0.022, -0.42, 12), box(0.034, 0.03, 0.07, M.metal, 0, 0.022, -0.715));
    g.add(box(0.058, 0.055, 0.32, M.wood, 0, -0.025, -0.29), box(0.06, 0.075, 0.22, M.wood, 0, -0.03, -0.03));
    g.add(grp(0, -0.09, 0.08, -0.3, box(0.048, 0.1, 0.058, M.wood)), box(0.055, 0.11, 0.2, M.wood, 0, -0.035, 0.24), box(0.05, 0.03, 0.12, M.wood, 0, 0.035, 0.22), box(0.057, 0.115, 0.015, M.poly, 0, -0.035, 0.345));
    trigger(g, M, -0.068, 0.04);
    // Lunette
    g.add(cyl(0.022, 0.26, M.poly, 0, 0.09, -0.05, 12), cyl(0.032, 0.06, M.poly, 0, 0.09, -0.2, 14), cyl(0.028, 0.05, M.poly, 0, 0.09, 0.1, 14));
    g.add(box(0.026, 0.024, 0.026, M.metal, 0, 0.12, -0.05), box(0.024, 0.026, 0.026, M.metal, 0.03, 0.09, -0.05), box(0.02, 0.04, 0.02, M.metal, 0, 0.055, -0.12), box(0.02, 0.04, 0.02, M.metal, 0, 0.055, 0.02));
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.028, 14), M.lens); lens.rotation.y = Math.PI; lens.position.set(0, 0.09, -0.231); g.add(lens);
    g.add(named('mag', grp(0, -0.075, -0.05, 0, box(0.042, 0.05, 0.08, M.poly))));
    g.add(box(0.008, 0.008, 0.16, M.metal, 0.018, -0.058, -0.38), box(0.008, 0.008, 0.16, M.metal, -0.018, -0.058, -0.38));
    g.add(mark('port', 0.03, 0.03, -0.02), mark('tip', 0, 0.022, -0.77), mark('hR', 0, -0.09, 0.09), mark('hL', 0, -0.06, -0.3), mark('sight', 0, 0.09, 0.05));
  }
  if (id === 'lmg') {
    g.add(box(0.078, 0.095, 0.32, M.body, 0, 0.01, -0.08), box(0.074, 0.022, 0.16, M.metal, 0, 0.068, -0.06), box(0.06, 0.06, 0.25, M.metal, 0, 0.02, -0.36));
    for (const z of [-0.27, -0.31, -0.35, -0.39, -0.43]) g.add(box(0.062, 0.02, 0.018, M.poly, 0, 0.022, z));
    g.add(cyl(0.016, 0.28, M.steel, 0, 0.02, -0.62, 12), cyl(0.022, 0.06, M.metal, 0, 0.02, -0.79, 12), box(0.016, 0.05, 0.016, M.metal, 0, 0.07, -0.72), box(0.014, 0.04, 0.13, M.metal, 0, 0.075, -0.33));
    g.add(named('mag', grp(0, -0.12, -0.12, 0, box(0.12, 0.13, 0.14, lam(0x4a5236)), box(0.122, 0.02, 0.1, M.metal, 0, 0.02, 0))));
    g.add(box(0.03, 0.02, 0.05, M.brass, 0.045, -0.04, -0.12));
    trigger(g, M, -0.038, 0.02);
    g.add(grp(0, -0.1, 0.05, -0.3, box(0.046, 0.11, 0.06, M.poly)), box(0.066, 0.1, 0.2, M.poly, 0, -0.015, 0.2), box(0.068, 0.11, 0.015, M.poly, 0, -0.02, 0.305));
    g.add(box(0.012, 0.14, 0.012, M.metal, 0.03, -0.06, -0.55), box(0.012, 0.14, 0.012, M.metal, -0.03, -0.06, -0.55));
    g.add(mark('port', 0.042, 0.02, -0.06), mark('tip', 0, 0.02, -0.82), mark('hR', 0, -0.095, 0.06), mark('hL', 0, -0.02, -0.4), mark('sight', 0, 0.095, -0.1));
  }
  if (id === 'knife') {
    g.add(box(0.03, 0.04, 0.11, M.poly, 0, -0.005, 0.035), box(0.034, 0.044, 0.012, M.metal, 0, -0.005, 0.095), box(0.06, 0.014, 0.014, M.metal, 0, 0, -0.025));
    g.add(box(0.01, 0.048, 0.19, M.steel, 0, 0.012, -0.125), box(0.01, 0.03, 0.05, M.steel, 0, 0.003, -0.24), box(0.011, 0.008, 0.19, lam(0xe9eef2), 0, -0.012, -0.125));
    g.add(mark('hR', 0, -0.005, 0.04));
  }
  return g;
}

const TEAM = { r: 0xd2483f, b: 0x3b78d6, n: 0x8e6bd8 };
export function teamColor(t) { return TEAM[t] || TEAM.n; }

export function nameSprite(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.font = 'bold 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(text, 128, 32); g.fillStyle = color; g.fillText(text, 128, 32);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: true, transparent: true }));
  s.scale.set(1.6, 0.4, 1); return s;
}

/* ---------- Pièces en blocs fusionnées (une couleur par sommet : peu d'appels de dessin) ---------- */
const _m = new THREE.Matrix4(), _e = new THREE.Euler();
function colorize(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
// Ajoute une boîte colorée à la liste L (position = centre, rotation facultative)
function bx(L, w, h, d, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) g.applyMatrix4(_m.makeRotationFromEuler(_e.set(rx, ry, rz)));
  g.translate(x, y, z); colorize(g, col); L.push(g);
}
function merged(L) { const g = mergeGeometries(L); L.forEach(x => x.dispose()); return g; }

// Arme vue de loin : toutes les pièces fusionnées (géométrie partagée entre les joueurs).
const GUN3 = new Map();
let GUN3_MAT = null;
function gun3(id, camo) {
  const key = id + '|' + camo;
  if (GUN3.has(key)) return GUN3.get(key);
  const src = gunMesh(id, camo); src.updateMatrixWorld(true);
  const L = [], marks = {};
  src.traverse(o => {
    if (o.isMesh && !(o.material.transparent)) {
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.deleteAttribute('uv');
      const ng = g.index ? g.toNonIndexed() : g; if (ng !== g) g.dispose();
      colorize(ng, o.material.color.getHex()); L.push(ng);
    } else if (!o.isMesh && o.name) marks[o.name] = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
  });
  const G = { geo: mergeGeometries(L), marks }; L.forEach(x => x.dispose());
  src.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  GUN3.set(key, G); return G;
}

// Os entre deux articulations : la géométrie part de l'articulation vers -Y.
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _b = new THREE.Matrix4();
function placeBone(mesh, a, b, front) {
  _y.subVectors(a, b).normalize();
  _z.copy(front).addScaledVector(_y, -front.dot(_y)); if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1); _z.normalize();
  _x.crossVectors(_y, _z);
  _b.makeBasis(_x, _y, _z); mesh.quaternion.setFromRotationMatrix(_b); mesh.position.copy(a);
}
// IK à deux os : renvoie la position du coude/genou (et met la fin dans end).
const _d = new THREE.Vector3(), _p = new THREE.Vector3();
function ik2(S, T, l1, l2, pole, mid, end) {
  _d.subVectors(T, S); let L = _d.length(); if (L < 1e-5) { _d.set(0, -1, 0); L = 1e-5; } _d.divideScalar(L);
  L = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, L));
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_p.lengthSq() < 1e-6) _p.set(0, 0, -1); _p.normalize();
  mid.copy(S).addScaledVector(_d, a).addScaledVector(_p, h);
  end.copy(S).addScaledVector(_d, L);
}

// Teint de peau, couleur de cheveux : tirés du pseudo (toujours les mêmes pour un joueur).
const SKIN_TONES = [0xf6d0ac, 0xecbf94, 0xd6a073, 0xb77d55, 0x8f5b3b, 0x66402a];
const HAIR = [0x2a1c12, 0x4a2e1a, 0x17120f, 0x8a5a2a, 0xd4a650, 0xa8401e, 0x3c3c40];
// Apparence choisie par le joueur : sexe, couleur de peau, couleur et coupe de cheveux.
// Gardée sous forme de texte court « m.2.0.court » (envoyé aux autres joueurs).
export const AP_SKIN = [['Très claire', 0xfbe0c6], ['Claire', 0xf6d0ac], ['Rosée', 0xecbf94], ['Dorée', 0xe0b083], ['Mate', 0xd6a073], ['Caramel', 0xb77d55], ['Brune', 0x8f5b3b], ['Foncée', 0x66402a], ['Ébène', 0x4a2e1f]];
export const AP_HAIR = [['Brun foncé', 0x2a1c12], ['Châtain', 0x4a2e1a], ['Noir', 0x17120f], ['Châtain clair', 0x8a5a2a], ['Blond', 0xd4a650], ['Blond platine', 0xeee0b0], ['Roux', 0xa8401e], ['Gris', 0x8a8a90], ['Blanc', 0xf2f2f2], ['Bleu', 0x2f6fe0], ['Rose', 0xf06aa8], ['Vert', 0x3ab86a], ['Violet', 0x8a4ad8]];
export const AP_STYLE = [['court', 'Court'], ['rase', 'Rasé'], ['pics', 'En pics'], ['meche', 'Mèche'], ['afro', 'Afro'], ['long', 'Longs'], ['queue', 'Queue de cheval'], ['chignon', 'Chignon'], ['tresses', 'Tresses'], ['chauve', 'Chauve']];
export function parseAp(str) {
  const a = String(str || '').split('.');
  if (a.length !== 4) return null;
  const sx = a[0] === 'f' ? 'f' : 'm', sk = Math.min(AP_SKIN.length - 1, Math.max(0, a[1] | 0)), hc = Math.min(AP_HAIR.length - 1, Math.max(0, a[2] | 0));
  const hs = AP_STYLE.some(x => x[0] === a[3]) ? a[3] : 'court';
  return { sx, sk, hc, hs };
}
export const apStr = o => [o.sx === 'f' ? 'f' : 'm', o.sk | 0, o.hc | 0, o.hs || 'court'].join('.');
// Apparence au hasard (bots)
export function randomAp(rand = Math.random) {
  const sx = rand() < 0.5 ? 'f' : 'm', pool = sx === 'f' ? ['long', 'queue', 'chignon', 'tresses', 'court', 'afro', 'meche'] : ['court', 'rase', 'pics', 'meche', 'afro', 'chauve', 'court', 'tresses'];
  const hc = rand() < 0.88 ? Math.floor(rand() * 9) : 9 + Math.floor(rand() * 4);
  return apStr({ sx, sk: Math.floor(rand() * AP_SKIN.length), hc, hs: pool[Math.floor(rand() * pool.length)] });
}
function hashName(s) { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

/* Pièces arrondies (style dessin animé) : boîte arrondie, gélule, boule. Toutes ont position, normale, uv, couleur. */
function put(L, g, col, x, y, z, rx, ry, rz) {
  if (rx || ry || rz) g.applyMatrix4(_m.makeRotationFromEuler(_e.set(rx, ry, rz)));
  g.translate(x, y, z); if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } colorize(g, col); if (DETAIL) g.userData.det = 1; L.push(g);
}
// Les petits détails (yeux, bouche, doigts…) n'ont pas de contour noir
let DETAIL = false;
const det = f => { DETAIL = true; f(); DETAIL = false; };
// Fusion + géométrie du contour (sans les détails)
function mergedO(L) { const big = L.filter(g => !g.userData.det).map(g => g.clone()); const o = mergeGeometries(big); big.forEach(x => x.dispose()); const g = merged(L); g.userData.outline = o; return g; }
function rb(L, w, h, d, r, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  put(L, new RoundedBoxGeometry(w, h, d, 2, Math.max(0.002, r)), col, x, y, z, rx, ry, rz);
}
// Gélule le long de Y (longueur = partie droite), centrée
function cap(L, r, len, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { put(L, new THREE.CapsuleGeometry(r, Math.max(0.001, len), 3, 10), col, x, y, z, rx, ry, rz); }
// Cylindre ou cône le long de Y
function cyl3(L, rt, rb_, h, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 18) { put(L, new THREE.CylinderGeometry(rt, rb_, h, seg), col, x, y, z, rx, ry, rz); }
function torus(L, r, t, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { put(L, new THREE.TorusGeometry(r, t, 8, 24), col, x, y, z, rx, ry, rz); }
// Boule (ellipsoïde avec sx, sy, sz)
function ball(L, r, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx, sy, sz); put(L, g, col, x, y, z, rx, ry, rz);
}

// Tête : grands yeux, sourcils, nez, oreilles, cheveux et couvre-chef de la tenue. Centre de la tête en (0, 0.22, 0) du cou.
function headGeo(look, skinC, hairC, ap) {
  const hs = ap ? ap.hs : 'court', fem = !!ap && ap.sx === 'f';
  const L = [], hat = look.hat || 'band', band = look.band, Y = 0.22, F = -0.225, skinD = shade(skinC, 0.86);
  cap(L, 0.075, 0.06, skinC, 0, 0.0, 0.01); // cou
  rb(L, 0.46, 0.46, 0.44, 0.15, skinC, 0, Y, 0);
  for (const s of [-1, 1]) ball(L, 0.055, skinD, s * 0.235, Y + 0.0, 0.02, 0.5, 1, 0.8);
  if (hat === 'mask') {
    rb(L, 0.48, 0.5, 0.47, 0.14, band, 0, Y + 0.005, 0.005);
    rb(L, 0.34, 0.12, 0.04, 0.04, skinC, 0, Y + 0.04, F - 0.012);
  }
  // Yeux : blanc, iris, reflet
  const ez = hat === 'mask' ? -0.032 : 0;
  DETAIL = true;
  for (const s of [-1, 1]) {
    ball(L, 0.056, 0xffffff, s * 0.095, Y + 0.035, F - 0.002 + ez, 0.9, 1.15, 0.35);
    ball(L, 0.034, 0x2b2a33, s * 0.09, Y + 0.03, F - 0.018 + ez, 0.9, 1.15, 0.3);
    ball(L, 0.012, 0xffffff, s * 0.09 + 0.012, Y + 0.05, F - 0.028 + ez, 1, 1, 0.5);
    if (hat !== 'mask') rb(L, fem ? 0.1 : 0.11, fem ? 0.018 : 0.028, 0.03, 0.01, hs === 'chauve' || hs === 'rase' ? shade(hairC, 0.9) : hairC, s * 0.095, Y + 0.115, F + 0.005, 0, 0, -s * 0.12);
    // Cils
    if (fem && hat !== 'mask') for (const k of [0, 1]) rb(L, 0.035, 0.012, 0.012, 0.005, 0x1a1418, s * (0.13 + k * 0.012), Y + 0.075 - k * 0.012, F - 0.006, 0, 0, s * (0.6 + k * 0.4));
  }
  if (hat !== 'mask') {
    ball(L, 0.026, skinD, 0, Y - 0.04, F - 0.004, 1, 0.85, 0.7); // nez
    const lip = fem ? 0xb8444e : 0x6a2a2a;
    rb(L, 0.075, fem ? 0.026 : 0.02, 0.02, 0.008, lip, 0, Y - 0.11, F + 0.006); // bouche (petit sourire)
    for (const s of [-1, 1]) rb(L, 0.028, 0.018, 0.02, 0.008, lip, s * 0.045, Y - 0.1, F + 0.007, 0, 0, s * 0.55);
    for (const s of [-1, 1]) ball(L, 0.035, 0xf08a7a, s * 0.14, Y - 0.06, F + 0.012, 1, 0.6, 0.3); // joues
  }
  DETAIL = false;
  // Cheveux : calotte arrondie, mèche devant, nuque
  const hairOn = hat !== 'helmet' && hat !== 'visor' && hat !== 'mask' && hat !== 'astro';
  const covered = ['cap', 'capBack', 'beanie', 'beret', 'cowboy', 'pirate', 'tophat', 'viking', 'chef'].includes(hat);
  if (hairOn && hs !== 'chauve') hairGeo(L, hs, hairC, covered, Y, F);
  // Cheveux longs qui dépassent d'un casque ou d'un masque
  if (!hairOn && ['long', 'queue', 'tresses'].includes(hs)) hairGeo(L, hs, hairC, true, Y, F, true);
  const dk = shade(band, 0.75);
  if (hat === 'band') { rb(L, 0.48, 0.075, 0.46, 0.035, band, 0, Y + 0.14, 0); rb(L, 0.04, 0.16, 0.08, 0.018, band, 0.05, Y + 0.08, 0.25, 0.4, 0, 0.2); rb(L, 0.04, 0.14, 0.08, 0.018, band, -0.04, Y + 0.07, 0.25, 0.6, 0, -0.2); }
  if (hat === 'cap' || hat === 'capBack') {
    const z = hat === 'cap' ? -1 : 1;
    ball(L, 0.255, band, 0, Y + 0.13, 0, 1, 0.62, 1); rb(L, 0.48, 0.05, 0.47, 0.024, dk, 0, Y + 0.12, 0);
    rb(L, 0.34, 0.03, 0.2, 0.014, dk, 0, Y + 0.12, z * 0.3, z * -0.12, 0, 0);
    ball(L, 0.03, 0xffffff, 0, Y + 0.29, 0);
  }
  if (hat === 'beanie') { ball(L, 0.262, band, 0, Y + 0.14, 0, 1, 0.75, 1); rb(L, 0.5, 0.09, 0.49, 0.04, dk, 0, Y + 0.13, 0); ball(L, 0.065, 0xffffff, 0, Y + 0.34, 0); }
  if (hat === 'helmet') {
    ball(L, 0.285, band, 0, Y + 0.1, 0, 1, 0.78, 1.02); rb(L, 0.58, 0.05, 0.58, 0.024, dk, 0, Y + 0.08, 0);
    rb(L, 0.34, 0.08, 0.07, 0.03, 0x22262e, 0, Y + 0.26, -0.2, -0.4); for (const s of [-1, 1]) ball(L, 0.045, 0x8fd0f0, s * 0.075, Y + 0.27, -0.24, 1, 0.8, 0.5);
    for (const s of [-1, 1]) rb(L, 0.03, 0.18, 0.04, 0.014, 0x2a2a22, s * 0.215, Y - 0.04, -0.06);
  }
  if (hat === 'visor') {
    ball(L, 0.285, band, 0, Y + 0.06, 0.0, 1, 0.92, 1.02);
    rb(L, 0.46, 0.13, 0.06, 0.05, 0x46e6ff, 0, Y + 0.04, -0.235); for (const s of [-1, 1]) ball(L, 0.06, dk, s * 0.27, Y + 0.02, 0, 0.5, 1, 1);
    cap(L, 0.012, 0.14, 0x46e6ff, 0.12, Y + 0.36, 0.08);
  }
  if (hat === 'crown') {
    rb(L, 0.46, 0.08, 0.46, 0.03, 0xe8b93a, 0, Y + 0.25, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ball(L, 0.04, 0xf2c94a, Math.sin(a) * 0.21, Y + 0.32, Math.cos(a) * 0.21, 0.8, 1.6, 0.8); }
    ball(L, 0.03, 0xd8323a, 0, Y + 0.25, -0.235, 1, 1, 0.5);
  }
  if (hat === 'beret') { ball(L, 0.27, band, -0.03, Y + 0.2, 0.01, 1.02, 0.32, 1.04, 0, 0, 0.18); rb(L, 0.48, 0.04, 0.46, 0.02, dk, 0, Y + 0.15, 0); ball(L, 0.03, 0xe0b23a, -0.12, Y + 0.2, -0.24, 1, 1, 0.5); }
  if (hat === 'shades') { for (const s of [-1, 1]) rb(L, 0.16, 0.08, 0.03, 0.03, 0x111318, s * 0.095, Y + 0.035, F - 0.03); rb(L, 0.06, 0.02, 0.02, 0.008, 0x111318, 0, Y + 0.05, F - 0.03); for (const s of [-1, 1]) rb(L, 0.02, 0.025, 0.3, 0.008, 0x111318, s * 0.23, Y + 0.05, -0.07); }
  if (hat === 'headset') { rb(L, 0.06, 0.05, 0.52, 0.02, 0x222222, 0, Y + 0.25, 0, 0, Math.PI / 2, 0); for (const s of [-1, 1]) { ball(L, 0.085, band, s * 0.25, Y + 0.02, 0.01, 0.55, 1, 1); rb(L, 0.04, 0.2, 0.04, 0.018, 0x222222, s * 0.245, Y + 0.15, 0.01); } cap(L, 0.012, 0.16, 0x222222, -0.24, Y - 0.06, -0.12, 0.9); }
  if (hat === 'cowboy') { cyl3(L, 0.42, 0.42, 0.03, 0x7a4e26, 0, Y + 0.19, 0); cyl3(L, 0.2, 0.25, 0.22, 0x8a5a2a, 0, Y + 0.31, 0); cyl3(L, 0.252, 0.252, 0.05, 0x3a2414, 0, Y + 0.23, 0); ball(L, 0.21, 0x8a5a2a, 0, Y + 0.42, 0, 1, 0.25, 1.1); }
  if (hat === 'pirate') { ball(L, 0.3, 0x1c1c24, 0, Y + 0.26, 0, 1.15, 0.42, 1.1); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; rb(L, 0.3, 0.12, 0.06, 0.03, 0x1c1c24, Math.sin(a) * 0.2, Y + 0.3, Math.cos(a) * 0.2, 0.25, a, 0); } det(() => { ball(L, 0.045, 0xf2efe6, 0, Y + 0.33, -0.27, 1, 1, 0.5); rb(L, 0.07, 0.015, 0.01, 0.005, 0xf2efe6, 0, Y + 0.28, -0.275, 0, 0, 0.6); }); }
  if (hat === 'tophat') { cyl3(L, 0.34, 0.34, 0.025, 0x16161a, 0, Y + 0.2, 0); cyl3(L, 0.2, 0.2, 0.36, 0x1c1c22, 0, Y + 0.39, 0); cyl3(L, 0.205, 0.205, 0.06, 0xb8322b, 0, Y + 0.25, 0); }
  if (hat === 'party') { cyl3(L, 0.006, 0.17, 0.38, 0xff4fa0, 0, Y + 0.42, 0); torus(L, 0.12, 0.018, 0x46d8ff, 0, Y + 0.33, 0, Math.PI / 2); torus(L, 0.07, 0.014, 0xffd24a, 0, Y + 0.45, 0, Math.PI / 2); ball(L, 0.05, 0xffd24a, 0, Y + 0.62, 0); }
  if (hat === 'viking') { ball(L, 0.258, 0x9aa0a8, 0, Y + 0.13, 0, 1, 0.72, 1); torus(L, 0.24, 0.025, 0x7a6a4a, 0, Y + 0.12, 0, Math.PI / 2); for (const sd of [-1, 1]) { cap(L, 0.045, 0.14, 0xf2ead6, sd * 0.3, Y + 0.28, 0, 0, 0, -sd * 0.7); ball(L, 0.035, 0xf2ead6, sd * 0.38, Y + 0.38, 0); } }
  if (hat === 'chef') { cyl3(L, 0.235, 0.235, 0.14, 0xffffff, 0, Y + 0.26, 0); ball(L, 0.27, 0xfafafa, 0, Y + 0.44, 0, 1, 0.62, 1); }
  if (hat === 'astro') { ball(L, 0.33, 0xf2f4f6, 0, Y + 0.02, 0.02, 1, 1.02, 1); rb(L, 0.38, 0.24, 0.08, 0.08, 0x1d3a6a, 0, Y + 0.02, -0.29); det(() => rb(L, 0.1, 0.05, 0.02, 0.02, 0x8fd0ff, -0.09, Y + 0.08, -0.33)); torus(L, 0.24, 0.05, 0xff8a2a, 0, -0.12, 0.02, Math.PI / 2); }
  if (hat === 'antenna') { rb(L, 0.48, 0.07, 0.47, 0.03, 0x6a7686, 0, Y + 0.16, 0); cap(L, 0.015, 0.2, 0x8a96a6, 0, Y + 0.34, 0); ball(L, 0.05, 0xff3a3a, 0, Y + 0.47, 0); for (const sd of [-1, 1]) ball(L, 0.06, 0x46d8ff, sd * 0.25, Y + 0.05, 0, 0.6, 1, 1); }
  if (hat === 'halo') { torus(L, 0.19, 0.028, 0xffd75a, 0, Y + 0.46, 0, Math.PI / 2); }
  return mergedO(L);
}

// Coupes de cheveux. covered : un chapeau couvre le haut ; backOnly : seulement ce qui dépasse derrière.
function hairGeo(L, hs, c, covered, Y, F, backOnly) {
  const top = !covered && !backOnly, dk = shade(c, 0.82);
  const nape = () => { rb(L, 0.46, covered ? 0.14 : 0.22, 0.1, 0.045, c, 0, Y + (covered ? 0.0 : 0.04), 0.185); for (const s of [-1, 1]) rb(L, 0.04, 0.12, 0.12, 0.018, c, s * 0.228, Y + 0.06, 0.06); };
  const crown = () => ball(L, 0.255, c, 0, Y + 0.1, 0.02, 1, 0.68, 1);
  if (hs === 'rase') {
    if (!backOnly) { if (!covered) ball(L, 0.243, shade(c, 0.95), 0, Y + 0.075, 0.015, 1, 0.66, 1); rb(L, 0.46, 0.18, 0.06, 0.045, shade(c, 0.95), 0, Y + 0.02, 0.2); }
    return;
  }
  if (hs === 'court') {
    if (backOnly) return;
    if (top) { crown(); for (const [x, r] of [[-0.12, 0.25], [0.0, -0.1], [0.12, -0.3]]) rb(L, 0.16, 0.08, 0.08, 0.035, c, x, Y + 0.19, F + 0.04, 0.4, 0, r); }
    nape(); return;
  }
  if (hs === 'pics') {
    if (backOnly) return;
    if (top) { crown(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, x = Math.sin(a) * 0.13, z = Math.cos(a) * 0.12; cyl3(L, 0.004, 0.06, 0.16, c, x, Y + 0.27, z, z * 2.2, 0, -x * 2.2, 6); } cyl3(L, 0.004, 0.07, 0.2, c, 0, Y + 0.32, 0, 0, 0, 0, 6); for (const x of [-0.1, 0.02, 0.12]) cyl3(L, 0.004, 0.05, 0.13, c, x, Y + 0.2, F + 0.05, -1.1, 0, 0, 6); }
    nape(); return;
  }
  if (hs === 'meche') {
    if (backOnly) return;
    if (top) { crown(); ball(L, 0.17, c, -0.08, Y + 0.2, F + 0.08, 1.4, 0.5, 0.9, 0.3, 0, 0.35); rb(L, 0.2, 0.12, 0.08, 0.04, c, -0.12, Y + 0.13, F + 0.03, 0.2, 0, 0.5); }
    nape(); return;
  }
  if (hs === 'afro') {
    if (backOnly) return;
    if (top) ball(L, 0.33, c, 0, Y + 0.19, 0.07, 1.02, 0.8, 0.98); else nape();
    for (const s of [-1, 1]) ball(L, 0.12, c, s * 0.22, Y + 0.03, 0.08, 0.6, 1, 1);
    return;
  }
  // Longs, queue, chignon, tresses : calotte + frange, puis ce qui descend derrière
  if (!backOnly) {
    if (top) { crown(); for (const [x, r] of [[-0.13, 0.5], [0.13, -0.5]]) rb(L, 0.2, 0.08, 0.08, 0.035, c, x, Y + 0.17, F + 0.05, 0.35, 0, r); }
    else rb(L, 0.46, 0.14, 0.1, 0.045, c, 0, Y, 0.185);
  }
  if (hs === 'long') {
    ball(L, 0.25, c, 0, Y - 0.1, 0.16, 0.96, 1.45, 0.5); ball(L, 0.2, dk, 0, Y - 0.3, 0.19, 0.95, 0.5, 0.4);
    if (!backOnly) for (const s of [-1, 1]) { ball(L, 0.1, c, s * 0.225, Y - 0.07, 0.02, 0.45, 2.1, 1.1); ball(L, 0.06, dk, s * 0.225, Y - 0.27, 0.0, 0.6, 0.8, 1); }
  } else if (hs === 'queue') {
    if (!backOnly) for (const s of [-1, 1]) rb(L, 0.04, 0.12, 0.12, 0.018, c, s * 0.228, Y + 0.06, 0.06);
    ball(L, 0.045, dk, 0, Y + 0.14, 0.245); ball(L, 0.075, c, 0, Y + 0.08, 0.29); cap(L, 0.06, 0.26, c, 0, Y - 0.08, 0.32, -0.3); ball(L, 0.05, dk, 0, Y - 0.25, 0.36);
  } else if (hs === 'chignon') {
    if (!backOnly) { for (const s of [-1, 1]) rb(L, 0.04, 0.12, 0.12, 0.018, c, s * 0.228, Y + 0.06, 0.06); ball(L, 0.12, c, 0, Y + (covered ? 0.14 : 0.3), 0.1, 1, 0.9, 1); torus(L, 0.09, 0.02, dk, 0, Y + (covered ? 0.1 : 0.25), 0.1, Math.PI / 2); }
  } else if (hs === 'tresses') {
    for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) ball(L, 0.045 - i * 0.003, i % 2 ? dk : c, s * 0.2, Y - 0.04 - i * 0.075, 0.13 + i * 0.012); ball(L, 0.025, 0xd8323a, s * 0.2, Y - 0.42, 0.19); }
    if (!backOnly) rb(L, 0.46, 0.2, 0.1, 0.045, c, 0, Y + 0.04, 0.185);
  }
}

// Torse : buste en V (large aux épaules), tee-shirt, gilet tactique, poches, sangles, ceinture. Origine = bassin.
function torsoGeo(shirt, vest, pants) {
  const L = [], pk = shade(vest, 0.78), st = shade(vest, 0.6);
  rb(L, 0.48, 0.26, 0.28, 0.1, shirt, 0, 0.2, 0);          // ventre
  rb(L, 0.6, 0.32, 0.32, 0.12, shirt, 0, 0.44, 0);         // poitrine
  for (const s of [-1, 1]) ball(L, 0.085, shirt, s * 0.3, 0.53, 0, 1, 0.9, 1); // épaules
  rb(L, 0.24, 0.07, 0.24, 0.03, shade(shirt, 0.85), 0, 0.6, 0.0); // col
  rb(L, 0.6, 0.34, 0.37, 0.09, vest, 0, 0.38, 0);          // gilet
  for (const s of [-1, 1]) rb(L, 0.1, 0.05, 0.38, 0.02, st, s * 0.16, 0.56, 0);
  for (const x of [-0.17, 0, 0.17]) { rb(L, 0.14, 0.13, 0.06, 0.03, pk, x, 0.29, -0.195); rb(L, 0.14, 0.03, 0.065, 0.012, st, x, 0.35, -0.197); }
  rb(L, 0.16, 0.05, 0.03, 0.012, 0x1a1a1a, 0.12, 0.47, -0.19);
  rb(L, 0.4, 0.26, 0.12, 0.05, pk, 0, 0.38, 0.22);         // sac
  rb(L, 0.56, 0.075, 0.33, 0.03, 0x2a2622, 0, 0.06, 0);    // ceinture
  rb(L, 0.08, 0.055, 0.02, 0.01, 0xc8b070, 0, 0.06, -0.17);
  rb(L, 0.5, 0.18, 0.3, 0.08, pants, 0, -0.03, 0);         // bassin
  return mergedO(L);
}
// Membres arrondis : gélule de l'articulation vers -Y (len), extras ajoutés par la fonction donnée
function limbGeo(len, r, col, extra) { const L = []; cap(L, r, len, col, 0, -len / 2, 0); if (extra) extra(L); return mergedO(L); }
// Main gantée (gant mitaine) : paume, doigts repliés qui dépassent, pouce. s = côté (-1 gauche, 1 droite). Fin du membre en y = -len.
function handParts(L, len, s, glove, skin) {
  const y = -len - 0.035;
  rb(L, 0.1, 0.1, 0.07, 0.03, glove, 0, y, 0.0);
  rb(L, 0.096, 0.06, 0.06, 0.026, skin, 0, y - 0.06, 0.025, 0.5, 0, 0); // doigts repliés
  det(() => { for (let i = 0; i < 3; i++) rb(L, 0.004, 0.05, 0.062, 0.002, shade(skin, 0.75), -0.024 + i * 0.024, y - 0.06, 0.026, 0.5, 0, 0); rb(L, 0.1, 0.02, 0.03, 0.01, shade(glove, 1.5), 0, y + 0.02, -0.03); });
  cap(L, 0.02, 0.035, skin, -s * 0.055, y - 0.02, 0.03, 0.7, 0, -s * 0.4); // pouce
}
// Ombrage façon dessin animé (3 tons) et contour noir (coque inversée, gonflée le long des normales)
let RAMP = null, OUTLINE = null;
function toonRamp() {
  if (RAMP) return RAMP;
  RAMP = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter; RAMP.needsUpdate = true; return RAMP;
}
function outlineMat() {
  if (OUTLINE) return OUTLINE;
  OUTLINE = new THREE.MeshBasicMaterial({ color: 0x14161c, side: THREE.BackSide });
  OUTLINE.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.009;'); };
  return OUTLINE;
}
let BLOB = null;
function blobTex() {
  if (BLOB) return BLOB;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.6, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); BLOB = new THREE.CanvasTexture(c); return BLOB;
}

// Tenue de l'arme selon son type : position dans le groupe de visée, échelle.
const HOLD = { pistol: [0.05, -0.02, -0.5], revolver: [0.05, -0.02, -0.5], knife: [0.22, -0.2, -0.38], def: [0.15, -0.08, -0.34] };
const ARM1 = 0.32, ARM2 = 0.33, LEG1 = 0.37, LEG2 = 0.37, ANKLE = 0.1;
const V = () => new THREE.Vector3();

// look = { shirt, pants, band, hat, vest } (tenue), camo = couleur de l'arme.
// opts.preview : sans nom ni barre de vie (menu).
export class Character {
  constructor(scene, name, team, look, camo, opts = {}) {
    this.scene = scene; this.camo = camo;
    const Lk = look || { shirt: teamColor('n'), pants: 0x2b2f3a, band: teamColor('n') };
    const h = hashName(name || 'x'), ap = parseAp(Lk.ap);
    const skinC = ap ? AP_SKIN[ap.sk][1] : SKIN_TONES[h % SKIN_TONES.length], hairC = ap ? AP_HAIR[ap.hc][1] : HAIR[(h >> 5) % HAIR.length];
    const shirtC = team === 'r' || team === 'b' ? teamColor(team) : Lk.shirt, vestC = Lk.vest || 0x3b4030, glove = 0x1f2125;
    this.mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp() });
    const outl = opts.outline !== false;
    const M = g => { const m = new THREE.Mesh(g, this.mat); m.castShadow = false; if (outl) { const o = new THREE.Mesh(g.userData.outline || g, outlineMat()); o.castShadow = false; o.userData.outline = true; m.add(o); } return m; };
    this.root = new THREE.Group(); this.root.rotation.order = 'YXZ';
    this.pelvis = new THREE.Group(); this.root.add(this.pelvis);
    const fem = !!ap && ap.sx === 'f', tg = torsoGeo(shirtC, vestC, Lk.pants);
    if (fem) { tg.scale(0.9, 1, 0.94); if (tg.userData.outline && tg.userData.outline !== tg) tg.userData.outline.scale(0.9, 1, 0.94); }
    this.torso = M(tg); this.pelvis.add(this.torso);
    this.head = M(headGeo(Lk, skinC, hairC, ap)); this.head.position.set(0, 0.62, 0); this.torso.add(this.head);
    this.aim = new THREE.Group(); this.aim.position.set(0, 0.5, 0); this.torso.add(this.aim);
    this.gunHolder = new THREE.Group(); this.aim.add(this.gunHolder);
    // Bras : manche, avant-bras, main gantée avec doigts (bouts nus)
    const cuff = shade(shirtC, 0.8);
    this.arms = [-1, 1].map(s => {
      const up = M(limbGeo(ARM1, 0.078, shirtC, L => { cap(L, 0.088, 0.05, shirtC, 0, -0.02, 0); rb(L, 0.13, 0.07, 0.13, 0.03, vestC, s * 0.02, -0.12, 0); }));
      const lo = M(limbGeo(ARM2 - 0.04, 0.066, skinC, L => { cap(L, 0.076, 0.03, cuff, 0, -0.03, 0); cap(L, 0.072, 0.03, glove, 0, -ARM2 + 0.05, 0); handParts(L, ARM2, s, glove, skinC); }));
      this.torso.add(up, lo);
      return { s, up, lo, sh: new THREE.Vector3(s * (fem ? 0.29 : 0.32), 0.52, 0), el: V(), hand: V(), tgt: V() };
    });
    // Jambes : cuisse, tibia + genouillère, chaussure arrondie
    const pd = shade(Lk.pants, 0.78);
    this.legs = [-1, 1].map(s => {
      const up = M(limbGeo(LEG1, 0.105, Lk.pants, L => { rb(L, 0.06, 0.12, 0.13, 0.025, pd, s * 0.1, -0.2, 0); }));
      const lo = M(limbGeo(LEG2, 0.092, Lk.pants, L => { rb(L, 0.16, 0.13, 0.07, 0.03, 0x24262b, 0, -0.04, 0.085); cap(L, 0.1, 0.04, pd, 0, -LEG2 + 0.04, 0); }));
      const boot = M((() => { const L = []; rb(L, 0.2, 0.14, 0.3, 0.06, 0x2a2420, 0, -0.03, -0.04); rb(L, 0.215, 0.045, 0.33, 0.02, 0x121212, 0, -0.095, -0.04); rb(L, 0.18, 0.05, 0.08, 0.025, 0x3a322a, 0, 0.0, -0.17); return merged(L); })());
      this.root.add(up, lo, boot);
      return { s, up, lo, boot, hip: V(), knee: V(), foot: V(), tgt: V() };
    });
    this.preview = !!opts.preview;
    if (!this.preview) {
      this.tag = nameSprite(name, team === 'r' ? '#ffb3ab' : team === 'b' ? '#b5d0ff' : '#ffffff'); this.tag.position.y = 2.3; this.root.add(this.tag);
      this.hpBg = barSprite(0x0d0f14, 0.98, 0.13, 2); this.hpFg = barSprite(0x5ee07a, 0.9, 0.07, 3); this.hpLag = barSprite(0xffffff, 0.9, 0.07, 2.5);
      for (const b of [this.hpBg, this.hpLag, this.hpFg]) { b.position.y = 2.04; this.root.add(b); }
    }
    // Ombre douce sous les pieds (quand les personnages ne projettent pas de vraie ombre)
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.blob.rotation.x = -Math.PI / 2; scene.add(this.blob);
    this.hpShown = 100; this.hpLagV = 100; this.hpCol = 0;
    this.deadT = -1; this.wasAlive = null; this.groundY = null;
    this.weapon = null; this.phase = 0; this.cr = 0; this.root.scale.setScalar(PSCALE);
    this.prev = null; this.vel = V(); this.air = 0; this.t = Math.random() * 10; this.kick = 0;
    this.flashT = 0; this.em = 0; this.shadowOn = false;
    scene.add(this.root);
  }
  setWeapon(id) {
    if (this.weapon === id) return; this.weapon = id;
    if (this.gun) { this.gunHolder.remove(this.gun); }
    if (!GUN3_MAT) GUN3_MAT = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x333333 });
    const G = gun3(id, this.camo);
    this.gun = new THREE.Mesh(G.geo, GUN3_MAT); this.gun.castShadow = this.shadowOn; this.gunMarks = G.marks;
    const hp = HOLD[kindOf(id)] || HOLD.def; this.gun.position.set(...hp); this.gun.scale.setScalar(1.2); this.gunHolder.add(this.gun);
    if (!this.muz) this.muz = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex(), color: 0xffe0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.muz.scale.setScalar(0.35); this.muz.visible = false;
    const tip = G.marks.tip; if (tip) { this.muz.position.copy(tip).add(new THREE.Vector3(0, 0, -0.05)); this.gun.add(this.muz); }
  }
  // Il tire : petite flamme au bout du canon et léger recul
  fired() { if (this.muz) { this.muz.visible = true; this.muz.material.rotation = Math.random() * 6; this.muzT = 0.05; } this.kick = 1; }
  hitFlash() { this.flashT = 0.12; }
  muzzlePos() { if (!this.muz || !this.muz.parent || !this.root.visible) return null; const v = new THREE.Vector3(); this.muz.getWorldPosition(v); return [v.x, v.y, v.z]; }
  setShadow(on) { this.shadowOn = on; this.root.traverse(o => { if (o.isMesh && !o.userData.outline) o.castShadow = on; }); this.blob.visible = !on; }
  // Barre de vie : la partie blanche montre les dégâts qui viennent d'être pris.
  setHp(hp, dt) {
    if (this.preview) return;
    hp = Math.max(0, Math.min(100, hp));
    this.hpShown += (hp - this.hpShown) * Math.min(1, dt * 20);
    this.hpLagV = hp > this.hpLagV ? hp : this.hpLagV + (hp - this.hpLagV) * Math.min(1, dt * 3);
    const put = (s, v) => { const k = Math.max(0.002, v / 100); s.scale.x = 0.9 * k; s.center.set(0.5 / k, 0.5); s.visible = v > 0.5 && !!this.wasAlive; };
    put(this.hpFg, this.hpShown); put(this.hpLag, this.hpLagV);
    const col = hp > 60 ? 0x5ee07a : hp > 30 ? 0xffcc33 : 0xff5a4e;
    if (col !== this.hpCol) { this.hpCol = col; this.hpFg.material.color.setHex(col); }
  }
  update(p, yaw, pitch, speed, dt, alive, crouch = 0, prot = false, reloading = false) {
    this.t += dt;
    if (this.muzT > 0) { this.muzT -= dt; if (this.muzT <= 0 && this.muz) this.muz.visible = false; }
    this.kick = Math.max(0, this.kick - dt * 10);
    // Vitesse réelle (pour savoir dans quel sens il marche)
    if (this.prev && dt > 0) {
      const vx = (p[0] - this.prev[0]) / dt, vy = (p[1] - this.prev[1]) / dt, vz = (p[2] - this.prev[2]) / dt;
      if (Math.hypot(vx, vy, vz) < 30) { const k = Math.min(1, dt * 12); this.vel.x += (vx - this.vel.x) * k; this.vel.y += (vy - this.vel.y) * k; this.vel.z += (vz - this.vel.z) * k; }
      else this.vel.set(0, 0, 0);
    }
    this.prev = [p[0], p[1], p[2]];
    // Mort : le corps tombe en arrière, reste au sol, puis s'enfonce et disparaît.
    if (this.wasAlive === null && !alive) this.deadT = 99;
    if (this.wasAlive && !alive) { this.deadT = 0; this.fallSide = (Math.random() - 0.5) * 0.5; }
    if (alive) this.deadT = -1;
    this.wasAlive = alive;
    let fall = 0, sink = 0;
    if (!alive) { this.deadT += dt; fall = ease(this.deadT / 0.45); sink = Math.max(0, this.deadT - 2.3) * 0.55; speed = 0; crouch = 0; prot = false; reloading = false; }
    this.root.visible = alive || this.deadT < 3;
    if (!this.preview) { for (const b of [this.tag, this.hpBg, this.hpFg, this.hpLag]) b.visible = b.visible && alive; if (alive) this.tag.visible = this.hpBg.visible = true; }
    // Touché : flash ; protégé : lueur
    this.flashT = Math.max(0, this.flashT - dt);
    const e = this.flashT > 0 ? 1 : prot ? 0.35 + 0.2 * Math.sin(performance.now() / 70) : 0;
    if (Math.abs(e - this.em) > 0.02 || (e === 0 && this.em !== 0)) { this.em = e; this.mat.emissive.setRGB(e * 0.9, this.flashT > 0 ? e * 0.25 : e * 0.8, this.flashT > 0 ? e * 0.2 : e * 0.6); }
    this.cr += ((crouch ? 1 : 0) - this.cr) * Math.min(1, dt * 14);
    const c = this.cr;
    this.root.position.set(p[0], p[1] - sink, p[2]); this.root.rotation.set(fall * 1.5, yaw, fall * (this.fallSide || 0));
    // Ombre douce
    const gy = this.groundY != null ? this.groundY : p[1], hgt = Math.max(0, p[1] - gy);
    this.blob.visible = !this.shadowOn && this.root.visible && hgt < 4; this.blob.position.set(p[0], gy + 0.03, p[2]);
    this.blob.scale.setScalar(PSCALE * (1 - Math.min(0.6, hgt * 0.2)) * (alive ? 1 : 1.4)); this.blob.material.opacity = alive ? 1 - Math.min(0.7, hgt * 0.25) : Math.max(0, 1 - this.deadT / 3);
    // Déplacement dans le repère du personnage
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    const lx = this.vel.x * cy - this.vel.z * sy, lz = this.vel.x * sy + this.vel.z * cy, sp = Math.hypot(lx, lz);
    this.air = alive && Math.abs(this.vel.y) > 1.2 ? Math.min(1, this.air + dt * 8) : Math.max(0, this.air - dt * 8);
    const run = Math.min(1, (alive ? speed : 0) / 6);
    // Émote : seulement debout, sans courir
    const emo = alive && this.emote && sp < 1.2 && this.air < 0.3 ? this.emote : null;
    if (emo !== this.emoOn) { this.emoOn = emo; this.emoT = 0; }
    this.emoT = emo ? (this.emoT || 0) + dt : 0;
    const et = this.emoT;
    if (this.gun) this.gun.visible = !emo;
    // Bassin et buste
    const hipY = 0.78 - 0.48 * c - 0.03 * run * Math.abs(Math.sin(this.phase * 2)) + 0.012 * Math.sin(this.t * 2) * (1 - run);
    let hop = 0, twist = 0, lean = 0, side = 0;
    if (emo === 'danse') { hop = Math.abs(Math.sin(et * 5.5)) * 0.07; twist = Math.sin(et * 2.75) * 0.45; side = Math.sin(et * 5.5) * 0.08; }
    if (emo === 'victoire') { hop = Math.max(0, Math.sin(et * 6)) * 0.22; lean = -0.12; }
    if (emo === 'bravo') { hop = Math.abs(Math.sin(et * 7)) * 0.02; lean = 0.08; }
    if (emo === 'dab') { lean = 0.25; side = -0.18; }
    if (emo === 'salut') { side = 0.05 * Math.sin(et * 3); }
    this.pelvis.position.y = hipY + hop;
    this.torso.rotation.set(-0.08 * run * (lz < 0 ? 1 : -0.5) - 0.15 * c + lean, twist, -0.04 * (sp > 0.5 ? lx / sp : 0) * run + side);
    const pc = Math.max(-1.3, Math.min(1.3, pitch));
    this.aim.rotation.x = pc * 0.9 - this.torso.rotation.x + 0.06 * this.kick;
    this.head.rotation.x = Math.max(-0.6, Math.min(0.6, pc * 0.5)) - this.torso.rotation.x * 0.5;
    this.head.rotation.y = emo === 'dab' ? 0.5 : emo === 'danse' ? -twist * 0.6 : 0;
    if (emo === 'dab') this.head.rotation.x = 0.5;
    if (emo === 'victoire') this.head.rotation.x = -0.3;
    this.gunHolder.position.z = 0.03 * this.kick;
    // Jambes : pas de marche dans le sens du mouvement, un genou à terre accroupi, jambes repliées en l'air
    this.phase += dt * Math.min(speed, 9) * 1.55;
    const mx = sp > 0.3 ? lx / sp : 0, mz = sp > 0.3 ? lz / sp : -1;
    const stride = Math.min(0.34, speed * 0.05) * (1 - c * 0.6), lift = Math.min(0.2, speed * 0.035);
    for (const L of this.legs) {
      const ph = this.phase + (L.s > 0 ? Math.PI : 0), sw = Math.sin(ph), up = Math.max(0, Math.cos(ph));
      L.hip.set(L.s * 0.13, hipY - 0.02, 0);
      L.tgt.set(L.s * (0.14 + 0.03 * c) + mx * sw * stride, ANKLE + up * lift, mz * sw * stride);
      if (c > 0.01) { const kz = L.s < 0 ? -0.2 : 0.26; L.tgt.z += kz * c; L.tgt.y = ANKLE + (L.s > 0 ? 0.02 : 0) * c + up * lift * (1 - c); }
      if (this.air > 0) { L.tgt.y += this.air * (L.s < 0 ? 0.32 : 0.16); L.tgt.z += this.air * (L.s < 0 ? -0.12 : 0.08); }
      ik2(L.hip, L.tgt, LEG1, LEG2, _pl.set(0, 0.1 * c, -1), L.knee, L.foot);
      placeBone(L.up, L.hip, L.knee, _fw); placeBone(L.lo, L.knee, L.foot, _fw);
      L.boot.position.copy(L.foot); L.boot.rotation.set(L.s > 0 && c > 0.5 ? 0.9 * c : 0, 0, 0);
    }
    // Recharge : arme penchée, main gauche au chargeur puis à la ceinture
    this.rlT = reloading && alive ? (this.rlT || 0) + dt : 0;
    const rk = this.rlT ? Math.min(1, this.rlT * 6) : 0;
    this.gunHolder.rotation.set(0.25 * rk, 0, -0.5 * rk);
    // Bras : les mains vont sur l'arme
    this.root.updateMatrixWorld(true);
    const mk = this.gunMarks || {};
    for (const A of this.arms) {
      const m = A.s > 0 ? mk.hR : mk.hL;
      if (!alive) A.tgt.set(A.sh.x + A.s * 0.1, A.sh.y - 0.62, A.sh.z - 0.1);
      else if (emo) emoteArm(emo, et, A);
      else if (m && !(A.s < 0 && rk > 0)) { A.tgt.copy(m); this.gun.localToWorld(A.tgt); this.torso.worldToLocal(A.tgt); }
      else if (A.s < 0 && rk > 0) {
        const k = 0.5 + 0.5 * Math.cos(this.rlT * 5);
        const g = (mk.mag ? mk.mag.clone() : new THREE.Vector3(0, -0.1, -0.1)); this.gun.localToWorld(g); this.torso.worldToLocal(g);
        A.tgt.set(-0.18, 0.12, -0.2).lerp(g, k);
      } else A.tgt.set(A.sh.x + A.s * 0.06, A.sh.y - 0.6, A.sh.z - 0.08);
      // L'épaule gauche avance un peu pour tenir le canon (buste tourné)
      const sh = _sh.copy(A.sh); if (A.s < 0 && alive) { sh.z -= 0.1; sh.x += 0.03; }
      ik2(sh, A.tgt, ARM1, ARM2, _pa.set(A.s * 0.9, -0.7, 0.3), A.el, A.hand);
      placeBone(A.up, sh, A.el, _fw); placeBone(A.lo, A.el, A.hand, _fw);
    }
  }
  dispose(scene) {
    scene.remove(this.root); scene.remove(this.blob);
    this.blob.geometry.dispose(); this.blob.material.dispose();
    this.root.traverse(o => {
      if (o === this.gun || o.isSprite && o === this.muz) return;
      if (o.userData.outline) return;
      if (o.geometry && !o.isSprite) { if (o.geometry.userData.outline) o.geometry.userData.outline.dispose(); o.geometry.dispose(); }
      if (o.material && o.material !== this.mat) { if (o.material.map && o.material.map !== FLASH_TEX) o.material.map.dispose(); o.material.dispose(); }
    });
    this.mat.dispose(); if (this.muz) this.muz.material.dispose();
  }
}
// Position des mains pendant une émote (repère du buste). s = 1 main droite, -1 main gauche.
function emoteArm(e, t, A) {
  const s = A.s, T = A.tgt, sh = A.sh;
  if (e === 'salut') { if (s > 0) T.set(0.5 + 0.12 * Math.sin(t * 9), 1.12, -0.06); else T.set(sh.x - 0.04, sh.y - 0.6, -0.06); }
  else if (e === 'danse') { const u = Math.sin(t * 5.5 + (s > 0 ? 0 : Math.PI)); T.set(s * (0.42 + 0.08 * u), 0.62 + 0.42 * u, -0.22); }
  else if (e === 'bravo') { const k = Math.abs(Math.sin(t * 9)); T.set(s * (0.035 + 0.12 * k), 0.5, -0.42); }
  else if (e === 'victoire') { const k = Math.max(0, Math.sin(t * 6)); T.set(s * (0.34 + 0.06 * k), 1.12 + 0.06 * k, -0.08); }
  else if (e === 'dab') { if (s > 0) T.set(0.85, 0.95, -0.18); else T.set(0.12, 0.82, -0.32); }
  else T.set(sh.x + s * 0.06, sh.y - 0.6, sh.z - 0.08);
}
export const EMOTES = [['salut', '👋', 'Salut'], ['danse', '💃', 'Danse'], ['bravo', '👏', 'Bravo'], ['victoire', '🙌', 'Victoire'], ['dab', '😎', 'Dab']];
const _fw = new THREE.Vector3(0, 0, -1), _pl = new THREE.Vector3(), _pa = new THREE.Vector3(), _sh = new THREE.Vector3();

// Arme à la première personne, avec des mains.
export function viewModel(id, camo, sleeveColor = 0x2b2f3a, att = null) {
  const g = new THREE.Group(), gloveM = phong(0x24262a, 25), knuckM = lam(0x3b3e44), sleeve = lam(sleeveColor), cuffM = lam(new THREE.Color(sleeveColor).multiplyScalar(0.7).getHex()), skinM = lam(0xd9a882);
  const gun = gunMesh(id, camo, att); g.add(gun);
  const real = !!MODELS[id], gunId = id;
  id = kindOf(id);
  // Main en mitaine (doigts repliés qui dépassent, phalanges, pouce) et manche arrondie avec revers
  const RB = (w, h, d, r, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), m); o.position.set(x, y, z); return o; };
  const CAP = (r, len, m, x = 0, y = 0, z = 0, rx = Math.PI / 2, rz = 0) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 10), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); return o; };
  const lineM = lam(0xa87656);
  const hand = (x, y, z, left) => {
    const h = new THREE.Group(); h.position.set(x, y, z); const sd = left ? 1 : -1;
    h.add(RB(0.092, 0.092, 0.12, 0.03, gloveM), RB(0.094, 0.028, 0.07, 0.012, knuckM, 0, 0.038, -0.015));
    h.add(RB(0.088, 0.05, 0.05, 0.02, skinM, 0, -0.035, -0.068));
    for (let i = 0; i < 3; i++) h.add(box(0.003, 0.046, 0.052, lineM, -0.022 + i * 0.022, -0.035, -0.068));
    h.add(CAP(0.019, 0.045, gloveM, sd * 0.05, 0.012, -0.035), CAP(0.017, 0.01, skinM, sd * 0.05, 0.012, -0.075));
    return h;
  };
  const watch = lam(0x16181c), face = phong(0x3fa7d6, 90);
  const arm = (x, y, z, rx = 0, w) => {
    const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.x = rx;
    a.add(CAP(0.058, 0.3, sleeve), new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.07, 14), cuffM), new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.06, 12), skinM));
    a.children[1].rotation.x = a.children[2].rotation.x = Math.PI / 2; a.children[1].position.z = -0.17; a.children[2].position.z = -0.215;
    if (w) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 12), watch); b.rotation.x = Math.PI / 2; b.position.z = -0.225; a.add(b, RB(0.035, 0.012, 0.035, 0.005, face, 0, 0.05, -0.225)); }
    return a;
  };
  const handR = hand(0.02, -0.12, 0.05, false); g.add(handR);
  const armR = arm(0.05, -0.16, 0.3); g.add(armR);
  if (id !== 'knife' && id !== 'pistol' && id !== 'revolver') { const hLm = gun.getObjectByName('hL'), hz = hLm && real ? hLm.position.z : ({ sniper: -0.33, lmg: -0.42, rifle: -0.34, smg: -0.29 }[id] || -0.3); g.add(hand(-0.02, -0.075, hz, true)); g.add(arm(-0.12, -0.13, hz + 0.22, 0, true)); }
  else if (id === 'pistol' || id === 'revolver') { g.add(hand(-0.045, -0.11, 0.035, true)); g.add(arm(-0.11, -0.17, 0.3, 0.05, true)); }
  // Flamme de bouche : une étoile face à nous et deux plans en croix le long du canon
  const fm = new THREE.MeshBasicMaterial({ map: flashTex(), color: 0xffd9a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const flash = new THREE.Group(), big = { shotgun: 1.4, sniper: 1.5, lmg: 1.2, revolver: 1.2, smg: 0.8, pistol: 0.75 }[id] || 1;
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.2 * big, 0.2 * big), fm), f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.09 * big, 0.3 * big), fm), f3 = f2.clone();
  f2.rotation.x = Math.PI / 2; f2.position.z = -0.12 * big; f3.rotation.set(Math.PI / 2, Math.PI / 2, 0); f3.position.z = -0.12 * big; flash.add(f1, f2, f3);
  const tipM = gun.getObjectByName('tip');
  if (tipM) flash.position.copy(tipM.position).add(new THREE.Vector3(0, 0, -0.02)); flash.visible = false; g.add(flash);
  g.userData.flash = flash;
  // Recharge : la main gauche (et un bout de manche) qui va chercher le chargeur
  const lh = g.children.filter(o => o !== gun && o !== handR && o !== armR && o !== flash);
  const rh = new THREE.Group(); rh.add(hand(0, 0, 0, true), arm(-0.05, -0.06, 0.24, 0.35));
  rh.visible = false; g.add(rh);
  const shell = box(0.035, 0.035, 0.08, lam(0xc0392b), 0, 0.05, 0); shell.visible = false; rh.add(shell);
  const mag = gun.getObjectByName('mag'), pump = gun.getObjectByName('pump'), bolt = gun.getObjectByName('bolt');
  const sight = gun.getObjectByName('sight'), eye = gun.getObjectByName('eye'), optic = gun.getObjectByName('optic');
  Object.assign(g.userData, { lh, rh, shell, mag, pump, bolt, port: gun.getObjectByName('port'), sight: sight ? (eye ? new THREE.Vector3(sight.position.x, sight.position.y, optic && att && att.o && !(WEAPONS[gunId] || {}).zoom ? optic.position.z + 0.25 - 0.46 : eye.position.z) : sight.position.clone()) : null, magRest: mag ? mag.position.clone() : null, magRot: mag ? mag.rotation.x : 0, pumpRest: pump ? pump.position.clone() : null, boltRest: bolt ? bolt.position.clone() : null });
  return g;
}

// Pose de l'arme en main pendant la recharge (p de 0 à 1). Renvoie le décalage de l'arme.
// Chargeur : on penche l'arme, l'ancien chargeur tombe, la main en remet un, on le claque, on arme.
// Fusil à pompe : cartouches une à une puis coup de pompe. Revolver : barillet sorti, rechargé, refermé.
export function poseReload(g, id, p) {
  id = kindOf(id);
  const u = g.userData, R = { x: 0, y: 0, z: 0, rx: 0, rz: 0 };
  if (u.mag) { u.mag.position.copy(u.magRest); u.mag.rotation.set(u.magRot, 0, 0); u.mag.visible = true; }
  if (u.pump) u.pump.position.copy(u.pumpRest);
  u.rh.visible = false; u.shell.visible = false; for (const m of u.lh) m.visible = true;
  if (!(p > 0 && p < 1) || id === 'knife' || !u.rh) return R;
  const tilt = seg(p, 0, 0.14) - seg(p, 0.86, 1);
  R.rz = 0.5 * tilt; R.rx = 0.3 * tilt; R.x = -0.16 * tilt; R.y = 0.08 * tilt;
  for (const m of u.lh) m.visible = false; u.rh.visible = true;
  const H = u.rh.position, M = u.magRest;
  if (id === 'shotgun') {
    const n = 4, q = clamp01((p - 0.14) / 0.64) * n, k = q - Math.floor(q), act = p > 0.14 && p < 0.78;
    const up = act ? Math.sin(k * Math.PI) : 0;
    H.set(0.0, -0.36 + 0.28 * up, -0.08); u.shell.visible = act && k < 0.5;
    const pk = seg(p, 0.8, 0.86) - seg(p, 0.88, 0.95);
    if (u.pump) { u.pump.position.z = u.pumpRest.z + 0.12 * pk; if (p > 0.78) H.set(0, -0.12, u.pump.position.z); }
    R.z += 0.04 * pk;
  } else if (id === 'revolver') {
    const out = seg(p, 0.12, 0.24) - seg(p, 0.74, 0.84);
    if (u.mag) u.mag.position.x = M.x - 0.09 * out;
    const go = seg(p, 0.3, 0.5) - seg(p, 0.62, 0.74);
    H.set(M.x - 0.09 - 0.02, M.y - 0.35 + 0.3 * go, M.z + 0.02); u.shell.visible = go > 0.1 && p < 0.62;
    R.rz += 0.2 * out;
  } else {
    // L'ancien chargeur glisse puis tombe ; le nouveau monte avec la main
    const drop = seg(p, 0.14, 0.34), newUp = seg(p, 0.4, 0.66);
    if (u.mag) {
      if (p < 0.38) { u.mag.position.y = M.y - 0.45 * drop * drop; u.mag.rotation.x = u.magRot + 0.6 * drop; u.mag.visible = drop < 0.9; }
      else u.mag.position.y = M.y - 0.32 * (1 - newUp);
      const mp = u.mag.position;
      if (p < 0.38) H.set(M.x - 0.02, M.y - 0.42 + 0.05 * Math.sin(p * 20), M.z + 0.04);
      else if (p < 0.74) H.set(mp.x - 0.01, mp.y - 0.11, mp.z + 0.02);
      else { const c = seg(p, 0.76, 0.84) - seg(p, 0.86, 0.95); H.set(-0.07, 0.03 + 0.02 * c, (M.z + 0.05) + 0.12 * c); R.z += 0.03 * c; }
    }
    const slap = seg(p, 0.64, 0.68) - seg(p, 0.68, 0.74);
    R.y += 0.035 * slap;
  }
  return R;
}

// Après un tir : la culasse du sniper recule, la pompe du fusil à pompe fait l'aller-retour (c de 0 à 1).
export function poseCycle(g, id, c) {
  id = kindOf(id);
  const u = g.userData, R = { x: 0, y: 0, z: 0, rx: 0, rz: 0 };
  if (u.bolt) { u.bolt.position.copy(u.boltRest); u.bolt.rotation.set(0, 0, 0); }
  if (!(c > 0 && c < 1)) return R;
  if (id === 'sniper' && u.bolt) {
    const lift = seg(c, 0.05, 0.2) - seg(c, 0.8, 0.95), back = seg(c, 0.22, 0.45) - seg(c, 0.55, 0.78);
    u.bolt.rotation.z = 1.1 * lift; u.bolt.position.z = u.boltRest.z + 0.07 * back;
    R.rz = 0.12 * lift; R.x = -0.02 * lift;
  }
  if (id === 'shotgun' && u.pump) {
    const back = seg(c, 0.1, 0.4) - seg(c, 0.5, 0.85);
    u.pump.position.z = u.pumpRest.z + 0.1 * back; R.z = 0.015 * back; R.rx = 0.05 * back;
  }
  return R;
}

// Texture de flamme (étoile lumineuse), faite une seule fois.
let FLASH_TEX = null;
function flashTex() {
  if (FLASH_TEX) return FLASH_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.25, 'rgba(255,210,120,.9)'); gr.addColorStop(1, 'rgba(255,120,20,0)');
  x.fillStyle = gr; x.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 12 : 31; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
  x.fill(); FLASH_TEX = new THREE.CanvasTexture(c); return FLASH_TEX;
}

// Grenade (lancée).
export function nadeMesh() {
  const g = new THREE.Group();
  g.add(box(0.18, 0.22, 0.18, lam(0x3f5a32)), box(0.06, 0.06, 0.06, lam(0x9a9a95), 0, 0.14, 0), box(0.03, 0.03, 0.1, lam(0xe0a92c), 0.05, 0.14, 0));
  return g;
}

/* ---------- Animaux de compagnie ----------
   Petits animaux arrondis qui suivent leur joueur (derrière lui, sur le côté). Face vers -Z, pattes au sol (y = 0). */
function petGeo(kind) {
  const L = [];
  const eyes = (y, z, x = 0.06, r = 0.032) => det(() => { for (const s of [-1, 1]) { ball(L, r, 0x15161a, s * x, y, z, 1, 1.1, 0.6); ball(L, r * 0.35, 0xffffff, s * x - 0.008, y + 0.012, z - 0.014); } });
  const legs4 = (c, w, l, h = 0.14, r = 0.045) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) cap(L, r, h * 0.5, c, sx * w, h * 0.5, sz * l); };
  if (kind === 'chien' || kind === 'renard' || kind === 'chat' || kind === 'panda') {
    const C = { chien: [0xb07a45, 0x7a4e28, 0xf0e0c8], renard: [0xe0772a, 0x2a1c14, 0xfaf2e6], chat: [0x9a9aa2, 0x5a5a62, 0xf2f2ee], panda: [0xf6f6f2, 0x1c1c20, 0xf6f6f2] }[kind];
    const [main, dark, light] = C, small = kind === 'chat' ? 0.85 : 1;
    rb(L, 0.26 * small, 0.22 * small, 0.42 * small, 0.1, main, 0, 0.3 * small, 0.02);
    rb(L, 0.18 * small, 0.12, 0.2, 0.05, light, 0, 0.24 * small, -0.1);
    legs4(kind === 'panda' ? dark : main, 0.085 * small, 0.14 * small, 0.2 * small);
    const hy = 0.47 * small, hz = -0.24 * small;
    rb(L, 0.26 * small, 0.24 * small, 0.24 * small, 0.1, main, 0, hy, hz);
    if (kind === 'chien') { rb(L, 0.12, 0.09, 0.12, 0.04, light, 0, hy - 0.05, hz - 0.15); det(() => ball(L, 0.03, 0x15161a, 0, hy - 0.02, hz - 0.21)); for (const s of [-1, 1]) rb(L, 0.07, 0.16, 0.05, 0.03, dark, s * 0.14, hy - 0.02, hz + 0.02, 0, 0, s * 0.3); cap(L, 0.03, 0.14, main, 0, 0.42, 0.26, 0.8, 0, 0); }
    if (kind === 'renard') { rb(L, 0.1, 0.08, 0.14, 0.035, light, 0, hy - 0.06, hz - 0.15); det(() => ball(L, 0.025, 0x15161a, 0, hy - 0.04, hz - 0.23)); for (const s of [-1, 1]) cyl3(L, 0.002, 0.06, 0.13, main, s * 0.08, hy + 0.16, hz, 0, 0, -s * 0.2, 4); ball(L, 0.1, main, 0, 0.36, 0.38, 0.9, 0.9, 1.8, -0.5); ball(L, 0.06, light, 0, 0.42, 0.52); }
    if (kind === 'chat') { for (const s of [-1, 1]) cyl3(L, 0.002, 0.05, 0.09, main, s * 0.07, hy + 0.13, hz, 0, 0, -s * 0.15, 4); cap(L, 0.025, 0.24, main, 0, 0.44, 0.24, -0.4, 0, 0); det(() => ball(L, 0.018, 0xff9aa8, 0, hy - 0.03, hz - 0.12)); }
    if (kind === 'panda') { for (const s of [-1, 1]) ball(L, 0.055, dark, s * 0.11, hy + 0.12, hz); det(() => { for (const s of [-1, 1]) ball(L, 0.05, dark, s * 0.065, hy + 0.01, hz - 0.11, 1, 1.2, 0.5); ball(L, 0.025, dark, 0, hy - 0.05, hz - 0.13); }); rb(L, 0.27, 0.1, 0.2, 0.04, dark, 0, 0.38, -0.08); }
    eyes(hy + 0.02, hz - 0.122 * small, 0.06 * small, kind === 'panda' ? 0.022 : 0.032);
    return { geo: mergedO(L), fly: 0 };
  }
  if (kind === 'lapin') {
    ball(L, 0.17, 0xf4f2ee, 0, 0.2, 0.03, 1, 1, 1.15); ball(L, 0.13, 0xf4f2ee, 0, 0.38, -0.12);
    for (const s of [-1, 1]) { cap(L, 0.04, 0.16, 0xf4f2ee, s * 0.055, 0.6, -0.1, 0, 0, -s * 0.15); det(() => cap(L, 0.02, 0.12, 0xffb4c4, s * 0.055, 0.6, -0.125, 0, 0, -s * 0.15)); }
    ball(L, 0.06, 0xffffff, 0, 0.25, 0.22); for (const s of [-1, 1]) ball(L, 0.06, 0xe8e4dc, s * 0.09, 0.05, -0.08, 0.8, 0.6, 1.4);
    det(() => ball(L, 0.02, 0xff9aa8, 0, 0.37, -0.245)); eyes(0.41, -0.235, 0.05, 0.026);
    return { geo: mergedO(L), fly: 0, hop: 1 };
  }
  if (kind === 'poussin') {
    ball(L, 0.16, 0xffd84a, 0, 0.18, 0); ball(L, 0.12, 0xffe36a, 0, 0.36, -0.04);
    cyl3(L, 0.002, 0.035, 0.07, 0xff8a2a, 0, 0.35, -0.17, -Math.PI / 2, 0, 0, 6);
    for (const s of [-1, 1]) { ball(L, 0.07, 0xffc83a, s * 0.15, 0.2, 0.02, 0.4, 0.8, 1); rb(L, 0.06, 0.02, 0.08, 0.01, 0xff8a2a, s * 0.06, 0.01, -0.02); }
    ball(L, 0.03, 0xffc83a, 0, 0.49, -0.03, 1, 1.4, 1); eyes(0.39, -0.145, 0.05, 0.022);
    return { geo: mergedO(L), fly: 0, hop: 1 };
  }
  if (kind === 'pingouin') {
    ball(L, 0.18, 0x1c1e26, 0, 0.28, 0, 1, 1.4, 1); ball(L, 0.14, 0xf6f6f2, 0, 0.25, -0.07, 1, 1.4, 0.8);
    cyl3(L, 0.002, 0.03, 0.08, 0xffa22a, 0, 0.44, -0.2, -Math.PI / 2, 0, 0, 6);
    for (const s of [-1, 1]) { ball(L, 0.06, 0x1c1e26, s * 0.18, 0.28, 0, 0.35, 1.3, 0.8, 0, 0, s * 0.3); rb(L, 0.08, 0.025, 0.1, 0.012, 0xffa22a, s * 0.07, 0.012, -0.04); }
    eyes(0.47, -0.15, 0.05, 0.024);
    return { geo: mergedO(L), fly: 0 };
  }
  if (kind === 'dragon') {
    rb(L, 0.24, 0.22, 0.36, 0.1, 0x3fa05a, 0, 0.0, 0.02); rb(L, 0.16, 0.12, 0.24, 0.05, 0xe8d27a, 0, -0.05, -0.02);
    rb(L, 0.24, 0.2, 0.24, 0.09, 0x3fa05a, 0, 0.16, -0.2); rb(L, 0.14, 0.09, 0.12, 0.04, 0x4ab868, 0, 0.12, -0.33);
    for (const s of [-1, 1]) { cyl3(L, 0.002, 0.03, 0.1, 0xf2ead6, s * 0.07, 0.3, -0.16, 0.4, 0, 0, 5); rb(L, 0.34, 0.02, 0.2, 0.01, 0x2e7a44, s * 0.24, 0.1, 0.04, 0, 0, s * 0.35); }
    cap(L, 0.04, 0.24, 0x3fa05a, 0, 0.0, 0.3, Math.PI / 2 + 0.3, 0, 0); cyl3(L, 0.002, 0.05, 0.08, 0xff7a3a, 0, 0.02, 0.48, Math.PI / 2, 0, 0, 4);
    eyes(0.2, -0.322, 0.06, 0.03);
    return { geo: mergedO(L), fly: 0.75 };
  }
  // drone
  rb(L, 0.26, 0.08, 0.26, 0.03, 0x4a5260, 0, 0, 0); rb(L, 0.12, 0.06, 0.12, 0.03, 0x2a2e36, 0, -0.06, -0.04);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { rb(L, 0.2, 0.025, 0.03, 0.01, 0x2a2e36, sx * 0.17, 0.02, sz * 0.17, 0, sx * sz * Math.PI / 4, 0); cyl3(L, 0.09, 0.09, 0.012, 0x8a96a6, sx * 0.24, 0.05, sz * 0.24); }
  det(() => { ball(L, 0.03, 0x46d8ff, 0, -0.06, -0.1, 1, 1, 0.6); ball(L, 0.015, 0xff3a3a, 0, 0.045, 0.12); });
  return { geo: mergedO(L), fly: 1.9 };
}
const PET_GEO = {};
export class Pet {
  constructor(scene, kind) {
    this.scene = scene; this.kind = kind;
    const G = PET_GEO[kind] || (PET_GEO[kind] = petGeo(kind));
    this.fly = G.fly; this.hopper = !!G.hop;
    this.mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp() });
    this.root = new THREE.Group(); this.body = new THREE.Mesh(G.geo, this.mat);
    const o = new THREE.Mesh(G.geo.userData.outline || G.geo, outlineMat()); o.userData.outline = true; this.body.add(o);
    this.root.add(this.body); this.root.scale.setScalar(PSCALE); scene.add(this.root);
    this.p = null; this.yaw = 0; this.t = Math.random() * 10; this.moving = 0;
  }
  setShadow(on) { this.body.castShadow = on; }
  // p = pieds du joueur, yaw = direction du regard
  update(p, yaw, dt, alive) {
    this.t += dt; this.root.visible = alive !== false;
    const side = 0.95 * PSCALE, back = 0.75 * PSCALE, s = Math.sin(yaw), c = Math.cos(yaw);
    const tx = p[0] + c * side + s * back, tz = p[2] - s * side + c * back, ty = p[1];
    if (!this.p || Math.hypot(tx - this.p[0], tz - this.p[2]) > 9 || Math.abs(ty - this.p[1]) > 4) this.p = [tx, ty, tz];
    const dx = tx - this.p[0], dz = tz - this.p[2], d = Math.hypot(dx, dz);
    const sp = Math.min(d, (2 + d * 4) * dt);
    if (d > 0.05) { this.p[0] += dx / d * sp; this.p[2] += dz / d * sp; }
    this.p[1] += (ty - this.p[1]) * Math.min(1, dt * 10);
    this.moving += ((d > 0.25 ? 1 : 0) - this.moving) * Math.min(1, dt * 8);
    const want = d > 0.25 ? Math.atan2(-dx, -dz) : yaw;
    let a = want - this.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); this.yaw += a * Math.min(1, dt * 8);
    let y = this.p[1];
    if (this.fly) y += this.fly * PSCALE + Math.sin(this.t * 2.4) * 0.08;
    else y += Math.abs(Math.sin(this.t * (this.hopper ? 9 : 13))) * (this.hopper ? 0.14 : 0.06) * this.moving;
    this.root.position.set(this.p[0], y, this.p[2]); this.root.rotation.y = this.yaw;
    this.body.rotation.z = this.fly ? Math.sin(this.t * 1.7) * 0.08 : Math.sin(this.t * 13) * 0.05 * this.moving;
  }
  dispose() { this.scene.remove(this.root); this.mat.dispose(); }
}

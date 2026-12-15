// Le terrain : gazon synthétique, lignes, palissades et filets, buts, éclairage de nuit, tribune et supporters.
import * as THREE from 'three';
import { HL, HW, GW, GH, GD, ZR, PEN, WALL_H, NET_H } from './data.js';

const std = (c, r = 0.8, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r }, o));
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

function turfTexture(aniso) {
  const PX = 56, W = Math.round((HL * 2 + 2) * PX), H = Math.round((HW * 2 + 2) * PX); // 1 m de marge autour
  const t = canvas(W, H, (g) => {
    // Bandes de tonte
    const n = 12;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#2f8f3a' : '#2a8434'; g.fillRect(i * W / n, 0, W / n + 1, H); }
    // Grain du synthétique
    const img = g.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const r = (Math.random() - 0.5) * 18; d[i] += r * 0.6; d[i + 1] += r; d[i + 2] += r * 0.5; }
    g.putImageData(img, 0, 0);
    const X = x => (x + HL + 1) * PX, Y = z => (z + HW + 1) * PX;
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.fillStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 0.1 * PX;
    // Contour, ligne médiane, rond central, surfaces en demi-cercle, points de penalty
    g.strokeRect(X(-HL) + 3, Y(-HW) + 3, HL * 2 * PX - 6, HW * 2 * PX - 6);
    g.beginPath(); g.moveTo(X(0), Y(-HW)); g.lineTo(X(0), Y(HW)); g.stroke();
    g.beginPath(); g.arc(X(0), Y(0), 3 * PX, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(X(0), Y(0), 0.15 * PX, 0, Math.PI * 2); g.fill();
    for (const s of [-1, 1]) {
      g.beginPath(); g.arc(X(s * HL), Y(0), ZR * PX, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke();
      g.beginPath(); g.arc(X(s * (HL - PEN)), Y(0), 0.12 * PX, 0, Math.PI * 2); g.fill();
      // Surface teintée : on voit bien qu'elle est réservée au gardien
      g.save(); g.globalAlpha = 0.08; g.beginPath(); g.arc(X(s * HL), Y(0), ZR * PX, 0, Math.PI * 2); g.fill(); g.restore();
    }
    // Logo au centre
    g.save(); g.globalAlpha = 0.16; g.font = `900 ${1.6 * PX}px "Arial Black",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FIVE', X(0), Y(0)); g.restore();
  });
  t.anisotropy = aniso; return t;
}
function adsTexture() {
  const ads = [['FIVE', '#ffd21f', '#111'], ['CITY CUP', '#fff', '#1d4fd8'], ['LUCARNE', '#111', '#ff7a1a'], ['5 VS 5', '#fff', '#e8312a'], ['BITUME FC', '#ffd21f', '#0c2a5c'], ['PETIT PONT', '#111', '#38e06b'], ['SOMBRERO', '#fff', '#7a2fd0'], ['FIVE', '#111', '#fff']];
  const t = canvas(2048, 64, (g, W, H) => {
    const w = W / ads.length;
    ads.forEach(([txt, fg, bg], i) => { g.fillStyle = bg; g.fillRect(i * w, 0, w, H); g.fillStyle = fg; g.font = '900 40px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, i * w + w / 2, H / 2 + 2); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(i * w, H - 5, w, 5); });
  });
  t.wrapS = THREE.RepeatWrapping; return t;
}
function netTexture(cell = 16) {
  const t = canvas(128, 128, (g, W) => { g.strokeStyle = 'rgba(235,235,235,1)'; g.lineWidth = 2; for (let i = 0; i <= W; i += cell) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, W); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// Trois terrains : city stade de nuit, salle couverte, toit-terrasse au coucher du soleil
export const VENUES = [
  { id: 'city', n: 'City stade', d: 'de nuit, sous les projecteurs' },
  { id: 'salle', n: 'Salle couverte', d: 'five indoor, éclairage blanc' },
  { id: 'toit', n: 'Toit-terrasse', d: 'au coucher du soleil' }
];
const SKY = {
  city: [[0, '#05070f'], [0.42, '#101a36'], [0.5, '#3a2c4a'], [0.53, '#7a4a3a'], [1, '#0b0c10']],
  salle: [[0, '#16181d'], [1, '#16181d']],
  toit: [[0, '#1b1f4a'], [0.3, '#5b3f86'], [0.43, '#e0736a'], [0.5, '#ffb35c'], [0.53, '#ffd9a0'], [0.56, '#6a4c64'], [1, '#2a2430']]
};

export function buildStadium(scene, Q, venue = 'city') {
  const V = SKY[venue] ? venue : 'city';
  const G = new THREE.Group(); scene.add(G);
  const add = o => { G.add(o); return o; };
  const out = { crowd: null, cheer: 0, lights: [], venue: V };
  // Ciel
  add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, map: canvas(8, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); for (const [o, c] of SKY[V]) gr.addColorStop(o, c); g.fillStyle = gr; g.fillRect(0, 0, W, H); }) })));
  scene.fog = V === 'salle' ? new THREE.Fog(0x1a1c22, 40, 90) : V === 'toit' ? new THREE.Fog(0x8a6070, 90, 320) : new THREE.Fog(0x141a2a, 70, 260);
  // Sol autour
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(V === 'toit' ? 62 : 300, V === 'toit' ? 46 : 300), std(V === 'salle' ? '#3b3f46' : V === 'toit' ? '#8a8580' : '#2a2c31', 0.95)));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true;
  // Terrain
  const turf = add(new THREE.Mesh(new THREE.PlaneGeometry(HL * 2 + 2, HW * 2 + 2), std('#ffffff', 0.92, { map: turfTexture(Q.aniso) })));
  turf.rotation.x = -Math.PI / 2; turf.receiveShadow = true;
  // Palissades : planches de pub + filet au-dessus, poteaux
  const ads = adsTexture(), backM = std('#1d2230', 0.8), poleM = std('#30343c', 0.4, { metalness: 0.6 });
  const netM = new THREE.MeshBasicMaterial({ map: netTexture(16), transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const wall = (x1, z1, x2, z2) => {
    const L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(z2 - z1, x2 - x1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const tex = ads.clone(); tex.needsUpdate = true; tex.repeat.set(L / 18, 1);
    const b = add(new THREE.Mesh(new THREE.BoxGeometry(L, WALL_H, 0.12), [backM, backM, backM, backM, std('#fff', 0.6, { map: tex }), std('#fff', 0.6, { map: tex })]));
    b.position.set(cx, WALL_H / 2, cz); b.rotation.y = -a; b.castShadow = true; b.receiveShadow = true;
    const nt = netM.clone(); nt.map = netM.map.clone(); nt.map.needsUpdate = true; nt.map.repeat.set(L / 1.2, (NET_H - WALL_H) / 1.2);
    const n = add(new THREE.Mesh(new THREE.PlaneGeometry(L, NET_H - WALL_H), nt)); n.position.set(cx, WALL_H + (NET_H - WALL_H) / 2, cz); n.rotation.y = -a;
    const k = Math.max(1, Math.round(L / 4));
    for (let i = 0; i <= k; i++) { const p = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, NET_H, 8), poleM)); p.position.set(x1 + (x2 - x1) * i / k, NET_H / 2, z1 + (z2 - z1) * i / k); p.castShadow = true; }
  };
  const ex = HL + 0.06, ez = HW + 0.06;
  wall(-ex, -ez, ex, -ez); wall(ex, ez, -ex, ez);
  for (const s of [-1, 1]) { wall(s * ex, -ez, s * ex, -GW - 0.1); wall(s * ex, GW + 0.1, s * ex, ez); }
  for (const s of [-1, 1]) { const nt = netM.clone(); nt.map = netM.map.clone(); nt.map.needsUpdate = true; nt.map.repeat.set(GW * 2 / 1.2, (NET_H - GH) / 1.2); const n = add(new THREE.Mesh(new THREE.PlaneGeometry(GW * 2 + 0.2, NET_H - GH), nt)); n.position.set(s * ex, GH + (NET_H - GH) / 2, 0); n.rotation.y = Math.PI / 2; }
  // Buts (le filet du fond se déforme quand le ballon le frappe)
  const postM = std('#f6f6f6', 0.3, { metalness: 0.2 }), gnet = new THREE.MeshBasicMaterial({ map: netTexture(10), transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
  const nets = {};
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.x = s * HL;
    for (const z of [-GW, GW]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GH, 12), postM); p.position.set(0, GH / 2, z); p.castShadow = true; g.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GW * 2 + 0.12, 12), postM); bar.rotation.x = Math.PI / 2; bar.position.y = GH; bar.castShadow = true; g.add(bar);
    const nm = (w, h, sx = 1, sy = 1) => { const m = gnet.clone(); m.map = gnet.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(w / 0.5, h / 0.5); return new THREE.Mesh(new THREE.PlaneGeometry(w, h, sx, sy), m); };
    const back = nm(GW * 2, GH, 16, 8); back.position.set(s * GD, GH / 2, 0); back.rotation.y = Math.PI / 2; g.add(back);
    nets[s] = { pos: back.geometry.attributes.position, base: back.geometry.attributes.position.array.slice(), hits: [] };
    const top = nm(GD, GW * 2); top.rotation.x = Math.PI / 2; top.position.set(s * GD / 2, GH, 0); g.add(top);
    for (const z of [-GW, GW]) { const sd = nm(GD, GH); sd.position.set(s * GD / 2, GH / 2, z); g.add(sd); }
    for (const z of [-GW, GW]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, GD, 6), postM); r.rotation.z = Math.PI / 2; r.position.set(s * GD / 2, 0.03, z); g.add(r); }
    add(g);
  }
  // Le ballon frappe le filet du fond en (z, y) : bosse qui se propage puis s'amortit
  out.bulge = (x, z, y, pw) => {
    const n = nets[x > 0 ? 1 : -1]; n.hits.push({ lx: -z, ly: y - GH / 2, a: Math.min(0.55, 0.12 + pw * 0.022), t: 0 }); if (n.hits.length > 3) n.hits.shift();
  };
  const animNets = dt => {
    for (const s of [-1, 1]) {
      const n = nets[s]; if (!n.hits.length && !n.dirty) continue;
      const A = n.pos.array, B = n.base;
      for (const h of n.hits) h.t += dt;
      n.hits = n.hits.filter(h => h.t < 2);
      for (let i = 0; i < A.length; i += 3) {
        const lx = B[i], ly = B[i + 1];
        // Les bords restent tenus par le cadre
        const edge = Math.min(1, (GW - Math.abs(lx)) / 0.5) * Math.min(1, (GH / 2 - Math.abs(ly)) / 0.4);
        let d = 0;
        for (const h of n.hits) { const r2 = (lx - h.lx) ** 2 + (ly - h.ly) ** 2; d += h.a * Math.exp(-r2 / 0.45) * Math.exp(-h.t * 3.2) * Math.cos(h.t * 11); }
        A[i + 2] = B[i + 2] + s * d * Math.max(0, edge);
      }
      n.pos.needsUpdate = true; n.dirty = n.hits.length > 0;
    }
  };
  // Éclairage
  const L = {
    city: { hemi: [0x9fb4ff, 0x2a2a20, 0.55], sun: [0xfff3e0, 2.1, -14, 30, 18], fill: [0xc8d6ff, 0.6] },
    salle: { hemi: [0xf2f4ff, 0x404040, 0.95], sun: [0xffffff, 1.5, -6, 30, 10], fill: [0xffffff, 0.55] },
    toit: { hemi: [0xffc7a8, 0x40304a, 0.7], sun: [0xffa860, 2.6, -40, 14, 14], fill: [0x9a88ff, 0.45] }
  }[V];
  add(new THREE.HemisphereLight(...L.hemi));
  const sun = new THREE.DirectionalLight(L.sun[0], L.sun[1]);
  sun.position.set(L.sun[2], L.sun[3], L.sun[4]); sun.target.position.set(0, 0, 0); add(sun.target);
  if (Q.shadow) {
    sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    const c = sun.shadow.camera; c.left = -HL - 6; c.right = HL + 6; c.top = HW + 8; c.bottom = -HW - 8; c.near = 5; c.far = 110; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  }
  add(sun); out.sun = sun;
  const fill = add(new THREE.DirectionalLight(L.fill[0], L.fill[1])); fill.position.set(16, 20, -14);
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfffbe8 });
  const haloTex = canvas(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,225,.9)'); gr.addColorStop(1, 'rgba(255,250,225,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  if (V !== 'salle') for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // Pylônes d'éclairage (allumés de nuit, plus discrets au coucher du soleil)
    const x = sx * (HL + 2.5), z = sz * (HW + 2.5), h = V === 'toit' ? 9 : 14;
    const m = add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, h, 8), poleM)); m.position.set(x, h / 2, z);
    const head = add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.3), std('#222', 0.5))); head.position.set(x, h, z); head.lookAt(0, 0, 0);
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), lampM); l.position.set((i % 3 - 1) * 0.65, i < 3 ? 0.22 : -0.22, 0.16); head.add(l); }
    const halo = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: V === 'toit' ? 0.45 : 1 })));
    halo.scale.set(7, 7, 1); halo.position.set(x, h, z);
  }
  // Tribune le long d'un côté, avec supporters
  const standZ = -HW - 3.2, steps = V === 'toit' ? 3 : 5;
  const conc = std(V === 'salle' ? '#2c5aa0' : '#5a5e66', 0.9);
  for (let i = 0; i < steps; i++) { const s = add(new THREE.Mesh(new THREE.BoxGeometry(HL * 2 - 4, 0.45 * (i + 1), 0.9), conc)); s.position.set(0, 0.225 * (i + 1), standZ - i * 0.9); s.receiveShadow = true; }
  if (V === 'city') {
    const roof = add(new THREE.Mesh(new THREE.BoxGeometry(HL * 2 - 2, 0.2, steps * 0.9 + 2), std('#2c313c', 0.6))); roof.position.set(0, 5.6, standZ - steps * 0.45 + 0.2); roof.rotation.x = -0.08;
    for (const x of [-HL + 3, 0, HL - 3]) { const p = add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.6, 8), poleM)); p.position.set(x, 2.8, standZ - steps * 0.9 + 0.2); }
  }
  const N = Math.round(Q.crowd * (V === 'toit' ? 0.55 : 1)), bodyG = new THREE.CapsuleGeometry(0.2, 0.42, 4, 8), headG = new THREE.SphereGeometry(0.13, 10, 8);
  const bodies = add(new THREE.InstancedMesh(bodyG, std('#ffffff', 0.85), N)), heads = add(new THREE.InstancedMesh(headG, std('#ffffff', 0.7), N));
  const skins = ['#f6d7c3', '#d9a37f', '#a56d48', '#6a3f2a', '#eac0a0', '#4a2c1d'].map(c => new THREE.Color(c));
  const tops = ['#e8312a', '#1d4fd8', '#f5f5f5', '#141414', '#ffd21f', '#1aa34a', '#ff7a1a', '#7a2fd0', '#18b9c9', '#9aa3ad', '#2c2c2c'].map(c => new THREE.Color(c));
  const seats = [];
  for (let i = 0; i < N; i++) {
    const row = i % steps, x = -HL + 3 + Math.random() * (HL * 2 - 6), z = standZ - row * 0.9 + (Math.random() - 0.5) * 0.2, y = 0.45 * (row + 1);
    seats.push({ x, y, z, ph: Math.random() * 6, amp: 0.5 + Math.random() * 0.5, sit: Math.random() < 0.35 });
    bodies.setColorAt(i, tops[Math.floor(Math.random() * tops.length)]); heads.setColorAt(i, skins[Math.floor(Math.random() * skins.length)]);
  }
  bodies.castShadow = true;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
  let tAcc = 0;
  out.update = (dt, hype) => {
    animNets(dt);
    tAcc += dt; if (tAcc < 1 / 30) return; const T = performance.now() / 1000; tAcc = 0;
    for (let i = 0; i < N; i++) {
      const s = seats[i];
      const j = hype > 0.05 ? Math.max(0, Math.sin(T * 9 + s.ph)) * 0.35 * hype * s.amp : 0;
      const sitY = s.sit && hype < 0.3 ? -0.18 : 0;
      pos.set(s.x, s.y + 0.42 + sitY + j, s.z); q.setFromAxisAngle(sc.set(0, 0, 1), Math.sin(T * 1.3 + s.ph) * 0.05); M.compose(pos, q, sc.set(1, 1, 1)); bodies.setMatrixAt(i, M);
      pos.y += 0.47; M.compose(pos, q, sc); heads.setMatrixAt(i, M);
    }
    bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
  };
  out.update(1, 0);
  if (V === 'salle') buildHall(add, std, poleM);
  else buildCity(add, V);
  out.dispose = () => {
    scene.remove(G);
    G.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); } });
  };
  return out;
}

// Immeubles de la ville : autour du city stade, ou en contrebas du toit-terrasse
function buildCity(add, V) {
  const night = V === 'city';
  const win = canvas(64, 128, (g, W, H) => { g.fillStyle = night ? '#10131b' : '#3a3346'; g.fillRect(0, 0, W, H); for (let y = 4; y < H; y += 10) for (let x = 4; x < W; x += 10) { g.fillStyle = Math.random() < (night ? 0.35 : 0.18) ? (Math.random() < 0.5 ? '#ffd98a' : '#9fc4ff') : night ? '#1a1e28' : '#4a4256'; g.fillRect(x, y, 5, 6); } });
  win.wrapS = win.wrapT = THREE.RepeatWrapping;
  const n = night ? 26 : 34;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = (night ? 95 : 80) + Math.random() * 60, w = 10 + Math.random() * 18, h = 12 + Math.random() * 40;
    const base = night ? 0 : -45; // sur le toit, la rue est 45 m plus bas
    const m = win.clone(); m.needsUpdate = true; m.repeat.set(w / 10, (h - base) / 20);
    const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, h - base, w), new THREE.MeshBasicMaterial({ map: m, color: night ? 0x9aa0b0 : 0xd8b8c0 })));
    b.position.set(Math.cos(a) * r, base + (h - base) / 2 - (night ? 0 : 25), Math.sin(a) * r); b.lookAt(0, b.position.y, 0);
  }
  if (!night) {
    // Garde-corps vitré au bord du toit et quelques plantes
    const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
    const rail = new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.4, metalness: 0.7 });
    const X = 31, Z = 23;
    for (const [x1, z1, x2, z2] of [[-X, -Z, X, -Z], [X, Z, -X, Z], [-X, Z, -X, -Z], [X, -Z, X, Z]]) {
      const L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(z2 - z1, x2 - x1);
      const p = add(new THREE.Mesh(new THREE.PlaneGeometry(L, 1.1), glass)); p.position.set((x1 + x2) / 2, 0.55, (z1 + z2) / 2); p.rotation.y = -a;
      const r = add(new THREE.Mesh(new THREE.BoxGeometry(L, 0.06, 0.08), rail)); r.position.set((x1 + x2) / 2, 1.12, (z1 + z2) / 2); r.rotation.y = -a;
    }
    const pot = new THREE.MeshStandardMaterial({ color: 0x6b4b3a, roughness: 0.9 }), leaf = new THREE.MeshStandardMaterial({ color: 0x3d7a3a, roughness: 0.8 });
    for (let i = 0; i < 10; i++) {
      const x = (i % 5 - 2) * 12 + 3, z = i < 5 ? 20.5 : -20.5;
      const p = add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.7, 10), pot)); p.position.set(x, 0.35, z);
      const l = add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), leaf)); l.position.set(x, 1.2, z); l.scale.y = 1.3;
    }
    // Soleil bas sur l'horizon
    const sunD = add(new THREE.Mesh(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: 0xffd08a, fog: false })));
    sunD.position.set(-300, 18, 110); sunD.lookAt(0, 18, 0);
  }
}

// Salle couverte : murs, charpente métallique, rampes de lumière
function buildHall(add, std, poleM) {
  const W = 56, D = 40, H = 11;
  const wallM = std('#3c414b', 0.9, { side: THREE.BackSide });
  const box = add(new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wallM)); box.position.y = H / 2 - 0.03;
  // Bande de couleur sur les murs
  const band = std('#1d4fd8', 0.7);
  for (const [x, z, w, r] of [[0, -D / 2 + 0.05, W, 0], [0, D / 2 - 0.05, W, Math.PI], [-W / 2 + 0.05, 0, D, Math.PI / 2], [W / 2 - 0.05, 0, D, -Math.PI / 2]]) {
    const b = add(new THREE.Mesh(new THREE.PlaneGeometry(w, 1.2), band)); b.position.set(x, 3.2, z); b.rotation.y = r;
  }
  // Charpente
  for (const z of [-16, -10, -4, 2]) {
    const t = add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.5, 0.25), poleM)); t.position.set(0, H - 0.6, z);
  }
  // Rampes de lumière
  const lm = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let x = -HL + 2; x <= HL - 2; x += 6) for (const z of [-8, -2, 4]) {
    const l = add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.5), lm)); l.position.set(x, H - 1.1, z);
  }
  // Grandes baies vitrées (nuit dehors)
  const glass = new THREE.MeshBasicMaterial({ color: 0x0c1424 });
  for (let x = -W / 2 + 6; x < W / 2 - 4; x += 8) { const g = add(new THREE.Mesh(new THREE.PlaneGeometry(5, 3), glass)); g.position.set(x, 7, D / 2 - 0.06); g.rotation.y = Math.PI; }
}

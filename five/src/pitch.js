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

export function buildStadium(scene, Q) {
  const out = { crowd: null, cheer: 0, lights: [] };
  // Ciel de soirée
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, map: canvas(8, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#05070f'); gr.addColorStop(0.42, '#101a36'); gr.addColorStop(0.5, '#3a2c4a'); gr.addColorStop(0.53, '#7a4a3a'); gr.addColorStop(1, '#0b0c10'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }) }));
  scene.add(sky);
  scene.fog = new THREE.Fog(0x141a2a, 70, 260);
  // Sol autour (bitume)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), std('#2a2c31', 0.95));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
  // Terrain
  const turf = new THREE.Mesh(new THREE.PlaneGeometry(HL * 2 + 2, HW * 2 + 2), std('#ffffff', 0.92, { map: turfTexture(Q.aniso) }));
  turf.rotation.x = -Math.PI / 2; turf.receiveShadow = true; scene.add(turf);
  // Palissades : planches de pub + filet au-dessus, poteaux
  const ads = adsTexture(), wallM = std('#ffffff', 0.6, { map: ads }), backM = std('#1d2230', 0.8), poleM = std('#30343c', 0.4, { metalness: 0.6 });
  const netM = new THREE.MeshBasicMaterial({ map: netTexture(16), transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const wall = (x1, z1, x2, z2) => {
    const L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(z2 - z1, x2 - x1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const tex = ads.clone(); tex.needsUpdate = true; tex.repeat.set(L / 18, 1);
    const b = new THREE.Mesh(new THREE.BoxGeometry(L, WALL_H, 0.12), [backM, backM, backM, backM, std('#fff', 0.6, { map: tex }), std('#fff', 0.6, { map: tex })]);
    b.position.set(cx, WALL_H / 2, cz); b.rotation.y = -a; b.castShadow = true; b.receiveShadow = true; scene.add(b);
    const nt = netM.clone(); nt.map = netM.map.clone(); nt.map.needsUpdate = true; nt.map.repeat.set(L / 1.2, (NET_H - WALL_H) / 1.2);
    const n = new THREE.Mesh(new THREE.PlaneGeometry(L, NET_H - WALL_H), nt); n.position.set(cx, WALL_H + (NET_H - WALL_H) / 2, cz); n.rotation.y = -a; scene.add(n);
    const k = Math.max(1, Math.round(L / 4));
    for (let i = 0; i <= k; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, NET_H, 8), poleM); p.position.set(x1 + (x2 - x1) * i / k, NET_H / 2, z1 + (z2 - z1) * i / k); p.castShadow = true; scene.add(p); }
  };
  const ex = HL + 0.06, ez = HW + 0.06;
  wall(-ex, -ez, ex, -ez); wall(ex, ez, -ex, ez);
  for (const s of [-1, 1]) { wall(s * ex, -ez, s * ex, -GW - 0.1); wall(s * ex, GW + 0.1, s * ex, ez); }
  // Au-dessus des buts : filet
  for (const s of [-1, 1]) { const nt = netM.clone(); nt.map = netM.map.clone(); nt.map.needsUpdate = true; nt.map.repeat.set(GW * 2 / 1.2, (NET_H - GH) / 1.2); const n = new THREE.Mesh(new THREE.PlaneGeometry(GW * 2 + 0.2, NET_H - GH), nt); n.position.set(s * ex, GH + (NET_H - GH) / 2, 0); n.rotation.y = Math.PI / 2; scene.add(n); }
  // Buts
  const postM = std('#f6f6f6', 0.3, { metalness: 0.2 }), gnet = new THREE.MeshBasicMaterial({ map: netTexture(10), transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.x = s * HL;
    for (const z of [-GW, GW]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GH, 12), postM); p.position.set(0, GH / 2, z); p.castShadow = true; g.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GW * 2 + 0.12, 12), postM); bar.rotation.x = Math.PI / 2; bar.position.y = GH; bar.castShadow = true; g.add(bar);
    const nm = (w, h, rep) => { const m = gnet.clone(); m.map = gnet.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(w / 0.5, h / 0.5); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); };
    const back = nm(GW * 2, GH); back.position.set(s * GD, GH / 2, 0); back.rotation.y = Math.PI / 2; g.add(back);
    const top = nm(GD, GW * 2); top.rotation.x = Math.PI / 2; top.position.set(s * GD / 2, GH, 0); g.add(top);
    for (const z of [-GW, GW]) { const sd = nm(GD, GH); sd.position.set(s * GD / 2, GH / 2, z); g.add(sd); }
    // Arrière du but (structure)
    for (const z of [-GW, GW]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, GD, 6), postM); r.rotation.z = Math.PI / 2; r.position.set(s * GD / 2, 0.03, z); g.add(r); }
    scene.add(g);
  }
  // Éclairage de nuit : 4 pylônes
  scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x2a2a20, 0.55));
  const sun = new THREE.DirectionalLight(0xfff3e0, 2.1);
  sun.position.set(-14, 30, 18); sun.target.position.set(0, 0, 0); scene.add(sun.target);
  if (Q.shadow) {
    sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    const c = sun.shadow.camera; c.left = -HL - 4; c.right = HL + 4; c.top = HW + 6; c.bottom = -HW - 6; c.near = 5; c.far = 80; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  }
  scene.add(sun); out.sun = sun;
  const fill = new THREE.DirectionalLight(0xc8d6ff, 0.6); fill.position.set(16, 20, -14); scene.add(fill);
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfffbe8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (HL + 2.5), z = sz * (HW + 2.5), h = 14;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, h, 8), poleM); m.position.set(x, h / 2, z); scene.add(m);
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.3), std('#222', 0.5)); head.position.set(x, h, z); head.lookAt(0, 0, 0); scene.add(head);
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), lampM); const lx = (i % 3 - 1) * 0.65, ly = (i < 3 ? 0.22 : -0.22); l.position.set(lx, ly, 0.16); head.add(l); }
    // Halo
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvas(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,225,.9)'); gr.addColorStop(1, 'rgba(255,250,225,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(7, 7, 1); halo.position.set(x, h, z); scene.add(halo);
  }
  // Tribune le long d'un côté, avec supporters
  const standZ = -HW - 3.2, steps = 5;
  const conc = std('#5a5e66', 0.95);
  for (let i = 0; i < steps; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(HL * 2 - 4, 0.45 * (i + 1), 0.9), conc); s.position.set(0, 0.225 * (i + 1), standZ - i * 0.9); s.receiveShadow = true; scene.add(s); }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(HL * 2 - 2, 0.2, steps * 0.9 + 2), std('#2c313c', 0.6)); roof.position.set(0, 5.6, standZ - steps * 0.45 + 0.2); roof.rotation.x = -0.08; scene.add(roof);
  for (const x of [-HL + 3, 0, HL - 3]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.6, 8), poleM); p.position.set(x, 2.8, standZ - steps * 0.9 + 0.2); scene.add(p); }
  // Supporters (instances) : corps + tête
  const N = Q.crowd, bodyG = new THREE.CapsuleGeometry(0.2, 0.42, 4, 8), headG = new THREE.SphereGeometry(0.13, 10, 8);
  const bodies = new THREE.InstancedMesh(bodyG, std('#ffffff', 0.85), N), heads = new THREE.InstancedMesh(headG, std('#ffffff', 0.7), N);
  const skins = ['#f6d7c3', '#d9a37f', '#a56d48', '#6a3f2a', '#eac0a0', '#4a2c1d'].map(c => new THREE.Color(c));
  const tops = ['#e8312a', '#1d4fd8', '#f5f5f5', '#141414', '#ffd21f', '#1aa34a', '#ff7a1a', '#7a2fd0', '#18b9c9', '#9aa3ad', '#2c2c2c'].map(c => new THREE.Color(c));
  const seats = [];
  for (let i = 0; i < N; i++) {
    const row = i % steps, x = -HL + 3 + Math.random() * (HL * 2 - 6), z = standZ - row * 0.9 + (Math.random() - 0.5) * 0.2, y = 0.45 * (row + 1);
    seats.push({ x, y, z, ph: Math.random() * 6, amp: 0.5 + Math.random() * 0.5, sit: Math.random() < 0.35 });
    bodies.setColorAt(i, tops[Math.floor(Math.random() * tops.length)]); heads.setColorAt(i, skins[Math.floor(Math.random() * skins.length)]);
  }
  bodies.castShadow = true; scene.add(bodies); scene.add(heads);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
  let tAcc = 0;
  out.update = (dt, hype) => {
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
  // Immeubles de la ville au loin
  const win = canvas(64, 128, (g, W, H) => { g.fillStyle = '#10131b'; g.fillRect(0, 0, W, H); for (let y = 4; y < H; y += 10) for (let x = 4; x < W; x += 10) { g.fillStyle = Math.random() < 0.35 ? (Math.random() < 0.5 ? '#ffd98a' : '#9fc4ff') : '#1a1e28'; g.fillRect(x, y, 5, 6); } });
  win.wrapS = win.wrapT = THREE.RepeatWrapping;
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2, r = 95 + Math.random() * 40, w = 10 + Math.random() * 18, h = 12 + Math.random() * 40;
    const m = win.clone(); m.needsUpdate = true; m.repeat.set(w / 10, h / 20);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshBasicMaterial({ map: m, color: 0x9aa0b0 }));
    b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); b.lookAt(0, h / 2, 0); scene.add(b);
  }
  return out;
}

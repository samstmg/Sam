// Personnages et armes en blocs.
import * as THREE from 'three';
import { PSCALE } from './data.js';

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
export function gunMesh(id, camo = 0x23262b) {
  const g = new THREE.Group();
  const M = {
    body: phong(camo, 30), poly: lam(0x1d1f23), metal: phong(0x2c3036, 50), steel: phong(0x7c838c, 80), wood: lam(0x6e4426),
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
    g.add(mark('port', 0.032, 0.035, -0.06), mark('tip', 0, 0.025, -0.25));
  }
  if (id === 'revolver') {
    g.add(cyl(0.017, 0.2, M.body, 0, 0.03, -0.17, 12), box(0.012, 0.014, 0.2, M.body, 0, 0.05, -0.17), cyl(0.009, 0.12, M.steel, 0, 0.007, -0.13));
    g.add(box(0.008, 0.016, 0.012, M.metal, 0, 0.062, -0.26), box(0.048, 0.075, 0.11, M.body, 0, 0.02, -0.015), box(0.014, 0.028, 0.022, M.metal, 0, 0.062, 0.045));
    g.add(named('mag', grp(0, 0.022, -0.02, 0, cyl(0.036, 0.07, M.steel, 0, 0, 0, 12))));
    trigger(g, M, -0.017, 0.0);
    g.add(grp(0, -0.075, 0.06, -0.35, box(0.044, 0.13, 0.06, M.wood)));
    g.add(mark('tip', 0, 0.03, -0.28));
  }
  if (id === 'smg') {
    g.add(box(0.062, 0.08, 0.3, M.body, 0, 0, -0.1), box(0.028, 0.012, 0.22, M.metal, 0, 0.046, -0.1));
    g.add(box(0.034, 0.008, 0.05, M.poly, 0, 0.056, -0.05), box(0.006, 0.034, 0.05, M.poly, 0.016, 0.077, -0.05), box(0.006, 0.034, 0.05, M.poly, -0.016, 0.077, -0.05), box(0.034, 0.006, 0.05, M.poly, 0, 0.097, -0.05), box(0.026, 0.026, 0.003, M.glass, 0, 0.077, -0.072), box(0.004, 0.004, 0.002, M.red, 0, 0.077, -0.074));
    g.add(box(0.05, 0.05, 0.11, M.poly, 0, -0.004, -0.305), cyl(0.012, 0.1, M.steel, 0, 0, -0.41));
    g.add(named('mag', grp(0, -0.13, -0.12, 0.12, box(0.044, 0.2, 0.054, M.poly), box(0.05, 0.012, 0.06, M.metal, 0, -0.1, 0))));
    trigger(g, M, -0.04, 0.0);
    g.add(grp(0, -0.09, 0.035, -0.25, box(0.044, 0.12, 0.058, M.poly)));
    g.add(box(0.012, 0.012, 0.17, M.metal, 0.022, -0.01, 0.135), box(0.012, 0.012, 0.17, M.metal, -0.022, -0.01, 0.135), box(0.056, 0.08, 0.016, M.poly, 0, -0.025, 0.225), box(0.03, 0.014, 0.022, M.metal, -0.04, 0.02, -0.03));
    g.add(mark('port', 0.032, 0.012, -0.07), mark('tip', 0, 0, -0.46));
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
    g.add(mark('port', 0.032, 0.02, -0.05), mark('tip', 0, 0.02, -0.7));
  }
  if (id === 'shotgun') {
    g.add(box(0.062, 0.08, 0.22, M.body, 0, 0.01, -0.02), cyl(0.016, 0.48, M.steel, 0, 0.032, -0.37, 12), cyl(0.014, 0.4, M.metal, 0, -0.004, -0.33), box(0.008, 0.008, 0.008, M.brass, 0, 0.052, -0.6));
    g.add(named('pump', grp(0, -0.006, -0.3, 0, box(0.058, 0.048, 0.16, M.wood), ...[-0.05, -0.02, 0.01, 0.04].map(z => box(0.06, 0.006, 0.01, M.poly, 0, -0.012, z)))));
    trigger(g, M, -0.03, 0.03);
    g.add(grp(0, -0.03, 0.14, 0.2, box(0.045, 0.07, 0.11, M.wood)), box(0.05, 0.11, 0.16, M.wood, 0, -0.06, 0.25), box(0.052, 0.115, 0.015, M.poly, 0, -0.06, 0.335), box(0.002, 0.03, 0.06, M.poly, 0.032, 0.02, -0.03));
    g.add(mark('port', 0.033, 0.02, -0.03), mark('tip', 0, 0.032, -0.62));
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
    g.add(mark('port', 0.03, 0.03, -0.02), mark('tip', 0, 0.022, -0.77));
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
    g.add(mark('port', 0.042, 0.02, -0.06), mark('tip', 0, 0.02, -0.82));
  }
  if (id === 'knife') {
    g.add(box(0.03, 0.04, 0.11, M.poly, 0, -0.005, 0.035), box(0.034, 0.044, 0.012, M.metal, 0, -0.005, 0.095), box(0.06, 0.014, 0.014, M.metal, 0, 0, -0.025));
    g.add(box(0.01, 0.048, 0.19, M.steel, 0, 0.012, -0.125), box(0.01, 0.03, 0.05, M.steel, 0, 0.003, -0.24), box(0.011, 0.008, 0.19, lam(0xe9eef2), 0, -0.012, -0.125));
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

// look = { shirt, pants, band } (tenue), camo = couleur de l'arme.
export class Character {
  constructor(scene, name, team, look, camo) {
    this.root = new THREE.Group(); this.upper = new THREE.Group(); this.camo = camo;
    const L = look || { shirt: teamColor('n'), pants: 0x2b2f3a, band: teamColor('n') };
    const skin = lam(0xe8b88a), shirt = lam(team === 'r' || team === 'b' ? teamColor(team) : L.shirt), pants = lam(L.pants), boots = lam(0x1a1a1a);
    this.body = box(0.56, 0.62, 0.3, shirt, 0, 1.08, 0);
    this.head = box(0.44, 0.44, 0.44, skin, 0, 1.62, 0);
    const band = box(0.46, 0.1, 0.46, lam(L.band), 0, 1.76, 0); this.head.add(band); band.position.set(0, 0.12, 0);
    const eyes = box(0.3, 0.06, 0.02, lam(0x111111), 0, 0.04, -0.225); this.head.add(eyes);
    this.legL = new THREE.Group(); this.legL.position.set(-0.14, 0.78, 0); this.legL.add(box(0.22, 0.7, 0.24, pants, 0, -0.35, 0), box(0.23, 0.12, 0.3, boots, 0, -0.72, -0.03));
    this.legR = new THREE.Group(); this.legR.position.set(0.14, 0.78, 0); this.legR.add(box(0.22, 0.7, 0.24, pants, 0, -0.35, 0), box(0.23, 0.12, 0.3, boots, 0, -0.72, -0.03));
    this.armR = new THREE.Group(); this.armR.position.set(0.36, 1.32, 0); this.armR.add(box(0.16, 0.56, 0.18, shirt, 0, -0.25, 0));
    this.armL = new THREE.Group(); this.armL.position.set(-0.36, 1.32, 0); this.armL.add(box(0.16, 0.56, 0.18, shirt, 0, -0.25, 0));
    this.armR.rotation.x = -1.3; this.armL.rotation.x = -1.2; this.armL.rotation.z = -0.45;
    this.gunHolder = new THREE.Group(); this.gunHolder.position.set(0, -0.5, -0.05); this.gunHolder.rotation.x = 1.3; this.armR.add(this.gunHolder);
    this.upper.add(this.body, this.head, this.armR, this.armL);
    this.root.add(this.upper, this.legL, this.legR);
    this.tag = nameSprite(name, team === 'r' ? '#ffb3ab' : team === 'b' ? '#b5d0ff' : '#ffffff'); this.tag.position.y = 2.3; this.root.add(this.tag);
    // Barre de vie
    this.hpBg = barSprite(0x0d0f14, 0.98, 0.13, 2); this.hpFg = barSprite(0x5ee07a, 0.9, 0.07, 3); this.hpLag = barSprite(0xffffff, 0.9, 0.07, 2.5);
    for (const b of [this.hpBg, this.hpLag, this.hpFg]) { b.position.y = 2.04; this.root.add(b); }
    this.hpShown = 100; this.hpLagV = 100; this.hpCol = 0;
    this.root.rotation.order = 'YXZ'; this.deadT = -1; this.wasAlive = null;
    this.weapon = null; this.phase = 0; this.cr = 0; this.root.scale.setScalar(PSCALE);
    // Matières du corps : servent au flash quand il est touché et à la lueur de protection
    this.mats = []; this.root.traverse(o => { if (o.isMesh && o.material.emissive) this.mats.push(o.material); });
    this.flashT = 0; this.em = 0;
    scene.add(this.root);
  }
  setWeapon(id) {
    if (this.weapon === id) return; this.weapon = id;
    this.gunHolder.traverse(o => { if (o !== this.gunHolder && o.geometry) o.geometry.dispose(); if (o !== this.gunHolder && o.material && o.material.map !== FLASH_TEX) o.material.dispose(); });
    this.gunHolder.clear(); const g = gunMesh(id, this.camo); g.scale.setScalar(1.6); this.gunHolder.add(g);
    const tip = g.getObjectByName('tip');
    this.muz = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex(), color: 0xffe0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.muz.scale.setScalar(0.35); this.muz.visible = false; if (tip) { this.muz.position.copy(tip.position); this.muz.position.z -= 0.05; g.add(this.muz); }
  }
  // Il tire : petite flamme au bout du canon
  fired() { if (this.muz) { this.muz.visible = true; this.muz.material.rotation = Math.random() * 6; this.muzT = 0.05; } }
  hitFlash() { this.flashT = 0.12; }
  // Barre de vie : la partie blanche montre les dégâts qui viennent d'être pris.
  setHp(hp, dt) {
    hp = Math.max(0, Math.min(100, hp));
    this.hpShown += (hp - this.hpShown) * Math.min(1, dt * 20);
    this.hpLagV = hp > this.hpLagV ? hp : this.hpLagV + (hp - this.hpLagV) * Math.min(1, dt * 3);
    const put = (s, v) => { const k = Math.max(0.002, v / 100); s.scale.x = 0.9 * k; s.center.set(0.5 / k, 0.5); s.visible = v > 0.5 && !!this.wasAlive; };
    put(this.hpFg, this.hpShown); put(this.hpLag, this.hpLagV);
    const col = hp > 60 ? 0x5ee07a : hp > 30 ? 0xffcc33 : 0xff5a4e;
    if (col !== this.hpCol) { this.hpCol = col; this.hpFg.material.color.setHex(col); }
  }
  update(p, yaw, pitch, speed, dt, alive, crouch = 0, prot = false, reloading = false) {
    if (this.muzT > 0) { this.muzT -= dt; if (this.muzT <= 0 && this.muz) this.muz.visible = false; }
    // Mort : le corps tombe en arrière, reste au sol, puis s'enfonce et disparaît.
    if (this.wasAlive === null && !alive) this.deadT = 99;
    if (this.wasAlive && !alive) { this.deadT = 0; this.fallSide = (Math.random() - 0.5) * 0.5; }
    if (alive) this.deadT = -1;
    this.wasAlive = alive;
    let fall = 0, sink = 0;
    if (!alive) { this.deadT += dt; fall = ease(this.deadT / 0.45); sink = Math.max(0, this.deadT - 2.3) * 0.55; speed = 0; crouch = 0; prot = false; }
    this.root.visible = alive || this.deadT < 3;
    for (const b of [this.tag, this.hpBg, this.hpFg, this.hpLag]) b.visible = b.visible && alive;
    if (alive) this.tag.visible = this.hpBg.visible = true;
    this.flashT = Math.max(0, this.flashT - dt);
    const e = this.flashT > 0 ? 1 : prot ? 0.35 + 0.2 * Math.sin(performance.now() / 70) : 0;
    if (Math.abs(e - this.em) > 0.02 || (e === 0 && this.em !== 0)) { this.em = e; for (const m of this.mats) m.emissive.setRGB(e * 0.9, this.flashT > 0 ? e * 0.25 : e * 0.8, this.flashT > 0 ? e * 0.2 : e * 0.6); }
    this.cr += ((crouch ? 1 : 0) - this.cr) * Math.min(1, dt * 14);
    const c = this.cr, hip = 0.78 - 0.5 * c;
    this.upper.position.y = -0.5 * c; this.tag.position.y = 2.3 - 0.5 * c; this.hpBg.position.y = this.hpFg.position.y = this.hpLag.position.y = 2.04 - 0.5 * c;
    this.legL.position.y = this.legR.position.y = hip; this.legL.scale.y = this.legR.scale.y = hip / 0.78;
    this.root.position.set(p[0], p[1] - sink, p[2]); this.root.rotation.set(fall * 1.5, yaw, fall * (this.fallSide || 0));
    this.head.rotation.x = Math.max(-0.6, Math.min(0.6, pitch));
    this.armR.rotation.x = (-1.3 - pitch * 0.8) * (1 - fall * 0.7); this.armL.rotation.x = (-1.2 - pitch * 0.8) * (1 - fall * 0.8);
    // Recharge vue de loin : arme penchée, la main gauche descend chercher un chargeur et remonte
    this.rlT = reloading && alive ? (this.rlT || 0) + dt : 0;
    const rk = this.rlT ? Math.min(1, this.rlT * 6) : 0;
    this.gunHolder.rotation.z = -0.6 * rk; this.armR.rotation.x += 0.35 * rk;
    if (rk) { this.armL.rotation.x = -0.4 - 0.5 * (0.5 + 0.5 * Math.cos(this.rlT * 5)); this.armL.rotation.z = -0.25; } else this.armL.rotation.z = -0.45;
    this.phase += dt * speed * 1.6;
    const sw = Math.min(1, speed / 5) * 0.7;
    this.legL.rotation.x = Math.sin(this.phase) * sw - fall * 0.25; this.legR.rotation.x = -Math.sin(this.phase) * sw + fall * 0.15;
  }
  dispose(scene) {
    scene.remove(this.root);
    this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== FLASH_TEX) o.material.map.dispose(); o.material.dispose(); } });
  }
}

// Arme à la première personne, avec des mains.
export function viewModel(id, camo, sleeveColor = 0x2b2f3a) {
  const g = new THREE.Group(), skin = lam(0xe8b88a), sleeve = lam(sleeveColor);
  const gun = gunMesh(id, camo); g.add(gun);
  const handR = box(0.09, 0.09, 0.12, skin, 0.02, -0.12, id === 'knife' ? 0.05 : 0.05); g.add(handR);
  const armR = box(0.11, 0.11, 0.4, sleeve, 0.05, -0.16, 0.3); g.add(armR);
  if (id !== 'knife' && id !== 'pistol' && id !== 'revolver') { const hz = { sniper: -0.33, lmg: -0.42, rifle: -0.34, smg: -0.29 }[id] || -0.3; g.add(box(0.09, 0.09, 0.12, skin, -0.02, -0.075, hz)); g.add(box(0.11, 0.11, 0.4, sleeve, -0.12, -0.13, hz + 0.22)); }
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
  const rh = new THREE.Group(); rh.add(box(0.09, 0.09, 0.12, skin, 0, 0, 0), box(0.11, 0.11, 0.42, sleeve, -0.05, -0.06, 0.24));
  rh.children[1].rotation.x = 0.35; rh.visible = false; g.add(rh);
  const shell = box(0.035, 0.035, 0.08, lam(0xc0392b), 0, 0.05, 0); shell.visible = false; rh.add(shell);
  const mag = gun.getObjectByName('mag'), pump = gun.getObjectByName('pump'), bolt = gun.getObjectByName('bolt');
  Object.assign(g.userData, { lh, rh, shell, mag, pump, bolt, port: gun.getObjectByName('port'), magRest: mag ? mag.position.clone() : null, magRot: mag ? mag.rotation.x : 0, pumpRest: pump ? pump.position.clone() : null, boltRest: bolt ? bolt.position.clone() : null });
  return g;
}

// Pose de l'arme en main pendant la recharge (p de 0 à 1). Renvoie le décalage de l'arme.
// Chargeur : on penche l'arme, l'ancien chargeur tombe, la main en remet un, on le claque, on arme.
// Fusil à pompe : cartouches une à une puis coup de pompe. Revolver : barillet sorti, rechargé, refermé.
export function poseReload(g, id, p) {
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

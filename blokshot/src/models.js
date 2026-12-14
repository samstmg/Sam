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

// Arme en blocs. Le canon pointe vers -Z.
export function gunMesh(id, camo = 0x23262b) {
  const g = new THREE.Group(), dark = lam(camo), mid = lam(0x3d434b), wood = lam(0x7a4d2b), acc = lam(0xe0a92c);
  if (id === 'pistol') { g.add(box(0.07, 0.09, 0.28, dark, 0, 0, -0.08), box(0.06, 0.16, 0.08, mid, 0, -0.1, 0.02), named('mag', box(0.05, 0.15, 0.065, lam(0x2a2d33), 0, -0.1, 0.02))); }
  if (id === 'smg') { g.add(box(0.08, 0.11, 0.42, dark, 0, 0, -0.12), named('mag', box(0.05, 0.18, 0.06, mid, 0, -0.13, -0.12)), box(0.06, 0.13, 0.07, mid, 0, -0.1, 0.06), box(0.03, 0.03, 0.12, mid, 0, 0.0, -0.38)); }
  if (id === 'rifle') { g.add(box(0.08, 0.12, 0.62, dark, 0, 0, -0.18), named('mag', box(0.06, 0.2, 0.08, acc, 0, -0.15, -0.16)), box(0.07, 0.14, 0.2, wood, 0, -0.03, 0.18), box(0.03, 0.03, 0.2, mid, 0, 0.01, -0.58), box(0.03, 0.05, 0.05, mid, 0, 0.09, -0.1)); }
  if (id === 'shotgun') { g.add(box(0.09, 0.1, 0.7, dark, 0, 0.02, -0.25), named('pump', box(0.08, 0.08, 0.3, wood, 0, -0.06, -0.3)), box(0.08, 0.15, 0.24, wood, 0, -0.04, 0.16)); }
  if (id === 'sniper') { g.add(box(0.07, 0.1, 0.9, dark, 0, 0, -0.3), box(0.08, 0.14, 0.26, wood, 0, -0.03, 0.22), box(0.05, 0.06, 0.3, mid, 0, 0.1, -0.12), box(0.07, 0.07, 0.05, acc, 0, 0.1, -0.29), named('mag', box(0.06, 0.14, 0.06, mid, 0, -0.12, -0.05))); }
  if (id === 'revolver') { g.add(box(0.06, 0.06, 0.3, dark, 0, 0.02, -0.12), named('mag', box(0.09, 0.09, 0.1, mid, 0, 0, -0.02)), box(0.06, 0.16, 0.08, wood, 0, -0.1, 0.05)); }
  if (id === 'lmg') { g.add(box(0.1, 0.14, 0.72, dark, 0, 0, -0.2), named('mag', box(0.14, 0.16, 0.16, mid, 0, -0.14, -0.12)), box(0.06, 0.06, 0.26, mid, 0, 0.01, -0.68), box(0.08, 0.14, 0.22, dark, 0, -0.04, 0.24), box(0.02, 0.14, 0.02, mid, 0.04, -0.12, -0.5), box(0.02, 0.14, 0.02, mid, -0.04, -0.12, -0.5)); }
  if (id === 'knife') { g.add(box(0.035, 0.05, 0.12, wood, 0, 0, 0.04), box(0.015, 0.06, 0.24, lam(0xcfd6de), 0, 0.01, -0.14)); }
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
    this.gunHolder.clear(); const g = gunMesh(id, this.camo); g.scale.setScalar(1.6); this.gunHolder.add(g);
  }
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
    this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  }
}

// Arme à la première personne, avec des mains.
export function viewModel(id, camo, sleeveColor = 0x2b2f3a) {
  const g = new THREE.Group(), skin = lam(0xe8b88a), sleeve = lam(sleeveColor);
  const gun = gunMesh(id, camo); g.add(gun);
  const handR = box(0.09, 0.09, 0.12, skin, 0.02, -0.12, id === 'knife' ? 0.05 : 0.05); g.add(handR);
  const armR = box(0.11, 0.11, 0.4, sleeve, 0.05, -0.16, 0.3); g.add(armR);
  if (id !== 'knife' && id !== 'pistol' && id !== 'revolver') { const handL = box(0.09, 0.09, 0.12, skin, -0.02, -0.08, id === 'sniper' || id === 'lmg' ? -0.45 : -0.3); g.add(handL); g.add(box(0.11, 0.11, 0.4, sleeve, -0.12, -0.13, id === 'sniper' ? -0.2 : -0.08)); }
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95, depthWrite: false }));
  const tip = { pistol: -0.25, revolver: -0.28, smg: -0.46, rifle: -0.7, shotgun: -0.62, sniper: -0.77, lmg: -0.82, knife: 0 }[id];
  flash.position.set(0, 0.01, tip - 0.05); flash.visible = false; g.add(flash);
  g.userData.flash = flash;
  // Recharge : la main gauche (et un bout de manche) qui va chercher le chargeur
  const lh = g.children.filter(o => o !== gun && o !== handR && o !== armR && o !== flash);
  const rh = new THREE.Group(); rh.add(box(0.09, 0.09, 0.12, skin, 0, 0, 0), box(0.11, 0.11, 0.42, sleeve, -0.05, -0.06, 0.24));
  rh.children[1].rotation.x = 0.35; rh.visible = false; g.add(rh);
  const shell = box(0.035, 0.035, 0.08, lam(0xc0392b), 0, 0.05, 0); shell.visible = false; rh.add(shell);
  const mag = gun.getObjectByName('mag'), pump = gun.getObjectByName('pump');
  Object.assign(g.userData, { lh, rh, shell, mag, pump, magRest: mag ? mag.position.clone() : null, pumpRest: pump ? pump.position.clone() : null });
  return g;
}

// Pose de l'arme en main pendant la recharge (p de 0 à 1). Renvoie le décalage de l'arme.
// Chargeur : on penche l'arme, l'ancien chargeur tombe, la main en remet un, on le claque, on arme.
// Fusil à pompe : cartouches une à une puis coup de pompe. Revolver : barillet sorti, rechargé, refermé.
export function poseReload(g, id, p) {
  const u = g.userData, R = { x: 0, y: 0, z: 0, rx: 0, rz: 0 };
  if (u.mag) { u.mag.position.copy(u.magRest); u.mag.rotation.set(0, 0, 0); u.mag.visible = true; }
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
      if (p < 0.38) { u.mag.position.y = M.y - 0.45 * drop * drop; u.mag.rotation.x = 0.6 * drop; u.mag.visible = drop < 0.9; }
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

// Grenade (lancée).
export function nadeMesh() {
  const g = new THREE.Group();
  g.add(box(0.18, 0.22, 0.18, lam(0x3f5a32)), box(0.06, 0.06, 0.06, lam(0x9a9a95), 0, 0.14, 0), box(0.03, 0.03, 0.1, lam(0xe0a92c), 0.05, 0.14, 0));
  return g;
}

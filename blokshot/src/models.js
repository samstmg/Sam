// Personnages et armes en blocs.
import * as THREE from 'three';
import { PSCALE } from './data.js';

const lam = c => new THREE.MeshLambertMaterial({ color: c });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };

// Arme en blocs. Le canon pointe vers -Z.
export function gunMesh(id, camo = 0x23262b) {
  const g = new THREE.Group(), dark = lam(camo), mid = lam(0x3d434b), wood = lam(0x7a4d2b), acc = lam(0xe0a92c);
  if (id === 'pistol') { g.add(box(0.07, 0.09, 0.28, dark, 0, 0, -0.08), box(0.06, 0.16, 0.08, mid, 0, -0.1, 0.02)); }
  if (id === 'smg') { g.add(box(0.08, 0.11, 0.42, dark, 0, 0, -0.12), box(0.05, 0.18, 0.06, mid, 0, -0.13, -0.12), box(0.06, 0.13, 0.07, mid, 0, -0.1, 0.06), box(0.03, 0.03, 0.12, mid, 0, 0.0, -0.38)); }
  if (id === 'rifle') { g.add(box(0.08, 0.12, 0.62, dark, 0, 0, -0.18), box(0.06, 0.2, 0.08, acc, 0, -0.15, -0.16), box(0.07, 0.14, 0.2, wood, 0, -0.03, 0.18), box(0.03, 0.03, 0.2, mid, 0, 0.01, -0.58), box(0.03, 0.05, 0.05, mid, 0, 0.09, -0.1)); }
  if (id === 'shotgun') { g.add(box(0.09, 0.1, 0.7, dark, 0, 0.02, -0.25), box(0.08, 0.08, 0.3, wood, 0, -0.06, -0.3), box(0.08, 0.15, 0.24, wood, 0, -0.04, 0.16)); }
  if (id === 'sniper') { g.add(box(0.07, 0.1, 0.9, dark, 0, 0, -0.3), box(0.08, 0.14, 0.26, wood, 0, -0.03, 0.22), box(0.05, 0.06, 0.3, mid, 0, 0.1, -0.12), box(0.07, 0.07, 0.05, acc, 0, 0.1, -0.29), box(0.06, 0.14, 0.06, mid, 0, -0.12, -0.05)); }
  if (id === 'revolver') { g.add(box(0.06, 0.06, 0.3, dark, 0, 0.02, -0.12), box(0.09, 0.09, 0.1, mid, 0, 0, -0.02), box(0.06, 0.16, 0.08, wood, 0, -0.1, 0.05)); }
  if (id === 'lmg') { g.add(box(0.1, 0.14, 0.72, dark, 0, 0, -0.2), box(0.14, 0.16, 0.16, mid, 0, -0.14, -0.12), box(0.06, 0.06, 0.26, mid, 0, 0.01, -0.68), box(0.08, 0.14, 0.22, dark, 0, -0.04, 0.24), box(0.02, 0.14, 0.02, mid, 0.04, -0.12, -0.5), box(0.02, 0.14, 0.02, mid, -0.04, -0.12, -0.5)); }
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
    this.tag = nameSprite(name, team === 'r' ? '#ffb3ab' : team === 'b' ? '#b5d0ff' : '#ffffff'); this.tag.position.y = 2.25; this.root.add(this.tag);
    this.weapon = null; this.phase = 0; this.cr = 0; this.root.scale.setScalar(PSCALE);
    scene.add(this.root);
  }
  setWeapon(id) {
    if (this.weapon === id) return; this.weapon = id;
    this.gunHolder.clear(); const g = gunMesh(id, this.camo); g.scale.setScalar(1.6); this.gunHolder.add(g);
  }
  update(p, yaw, pitch, speed, dt, alive, crouch = 0) {
    this.root.visible = alive;
    this.cr += ((crouch ? 1 : 0) - this.cr) * Math.min(1, dt * 14);
    const c = this.cr, hip = 0.78 - 0.5 * c;
    this.upper.position.y = -0.5 * c; this.tag.position.y = 2.25 - 0.5 * c;
    this.legL.position.y = this.legR.position.y = hip; this.legL.scale.y = this.legR.scale.y = hip / 0.78;
    this.root.position.set(p[0], p[1], p[2]); this.root.rotation.y = yaw;
    this.head.rotation.x = Math.max(-0.6, Math.min(0.6, pitch));
    this.armR.rotation.x = -1.3 - pitch * 0.8; this.armL.rotation.x = -1.2 - pitch * 0.8;
    this.phase += dt * speed * 1.6;
    const sw = Math.min(1, speed / 5) * 0.7;
    this.legL.rotation.x = Math.sin(this.phase) * sw; this.legR.rotation.x = -Math.sin(this.phase) * sw;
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
  return g;
}

// Grenade (lancée).
export function nadeMesh() {
  const g = new THREE.Group();
  g.add(box(0.18, 0.22, 0.18, lam(0x3f5a32)), box(0.06, 0.06, 0.06, lam(0x9a9a95), 0, 0.14, 0), box(0.03, 0.03, 0.1, lam(0xe0a92c), 0.05, 0.14, 0));
  return g;
}

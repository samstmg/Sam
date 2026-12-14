// Images faites à partir des vrais modèles 3D (une seule fois, au démarrage) :
// icônes d'armes (silhouette blanche et en couleur), portraits des tenues, armes en camouflage, plans des cartes.
import * as THREE from 'three';
import { gunMesh, nadeMesh, Character } from './models.js';

const ICON = { w: 0, c: {}, s: {}, sk: {}, cm: {}, map: {} };
export default ICON;

let R = null;
function renderer(w, h) {
  if (!R) { const c = document.createElement('canvas'); R = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); R.outputColorSpace = THREE.SRGBColorSpace; }
  R.setPixelRatio(1); R.setSize(w, h, false); R.setClearColor(0x000000, 0); return R;
}
function done() { if (R) { R.dispose(); R.forceContextLoss(); R = null; } }
function lights(sc) { sc.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 1.8); d.position.set(2, 3, 2); sc.add(d); }
function freeObj(o) { o.traverse(x => { if (x.geometry && !x.isSprite) x.geometry.dispose(); if (x.material && !x.isSprite) x.material.dispose(); }); }

// Arme vue de profil, canon vers la droite
function shootGun(obj, w, h, white) {
  const sc = new THREE.Scene(); lights(sc); sc.add(obj);
  if (white) obj.traverse(o => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: o.material.transparent, opacity: o.material.transparent ? 0 : 1 }); });
  obj.rotation.y = 0; obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj), sz = b.getSize(new THREE.Vector3()), ct = b.getCenter(new THREE.Vector3());
  const half = Math.max(sz.z / 2 * h / w, sz.y / 2) * 1.12;
  const cam = new THREE.OrthographicCamera(-half * w / h, half * w / h, half, -half, 0.01, 10);
  cam.position.set(ct.x + 3, ct.y, ct.z); cam.lookAt(ct);
  const r = renderer(w, h); r.render(sc, cam); const url = r.domElement.toDataURL('image/png');
  freeObj(obj); return url;
}

export function buildIcons(WEAPONS, SKINS, CAMOS) {
  try {
    for (const id in WEAPONS) {
      const mk = () => id === 'nade' ? nadeMesh() : gunMesh(id);
      ICON.s[id] = shootGun(mk(), 192, 64, true);
      ICON.c[id] = shootGun(id === 'nade' ? nadeMesh() : gunMesh(id), 256, 96, false);
    }
    for (const k of CAMOS) ICON.cm[k.id] = shootGun(gunMesh('rifle', k.color), 192, 72, false);
    // Portraits : buste du personnage, de trois quarts
    for (const k of SKINS) {
      const sc = new THREE.Scene(); lights(sc);
      const ch = new Character(sc, 'Recrue', 'n', k, 0x23262b, { preview: true });
      ch.setWeapon('rifle'); ch.blob.visible = false;
      ch.update([0, 0, 0], Math.PI + 0.45, 0.05, 0, 1 / 30, true);
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(1.1, 2.15, 2.6); cam.lookAt(0.05, 1.75, 0);
      const r = renderer(160, 160); r.render(sc, cam); ICON.sk[k.id] = r.domElement.toDataURL('image/png');
      ch.dispose(sc);
    }
  } catch (e) { console.warn('icônes', e); }
  done();
}

// Plan vu de dessus (sert à la minicarte et aux miniatures du salon). px = pixels par mètre.
const PLAN_COL = { floor: '#3b3f47', asphalt: '#2c2f36', sand: '#8a7a5a', wall: '#cfc8ba', brick: '#b0614a', concrete: '#a3a39e', metal: '#6a7480', crate: '#c08a40', wood: '#90603a', carR: '#d24a44', carB: '#3f7fc8', accent: '#e0a92c', camo: '#6a7650', sandbag: '#b8a070', contR: '#b0503a', contG: '#5a8a54', lamp: '#ffe2a0', neonP: '#ff4fd8', neonB: '#46d8ff' };
export function planCanvas(map, px) {
  const [W, H] = map.size, c = document.createElement('canvas');
  c.width = Math.ceil((W + 2) * px); c.height = Math.ceil((H + 2) * px);
  const g = c.getContext('2d'), ox = (W / 2 + 1) * px, oz = (H / 2 + 1) * px;
  const list = map.boxes.filter(b => b[1] >= -0.5).sort((a, b) => (a[1] + a[4]) - (b[1] + b[4]));
  g.fillStyle = PLAN_COL[(map.boxes.find(b => b[1] < 0) || [])[6]] || '#3b3f47'; g.fillRect(0, 0, c.width, c.height);
  for (const [cx, y, cz, sx, sy, sz, m] of list) {
    const top = y + sy, x = ox + (cx - sx / 2) * px, z = oz + (cz - sz / 2) * px, w = sx * px, h = sz * px;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + px * 0.25, z + px * 0.25, w, h);
    const col = new THREE.Color(PLAN_COL[m] || '#888888'); col.multiplyScalar(0.75 + Math.min(0.45, top * 0.06));
    g.fillStyle = '#' + col.getHexString(); g.fillRect(x, z, w, h);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = Math.max(1, px * 0.08); g.strokeRect(x, z, w, h);
  }
  return { canvas: c, ox, oz, px };
}
export function mapThumb(map) {
  if (ICON.map[map.id]) return ICON.map[map.id];
  const P = planCanvas(map, 3), c = document.createElement('canvas'); c.width = 240; c.height = 150;
  const g = c.getContext('2d'), k = Math.min(c.width / P.canvas.width, c.height / P.canvas.height);
  const sky = new THREE.Color(map.env ? map.env.top : map.sky), hor = new THREE.Color(map.env ? map.env.hor : map.fog);
  const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#' + sky.getHexString()); gr.addColorStop(1, '#' + hor.getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  const w = P.canvas.width * k, h = P.canvas.height * k;
  g.drawImage(P.canvas, (c.width - w) / 2, (c.height - h) / 2, w, h);
  return ICON.map[map.id] = c.toDataURL('image/png');
}

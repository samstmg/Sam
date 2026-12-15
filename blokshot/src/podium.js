// Podium animé de l'écran de fin : les 3 premiers, debout, qui font des émotes.
import * as THREE from 'three';
import { Character } from './models.js';

let R = null, scene = null, cam = null, chars = [], raf = 0, canvas = null, last = 0;
const SLOTS = [[0, 0.32], [-1.75, 0], [1.75, -0.12]]; // 1er au milieu (plus haut), 2e à gauche, 3e à droite
const IDLE = ['victoire', 'bravo', 'salut'];

function setup(cv) {
  canvas = cv;
  R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404858, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(2, 5, 6); scene.add(d);
  cam = new THREE.PerspectiveCamera(26, 2.4, 0.1, 50);
  cam.position.set(0, 1.55, 8.4); cam.lookAt(0, 1.05, 0);
}
function clear() { for (const c of chars) c.ch.dispose(scene); chars = []; }

// e : [{ name, look, camo, emote }] dans l'ordre 1er, 2e, 3e
export function podiumShow(cv, e) {
  if (!R || canvas !== cv) { if (R) { R.dispose(); clear(); } setup(cv); }
  clear();
  e.slice(0, 3).forEach((x, i) => {
    const ch = new Character(scene, x.name, 'n', x.look, x.camo, { preview: true });
    ch.setWeapon('rifle'); ch.blob.visible = false;
    chars.push({ ch, x: SLOTS[i][0], y: SLOTS[i][1], emote: x.emote || IDLE[i], until: 0, base: IDLE[i] });
  });
  cancelAnimationFrame(raf); last = performance.now(); loop();
}
export function podiumEmote(i, e) { const c = chars[i]; if (c) { c.emote = e; c.until = performance.now() + 4000; c.ch.emoOn = null; } }
export function podiumStop() { cancelAnimationFrame(raf); raf = 0; }

function loop() {
  raf = requestAnimationFrame(loop);
  if (!canvas || !canvas.isConnected || canvas.offsetParent === null) { podiumStop(); return; }
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w && h && (canvas.width !== Math.round(w * R.getPixelRatio()) || canvas.height !== Math.round(h * R.getPixelRatio()))) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t;
  for (const c of chars) {
    if (c.until && t > c.until) { c.until = 0; c.emote = c.base; }
    c.ch.emote = c.emote;
    c.ch.update([c.x, c.y, 0], Math.PI, 0, 0, dt, true);
  }
  R.render(scene, cam);
}

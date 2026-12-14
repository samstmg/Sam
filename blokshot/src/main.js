// Blokshot : boucle de jeu, joueurs, bots, modes, réseau et interface.
import * as THREE from 'three';
import { PSCALE, WEAPONS, PRIMARIES, SECONDARIES, MODES, MAPS, GUN_LADDER, GUN_KILLS, NADE, STREAKS, XP, levelOf, SKINS, CAMOS, skinOf, camoOf } from './data.js';
import { World, rayPlayer } from './world.js';
import { Character, viewModel, nadeMesh, teamColor, poseReload, poseCycle } from './models.js';
import { initAudio, setVolume, SFX } from './audio.js';
import * as NET from './net.js';

const VERSION = 4;
const $ = id => document.getElementById(id);
const now = () => performance.now() / 1000;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ld = (k, d) => { try { const v = localStorage.getItem('blokshot-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const sv = (k, v) => { try { localStorage.setItem('blokshot-' + k, JSON.stringify(v)); } catch (e) { } };
const r2 = x => Math.round(x * 100) / 100;
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const cleanName = s => (s || '').replace(/[<>"'&]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);

const EYE = 1.6, EYE_CR = 1.08, RAD = 0.35, HGT = 1.8, HGT_CR = 1.2, SPEED = 7.2, GRAV = 25, JUMP = 8.7, NGRAV = 20;
const BOT_NAMES = ['Hugo', 'Inès', 'Karim', 'Léna', 'Nora', 'Yanis', 'Chloé', 'Malik', 'Zoé', 'Sacha'];
// Bots : temps de réaction, imprécision, vitesse pour tourner, dégâts (x), cadence (x plus lent),
// distance de vue, balles par rafale, envie de lancer une grenade.
const DIFF = [
  { react: 1.2, err: 0.12, turn: 2.2, dmg: 0.45, rate: 1.9, sight: 38, burst: 3, nade: 0 },
  { react: 0.8, err: 0.08, turn: 3.2, dmg: 0.65, rate: 1.45, sight: 55, burst: 5, nade: 0.1 },
  { react: 0.5, err: 0.05, turn: 4.5, dmg: 0.85, rate: 1.15, sight: 75, burst: 8, nade: 0.18 }
];
const TOUCH = matchMedia('(pointer:coarse)').matches && 'ontouchstart' in window;

// hfov = champ de vision horizontal (degrés), le même sur ordinateur et sur téléphone.
const SET = Object.assign({ sens: 1, hfov: 100, vol: 0.6, auto: true }, ld('set', {}));
const PROT = 1.2; // protection après l'apparition (s)
// Tir automatique activé par défaut partout (une fois, même pour ceux qui l'avaient déjà réglé).
if (!SET.autoV2) { SET.auto = true; SET.autoV2 = 1; sv('set', SET); }
// Profil du joueur (gardé sur l'appareil) : XP, tenue, camouflage, statistiques.
const PROF = Object.assign({ xp: 0, skin: 'recrue', camo: 'acier', kills: 0, games: 0, wins: 0 }, ld('prof', {}));
const myLvl = () => levelOf(PROF.xp).lvl;
if (skinOf(PROF.skin).lvl > myLvl()) PROF.skin = 'recrue';
if (camoOf(PROF.camo).lvl > myLvl()) PROF.camo = 'acier';
const saveProf = () => sv('prof', PROF);
setVolume(SET.vol);

/* ---------- Rendu ---------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// Résolution : baissée toute seule si l'appareil rame (moins d'images par seconde = plus de latence).
const PR_MAX = Math.min(devicePixelRatio, TOUCH ? 1.25 : 1.5);
let pr = PR_MAX, prAcc = 0, prN = 0;
renderer.setPixelRatio(pr);
renderer.autoClear = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400); camera.rotation.order = 'YXZ';
const DEG = Math.PI / 180;
// Champ de vision vertical de base, tiré du réglage horizontal et de la forme de l'écran.
function baseFov() { return clamp(2 * Math.atan(Math.tan(SET.hfov * DEG / 2) / (camera.aspect || 1)) / DEG, 35, 100); }
// Champ de vision quand on vise : grossissement de l'arme.
function zoomFov(W) { return 2 * Math.atan(Math.tan(baseFov() * DEG / 2) / (W.ads || 1.3)) / DEG; }
const hemi = new THREE.HemisphereLight(0xffffff, 0x6b6150, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(30, 60, 20); scene.add(sun);
// Lueur du coup de feu (toujours présente, éteinte entre deux tirs : pas de recalcul des matières)
const muzLight = new THREE.PointLight(0xffc070, 0, 9, 2); scene.add(muzLight);
function setWorld(map) { G.world = new World(scene, map); const L = map.light || {}; hemi.intensity = L.hemi != null ? L.hemi : 1.2; sun.intensity = L.sun != null ? L.sun : 1.5; sun.color.setHex(L.sunColor || 0xffffff); }
const vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
vmScene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 1.3)); { const l = new THREE.DirectionalLight(0xffffff, 1.1); l.position.set(1, 2, 1); vmScene.add(l); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = vmCam.aspect = w / h; camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ---------- État ---------- */
const G = {
  phase: 'menu', online: false, host: true, net: null, code: '',
  room: Object.assign({ map: 'warehouse', mode: 'ffa', bots: 5, diff: 1 }, ld('room', {})),
  myId: 'h', players: new Map(), world: null, scores: { r: 0, b: 0 }, endsAt: 0, tl: 0,
  peers: new Map(), nextId: 1, lastEnd: null, nades: new Map(), nadeId: 1
};
if (!MAPS[G.room.map]) G.room.map = 'warehouse'; if (!MODES[G.room.mode]) G.room.mode = 'ffa';
const ME = { sec: SECONDARIES.includes(ld('sec', 'pistol')) ? ld('sec', 'pistol') : 'pistol', nades: 0, nadeCd: 0, throwT: 0, slideCd: 0, eyeH: EYE, shake: 0, xpGain: 0, mk: 0, played: false, slot: 1, ammo: {}, reloadEnd: 0, reloadW: null, nextShot: 0, zoom: false, switchEnd: 0, prim: PRIMARIES.includes(ld('prim', 'rifle')) ? ld('prim', 'rifle') : 'rifle', kick: 0, bob: 0, stepT: 0, vm: null, vmW: null, firing: false, life: 0, deathCam: null, killer: '' };
const me = () => G.players.get(G.myId);
const teamsOn = () => MODES[G.room.mode].teams;
const ally = (a, b) => teamsOn() && a.team === b.team;

function mkPlayer(id, name, team, bot) {
  return { id, name, team, bot: !!bot, sec: 'pistol', cr: 0, slideT: 0, coy: 0, streak: 0, nades: 0, sk: 'recrue', cm: 'acier', lv: 1, p: [0, -100, 0], rp: [0, -100, 0], v: [0, 0, 0], ground: false, yaw: 0, pitch: 0, hp: 100, alive: false, w: 'pistol', prim: 'rifle', kills: 0, deaths: 0, lvl: 0, gk: 0, an: 0, respawnAt: 0, lastHurt: 0, prot: 0, life: 0, buf: [], char: null, charKey: '', ai: null, mag: 0, nextShot: 0 };
}

/* ---------- Armes du joueur ---------- */
function weaponsOf(P) {
  const m = G.room.mode;
  if (m === 'gun') return { 1: GUN_LADDER[Math.min(P.lvl, GUN_LADDER.length - 1)], 3: 'knife' };
  if (m === 'snipe') return { 1: 'sniper', 3: 'knife' };
  return { 1: P.prim, 2: P.sec || 'pistol', 3: 'knife' };
}
function curW() { const P = me(), ws = weaponsOf(P); return ws[ME.slot] || ws[1]; }
function resetAmmo() { ME.ammo = {}; for (const k in WEAPONS) ME.ammo[k] = WEAPONS[k].mag; ME.reloadEnd = 0; }
function selectSlot(n) {
  const P = me(); if (!P || !P.alive) return;
  const ws = weaponsOf(P); if (!ws[n] || n === ME.slot) return;
  ME.slot = n; ME.switchEnd = now() + SWITCH; ME.reloadEnd = 0; ME.reloadW = null; ME.zoom = false; SFX.ui();
}
const SWITCH = 0.15; // temps pour sortir une arme (s)
function cycleSlot(d) { const P = me(); if (!P) return; const ks = Object.keys(weaponsOf(P)).map(Number); let i = ks.indexOf(ME.slot); i = (i + d + ks.length) % ks.length; selectSlot(ks[i]); }
function reload() {
  const P = me(), w = curW(), W = WEAPONS[w];
  if (!P || !P.alive || W.melee || ME.ammo[w] >= W.mag || now() < ME.reloadEnd) return;
  ME.reloadEnd = now() + W.reload; ME.reloadW = w; ME.zoom = false; SFX.reload();
}

/* ---------- Déplacement (joueurs et bots) ---------- */
const hgt = P => P.cr ? HGT_CR : HGT;
const eyeOf = P => P.cr ? EYE_CR : EYE;
function stepAxis(P, a, d) {
  if (!d) return;
  const W = G.world, H = hgt(P); P.p[a] += d;
  let b = W.overlaps(P.p[0], P.p[1], P.p[2], RAD, H), guard = 0;
  while (b && guard++ < 4) {
    const up = b.max[1] - P.p[1];
    if ((P.ground || P.coy > 0) && up > 0 && up <= 0.55 && !W.overlaps(P.p[0], b.max[1] + 0.001, P.p[2], RAD, H)) { P.p[1] = b.max[1] + 0.001; break; }
    P.p[a] = d > 0 ? b.min[a] - RAD - 0.001 : b.max[a] + RAD + 0.001; P.v[a] = 0;
    b = W.overlaps(P.p[0], P.p[1], P.p[2], RAD, H);
  }
}
// Déplacement : au sol on suit la direction voulue ; en l'air on garde son élan (on peut l'orienter) ;
// en glissade on file tout droit en ralentissant.
function move(P, wx, wz, jump, dt, mul) {
  const tx = wx * SPEED * mul, tz = wz * SPEED * mul;
  if (P.slideT > 0) {
    P.slideT -= dt; const f = Math.exp(-1.4 * dt); P.v[0] *= f; P.v[2] *= f;
    if (!P.ground) P.slideT = 0;
  } else if (P.ground) {
    const acc = 70 * dt; P.v[0] += clamp(tx - P.v[0], -acc, acc); P.v[2] += clamp(tz - P.v[2], -acc, acc);
  } else {
    const L = Math.hypot(wx, wz);
    if (L > 0.01) { const ux = wx / L, uz = wz / L, cur = P.v[0] * ux + P.v[2] * uz, add = clamp(SPEED * mul * L - cur, 0, 34 * dt); P.v[0] += ux * add; P.v[2] += uz * add; }
    const sp = Math.hypot(P.v[0], P.v[2]), lim = Math.max(SPEED * mul, sp - 4 * dt);
    if (sp > lim) { P.v[0] *= lim / sp; P.v[2] *= lim / sp; }
  }
  let jumped = false;
  P.coy = P.ground ? 0.1 : Math.max(0, P.coy - dt);
  if ((P.ground || P.coy > 0) && jump && P.v[1] <= 0.5) { P.v[1] = JUMP; P.ground = false; P.coy = 0; P.slideT = 0; jumped = true; }
  P.v[1] = Math.max(-40, P.v[1] - GRAV * dt);
  stepAxis(P, 0, P.v[0] * dt); stepAxis(P, 2, P.v[2] * dt);
  const H = hgt(P);
  P.p[1] += P.v[1] * dt; P.ground = false;
  let b = G.world.overlaps(P.p[0], P.p[1], P.p[2], RAD, H), guard = 0;
  while (b && guard++ < 3) {
    if (P.v[1] <= 0) { P.p[1] = b.max[1]; P.ground = true; } else P.p[1] = b.min[1] - H - 0.001;
    P.v[1] = 0; b = G.world.overlaps(P.p[0], P.p[1], P.p[2], RAD, H);
  }
  P.an = Math.hypot(P.v[0], P.v[2]);
  return jumped;
}
// S'accroupir (et glisser si on court) ; se relever seulement s'il y a la place.
function setCrouch(P, want) {
  if (want && !P.cr) {
    P.cr = 1;
    if (P.ground && Math.hypot(P.v[0], P.v[2]) > 5.2 && now() > ME.slideCd) {
      const sp = Math.hypot(P.v[0], P.v[2]), k = Math.min(12.5, sp * 1.5) / sp;
      P.v[0] *= k; P.v[2] *= k; P.slideT = 0.75; ME.slideCd = now() + 1.1; SFX.slide();
    }
  } else if (!want && P.cr && !G.world.overlaps(P.p[0], P.p[1] + 0.01, P.p[2], RAD, HGT)) { P.cr = 0; P.slideT = 0; }
}
function dirFrom(yaw, pitch, spread) {
  if (spread > 0) { const r = spread * Math.sqrt(Math.random()), a = Math.random() * Math.PI * 2; yaw += r * Math.cos(a); pitch += r * Math.sin(a); }
  const cp = Math.cos(pitch); return [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
}

/* ---------- Tir (commun) : renvoie les cibles touchées et le point d'impact ---------- */
function shoot(P, wid, spread) {
  const W = WEAPONS[wid], eye = [P.p[0], P.p[1] + eyeOf(P), P.p[2]], hits = new Map();
  let end = null;
  if (W.melee) {
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    for (const o of G.players.values()) {
      if (o === P || !o.alive || ally(P, o)) continue;
      const dx = o.rp[0] - P.p[0], dz = o.rp[2] - P.p[2], dy = o.rp[1] - P.p[1], dd = Math.hypot(dx, dz);
      if (dd > W.range || Math.abs(dy) > 1.6) continue;
      if ((dx * fx + dz * fz) / (dd || 1) > 0.72 && G.world.sees(eye, [o.rp[0], o.rp[1] + (1.2 - 0.5 * (o.cr || 0)) * PSCALE, o.rp[2]])) { hits.set(o.id, { n: 1, h: 0 }); break; }
    }
    return { hits, end, eye };
  }
  for (let i = 0; i < (W.pellets || 1); i++) {
    const d = dirFrom(P.yaw, P.pitch, spread), tw = G.world.ray(eye, d, W.range), nw = G.world.lastN;
    let best = null, bo = null;
    for (const o of G.players.values()) {
      if (o === P || !o.alive || o.pk || ally(P, o)) continue;
      const r = rayPlayer(eye, d, o.rp, best ? best.t : tw, o.cr || 0);
      if (r) { best = r; bo = o; }
    }
    const t = best ? best.t : tw, e = [eye[0] + d[0] * t, eye[1] + d[1] * t, eye[2] + d[2] * t];
    if (!end) end = e;
    if (bo) { const h = hits.get(bo.id) || { n: 0, h: 0 }; h.n++; if (best.head) h.h++; hits.set(bo.id, h); puff(e, bo.team === 'b' ? 0x3b78d6 : bo.team === 'r' ? 0xd2483f : 0xe8b88a, 4); }
    else if (tw < W.range) { puff(e, 0xcfcac0, 3); if (P.id === G.myId) bulletHole(e, nw); }
  }
  return { hits, end, eye };
}
function dmgOf(wid, n, h) { const W = WEAPONS[wid]; const d = G.room.mode === 'snipe' && wid === 'sniper' ? 150 : W.dmg; return (n - h) * d + h * d * W.head; }

/* ---------- Effets ---------- */
const fx = [];
const tracerMat = new THREE.LineBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.9 });
function tracer(a, b) {
  if (!a || !b) return;
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
  const l = new THREE.Line(g, tracerMat); scene.add(l); fx.push({ o: l, t: 0.07 });
}
const puffGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
function puff(p, color, n) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color })); m.position.set(p[0], p[1], p[2]); scene.add(m);
    fx.push({ o: m, t: 0.35, v: [(Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3] });
  }
}
function updateFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t -= dt;
    if (f.grow) { f.o.scale.setScalar(f.o.scale.x + f.grow * dt); f.o.material.opacity = Math.max(0, f.t / 0.4 * 0.85); }
    if (f.v) { f.v[1] -= 9 * dt; f.o.position.x += f.v[0] * dt; f.o.position.y += f.v[1] * dt; f.o.position.z += f.v[2] * dt; }
    if (f.t <= 0) { scene.remove(f.o); if (f.o.geometry !== puffGeo) f.o.geometry.dispose(); if (f.o.material !== tracerMat) f.o.material.dispose(); fx.splice(i, 1); }
  }
}
function clearFx() { while (fx.length) { const f = fx.pop(); scene.remove(f.o); if (f.o.geometry !== puffGeo) f.o.geometry.dispose(); if (f.o.material !== tracerMat) f.o.material.dispose(); } }
function muzzle() {
  const P = me(), f = dirFrom(P.yaw, P.pitch, 0), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  return [P.p[0] + f[0] * 0.7 + rx * 0.22, P.p[1] + eyeOf(P) + f[1] * 0.7 - 0.18, P.p[2] + f[2] * 0.7 + rz * 0.22];
}

/* ---------- Douilles et impacts ---------- */
// Douilles éjectées de l'arme en main (dans la scène de l'arme, devant la caméra).
const shells = [];
const shellGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.032, 6), shellBig = new THREE.CylinderGeometry(0.012, 0.012, 0.045, 8);
const brassMat = new THREE.MeshPhongMaterial({ color: 0xd4aa4f, shininess: 80, specular: 0x666666 }), redMat = new THREE.MeshLambertMaterial({ color: 0xb8302a });
function ejectShell(wid) {
  const vm = ME.vm, port = vm && vm.userData.port; if (!port) return;
  vm.updateMatrixWorld(true);
  const m = new THREE.Mesh(wid === 'shotgun' ? shellBig : shellGeo, wid === 'shotgun' ? redMat : brassMat);
  port.getWorldPosition(m.position); m.rotation.set(Math.random() * 3, Math.random() * 3, Math.PI / 2);
  vmScene.add(m);
  shells.push({ m, v: [1.1 + Math.random() * 0.7, 0.9 + Math.random() * 0.6, 0.25 + Math.random() * 0.3], s: [8 + Math.random() * 14, 6 + Math.random() * 10], t: 0.55 });
  if (shells.length > 24) { const o = shells.shift(); vmScene.remove(o.m); }
}
function updateShells(dt) {
  for (let i = shells.length - 1; i >= 0; i--) {
    const o = shells[i]; o.t -= dt; o.v[1] -= 7 * dt;
    o.m.position.x += o.v[0] * dt; o.m.position.y += o.v[1] * dt; o.m.position.z += o.v[2] * dt;
    o.m.rotation.x += o.s[0] * dt; o.m.rotation.y += o.s[1] * dt;
    if (o.t <= 0) { vmScene.remove(o.m); shells.splice(i, 1); }
  }
}
// Trous de balle sur les murs (les plus vieux s'effacent).
const holes = [], holeGeo = new THREE.PlaneGeometry(0.09, 0.09);
const holeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const g = x.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, 'rgba(10,10,10,1)'); g.addColorStop(0.35, 'rgba(25,22,20,.9)'); g.addColorStop(1, 'rgba(40,35,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const holeMat = new THREE.MeshBasicMaterial({ map: holeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
function bulletHole(p, n) {
  if (!n) return;
  const m = new THREE.Mesh(holeGeo, holeMat);
  m.position.set(p[0] + n[0] * 0.01, p[1] + n[1] * 0.01, p[2] + n[2] * 0.01);
  m.lookAt(p[0] + n[0], p[1] + n[1], p[2] + n[2]); m.rotateZ(Math.random() * 6);
  scene.add(m); holes.push(m);
  if (holes.length > 40) scene.remove(holes.shift());
}
function clearHoles() { while (holes.length) scene.remove(holes.pop()); while (shells.length) vmScene.remove(shells.pop().m); }

/* ---------- Tir du joueur local ---------- */
// Dispersion du tir local : plus serrée en visant, accroupi, et pour le premier tir après une pause.
function mySpread(P, W, t) {
  const moving = Math.min(1, Math.hypot(P.v[0], P.v[2]) / SPEED);
  let sp = W.zoom ? (ME.zoom ? W.spread : W.hip) : W.spread * (ME.zoom ? 0.55 : 1);
  sp += W.move * moving * (ME.zoom ? 0.5 : 1) + (P.ground ? 0 : 0.025);
  if (P.cr && P.slideT <= 0) sp *= 0.7;
  if (!W.pellets && t - (ME.lastShot || 0) >= 0.4) sp *= 0.3; // premier tir précis
  return sp;
}
// Renvoie true si l'arme a tiré.
function fire() {
  const P = me(), t = now(); if (!P || !P.alive || G.phase !== 'play') return false;
  const wid = curW(), W = WEAPONS[wid];
  if (t < ME.nextShot || t < ME.switchEnd) return false;
  if (t < ME.reloadEnd) {
    // Tirer coupe le rechargement s'il reste des balles dans le chargeur
    if (ME.reloadW === wid && ME.ammo[wid] > 0) { ME.reloadEnd = 0; ME.reloadW = null; } else return false;
  }
  if (!W.melee && ME.ammo[wid] <= 0) { SFX.empty(); ME.nextShot = t + 0.25; reload(); return false; }
  // Cadence exacte : si on tire en continu, le tir suivant part pile à l'heure (même entre deux images)
  ME.nextShot = (t - ME.nextShot < 0.1 ? ME.nextShot : t) + W.rate; if (!W.melee) ME.ammo[wid]--;
  const spread = mySpread(P, W, t);
  ME.lastShot = t; ME.buf = 0;
  P.rp = P.p;
  const { hits, end, eye } = shoot(P, wid, spread);
  SFX.shot(W); ME.kick = 1;
  if (ME.vm && ME.vm.userData.flash && !W.melee) { const fl = ME.vm.userData.flash; fl.visible = true; fl.rotation.z = Math.random() * 3; fl.scale.setScalar(0.8 + Math.random() * 0.45); ME.flashT = 0.045; }
  if (!W.melee) { const mz = muzzle(); muzLight.position.set(mz[0], mz[1], mz[2]); muzLight.intensity = 14; ME.lightT = 0.05; }
  if (wid === 'sniper' || wid === 'shotgun') ME.cyc = { t, d: W.rate * (wid === 'sniper' ? 0.85 : 0.7), w: wid, ej: false };
  else if (!W.melee && wid !== 'revolver') ejectShell(wid);
  if (end) { tracer(muzzle(), end); sendShot(eye, end, wid); }
  let any = false, head = false;
  for (const [id, h] of hits) {
    any = true; if (h.h) head = true;
    const v = G.players.get(id); if (v && v.char) v.char.hitFlash();
    if (G.host) hostHit(P, id, h.n, h.h, wid);
    else { G.net.send({ t: 'hit', id, n: h.n, hh: h.h, w: wid }); if (v) predictHit(v, dmgOf(wid, h.n, h.h), wid, h.h > 0); }
  }
  if (any) { hitMarker(head); SFX.hit(head); }
  P.pitch = clamp(P.pitch + W.recoil * (ME.zoom ? 0.5 : 1), -1.5, 1.5); P.yaw += (Math.random() - 0.5) * W.recoil * 0.4;
  if (!W.melee && ME.ammo[wid] === 0) reload();
  return true;
}
// En ligne (invité) : l'hôte décide, mais on montre l'élimination tout de suite si nos dégâts suffisent.
// Si l'hôte ne la confirme pas vite, l'ennemi réapparaît.
function predictHit(v, amount, wid, head) {
  if (!v.alive || v.pk || now() < (v.prot || 0)) return;
  v.hp = Math.max(0, v.hp - amount);
  if (v.hp > 0) return;
  v.pk = now();
  puff([v.rp[0], v.rp[1] + 1.1 * PSCALE, v.rp[2]], v.team === 'b' ? 0x3b78d6 : v.team === 'r' ? 0xd2483f : 0xe8b88a, 10);
  SFX.kill(); showMsg(head ? 'Tir à la tête !' : 'Éliminé : ' + v.name, 1.2);
}
// Le viseur est-il sur un ennemi visible, à portée de l'arme ?
// Renvoie l'ennemi visé (ou proche du viseur) et le point à viser, sinon null.
function aimTarget(P) {
  const W = WEAPONS[curW()], eye = [P.p[0], P.p[1] + eyeOf(P), P.p[2]], d = dirFrom(P.yaw, P.pitch, 0);
  const maxT = Math.min(W.range, 320), tw = G.world.ray(eye, d, maxT);
  let best = null;
  for (const o of G.players.values()) {
    if (o === P || !o.alive || o.pk || ally(P, o) || now() < (o.prot || 0)) continue;
    const chest = [o.rp[0], o.rp[1] + (1.05 - 0.5 * (o.cr || 0)) * PSCALE, o.rp[2]];
    if (rayPlayer(eye, d, o.rp, tw, o.cr || 0)) return { o, pt: chest, ang: 0 };
    // Tolérance : environ 0,9 m autour du torse (plus large de près), sans traverser un mur
    const v = [chest[0] - eye[0], chest[1] - eye[1], chest[2] - eye[2]], L = Math.hypot(v[0], v[1], v[2]);
    if (L > maxT || L < 0.5) continue;
    const ang = Math.acos(clamp((v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / L, -1, 1)), tol = Math.max(0.035, Math.atan((TOUCH ? 1.0 : 0.8) / L));
    if (ang < tol && (!best || ang < best.ang) && G.world.sees(eye, chest)) best = { o, pt: chest, ang };
  }
  return best;
}
function sendShot(o, e, w) {
  const m = { t: 'shot', k: G.myId, o: o.map(r2), e: e.map(r2), w };
  if (G.online) { if (G.host) G.net.all(m); else G.net.send(m); }
}

/* ---------- Hôte : règles du jeu ---------- */
function emit(m) { if (G.online && G.host) G.net.all(m); onMsg(m, true); }
function hostHit(shooter, id, n, hh, wid) {
  const v = G.players.get(id), W = WEAPONS[wid];
  if (!v || !v.alive || !shooter.alive || !W) return;
  if (!Object.values(weaponsOf(shooter)).includes(wid)) return;
  n = clamp(n | 0, 1, W.pellets || 1); hh = clamp(hh | 0, 0, n);
  if (dist(shooter.p, v.p) > W.range + 4) return;
  hurt(v, shooter, dmgOf(wid, n, hh), hh > 0, wid);
}
function hurt(v, k, amount, head, wid) {
  if (!v.alive || now() < v.prot) return;
  if (k && k !== v && ally(k, v)) return;
  v.hp = Math.max(0, v.hp - amount); v.lastHurt = now();
  if (v.bot && v.ai && k && k !== v) { v.ai.by = k; v.ai.byT = now(); }
  emit({ t: 'dmg', v: v.id, k: k ? k.id : null, hp: Math.round(v.hp), h: head ? 1 : 0 });
  if (v.hp <= 0) killP(v, k, wid, head);
}
function killP(v, k, wid, head) {
  v.alive = false; v.hp = 0; v.deaths++; v.respawnAt = now() + 3; v.streak = 0; v.cr = 0;
  let st = 0;
  if (k && k !== v) {
    k.kills++; if (teamsOn()) G.scores[k.team]++;
    st = ++k.streak; const R = STREAKS[st];
    if (R && k.alive) { if (NADE.modes.includes(G.room.mode)) k.nades += R.nade; if (R.heal) k.hp = 100; }
    if (G.room.mode === 'gun') {
      if (wid === 'knife' && v.lvl > 0) { v.lvl--; v.gk = 0; }
      k.gk++; const need = GUN_LADDER[k.lvl] === 'knife' ? 1 : GUN_KILLS;
      if (k.gk >= need) { k.lvl++; k.gk = 0; }
    }
  }
  emit({ t: 'kill', k: k && k !== v ? k.id : null, v: v.id, w: wid, h: head ? 1 : 0, st });
  checkWin();
}
function checkWin() {
  if (G.phase !== 'play') return;
  const M = MODES[G.room.mode], P = [...G.players.values()];
  let win = null;
  if (G.room.mode === 'gun') { const w = P.find(p => p.lvl >= GUN_LADDER.length); if (w) win = w.id; }
  else if (M.teams) { if (G.scores.r >= M.limit) win = 'r'; else if (G.scores.b >= M.limit) win = 'b'; }
  else { const w = P.find(p => p.kills >= M.limit); if (w) win = w.id; }
  if (win) endGame(win);
}
function ranking() {
  const gun = G.room.mode === 'gun';
  return [...G.players.values()].sort((a, b) => gun ? (b.lvl - a.lvl || b.gk - a.gk || b.kills - a.kills) : (b.kills - a.kills || a.deaths - b.deaths));
}
function endGame(win) {
  if (G.phase !== 'play') return;
  if (!win) { if (teamsOn()) win = G.scores.r === G.scores.b ? 'draw' : G.scores.r > G.scores.b ? 'r' : 'b'; else { const r = ranking(); win = r.length ? r[0].id : 'draw'; } }
  const rank = ranking().map(p => [p.id, p.name, p.team, p.kills, p.deaths, p.lvl, p.bot ? 1 : 0]);
  emit({ t: 'end', win, rank, s: G.scores, mode: G.room.mode });
}
function spawnP(P) {
  const map = G.world.map, pts = teamsOn() ? map.teamSpawns[P.team] : map.spawns;
  const foes = [...G.players.values()].filter(o => o !== P && o.alive && !ally(P, o));
  let best = pts[0], bd = -1;
  for (const s of pts) {
    let d = foes.length ? Math.min(...foes.map(e => dist(s, e.p))) : Math.random() * 10;
    d += Math.random() * 6;
    if (d > bd) { bd = d; best = s; }
  }
  P.p = [best[0], best[1] + 0.01, best[2]]; P.rp = P.p.slice(); P.v = [0, 0, 0]; P.hp = 100; P.alive = true; P.prot = now() + PROT; P.lastHurt = 0; P.life++;
  P.yaw = Math.atan2(best[0], best[2]); P.pitch = 0; P.buf = []; P.cr = 0; P.slideT = 0; P.streak = 0;
  P.nades = NADE.modes.includes(G.room.mode) ? NADE.perLife : 0;
  if (P.bot) { const ws = weaponsOf(P); P.w = ws[1]; P.mag = WEAPONS[P.w].mag; }
  emit({ t: 'spawn', id: P.id, p: P.p, y: r2(P.yaw), l: P.life });
}
function assignTeam() {
  if (!teamsOn()) return 'n';
  let r = 0, b = 0; for (const p of G.players.values()) { if (p.team === 'r') r++; else if (p.team === 'b') b++; }
  return r <= b ? 'r' : 'b';
}
function startGame() {
  if (!G.host) return;
  for (const [id, p] of G.players) if (p.bot) { if (p.char) p.char.dispose(scene); G.players.delete(id); }
  const humans = [...G.players.values()];
  humans.forEach(p => { p.kills = p.deaths = p.lvl = p.gk = 0; p.alive = false; p.team = 'n'; });
  if (teamsOn()) humans.forEach((p, i) => p.team = i % 2 ? 'b' : 'r');
  const nb = Math.min(G.room.bots, 10 - humans.length);
  for (let i = 0; i < nb; i++) {
    const b = mkPlayer('b' + i, 'BOT ' + BOT_NAMES[i % BOT_NAMES.length], assignTeam(), true);
    b.prim = PRIMARIES[Math.floor(Math.random() * PRIMARIES.length)];
    b.sk = SKINS[Math.floor(Math.random() * 6)].id; b.cm = CAMOS[Math.floor(Math.random() * 4)].id; b.lv = 1 + Math.floor(Math.random() * 12);
    b.ai = { next: 0, target: null, seen: 0, strafe: 1, strafeT: 0, goal: null, goalT: 0, prev: [0, 0, 0], stuckT: 0, last: null };
    G.players.set(b.id, b);
  }
  G.scores = { r: 0, b: 0 }; G.endsAt = now() + MODES[G.room.mode].time;
  let k = 0; for (const p of G.players.values()) p.respawnAt = now() + 0.4 + (k++) * 0.05;
  emit({ t: 'start', room: G.room, pl: snapList() });
}
function hostTick(dt) {
  if (G.phase !== 'play') return;
  const t = now();
  G.tl = Math.max(0, G.endsAt - t);
  if (G.tl <= 0) { endGame(null); return; }
  for (const P of G.players.values()) {
    if (!P.alive) { if (P.respawnAt && t >= P.respawnAt) { P.respawnAt = 0; spawnP(P); } continue; }
    if (t - P.lastHurt > 4 && P.hp < 100) P.hp = Math.min(100, P.hp + 30 * dt);
    if (P.p[1] < -25) killP(P, null, 'knife', false);
    if (P.bot) { botTick(P, dt); P.rl = t < (P.rlEnd || 0); }
  }
}
// ---------- Grenades ----------
function hostNade(P, o, v) {
  if (!P || !P.alive || P.nades <= 0 || G.phase !== 'play') return;
  if (!Array.isArray(o) || !Array.isArray(v) || o.length !== 3 || v.length !== 3 || ![...o, ...v].every(Number.isFinite)) return;
  if (dist(o, [P.p[0], P.p[1] + 1.2, P.p[2]]) > 2.5 || Math.hypot(...v) > NADE.speed + 12) return;
  P.nades--;
  emit({ t: 'nade', id: G.nadeId++, k: P.id, o: o.map(r2), v: v.map(r2) });
}
function nadeStep(n, dt) {
  n.v[1] -= NGRAV * dt;
  for (let a = 0; a < 3; a++) {
    n.p[a] += n.v[a] * dt;
    if (G.world.overlaps(n.p[0], n.p[1] - 0.1, n.p[2], 0.1, 0.2)) {
      n.p[a] -= n.v[a] * dt;
      if (Math.abs(n.v[a]) > 2 && n.bounces++ < 6) SFX.bounce();
      if (a === 1) { n.v[1] *= -0.35; n.v[0] *= 0.7; n.v[2] *= 0.7; } else n.v[a] *= -0.45;
    }
  }
}
function updateNades(dt) {
  for (const [id, n] of G.nades) {
    const steps = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < steps; i++) nadeStep(n, dt / steps);
    n.t -= dt; n.mesh.position.set(n.p[0], n.p[1], n.p[2]); n.mesh.rotation.x += dt * 8; n.mesh.rotation.z += dt * 5;
    if (G.host && (n.t <= 0 || n.p[1] < -20)) {
      const k = G.players.get(n.k), p = n.p.map(r2);
      emit({ t: 'boom', id, p });
      for (const o of [...G.players.values()]) {
        if (!o.alive) continue;
        const c = [o.p[0], o.p[1] + 0.9, o.p[2]], d = dist(p, c);
        if (d > NADE.radius || !G.world.sees([p[0], p[1] + 0.3, p[2]], c)) continue;
        let dm = d < 1.2 ? NADE.dmg : NADE.dmg * (1 - (d - 1.2) / (NADE.radius - 1.2));
        if (o === k) dm *= 0.5;
        hurt(o, k || null, dm, false, 'nade');
      }
    } else if (!G.host && n.t < -2) removeNade(id);
  }
}
function removeNade(id) { const n = G.nades.get(id); if (!n) return; scene.remove(n.mesh); n.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); G.nades.delete(id); }
function clearNades() { for (const id of [...G.nades.keys()]) removeNade(id); }
function explosion(p) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: 0.85, depthWrite: false }));
  m.position.set(p[0], p[1] + 0.3, p[2]); scene.add(m); fx.push({ o: m, t: 0.4, grow: 12 });
  puff(p, 0x555555, 10); puff(p, 0xffb347, 8);
}
// Joueur local : lancer une grenade
function throwNade() {
  const P = me(); if (!P || !P.alive || G.phase !== 'play' || ME.nades <= 0 || now() < ME.nadeCd || !NADE.modes.includes(G.room.mode)) return;
  ME.nades--; ME.nadeCd = now() + 0.8; ME.throwT = 0.35; SFX.throw();
  const f = dirFrom(P.yaw, P.pitch + 0.12, 0), o = [P.p[0] + f[0] * 0.5, P.p[1] + eyeOf(P) - 0.1, P.p[2] + f[2] * 0.5];
  const v = [f[0] * NADE.speed + P.v[0] * 0.5, f[1] * NADE.speed + 2.5, f[2] * NADE.speed + P.v[2] * 0.5];
  if (G.host) hostNade(P, o, v); else G.net.send({ t: 'nade', o: o.map(r2), v: v.map(r2) });
}

function snapList() {
  return [...G.players.values()].map(P => [P.id, P.name, P.team, P.bot ? 1 : 0, r2(P.p[0]), r2(P.p[1]), r2(P.p[2]), r2(P.yaw), r2(P.pitch), Math.round(P.hp), P.alive ? 1 : 0, P.w, P.kills, P.deaths, P.lvl, r2(P.an), P.sk, P.cm, P.lv, P.cr ? 1 : 0, P.rl ? 1 : 0]);
}

/* ---------- Bots ---------- */
function botTick(b, dt) {
  const ai = b.ai, t = now(), D = DIFF[G.room.diff] || DIFF[1], W = WEAPONS[b.w];
  const eye = [b.p[0], b.p[1] + EYE, b.p[2]];
  if (t > ai.next) {
    ai.next = t + 0.2;
    let best = null, bd = 1e9;
    for (const o of G.players.values()) {
      if (o === b || !o.alive || ally(b, o)) continue;
      const d = dist(o.rp, b.p);
      const shotBy = o === ai.by && t - ai.byT < 3;
      if ((shotBy ? d * 0.5 : d) < bd && (d < D.sight || shotBy) && G.world.sees(eye, [o.rp[0], o.rp[1] + 1.3, o.rp[2]])) { bd = shotBy ? d * 0.5 : d; best = o; }
    }
    if (best !== ai.target) { ai.target = best; ai.seen = t; }
    if (best) ai.last = best.rp.slice();
  }
  let fx = 0, fz = 0, jump = false;
  const T = ai.target;
  if (T && T.alive) {
    const dx = T.rp[0] - b.p[0], dz = T.rp[2] - b.p[2], dy = T.rp[1] + (1.2 - 0.5 * (T.cr || 0)) * PSCALE - (b.p[1] + EYE), hd = Math.hypot(dx, dz);
    const wy = Math.atan2(-dx, -dz), wp = Math.atan2(dy, hd);
    b.yaw += clamp(angDiff(b.yaw, wy), -D.turn * dt, D.turn * dt); b.pitch += clamp(wp - b.pitch, -D.turn * dt, D.turn * dt);
    const pref = W.melee ? 1 : b.w === 'shotgun' ? 6 : b.w === 'sniper' ? 28 : b.w === 'smg' ? 10 : 16;
    fz = hd > pref + 3 ? -1 : hd < pref - 3 ? 0.6 : 0;
    if (t > ai.strafeT) { ai.strafe = Math.random() < 0.5 ? -1 : 1; ai.strafeT = t + 0.5 + Math.random() * 1.2; }
    fx = ai.strafe * (b.w === 'sniper' ? 0.3 : 0.8);
    const err = Math.abs(angDiff(b.yaw, wy)) + Math.abs(wp - b.pitch);
    if (t - ai.seen > D.react && err < 0.15 && hd < W.range && t >= b.nextShot) botFire(b, D, T);
    // Grenade de temps en temps, sur une cible à moyenne distance
    if (b.nades > 0 && D.nade > 0 && hd > 8 && hd < 22 && t - ai.seen > 1.5 && Math.random() < dt * D.nade) {
      const pitch = Math.min(0.75, 0.5 * Math.asin(Math.min(1, NGRAV * hd / (NADE.speed * NADE.speed)))) + (Math.random() - 0.5) * 0.08;
      const f = dirFrom(wy + (Math.random() - 0.5) * 0.1, pitch, 0);
      hostNade(b, [b.p[0] + f[0] * 0.5, b.p[1] + EYE - 0.1, b.p[2] + f[2] * 0.5], [f[0] * NADE.speed, f[1] * NADE.speed + 2.5, f[2] * NADE.speed]);
    }
  } else {
    if (!ai.goal || Math.hypot(ai.goal[0] - b.p[0], ai.goal[2] - b.p[2]) < 2 || t > ai.goalT) {
      const sp = G.world.map.spawns; ai.goal = ai.last && Math.random() < 0.7 ? ai.last : sp[Math.floor(Math.random() * sp.length)];
      ai.last = null; ai.goalT = t + 7;
    }
    const wy = Math.atan2(-(ai.goal[0] - b.p[0]), -(ai.goal[2] - b.p[2]));
    b.yaw += clamp(angDiff(b.yaw, wy), -4 * dt, 4 * dt); b.pitch *= 0.9; fz = -1;
  }
  if (t > ai.stuckT) {
    if (Math.hypot(b.p[0] - ai.prev[0], b.p[2] - ai.prev[2]) < 0.6 && (fx || fz)) { jump = true; ai.strafe *= -1; if (!T) ai.goal = null; }
    ai.prev = b.p.slice(); ai.stuckT = t + 0.6;
  }
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw);
  let wx = fx * c + fz * s, wz = -fx * s + fz * c; const L = Math.hypot(wx, wz); if (L > 1) { wx /= L; wz /= L; }
  move(b, wx, wz, jump, dt, W.speed * 0.92);
  b.rp = b.p;
}
function botFire(b, D, T) {
  const W = WEAPONS[b.w], t = now();
  if (W.melee) { b.nextShot = t + W.rate * D.rate; } else {
    if (b.mag <= 0) { b.mag = W.mag; b.nextShot = b.rlEnd = t + W.reload * 1.3; return; }
    b.mag--; b.nextShot = t + W.rate * D.rate * (W.auto ? 1.15 : 1.6 + Math.random());
    // Rafales : une pause après quelques balles
    b.ai.shots = (b.ai.shots || 0) + 1;
    if (b.ai.shots >= D.burst) { b.ai.shots = 0; b.nextShot = t + 0.6 + Math.random() * 0.7; }
  }
  // Moins précis sur une cible qui bouge (et encore moins si elle est accroupie)
  const tSpeed = T ? Math.min(1, (T.an || 0) / SPEED) : 0;
  const spread = W.spread * 1.7 + D.err + W.move * 2 * Math.min(1, b.an / SPEED) + tSpeed * 0.045 + (T && T.cr ? 0.015 : 0);
  const { hits, end, eye } = shoot(b, b.w, spread);
  if (W.melee && !hits.size) return;
  if (b.char && !W.melee) b.char.fired();
  if (end) { tracer([eye[0], eye[1] - 0.2, eye[2]], end); if (G.online) G.net.all({ t: 'shot', k: b.id, o: eye.map(r2), e: end.map(r2), w: b.w }); }
  const P = me(); SFX.shot(W, P ? dist(P.p, b.p) : 20);
  for (const [id, h] of hits) { const v = G.players.get(id); if (v) hurt(v, b, dmgOf(b.w, h.n, h.h) * (v.bot ? 1 : D.dmg), h.h > 0, b.w); }
}

/* ---------- Messages (tous) ---------- */
function onMsg(m, local) {
  const t = now();
  if (m.t === 'snap' && !G.host) {
    const seen = new Set();
    for (const a of m.pl) {
      const [id, name, team, bot, x, y, z, yaw, pitch, hp, alive, w, kills, deaths, lvl, an, sk, cm, lv, cr, rl] = a;
      seen.add(id);
      let P = G.players.get(id); if (!P) { P = mkPlayer(id, name, team, bot); G.players.set(id, P); }
      P.name = name; P.team = team; P.bot = !!bot; P.hp = hp; P.kills = kills; P.deaths = deaths; P.sk = sk; P.cm = cm; P.lv = lv;
      if (id === G.myId) { const before = P.lvl; P.lvl = lvl; if (before !== lvl && G.room.mode === 'gun') { ME.slot = 1; resetAmmo(); } continue; }
      P.alive = !!alive; P.w = w; P.lvl = lvl; P.an = an; P.cr = cr; P.rl = rl;
      P.buf.push({ t, p: [x, y, z], yaw, pitch }); if (P.buf.length > 12) P.buf.shift();
    }
    for (const [id, P] of G.players) if (!seen.has(id) && id !== G.myId) { if (P.char) P.char.dispose(scene); G.players.delete(id); }
    G.scores = m.s; G.tl = m.tl;
  }
  if (m.t === 'shot') {
    if (m.k === G.myId) return;
    const P = me(), W = WEAPONS[m.w];
    if (!local || G.host) tracer(m.o, m.e);
    const S = G.players.get(m.k); if (S && S.char && W && !W.melee) S.char.fired();
    if (W) SFX.shot(W, P ? dist(P.p, m.o) : 20);
  }
  if (m.t === 'dmg') {
    const v = G.players.get(m.v);
    if (v && !G.host) v.hp = m.hp;
    if (m.v === G.myId) {
      SFX.hurt(); flash('vig', 0.6);
      const k = G.players.get(m.k);
      if (k && k !== me()) { const P = me(), a = Math.atan2(k.rp[0] - P.p[0], k.rp[2] - P.p[2]) - P.yaw + Math.PI; $('ddir').style.transform = `rotate(${-a}rad)`; flash('ddir', 1); }
    }
  }
  if (m.t === 'kill') {
    const k = G.players.get(m.k), v = G.players.get(m.v);
    const told = v && v.pk; // déjà annoncée (prédiction)
    if (v) { v.alive = false; v.hp = 0; v.pk = 0; }
    feed(k, v, m.w, m.h);
    if (m.k === G.myId && m.v !== G.myId) { if (!told) { SFX.kill(); showMsg(m.h ? 'Tir à la tête !' : 'Éliminé : ' + (v ? v.name : ''), 1.2); } ME.xpGain += XP.kill + (m.h ? XP.head : 0); ME.mk++; }
    const R = STREAKS[m.st];
    if (R && k) {
      feedText(`${k.name} : ${R.name} (${m.st} d'affilée)`);
      if (m.k === G.myId) { showMsg(R.name + ' ' + m.st + ' éliminations d\'affilée' + (R.nade && NADE.modes.includes(G.room.mode) ? ' · +' + R.nade + ' grenade' + (R.nade > 1 ? 's' : '') : '') + (R.heal ? ' · soigné' : ''), 2.2); SFX.streak(); ME.xpGain += XP.streak * m.st; if (NADE.modes.includes(G.room.mode)) ME.nades += R.nade; }
    }
    if (m.v === G.myId) { ME.killer = k ? k.name : ''; ME.killerW = m.w; ME.zoom = false; ME.firing = false; showDead(true); }
  }
  if (m.t === 'spawn') {
    const P = G.players.get(m.id); if (!P) return;
    P.p = m.p.slice(); P.rp = m.p.slice(); P.alive = true; P.hp = 100; P.buf = []; P.life = m.l; P.pk = 0; P.prot = now() + PROT;
    if (m.id === G.myId) { touch.crouch = false; if ($('tCrouch')) $('tCrouch').classList.remove('on'); P.yaw = m.y; P.pitch = 0; P.v = [0, 0, 0]; P.cr = 0; P.slideT = 0; ME.slot = 1; resetAmmo(); ME.switchEnd = 0; ME.nextShot = 0; ME.nades = NADE.modes.includes(G.room.mode) ? NADE.perLife : 0; showDead(false); }
  }
  if (m.t === 'start') {
    G.room = m.room; loadWorld(); G.phase = 'play';
    if (!G.host) { G.endsAt = 0; for (const a of m.pl) { let P = G.players.get(a[0]); if (!P) G.players.set(a[0], P = mkPlayer(a[0], a[1], a[2], a[3])); P.team = a[2]; P.kills = a[12]; P.deaths = a[13]; P.lvl = a[14]; P.sk = a[16]; P.cm = a[17]; P.lv = a[18]; P.alive = false; } }
    ME.xpGain = 0; ME.mk = 0; ME.played = true;
    $('feed').innerHTML = ''; show('hud'); ME.killer = ''; showDead(true, true);
    if (!TOUCH) lockPointer();
  }
  if (m.t === 'end') {
    G.phase = 'end'; G.lastEnd = m; ME.firing = false; clearNades();
    m.xp = awardXp(m);
    if (document.pointerLockElement) document.exitPointerLock();
    showEnd(m);
  }
  if (m.t === 'nade') {
    const n = { id: m.id, k: m.k, p: m.o.slice(), v: m.v.slice(), t: NADE.fuse, bounces: 0, mesh: nadeMesh() };
    n.mesh.position.set(n.p[0], n.p[1], n.p[2]); scene.add(n.mesh); G.nades.set(m.id, n);
    if (m.k !== G.myId) SFX.throw();
  }
  if (m.t === 'boom') {
    removeNade(m.id); explosion(m.p);
    const P = me(), d = P ? dist(P.p, m.p) : 50; SFX.boom(d); ME.shake = Math.max(ME.shake, clamp(1 - d / 22, 0, 1));
  }
  if (m.t === 'lobby') { G.room = m.room; G.lobbyPl = m.pl; if (G.phase !== 'lobby') { G.phase = 'lobby'; unloadWorld(); menuWorld(); } showLobby(); }
}

/* ---------- Réseau : hôte ---------- */
function hostOnJoin(peer) { /* on attend le message hello */ }
function hostOnMsg(peer, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hello') {
    if (m.v !== VERSION) { G.net.send(peer, { t: 'err', m: 'Version différente : recharge la page (Ctrl+R).' }); return; }
    const humans = [...G.players.values()].filter(p => !p.bot).length;
    if (humans >= 8) { G.net.send(peer, { t: 'err', m: 'Le salon est plein (8 joueurs).' }); return; }
    const id = 'p' + (G.nextId++), P = mkPlayer(id, cleanName(m.name) || 'Joueur', 'n', false);
    if (PRIMARIES.includes(m.prim)) P.prim = m.prim; if (SECONDARIES.includes(m.se)) P.sec = m.se;
    P.sk = skinOf(m.sk).id; P.cm = camoOf(m.cm).id; P.lv = clamp(m.lv | 0, 1, 999);
    G.peers.set(peer, id); G.players.set(id, P);
    if (G.phase === 'play') {
      // Retire un bot si la partie est pleine
      const all = [...G.players.values()]; if (all.length > 10) { const b = all.find(p => p.bot); if (b) { if (b.char) b.char.dispose(scene); G.players.delete(b.id); } }
      P.team = assignTeam(); P.respawnAt = now() + 1;
    }
    G.net.send(peer, { t: 'welcome', id, room: G.room, phase: G.phase === 'end' ? 'play' : G.phase, pl: snapList(), code: G.code });
    toast(P.name + ' a rejoint');
    if (G.phase === 'lobby') sendLobby(); else feedText(P.name + ' a rejoint la partie');
    return;
  }
  const id = G.peers.get(peer), P = G.players.get(id); if (!P) return;
  if (m.t === 'st') {
    if (m.l !== P.life || !P.alive) return;
    if (Array.isArray(m.p) && m.p.length === 3 && m.p.every(Number.isFinite)) P.p = m.p;
    P.yaw = +m.y || 0; P.pitch = clamp(+m.pi || 0, -1.6, 1.6); P.an = +m.an || 0;
    if (WEAPONS[m.w]) P.w = m.w; if (PRIMARIES.includes(m.pr)) P.prim = m.pr; if (SECONDARIES.includes(m.se)) P.sec = m.se; P.cr = m.c ? 1 : 0; P.rl = m.r ? 1 : 0;
    P.buf.push({ t: now(), p: P.p.slice(), yaw: P.yaw, pitch: P.pitch }); if (P.buf.length > 12) P.buf.shift();
  }
  if (m.t === 'shot' && P.alive && WEAPONS[m.w]) { const o = { t: 'shot', k: id, o: m.o, e: m.e, w: m.w }; G.net.all(o, peer); onMsg(o, true); }
  if (m.t === 'hit' && G.phase === 'play') hostHit(P, m.id, m.n, m.hh, m.w);
  if (m.t === 'prim') { if (PRIMARIES.includes(m.p)) P.prim = m.p; if (SECONDARIES.includes(m.s)) P.sec = m.s; }
  if (m.t === 'nade') hostNade(P, m.o, m.v);
}
function hostOnLeave(peer) {
  const id = G.peers.get(peer); G.peers.delete(peer);
  const P = G.players.get(id); if (!P) return;
  if (P.char) P.char.dispose(scene); G.players.delete(id);
  toast(P.name + ' est parti');
  if (G.phase === 'lobby') sendLobby(); else feedText(P.name + ' a quitté la partie');
}
function sendLobby() {
  const pl = [...G.players.values()].filter(p => !p.bot).map(p => [p.id, p.name, p.lv]);
  G.lobbyPl = pl;
  if (G.online) G.net.all({ t: 'lobby', room: G.room, pl });
  showLobby();
}

/* ---------- Réseau : invité ---------- */
function clientOnMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'welcome') {
    G.myId = m.id; G.room = m.room; G.code = m.code;
    for (const a of m.pl) { const P = mkPlayer(a[0], a[1], a[2], a[3]); P.kills = a[12]; P.deaths = a[13]; P.lvl = a[14]; P.sk = a[16]; P.cm = a[17]; P.lv = a[18]; G.players.set(a[0], P); }
    if (!G.players.has(G.myId)) G.players.set(G.myId, mkPlayer(G.myId, myName(), 'n', false));
    if (m.phase === 'play') onMsg({ t: 'start', room: m.room, pl: m.pl }); else { G.phase = 'lobby'; G.lobbyPl = m.pl.filter(a => !a[3]).map(a => [a[0], a[1], a[18]]); showLobby(); }
    return;
  }
  if (m.t === 'err') { leave(m.m); return; }
  onMsg(m, false);
}

/* ---------- Monde ---------- */
function loadWorld() {
  unloadWorld();
  setWorld(MAPS[G.room.map] || MAPS.warehouse);
}
function unloadWorld() {
  if (G.world) { G.world.dispose(scene); G.world = null; }
  for (const P of G.players.values()) if (P.char) { P.char.dispose(scene); P.char = null; P.charKey = ''; }
  clearFx(); clearNades(); clearHoles();
}

/* ---------- Mise à jour du joueur local ---------- */
const keys = {};
const touch = { mx: 0, mz: 0, jump: false, look: null, joy: null };
function localUpdate(dt) {
  const P = me(); if (!P) return;
  if (P.lvl !== ME.lvl) { ME.lvl = P.lvl; if (G.room.mode === 'gun') { ME.slot = 1; resetAmmo(); ME.switchEnd = now() + SWITCH; } }
  if (!P.alive) return;
  let fx = 0, fz = 0;
  if (keys.KeyW || keys.ArrowUp) fz -= 1; if (keys.KeyS || keys.ArrowDown) fz += 1;
  if (keys.KeyA || keys.ArrowLeft) fx -= 1; if (keys.KeyD || keys.ArrowRight) fx += 1;
  fx += touch.mx; fz += touch.mz;
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw);
  let wx = fx * c + fz * s, wz = -fx * s + fz * c; const L = Math.hypot(wx, wz); if (L > 1) { wx /= L; wz /= L; }
  const W = WEAPONS[curW()];
  const wasGround = P.ground;
  setCrouch(P, !!(keys.KeyC || keys.ShiftLeft || keys.ShiftRight || touch.crouch));
  const mul = W.speed * (ME.zoom ? 0.6 : 1) * (P.cr && P.slideT <= 0 ? 0.5 : 1);
  if (move(P, wx, wz, keys.Space || touch.jump, dt, mul)) SFX.jump();
  P.rp = P.p; P.w = curW(); P.rl = ME.reloadEnd > now() ? 1 : 0;
  if (P.ground && P.an > 2) { ME.stepT -= dt * P.an; if (ME.stepT <= 0) { ME.stepT = 2.6; SFX.step(); } }
  if (!wasGround && P.ground) ME.land = 0.15;
  if (ME.reloadEnd && now() >= ME.reloadEnd && ME.reloadW) { ME.ammo[ME.reloadW] = WEAPONS[ME.reloadW].mag; ME.reloadW = null; ME.reloadEnd = 0; }
  // Tir automatique : l'arme tire seule quand le viseur est sur un ennemi (après un très court délai).
  const T = aimTarget(P);
  ME.onT = !!T;
  ME.afT = T ? (ME.afT || 0) + dt : 0;
  if (T && SET.auto && T.ang > 0) {
    // Aide à la visée : le viseur se recentre doucement sur l'ennemi
    const eye = [P.p[0], P.p[1] + eyeOf(P), P.p[2]], dx = T.pt[0] - eye[0], dy = T.pt[1] - eye[1], dz = T.pt[2] - eye[2];
    const k = ME.afT <= dt + 1e-6 ? 1 : Math.min(1, dt * 20); // premier instant : on se cale direct sur la cible
    P.yaw += angDiff(P.yaw, Math.atan2(-dx, -dz)) * k; P.pitch += (Math.atan2(dy, Math.hypot(dx, dz)) - P.pitch) * k;
  }
  // Tir : bouton tenu, tir auto, ou appui récent pas encore servi (arme pas encore prête au moment du clic)
  for (let i = 0; i < 3 && (ME.firing || (SET.auto && T) || now() < (ME.buf || 0)); i++) if (!fire()) break;
  if (G.host && P.p[1] < -25) killP(P, null, 'knife', false);
}
let sendT = 0, snapT = 0;
function netTick(dt) {
  if (!G.online) return;
  const t = now();
  if (G.host) {
    if (t > snapT) { snapT = t + 1 / 15; G.net.all({ t: 'snap', pl: snapList(), s: G.scores, tl: Math.round(G.tl) }); }
  } else if (t > sendT) {
    sendT = t + 1 / 20; const P = me();
    if (P && P.alive) G.net.send({ t: 'st', p: P.p.map(r2), y: r2(P.yaw), pi: r2(P.pitch), w: P.w, an: r2(P.an), pr: ME.prim, se: ME.sec, c: P.cr ? 1 : 0, r: P.rl ? 1 : 0, l: P.life });
  }
}
function updateOthers(dt) {
  const rt = now() - (G.host ? 0.1 : G.net && G.net.relay ? 0.22 : 0.13); // par le relais, un peu plus de marge
  for (const P of G.players.values()) {
    if (P.id === G.myId) continue;
    if (!(G.host && P.bot)) {
      const B = P.buf;
      if (B.length) {
        let a = B[0], b = B[B.length - 1];
        for (let i = 0; i < B.length - 1; i++) if (B[i].t <= rt && B[i + 1].t >= rt) { a = B[i]; b = B[i + 1]; break; }
        if (rt >= b.t) a = b;
        const k = b.t > a.t ? clamp((rt - a.t) / (b.t - a.t), 0, 1) : 1;
        P.rp = [a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k, a.p[2] + (b.p[2] - a.p[2]) * k];
        P.ryaw = a.yaw + angDiff(a.yaw, b.yaw) * k; P.rpitch = a.pitch + (b.pitch - a.pitch) * k;
      } else { P.ryaw = P.yaw; P.rpitch = P.pitch; }
    } else { P.ryaw = P.yaw; P.rpitch = P.pitch; }
    const key = P.name + '|' + P.team + '|' + P.sk + '|' + P.cm;
    if (!P.char || P.charKey !== key) { if (P.char) P.char.dispose(scene); P.char = new Character(scene, P.name, P.team, skinOf(P.sk), camoOf(P.cm).color); P.charKey = key; }
    if (P.pk && now() - P.pk > (G.net && G.net.relay ? 2 : 1)) { P.pk = 0; P.hp = Math.max(P.hp, 1); } // l'hôte n'a pas confirmé : on annule
    P.char.setWeapon(P.w);
    P.char.update(P.rp, P.ryaw || 0, P.rpitch || 0, P.an || 0, dt, P.alive && !P.pk, P.cr, P.alive && now() < (P.prot || 0), P.rl);
    P.char.setHp(P.pk ? 0 : P.hp, dt);
  }
}

/* ---------- Caméra et arme en main ---------- */
function updateCamera(dt) {
  const P = me(); if (!P) return;
  const W = WEAPONS[curW()];
  const targetFov = ME.zoom ? zoomFov(W) : baseFov() + (P.slideT > 0 ? 6 : 0);
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 22); camera.updateProjectionMatrix();
  ME.kick = Math.max(0, ME.kick - dt * 9);
  ME.land = Math.max(0, (ME.land || 0) - dt);
  ME.eyeH += (eyeOf(P) - ME.eyeH) * Math.min(1, dt * 14);
  ME.shake = Math.max(0, ME.shake - dt * 2.2); ME.throwT = Math.max(0, ME.throwT - dt);
  if (P.alive) {
    const sl = P.slideT > 0;
    ME.bob += dt * (P.ground && !sl ? P.an : 0) * 1.25;
    const sh = ME.shake * ME.shake * 0.25;
    camera.position.set(P.p[0] + (Math.random() - 0.5) * sh, P.p[1] + ME.eyeH - (ME.land > 0 ? 0.08 : 0) + Math.sin(ME.bob * 2) * 0.03 * Math.min(1, P.an / SPEED) + (Math.random() - 0.5) * sh, P.p[2]);
    ME.roll = (ME.roll || 0) + ((sl ? 0.06 : 0) - (ME.roll || 0)) * Math.min(1, dt * 10);
    camera.rotation.set(P.pitch + ME.kick * W.recoil * 0.6, P.yaw, ME.roll);
  } else {
    camera.rotation.x = Math.max(-0.5, camera.rotation.x - dt * 0.2);
  }
  // Arme en main
  const wid = curW();
  const sleeve = teamsOn() && (P.team === 'r' || P.team === 'b') ? teamColor(P.team) : skinOf(PROF.skin).shirt, vk = wid + '|' + PROF.camo + '|' + sleeve;
  if (ME.vmW !== vk) { if (ME.vm) { vmScene.remove(ME.vm); ME.vm.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } ME.vm = viewModel(wid, camoOf(PROF.camo).color, sleeve); ME.vmW = vk; vmScene.add(ME.vm); }
  const vm = ME.vm, t = now();
  const sw = ME.switchEnd > t ? (ME.switchEnd - t) / SWITCH : 0;
  const rp = ME.reloadEnd > t ? clamp(1 - (ME.reloadEnd - t) / WEAPONS[ME.reloadW || wid].reload, 0, 1) : 0;
  reloadSounds(wid, rp);
  const RL = poseReload(vm, wid, rp);
  let cy = 0;
  if (ME.cyc && ME.cyc.w === wid && !rp) {
    cy = (t - ME.cyc.t) / ME.cyc.d;
    if (!ME.cyc.ej && cy > 0.4) { ME.cyc.ej = true; ejectShell(wid); SFX.rack(); }
    if (cy >= 1) ME.cyc = null;
  } else if (ME.cyc && (ME.cyc.w !== wid || rp)) ME.cyc = null;
  const CY = poseCycle(vm, wid, cy);
  RL.x += CY.x; RL.y += CY.y; RL.z += CY.z; RL.rx += CY.rx; RL.rz += CY.rz;
  updateShells(dt);
  if (ME.lightT > 0) { ME.lightT -= dt; if (ME.lightT <= 0) muzLight.intensity = 0; }
  const bob = P.ground ? Math.min(1, P.an / SPEED) * (rp ? 0.4 : 1) : 0;
  vm.position.set(0.3 + Math.sin(ME.bob) * 0.015 * bob + RL.x, -0.3 - sw * 0.35 + RL.y - Math.sin(ME.throwT / 0.35 * Math.PI) * 0.25 + Math.abs(Math.cos(ME.bob)) * 0.015 * bob, -0.78 + ME.kick * 0.08 + RL.z);
  vm.rotation.set(ME.kick * (0.08 + WEAPONS[wid].recoil * 2.2) + RL.rx + (WEAPONS[wid].melee ? -ME.kick * 0.9 : 0), WEAPONS[wid].melee ? ME.kick * 0.6 : 0, RL.rz);
  if (ME.zoom && !WEAPONS[wid].zoom) { vm.position.x = 0; vm.position.y += 0.1; }
  vm.visible = P.alive && !(ME.zoom && WEAPONS[wid].zoom);
  if (ME.flashT !== undefined) { ME.flashT -= dt; if (ME.flashT <= 0 && vm.userData.flash) vm.userData.flash.visible = false; }
}

// Bruits de la recharge, calés sur l'animation
const RL_SND = { shotgun: [[0.3, 'shell'], [0.46, 'shell'], [0.62, 'shell'], [0.78, 'shell'], [0.85, 'rack']], revolver: [[0.2, 'magOut'], [0.55, 'shell'], [0.8, 'magIn']], def: [[0.16, 'magOut'], [0.66, 'magIn'], [0.82, 'rack']] };
let rlPrev = 0;
function reloadSounds(wid, p) {
  if (p > 0 && p >= rlPrev) for (const [at, s] of RL_SND[wid] || RL_SND.def) if (rlPrev < at && p >= at) SFX[s]();
  rlPrev = p;
}

/* ---------- Interface ---------- */
function show(id) { for (const s of ['menu', 'lobby', 'hud', 'pause', 'end', 'dead']) $(s).hidden = s !== id && !(id === 'hud' && s === 'dead' && !$('dead').hidden); $('home').hidden = id !== 'menu'; $('touch').hidden = !(TOUCH && id === 'hud'); }
let toastT = 0;
function toast(s) { const e = $('toast'); e.textContent = s; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => e.style.opacity = 0, 2200); }
const flashes = {};
function flash(id, a) { flashes[id] = a; }
function updateFlashes(dt) { for (const k in flashes) { flashes[k] = Math.max(0, flashes[k] - dt * 1.6); $(k).style.opacity = flashes[k]; } }
function hitMarker(head) { const h = $('hit'); h.classList.toggle('head', head); flash('hit', 1); }
let msgT = 0;
function showMsg(s, d) { $('msg').textContent = s; msgT = d; }
function feed(k, v, w, head) {
  const W = WEAPONS[w], el = document.createElement('div');
  if (!v) return;
  const mine = (k && k.id === G.myId) || v.id === G.myId;
  el.className = mine ? 'me' : '';
  el.innerHTML = k ? `${esc(k.name)} <span style="color:#ffcc33">[${esc(W ? W.name : '')}]</span>${head ? ' 🎯' : ''} ${esc(v.name)}` : `${esc(v.name)} est tombé`;
  addFeed(el);
}
function feedText(s) { const el = document.createElement('div'); el.textContent = s; addFeed(el); }
function addFeed(el) { const f = $('feed'); f.prepend(el); while (f.children.length > 5) f.lastChild.remove(); setTimeout(() => el.remove(), 5000); }
function fmtT(s) { s = Math.max(0, Math.round(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); }
let hudCache = '';
function updateHud() {
  const P = me(); if (!P) return;
  const wid = curW(), W = WEAPONS[wid], M = MODES[G.room.mode];
  const tl = G.host ? G.tl : Math.max(0, G.tl - 0);
  let top = `<span class="t">${fmtT(tl)}</span>`;
  if (M.teams) top = `<span class="r">${G.scores.r}</span>` + top + `<span class="b">${G.scores.b}</span><span class="s">Objectif ${M.limit}</span>`;
  else if (G.room.mode === 'gun') top += `<span class="s">Niveau ${Math.min(P.lvl + 1, GUN_LADDER.length)}/${GUN_LADDER.length} · ${esc(WEAPONS[GUN_LADDER[Math.min(P.lvl, GUN_LADDER.length - 1)]].name)}</span>`;
  else { const r = ranking(), lead = r[0]; top += `<span class="s">Toi ${P.kills} · ${lead ? esc(lead.name) + ' ' + lead.kills : ''} / ${M.limit}</span>`; }
  const ammo = W.melee ? '∞' : ME.ammo[wid];
  const ws = weaponsOf(P);
  const nOk = NADE.modes.includes(G.room.mode);
  const key = top + '|' + Math.round(P.hp) + '|' + ammo + '|' + wid + '|' + ME.slot + '|' + (ME.reloadEnd > now()) + '|' + ME.nades;
  if (key !== hudCache) {
    hudCache = key;
    $('top').innerHTML = top; $('hp').textContent = Math.ceil(P.hp); $('hpi').style.width = P.hp + '%';
    $('hpi').style.background = P.hp > 60 ? '#5ee07a' : P.hp > 30 ? '#ffcc33' : '#ff5a4e';
    $('ammo').textContent = ME.reloadEnd > now() ? '…' : ammo; $('amax').textContent = W.melee ? '' : '/' + W.mag;
    $('wname').textContent = W.name + ' · ' + W.type;
    $('slots').innerHTML = Object.entries(ws).map(([k, w]) => `<span class="${+k === ME.slot ? 'on' : ''}">${k} ${esc(WEAPONS[w].name)}</span>`).join('') + (nOk ? `<span class="nd${ME.nades ? '' : ' off'}">${TOUCH ? '' : 'G '}Grenade ×${ME.nades}</span>` : '');
    if ($('tNade')) $('tNade').textContent = 'GREN. ' + ME.nades, $('tNade').hidden = !nOk;
  }
  // Viseur : écart selon la précision
  const sp = mySpread(P, W, now());
  $('xh').style.setProperty('--g', (5 + sp * 260) + 'px');
  $('xh').style.opacity = (ME.zoom && W.zoom) || !P.alive ? 0 : 1; $('xh').classList.toggle('on', !!ME.onT); $('autoTag').hidden = !SET.auto;
  $('scope').style.opacity = ME.zoom && W.zoom && P.alive && camera.fov < 40 ? 1 : 0;
  if (msgT > 0) { msgT -= 1 / 60; if (msgT <= 0) $('msg').textContent = ''; }
  if (!$('dead').hidden) {
    const tl2 = G.host ? Math.max(0, P.respawnAt - now()) : null;
    $('dTime').textContent = G.phase === 'play' ? (tl2 != null && P.respawnAt ? 'Réapparition dans ' + Math.ceil(tl2) + ' s' : 'Réapparition dans un instant…') : '';
  }
}
function renderBoard() {
  const gun = G.room.mode === 'gun';
  const rows = ranking().map(p => `<tr class="${p.id === G.myId ? 'me' : ''}"><td class="n"><span class="lv">${p.lv || 1}</span><span style="color:${p.team === 'r' ? '#ff8a80' : p.team === 'b' ? '#9cc2ff' : '#fff'}">${esc(p.name)}</span></td>${gun ? `<td>${Math.min(p.lvl + 1, GUN_LADDER.length)}</td>` : ''}<td>${p.kills}</td><td>${p.deaths}</td></tr>`).join('');
  $('board').innerHTML = `<table><tr><th>Joueur</th>${gun ? '<th>Niveau</th>' : ''}<th>Élim.</th><th>Morts</th></tr>${rows}</table>`;
}
function showDead(on, starting) {
  $('dead').hidden = !on;
  if (!on) return;
  ME.firing = false;
  $('dBy').textContent = starting ? 'La partie commence…' : ME.killer ? `Par ${ME.killer} (${WEAPONS[ME.killerW] ? WEAPONS[ME.killerW].name : ''})` : 'Tu es tombé.';
  $('dead').querySelector('h2').textContent = starting ? 'Prêt ?' : 'Éliminé';
  const free = G.room.mode === 'ffa' || G.room.mode === 'tdm';
  $('dPrimBox').hidden = !free;
  if (free) drawPrim($('dPrim'));
}
function drawPrim(el) {
  el.innerHTML = PRIMARIES.map((p, i) => `<button data-p="${p}" aria-pressed="${p === ME.prim}" title="${esc(WEAPONS[p].type)} · touche ${i + 4}">${esc(WEAPONS[p].name)}<small>${esc(WEAPONS[p].type)}</small></button>`).join('') +
    `<span class="segsep"></span>` + SECONDARIES.map(p => `<button data-s="${p}" aria-pressed="${p === ME.sec}" title="${esc(WEAPONS[p].type)}">${esc(WEAPONS[p].name)}<small>${esc(WEAPONS[p].type)}</small></button>`).join('');
}
function setSec(p) {
  if (!SECONDARIES.includes(p)) return; ME.sec = p; sv('sec', p);
  const P = me(); if (P) P.sec = p;
  if (G.online && !G.host) G.net.send({ t: 'prim', p: ME.prim, s: p });
  for (const el of [$('dPrim'), $('sPrim')]) if (el) drawPrim(el);
  resetAmmo(); SFX.ui();
}
function myLook(P) { P.prim = ME.prim; P.sec = ME.sec; P.sk = PROF.skin; P.cm = PROF.camo; P.lv = myLvl(); }
// XP de fin de partie : renvoie le détail pour l'écran de fin.
function awardXp(m) {
  if (!ME.played) return null;
  ME.played = false;
  const P = me(), won = (m.win === G.myId && ME.mk > 0) || (P && (m.win === 'r' || m.win === 'b') && P.team === m.win);
  const gain = ME.xpGain + XP.game + (won ? XP.win : 0), before = myLvl();
  PROF.xp += gain; PROF.games++; PROF.kills += ME.mk; if (won) PROF.wins++; saveProf();
  const after = myLvl(), un = [...SKINS, ...CAMOS].filter(x => x.lvl > before && x.lvl <= after);
  if (P) P.lv = after;
  if (after > before) setTimeout(() => SFX.level(), 300);
  return { gain, won, before, after, un };
}
function setPrim(p) {
  if (!PRIMARIES.includes(p)) return; ME.prim = p; sv('prim', p);
  const P = me(); if (P) P.prim = p;
  if (G.online && !G.host) G.net.send({ t: 'prim', p });
  for (const el of [$('dPrim'), $('sPrim')]) if (el) drawPrim(el);
  resetAmmo(); SFX.ui();
}
$('dPrim').addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.dataset.s ? setSec(b.dataset.s) : setPrim(b.dataset.p); });

function showLobby() {
  show('lobby');
  $('lOnline').hidden = !G.online;
  $('lCode').textContent = G.code;
  const pl = G.lobbyPl || [[G.myId, myName(), myLvl()]];
  $('lPlayers').innerHTML = pl.map(([id, n, lv]) => `<li><i></i><span class="lv">${lv || 1}</span>${esc(n)}${id === 'h' ? '<small>hôte</small>' : ''}${id === G.myId ? '<small>toi</small>' : ''}</li>`).join('') + (G.room.bots ? `<li style="opacity:.7"><i style="background:#8a8fa0"></i>+ ${G.room.bots} bot${G.room.bots > 1 ? 's' : ''}</li>` : '');
  $('lPlTitle').textContent = G.online ? `Joueurs (${pl.length}/8)` : 'Partie solo';
  const dis = !G.host;
  $('sMode').innerHTML = Object.values(MODES).map(m => `<button class="opt" data-v="${m.id}" aria-pressed="${G.room.mode === m.id}" ${dis ? 'disabled' : ''}><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`).join('');
  $('sMap').innerHTML = Object.values(MAPS).map(m => `<button data-v="${m.id}" aria-pressed="${G.room.map === m.id}" ${dis ? 'disabled' : ''}>${esc(m.name)}</button>`).join('');
  $('sBots').innerHTML = [0, 1, 3, 5, 7].map(n => `<button data-v="${n}" aria-pressed="${G.room.bots === n}" ${dis ? 'disabled' : ''}>${n}</button>`).join('');
  $('sDiff').innerHTML = ['Facile', 'Normal', 'Difficile'].map((n, i) => `<button data-v="${i}" aria-pressed="${G.room.diff === i}" ${dis ? 'disabled' : ''}>${n}</button>`).join('');
  drawPrim($('sPrim'));
  $('lStart').hidden = !G.host; $('lWait').hidden = G.host;
  $('lErr').textContent = '';
}
function setRoom(k, v) { if (!G.host) return; G.room[k] = v; sv('room', G.room); SFX.ui(); sendLobby(); }
$('sMode').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setRoom('mode', b.dataset.v); });
$('sMap').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setRoom('map', b.dataset.v); });
$('sBots').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setRoom('bots', +b.dataset.v); });
$('sDiff').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setRoom('diff', +b.dataset.v); });
$('sPrim').addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.dataset.s ? setSec(b.dataset.s) : setPrim(b.dataset.p); });

function showEnd(m) {
  show('end');
  const mine = m.win === G.myId, P = me();
  let title, sub;
  if (m.win === 'draw') { title = 'Égalité'; sub = 'Personne ne l\'emporte.'; }
  else if (m.win === 'r' || m.win === 'b') { const won = P && P.team === m.win; title = won ? 'Victoire !' : 'Défaite'; sub = `${m.win === 'r' ? 'Les Rouges' : 'Les Bleus'} gagnent ${m.s[m.win]} à ${m.s[m.win === 'r' ? 'b' : 'r']}.`; }
  else { const w = m.rank.find(r => r[0] === m.win); title = mine ? 'Victoire !' : 'Partie terminée'; sub = w ? `${w[1]} gagne la partie.` : ''; }
  $('eTitle').textContent = title; $('eSub').textContent = sub;
  const gun = m.mode === 'gun';
  $('eTable').innerHTML = `<table style="width:100%;border-collapse:collapse">${m.rank.map((r, i) => `<tr style="background:${r[0] === G.myId ? 'rgba(255,204,51,.16)' : i % 2 ? 'transparent' : '#1b1f29'}"><td style="padding:8px 10px;width:30px;color:#8a8fa0">${i + 1}</td><td style="padding:8px 10px;font-weight:700;color:${r[2] === 'r' ? '#ff8a80' : r[2] === 'b' ? '#9cc2ff' : '#fff'}">${esc(r[1])}</td><td style="padding:8px 10px;text-align:right">${gun ? 'niv. ' + Math.min(r[5] + 1, GUN_LADDER.length) + ' · ' : ''}${r[3]} élim. · ${r[4]} mort${r[4] > 1 ? 's' : ''}</td></tr>`).join('')}</table>`;
  const X = m.xp;
  $('eXp').hidden = !X;
  if (X) {
    const L = levelOf(PROF.xp);
    $('eXp').innerHTML = `<div class="xprow"><b>+${X.gain} XP</b><span>${X.after > X.before ? `Niveau ${X.before} → <b>${X.after}</b> !` : `Niveau ${X.after}`}</span></div><div class="xpbar"><i style="width:${Math.round(L.into / L.need * 100)}%"></i></div><small>${L.into} / ${L.need} XP pour le niveau ${X.after + 1}</small>` +
      (X.un.length ? `<p class="unl">Débloqué : ${X.un.map(u => esc((u.color != null ? 'camo ' : 'tenue ') + u.name)).join(', ')}. Va dans Profil pour l'équiper.</p>` : '');
  }
  $('eAgain').hidden = !G.host; $('eLobby').hidden = !G.host; $('eWait').hidden = G.host;
  $('eLobby').textContent = G.online ? 'Retour au salon' : 'Changer de carte ou de mode';
}

/* ---------- Démarrage, salon, départ ---------- */
function myName() { return cleanName($('name').value) || 'Joueur'; }
function resetPlayers() { for (const P of G.players.values()) if (P.char) P.char.dispose(scene); G.players.clear(); }
function startHostLocal() {
  resetPlayers(); G.host = true; G.myId = 'h'; G.nextId = 1; G.peers.clear();
  const P = mkPlayer('h', myName(), 'n', false); myLook(P); G.players.set('h', P);
  G.phase = 'lobby'; sendLobby();
}
async function createRoom() {
  initAudio(); saveName(); setBusy(true);
  for (let i = 0; i < 3; i++) {
    const code = NET.newCode();
    try {
      G.net = await NET.host(code, { join: hostOnJoin, msg: hostOnMsg, leave: hostOnLeave, error: e => toast(NET.errText(e)) });
      G.online = true; G.code = code; history.replaceState(null, '', '?salon=' + code + keepPeer());
      startHostLocal(); setBusy(false); return;
    } catch (e) { if (!e || e.type !== 'unavailable-id') { setBusy(false); $('mErr').textContent = NET.errText(e); return; } }
  }
  setBusy(false); $('mErr').textContent = 'Impossible de créer le salon. Réessaie.';
}
async function joinRoom() {
  initAudio(); saveName();
  const code = NET.cleanCode($('jcode').value);
  if (code.length !== 5) { $('mErr').textContent = 'Le code fait 5 caractères.'; return; }
  setBusy(true);
  try {
    G.net = await NET.join(code, { msg: clientOnMsg, close: () => { if (G.net) leave('L\'hôte a quitté la partie, ou la connexion a été perdue.'); }, error: () => { } });
    resetPlayers(); G.online = true; G.host = false; G.code = code; G.myId = '?';
    history.replaceState(null, '', '?salon=' + code + keepPeer());
    if (G.net.relay) toast('Connexion directe bloquée : tu passes par le relais');
    G.net.send({ t: 'hello', v: VERSION, name: myName(), prim: ME.prim, se: ME.sec, sk: PROF.skin, cm: PROF.camo, lv: myLvl() });
    setBusy(false);
  } catch (e) { setBusy(false); $('mErr').textContent = NET.errText(e); }
}
function keepPeer() { const q = new URLSearchParams(location.search).get('peer'); return q ? '&peer=' + q : ''; }
function playSolo() { initAudio(); saveName(); G.online = false; G.net = null; G.code = ''; startHostLocal(); }
function setBusy(b) { for (const id of ['bCreate', 'bJoin', 'bSolo']) $(id).disabled = b; $('mErr').textContent = b ? 'Connexion…' : ''; }
function saveName() { sv('name', myName()); }
function leave(reason) {
  const net = G.net; G.net = null;
  if (net) try { net.close(); } catch (e) { }
  G.online = false; G.phase = 'menu'; G.lastEnd = null;
  unloadWorld(); resetPlayers();
  if (document.pointerLockElement) document.exitPointerLock();
  history.replaceState(null, '', location.pathname + (keepPeer() ? '?' + keepPeer().slice(1) : ''));
  show('menu'); $('dead').hidden = true; $('board').hidden = true; updateMenuLvl();
  $('mErr').textContent = reason || '';
  menuWorld();
}

/* ---------- Pointeur, clavier, souris ---------- */
function lockPointer() { if (TOUCH) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
document.addEventListener('pointerlockchange', () => {
  if (TOUCH) return;
  if (!document.pointerLockElement && G.phase === 'play') { ME.firing = false; openPause(); }
});
function openPause() {
  $('pause').hidden = false;
  $('pCode').textContent = G.online ? 'Code du salon : ' + G.code + (G.host ? ' (tu es l\'hôte : si tu quittes, la partie s\'arrête)' : '') : 'Partie solo (le jeu continue en fond).';
  $('pSens').value = SET.sens; $('pFov').value = SET.hfov; $('pVol').value = SET.vol; $('pAuto').checked = !!SET.auto;
}
$('pResume').onclick = () => { $('pause').hidden = true; if (G.phase === 'play') lockPointer(); };
$('pQuit').onclick = () => { $('pause').hidden = true; leave(); };
$('pSens').oninput = e => { SET.sens = +e.target.value; sv('set', SET); };
$('pFov').oninput = e => { SET.hfov = +e.target.value; sv('set', SET); };
$('pAuto').onchange = e => { SET.auto = e.target.checked; sv('set', SET); };
$('pVol').oninput = e => { SET.vol = +e.target.value; setVolume(SET.vol); sv('set', SET); };
canvas.addEventListener('mousedown', e => {
  if (G.phase !== 'play' || TOUCH) return;
  initAudio();
  if (!document.pointerLockElement) { if ($('pause').hidden) lockPointer(); return; }
  if (e.button === 0) { ME.firing = true; ME.buf = now() + 0.2; fire(); }
  if (e.button === 2) { ME.zoom = true; }
});
addEventListener('mouseup', e => { if (e.button === 0) ME.firing = false; if (e.button === 2) ME.zoom = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (!document.pointerLockElement || G.phase !== 'play') return;
  const P = me(); if (!P || !P.alive) return;
  const k = 0.0022 * SET.sens * (camera.fov / baseFov());
  P.yaw -= e.movementX * k; P.pitch = clamp(P.pitch - e.movementY * k, -1.5, 1.5);
});
addEventListener('wheel', e => { if (G.phase === 'play' && document.pointerLockElement) cycleSlot(e.deltaY > 0 ? 1 : -1); }, { passive: true });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') { if (e.target.id === 'jcode') joinRoom(); } return; }
  if (G.phase !== 'play') return;
  keys[e.code] = true;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'Tab') { renderBoard(); $('board').hidden = false; }
  if (e.code === 'KeyR') reload();
  if (e.code === 'KeyG') throwNade();
  const P = me();
  if (/^Digit[1-3]$/.test(e.code)) selectSlot(+e.code.slice(5));
  if (/^Digit[4-8]$/.test(e.code) && P && !P.alive && !$('dPrimBox').hidden) setPrim(PRIMARIES[+e.code.slice(5) - 4]);
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Tab') $('board').hidden = true; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; ME.firing = false; });

/* ---------- Tactile ---------- */
if (TOUCH) {
  document.body.classList.add('touch');
  const T = $('touch'), joy = $('joy'), knob = joy.firstElementChild;
  const btn = (id, down, up) => { const b = $(id); b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); initAudio(); down(e); }, { passive: false }); b.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); up && up(e); }, { passive: false }); };
  btn('tFire', () => { ME.firing = true; ME.buf = now() + 0.2; fire(); }, () => { ME.firing = false; });
  btn('tJump', () => { touch.jump = true; }, () => { touch.jump = false; });
  btn('tReload', reload); btn('tSwitch', () => cycleSlot(1)); btn('tNade', throwNade);
  btn('tCrouch', () => { touch.crouch = !touch.crouch; $('tCrouch').classList.toggle('on', touch.crouch); });
  btn('tZoom', () => { ME.zoom = !ME.zoom; });
  btn('tPause', () => { ME.firing = false; openPause(); });
  btn('tBoard', () => { renderBoard(); $('board').hidden = !$('board').hidden; });
  T.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * 0.4 && !touch.joy) { touch.joy = { id: t.identifier, x: t.clientX, y: t.clientY }; joy.style.display = 'block'; joy.style.left = t.clientX - 60 + 'px'; joy.style.top = t.clientY - 60 + 'px'; knob.style.transform = ''; }
      else if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY };
    }
  }, { passive: true });
  T.addEventListener('touchmove', e => {
    const P = me();
    for (const t of e.changedTouches) {
      if (touch.joy && t.identifier === touch.joy.id) {
        let dx = t.clientX - touch.joy.x, dy = t.clientY - touch.joy.y; const L = Math.hypot(dx, dy), m = 50;
        if (L > m) { dx *= m / L; dy *= m / L; }
        knob.style.transform = `translate(${dx}px,${dy}px)`; touch.mx = dx / m; touch.mz = dy / m;
      }
      if (touch.look && t.identifier === touch.look.id && P && P.alive) {
        const k = 0.006 * SET.sens * (camera.fov / baseFov());
        P.yaw -= (t.clientX - touch.look.x) * k; P.pitch = clamp(P.pitch - (t.clientY - touch.look.y) * k, -1.5, 1.5);
        touch.look.x = t.clientX; touch.look.y = t.clientY;
      }
    }
  }, { passive: true });
  const endT = e => { for (const t of e.changedTouches) { if (touch.joy && t.identifier === touch.joy.id) { touch.joy = null; touch.mx = touch.mz = 0; joy.style.display = 'none'; } if (touch.look && t.identifier === touch.look.id) touch.look = null; } };
  T.addEventListener('touchend', endT); T.addEventListener('touchcancel', endT);
  // Tir en glissant le doigt : le bouton TIR sert aussi à viser
  $('tFire').addEventListener('touchmove', e => {
    const P = me(); const t = e.changedTouches[0]; if (!P || !P.alive) return;
    if (!touch.fire) touch.fire = { x: t.clientX, y: t.clientY };
    const k = 0.006 * SET.sens * (camera.fov / baseFov());
    P.yaw -= (t.clientX - touch.fire.x) * k; P.pitch = clamp(P.pitch - (t.clientY - touch.fire.y) * k, -1.5, 1.5);
    touch.fire.x = t.clientX; touch.fire.y = t.clientY;
  }, { passive: true });
  $('tFire').addEventListener('touchend', () => { touch.fire = null; });
  $('dPrim').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
}

/* ---------- Profil ---------- */
const hex = n => '#' + n.toString(16).padStart(6, '0');
function updateMenuLvl() { const L = levelOf(PROF.xp); $('mLvl').innerHTML = `<span class="lv">${L.lvl}</span>Niveau ${L.lvl} · ${skinOf(PROF.skin).name}`; }
function drawProfile() {
  const L = levelOf(PROF.xp);
  $('prHead').innerHTML = `<div class="xprow"><b><span class="lv big">${L.lvl}</span>Niveau ${L.lvl}</b><span>${L.into} / ${L.need} XP</span></div><div class="xpbar"><i style="width:${Math.round(L.into / L.need * 100)}%"></i></div>
    <div class="stats"><div><b>${PROF.games}</b><span>parties</span></div><div><b>${PROF.wins}</b><span>victoires</span></div><div><b>${PROF.kills}</b><span>éliminations</span></div></div>
    <p class="small">Gagne de l'XP en jouant : ${XP.kill} par élimination, +${XP.head} pour un tir à la tête, des bonus pour les séries, ${XP.game} par partie terminée et ${XP.win} pour une victoire.</p>`;
  $('prSkins').innerHTML = SKINS.map(k => { const lock = k.lvl > L.lvl; return `<button class="sk" data-k="${k.id}" aria-pressed="${PROF.skin === k.id}" ${lock ? 'disabled' : ''}><span class="mini" style="--s:${hex(k.shirt)};--p:${hex(k.pants)};--b:${hex(k.band)}"><i></i><i></i><i></i></span><b>${esc(k.name)}</b><small>${lock ? '🔒 niveau ' + k.lvl : PROF.skin === k.id ? 'équipée' : 'disponible'}</small></button>`; }).join('');
  $('prCamos').innerHTML = CAMOS.map(k => { const lock = k.lvl > L.lvl; return `<button class="sk" data-c="${k.id}" aria-pressed="${PROF.camo === k.id}" ${lock ? 'disabled' : ''}><span class="gunsw" style="--g:${hex(k.color)}"><i></i><i></i></span><b>${esc(k.name)}</b><small>${lock ? '🔒 niveau ' + k.lvl : PROF.camo === k.id ? 'équipé' : 'disponible'}</small></button>`; }).join('');
}
$('bProf').onclick = () => { initAudio(); drawProfile(); $('prof').hidden = false; };
$('prClose').onclick = () => { $('prof').hidden = true; updateMenuLvl(); };
$('prof').addEventListener('click', e => {
  const b = e.target.closest('button.sk'); if (!b || b.disabled) return;
  if (b.dataset.k) PROF.skin = b.dataset.k; if (b.dataset.c) PROF.camo = b.dataset.c;
  saveProf(); SFX.ui(); drawProfile();
});
updateMenuLvl();

/* ---------- Menu ---------- */
$('name').value = ld('name', '') || 'Joueur' + Math.floor(100 + Math.random() * 900);
const qCode = NET.cleanCode(new URLSearchParams(location.search).get('salon'));
if (qCode) { $('jcode').value = qCode; $('mErr').textContent = 'Invitation au salon ' + qCode + ' : choisis ton pseudo et clique sur Rejoindre.'; }
$('bCreate').onclick = createRoom; $('bJoin').onclick = joinRoom; $('bSolo').onclick = playSolo;
$('lStart').onclick = () => { initAudio(); startGame(); };
$('lLeave').onclick = () => leave();
$('lCopy').onclick = () => {
  const url = location.origin + location.pathname + '?salon=' + G.code;
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Lien copié : envoie-le à tes amis'), () => toast('Code : ' + G.code));
};
$('eAgain').onclick = () => { if (G.host) startGame(); };
$('eLobby').onclick = () => { if (!G.host) return; G.phase = 'lobby'; unloadWorld(); for (const [id, p] of G.players) if (p.bot) G.players.delete(id); menuWorld(); sendLobby(); };
function info(title, html) { $('iTitle').textContent = title; $('iBody').innerHTML = html; $('info').hidden = false; }
$('iClose').onclick = () => { $('info').hidden = true; };
$('bHelp').onclick = () => info('Commandes', TOUCH
  ? '<div class="keys"><b>Joystick gauche</b><span>Se déplacer</span><b>Glisser à droite</b><span>Regarder</span><b>TIR</b><span>Tirer (glisse dessus pour viser en tirant)</span><b>VISER</b><span>Zoom</span><b>ARME</b><span>Changer d\'arme</span><b>ACCR.</b><span>S\'accroupir (en courant : glisser)</span><b>GREN.</b><span>Lancer une grenade</span></div>'
  : '<div class="keys"><b>ZQSD / WASD</b><span>Se déplacer</span><b>Souris</b><span>Viser</span><b>Clic gauche</b><span>Tirer</span><b>Clic droit</b><span>Zoom</span><b>Espace</b><span>Sauter</span><b>C ou Maj</b><span>S\'accroupir (en courant : glisser)</span><b>G</b><span>Lancer une grenade</span><b>R</b><span>Recharger</span><b>1 2 3 / molette</b><span>Changer d\'arme</span><b>Tab</b><span>Classement</span><b>Échap</b><span>Pause et réglages (dont le tir automatique)</span></div>');
$('bSet').onclick = () => { openPause(); $('pResume').textContent = 'OK'; $('pQuit').hidden = true; $('pCode').textContent = 'Réglages'; };
$('pause').addEventListener('click', e => { if (e.target.id === 'pResume' && G.phase !== 'play') { $('pause').hidden = true; } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { for (const k in keys) keys[k] = false; ME.firing = false; } });

// Décor animé derrière le menu
function menuWorld() { if (G.world) return; setWorld(MAPS.warehouse); }
menuWorld();

/* ---------- Boucle ---------- */
let last = now();
function frame() {
  requestAnimationFrame(frame);
  const t = now(), raw = t - last, dt = Math.min(0.05, raw); last = t;
  if (G.phase === 'play' && raw < 0.25) {
    prAcc += raw; prN++;
    if (prAcc > 2) { const avg = prAcc / prN; prAcc = prN = 0; if (avg > 0.028 && pr > 0.75) { pr = Math.max(0.75, pr - 0.2); renderer.setPixelRatio(pr); resize(); } }
  }
  if (G.phase === 'play' && G.world && me()) {
    localUpdate(dt);
    if (G.host) hostTick(dt); else G.tl = Math.max(0, G.tl - dt);
    netTick(dt); updateOthers(dt); updateNades(dt); updateCamera(dt); updateFx(dt); updateHud();
    $('pResume').textContent = 'Reprendre'; $('pQuit').hidden = false;
  } else if (G.world) {
    if (G.phase === 'play') netTick(dt);
    if (G.phase === 'end' || G.phase === 'play') { if (G.host) hostTick(dt); updateOthers(dt); if (G.phase === 'play') updateNades(dt); updateFx(dt); }
    const a = t * 0.06; camera.fov = 70; camera.updateProjectionMatrix();
    camera.position.set(Math.sin(a) * 24, 12, Math.cos(a) * 24); camera.lookAt(0, 1, 0);
    if (G.phase === 'end') netTick(dt);
  }
  updateFlashes(dt);
  renderer.clear(); renderer.render(scene, camera);
  if (G.phase === 'play' && ME.vm && ME.vm.visible) { renderer.clearDepth(); renderer.render(vmScene, vmCam); }
}
show('menu');
frame();
window.__bs = { G, ME, me, startGame, fire, onMsg, throwNade, keys, PROF, camera, WEAPONS, SET };

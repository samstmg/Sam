// Blokshot : boucle de jeu, joueurs, bots, modes, réseau et interface.
import * as THREE from 'three';
import { PSCALE, WEAPONS, PRIMARIES, SECONDARIES, MODES, MAPS, GUN_LADDER, GUN_KILLS, TODS, timed, kindOf, PRIM_CATS, wLvl, NADE, STREAKS, XP, xpNeed, levelOf, SKINS, CAMOS, skinOf, camoOf, HATS, PETS, ATTS, attSlots, attOf, withAtts, hatOf, petOf } from './data.js';
import { World, rayPlayer, matColor } from './world.js';
import { FX } from './fx.js';
import { initProgress, weekId, dailies, onKill, onStreak, onDeath, onGameEnd, loginReward, LOGIN_XP, ACH, TITLES, FRAMES, parseCard, cardStr, cardHtml, titleOk, frameOk, achProgress, weekKills } from './progress.js';
import { podiumShow, podiumEmote } from './podium.js';
import { Character, Pet, EMOTES, AP_SKIN, AP_HAIR, AP_STYLE, parseAp, apStr, randomAp, viewModel, nadeMesh, teamColor, poseReload, poseCycle } from './models.js';
import { initAudio, setVolume, SFX } from './audio.js';
import * as NET from './net.js';
import { SET, saveSet, Q, QUALITY, TOUCH, ld, sv, isDown, actionOf, ACTIONS, bindOf, keyName, DEFAULTS } from './settings.js';
import { Sky } from './sky.js';
import { initAccount, openAccount, account, openInvite } from './account.js';
import ICON, { buildIcons, planCanvas, mapThumb, bustPic, petPic, gunPic, iconsDone } from './icons.js';

const VERSION = 8;
const $ = id => document.getElementById(id);
const now = () => performance.now() / 1000;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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

const PROT = 3; // protection après l'apparition (s) : on ne peut pas mourir, sauf si on tire (anti spawn kill)
// Profil du joueur (gardé sur l'appareil) : XP, tenue, camouflage, statistiques.
const PROF = Object.assign({ xp: 0, skin: 'recrue', camo: 'acier', hat: 'auto', pet: 'none', att: {}, kills: 0, games: 0, wins: 0, ap: 'm.1.0.court' }, ld('prof', {}));
if (!parseAp(PROF.ap)) PROF.ap = 'm.1.0.court';
const myLvl = () => levelOf(PROF.xp).lvl;
// Caractéristiques de mes armes, avec mes accessoires.
const WS = id => withAtts(id, PROF.att && PROF.att[id]);
if (skinOf(PROF.skin).lvl > myLvl()) PROF.skin = 'recrue';
if (camoOf(PROF.camo).lvl > myLvl()) PROF.camo = 'acier';
if (hatOf(PROF.hat).lvl > myLvl()) PROF.hat = 'auto'; if (petOf(PROF.pet).lvl > myLvl()) PROF.pet = 'none';
// Tenue avec le couvre-chef choisi
const lookOf = (sk, ht, ap) => { const k = skinOf(sk); return Object.assign({}, k, ht && ht !== 'auto' && hatOf(ht).id === ht ? { hat: ht } : {}, ap ? { ap } : {}); };
const safeAp = a => { const o = parseAp(a); return o ? apStr(o) : ''; };
const saveProf = () => sv('prof', PROF);
initProgress(PROF, { save: saveProf, lvl: () => myLvl(), notify: x => progNote(x) });
const safeCard = c => cardStr(parseCard(c));
setVolume(SET.vol);

/* ---------- Rendu ---------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Résolution : baissée toute seule si l'appareil rame (moins d'images par seconde = plus de latence).
let PR_MAX = 1, pr = 1, prAcc = 0, prN = 0;
renderer.autoClear = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400); camera.rotation.order = 'YXZ';
const DEG = Math.PI / 180;
// Champ de vision vertical de base, tiré du réglage horizontal et de la forme de l'écran.
function baseFov() { return clamp(2 * Math.atan(Math.tan(SET.hfov * DEG / 2) / (camera.aspect || 1)) / DEG, 35, 100); }
// Champ de vision quand on vise : grossissement de l'arme.
function zoomFov(W) { return 2 * Math.atan(Math.tan(baseFov() * DEG / 2) / (W.ads || 1.3)) / DEG; }
const hemi = new THREE.HemisphereLight(0xffffff, 0x6b6150, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(30, 60, 20); scene.add(sun, sun.target);
const sky = new Sky(scene);
const fxs = new FX(scene);
// Lueur du coup de feu (toujours présente, éteinte entre deux tirs : pas de recalcul des matières)
const muzLight = new THREE.PointLight(0xffc070, 0, 9, 2); scene.add(muzLight);
const vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
const vmHemi = new THREE.HemisphereLight(0xffffff, 0x555555, 1.3), vmSun = new THREE.DirectionalLight(0xffffff, 1.1);
vmSun.position.set(1, 2, 1); vmScene.add(vmHemi, vmSun);
function setWorld(map) {
  map = timed(map, G.phase === 'menu' ? 'auto' : G.room.tod);
  G.world = new World(scene, map, { shadow: Q().shadow });
  const L = map.light || {}, E = map.env;
  hemi.intensity = L.hemi != null ? L.hemi : 1.2; sun.intensity = L.sun != null ? L.sun : 1.5; sun.color.setHex(L.sunColor || 0xffffff);
  hemi.color.setHex(E ? E.hor : 0xffffff); hemi.groundColor.setHex(E ? E.low : 0x6b6150);
  hemi.color.lerp(new THREE.Color(0xffffff), 0.55); hemi.groundColor.lerp(new THREE.Color(0x6b6150), 0.4);
  const d = new THREE.Vector3(...(E ? E.sun : [0.45, 0.8, 0.3])).normalize();
  sun.position.copy(d).multiplyScalar(90); sun.target.position.set(0, 0, 0);
  const R = Math.hypot(map.size[0], map.size[1]) / 2 + 6, sc = sun.shadow.camera;
  sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 10; sc.far = 200; sc.updateProjectionMatrix();
  if (E) sky.set(E, Q().clouds); scene.background = null;
  vmHemi.color.copy(hemi.color); vmHemi.groundColor.copy(hemi.groundColor); vmHemi.intensity = Math.max(0.9, hemi.intensity * 1.05);
  vmSun.color.copy(sun.color); vmSun.intensity = Math.max(0.6, sun.intensity * 0.8);
  renderer.shadowMap.needsUpdate = true;
}
// Applique le niveau de qualité (ombres, résolution, nuages).
function applyQuality() {
  const q = Q();
  PR_MAX = Math.min(devicePixelRatio || 1, q.pr) * SET.res; pr = PR_MAX; renderer.setPixelRatio(pr);
  const on = q.shadow > 0;
  if (renderer.shadowMap.enabled !== on) { renderer.shadowMap.enabled = on; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
  sun.castShadow = on;
  if (on && sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2;
  renderer.shadowMap.autoUpdate = q.dyn; renderer.shadowMap.needsUpdate = true;
  if (G.world && G.world.map.env) sky.set(G.world.map.env, q.clouds);
  for (const P of G.players.values()) if (P.char) P.char.setShadow(q.dyn && on);
  fxs.setQuality(q.fx);
  if (typeof resize === 'function') resize();
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.userData.h = h * renderer.getPixelRatio(); camera.aspect = vmCam.aspect = w / h; camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix(); }
addEventListener('resize', resize);

/* ---------- État ---------- */
const G = {
  phase: 'menu', online: false, host: true, net: null, code: '',
  room: Object.assign({ map: 'warehouse', mode: 'ffa', bots: 5, diff: 1, tod: 'auto' }, ld('room', {})),
  myId: 'h', players: new Map(), world: null, scores: { r: 0, b: 0 }, endsAt: 0, tl: 0,
  peers: new Map(), nextId: 1, lastEnd: null, nades: new Map(), nadeId: 1
};
if (!MAPS[G.room.map]) G.room.map = 'warehouse'; if (!MODES[G.room.mode]) G.room.mode = 'ffa';
applyQuality();
const ME = { sec: SECONDARIES.includes(ld('sec', 'pistol')) ? ld('sec', 'pistol') : 'pistol', nades: 0, nadeCd: 0, throwT: 0, slideCd: 0, eyeH: EYE, shake: 0, xpGain: 0, mk: 0, played: false, slot: 1, ammo: {}, reloadEnd: 0, reloadW: null, nextShot: 0, zoom: false, switchEnd: 0, prim: PRIMARIES.includes(ld('prim', 'rifle')) ? ld('prim', 'rifle') : 'rifle', kick: 0, bob: 0, stepT: 0, vm: null, vmW: null, firing: false, life: 0, deathCam: null, killer: '', st: { shots: 0, hitShots: 0, heads: 0, dmg: 0, kills: 0, deaths: 0, best: 0, cur: 0 }, hpLag: 100, killerId: null, deathPos: null, body: null };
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
function resetAmmo() { ME.ammo = {}; for (const k in WEAPONS) ME.ammo[k] = WS(k).mag; ME.reloadEnd = 0; }
function selectSlot(n) {
  const P = me(); if (!P || !P.alive) return;
  const ws = weaponsOf(P); if (!ws[n] || n === ME.slot) return;
  ME.slot = n; ME.switchEnd = now() + SWITCH; ME.reloadEnd = 0; ME.reloadW = null; ME.zoom = false; SFX.ui();
}
const SWITCH = 0.15; // temps pour sortir une arme (s)
function cycleSlot(d) { const P = me(); if (!P) return; const ks = Object.keys(weaponsOf(P)).map(Number); let i = ks.indexOf(ME.slot); i = (i + d + ks.length) % ks.length; selectSlot(ks[i]); }
function reload() {
  const P = me(), w = curW(), W = WS(w);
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
    if (bo) { const h = hits.get(bo.id) || { n: 0, h: 0, p: e }; h.n++; if (best.head) h.h++; hits.set(bo.id, h); fxs.hit(e, hitColor(bo)); }
    else if (tw < W.range) { if (i < 3) fxs.impact(e, nw, matColor(G.world.lastB ? G.world.lastB.m : '')); if (P.id === G.myId) bulletHole(e, nw); }
  }
  return { hits, end, eye };
}
function dmgOf(wid, n, h) { const W = WEAPONS[wid]; const d = G.room.mode === 'snipe' && wid === 'sniper' ? 150 : W.dmg; return (n - h) * d + h * d * W.head; }

/* ---------- Effets ---------- */
const hitColor = o => o.team === 'b' ? 0x3b78d6 : o.team === 'r' ? 0xd2483f : skinOf(o.sk).shirt;
function tracer(a, b) { if (a && b) fxs.tracer(a, b); }
function updateFx(dt) { fxs.update(dt, camera); }
function clearFx() { fxs.clear(); }
// Hauteur du sol sous un point
function groundAt(p) { const d = G.world ? G.world.ray([p[0], p[1] + 0.3, p[2]], [0, -1, 0], 30) : 30; return d < 30 ? p[1] + 0.3 - d : p[1]; }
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
  const sg = kindOf(wid) === 'shotgun', m = new THREE.Mesh(sg ? shellBig : shellGeo, sg ? redMat : brassMat);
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
// Traces noires des explosions au sol
const scorches = [], scorchMat = new THREE.MeshBasicMaterial({ map: holeTex, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), scorchGeo = new THREE.PlaneGeometry(3.2, 3.2);
function scorch(p) {
  const m = new THREE.Mesh(scorchGeo, scorchMat); m.rotation.set(-Math.PI / 2, 0, Math.random() * 6); m.position.set(p[0], p[1] + 0.02, p[2]);
  scene.add(m); scorches.push(m); if (scorches.length > 8) scene.remove(scorches.shift());
}
function clearHoles() { while (holes.length) scene.remove(holes.pop()); while (scorches.length) scene.remove(scorches.pop()); while (shells.length) vmScene.remove(shells.pop().m); }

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
  const wid = curW(), W = WS(wid);
  if (t < ME.nextShot || t < ME.switchEnd) return false;
  if (t < ME.reloadEnd) {
    // Tirer coupe le rechargement s'il reste des balles dans le chargeur
    if (ME.reloadW === wid && ME.ammo[wid] > 0) { ME.reloadEnd = 0; ME.reloadW = null; } else return false;
  }
  if (!W.melee && ME.ammo[wid] <= 0) { SFX.empty(); ME.nextShot = t + 0.25; reload(); return false; }
  // Cadence exacte : si on tire en continu, le tir suivant part pile à l'heure (même entre deux images)
  ME.nextShot = (t - ME.nextShot < 0.1 ? ME.nextShot : t) + W.rate; if (!W.melee) ME.ammo[wid]--;
  const spread = mySpread(P, W, t);
  ME.lastShot = t; ME.buf = 0; P.prot = 0; // tirer enlève sa protection
  P.rp = P.p;
  const { hits, end, eye } = shoot(P, wid, spread);
  SFX.shot(W); ME.kick = 1;
  if (ME.vm && ME.vm.userData.flash && !W.melee && !W.quiet) { const fl = ME.vm.userData.flash; fl.visible = true; fl.rotation.z = Math.random() * 3; fl.scale.setScalar(0.8 + Math.random() * 0.45); ME.flashT = 0.045; }
  if (!W.melee) { const mz = muzzle(); muzLight.position.set(mz[0], mz[1], mz[2]); muzLight.intensity = 14; ME.lightT = 0.05; }
  const kd = kindOf(wid);
  if ((kd === 'sniper' || kd === 'shotgun') && !W.semi && !W.auto) ME.cyc = { t, d: W.rate * (kd === 'sniper' ? 0.85 : 0.7), w: wid, ej: false };
  else if (!W.melee && kd !== 'revolver') ejectShell(wid);
  if (end) { tracer(muzzle(), end); sendShot(eye, end, wid); }
  let any = false, head = false;
  if (!W.melee) ME.st.shots++;
  for (const [id, h] of hits) {
    any = true; if (h.h) head = true;
    const v = G.players.get(id); if (v && v.char) v.char.hitFlash();
    if (v && v.alive && now() >= (v.prot || 0)) { const a = Math.min(dmgOf(wid, h.n, h.h), Math.max(1, Math.ceil(v.hp))); ME.st.dmg += a; if (h.h) ME.st.heads++; if (SET.dmgNum) dmgNumber(h.p || [v.rp[0], v.rp[1] + 1.4, v.rp[2]], a, h.h > 0); }
    if (G.host) hostHit(P, id, h.n, h.h, wid);
    else { G.net.send({ t: 'hit', id, n: h.n, hh: h.h, w: wid }); if (v) predictHit(v, dmgOf(wid, h.n, h.h), wid, h.h > 0); }
  }
  if (any) { ME.st.hitShots++; hitMarker(head); SFX.hit(head); }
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
  fxs.hit([v.rp[0], v.rp[1] + 1.1 * PSCALE, v.rp[2]], hitColor(v), true);
  hitMarker(head, true);
}
// Le viseur est-il sur un ennemi visible, à portée de l'arme ?
// Renvoie l'ennemi visé (ou proche du viseur) et le point à viser, sinon null.
function aimTarget(P) {
  const W = WS(curW()), eye = [P.p[0], P.p[1] + eyeOf(P), P.p[2]], d = dirFrom(P.yaw, P.pitch, 0);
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
// Tir d'un autre joueur (ou d'un bot) : trait depuis le bout de son arme, impact, fumée, son placé dans l'espace.
function otherShot(S, o, e, W, impacts) {
  if (S) S.lastShotT = now();
  const mz = S && S.char && !W.melee ? S.char.muzzlePos() : null;
  if (e && !W.melee) {
    tracer(mz || [o[0], o[1] - 0.2, o[2]], e);
    if (impacts) {
      const d = [e[0] - o[0], e[1] - o[1], e[2] - o[2]], L = Math.hypot(...d);
      if (L > 0.5 && G.world) { const t = G.world.ray(o, d.map(x => x / L), L + 0.3); if (Math.abs(t - L) < 0.4) fxs.impact(e, G.world.lastN, matColor(G.world.lastB ? G.world.lastB.m : '')); }
    }
  }
  if (S && S.char && !W.melee) { S.char.fired(); if (mz) fxs.muzzleSmoke(mz); }
  const P = me(); SFX.shot(W, P ? dist(P.p, o) : 20, panOf(o));
}
// Son à gauche ou à droite selon la position par rapport à la caméra
function panOf(o) {
  const dx = o[0] - camera.position.x, dz = o[2] - camera.position.z, L = Math.hypot(dx, dz); if (L < 1) return 0;
  const yaw = camera.rotation.y; return clamp((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / L, -1, 1) * 0.85;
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
  // Arme acceptée : une de ses armes, celle qu'il tient, ou (course aux armes) celle du niveau d'avant, juste après avoir monté.
  const okW = Object.values(weaponsOf(shooter)).includes(wid) || wid === shooter.w || (G.room.mode === 'gun' && GUN_LADDER[Math.max(0, shooter.lvl - 1)] === wid);
  if (!okW) return;
  shooter.prot = 0;
  n = clamp(n | 0, 1, W.pellets || 1); hh = clamp(hh | 0, 0, n);
  if (dist(shooter.p, v.p) > W.range + 4) return;
  hurt(v, shooter, dmgOf(wid, n, hh), hh > 0, wid);
}
function hurt(v, k, amount, head, wid) {
  if (!v.alive || now() < v.prot) return;
  if (k && k !== v && ally(k, v)) return;
  v.hp = Math.max(0, v.hp - amount); v.lastHurt = now();
  if (v.bot && v.ai && k && k !== v) { v.ai.by = k; v.ai.byT = now(); }
  emit({ t: 'dmg', v: v.id, k: k ? k.id : null, hp: Math.round(v.hp), h: head ? 1 : 0, a: Math.round(amount) });
  if (v.hp <= 0) killP(v, k, wid, head);
}
function killP(v, k, wid, head) {
  v.alive = false; v.hp = 0; v.deaths++; v.respawnAt = now() + 3; v.streak = 0; v.cr = 0;
  let st = 0;
  if (k && k !== v) {
    k.kills++; if (teamsOn()) G.scores[k.team]++;
    st = ++k.streak; k.gb = Math.max(k.gb || 0, st); if (head) k.gh = (k.gh || 0) + 1; k.gl = Math.max(k.gl || 0, dist(k.p, v.p)); const R = STREAKS[st];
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
  else if (M.limit) { const w = P.find(p => p.kills >= M.limit); if (w) win = w.id; }
  if (win) endGame(win);
}
function ranking() {
  const gun = G.room.mode === 'gun';
  return [...G.players.values()].sort((a, b) => gun ? (b.lvl - a.lvl || b.gk - a.gk || b.kills - a.kills) : (b.kills - a.kills || a.deaths - b.deaths));
}
function endGame(win) {
  if (G.phase !== 'play') return;
  if (!win) { if (teamsOn()) win = G.scores.r === G.scores.b ? 'draw' : G.scores.r > G.scores.b ? 'r' : 'b'; else { const r = ranking(); win = r.length ? r[0].id : 'draw'; } }
  const rank = ranking().map(p => [p.id, p.name, p.team, p.kills, p.deaths, p.lvl, p.bot ? 1 : 0, p.sk, p.cd || '', p.gh || 0, p.gb || 0, Math.round(p.gl || 0), p.ht || 'auto', p.ap || '', p.cm || 'acier']);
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
  P.p = [best[0], best[1] + 0.01, best[2]]; P.rp = P.p.slice(); P.v = [0, 0, 0]; P.hp = 100; P.alive = true; P.prot = now() + PROT; P.lastHurt = 0; P.life++; P.spawnT = now();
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
  humans.forEach(p => { p.kills = p.deaths = p.lvl = p.gk = p.gb = p.gh = p.gl = 0; p.alive = false; p.team = 'n'; });
  if (teamsOn()) humans.forEach((p, i) => p.team = i % 2 ? 'b' : 'r');
  const nb = Math.min(G.room.bots, 10 - humans.length);
  for (let i = 0; i < nb; i++) {
    const b = mkPlayer('b' + i, 'BOT ' + BOT_NAMES[i % BOT_NAMES.length], assignTeam(), true);
    b.prim = PRIMARIES[Math.floor(Math.random() * PRIMARIES.length)]; b.sec = SECONDARIES[Math.floor(Math.random() * SECONDARIES.length)];
    b.lv = 1 + Math.floor(Math.random() * 18); { const ok = SKINS.filter(k => k.lvl <= b.lv), oc = CAMOS.filter(k => k.lvl <= b.lv); b.sk = ok[Math.floor(Math.random() * ok.length)].id; b.ht = Math.random() < 0.4 ? HATS[2 + Math.floor(Math.random() * (HATS.length - 2))].id : 'auto'; b.pt = Math.random() < 0.3 ? PETS[1 + Math.floor(Math.random() * (PETS.length - 1))].id : 'none'; b.cm = oc[Math.floor(Math.random() * oc.length)].id; b.ap = randomAp(); { const ts = TITLES.filter(t => t.lvl && t.lvl <= b.lv), fs = FRAMES.filter(f => f.lvl && f.lvl <= b.lv); b.cd = fs[Math.floor(Math.random() * fs.length)].id + '|' + ts[Math.floor(Math.random() * ts.length)].id; } }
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
  const gy = groundAt(p); fxs.explosion(p, gy);
  if (p[1] - gy < 1.5) scorch([p[0], gy, p[2]]);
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
  return [...G.players.values()].map(P => [P.id, P.name, P.team, P.bot ? 1 : 0, r2(P.p[0]), r2(P.p[1]), r2(P.p[2]), r2(P.yaw), r2(P.pitch), Math.round(P.hp), P.alive ? 1 : 0, P.w, P.kills, P.deaths, P.lvl, r2(P.an), P.sk, P.cm, P.lv, P.cr ? 1 : 0, P.rl ? 1 : 0, P.ht || 'auto', P.pt || 'none', P.ap || '', P.cd || '']);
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
    const bk = kindOf(b.w), pref = W.melee ? 1 : bk === 'shotgun' ? 6 : bk === 'sniper' ? 28 : bk === 'smg' ? 10 : 16;
    fz = hd > pref + 3 ? -1 : hd < pref - 3 ? 0.6 : 0;
    if (t > ai.strafeT) { ai.strafe = Math.random() < 0.5 ? -1 : 1; ai.strafeT = t + 0.5 + Math.random() * 1.2; }
    fx = ai.strafe * (bk === 'sniper' ? 0.3 : 0.8);
    const err = Math.abs(angDiff(b.yaw, wy)) + Math.abs(wp - b.pitch);
    if (t - ai.seen > D.react && err < 0.15 && hd < W.range && t >= b.nextShot) botFire(b, D, T);
    // Grenade de temps en temps, sur une cible à moyenne distance
    if (b.nades > 0 && D.nade > 0 && hd > 8 && hd < 22 && t - ai.seen > 1.5 && Math.random() < dt * D.nade) {
      const pitch = Math.min(0.75, 0.5 * Math.asin(Math.min(1, NGRAV * hd / (NADE.speed * NADE.speed)))) + (Math.random() - 0.5) * 0.08;
      const f = dirFrom(wy + (Math.random() - 0.5) * 0.1, pitch, 0);
      hostNade(b, [b.p[0] + f[0] * 0.5, b.p[1] + EYE - 0.1, b.p[2] + f[2] * 0.5], [f[0] * NADE.speed, f[1] * NADE.speed + 2.5, f[2] * NADE.speed]);
    }
  } else {
    const nav = G.world.map.nav;
    if (!ai.goal || Math.hypot(ai.goal[0] - b.p[0], ai.goal[2] - b.p[2]) < 2 || t > ai.goalT) {
      const sp = nav && Math.random() < 0.6 ? nav.pts : G.world.map.spawns; ai.goal = ai.last && Math.random() < 0.7 ? ai.last : sp[Math.floor(Math.random() * sp.length)];
      ai.last = null; ai.goalT = t + (nav ? 16 : 7); ai.path = null;
    }
    // Grandes cartes : suivre les points de passage (rues, portes, escaliers)
    let aim = ai.goal;
    if (nav) {
      if (!ai.path) ai.path = G.world.path(b.p, ai.goal) || [ai.goal];
      while (ai.path.length > 1 && Math.hypot(ai.path[0][0] - b.p[0], ai.path[0][2] - b.p[2]) < 1.1 && Math.abs(ai.path[0][1] - b.p[1]) < 2) ai.path.shift();
      aim = ai.path[0];
    }
    const wy = Math.atan2(-(aim[0] - b.p[0]), -(aim[2] - b.p[2]));
    b.yaw += clamp(angDiff(b.yaw, wy), -4 * dt, 4 * dt); b.pitch *= 0.9; fz = -1;
  }
  if (t > ai.stuckT) {
    if (Math.hypot(b.p[0] - ai.prev[0], b.p[2] - ai.prev[2]) < 0.6 && (fx || fz)) { jump = true; ai.strafe *= -1; ai.path = null; ai.stk = (ai.stk || 0) + 1; if (!T && (!G.world.map.nav || ai.stk % 3 === 0)) ai.goal = null; }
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
  const { hits, end, eye } = shoot(b, b.w, spread); b.prot = 0;
  if (W.melee && !hits.size) return;
  if (b.char && !W.melee) b.char.fired();
  if (end && G.online) G.net.all({ t: 'shot', k: b.id, o: eye.map(r2), e: end.map(r2), w: b.w });
  otherShot(b, eye, end, W, false);
  for (const [id, h] of hits) { const v = G.players.get(id); if (v) hurt(v, b, dmgOf(b.w, h.n, h.h) * (v.bot ? 1 : D.dmg), h.h > 0, b.w); }
}

/* ---------- Messages (tous) ---------- */
function onMsg(m, local) {
  const t = now();
  if (m.t === 'snap' && !G.host) {
    const seen = new Set();
    for (const a of m.pl) {
      const [id, name, team, bot, x, y, z, yaw, pitch, hp, alive, w, kills, deaths, lvl, an, sk, cm, lv, cr, rl, ht, pt, ap, cd] = a;
      seen.add(id);
      let P = G.players.get(id); if (!P) { P = mkPlayer(id, name, team, bot); G.players.set(id, P); }
      P.name = name; P.team = team; P.bot = !!bot; P.hp = hp; P.kills = kills; P.deaths = deaths; P.sk = sk; P.cm = cm; P.lv = lv; P.ht = ht; P.pt = pt; P.ap = safeAp(ap); P.cd = safeCard(cd);
      if (id === G.myId) { const before = P.lvl; P.lvl = lvl; if (before !== lvl && G.room.mode === 'gun') { ME.slot = 1; resetAmmo(); } continue; }
      P.alive = !!alive; P.w = w; P.lvl = lvl; P.an = an; P.cr = cr; P.rl = rl;
      P.buf.push({ t, p: [x, y, z], yaw, pitch }); if (P.buf.length > 12) P.buf.shift();
    }
    for (const [id, P] of G.players) if (!seen.has(id) && id !== G.myId) { if (P.char) P.char.dispose(scene); G.players.delete(id); }
    G.scores = m.s; G.tl = m.tl;
  }
  if (m.t === 'shot') {
    if (m.k === G.myId) return;
    const W = WEAPONS[m.w], S = G.players.get(m.k); if (S) S.prot = 0;
    if (W) otherShot(S, m.o, m.e, W, true);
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
  if (m.t === 'emo') {
    if (m.id === G.myId) return;
    const P = G.players.get(m.id); if (P) { P.emo = m.e || ''; P.emoT = now(); }
    if (G.phase === 'end' && G.lastEnd && m.e) { const i = G.lastEnd.rank.slice(0, 3).findIndex(r => r[0] === m.id); if (i >= 0) podiumEmote(i, m.e); }
    return;
  }
  if (m.t === 'kill') {
    const k = G.players.get(m.k), v = G.players.get(m.v);
    const told = v && v.pk; // déjà annoncée (prédiction)
    if (v) { v.alive = false; v.hp = 0; v.pk = 0; }
    feed(k, v, m.w, m.h);
    if (m.k === G.myId && m.v !== G.myId) {
      if (!told) hitMarker(!!m.h, true);
      ME.xpGain += XP.kill + (m.h ? XP.head : 0); ME.mk++;
      ME.st.kills++; ME.st.cur++; ME.st.best = Math.max(ME.st.best, ME.st.cur);
      { const mp = me(), kd = v && mp ? Math.hypot(v.rp[0] - mp.p[0], v.rp[2] - mp.p[2]) : 0; onKill({ kind: kindOf(m.w), head: !!m.h, dist: kd, gameKills: ME.st.kills }); if (m.st) onStreak(m.st); }
      const L = [['Élimination · ' + (v ? v.name : ''), XP.kill, true]]; if (m.h) L.push(['Tir à la tête', XP.head]);
      if (STREAKS[m.st]) L.push([STREAKS[m.st].name, XP.streak * m.st]); kpop(L);
    }
    const R = STREAKS[m.st];
    if (R && k) {
      feedText(`${k.name} : ${R.name} (${m.st} d'affilée)`);
      if (m.k === G.myId) { showMsg(R.name + ' ' + m.st + ' éliminations d\'affilée' + (R.nade && NADE.modes.includes(G.room.mode) ? ' · +' + R.nade + ' grenade' + (R.nade > 1 ? 's' : '') : '') + (R.heal ? ' · soigné' : ''), 2.2); ME.xpGain += XP.streak * m.st; if (NADE.modes.includes(G.room.mode)) ME.nades += R.nade; }
    }
    if (m.v === G.myId) {
      const P = me(); ME.killer = k ? k.name : ''; ME.killerId = m.k; ME.killerW = m.w; ME.zoom = false; ME.firing = false; ME.st.deaths++; ME.st.cur = 0; onDeath(); stopEmote(true); closeEmoBar();
      if (P) { ME.deathPos = P.p.slice(); ME.deathYaw = P.yaw; ME.deathT = now(); ME.dc = null; dropBody(P); }
      showDead(true);
    }
  }
  if (m.t === 'spawn') {
    const P = G.players.get(m.id); if (!P) return;
    P.p = m.p.slice(); P.rp = m.p.slice(); P.alive = true; P.hp = 100; P.buf = []; P.life = m.l; P.pk = 0; P.prot = now() + PROT;
    if (m.id === G.myId) { touch.crouch = false; if ($('tCrouch')) $('tCrouch').classList.remove('on'); P.yaw = m.y; P.pitch = 0; P.v = [0, 0, 0]; P.cr = 0; P.slideT = 0; ME.slot = 1; resetAmmo(); ME.switchEnd = 0; ME.nextShot = 0; ME.nades = NADE.modes.includes(G.room.mode) ? NADE.perLife : 0; ME.hpLag = 100; ME.deathPos = null; dropBody(null); showDead(false); flash('fade', 0.5); }
  }
  if (m.t === 'start') {
    G.room = m.room; loadWorld(); G.phase = 'play';
    if (!G.host) { G.endsAt = 0; for (const a of m.pl) { let P = G.players.get(a[0]); if (!P) G.players.set(a[0], P = mkPlayer(a[0], a[1], a[2], a[3])); P.team = a[2]; P.kills = a[12]; P.deaths = a[13]; P.lvl = a[14]; P.sk = a[16]; P.cm = a[17]; P.lv = a[18]; P.ht = a[21]; P.pt = a[22]; P.ap = safeAp(a[23]); P.cd = safeCard(a[24]); P.alive = false; } }
    ME.xpGain = 0; ME.mk = 0; ME.played = true; ME.st = { shots: 0, hitShots: 0, heads: 0, dmg: 0, kills: 0, deaths: 0, best: 0, cur: 0 }; ME.killerId = null; ME.deathPos = null; dropBody(null); clearDmgNums(); mmBuild();
    $('mmInfo').textContent = MODES[G.room.mode].name + ' · ' + G.world.map.name;
    $('feed').innerHTML = ''; show('hud'); ME.killer = ''; showDead(true, true);
    if (!TOUCH) lockPointer();
  }
  if (m.t === 'end') {
    G.phase = 'end'; G.lastEnd = m; ME.firing = false; closeEmoBar(); clearNades();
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
    const P = me(), d = P ? dist(P.p, m.p) : 50; SFX.boom(d, panOf(m.p)); ME.shake = Math.max(ME.shake, clamp(1 - d / 22, 0, 1));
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
    P.sk = skinOf(m.sk).id; P.cm = camoOf(m.cm).id; P.lv = clamp(m.lv | 0, 1, 999); P.ht = hatOf(m.ht).id; P.pt = petOf(m.pt).id; P.ap = safeAp(m.ap); P.cd = safeCard(m.cd);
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
    // Il a raté son message de réapparition (réseau) : on le lui renvoie, sinon il resterait figé et intouchable.
    if (P.alive && m.l < P.life && now() - (P.spawnT || 0) > 1.5 && now() - (P.resent || 0) > 1) { P.resent = now(); G.net.send(peer, { t: 'spawn', id: P.id, p: P.p, y: r2(P.yaw), l: P.life }); }
    if (m.l !== P.life || !P.alive) return;
    if (Array.isArray(m.p) && m.p.length === 3 && m.p.every(Number.isFinite)) P.p = m.p;
    P.yaw = +m.y || 0; P.pitch = clamp(+m.pi || 0, -1.6, 1.6); P.an = +m.an || 0;
    if (WEAPONS[m.w]) P.w = m.w; if (PRIMARIES.includes(m.pr)) P.prim = m.pr; if (SECONDARIES.includes(m.se)) P.sec = m.se; P.cr = m.c ? 1 : 0; P.rl = m.r ? 1 : 0;
    P.buf.push({ t: now(), p: P.p.slice(), yaw: P.yaw, pitch: P.pitch }); if (P.buf.length > 12) P.buf.shift();
  }
  if (m.t === 'shot' && P.alive && WEAPONS[m.w]) { const o = { t: 'shot', k: id, o: m.o, e: m.e, w: m.w }; G.net.all(o, peer); onMsg(o, true); }
  if (m.t === 'hit' && G.phase === 'play') hostHit(P, m.id, m.n, m.hh, m.w);
  if (m.t === 'look') { P.sk = skinOf(m.sk).id; P.cm = camoOf(m.cm).id; P.ht = hatOf(m.ht).id; P.pt = petOf(m.pt).id; P.ap = safeAp(m.ap); P.cd = safeCard(m.cd); if (G.phase === 'lobby') sendLobby(); return; }
  if (m.t === 'emo') { const o = { t: 'emo', id, e: EMOTES.some(x => x[0] === m.e) ? m.e : '' }; G.net.all(o, peer); onMsg(o, true); return; }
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
  const pl = [...G.players.values()].filter(p => !p.bot).map(p => [p.id, p.name, p.lv, p.sk, p.cd || '']);
  G.lobbyPl = pl;
  if (G.online) G.net.all({ t: 'lobby', room: G.room, pl });
  showLobby();
}

/* ---------- Réseau : invité ---------- */
function clientOnMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'welcome') {
    G.myId = m.id; G.room = m.room; G.code = m.code;
    for (const a of m.pl) { const P = mkPlayer(a[0], a[1], a[2], a[3]); P.kills = a[12]; P.deaths = a[13]; P.lvl = a[14]; P.sk = a[16]; P.cm = a[17]; P.lv = a[18]; P.ht = a[21]; P.pt = a[22]; P.ap = safeAp(a[23]); P.cd = safeCard(a[24]); G.players.set(a[0], P); }
    if (!G.players.has(G.myId)) G.players.set(G.myId, mkPlayer(G.myId, myName(), 'n', false));
    if (m.phase === 'play') onMsg({ t: 'start', room: m.room, pl: m.pl }); else { G.phase = 'lobby'; G.lobbyPl = m.pl.filter(a => !a[3]).map(a => [a[0], a[1], a[18], a[16], safeCard(a[24])]); showLobby(); }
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
  clearFx(); clearNades(); clearHoles(); dropBody(null);
}

/* ---------- Mise à jour du joueur local ---------- */
const keys = {};
const touch = { mx: 0, mz: 0, jump: false, look: null, joy: null };
function localUpdate(dt) {
  const P = me(); if (!P) return;
  if (P.lvl !== ME.lvl) { ME.lvl = P.lvl; if (G.room.mode === 'gun') { ME.slot = 1; resetAmmo(); ME.switchEnd = now() + SWITCH; } }
  if (!P.alive) return;
  let fx = 0, fz = 0;
  if (isDown(keys, 'fwd')) fz -= 1; if (isDown(keys, 'back')) fz += 1;
  if (isDown(keys, 'left')) fx -= 1; if (isDown(keys, 'right')) fx += 1;
  fx += touch.mx; fz += touch.mz;
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw);
  let wx = fx * c + fz * s, wz = -fx * s + fz * c; const L = Math.hypot(wx, wz); if (L > 1) { wx /= L; wz /= L; }
  const W = WS(curW());
  const wasGround = P.ground;
  setCrouch(P, !!(isDown(keys, 'crouch') || touch.crouch));
  const mul = W.speed * (ME.zoom ? 0.6 : 1) * (P.cr && P.slideT <= 0 ? 0.5 : 1);
  if (move(P, wx, wz, isDown(keys, 'jump') || touch.jump, dt, mul)) SFX.jump();
  P.rp = P.p; P.w = curW(); P.rl = ME.reloadEnd > now() ? 1 : 0;
  if (P.ground && P.an > 2) { ME.stepT -= dt * P.an; if (ME.stepT <= 0) { ME.stepT = 2.6; SFX.step(); } }
  if (!wasGround && P.ground) ME.land = 0.15;
  if (ME.reloadEnd && now() >= ME.reloadEnd && ME.reloadW) { ME.ammo[ME.reloadW] = WS(ME.reloadW).mag; ME.reloadW = null; ME.reloadEnd = 0; }
  // Tir automatique : l'arme tire seule quand le viseur est sur un ennemi (après un très court délai).
  const T = aimTarget(P);
  ME.onT = !!T;
  ME.afT = T ? (ME.afT || 0) + dt : 0;
  if (T && SET.assist && (SET.auto || ME.firing || ME.zoom) && T.ang > 0) {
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
// Animaux de compagnie de tous les joueurs (le mien compris).
const PETS_ON = new Map();
function updatePets(dt) {
  const live = G.phase === 'play' || G.phase === 'end';
  for (const P of live ? G.players.values() : []) {
    const kind = P.id === G.myId ? PROF.pet : P.pt;
    let o = PETS_ON.get(P.id);
    if (o && o.kind !== kind) { o.dispose(); PETS_ON.delete(P.id); o = null; }
    if (!kind || kind === 'none' || !petOf(kind) || petOf(kind).id !== kind) continue;
    if (!o) { o = new Pet(scene, kind); o.setShadow(Q().dyn && Q().shadow > 0); PETS_ON.set(P.id, o); }
    const mine = P.id === G.myId, pos = mine ? P.p : P.rp;
    if (pos) o.update(pos, (mine ? P.yaw : P.ryaw) || 0, dt, P.alive && !(P.pk));
  }
  for (const [id, o] of PETS_ON) if (!live || !G.players.has(id)) { o.dispose(); PETS_ON.delete(id); }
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
    const key = P.name + '|' + P.team + '|' + P.sk + '|' + P.cm + '|' + P.ht + '|' + P.ap;
    if (!P.char || P.charKey !== key) { if (P.char) P.char.dispose(scene); P.char = new Character(scene, P.name, P.team, lookOf(P.sk, P.ht, P.ap), camoOf(P.cm).color); P.charKey = key; P.char.setShadow(Q().dyn && Q().shadow > 0); }
    if (!P.gyT || now() > P.gyT) { P.gyT = now() + 0.1; P.char.groundY = groundAt(P.rp); }
    if (P.pk && now() - P.pk > (G.net && G.net.relay ? 2 : 1)) { P.pk = 0; P.hp = Math.max(P.hp, 1); } // l'hôte n'a pas confirmé : on annule
    P.char.setWeapon(P.w);
    // Bruits de pas (on entend venir les autres)
    if (P.alive && !P.pk && (P.an || 0) > 2.5 && !P.char.air && !P.cr && G.phase === 'play') {
      P.stepAcc = (P.stepAcc || 0) - dt * P.an;
      if (P.stepAcc <= 0) { P.stepAcc = 2.8; const M = me(); if (M) SFX.stepAt(dist(M.p, P.rp), panOf(P.rp)); }
    }
    P.char.emote = P.emo && now() - (P.emoT || 0) < EMO_DUR ? P.emo : null;
    P.char.update(P.rp, P.ryaw || 0, P.rpitch || 0, P.an || 0, dt, P.alive && !P.pk, P.cr, P.alive && now() < (P.prot || 0), P.rl);
    P.char.setHp(P.pk ? 0 : P.hp, dt);
  }
}

/* ---------- Caméra et arme en main ---------- */
function updateCamera(dt) {
  const P = me(); if (!P) return;
  const W = WS(curW());
  const targetFov = ME.zoom ? zoomFov(W) : baseFov() + (P.slideT > 0 ? 6 : 0);
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 22); camera.updateProjectionMatrix();
  ME.kick = Math.max(0, ME.kick - dt * 9);
  ME.land = Math.max(0, (ME.land || 0) - dt);
  ME.eyeH += (eyeOf(P) - ME.eyeH) * Math.min(1, dt * 14);
  ME.shake = Math.max(0, ME.shake - dt * 2.2); ME.throwT = Math.max(0, ME.throwT - dt);
  if (emoting() && (P.an > 0.6 || ME.firing || ME.zoom || !P.ground)) stopEmote();
  if (ME.emoChar && !(P.alive && emoting())) { ME.emoChar.dispose(scene); ME.emoChar = null; }
  if (P.alive && emoting()) emoteCam(P, dt);
  else if (P.alive) {
    const sl = P.slideT > 0;
    ME.bob += dt * (P.ground && !sl ? P.an : 0) * 1.25;
    const sh = ME.shake * ME.shake * 0.25;
    camera.position.set(P.p[0] + (Math.random() - 0.5) * sh, P.p[1] + ME.eyeH - (ME.land > 0 ? 0.08 : 0) + Math.sin(ME.bob * 2) * 0.03 * Math.min(1, P.an / SPEED) + (Math.random() - 0.5) * sh, P.p[2]);
    ME.roll = (ME.roll || 0) + ((sl ? 0.06 : 0) + (SET.bob ? (ME.tilt || 0) * 0.25 : 0) - (ME.roll || 0)) * Math.min(1, dt * 10);
    camera.rotation.set(P.pitch + ME.kick * W.recoil * 0.6, P.yaw, ME.roll);
  } else deathCam(P, dt);
  // Arme en main
  const wid = curW();
  const sleeve = teamsOn() && (P.team === 'r' || P.team === 'b') ? teamColor(P.team) : skinOf(PROF.skin).shirt, vk = wid + '|' + PROF.camo + '|' + sleeve + '|' + JSON.stringify(PROF.att[wid] || {});
  if (ME.vmW !== vk) { if (ME.vm) { vmScene.remove(ME.vm); ME.vm.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } ME.vm = viewModel(wid, camoOf(PROF.camo), sleeve, PROF.att[wid]); ME.vmW = vk; vmScene.add(ME.vm); }
  const vm = ME.vm, t = now();
  const sw = ME.switchEnd > t ? (ME.switchEnd - t) / SWITCH : 0;
  const rp = ME.reloadEnd > t ? clamp(1 - (ME.reloadEnd - t) / WS(ME.reloadW || wid).reload, 0, 1) : 0;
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
  // Visée : le viseur de l'arme vient au centre de l'écran
  const Wn = WS(wid), wantAds = ME.zoom && !Wn.melee && !rp ? 1 : 0;
  ME.ads = (ME.ads || 0) + (wantAds - (ME.ads || 0)) * Math.min(1, dt * 14);
  const A = ME.ads, sg = vm.userData.sight;
  const bob = (P.ground ? Math.min(1, P.an / SPEED) * (rp ? 0.4 : 1) : 0) * (SET.bob ? 1 : 0.3) * (1 - A * 0.85);
  // Inertie : l'arme traîne un peu derrière les mouvements de la souris, penche quand on se déplace de côté
  ME.swX = (ME.swX || 0) + (clamp(-(ME.lookDX || 0) * 0.0012, -0.08, 0.08) - (ME.swX || 0)) * Math.min(1, dt * 10);
  ME.swY = (ME.swY || 0) + (clamp(-(ME.lookDY || 0) * 0.0012, -0.06, 0.06) - (ME.swY || 0)) * Math.min(1, dt * 10);
  ME.lookDX = ME.lookDY = 0;
  const side = P.alive ? (P.v[0] * Math.cos(P.yaw) - P.v[2] * Math.sin(P.yaw)) / SPEED : 0;
  ME.tilt = (ME.tilt || 0) + (-side * 0.06 - (ME.tilt || 0)) * Math.min(1, dt * 8);
  const sway = 1 - A * 0.8, idle = (1 - A) * (1 - Math.min(1, P.an / 2));
  const hx = 0.3, hy = -0.3, hz = -0.78, ax = sg ? -sg.x : 0, ay = sg ? -sg.y : -0.2, az = sg ? -0.46 - sg.z : -0.6;
  vm.position.set(
    hx + (ax - hx) * A + Math.sin(ME.bob) * 0.015 * bob + RL.x + ME.swX * 0.4 * sway,
    hy + (ay - hy) * A - sw * 0.35 + RL.y - Math.sin(ME.throwT / 0.35 * Math.PI) * 0.25 + Math.abs(Math.cos(ME.bob)) * 0.015 * bob + ME.swY * 0.3 * sway + Math.sin(t * 1.6) * 0.004 * idle - (ME.land || 0) * 0.25,
    hz + (az - hz) * A + ME.kick * (0.08 - A * 0.04) + RL.z);
  vm.rotation.set(ME.kick * (0.08 + Wn.recoil * 2.2) * (1 - A * 0.6) + RL.rx + (Wn.melee ? -ME.kick * 0.9 : 0) + ME.swY * sway, (Wn.melee ? ME.kick * 0.6 : 0) + ME.swX * sway, RL.rz + ME.tilt * sway + ME.swX * 0.5 * sway);
  vm.visible = P.alive && !(ME.zoom && WEAPONS[wid].zoom) && !emoting();
  if (ME.flashT !== undefined) { ME.flashT -= dt; if (ME.flashT <= 0 && vm.userData.flash) vm.userData.flash.visible = false; }
}

// Mort : la caméra recule derrière ton corps et regarde celui qui t'a eu
function dropBody(P) {
  if (ME.body) { ME.body.dispose(scene); ME.body = null; }
  if (!P || !G.world) return;
  const b = new Character(scene, myName(), P.team, lookOf(PROF.skin, PROF.hat, PROF.ap), camoOf(PROF.camo).color, { preview: true });
  b.setWeapon(curW()); b.setShadow(Q().dyn && Q().shadow > 0); b.groundY = groundAt(P.p);
  b.update(P.p, P.yaw, 0, 0, 0, true, P.cr); ME.body = b;
}
const _dcL = new THREE.Vector3();
// Émotes : 3 secondes, vues de face (caméra à la troisième personne). Bouger ou tirer les arrête.
const EMO_DUR = 3.2;
const emoting = () => { const P = me(); return !!(P && P.alive && P.emo && now() - (P.emoT || 0) < EMO_DUR); };
function sendEmo(e) { if (!G.online || !G.net) return; if (G.host) G.net.all({ t: 'emo', id: G.myId, e }); else G.net.send({ t: 'emo', e }); }
// La barre d'émotes se ferme seule au bout de 4 s, ou dès qu'on fait autre chose.
let emoBarT = 0;
function closeEmoBar() { $('emoBar').hidden = true; clearTimeout(emoBarT); }
function toggleEmoBar() { if (!$('emoBar').hidden) return closeEmoBar(); $('emoBar').hidden = false; clearTimeout(emoBarT); emoBarT = setTimeout(closeEmoBar, 4000); }
function doEmote(e) {
  closeEmoBar();
  if (G.phase === 'end') { const i = G.lastEnd ? G.lastEnd.rank.slice(0, 3).findIndex(r => r[0] === G.myId) : -1; if (i >= 0) podiumEmote(i, e); sendEmo(e); SFX.ui(); return; }
  const P = me(); if (!P || !P.alive || G.phase !== 'play') return;
  P.emo = e; P.emoT = now(); ME.firing = false; ME.zoom = false; sendEmo(e); SFX.ui();
}
function stopEmote(quiet) { const P = me(); if (!P || !P.emo) return; P.emo = ''; if (!quiet) sendEmo(''); }
const _emL = new THREE.Vector3();
function emoteCam(P, dt) {
  if (!ME.emoChar) { const c = ME.emoChar = new Character(scene, myName(), P.team, lookOf(PROF.skin, PROF.hat, PROF.ap), camoOf(PROF.camo).color, { preview: true }); c.setWeapon(curW()); c.setShadow(Q().dyn && Q().shadow > 0); c.groundY = groundAt(P.p); ME.emoCam = null; }
  ME.emoChar.emote = P.emo; ME.emoChar.update(P.p, P.yaw, 0, 0, dt, true, 0);
  const a = P.yaw + 0.55, dir = [-Math.sin(a) * 0.93, 0.36, -Math.cos(a) * 0.93], from = [P.p[0], P.p[1] + 1.15, P.p[2]];
  const hit = G.world ? G.world.ray(from, dir, 4) : 99, L = clamp(hit - 0.35, 0.8, 3.4);
  const want = _emL.set(from[0] + dir[0] * L, from[1] + dir[1] * L, from[2] + dir[2] * L);
  if (!ME.emoCam) ME.emoCam = camera.position.clone();
  ME.emoCam.lerp(want, Math.min(1, dt * 6)); camera.position.copy(ME.emoCam); camera.lookAt(P.p[0], P.p[1] + 1.05, P.p[2]);
}
function deathCam(P, dt) {
  const d = ME.deathPos || P.p, k = G.players.get(ME.killerId), age = now() - (ME.deathT || 0);
  if (ME.body) ME.body.update(d, ME.deathYaw || 0, 0, 0, dt, false, 0);
  const tg = k && k !== P && k.rp ? [k.rp[0], k.rp[1] + 1.25 * PSCALE, k.rp[2]] : [d[0] - Math.sin(ME.deathYaw || 0) * 6, d[1] + 1, d[2] - Math.cos(ME.deathYaw || 0) * 6];
  let fx = tg[0] - d[0], fz = tg[2] - d[2]; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
  const dir = [-fx * 0.82, 0.57, -fz * 0.82], from = [d[0], d[1] + 1.1, d[2]];
  const want = Math.min(3.6, 0.6 + age * 5), hit = G.world ? G.world.ray(from, dir, want + 0.3) : 99, L = clamp(hit - 0.3, 0.3, want);
  const pos = [from[0] + dir[0] * L, from[1] + dir[1] * L, from[2] + dir[2] * L];
  if (!ME.dc) { ME.dc = { p: camera.position.clone(), l: new THREE.Vector3(d[0] - Math.sin(ME.deathYaw || 0) * 4, d[1] + 1.5, d[2] - Math.cos(ME.deathYaw || 0) * 4) }; }
  const a = Math.min(1, dt * 5);
  ME.dc.p.lerp(_dcL.set(pos[0], pos[1], pos[2]), a); ME.dc.l.lerp(_dcL.set(tg[0], tg[1], tg[2]), Math.min(1, dt * 3));
  camera.position.copy(ME.dc.p); camera.lookAt(ME.dc.l);
}

// Bruits de la recharge, calés sur l'animation
const RL_SND = { shotgun: [[0.3, 'shell'], [0.46, 'shell'], [0.62, 'shell'], [0.78, 'shell'], [0.85, 'rack']], revolver: [[0.2, 'magOut'], [0.55, 'shell'], [0.8, 'magIn']], def: [[0.16, 'magOut'], [0.66, 'magIn'], [0.82, 'rack']] };
let rlPrev = 0;
function reloadSounds(wid, p) {
  if (p > 0 && p >= rlPrev) for (const [at, s] of RL_SND[kindOf(wid)] || RL_SND.def) if (rlPrev < at && p >= at) SFX[s]();
  rlPrev = p;
}

/* ---------- Interface ---------- */
function show(id) {
  for (const s of ['menu', 'lobby', 'hud', 'pause', 'end', 'dead', 'prof', 'acct']) $(s).hidden = s !== id && !(id === 'hud' && s === 'dead' && !$('dead').hidden);
  $('touch').hidden = !(TOUCH && id === 'hud'); $('showcase').hidden = id !== 'menu';
  if (id !== 'hud') $('board').hidden = true;
}
let toastT = 0;
function toast(s) { const e = $('toast'); e.textContent = s; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => e.style.opacity = 0, 2200); }
const flashes = {};
function flash(id, a) { flashes[id] = a; }
function updateFlashes(dt) { for (const k in flashes) { flashes[k] = Math.max(0, flashes[k] - dt * (k === 'hit' ? 2.6 : 1.6)); $(k).style.opacity = flashes[k]; } }
function hitMarker(head, kill) { const h = $('hit'); h.classList.toggle('head', !!head); h.classList.toggle('kill', !!kill); flash('hit', 1); }
let msgT = 0;
function showMsg(s, d) { const e = $('msg'); e.textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); msgT = d; }
// Messages de points sous le viseur (+100 Élimination…)
function kpop(lines) {
  const box = $('kpop');
  for (const [txt, pts, big] of lines) { const d = document.createElement('div'); if (big) d.className = 'big'; d.innerHTML = (pts ? `<em>+${pts}</em>` : '') + esc(txt); box.append(d); setTimeout(() => d.remove(), 1600); }
  while (box.children.length > 5) box.firstChild.remove();
}
// Chiffres de dégâts qui sautent de la cible
const dmgN = [], _v3 = new THREE.Vector3();
function dmgNumber(p, amount, head) {
  if (!SET.dmgNum || !(amount > 0) || !p) return;
  const el = document.createElement('b'); el.textContent = Math.round(amount); if (head) el.className = 'h';
  $('dmgs').append(el); dmgN.push({ el, p: [p[0], p[1], p[2]], t: 0, dx: (Math.random() - 0.5) * 60 });
  if (dmgN.length > 16) dmgN.shift().el.remove();
}
function updateDmgNums(dt) {
  for (let i = dmgN.length - 1; i >= 0; i--) {
    const d = dmgN[i]; d.t += dt;
    if (d.t > 0.9) { d.el.remove(); dmgN.splice(i, 1); continue; }
    _v3.set(d.p[0], d.p[1], d.p[2]).project(camera);
    if (_v3.z > 1) { d.el.style.opacity = 0; continue; }
    d.el.style.left = ((_v3.x * 0.5 + 0.5) * innerWidth + d.dx * d.t) + 'px'; d.el.style.top = ((-_v3.y * 0.5 + 0.5) * innerHeight - d.t * 60) + 'px';
    d.el.style.opacity = d.t < 0.6 ? 1 : 1 - (d.t - 0.6) / 0.3;
  }
}
function clearDmgNums() { while (dmgN.length) dmgN.pop().el.remove(); $('kpop').innerHTML = ''; }
const nameCls = p => p && p.team === 'r' ? 'rr' : p && p.team === 'b' ? 'bb' : '';
const pic = sk => ICON.sk[sk] || ICON.sk.recrue || '';
const wIcon = (w, cls = '') => ICON.s[w] ? `<img class="${cls}" src="${ICON.s[w]}" alt="${esc(WEAPONS[w] ? WEAPONS[w].name : '')}">` : `<span>[${esc(WEAPONS[w] ? WEAPONS[w].name : w)}]</span>`;
function feed(k, v, w, head) {
  if (!v) return;
  const el = document.createElement('div'), mine = (k && k.id === G.myId) || v.id === G.myId;
  el.className = mine ? 'me' : '';
  el.innerHTML = k && k !== v ? `<span class="${nameCls(k)}">${esc(k.name)}</span>${wIcon(w)}${head ? '<span class="hs" title="Tir à la tête">◎</span>' : ''}<span class="${nameCls(v)}">${esc(v.name)}</span>` : `<span>☠</span><span class="${nameCls(v)}">${esc(v.name)}</span>`;
  addFeed(el);
}
function feedText(s) { const el = document.createElement('div'); el.textContent = s; addFeed(el); }
function addFeed(el) { const f = $('feed'); f.prepend(el); while (f.children.length > 6) f.lastChild.remove(); setTimeout(() => el.remove(), 6000); }
function fmtT(s) { s = Math.max(0, Math.round(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); }

// Viseur (style, couleur, taille dans les réglages)
function buildXh() {
  const st = SET.xhStyle, x = $('xh');
  x.innerHTML = (st === 'cross' || st === 'plus' ? '<i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>' : '') + (st === 'dot' || st === 'plus' || st === 'circle' ? '<i class="d"></i>' : '') + (st === 'circle' ? '<i class="o"></i>' : '');
  x.style.setProperty('--xc', SET.xhColor); x.style.setProperty('--s', SET.xhSize);
}

/* ---------- Minicarte ---------- */
let mmPlan = null, mmT = 0;
function mmBuild() { mmPlan = G.world ? planCanvas(G.world.map, 6) : null; }
function drawMinimap() {
  const c = $('mmc'), g = c.getContext('2d'), P = me(); if (!P || !mmPlan) return;
  const W = c.width, R = W / 2, s = mmPlan.px, k = R / 30, t = now(), pos = P.alive ? P.p : (ME.deathPos || P.p);
  g.clearRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(R, R, R - 1, 0, 7); g.clip();
  g.fillStyle = 'rgba(14,16,22,.85)'; g.fillRect(0, 0, W, W);
  g.save(); g.translate(R, R); g.rotate(P.yaw); g.scale(k / s, k / s); g.globalAlpha = 0.92;
  g.drawImage(mmPlan.canvas, -(mmPlan.ox + pos[0] * s), -(mmPlan.oz + pos[2] * s)); g.restore();
  const cy = Math.cos(P.yaw), sy = Math.sin(P.yaw);
  const at = (x, z) => { let rx = (x - pos[0]) * k, rz = (z - pos[2]) * k; let X = rx * cy - rz * sy, Y = rx * sy + rz * cy; const L = Math.hypot(X, Y), m = R - 10; if (L > m) { X *= m / L; Y *= m / L; } return [R + X, R + Y, L > m]; };
  for (const n of G.nades.values()) { const [x, y] = at(n.p[0], n.p[2]); g.fillStyle = '#ff9a3d'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  for (const o of G.players.values()) {
    if (o.id === G.myId || !o.alive || o.pk) continue;
    const friend = ally(P, o), shooting = t - (o.lastShotT || -9) < 2.5;
    if (!friend && !shooting) continue;
    const [x, y, edge] = at(o.rp[0], o.rp[2]);
    g.save(); g.translate(x, y);
    if (friend) { g.rotate(P.yaw - (o.ryaw || o.yaw || 0)); g.fillStyle = o.team === 'r' ? '#ff6b60' : '#5b9bff'; g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3); g.lineTo(-7, 7); g.closePath(); g.fill(); }
    else { g.globalAlpha = Math.min(1, 2.5 - (t - o.lastShotT)); g.fillStyle = '#ff3b30'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, edge ? 6 : 8, 0, 7); g.fill(); g.stroke(); }
    g.restore();
  }
  // Moi : flèche au centre et cône de vision
  const gr = g.createRadialGradient(R, R, 0, R, R, R * 0.75); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(R, R); g.arc(R, R, R * 0.75, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); g.closePath(); g.fill();
  g.fillStyle = '#ffcc33'; g.strokeStyle = '#1a1405'; g.lineWidth = 2; g.beginPath(); g.moveTo(R, R - 12); g.lineTo(R + 9, R + 9); g.lineTo(R, R + 4); g.lineTo(R - 9, R + 9); g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; g.beginPath(); g.arc(R, R, R - 2, 0, 7); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = 'bold 20px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('N', R - Math.sin(P.yaw) * (R - 16), R - Math.cos(P.yaw) * (R - 16));
}

/* ---------- HUD ---------- */
let hudCache = '', fpsN = 0, fpsT = 0, lowSat = 1, heartT = 0;
function updateHud(dt) {
  const P = me(); if (!P) return;
  const wid = curW(), W = WS(wid), M = MODES[G.room.mode], t = now();
  let top = `<span class="tm${G.tl < 30 ? ' lo' : ''}">${fmtT(G.tl)}</span>`;
  if (M.teams) {
    const pr = x => Math.min(100, x / M.limit * 100).toFixed(1);
    top = `<span class="r"><b>${G.scores.r}</b><span class="pb"><i style="width:${pr(G.scores.r)}%;background:#d2483f"></i></span></span>` + top + `<span class="b"><b>${G.scores.b}</b><span class="pb"><i style="width:${pr(G.scores.b)}%;background:#3b78d6"></i></span></span>`;
  } else if (G.room.mode === 'gun') top += `<span class="s">Arme <em>${Math.min(P.lvl + 1, GUN_LADDER.length)}/${GUN_LADDER.length}</em>&nbsp;${esc(WEAPONS[GUN_LADDER[Math.min(P.lvl, GUN_LADDER.length - 1)]].name)}</span>`;
  else { const r = ranking(), pos = r.indexOf(P) + 1, lead = r[0]; top += `<span class="s"><em>${pos}${pos === 1 ? 'er' : 'e'}</em>${P.kills}${M.limit ? ' / ' + M.limit : ' élim.'}${lead && lead !== P ? ' · ' + esc(lead.name) + ' ' + lead.kills : ''}</span>`; }
  const reloading = ME.reloadEnd > t, ammo = W.melee ? '∞' : ME.ammo[wid];
  const ws = weaponsOf(P), nOk = NADE.modes.includes(G.room.mode);
  const key = top + '|' + Math.ceil(P.hp) + '|' + ammo + '|' + wid + '|' + ME.slot + '|' + reloading + '|' + ME.nades + '|' + ME.st.cur;
  if (key !== hudCache) {
    hudCache = key;
    $('top').innerHTML = top; $('hp').textContent = Math.ceil(P.hp); $('hpi').style.width = P.hp + '%';
    $('hpi').style.background = P.hp > 60 ? '#5ee07a' : P.hp > 30 ? '#ffcc33' : '#ff5a4e';
    $('ammo').textContent = ammo; $('ammo').classList.toggle('lo', !W.melee && ME.ammo[wid] <= Math.ceil(W.mag * 0.25)); $('amax').textContent = W.melee ? '' : '/' + W.mag;
    $('wname').textContent = W.name + ' · ' + W.type; $('wicon').src = ICON.c[wid] || '';
    $('ticks').innerHTML = W.melee || W.mag > 40 ? '' : Array.from({ length: W.mag }, (_, i) => `<i class="${i < ME.ammo[wid] ? '' : 'e'}"></i>`).join('');
    $('slots').innerHTML = Object.entries(ws).map(([k, w]) => `<span class="${+k === ME.slot ? 'on' : ''}">${TOUCH ? '' : k}${ICON.s[w] ? `<img src="${ICON.s[w]}" alt="">` : esc(WEAPONS[w].name)}</span>`).join('');
    $('nades').innerHTML = nOk && ICON.s.nade ? Array.from({ length: Math.max(NADE.perLife, ME.nades) }, (_, i) => `<img src="${ICON.s.nade}" class="${i < ME.nades ? '' : 'off'}" alt="">`).join('') : '';
    $('streak').hidden = ME.st.cur < 2; $('streak').textContent = 'Série ×' + ME.st.cur;
    if ($('tNade')) $('tNade').textContent = 'GREN. ' + ME.nades, $('tNade').hidden = !nOk;
  }
  // Barre de vie : la partie blanche suit avec du retard
  ME.hpLag = ME.hpLag == null ? P.hp : P.hp > ME.hpLag ? P.hp : ME.hpLag + (P.hp - ME.hpLag) * Math.min(1, dt * 3);
  $('hpl').style.width = ME.hpLag + '%';
  // Peu de vie : bords rouges qui battent, image plus terne, cœur
  const low = P.alive && P.hp < 35 ? 1 - P.hp / 35 : 0;
  $('lowhp').style.opacity = low ? (0.45 + 0.55 * low) * (0.75 + 0.25 * Math.sin(t * 6)) : 0;
  const sat = Math.round((1 - low * 0.6) * 10) / 10; if (sat !== lowSat) { lowSat = sat; canvas.style.filter = sat < 1 ? `saturate(${sat})` : ''; }
  if (low > 0.15 && t > heartT) { heartT = t + 0.95 - low * 0.35; SFX.heart(); }
  // Viseur : écart selon la précision, caché quand on vise
  const sp = mySpread(P, W, t), A = ME.ads || 0;
  $('xh').style.setProperty('--g', (4 + sp * 260) + 'px');
  $('xh').style.opacity = (ME.zoom && W.zoom) || !P.alive || emoting() ? 0 : 1 - A * 0.9; $('xh').classList.toggle('on', !!ME.onT); $('autoTag').hidden = !SET.auto || A > 0.5 || emoting();
  $('scope').style.opacity = ME.zoom && W.zoom && P.alive && camera.fov < 40 ? 1 : 0;
  { const pr = P.alive && t < (P.prot || 0); $('prot').hidden = !pr; if (pr) { const n = Math.ceil(P.prot - t); if ($('prot').dataset.n != n) { $('prot').dataset.n = n; $('prot').textContent = '🛡️ Protégé ' + n + ' s'; } } }
  // Aide : recharger
  const h = $('hint');
  if (P.alive && !W.melee && reloading) { h.textContent = 'Rechargement…'; h.className = 'on'; }
  else if (P.alive && !W.melee && ME.ammo[wid] <= Math.ceil(W.mag * 0.25)) { h.innerHTML = `<span class="kb">${TOUCH ? 'RECH.' : esc(keyName(bindOf('reload')))}</span> Recharger`; h.className = 'on' + (ME.ammo[wid] === 0 ? ' red' : ''); }
  else h.className = '';
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').textContent = ''; }
  if (!$('dead').hidden) {
    const tl2 = G.host ? Math.max(0, P.respawnAt - t) : null;
    $('dTime').textContent = G.phase === 'play' ? (tl2 != null && P.respawnAt ? 'Réapparition dans ' + Math.ceil(tl2) + ' s' : 'Réapparition dans un instant…') : '';
    $('dBar').style.width = (tl2 != null && P.respawnAt ? (1 - tl2 / 3) * 100 : 100) + '%';
  }
  if (SET.minimap && t > mmT) { mmT = t + 0.05; drawMinimap(); }
  updateDmgNums(dt);
  if (SET.fps) { fpsN++; if (t > fpsT) { $('fps').textContent = fpsN + ' i/s'; fpsN = 0; fpsT = t + 1; } }
  if (!$('board').hidden && (ME.boardT || 0) < t) { ME.boardT = t + 0.5; renderBoard(); }
}
function renderBoard() {
  const gun = G.room.mode === 'gun', M = MODES[G.room.mode];
  const rows = ranking().map((p, i) => `<tr class="${p.id === G.myId ? 'me' : ''}${p.alive ? '' : ' dead'}"><td>${i + 1}</td><td class="n"><img src="${pic(p.sk)}" alt=""><span class="lv">${p.lv || 1}</span>${cardHtml(p.name, p.cd, nameCls(p))}</td>${gun ? `<td>${Math.min(p.lvl + 1, GUN_LADDER.length)}</td>` : ''}<td>${p.kills}</td><td>${p.deaths}</td><td>${(p.kills / Math.max(1, p.deaths)).toFixed(1)}</td></tr>`).join('');
  $('board').innerHTML = `<div class="bt"><div class="bh"><span>${esc(M.name)} · ${esc(G.world ? G.world.map.name : '')}</span><span>${fmtT(G.tl)}</span></div><table><tr><th>#</th><th>Joueur</th>${gun ? '<th>Arme</th>' : ''}<th>Élim.</th><th>Morts</th><th>Ratio</th></tr>${rows}</table></div>`;
}
function showDead(on, starting) {
  $('dead').hidden = !on;
  if (!on) return;
  ME.firing = false;
  $('dead').querySelector('h2').textContent = starting ? 'Prêt ?' : 'Éliminé';
  const k = G.players.get(ME.killerId);
  $('dBy').innerHTML = starting ? 'La partie commence…' : k && k.id !== G.myId
    ? `<div class="kcard"><img class="p" src="${pic(k.sk)}" alt=""><div><b class="${nameCls(k)}">${esc(k.name)}</b><small>${wIcon(ME.killerW, 'w')} ${esc(WEAPONS[ME.killerW] ? WEAPONS[ME.killerW].name : '')}${k.alive ? ' · il lui reste ' + Math.max(1, Math.round(k.hp)) + ' PV' : ''}</small></div></div>`
    : 'Tu es tombé.';
  const free = ['ffa', 'tdm', 'chrono'].includes(G.room.mode);
  $('dPrimBox').hidden = !free;
  if (free) drawPrim($('dPrim'));
}
// Cartes d'armes : image, nom, type, barres (dégâts, cadence, portée)
function wCard(w, attr, on, key) {
  const W = WEAPONS[w], d = W.dmg * (W.pellets || 1), lk = wLvl(w) > myLvl();
  const bars = [['Dégâts', Math.min(1, d / 130)], ['Cadence', Math.min(1, 0.055 / W.rate)], ['Portée', Math.min(1, W.range / 360)]];
  return `<button class="wc${lk ? ' lk' : ''}" ${attr} aria-pressed="${on}" ${lk ? 'aria-disabled="true"' : ''} title="${esc(W.type)}${lk ? ' · se débloque au niveau ' + wLvl(w) : key ? ' · touche ' + key : ''}"><img src="${ICON.c[w] || ''}" alt=""><b>${lk ? '🔒 ' : ''}${esc(W.name)}</b><small>${lk ? 'Niveau ' + wLvl(w) : esc(W.type)}</small><span class="bars">${bars.map(([n, v]) => `<span class="bar" title="${n} : ${Math.round(v * 100)} / 100"><em>${n}</em><i style="--v:${Math.round(v * 100)}%"></i></span>`).join('')}</span></button>`;
}
// Choix des armes : catégorie d'arme principale, puis les armes de cette catégorie et les pistolets.
let primCat = kindOf(ME.prim);
const shownPrim = () => PRIMARIES.filter(p => kindOf(p) === primCat);
function drawPrim(el) {
  const n = PRIMARIES.length + SECONDARIES.length + 1;
  el.innerHTML = `<span class="wsep">Principale · ${n} armes en tout</span><p class="wleg"><b>Dégâts</b> : force de chaque tir · <b>Cadence</b> : vitesse de tir · <b>Portée</b> : distance où l'arme reste efficace. Plus la barre est longue, mieux c'est.</p><div class="wcats">${PRIM_CATS.map(([k, t]) => `<button data-c="${k}" aria-pressed="${k === primCat}">${esc(t)}${kindOf(ME.prim) === k ? ' •' : ''}</button>`).join('')}</div>` +
    shownPrim().map((p, i) => wCard(p, `data-p="${p}"`, p === ME.prim, i < 5 ? i + 4 : 0)).join('') +
    `<span class="wsep">Secondaire</span>` + SECONDARIES.map(p => wCard(p, `data-s="${p}"`, p === ME.sec)).join('');
}
// Résumé de mon équipement (salon)
function attNames(w) { const a = PROF.att[w] || {}; const n = attSlots(w).map(sl => a[sl] ? attOf(sl, a[sl]).name : '').filter(Boolean); return n.length ? n.join(' · ') : 'Sans accessoire'; }
function drawLoadout() {
  const el = $('sLoad'); if (!el) return;
  el.innerHTML = `<div class="ld">${[ME.prim, ME.sec].map(w => `<div><img src="${ICON.c[w] || ''}" alt=""><b>${esc(WEAPONS[w].name)}</b><small>${esc(WEAPONS[w].type)}<br>${esc(attNames(w))}</small></div>`).join('')}</div>`;
}
function redrawPrim() { for (const el of [$('dPrim'), $('prWpn')]) if (el) drawPrim(el); }
function setSec(p) {
  if (!SECONDARIES.includes(p) || wLvl(p) > myLvl()) return; ME.sec = p; sv('sec', p);
  const P = me(); if (P) P.sec = p;
  if (G.online && !G.host) G.net.send({ t: 'prim', p: ME.prim, s: p });
  redrawPrim(); if (!$('prof').hidden && prTab === 'ar') drawProfile(); drawLoadout();
  resetAmmo(); SFX.ui();
}
// Tenue, chapeau, animal, camo ou apparence changés : les autres joueurs le voient aussi
function sendLook() {
  if (!G.online) return;
  if (G.host) { const P = G.players.get('h'); if (P) { const keep = [P.prim, P.sec, P.lv]; myLook(P); [P.prim, P.sec] = keep; } if (G.phase === 'lobby') sendLobby(); }
  else if (G.net) G.net.send({ t: 'look', sk: PROF.skin, cm: PROF.camo, ht: PROF.hat, pt: PROF.pet, ap: PROF.ap, cd: PROF.card });
}
function myLook(P) { P.prim = ME.prim; P.sec = ME.sec; P.sk = PROF.skin; P.cm = PROF.camo; P.ht = PROF.hat; P.pt = PROF.pet; P.ap = PROF.ap; P.cd = PROF.card; P.lv = myLvl(); }
// XP de fin de partie : renvoie le détail pour l'écran de fin.
function awardXp(m) {
  if (!ME.played) return null;
  ME.played = false;
  const P = me(), won = (m.win === G.myId && ME.mk > 0) || (P && (m.win === 'r' || m.win === 'b') && P.team === m.win);
  const gain = ME.xpGain + XP.game + (won ? XP.win : 0), before = myLvl();
  PROF.xp += gain; PROF.games++; PROF.kills += ME.mk; if (won) PROF.wins++;
  PROF.deaths = (PROF.deaths || 0) + ME.st.deaths; PROF.heads = (PROF.heads || 0) + ME.st.heads; PROF.best = Math.max(PROF.best || 0, ME.st.best);
  onGameEnd({ won, kills: ME.st.kills, deaths: ME.st.deaths, mode: G.room.mode });
  saveProf();
  lbSend();
  const after = myLvl(), un = []; for (let l = before + 1; l <= after; l++) un.push(...rewardsAt(l));
  if (P) P.lv = after;
  if (after > before) setTimeout(() => SFX.level(), 300);
  return { gain, won, before, after, un };
}
function setPrim(p) {
  if (!PRIMARIES.includes(p) || wLvl(p) > myLvl()) return; ME.prim = p; sv('prim', p);
  const P = me(); if (P) P.prim = p;
  if (G.online && !G.host) G.net.send({ t: 'prim', p });
  redrawPrim(); if (!$('prof').hidden && prTab === 'ar') drawProfile(); drawLoadout();
  resetAmmo(); SFX.ui();
}
$('dPrim').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { primCat = b.dataset.c; redrawPrim(); SFX.ui(); } else b.dataset.s ? setSec(b.dataset.s) : setPrim(b.dataset.p); });

function showLobby() {
  show('lobby');
  $('lOnline').hidden = !G.online;
  $('lCode').textContent = G.code;
  $('lTitle').textContent = G.online ? 'Salon privé' : 'Partie solo';
  const pl = G.lobbyPl || [[G.myId, myName(), myLvl(), PROF.skin, PROF.card]];
  $('lPlayers').innerHTML = pl.map(([id, n, lv, sk, cd]) => `<li><img src="${pic(sk)}" alt=""><span class="lv">${lv || 1}</span>${cardHtml(n, cd)}${id === 'h' && G.online ? '<small>hôte</small>' : ''}${id === G.myId ? '<small>toi</small>' : ''}</li>`).join('') + (G.room.bots ? `<li style="opacity:.75"><span class="lv" style="background:#8a8fa0">+${G.room.bots}</span>bot${G.room.bots > 1 ? 's' : ''} · ${['facile', 'normal', 'difficile'][G.room.diff] || ''}</li>` : '');
  $('lPlTitle').textContent = G.online ? `Joueurs (${pl.length}/8)` : 'Joueurs';
  const dis = !G.host;
  $('sMode').innerHTML = Object.values(MODES).map(m => `<button class="opt" data-v="${m.id}" aria-pressed="${G.room.mode === m.id}" ${dis ? 'disabled' : ''}><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`).join('');
  $('sMap').innerHTML = Object.values(MAPS).map(m => `<button class="mapc" data-v="${m.id}" aria-pressed="${G.room.map === m.id}" ${dis ? 'disabled' : ''}><img src="${mapThumb(m)}" alt=""><b>${esc(m.name)}</b></button>`).join('');
  $('sBots').innerHTML = [0, 1, 3, 5, 7].map(n => `<button data-v="${n}" aria-pressed="${G.room.bots === n}" ${dis ? 'disabled' : ''}>${n}</button>`).join('');
  $('sTod').innerHTML = TODS.map(([v, n]) => `<button data-v="${v}" aria-pressed="${(G.room.tod || 'auto') === v}" ${dis ? 'disabled' : ''}>${n}</button>`).join('');
  $('sDiff').innerHTML = ['Facile', 'Normal', 'Difficile'].map((n, i) => `<button data-v="${i}" aria-pressed="${G.room.diff === i}" ${dis ? 'disabled' : ''}>${n}</button>`).join('');
  drawLoadout();
  $('lStart').hidden = !G.host; $('lWait').hidden = G.host;
  $('lErr').textContent = '';
  lobbyWorld();
}
// Dans le salon, on survole la carte choisie
function lobbyWorld() { if (G.phase === 'lobby' && (!G.world || G.world.map.id !== G.room.map || (G.world.map.tod || 'auto') !== (G.room.tod || 'auto'))) { unloadWorld(); setWorld(MAPS[G.room.map] || MAPS.warehouse); } }
function setRoom(k, v) { if (!G.host) return; G.room[k] = v; sv('room', G.room); SFX.ui(); sendLobby(); }
$('sMode').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setRoom('mode', b.dataset.v); });
$('sMap').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setRoom('map', b.dataset.v); });
$('sBots').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setRoom('bots', +b.dataset.v); });
$('sTod').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { setRoom('tod', b.dataset.v); lobbyWorld(); } });
$('sDiff').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setRoom('diff', +b.dataset.v); });
$('lProf').onclick = () => openProfile('ar');

// Joueur du match et action du match
function matchSummary(rank, gun) {
  if (!rank || !rank.length) return '';
  const sc = r => (gun ? r[5] * 150 : 0) + r[3] * 100 + (r[9] || 0) * 50 + (r[10] || 0) * 30 - r[4] * 25;
  const mvp = rank.slice().sort((a, b) => sc(b) - sc(a))[0];
  const acts = [];
  for (const r of rank) {
    if ((r[10] || 0) >= 3) acts.push([r[10] * 40, r, `Série de ${r[10]} éliminations sans mourir`]);
    if ((r[11] || 0) >= 25) acts.push([r[11] * 2.2, r, `Élimination de loin : ${r[11]} m`]);
    if ((r[9] || 0) >= 3) acts.push([r[9] * 32, r, `${r[9]} tirs à la tête mortels`]);
  }
  acts.sort((a, b) => b[0] - a[0]);
  const act = acts[0];
  const ratio = (mvp[3] / Math.max(1, mvp[4])).toFixed(1);
  return `<div class="sumc"><span>🏅 Joueur du match</span><b>${cardHtml(mvp[1], mvp[8])}</b><small>${mvp[3]} élim. · ${mvp[4]} morts · ratio ${ratio}${mvp[9] ? ' · ' + mvp[9] + ' à la tête' : ''}</small></div>` +
    (act ? `<div class="sumc"><span>⚡ Action du match</span><b>${cardHtml(act[1][1], act[1][8])}</b><small>${esc(act[2])}</small></div>` : '');
}
function showEnd(m) {
  show('end');
  const mine = m.win === G.myId, P = me(), gun = m.mode === 'gun';
  let title, sub;
  if (m.win === 'draw') { title = 'Égalité'; sub = 'Personne ne l\'emporte.'; }
  else if (m.win === 'r' || m.win === 'b') { const won = P && P.team === m.win; title = won ? 'Victoire !' : 'Défaite'; sub = `${m.win === 'r' ? 'Les Rouges' : 'Les Bleus'} gagnent ${m.s[m.win]} à ${m.s[m.win === 'r' ? 'b' : 'r']}.`; }
  else { const w = m.rank.find(r => r[0] === m.win); title = mine ? 'Victoire !' : 'Partie terminée'; sub = w ? `${w[1]} gagne la partie.` : ''; }
  $('eTitle').innerHTML = title.replace(/^(\S+)/, '<span>$1</span>'); $('eSub').textContent = sub;
  const cls = r => r[2] === 'r' ? 'rr' : r[2] === 'b' ? 'bb' : '';
  const top3 = m.rank.slice(0, 3);
  podiumShow($('ePodC'), top3.map(r => ({ name: r[1], look: lookOf(r[7], r[12], r[13]), camo: camoOf(r[14]).color })));
  const onPod = top3.findIndex(r => r[0] === G.myId);
  $('eEmo').hidden = onPod < 0;
  $('eSum').innerHTML = matchSummary(m.rank, gun);
  $('ePod').innerHTML = [1, 0, 2].filter(i => top3[i]).map(i => { const r = top3[i]; return `<div class="p${i + 1}"><b class="${cls(r)}">${cardHtml(r[1], r[8])}</b><small>${gun ? 'arme ' + Math.min(r[5] + 1, GUN_LADDER.length) + ' · ' : ''}${r[3]} élim.</small><div class="st">${i + 1}</div></div>`; }).join('');
  $('eTable').innerHTML = `<table class="rk">${m.rank.map((r, i) => `<tr class="${r[0] === G.myId ? 'me' : ''}"><td style="width:28px;color:#8a8fa0">${i + 1}</td><td class="${cls(r)}" style="font-weight:700">${cardHtml(r[1], r[8])}</td><td>${gun ? 'arme ' + Math.min(r[5] + 1, GUN_LADDER.length) + ' · ' : ''}${r[3]} / ${r[4]}</td></tr>`).join('')}</table>`;
  const S = ME.st, acc = S.shots ? Math.round(S.hitShots / S.shots * 100) : 0;
  $('eStats').innerHTML = [[S.kills, 'éliminations'], [S.deaths, 'morts'], [(S.kills / Math.max(1, S.deaths)).toFixed(1), 'ratio'], [acc + '%', 'précision'], [S.heads, 'tirs à la tête'], [S.best, 'meilleure série']].map(([v, n]) => `<div><b>${v}</b><span>${n}</span></div>`).join('');
  const X = m.xp;
  $('eXp').hidden = !X;
  if (X) {
    const L = levelOf(PROF.xp);
    $('eXp').innerHTML = `<div class="xprow"><b>+${X.gain} XP</b><span>${X.after > X.before ? `Niveau ${X.before} → <b>${X.after}</b> !` : `Niveau ${X.after}`}</span></div><div class="xpbar"><i style="width:${Math.round(L.into / L.need * 100)}%"></i></div><small class="small">${L.into} / ${L.need} XP pour le niveau ${X.after + 1}</small>` +
      (X.un.length ? `<p class="unl">Débloqué : ${X.un.map(u => esc(u[2].toLowerCase() + ' ' + u[1])).join(', ')}. Équipe-le dans Profil ou dans le choix des armes.</p>` : '');
  }
  $('eAgain').hidden = !G.host; $('eLobby').hidden = !G.host; $('eWait').hidden = G.host;
  $('eLobby').textContent = G.online ? 'Retour au salon' : 'Changer de carte';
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
  const tok = connTok;
  for (let i = 0; i < 3; i++) {
    const code = NET.newCode();
    try {
      const n = await NET.host(code, { join: hostOnJoin, msg: hostOnMsg, leave: hostOnLeave, error: e => toast(NET.errText(e)) });
      if (tok !== connTok) { try { n.close(); } catch (e) { } return; }
      G.net = n; G.online = true; G.code = code; history.replaceState(null, '', '?salon=' + code + keepPeer());
      startHostLocal(); setBusy(false); return;
    } catch (e) { if (tok !== connTok) return; if (!e || e.type !== 'unavailable-id') { setBusy(false); $('mErr').textContent = NET.errText(e); return; } }
  }
  setBusy(false); $('mErr').textContent = 'Impossible de créer le salon. Réessaie.';
}
async function joinRoom() {
  initAudio(); saveName();
  const code = NET.cleanCode($('jcode').value);
  if (code.length !== 5) { $('mErr').textContent = 'Le code fait 5 caractères.'; return; }
  setBusy(true); const tok = connTok;
  try {
    const n = await NET.join(code, { msg: clientOnMsg, close: () => { if (G.net === n) leave('L\'hôte a quitté la partie, ou la connexion a été perdue.'); }, error: () => { } });
    if (tok !== connTok) { try { n.close(); } catch (e) { } return; }
    G.net = n;
    resetPlayers(); G.online = true; G.host = false; G.code = code; G.myId = '?';
    history.replaceState(null, '', '?salon=' + code + keepPeer());
    if (G.net.relay) toast('Connexion directe bloquée : tu passes par le relais');
    G.net.send({ t: 'hello', v: VERSION, name: myName(), prim: ME.prim, se: ME.sec, sk: PROF.skin, cm: PROF.camo, ht: PROF.hat, pt: PROF.pet, ap: PROF.ap, cd: PROF.card, lv: myLvl() });
    setBusy(false);
  } catch (e) { if (tok !== connTok) return; setBusy(false); $('mErr').textContent = NET.errText(e); }
}
function keepPeer() { const q = new URLSearchParams(location.search).get('peer'); return q ? '&peer=' + q : ''; }
function playSolo() { initAudio(); saveName(); G.online = false; G.net = null; G.code = ''; startHostLocal(); }
// Connexion en cours : on peut l'annuler (le numéro change, la connexion qui arrive après est fermée).
let connTok = 0;
function setBusy(b) { for (const id of ['bCreate', 'bJoin', 'bSolo']) $(id).disabled = b; $('mErr').textContent = b ? 'Connexion…' : ''; $('mCancel').hidden = !b; if (b) connTok++; }
$('mCancel').onclick = () => { connTok++; setBusy(false); connTok++; SFX.ui(); };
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
/* ---------- Pause et réglages ---------- */
const TABS = [['jeu', 'Jeu'], ['gfx', 'Graphismes'], ['son', 'Son'], ['ui', 'Interface'], TOUCH ? ['tact', 'Tactile'] : ['keys', 'Touches']];
const pct = v => Math.round(v * 100) + '%';
const SUI = {
  jeu: [
    ['range', 'sens', 'Sensibilité', 'Vitesse pour tourner la caméra.', 0.2, 3, 0.05, v => v.toFixed(2)],
    ['range', 'adsSens', 'Sensibilité en visant', 'Plus bas : visée plus fine.', 0.3, 1.5, 0.05, pct],
    ['range', 'hfov', 'Champ de vision', 'Ce que tu vois sur les côtés.', 70, 120, 1, v => v + '°'],
    ['check', 'auto', 'Tir automatique', 'L\'arme tire toute seule quand le viseur est sur un ennemi.'],
    ['check', 'assist', 'Aide à la visée', 'Le viseur se cale sur l\'ennemi visé.'],
    ['check', 'invY', 'Inverser haut et bas', 'Pour ceux qui visent « comme un avion ».'],
    ['check', 'bob', 'Mouvements de caméra', 'Balancement en marchant, inclinaison sur les côtés.']
  ],
  gfx: [
    ['seg', 'quality', 'Qualité', 'Ombres, nuages, particules. Baisse-la si le jeu saccade.', Object.fromEntries(Object.entries(QUALITY).map(([k, q]) => [k, q.name]))],
    ['range', 'res', 'Résolution', 'Netteté de l\'image (moins = plus fluide).', 0.5, 1, 0.05, pct],
    ['check', 'fps', 'Images par seconde', 'Affiche la fluidité en bas à droite.']
  ],
  son: [['range', 'vol', 'Volume', '', 0, 1, 0.05, pct]],
  ui: [
    ['seg', 'xhStyle', 'Viseur', '', { cross: 'Croix', plus: 'Croix + point', dot: 'Point', circle: 'Cercle' }],
    ['color', 'xhColor', 'Couleur du viseur', '', ['#ffffff', '#ffcc33', '#5ee07a', '#46d8ff', '#ff4fd8', '#ff4b3e']],
    ['range', 'xhSize', 'Taille du viseur', '', 0.6, 1.6, 0.05, pct],
    ['check', 'minimap', 'Minicarte', 'Montre les alliés et les ennemis qui tirent.'],
    ['check', 'dmgNum', 'Dégâts affichés', 'Les chiffres qui sautent quand tu touches.'],
    ['range', 'hudScale', 'Taille de l\'interface', '', 0.75, 1.3, 0.05, pct]
  ],
  tact: [
    ['range', 'touchSize', 'Taille des boutons', '', 0.75, 1.4, 0.05, pct],
    ['range', 'touchOp', 'Opacité des boutons', '', 0.2, 0.9, 0.05, pct]
  ]
};
let curTab = 'jeu', waitKey = null;
function openPause(asSettings) {
  $('pause').hidden = false;
  const inGame = G.phase === 'play' && !asSettings;
  $('pTitle').textContent = inGame ? 'Pause' : 'Réglages';
  $('pCode').textContent = inGame ? (G.online ? 'Code du salon : ' + G.code + (G.host ? ' · tu es l\'hôte : si tu quittes, la partie s\'arrête' : '') : 'Partie solo (le jeu continue en fond).') : 'Gardés sur cet appareil.';
  $('pResume').textContent = inGame ? 'Reprendre' : 'OK'; $('pQuit').hidden = !inGame;
  waitKey = null; drawSettings();
}
function drawSettings() {
  $('pTabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === curTab}">${n}</button>`).join('');
  const head = (n, d) => `<div><b>${esc(n)}</b>${d ? `<small>${esc(d)}</small>` : ''}</div>`;
  let h = '';
  if (curTab === 'keys') {
    h = ACTIONS.map(([a, n]) => `<div class="srow">${head(n)}<button class="kbtn${waitKey === a ? ' wait' : ''}" data-k="${a}">${waitKey === a ? 'Appuie sur une touche…' : esc(keyName(bindOf(a)))}</button></div>`).join('') +
      `<div class="srow">${head('Tirer, viser, changer d\'arme', 'Clic gauche, clic droit, 1 2 3 ou la molette. Échap : pause.')}</div>`;
  } else for (const r of SUI[curTab]) {
    const [type, k, n, d] = r;
    if (type === 'range') h += `<div class="srow">${head(n, d)}<input type="range" data-s="${k}" min="${r[4]}" max="${r[5]}" step="${r[6]}" value="${SET[k]}"><span class="val">${r[7](SET[k])}</span></div>`;
    if (type === 'check') h += `<div class="srow">${head(n, d)}<button class="sw" role="switch" data-s="${k}" aria-checked="${!!SET[k]}" aria-label="${esc(n)}"></button></div>`;
    if (type === 'seg') h += `<div class="srow">${head(n, d)}<div class="seg">${Object.entries(r[4]).map(([v, l]) => `<button data-s="${k}" data-v="${v}" aria-pressed="${SET[k] === v}">${esc(l)}</button>`).join('')}</div></div>`;
    if (type === 'color') h += `<div class="srow">${head(n, d)}<div class="cols">${r[4].map(c => `<button data-s="${k}" data-v="${c}" aria-pressed="${SET[k] === c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>`;
  }
  h += `<button class="btn alt sm" data-reset="${curTab}" style="margin-top:12px">${curTab === 'keys' ? 'Touches par défaut' : 'Valeurs par défaut'}</button>`;
  $('pBody').innerHTML = h;
}
function applySetting(k) {
  saveSet();
  if (k === 'vol') setVolume(SET.vol);
  if (k === 'quality' || k === 'res') applyQuality();
  if (k === 'hudScale') document.documentElement.style.setProperty('--hs', SET.hudScale);
  if (k === 'xhStyle' || k === 'xhColor' || k === 'xhSize') buildXh();
  if (k === 'touchSize' || k === 'touchOp') { $('touch').style.setProperty('--ts', SET.touchSize); $('touch').style.setProperty('--to', SET.touchOp); }
  if (k === 'minimap') $('mm').hidden = !SET.minimap;
  if (k === 'fps') $('fps').hidden = !SET.fps;
}
function applyAllSettings() { for (const k of ['vol', 'hudScale', 'xhStyle', 'touchSize', 'minimap', 'fps']) applySetting(k); }
$('pTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; curTab = b.dataset.t; waitKey = null; SFX.ui(); drawSettings(); });
$('pBody').addEventListener('input', e => {
  const k = e.target.dataset.s; if (!k || e.target.type !== 'range') return;
  SET[k] = +e.target.value; const r = Object.values(SUI).flat().find(x => x[1] === k);
  if (r) e.target.nextElementSibling.textContent = r[7](SET[k]);
  applySetting(k);
});
$('pBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.reset) {
    if (b.dataset.reset === 'keys') SET.binds = {};
    else for (const r of SUI[b.dataset.reset]) { SET[r[1]] = DEFAULTS[r[1]]; applySetting(r[1]); }
    saveSet(); SFX.ui(); drawSettings(); return;
  }
  if (b.dataset.k) { waitKey = waitKey === b.dataset.k ? null : b.dataset.k; drawSettings(); return; }
  const k = b.dataset.s; if (!k) return;
  if (b.classList.contains('sw')) SET[k] = !SET[k]; else SET[k] = b.dataset.v;
  SFX.ui(); applySetting(k); drawSettings();
});
// Nouvelle touche pour une action (échange avec l'action qui l'avait)
function captureKey(e) {
  if (!waitKey) return false;
  e.preventDefault();
  if (e.code !== 'Escape') {
    const old = bindOf(waitKey), other = ACTIONS.find(([a]) => a !== waitKey && bindOf(a) === e.code);
    if (other) SET.binds[other[0]] = old;
    SET.binds[waitKey] = e.code; saveSet(); SFX.ui();
  }
  waitKey = null; drawSettings(); return true;
}
$('pResume').onclick = () => { $('pause').hidden = true; waitKey = null; if (G.phase === 'play') lockPointer(); };
$('pQuit').onclick = () => { $('pause').hidden = true; leave(); };
canvas.addEventListener('mousedown', e => {
  if (G.phase !== 'play' || TOUCH) return;
  initAudio();
  if (!document.pointerLockElement) { if ($('pause').hidden) lockPointer(); return; }
  if (e.button === 0) { closeEmoBar(); ME.firing = true; ME.buf = now() + 0.2; fire(); }
  if (e.button === 2) { ME.zoom = true; }
});
addEventListener('mouseup', e => { if (e.button === 0) ME.firing = false; if (e.button === 2) ME.zoom = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (!document.pointerLockElement || G.phase !== 'play') return;
  const P = me(); if (!P || !P.alive) return;
  const k = 0.0022 * SET.sens * (camera.fov / baseFov()) * (ME.zoom ? SET.adsSens : 1);
  P.yaw -= e.movementX * k; P.pitch = clamp(P.pitch - e.movementY * k * (SET.invY ? -1 : 1), -1.5, 1.5);
  ME.lookDX = (ME.lookDX || 0) + e.movementX; ME.lookDY = (ME.lookDY || 0) + e.movementY;
});
addEventListener('wheel', e => { if (G.phase === 'play' && document.pointerLockElement) cycleSlot(e.deltaY > 0 ? 1 : -1); }, { passive: true });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') { if (e.target.id === 'jcode') joinRoom(); } return; }
  if (captureKey(e)) return;
  if (G.phase !== 'play') return;
  keys[e.code] = true;
  const act = actionOf(e.code);
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || act === 'board') e.preventDefault();
  if (e.repeat) return;
  if (act === 'emote') { toggleEmoBar(); return; }
  if (!$('emoBar').hidden) { if (/^Digit[1-5]$/.test(e.code)) { doEmote(EMOTES[+e.code.slice(5) - 1][0]); return; } closeEmoBar(); }
  if (act === 'board') { renderBoard(); $('board').hidden = false; }
  if (act === 'reload') reload();
  if (act === 'nade') throwNade();
  if (act === 'melee') selectSlot(3);
  const P = me();
  if (/^Digit[1-3]$/.test(e.code)) selectSlot(+e.code.slice(5));
  if (/^Digit[4-8]$/.test(e.code) && P && !P.alive && !$('dPrimBox').hidden) setPrim(shownPrim()[+e.code.slice(5) - 4]);
});
addEventListener('keyup', e => { keys[e.code] = false; if (actionOf(e.code) === 'board') $('board').hidden = true; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; ME.firing = false; });

/* ---------- Tactile ---------- */
if (TOUCH) {
  document.body.classList.add('touch');
  const T = $('touch'), joy = $('joy'), knob = joy.firstElementChild;
  const btn = (id, down, up) => { const b = $(id); b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); initAudio(); down(e); }, { passive: false }); b.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); up && up(e); }, { passive: false }); };
  btn('tFire', () => { ME.firing = true; ME.buf = now() + 0.2; fire(); }, () => { ME.firing = false; });
  btn('tJump', () => { touch.jump = true; }, () => { touch.jump = false; });
  btn('tEmo', () => toggleEmoBar());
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
        const kk = k * (ME.zoom ? SET.adsSens : 1); P.yaw -= (t.clientX - touch.look.x) * kk; P.pitch = clamp(P.pitch - (t.clientY - touch.look.y) * kk * (SET.invY ? -1 : 1), -1.5, 1.5); ME.lookDX = (ME.lookDX || 0) + (t.clientX - touch.look.x) * 0.5; ME.lookDY = (ME.lookDY || 0) + (t.clientY - touch.look.y) * 0.5;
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
    const kk = k * (ME.zoom ? SET.adsSens : 1); P.yaw -= (t.clientX - touch.fire.x) * kk; P.pitch = clamp(P.pitch - (t.clientY - touch.fire.y) * kk * (SET.invY ? -1 : 1), -1.5, 1.5); ME.lookDX = (ME.lookDX || 0) + (t.clientX - touch.fire.x) * 0.5; ME.lookDY = (ME.lookDY || 0) + (t.clientY - touch.fire.y) * 0.5;
    touch.fire.x = t.clientX; touch.fire.y = t.clientY;
  }, { passive: true });
  $('tFire').addEventListener('touchend', () => { touch.fire = null; });
  $('dPrim').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
}

/* ---------- Profil ---------- */
function updateMenuLvl() {
  const L = levelOf(PROF.xp);
  $('mPic').src = bustPic('me|' + PROF.skin + '|' + PROF.hat + '|' + PROF.ap, lookOf(PROF.skin, PROF.hat, PROF.ap));
  $('mLvl').innerHTML = `<span class="lv">${L.lvl}</span>Niveau ${L.lvl} · ${esc(skinOf(PROF.skin).name)}`;
  $('mXp').style.width = Math.round(L.into / L.need * 100) + '%'; $('mXpT').textContent = `${L.into} / ${L.need} XP`;
  $('scName').innerHTML = cardHtml(myName(), PROF.card);
  { const D = dailies(); $('bDailyT').textContent = `Défis du jour ${D.filter(d => d.done).length}/${D.length} · Succès ${ACH.filter(a => PROF.ach[a.id]).length}/${ACH.length}`; } $('scSkin').textContent = `Niveau ${L.lvl} · tenue ${skinOf(PROF.skin).name} · camo ${camoOf(PROF.camo).name}`;
}
let prTab = 'ap';
const PR_GROUPS = { ap: ['ap', 'cd'], tn: ['sk', 'ht'], wp: ['ar', 'cm'], pt: ['pt'], tr: ['dl', 'ac', 'tr'] }, PR_SUB = { ap: 'Personnage', cd: 'Carte de visite', sk: 'Tenues', ht: 'Chapeaux', ar: 'Armes et accessoires', cm: 'Revêtements', dl: 'Défis du jour', ac: 'Succès', tr: 'Niveaux et stats' };
const prLast = { ap: 'ap', tn: 'sk', wp: 'ar', tr: 'dl' };
const groupOf = t => Object.keys(PR_GROUPS).find(g => PR_GROUPS[g].includes(t)) || 'ap';
function drawProfile() {
  const L = levelOf(PROF.xp);
  $('prHead').innerHTML = `<div class="xprow"><b><span class="lv big">${L.lvl}</span>Niveau ${L.lvl}</b><span class="small">${L.into} / ${L.need} XP</span></div><div class="xpbar"><i style="width:${Math.round(L.into / L.need * 100)}%"></i></div>`;
  const statsHtml = `<div class="stats"><div><b>${PROF.games}</b><span>parties</span></div><div><b>${PROF.wins}</b><span>victoires</span></div><div><b>${PROF.kills}</b><span>éliminations</span></div><div><b>${(PROF.kills / Math.max(1, PROF.deaths || 0)).toFixed(1)}</b><span>ratio</span></div><div><b>${PROF.heads || 0}</b><span>tirs à la tête</span></div><div><b>${PROF.best || 0}</b><span>meilleure série</span></div></div>
    <p class="small" style="margin:8px 0 0">XP : ${XP.kill} par élimination, +${XP.head} à la tête, bonus de série, ${XP.game} par partie, ${XP.win} pour une victoire.</p>`;
  const card = (attr, on, lock, img, name, lvl, cls = '') => `<button class="sk" ${attr} aria-pressed="${on}" ${lock ? 'disabled' : ''}>${img ? `<img ${cls} src="${img}" alt="">` : `<span class="noimg">∅</span>`}<b>${esc(name)}</b><small>${lock ? '🔒 niveau ' + lvl : on ? 'équipé' : 'disponible'}</small></button>`;
  const tab = prTab;
  if (tab === 'sk') $('prSkins').innerHTML = SKINS.map(k => card(`data-k="${k.id}"`, PROF.skin === k.id, k.lvl > L.lvl, pic(k.id), k.name, k.lvl)).join('');
  if (tab === 'ht') $('prHats').innerHTML = HATS.map(h => card(`data-h="${h.id}"`, PROF.hat === h.id, h.lvl > L.lvl, bustPic(PROF.skin + '|' + h.id + '|' + PROF.ap, lookOf(PROF.skin, h.id, PROF.ap)), h.name, h.lvl)).join('');
  if (tab === 'pt') $('prPets').innerHTML = PETS.map(h => card(`data-pt="${h.id}"`, PROF.pet === h.id, h.lvl > L.lvl, petPic(h.id), h.name, h.lvl)).join('');
  if (tab === 'cm') $('prCamos').innerHTML = CAMOS.map(k => card(`data-c="${k.id}"`, PROF.camo === k.id, k.lvl > L.lvl, ICON.cm[k.id] || '', k.name, k.lvl, 'class="g"')).join('');
  if (tab === 'ar') drawArmory(L.lvl);
  if (tab === 'tr') drawTiers(L.lvl, statsHtml);
  if (tab === 'ap') drawAppearance();
  if (tab === 'cd') drawCardTab();
  if (tab === 'dl') drawDaily();
  if (tab === 'ac') drawAch();
  iconsDone();
  const box = { cd: 'prCard', dl: 'prDaily', ac: 'prAch', ap: 'prAp', sk: 'prSkins', ht: 'prHats', pt: 'prPets', cm: 'prCamos', ar: 'prArm', tr: 'prTiers' };
  for (const k in box) $(box[k]).hidden = k !== tab;
  const g = groupOf(tab);
  for (const b of $('prTabs').children) b.setAttribute('aria-selected', b.dataset.g === g);
  $('prSub').innerHTML = PR_GROUPS[g].length > 1 ? PR_GROUPS[g].map(t => `<button data-t="${t}" aria-pressed="${t === tab}">${PR_SUB[t]}</button>`).join('') : '';
}
// Onglet Armes : choix des armes (principale et secondaire), puis accessoires de l'arme choisie.
let arW = null;
function drawArmory(lvl) {
  if (arW !== ME.prim && arW !== ME.sec) arW = ME.prim;
  const cur = PROF.att[arW] || {}, B = WEAPONS[arW], A = withAtts(arW, cur);
  const rows = attSlots(arW).map(sl => `<div class="arow"><span>${esc(ATTS[sl].name)}</span><div class="aopts">${ATTS[sl].list.map(a => `<button data-sl="${sl}" data-a="${a.id}" aria-pressed="${(cur[sl] || '') === a.id}" ${a.lvl > lvl ? 'disabled' : ''}>${esc(a.name)}<small>${a.lvl > lvl ? '🔒 niveau ' + a.lvl : esc(a.desc || 'De base')}</small></button>`).join('')}</div></div>`).join('');
  const cmp = (name, b, a, fmt, lowGood) => { const d = a - b, cls = Math.abs(d) < 1e-9 ? '' : (d < 0) === !!lowGood ? 'up' : 'dn'; return `<div>${name}<b class="${cls}">${fmt(a)}${cls ? ` <small>(avant ${fmt(b)})</small>` : ''}</b></div>`; };
  const pc = v => Math.round(v * 1000) / 10 + '', sec = v => v.toFixed(2).replace('.', ',') + ' s';
  const stats = `<div class="astats">${cmp('Recul', B.recoil, A.recoil, v => pc(v), true)}${cmp('Dispersion en mouvement', B.move, A.move, v => pc(v), true)}${cmp('Dispersion sans viser', B.zoom ? B.hip : B.spread, A.zoom ? A.hip : A.spread, v => pc(v), true)}${cmp('Chargeur', B.mag, A.mag, v => v + ' balles')}${cmp('Recharge', B.reload, A.reload, sec, true)}${cmp('Grossissement', B.ads, A.ads, v => '×' + v.toFixed(1).replace('.', ','))}<div>Son<b class="${A.quiet ? 'up' : ''}">${A.quiet ? 'Discret' : 'Normal'}</b></div></div>`;
  $('prArm').innerHTML = `<div class="wpns" id="prWpn"></div>
    <div class="edhead"><span>Modifier</span>${[ME.prim, ME.sec].map(w => `<button data-ed="${w}" aria-pressed="${w === arW}">${esc(WEAPONS[w].name)}</button>`).join('')}</div>
    <img class="apic" src="${gunPic(arW, camoOf(PROF.camo), cur)}" alt="">${rows}${stats}`;
  drawPrim($('prWpn'));
}
// Paliers : ce que chaque niveau débloque, du niveau 1 au niveau 50.
function rewardsAt(l) {
  const R = [];
  for (const k of SKINS) if (k.lvl === l) R.push([pic(k.id), k.name, 'Tenue']);
  for (const h of HATS) if (h.lvl === l && h.id !== 'auto' && h.id !== 'none') R.push([bustPic(PROF.skin + '|' + h.id + '|' + PROF.ap, lookOf(PROF.skin, h.id, PROF.ap)), h.name, 'Chapeau']);
  for (const h of PETS) if (h.lvl === l && h.id !== 'none') R.push([petPic(h.id), h.name, 'Animal']);
  for (const k of CAMOS) if (k.lvl === l) R.push([ICON.cm[k.id] || '', k.name, 'Revêtement']);
  for (const w of Object.values(WEAPONS)) if ((w.lvl || 1) === l && w.slot) R.push([ICON.c[w.id] || '', w.name, w.type]);
  for (const sl in ATTS) for (const a of ATTS[sl].list) if (a.id && a.lvl === l) R.push(['🔧', a.name, 'Accessoire · ' + ATTS[sl].name]);
  return R;
}
function drawTiers(lvl, stats) {
  let h = `<span class="lab" style="margin-top:2px">Tes statistiques</span>${stats || ''}<span class="lab">Récompenses par niveau</span><p class="small" style="margin:0 0 8px">Gagne de l'XP en jouant : chaque niveau débloque des récompenses. Tu es au niveau <b>${lvl}</b>.</p>`;
  for (let l = 1; l <= 50; l++) {
    const R = rewardsAt(l); if (!R.length) continue;
    h += `<div class="tier ${l < lvl ? 'done' : l === lvl ? 'cur' : 'lock'}" ${l === lvl ? 'id="trCur"' : ''}><b><em>${l <= lvl ? '✅' : '🔒'}</em>Niv. ${l}</b><div class="rw">${R.map(([img, n, t]) => `<span>${img.startsWith('data:') ? `<img src="${img}" alt="">` : `<b class="ico">${img || '🎁'}</b>`}<span style="display:block;background:none;padding:0">${esc(n)}<i>${esc(t)}</i></span></span>`).join('')}</div></div>`;
  }
  $('prTiers').innerHTML = h;
  const c = $('trCur') || [...$('prTiers').querySelectorAll('.tier.lock')][0]; if (c) setTimeout(() => c.scrollIntoView({ block: 'center' }), 30);
}
let prFrom = 'menu';
function openProfile(tab) { initAudio(); prFrom = G.phase === 'lobby' ? 'lobby' : 'menu'; if (tab) prTab = tab; arW = null; drawProfile(); $(prFrom).hidden = true; $('prof').hidden = false; }
$('bProf').onclick = () => openProfile();
$('bDaily').onclick = () => openProfile('dl');
// Barre d'émotes (touches 1 à 5 quand elle est ouverte, ou toucher) et émotes de l'écran de fin
$('emoBar').innerHTML = EMOTES.map(([id, ic, n], i) => `<button data-emo="${id}"><i>${ic}</i><span>${n}</span><small>${i + 1}</small></button>`).join('');
$('eEmo').innerHTML = '<span class="small">Fais une émote :</span>' + EMOTES.map(([id, ic, n]) => `<button class="btn alt sm" data-emo="${id}">${ic} ${n}</button>`).join('');
for (const id of ['emoBar', 'eEmo']) {
  $(id).addEventListener('click', e => { const b = e.target.closest('button[data-emo]'); if (b) doEmote(b.dataset.emo); });
  $(id).addEventListener('touchstart', e => { const b = e.target.closest('button[data-emo]'); if (b) { e.preventDefault(); e.stopPropagation(); doEmote(b.dataset.emo); } }, { passive: false });
}
// Récompense de connexion (une fois par jour)
// Elle ne s'ouvre que sur le menu principal (jamais par-dessus un salon ou une partie).
function loginPop() {
  if (G.phase !== 'menu' || $('menu').hidden) { setTimeout(loginPop, 2000); return; }
  const r = loginReward(); if (!r) return;
  const day = (r.day - 1) % 7;
  $('loginBox').innerHTML = `<div class="panel"><h2 class="t">🎁 Récompense du jour</h2><p class="small" style="margin:0 0 12px">${r.day > 1 ? `${r.day} jours de suite, bravo !` : 'Reviens demain pour une récompense plus grosse.'}</p>
    <div class="login7">${LOGIN_XP.map((x, i) => `<div class="${i < day ? 'got' : i === day ? 'got cur' : ''}"><small>Jour ${i + 1}</small><b>+${x}</b></div>`).join('')}</div>
    <p style="text-align:center;font-size:28px;font-weight:900;margin:14px 0 4px">+${r.xp} XP</p><button class="btn" id="loginOk">Super !</button></div>`;
  $('loginBox').hidden = false; SFX.level && SFX.level();
  $('loginOk').onclick = () => { $('loginBox').hidden = true; updateMenuLvl(); SFX.ui(); };
  $('loginBox').onclick = e => { if (e.target === $('loginBox')) $('loginOk').onclick(); };
}
setTimeout(loginPop, 1400);
$('prClose').onclick = () => { $('prof').hidden = true; updateMenuLvl(); if (prFrom === 'lobby' && G.phase === 'lobby') { show('lobby'); drawLoadout(); } else show('menu'); };
$('prTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const g = b.dataset.g; prTab = prLast[g] || PR_GROUPS[g][0]; SFX.ui(); drawProfile(); });
$('prSub').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; prTab = b.dataset.t; prLast[groupOf(prTab)] = prTab; SFX.ui(); drawProfile(); });
// Carte de visite : cadre autour du pseudo et titre à côté
function drawCardTab() {
  const c = parseCard(PROF.card), lock = x => x.lvl ? '🔒 niveau ' + x.lvl : '🔒 succès « ' + (ACH.find(a => a.id === x.ach) || {}).name + ' »';
  $('prCard').innerHTML = `<div class="cprev">${cardHtml(myName(), PROF.card)}</div><p class="small" style="text-align:center;margin:6px 0 0">Elle s'affiche à côté de ton pseudo : salon, classement, fin de partie.</p>
    <span class="lab">Titre</span><div class="tgrid">${[{ id: '', name: 'Aucun titre', lvl: 1 }, ...TITLES].map(t => { const ok = titleOk(t); return `<button data-ct="${t.id}" aria-pressed="${c.t === t.id}" ${ok ? '' : 'disabled'}><b>${esc(t.name)}</b><small>${ok ? (c.t === t.id ? 'choisi' : 'disponible') : esc(lock(t))}</small></button>`; }).join('')}</div>
    <span class="lab">Cadre</span><div class="tgrid">${FRAMES.map(f => { const ok = frameOk(f); return `<button data-cf="${f.id}" aria-pressed="${c.f === f.id}" ${ok ? '' : 'disabled'}><span class="cname cf-${f.id}">${esc(f.name)}</span><small>${ok ? (c.f === f.id ? 'choisi' : 'disponible') : esc(lock(f))}</small></button>`; }).join('')}</div>`;
}
$('prCard').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const c = parseCard(PROF.card);
  if (b.dataset.ct != null) c.t = b.dataset.ct; else if (b.dataset.cf) c.f = b.dataset.cf; else return;
  PROF.card = cardStr(c); saveProf(); sendLook(); SFX.ui(); drawProfile(); updateMenuLvl();
});
// Défis du jour, récompense de connexion, éliminations de la semaine
function untilMidnight() { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); const s = Math.max(0, (m - d) / 1000); return Math.floor(s / 3600) + ' h ' + pad2(Math.floor(s / 60) % 60); }
const pad2 = n => String(n).padStart(2, '0');
function drawDaily() {
  const D = dailies(), lg = PROF.lg || { s: 0 }, day = ((lg.s || 1) - 1) % 7;
  $('prDaily').innerHTML = `<p class="small" style="margin:2px 0 10px">3 nouveaux défis chaque jour. Nouveaux défis dans <b>${untilMidnight()}</b>.</p>` +
    D.map(d => `<div class="dly ${d.done ? 'ok' : ''}"><div><b>${d.done ? '✅ ' : '🎯 '}${esc(d.text)}</b><small>${d.prog} / ${d.n}</small></div><div class="xpbar"><i style="width:${Math.round(d.prog / d.n * 100)}%"></i></div><span class="rew">+${d.xp} XP</span></div>`).join('') +
    `<span class="lab">Récompense de connexion · ${lg.s || 0} jour${(lg.s || 0) > 1 ? 's' : ''} de suite</span><div class="login7">${LOGIN_XP.map((x, i) => `<div class="${i < day ? 'got' : i === day ? 'got cur' : ''}"><small>Jour ${i + 1}</small><b>+${x}</b></div>`).join('')}</div>
    <p class="small" style="margin:8px 0 0">Reviens chaque jour : la récompense grandit. Si tu sautes un jour, la série recommence.</p>
    <span class="lab">Cette semaine</span><p class="small" style="margin:0"><b style="color:var(--txt);font-size:18px">${weekKills()}</b> éliminations depuis lundi. Compare-toi à tes amis dans « Compte et amis ».</p>`;
}
function drawAch() {
  const got = ACH.filter(a => PROF.ach[a.id]).length;
  $('prAch').innerHTML = `<p class="small" style="margin:2px 0 10px"><b>${got} / ${ACH.length}</b> succès débloqués. Certains donnent un titre ou un cadre pour ta carte de visite.</p>` +
    ACH.map(a => { const v = achProgress(a), ok = !!PROF.ach[a.id], T = a.ti && TITLES.find(t => t.id === a.ti), F = a.fr && FRAMES.find(f => f.id === a.fr);
      return `<div class="dly ach ${ok ? 'ok' : ''}"><div><b>${ok ? '🏆' : '🔒'} ${esc(a.name)}</b><small>${esc(a.d)}</small></div><div class="xpbar"><i style="width:${Math.round(v / a.n * 100)}%"></i></div><span class="rew">${ok ? 'débloqué' : v + ' / ' + a.n} · +${a.xp} XP${T ? ' · titre « ' + esc(T.name) + ' »' : ''}${F ? ' · cadre ' + esc(F.name) : ''}</span></div>`; }).join('');
}
// Notifications : défi réussi, succès débloqué
const noteQ = []; let noteOn = false;
function progNote(x) { noteQ.push(x); if (!noteOn) nextNote(); }
function nextNote() {
  const x = noteQ.shift(), e = $('progNote'); if (!x) { noteOn = false; e.classList.remove('on'); return; }
  noteOn = true;
  e.innerHTML = x.type === 'daily' ? `<i>🎯</i><span><small>Défi du jour réussi</small><b>${esc(x.name)}</b></span><em>+${x.xp} XP</em>`
    : `<i>🏆</i><span><small>Succès débloqué</small><b>${esc(x.name)}</b>${x.ti ? `<small>Nouveau titre : ${esc(x.ti)}</small>` : ''}${x.fr ? `<small>Nouveau cadre : ${esc(x.fr)}</small>` : ''}</span><em>+${x.xp} XP</em>`;
  e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); SFX.level ? SFX.level() : SFX.ui();
  setTimeout(nextNote, 3400); updateMenuLvl();
}
// Onglet Apparence : homme ou femme, peau, coupe et couleur des cheveux
function drawAppearance() {
  const a = parseAp(PROF.ap), hex = c => '#' + c.toString(16).padStart(6, '0');
  const styleCard = ([id, name]) => {
    const ap = apStr(Object.assign({}, a, { hs: id }));
    return `<button class="sk" data-ahs="${id}" aria-pressed="${a.hs === id}"><img src="${bustPic('st|' + PROF.skin + '|' + ap, lookOf(PROF.skin, 'none', ap), true)}" alt=""><b>${esc(name)}</b></button>`;
  };
  const hatHides = PROF.hat !== 'none' && (PROF.hat !== 'auto' || (skinOf(PROF.skin).hat || 'band') !== 'band');
  $('prAp').innerHTML = `<span class="lab">Personnage</span>
    <div class="sexe"><button data-asx="m" aria-pressed="${a.sx === 'm'}">👨 Homme</button><button data-asx="f" aria-pressed="${a.sx === 'f'}">👩 Femme</button></div>
    <span class="lab">Couleur de peau</span>
    <div class="swat">${AP_SKIN.map(([n, c], i) => `<button data-ask="${i}" aria-pressed="${a.sk === i}" title="${esc(n)}" aria-label="${esc(n)}" style="background:${hex(c)}"></button>`).join('')}</div>
    <span class="lab">Couleur des cheveux</span>
    <div class="swat">${AP_HAIR.map(([n, c], i) => `<button data-ahc="${i}" aria-pressed="${a.hc === i}" title="${esc(n)}" aria-label="${esc(n)}" style="background:${hex(c)}"></button>`).join('')}</div>
    <span class="lab">Coupe de cheveux</span>
    <div class="styles">${AP_STYLE.map(styleCard).join('')}</div>
    <div class="aprow"><small>${hatHides ? 'Ton chapeau cache une partie des cheveux (onglet Tenue › Chapeaux : « Aucun »).' : 'Tout est gratuit et se change quand tu veux.'}</small><button class="btn alt sm" data-arand style="margin:0;width:auto;padding:0 14px;flex:0 0 auto">🎲 Au hasard</button></div>`;
}
$('prAp').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const a = parseAp(PROF.ap);
  if (b.dataset.asx) { a.sx = b.dataset.asx; if (a.sx === 'f' && ['rase', 'chauve', 'pics'].includes(a.hs)) a.hs = 'long'; }
  else if (b.dataset.ask) a.sk = +b.dataset.ask;
  else if (b.dataset.ahc) a.hc = +b.dataset.ahc;
  else if (b.dataset.ahs) a.hs = b.dataset.ahs;
  else if (b.dataset.arand != null) Object.assign(a, parseAp(randomAp()));
  else return;
  PROF.ap = apStr(a); saveProf(); sendLook(); SFX.ui(); drawProfile(); updateMenuLvl();
});
$('prof').addEventListener('click', e => {
  const wb = e.target.closest('#prWpn button');
  if (wb) { if (wb.dataset.c) { primCat = wb.dataset.c; SFX.ui(); drawProfile(); } else if (!wb.classList.contains('lk')) { if (wb.dataset.s) { setSec(wb.dataset.s); arW = wb.dataset.s; } else { setPrim(wb.dataset.p); arW = wb.dataset.p; } drawProfile(); } return; }
  const eb = e.target.closest('button[data-ed]'); if (eb) { arW = eb.dataset.ed; SFX.ui(); drawProfile(); return; }
  const ab = e.target.closest('button[data-sl]');
  if (ab && !ab.disabled) { const c = PROF.att[arW] = Object.assign({}, PROF.att[arW]); c[ab.dataset.sl] = ab.dataset.a; if (!c[ab.dataset.sl]) delete c[ab.dataset.sl]; saveProf(); resetAmmo(); SFX.ui(); drawProfile(); return; }
  const b = e.target.closest('button.sk'); if (!b || b.disabled) return;
  if (b.dataset.k) PROF.skin = b.dataset.k; if (b.dataset.c) PROF.camo = b.dataset.c; if (b.dataset.h) PROF.hat = b.dataset.h; if (b.dataset.pt) PROF.pet = b.dataset.pt;
  saveProf(); sendLook(); SFX.ui(); drawProfile(); updateMenuLvl();
});

/* ---------- Menu ---------- */
$('name').value = ld('name', '') || 'Joueur' + Math.floor(100 + Math.random() * 900);
$('name').addEventListener('input', () => updateMenuLvl());
// Lien du créateur (?createur=CODE) : passe le profil au niveau 50. Seule l'empreinte du code est dans le jeu.
(async () => {
  const q = new URLSearchParams(location.search), c = q.get('createur'); if (!c) return;
  q.delete('createur'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
  try {
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('blokshot:' + c.trim().toUpperCase())))].map(x => x.toString(16).padStart(2, '0')).join('');
    if (h !== 'ae291b4408776647acd0369961750d3d4f7098f2ecf82a8eb7e5fc15eaae0ff9') { toast('Code créateur incorrect'); return; }
    let need = 0; for (let l = 1; l < 50; l++) need += xpNeed(l);
    if (PROF.xp < need) PROF.xp = need;
    saveProf(); updateMenuLvl(); toast('Mode créateur : niveau 50 débloqué !'); SFX.level && SFX.level();
  } catch (e) { toast('Code créateur : navigateur non compatible'); }
})();
const qCode = NET.cleanCode(new URLSearchParams(location.search).get('salon'));
if (qCode) { $('jcode').value = qCode; $('mErr').textContent = 'Invitation au salon ' + qCode + ' : choisis ton pseudo et clique sur Rejoindre.'; }
$('bCreate').onclick = createRoom; $('bJoin').onclick = joinRoom; $('bSolo').onclick = playSolo;
$('lStart').onclick = () => { initAudio(); startGame(); };
$('lLeave').onclick = () => leave();
$('lBack').onclick = () => { SFX.ui(); leave(); };
$('eBack').onclick = () => { SFX.ui(); leave(); };
$('prBack').onclick = () => $('prClose').onclick();
// Compte et amis
$('bAcct').onclick = () => { SFX.ui(); show('acct'); openAccount(); };
$('acBack').onclick = () => { SFX.ui(); show('menu'); updateMenuLvl(); };
initAccount({
  state: () => ({ wk: weekKills(), wi: weekId(), cd: PROF.card, lv: myLvl(), code: G.online && G.code ? G.code : '', where: G.phase === 'play' || G.phase === 'end' ? 'play' : G.phase === 'lobby' ? 'lobby' : 'menu' }),
  name: () => $('name').value,
  setName: n => { $('name').value = n; $('bAcctT').textContent = n + ' · amis'; saveName(); try { localStorage.setItem('samlb-name', JSON.stringify(n)); } catch (e) { } updateMenuLvl(); },
  toast,
  card: (n, cd) => cardHtml(n, cd),
  sound: () => SFX.ui(),
  join: code => {
    if (G.phase === 'play' && !confirm('Quitter ta partie pour rejoindre ton ami ?')) return;
    if (document.pointerLockElement) document.exitPointerLock();
    if (G.online || G.phase !== 'menu') leave(); show('menu'); $('jcode').value = code; joinRoom();
  }
});
{ const a = account(); if (a) $('bAcctT').textContent = a.n + ' · amis'; }
$('pBack').onclick = () => $('pResume').onclick();
$('iBack').onclick = () => $('iClose').onclick();
$('lInv').onclick = () => { SFX.ui(); openInvite(); };
$('lCopy').onclick = () => {
  const url = location.origin + location.pathname + '?salon=' + G.code;
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Lien copié : envoie-le à tes amis'), () => toast('Code : ' + G.code));
};
$('eAgain').onclick = () => { if (G.host) startGame(); };
$('eLobby').onclick = () => { if (!G.host) return; G.phase = 'lobby'; for (const [id, p] of G.players) if (p.bot) { if (p.char) p.char.dispose(scene); G.players.delete(id); } sendLobby(); };
function info(title, html) { $('iTitle').textContent = title; $('iBody').innerHTML = html; $('info').hidden = false; }
$('iClose').onclick = () => { $('info').hidden = true; };
$('bHelp').onclick = () => {
  const K = a => `<span class="kb">${esc(keyName(bindOf(a)))}</span>`;
  info('Commandes', TOUCH
    ? '<div class="keys"><b>Joystick gauche</b><span>Se déplacer</span><b>Glisser à droite</b><span>Regarder</span><b>TIR</b><span>Tirer (glisse dessus pour viser en tirant)</span><b>VISER</b><span>Viser / zoom</span><b>ARME</b><span>Changer d\'arme</span><b>ACCR.</b><span>S\'accroupir (en courant : glisser)</span><b>GREN.</b><span>Lancer une grenade</span><b>II</b><span>Pause et réglages</span></div>'
    : `<div class="keys"><b>${K('fwd')} ${K('left')} ${K('back')} ${K('right')}</b><span>Se déplacer</span><b>Souris</b><span>Viser</span><b>Clic gauche</b><span>Tirer</span><b>Clic droit</b><span>Viser / zoom</span><b>${K('jump')}</b><span>Sauter</span><b>${K('crouch')}</b><span>S'accroupir (en courant : glisser)</span><b>${K('nade')}</b><span>Lancer une grenade</span><b>${K('reload')}</b><span>Recharger</span><b>${K('melee')}</b><span>Couteau</span><b><span class="kb">1</span> <span class="kb">2</span> <span class="kb">3</span> molette</b><span>Changer d'arme</span><b>${K('board')}</b><span>Classement</span><b><span class="kb">Échap</span></b><span>Pause et réglages</span></div><p class="small">Les touches se changent dans Réglages › Touches.</p>`);
};
/* ---------- Classement mondial (lb/lb.js, chargé à part) ---------- */
let LB = null;
function lbShow(r) { const b = $('eLb'); if (!LB) { b.hidden = true; return; } b.hidden = false; b.textContent = (r && LB.line(r)) || '🌍 Classement mondial'; }
function lbSend() {
  if (!LB) return;
  if (G.room.mode === 'chrono' && ME.mk > 0) { lbShow(null); LB.submit('blokshot-chrono', ME.mk).then(r => { if (G.phase !== 'hud') lbShow(r); }).catch(() => {}); LB.submit('blokshot', PROF.kills, { quiet: 1 }).catch(() => {}); return; }
  if (!(PROF.kills > 0)) return; lbShow(null); LB.submit('blokshot', PROF.kills).then(r => { if (G.phase !== 'hud') lbShow(r); }).catch(() => {}); }
function lbOpen() { if (!LB) return; initAudio(); if (document.pointerLockElement) document.exitPointerLock(); LB.open(['blokshot', 'blokshot-chrono'], { board: G.room.mode === 'chrono' ? 'blokshot-chrono' : 'blokshot', onClose: () => { if (!$('end').hidden && LB.name) lbShow(null); } }); }
$('bLb').onclick = lbOpen; $('eLb').onclick = lbOpen;
{ const sc = document.createElement('script'); sc.src = '../lb/lb.js'; sc.onload = () => { if (!window.SamLB || !SamLB.on) return; LB = SamLB; $('bLb').hidden = false; if (PROF.kills > 0) LB.submit('blokshot', PROF.kills, { quiet: 1 }); }; document.head.appendChild(sc); }
$('bSet').onclick = () => { initAudio(); openPause(true); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { for (const k in keys) keys[k] = false; ME.firing = false; } });

// Décor animé derrière le menu
function menuWorld() { if (G.world) return; setWorld(MAPS.warehouse); }
// Ton personnage en vitrine dans le menu (il suit la souris du regard)
let showChar = null, showKey = '';
const mouse = { x: 0, y: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });
let showPet = null, panR = 0, panT = -1;
function showcase(dt, t) {
  const on = G.phase === 'menu' && G.world && G.world.map.id === 'warehouse';
  if (!on) { if (showChar) { showChar.dispose(scene); showChar = null; showKey = ''; } if (showPet) { showPet.dispose(); showPet = null; } if (camera.view && camera.view.enabled) camera.clearViewOffset(); return false; }
  const key = PROF.skin + '|' + PROF.camo + '|' + myName() + '|' + ME.prim + '|' + PROF.hat + '|' + PROF.ap;
  if (!showChar || showKey !== key) {
    if (showChar) showChar.dispose(scene);
    showChar = new Character(scene, myName(), 'n', lookOf(PROF.skin, PROF.hat, PROF.ap), camoOf(PROF.camo).color, { preview: true }); showChar.setWeapon(ME.prim); showChar.setShadow(Q().shadow > 0); showKey = key;
    renderer.shadowMap.needsUpdate = true;
  }
  const narrow = innerWidth < 760, X = narrow ? 0 : 1;
  showChar.update([0, 3, 0], Math.PI - 0.35 + mouse.x * 0.45, -mouse.y * 0.3 + 0.04, 0, dt, true);
  if (showPet && showPet.kind !== PROF.pet) { showPet.dispose(); showPet = null; }
  if (!showPet && PROF.pet !== 'none') showPet = new Pet(scene, PROF.pet);
  if (showPet) showPet.update([0, 3, 0], Math.PI - 0.6, dt, true);
  if (Q().shadow > 0 && !Q().dyn) renderer.shadowMap.needsUpdate = true;
  // Le personnage se place au milieu de la place libre à droite des fenêtres (profil, menu), et recule si elle est étroite
  if (t - panT > 0.3) { panT = t; panR = 0; for (const el of document.querySelectorAll('.panel')) if (el.offsetParent) { const r = el.getBoundingClientRect(); if (r.width && r.left < innerWidth / 2) panR = Math.max(panR, r.right); } }
  const W = innerWidth, H = innerHeight, free = Math.max(1, W - panR), d = narrow ? 1 : Math.min(1.8, Math.max(1, H * 0.42 / free));
  camera.fov = 42;
  camera.position.set(Math.sin(t * 0.25) * 0.25 * d, 4.05 + 0.55 * d, 5.6 * d); camera.lookAt(0, 4.05, 0);
  if (narrow || !panR) { if (X && !panR) camera.setViewOffset(W, H, 0.22 * W, 0, W, H); else camera.clearViewOffset(); }
  else camera.setViewOffset(W, H, (0.5 - (panR + W) / 2 / W) * W, 0, W, H);
  camera.updateProjectionMatrix();
  return true;
}
// Survol de la carte (salon, fin de partie)
function orbit(t) {
  const m = G.world.map, R = Math.max(m.size[0], m.size[1]) * 0.55, a = t * 0.05;
  camera.fov = 60; camera.updateProjectionMatrix();
  camera.position.set(Math.sin(a) * R, R * 0.42 + 6, Math.cos(a) * R); camera.lookAt(0, 1, 0);
}

/* ---------- Boucle ---------- */
let last = now();
function frame() {
  requestAnimationFrame(frame);
  const t = now(), raw = t - last, dt = Math.min(0.05, raw); last = t;
  if (G.phase === 'play' && raw < 0.25) {
    prAcc += raw; prN++;
    if (prAcc > 2) { const avg = prAcc / prN; prAcc = prN = 0; if (avg > 0.028 && pr > 0.75 * SET.res) { pr = Math.max(0.75 * SET.res, pr - 0.2); renderer.setPixelRatio(pr); resize(); } }
  }
  if (G.phase === 'play' && G.world && me()) {
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    localUpdate(dt);
    if (G.host) hostTick(dt); else G.tl = Math.max(0, G.tl - dt);
    netTick(dt); updateOthers(dt); updatePets(dt); updateNades(dt); updateCamera(dt); updateFx(dt); updateHud(dt);
  } else if (G.world) {
    if (G.phase === 'play') netTick(dt);
    if (G.phase === 'end' || G.phase === 'play') { if (G.host) hostTick(dt); updateOthers(dt); updatePets(dt); if (G.phase === 'play') updateNades(dt); }
    updateFx(dt);
    if (!G.camHold && !showcase(dt, t)) orbit(t);
    if (G.phase === 'end') netTick(dt);
  }
  updateFlashes(dt);
  sky.update(camera, t);
  renderer.clear(); renderer.render(scene, camera);
  if (G.phase === 'play' && ME.vm && ME.vm.visible) { renderer.clearDepth(); renderer.render(vmScene, vmCam); }
}
buildIcons(WEAPONS, SKINS, CAMOS);
menuWorld();
buildXh(); applyAllSettings(); updateMenuLvl();
show('menu');
frame();
window.__bs = { ICON, gunPic, SFX, killP, scene, Character, SKINS, skinOf, camoOf, THREE, fxs, G, ME, me, startGame, fire, onMsg, throwNade, keys, PROF, camera, WEAPONS, SET, applyQuality, show, bustPic, lookOf, endGame, setMap: id => { unloadWorld(); setWorld(MAPS[id]); } };

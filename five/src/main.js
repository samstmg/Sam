// Five : menus, créateur de joueur et d'équipe, salon en ligne, match (rendu, commandes, caméra, interface).
import * as THREE from 'three';
import { Match, DT, A, BTN, ROLES, ROLE_N, GOAL_T } from './sim.js';
import {
  HL, HW, GW, GH, ZR, STATS, STAT_BASE, SKINS, HAIR_COLORS, HAIRS, BEARDS, SHOES, SHOE_COLORS, ACCS, PATTERNS, KIT_COLORS,
  LOGO_SHAPES, LOGO_SYMBOLS, TRICKS, CELEBS, RIVALS, FIRST, DIFFS, DURATIONS, randomAp, botStats, levelOf
} from './data.js';
import { Player, ballMesh, logoURL, drawLogo } from './models.js';
import { setDetail } from './body.js';
import { buildStadium, VENUES } from './pitch.js';
import { initAudio, SFX, setVolume } from './audio.js';
import * as NET from './net.js';
import { initAccount, openAccount, openInvite } from './account.js';
import { PROF, SET, saveProf, saveSet, level, freePoints, ovr, unlockedTricks, celebOk, TOUCH, QUALITY, STAT_MAX } from './profile.js';

const $ = id => document.getElementById(id);
// Écritures dans la page seulement quand la valeur change (évite de recalculer la mise en page à chaque image)
const DOMC = new Map();
const txt = (id, s) => { const k = id + ':t'; if (DOMC.get(k) !== s) { DOMC.set(k, s); $(id).textContent = s; } };
const sty = (id, p, s) => { const k = id + ':' + p; if (DOMC.get(k) !== s) { DOMC.set(k, s); $(id).style[p] = s; } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const lerpA = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const Q = QUALITY[SET.quality];
setDetail(SET.quality);

/* ---------- Rendu ---------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = !!Q.shadow; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 900);
let stadium = buildStadium(scene, Q, SET.venue);
function setVenue(v) { if (stadium.venue === v) return; stadium.dispose(); stadium = buildStadium(scene, Q, v); studioOn = null; }
// Résolution dynamique : si les images ralentissent, on baisse un peu la définition (puis on remonte quand ça va mieux)
let dynK = 1;
const DYN = { t: 0, n: 0, slow: 0, fast: 0 };
function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr) * dynK); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
function dynRes(rawDt) {
  if (document.hidden) return;
  DYN.t += rawDt; DYN.n++;
  if (DYN.t < 1) return;
  const fps = DYN.n / DYN.t; DYN.t = 0; DYN.n = 0;
  if (fps < 50) { DYN.slow++; DYN.fast = 0; } else if (fps > 58) { DYN.fast++; DYN.slow = 0; } else { DYN.slow = DYN.fast = 0; }
  let k = dynK;
  if (DYN.slow >= 2) { k = Math.max(0.62, dynK - (fps < 35 ? 0.15 : 0.08)); DYN.slow = 0; }
  else if (DYN.fast >= 4) { k = Math.min(1, dynK + 0.05); DYN.fast = 0; }
  if (k !== dynK) { dynK = k; resize(); }
}
addEventListener('resize', resize); resize();
const ball = ballMesh(); scene.add(ball);
const ballBlob = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false }));
ballBlob.position.y = 0.011; scene.add(ballBlob);
setVolume(SET.vol);

/* ---------- Écrans ---------- */
const SCREENS = ['menu', 'solo', 'train', 'creator', 'teamEd', 'lobby', 'acct', 'settings', 'help', 'pause', 'end'];
let stack = ['menu'];
function show(id) { for (const s of SCREENS) $(s).hidden = s !== id; stack = [id]; onScreen(id); }
function open(id) { for (const s of SCREENS) $(s).hidden = s !== id; stack.push(id); onScreen(id); }
function back() { stack.pop(); const id = stack[stack.length - 1] || (M ? null : 'menu'); for (const s of SCREENS) $(s).hidden = s !== id; if (!id && M) stack = []; onScreen(id); }
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { SFX.click(); back(); });
let toastT = 0;
function toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function onScreen(id) {
  if (id === 'menu') drawMenu();
  if (id === 'creator' || id === 'menu' || id === 'teamEd') rebuildShow();
  $('hud').hidden = !M || (id && id !== 'pause');
  document.body.classList.toggle('inmatch', !!M);
}

/* ---------- Équipes, tenues ---------- */
const hex = i => new THREE.Color(KIT_COLORS[i] || '#fff');
const clash = (a, b) => { const x = hex(a), y = hex(b); return Math.hypot(x.r - y.r, x.g - y.g, x.b - y.b) < 0.45; };
function gkColor(...used) { for (const c of [4, 9, 5, 8, 6, 13]) if (!used.some(u => clash(u, c))) return c; return 12; }
function rivalTeam(not) {
  const name = pick(RIVALS), tag = name.replace(/^(AS|FC|US|Les|Real|Inter|Stade|Union|Racing|Sporting|Atlético|Dynamo|Olympique) /, '').slice(0, 3).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let c1; do { c1 = Math.floor(Math.random() * KIT_COLORS.length); } while (not && (clash(c1, not.c1) || clash(c1, not.c2)));
  let c2; do { c2 = Math.floor(Math.random() * KIT_COLORS.length); } while (c2 === c1 || clash(c2, c1));
  return { name, tag, shape: pick(LOGO_SHAPES).id, sym: pick(LOGO_SYMBOLS).id, c1, c2, pat: pick(PATTERNS).id, shorts: Math.random() < 0.5 ? c1 : c2, socks: c1 };
}
// Deux équipes qui se ressemblent : la deuxième joue avec ses couleurs inversées, ou un maillot de secours
function matchKits(a, b) {
  a = Object.assign({}, a); b = Object.assign({}, b);
  const near = (x, y) => clash(x.c1, y.c1) || (x.pat !== 'uni' && clash(x.c2, y.c1)) || (y.pat !== 'uni' && clash(x.c1, y.c2));
  if (near(a, b)) {
    // Maillot de secours : la couleur secondaire en uni si elle se distingue, sinon d'autres couleurs
    if (!clash(b.c2, a.c1) && !(a.pat !== 'uni' && clash(b.c2, a.c2))) Object.assign(b, { c1: b.c2, c2: b.c1, shorts: b.c1, socks: b.c2, pat: 'uni' });
    else { const r = rivalTeam(a); Object.assign(b, { c1: r.c1, c2: r.c2, shorts: r.shorts, socks: r.socks, pat: 'uni' }); }
  }
  a.gk = gkColor(a.c1, a.c2, b.c1, b.c2); b.gk = gkColor(a.c1, a.c2, b.c1, b.c2, a.gk);
  return [a, b];
}

/* ---------- Vitrine (menu, créateur) ---------- */
let showP = null, showAnim = null, orbit = 0.4, dragX = null;
function rebuildShow() {
  if (showP) scene.remove(showP.root);
  const [k] = matchKits(PROF.team, rivalTeam(PROF.team));
  showP = new Player(PROF.ap, k, PROF.ap.num, PROF.role === 'gk');
  scene.add(showP.root);
}
canvas.addEventListener('pointerdown', e => { if (!M) dragX = e.clientX; });
addEventListener('pointermove', e => { if (dragX != null && !M) { orbit -= (e.clientX - dragX) * 0.01; dragX = e.clientX; } });
addEventListener('pointerup', () => dragX = null);
let dbgCam = 0;
// Éclairage de studio pour le vestiaire : lumière principale douce, contre-jour pour détacher la silhouette
const keyL = new THREE.DirectionalLight(0xfff1e2, 0), rimL = new THREE.DirectionalLight(0xbfd4ff, 0);
scene.add(keyL, keyL.target, rimL, rimL.target);
let studioOn = null;
function studio(on) {
  keyL.intensity = on ? 1.5 : 0; rimL.intensity = on ? 1.6 : 0;
  if (studioOn === on) return; studioOn = on;
  // Ombres fines autour du joueur dans le vestiaire, sur tout le terrain en match
  const sun = stadium.sun; if (!sun || !sun.castShadow) return;
  const c = sun.shadow.camera;
  if (on) { c.left = -1.6; c.right = 1.6; c.top = 2.2; c.bottom = -1.4; } else { c.left = -HL - 6; c.right = HL + 6; c.top = HW + 8; c.bottom = -HW - 8; }
  c.updateProjectionMatrix(); sun.shadow.needsUpdate = true;
}
function showroom(dt) {
  if (!showP) { studio(false); return; }
  const id = stack[stack.length - 1], mob = innerWidth < 760, cr = id === 'creator' || id === 'teamEd';
  if (dragX == null) orbit += dt * (cr ? 0.08 : 0.15);
  const d = cr ? (mob ? 4.6 : 3.4) : 6.5, a = orbit;
  camera.position.set(Math.sin(a) * d, cr ? 1.35 : 1.9, Math.cos(a) * d);
  const right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
  const look = new THREE.Vector3(0, cr ? (mob ? 0.55 : 1.05) : 1.05, 0).addScaledVector(right, mob ? 0 : cr ? 0.75 : -1.8);
  camera.lookAt(look);
  // Vues de contrôle (tests automatiques) : 1 visage, 2 corps de trois quarts, 3 course
  if (dbgCam === 1) { camera.position.set(0.35, 1.68, 0.95); camera.lookAt(0, 1.62, 0); }
  else if (dbgCam === 5) { camera.position.set(0.5, 1.15, -2.4); camera.lookAt(0, 0.85, 0); }
  else if (dbgCam === 4) { camera.position.set(0, 1.66, 0.62); camera.lookAt(0, 1.63, 0); }
  else if (dbgCam >= 2) { camera.position.set(2.1, 1.2, 2.4); camera.lookAt(0, 0.95, 0); }
  showP.root.position.set(0, 0, 0); showP.root.rotation.y = 0;
  studio(true);
  const cp = camera.position;
  keyL.position.set(cp.x * 0.8 - cp.z * 0.45, 2.0, cp.z * 0.8 + cp.x * 0.45); keyL.target.position.set(0, 1.2, 0);
  rimL.position.set(-cp.x * 1.2 + cp.z * 0.3, 2.4, -cp.z * 1.2 - cp.x * 0.3); rimL.target.position.set(0, 1.2, 0);
  let v = { anim: A.RUN, animT: 0, spd: dbgCam === 3 ? 6.5 : 0 };
  if (showAnim) { showAnim.t += dt; if (showAnim.t > (showAnim.dur || 1.2) + 0.6) showAnim.t = 0; v = { anim: showAnim.anim, animT: showAnim.t, animV: showAnim.v, spd: showAnim.anim === A.CELEB && showAnim.t < 1.6 ? 0 : 0 }; }
  showP.pose(v, dt);
  ball.position.set(0.25, 0.11, 0.45); ballBlob.position.set(0.25, 0.011, 0.45);
}

/* ---------- Menu ---------- */
function drawMenu() {
  const L = level();
  $('pcard').innerHTML = `<img src="${logoURL(PROF.team)}" alt=""><div style="flex:1;min-width:0"><b>${esc(PROF.name)}</b><span class="small">Niveau ${L.lv} · ${esc(PROF.team.name)} · ${PROF.m} match${PROF.m > 1 ? 's' : ''}, ${PROF.g} but${PROF.g > 1 ? 's' : ''}</span><div class="xpb"><i style="width:${(L.cur / L.need * 100).toFixed(0)}%"></i></div></div><div class="ovr">${ovr(PROF.st)}<small>NOTE</small></div>`;
  const fp = freePoints(); if (fp > 0) $('pcard').querySelector('.small').insertAdjacentHTML('afterend', `<span class="small" style="color:var(--yel);display:block">${fp} point${fp > 1 ? 's' : ''} à répartir</span>`);
}
$('pcard').onclick = () => { SFX.click(); openCreator('stats'); };
$('bSolo').onclick = () => { initAudio(); SFX.click(); openSolo(); };
$('bTrain').onclick = () => { initAudio(); SFX.click(); openTrain(); };
$('bHost').onclick = () => { initAudio(); SFX.click(); hostRoom(); };
$('bJoin').onclick = () => { initAudio(); SFX.click(); joinRoom($('code').value); };
$('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
$('bPlayer').onclick = () => { initAudio(); SFX.click(); openCreator('look'); };
$('bTeam').onclick = () => { initAudio(); SFX.click(); openTeam(); };
$('bAcct').onclick = () => { initAudio(); SFX.click(); open('acct'); openAccount(); };
$('bSet').onclick = () => { initAudio(); SFX.click(); openSettings(); };
$('bHelp').onclick = () => { SFX.click(); open('help'); };

function seg(el, items, cur, onPick) {
  el.innerHTML = items.map(([v, label, dis]) => `<button data-v="${v}" aria-pressed="${String(v) === String(cur)}" ${dis ? 'disabled' : ''}>${label}</button>`).join('');
  el.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; SFX.click(); onPick(b.dataset.v); el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
}
function swatches(el, list, cur, onPick) {
  el.innerHTML = list.map((c, i) => `<button data-v="${i}" style="background:${c}" aria-pressed="${i === cur}" title=""></button>`).join('');
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; SFX.click(); onPick(+b.dataset.v); el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
}

/* ---------- Solo ---------- */
function openSolo() {
  open('solo');
  seg($('soDiff'), DIFFS.map((d, i) => [i, d.n]), SET.diff, v => { SET.diff = +v; saveSet(); });
  seg($('soDur'), DURATIONS.map((d, i) => [i, d.n]), SET.dur, v => { SET.dur = +v; saveSet(); });
  seg($('soCtl'), [[0, 'Mon joueur<small>comme avec des amis</small>'], [1, 'Toute l\'équipe<small>changer de joueur (E)</small>']], PROF.ctrlTeam ? 1 : 0, v => { PROF.ctrlTeam = v === '1'; saveProf(); });
  seg($('soRole'), ROLES.map(r => [r, ROLE_N[r]]), PROF.role, v => { PROF.role = v; saveProf(); });
  venueSeg($('soVenue'));
}
function venueSeg(el, cb) { seg(el, VENUES.map(v => [v.id, v.n + '<small>' + v.d + '</small>']), SET.venue, v => { SET.venue = v; saveSet(); setVenue(v); if (cb) cb(v); }); }
/* ---------- Entraînement ---------- */
function openTrain() {
  open('train');
  seg($('trDef'), [[0, 'Face au gardien<small>frappes et gestes</small>'], [1, 'Gardien + défenseur<small>dribble pour passer</small>']], SET.trDef ? 1 : 0, v => { SET.trDef = v === '1'; saveSet(); });
  venueSeg($('trVenue'));
}
$('trGo').onclick = () => { SFX.click(); startTraining(); };
function startTraining() {
  const card = myCard(), role = PROF.role === 'gk' ? 'pt' : PROF.role;
  const roster = makeRoster([{ team: 0, role, gk: false, human: 'me', card }], SET.diff);
  const [ka, kb] = matchKits(PROF.team, rivalTeam(PROF.team));
  const sim = new Match({ roster, halfLen: 60, diff: SET.diff, teams: [ka, kb], training: { def: !!SET.trDef } });
  roster.forEach((r, i) => { r.off = !!sim.P[i].off; });
  startMatch({ roster, teams: [ka, kb], halfLen: sim.halfLen, me: 'me', sim, solo: true, diff: SET.diff, training: true, venue: SET.venue });
}
$('soGo').onclick = () => { SFX.click(); startSolo(); };
$('paRestart').onclick = () => { SFX.click(); if (!M || !M.solo) return; const tr = M.training, teams = M.teams; disposeMatch(); if (tr) startTraining(); else startSolo(teams); };
function botName(used) { let n; do { n = pick(FIRST); } while (used.has(n)); used.add(n); return n; }
const ROLE_NUM = { gk: 1, dc: 4, ag: 7, ad: 11, pt: 9 };
function makeRoster(slots, diff) {
  // slots : [{ team, role, human, card }] pour les humains ; le reste est complété par des bots
  const roster = [], used = new Set(slots.map(s => s.card.name));
  for (let t = 0; t < 2; t++) {
    const humans = slots.filter(s => s.team === t);
    const roles = ROLES.slice(), byRole = {};
    for (const h of humans.filter(h => h.gk)) { if (!byRole.gk) byRole.gk = h; }
    for (const h of humans) if (!Object.values(byRole).includes(h)) { const r = (h.role && !byRole[h.role] && h.role !== 'gk') ? h.role : ['pt', 'ag', 'ad', 'dc'].find(r => !byRole[r]); if (r) byRole[r] = h; }
    const nums = new Set();
    for (const r of roles) { const h = byRole[r]; if (h) nums.add(+h.card.ap.num); }
    for (const r of roles) {
      const h = byRole[r];
      if (h) roster.push({ team: t, role: r, human: h.human, name: h.card.name, ap: h.card.ap, num: +h.card.ap.num || 10, st: h.card.st, lv: h.card.lv, tricks: h.card.tricks, celeb: h.card.celeb });
      else {
        let num = ROLE_NUM[r]; while (nums.has(num)) num = 2 + Math.floor(Math.random() * 30); nums.add(num);
        const ap = randomAp(); ap.num = num;
        roster.push({ team: t, role: r, human: null, name: botName(used), ap, num, st: botStats(DIFFS[diff].base, r) });
      }
    }
  }
  return roster;
}
const myCard = () => ({ name: PROF.name, lv: level().lv, ap: PROF.ap, st: PROF.st, tricks: unlockedTricks(), celeb: celebOk(PROF.celeb) ? PROF.celeb : 'bras', team: PROF.team, role: PROF.role });
function startSolo(teams) {
  const card = myCard(), diff = SET.diff;
  const roster = makeRoster([{ team: 0, role: PROF.role, gk: PROF.role === 'gk', human: 'me', card }], diff);
  const [ka, kb] = teams || matchKits(PROF.team, rivalTeam(PROF.team));
  const sim = new Match({ roster, halfLen: DURATIONS[SET.dur].s, diff, teams: [ka, kb] });
  if (PROF.ctrlTeam && PROF.role !== 'gk') sim.teamCtl.me = true;
  startMatch({ roster, teams: [ka, kb], halfLen: sim.halfLen, me: 'me', sim, solo: true, diff, venue: SET.venue });
}

/* ---------- Créateur de joueur ---------- */
let crTab = 'look';
function openCreator(tab) { crTab = tab || crTab; open('creator'); drawCreator(); }
$('crTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; SFX.click(); crTab = b.dataset.t; showAnim = null; drawCreator(); };
function apChanged() { saveProf(); rebuildShow(); }
function drawCreator() {
  $('crTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === crTab));
  const box = $('crBody'), ap = PROF.ap, lv = level().lv;
  const lock = l => l > lv ? `<span class="lock">🔒 niv. ${l}</span>` : '';
  if (crTab === 'look') {
    box.innerHTML = `<span class="lab">Pseudo</span><input id="crName" maxlength="14" value="${esc(PROF.name)}">
      <span class="lab">Numéro</span><input id="crNum" type="number" min="1" max="99" value="${ap.num}">
      <span class="lab">Silhouette</span><div class="seg" id="crSex"></div>
      <span class="lab">Taille</span><div class="seg" id="crH"></div>
      <span class="lab">Peau</span><div class="sw" id="crSkin"></div>
      <span class="lab">Barbe</span><div class="seg" id="crBeard"></div>`;
    $('crName').oninput = e => { const v = e.target.value.replace(/[^A-Za-z0-9À-ÿ_.\- ]/g, '').slice(0, 14); if (v.trim().length >= 2) { PROF.name = v.trim(); saveProf(); } };
    $('crNum').onchange = e => { ap.num = clamp(Math.round(+e.target.value || 10), 1, 99); e.target.value = ap.num; apChanged(); };
    seg($('crSex'), [['m', 'Homme'], ['f', 'Femme']], ap.sex, v => { ap.sex = v; if (v === 'f') ap.beard = 'non'; apChanged(); drawCreator(); });
    seg($('crH'), [[0.95, 'Petit'], [1, 'Moyen'], [1.05, 'Grand']], ap.h, v => { ap.h = +v; apChanged(); });
    swatches($('crSkin'), SKINS, ap.skin, v => { ap.skin = v; apChanged(); });
    seg($('crBeard'), BEARDS.map(b => [b.id, b.n, ap.sex === 'f' && b.id !== 'non']), ap.beard, v => { ap.beard = v; apChanged(); });
  } else if (crTab === 'hair') {
    box.innerHTML = `<span class="lab">Coupe</span><div class="lst" id="crHair"></div><span class="lab">Couleur</span><div class="sw" id="crHc"></div>`;
    $('crHair').innerHTML = HAIRS.map(h => `<button data-v="${h.id}" aria-pressed="${ap.hair === h.id}" ${h.lv > lv ? 'disabled' : ''}>${h.n}${lock(h.lv)}</button>`).join('');
    $('crHair').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; SFX.click(); ap.hair = b.dataset.v; apChanged(); drawCreator(); };
    swatches($('crHc'), HAIR_COLORS, ap.hc, v => { ap.hc = v; apChanged(); });
  } else if (crTab === 'kit') {
    box.innerHTML = `<p class="small">Le maillot, le short et les chaussettes sont ceux de ton équipe. <a href="#" id="crToTeam" style="color:var(--acc)">Modifier mon équipe →</a></p>
      <span class="lab">Chaussures</span><div class="lst" id="crShoe"></div><span class="lab">Couleur des chaussures</span><div class="sw" id="crSc"></div>
      <span class="lab">Accessoires</span><div class="lst" id="crAcc"></div>`;
    $('crToTeam').onclick = e => { e.preventDefault(); openTeam(); };
    $('crShoe').innerHTML = SHOES.map(h => `<button data-v="${h.id}" aria-pressed="${ap.shoe === h.id}" ${h.lv > lv ? 'disabled' : ''}>${h.n}${lock(h.lv)}</button>`).join('');
    $('crShoe').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; SFX.click(); ap.shoe = b.dataset.v; apChanged(); drawCreator(); };
    swatches($('crSc'), SHOE_COLORS, ap.sc, v => { ap.sc = v; apChanged(); });
    $('crAcc').innerHTML = ACCS.map(h => `<button data-v="${h.id}" aria-pressed="${ap.acc.includes(h.id)}" ${h.lv > lv ? 'disabled' : ''}>${h.n}${lock(h.lv)}</button>`).join('');
    $('crAcc').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; SFX.click(); const id = b.dataset.v; ap.acc = ap.acc.includes(id) ? ap.acc.filter(x => x !== id) : [...ap.acc, id]; apChanged(); drawCreator(); };
  } else if (crTab === 'stats') {
    const fp = freePoints();
    box.innerHTML = `<div class="row" style="align-items:center"><div><span class="small">Note générale</span><div style="font:900 36px/1 'Arial Black',Impact,sans-serif;color:var(--acc)">${ovr(PROF.st)}</div></div><div style="text-align:right"><span class="small">Points à répartir</span><div style="font:900 36px/1 'Arial Black',Impact,sans-serif;color:${fp ? 'var(--yel)' : 'var(--mut)'}">${fp}</div></div></div>
      ${STATS.map(([k, n, d]) => `<div class="stat" title="${esc(d)}"><em>${n}</em><div class="bar"><i style="width:${PROF.st[k]}%"></i></div><b>${PROF.st[k]}</b><button data-k="${k}" data-d="-1" ${PROF.st[k] <= STAT_BASE ? 'disabled' : ''}>−</button><button data-k="${k}" data-d="1" ${!fp || PROF.st[k] >= STAT_MAX ? 'disabled' : ''}>+</button></div>`).join('')}
      <p class="small">Chaque niveau donne 3 points. Gagne de l'expérience en match : victoire, buts, passes décisives, tacles, arrêts.</p>
      <span class="lab">Poste préféré</span><div class="seg" id="crRole"></div>`;
    box.querySelectorAll('.stat button').forEach(b => b.onclick = () => { SFX.click(); const k = b.dataset.k, d = +b.dataset.d; PROF.st[k] = clamp(PROF.st[k] + d, STAT_BASE, STAT_MAX); saveProf(); drawCreator(); });
    seg($('crRole'), ROLES.map(r => [r, ROLE_N[r]]), PROF.role, v => { PROF.role = v; saveProf(); rebuildShow(); });
  } else if (crTab === 'moves') {
    box.innerHTML = `<span class="lab">Gestes techniques</span><div class="lst" id="crTricks"></div><span class="lab">Célébration après un but</span><div class="lst" id="crCeleb"></div><p class="small">Touche un geste ou une célébration pour la voir.</p>`;
    $('crTricks').innerHTML = TRICKS.map((t, i) => `<button data-i="${i}" ${t.lv > lv ? 'disabled' : ''}>${t.n} <small>touche ${t.k} · ${esc(t.d)}</small>${lock(t.lv)}</button>`).join('');
    $('crTricks').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; SFX.click(); showAnim = { anim: A.TRICK, v: +b.dataset.i, t: 0, dur: 0.8 }; };
    $('crCeleb').innerHTML = CELEBS.map((c, i) => `<button data-i="${i}" aria-pressed="${PROF.celeb === c.id}" ${c.lv > lv ? 'disabled' : ''}>${c.n}${lock(c.lv)}</button>`).join('');
    $('crCeleb').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; SFX.click(); PROF.celeb = CELEBS[+b.dataset.i].id; saveProf(); showAnim = { anim: A.CELEB, v: +b.dataset.i, t: 1.6, dur: 4 }; drawCreator(); };
  }
}

/* ---------- Mon équipe ---------- */
function openTeam() { open('teamEd'); drawTeam(); }
function drawTeam() {
  const T = PROF.team, box = $('teBody');
  box.innerHTML = `<div class="logoPrev"><canvas id="teLogo" width="192" height="192"></canvas><div style="flex:1"><span class="lab" style="margin-top:0">Nom</span><input id="teName" maxlength="20" value="${esc(T.name)}"><span class="lab">Initiales (3 lettres)</span><input id="teTag" maxlength="3" value="${esc(T.tag)}" style="text-transform:uppercase"></div></div>
    <span class="lab">Forme du logo</span><div class="seg" id="teShape"></div>
    <span class="lab">Symbole</span><div class="seg" id="teSym"></div>
    <span class="lab">Couleur principale</span><div class="sw" id="teC1"></div>
    <span class="lab">Couleur secondaire</span><div class="sw" id="teC2"></div>
    <span class="lab">Motif du maillot</span><div class="seg" id="tePat"></div>
    <span class="lab">Short</span><div class="sw" id="teSh"></div>
    <span class="lab">Chaussettes</span><div class="sw" id="teSo"></div>`;
  const redraw = () => { drawLogo($('teLogo').getContext('2d'), T, 192); };
  const ch = () => { saveProf(); redraw(); rebuildShow(); };
  redraw();
  $('teName').oninput = e => { const v = e.target.value.trim(); if (v.length >= 2) { T.name = v.slice(0, 20); saveProf(); } };
  $('teTag').oninput = e => { const v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3); if (v.length >= 2) { T.tag = v; ch(); } };
  seg($('teShape'), LOGO_SHAPES.map(s => [s.id, s.n]), T.shape, v => { T.shape = v; ch(); });
  seg($('teSym'), LOGO_SYMBOLS.map(s => [s.id, s.n]), T.sym, v => { T.sym = v; ch(); });
  swatches($('teC1'), KIT_COLORS, T.c1, v => { T.c1 = v; ch(); });
  swatches($('teC2'), KIT_COLORS, T.c2, v => { T.c2 = v; ch(); });
  seg($('tePat'), PATTERNS.map(s => [s.id, s.n]), T.pat, v => { T.pat = v; ch(); });
  swatches($('teSh'), KIT_COLORS, T.shorts, v => { T.shorts = v; ch(); });
  swatches($('teSo'), KIT_COLORS, T.socks, v => { T.socks = v; ch(); });
}

/* ---------- Réglages ---------- */
function openSettings() {
  open('settings');
  seg($('seCam'), [['tv', 'Télé (de côté)'], ['joueur', 'Derrière le joueur']], SET.cam, v => { SET.cam = v; saveSet(); });
  seg($('seZoom'), [['proche', 'Proche'], ['normal', 'Normale'], ['large', 'Large']], SET.zoom, v => { SET.zoom = v; saveSet(); });
  seg($('seBtn'), [['petit', 'Petits'], ['normal', 'Normaux'], ['grand', 'Grands']], SET.btn || 'normal', v => { SET.btn = v; saveSet(); });
  seg($('seBtnOp'), [[0.35, 'Discrets'], [0.6, 'Normaux'], [0.85, 'Bien visibles']], String(SET.btnOp ?? 0.6), v => { SET.btnOp = +v; saveSet(); });
  seg($('seRumble'), [[1, 'Oui'], [0, 'Non']], SET.rumble ? 1 : 0, v => { SET.rumble = v === '1'; saveSet(); if (SET.rumble) haptic(0.5, 0.5, 150); });
  seg($('seQ'), Object.entries(QUALITY).map(([k, q]) => [k, q.n]), SET.quality, v => { SET.quality = v; saveSet(); toast('Appliqué au prochain chargement de la page'); });
  seg($('seHint'), [[1, 'Afficher les touches'], [0, 'Masquer']], SET.hints ? 1 : 0, v => { SET.hints = v === '1'; saveSet(); drawHint(); });
  $('seVol').value = SET.vol; $('seVol').oninput = e => { SET.vol = +e.target.value; setVolume(SET.vol); saveSet(); };
}

/* ---------- Salon en ligne ---------- */
let R = null; // { host, code, net, members, me, opts, inMatch }
const lobbyCard = c => ({ name: c.name, lv: c.lv, ap: c.ap, st: c.st, tricks: c.tricks, celeb: c.celeb, team: c.team, role: c.role });
async function hostRoom() {
  if (R) return;
  $('menuErr').textContent = 'Création du salon…';
  const code = NET.newCode();
  R = { host: true, code, members: [{ id: 'host', card: myCard(), team: 0, gk: PROF.role === 'gk' }], me: 'host', opts: { dur: SET.dur, diff: SET.diff, venue: SET.venue }, inMatch: false };
  try {
    R.net = await NET.host(code, {
      join() { },
      leave(id) { const m = R && R.members.find(x => x.id === id); if (!m) return; R.members = R.members.filter(x => x.id !== id); toast(m.card.name + ' a quitté le salon'); if (M && M.sim) { const i = M.sim.ctl[id]; if (i != null) { M.sim.P[i].human = null; delete M.sim.ctl[id]; } } lobbyAll(); },
      msg: hostMsg, error() { }
    });
  } catch (e) { R = null; $('menuErr').textContent = NET.errText(e); return; }
  $('menuErr').textContent = '';
  history.replaceState(null, '', '?salon=' + code);
  show('lobby'); lobbyAll();
}
function hostMsg(id, m) {
  if (!R || !m) return;
  if (m.t === 'hello') {
    if (R.members.length >= 10) { R.net.send(id, { t: 'full' }); return; }
    const n0 = R.members.filter(x => x.team === 0).length, n1 = R.members.length - n0;
    const mem = { id, card: lobbyCard(m.card || {}), team: n0 <= n1 ? 0 : 1, gk: false };
    if (!mem.card.name || !mem.card.ap) return;
    R.members.push(mem); toast(mem.card.name + ' a rejoint le salon'); SFX.click();
    R.net.send(id, { t: 'you', id });
    lobbyAll();
    if (M && M.sim && !M.sim.ended) joinInProgress(mem);
  } else if (m.t === 'team') { const mem = R.members.find(x => x.id === id); if (mem) swapTeam(mem); }
  else if (m.t === 'gk') { const mem = R.members.find(x => x.id === id); if (mem) toggleGk(mem); }
  else if (m.t === 'in') { if (M && M.sim) { const i = M.sim.ctl[id]; if (i != null) M.sim.P[i].inp = { mx: clamp(+m.mx || 0, -1, 1), mz: clamp(+m.mz || 0, -1, 1), b: m.b | 0, tk: clamp(m.tk | 0, 0, TRICKS.length - 1), fx: clamp(+m.fx || 0, -1, 1), fz: clamp(+m.fz || 0, -1, 1) }; } }
}
function swapTeam(mem) { const t = 1 - mem.team; if (R.members.filter(x => x.team === t).length >= 5) return; mem.team = t; mem.gk = false; lobbyAll(); }
function toggleGk(mem) { if (!mem.gk && R.members.some(x => x.team === mem.team && x.gk)) return; mem.gk = !mem.gk; lobbyAll(); }
function teamsOf(members) {
  const a = (members.find(x => x.team === 0) || {}).card, b = (members.find(x => x.team === 1) || {}).card;
  const ta = a ? a.team : rivalTeam();
  let tb = b ? b.team : rivalTeam(ta);
  if (tb.name === ta.name) { const r = rivalTeam(ta); tb = Object.assign({}, tb, { name: r.name, tag: r.tag, shape: r.shape, sym: r.sym }); }
  return matchKits(ta, tb);
}
function lobbyAll() {
  if (!R || !R.host) return;
  if (!R.kits || R.kitsKey !== JSON.stringify(R.members.map(m => [m.id, m.team]))) { R.kits = teamsOf(R.members); R.kitsKey = JSON.stringify(R.members.map(m => [m.id, m.team])); }
  R.net.all({ t: 'lobby', code: R.code, members: R.members.map(m => ({ id: m.id, name: m.card.name, lv: m.card.lv, team: m.team, gk: m.gk })), opts: R.opts, inMatch: !!M, kits: R.kits });
  drawLobby();
}
function drawLobby() {
  if (!R) return;
  $('lbCode').textContent = R.code;
  $('lbNet').textContent = R.host ? (R.net && R.net.relay ? 'Connexion directe + relais' : 'Connexion directe') : (R.net && R.net.relay ? 'Connecté par le relais' : 'Connecté');
  const members = R.members || [], kits = R.kits || teamsOf([]);
  $('lbTeams').innerHTML = [0, 1].map(t => {
    const ms = members.filter(m => m.team === t).sort((a, b) => b.gk - a.gk), k = kits[t];
    let rows = ms.map(m => `<div class="slot ${m.id === R.me ? 'me' : ''}">${m.gk ? '🧤' : '⚽'} <b>${esc(m.name || m.card.name)}</b><small>niv. ${m.lv || m.card.lv}${m.id === 'host' ? ' · hôte' : ''}</small></div>`);
    for (let i = ms.length; i < 5; i++) rows.push(`<div class="slot bot">🤖 Bot<small>${!ms.some(m => m.gk) && i === 4 ? 'gardien' : 'place libre'}</small></div>`);
    return `<div><h3><img src="${logoURL(k, 56)}" alt="">${esc(k.name)}</h3>${rows.join('')}</div>`;
  }).join('');
  $('lbHost').hidden = !R.host; $('lbStart').hidden = !R.host;
  if (!R.host) $('lbErr').textContent = R.inMatch ? 'Match en cours : tu entres à la place d\'un bot.' : 'En attente du lancement par l\'hôte…';
  else $('lbErr').textContent = '';
  if (R.host) {
    seg($('lbDur'), DURATIONS.map((d, i) => [i, d.n]), R.opts.dur, v => { R.opts.dur = +v; SET.dur = +v; saveSet(); lobbyAll(); });
    seg($('lbDiff'), DIFFS.map((d, i) => [i, 'Bots : ' + d.n]), R.opts.diff, v => { R.opts.diff = +v; SET.diff = +v; saveSet(); lobbyAll(); });
    venueSeg($('lbVenue'), v => { R.opts.venue = v; lobbyAll(); });
  }
  const vn = VENUES.find(x => x.id === (R.opts && R.opts.venue)) || VENUES[0];
  $('lbVn').textContent = 'Terrain : ' + vn.n + ' (' + vn.d + ')';
  const me = members.find(m => m.id === R.me);
  $('lbGk').textContent = me && me.gk ? '⚽ Joueur de champ' : '🧤 Être gardien';
}
$('lbSwap').onclick = () => { SFX.click(); if (!R) return; if (R.host) swapTeam(R.members[0]); else R.net.send({ t: 'team' }); };
$('lbGk').onclick = () => { SFX.click(); if (!R) return; if (R.host) toggleGk(R.members[0]); else R.net.send({ t: 'gk' }); };
$('lbCopy').onclick = async () => { const url = location.origin + location.pathname + '?salon=' + R.code; try { await navigator.clipboard.writeText(url); toast('Lien copié : envoie-le à tes amis'); } catch (e) { prompt('Lien du salon :', url); } };
$('lbInv').onclick = () => { SFX.click(); openInvite(); };
$('lbLeave').onclick = () => { SFX.click(); leaveRoom(); };
$('lbStart').onclick = () => { SFX.click(); if (R && R.host) hostStart(); };
function leaveRoom(msg) {
  if (R && R.net) try { R.net.close(); } catch (e) { }
  R = null; if (M) quitMatch(true);
  history.replaceState(null, '', location.pathname);
  show('menu'); if (msg) toast(msg);
}
async function joinRoom(raw) {
  const code = NET.cleanCode(raw);
  if (code.length !== 5) { $('menuErr').textContent = 'Le code du salon a 5 caractères.'; return; }
  if (R) return;
  $('menuErr').textContent = 'Connexion au salon ' + code + '…';
  R = { host: false, code, members: [], me: null, opts: {}, inMatch: false };
  try {
    R.net = await NET.join(code, { msg: clientMsg, close() { if (R) leaveRoom('Le salon a été fermé par l\'hôte.'); }, error() { } });
  } catch (e) { R = null; $('menuErr').textContent = NET.errText(e); return; }
  $('menuErr').textContent = '';
  history.replaceState(null, '', '?salon=' + code);
  R.net.send({ t: 'hello', card: lobbyCard(myCard()) });
  show('lobby'); drawLobby();
}
function clientMsg(m) {
  if (!R || !m) return;
  if (m.t === 'lobby') {
    R.members = m.members; R.opts = m.opts; R.kits = m.kits; R.inMatch = m.inMatch;
    if (!M && stack[0] === 'lobby') drawLobby(); else if (!M && stack[0] !== 'lobby' && stack[0] !== 'end') { show('lobby'); }
  } else if (m.t === 'you') { R.me = m.id; drawLobby(); }
  else if (m.t === 'full') leaveRoom('Le salon est complet (10 joueurs).');
  else if (m.t === 'start') { R.me = m.you; startMatch({ roster: m.roster, teams: m.teams, halfLen: m.halfLen, me: m.you, sim: null, venue: m.venue }); }
  else if (m.t === 'snap') { if (M && !M.sim) M.snaps.push({ at: performance.now(), s: m }); }
  else if (m.t === 'end') { if (M && !M.sim) endMatch(m.r); }
  else if (m.t === 'back') { if (M) quitMatch(true); show('lobby'); drawLobby(); }
}
function hostStart() {
  const slots = R.members.map(m => ({ team: m.team, gk: m.gk, role: m.gk ? 'gk' : m.card.role, human: m.id, card: m.card }));
  const roster = makeRoster(slots, R.opts.diff), teams = R.kits || teamsOf(R.members);
  const sim = new Match({ roster, halfLen: DURATIONS[R.opts.dur].s, diff: R.opts.diff, teams });
  for (const m of R.members) if (m.id !== 'host') R.net.send(m.id, { t: 'start', roster: lite(roster), teams, halfLen: sim.halfLen, you: m.id, venue: R.opts.venue });
  R.inMatch = true;
  startMatch({ roster, teams, halfLen: sim.halfLen, me: 'host', sim, solo: false, diff: R.opts.diff, venue: R.opts.venue });
  lobbyAll();
}
const lite = roster => roster.map(r => ({ team: r.team, role: r.role, human: r.human, name: r.name, ap: r.ap, num: r.num }));
function joinInProgress(mem) {
  // L'ami prend la place d'un bot de l'équipe qui a le moins d'humains
  const sim = M.sim, cnt = t => sim.P.filter(p => p.team === t && p.human).length;
  const t = cnt(0) <= cnt(1) ? 0 : 1;
  const p = sim.P.find(q => q.team === t && !q.human && !q.gk) || sim.P.find(q => !q.human && !q.gk);
  if (!p) return;
  mem.team = p.team;
  p.human = mem.id; sim.ctl[mem.id] = p.i; p.name = mem.card.name; p.st = mem.card.st || p.st; p.tricks = mem.card.tricks || p.tricks; p.celeb = mem.card.celeb || p.celeb;
  M.roster[p.i] = Object.assign({}, M.roster[p.i], { human: mem.id, name: mem.card.name, ap: mem.card.ap, num: +mem.card.ap.num || p.num });
  // Les apparences changent : on prévient tout le monde
  for (const m of R.members) if (m.id !== 'host') R.net.send(m.id, { t: 'start', roster: lite(M.roster), teams: M.teams, halfLen: M.halfLen, you: m.id, venue: M.venue });
  rebuildModels();
}

/* ---------- Effets : traînée du ballon, granulés soulevés, aides à la visée ---------- */
const FX = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,240,200,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const glow = new THREE.CanvasTexture(c);
  const NT = 14, trail = [], hist = [];
  for (let i = 0; i < NT; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff0c0 })); sp.visible = false; scene.add(sp); trail.push(sp); }
  // Granulés de caoutchouc et brins d'herbe soulevés par les frappes
  const NP = 240, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3), vel = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) pos[i * 3 + 1] = -50;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.06, vertexColors: true, sizeAttenuation: true }));
  pts.frustumCulled = false; scene.add(pts);
  let pi = 0, live = 0;
  // Cercle sous le coéquipier qui recevrait la passe, cible de frappe dans le but
  const passRing = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.66, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.85, depthWrite: false }));
  passRing.visible = false; scene.add(passRing);
  const aim = new THREE.Group(), aimM = new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
  aim.add(new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 32), aimM)); aim.add(new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), aimM));
  for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.32), aimM); const a = k * Math.PI / 2; t.position.set(Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0); t.rotation.z = a + Math.PI / 2; aim.add(t); }
  aim.rotation.y = Math.PI / 2; aim.visible = false; aim.renderOrder = 4; scene.add(aim);
  // Flèches au sol devant les coéquipiers qui font un appel
  const arrowShape = new THREE.Shape(); arrowShape.moveTo(0, -0.12); arrowShape.lineTo(0.9, -0.12); arrowShape.lineTo(0.9, -0.3); arrowShape.lineTo(1.45, 0); arrowShape.lineTo(0.9, 0.3); arrowShape.lineTo(0.9, 0.12); arrowShape.lineTo(0, 0.12); arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape).rotateX(-Math.PI / 2), arrowMat = new THREE.MeshBasicMaterial({ color: 0x6bff8e, transparent: true, opacity: 0.7, depthWrite: false });
  const arrows = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(arrowGeo, arrowMat); m.visible = false; m.renderOrder = 3; scene.add(m); arrows.push(m); }
  return {
    kick(x, z, pw) {
      const n = Math.round(3 + pw * 14);
      for (let k = 0; k < n; k++) {
        const i = pi = (pi + 1) % NP, a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 2.2 * (0.4 + pw);
        pos[i * 3] = x + Math.cos(a) * 0.1; pos[i * 3 + 1] = 0.03; pos[i * 3 + 2] = z + Math.sin(a) * 0.1;
        vel[i * 3] = Math.cos(a) * sp; vel[i * 3 + 1] = 1 + Math.random() * 3 * (0.5 + pw); vel[i * 3 + 2] = Math.sin(a) * sp;
        const rubber = Math.random() < 0.6; col[i * 3] = rubber ? 0.06 : 0.2; col[i * 3 + 1] = rubber ? 0.06 : 0.55; col[i * 3 + 2] = rubber ? 0.06 : 0.22;
      }
      live = 1.6; pg.attributes.color.needsUpdate = true;
    },
    update(dt, b) {
      if (live > 0) {
        live -= dt;
        for (let i = 0; i < NP; i++) {
          if (pos[i * 3 + 1] < -1) continue;
          vel[i * 3 + 1] -= 9.8 * dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
          if (pos[i * 3 + 1] < 0.01) { pos[i * 3 + 1] = 0.01; vel[i * 3] *= 0.3; vel[i * 3 + 2] *= 0.3; vel[i * 3 + 1] = 0; }
          if (live <= 0) pos[i * 3 + 1] = -50;
        }
        pg.attributes.position.needsUpdate = true;
      }
      // Traînée : seulement sur les frappes appuyées
      const v = b ? Math.hypot(b.vx, b.vy, b.vz) : 0;
      hist.unshift(b && v > 13 ? { x: b.x, y: b.y, z: b.z, a: Math.min(1, (v - 13) / 10) } : null); if (hist.length > NT) hist.pop();
      trail.forEach((sp, i) => {
        const h = hist[i]; sp.visible = !!h && i > 0; if (!h) return;
        const k = 1 - i / NT; sp.position.set(h.x, h.y, h.z); sp.scale.setScalar(0.34 * k + 0.08); sp.material.opacity = h.a * k * 0.55;
      });
    },
    pass(x, z, thr) { passRing.visible = x != null; if (x == null) return; passRing.position.set(x, 0.025, z); passRing.material.color.setHex(thr ? 0x6bff8e : 0x7fe0ff); const s = (thr ? 0.8 : 1) + Math.sin(performance.now() / 120) * 0.08; passRing.scale.set(s, 1, s); },
    aim(x, y, z, r, pw) { aim.visible = x != null; if (x == null) return; aim.position.set(x, y, z); aim.scale.setScalar(r); aimM.color.setRGB(1, 0.82 - pw * 0.6, 0.12); },
    runs(list) {
      arrows.forEach((m, i) => {
        const q = list[i]; m.visible = !!q; if (!q) return;
        const sp = Math.hypot(q.vx, q.vz) || 1; m.position.set(q.x + q.vx / sp * 0.55, 0.03, q.z + q.vz / sp * 0.55); m.rotation.y = -Math.atan2(q.vz, q.vx);
        const k = 0.8 + Math.min(1, (sp - 3) / 4) * 0.5 + Math.sin(performance.now() / 140) * 0.05; m.scale.set(k, 1, 1);
      });
    },
    state: () => ({ runs: arrows.filter(m => m.visible).length, pass: passRing.visible, col: passRing.material.color.getHex(), pos: passRing.position.toArray().map(x => +x.toFixed(2)), aim: aim.visible, at: aim.position.toArray().map(x => +x.toFixed(2)) }),
    hide() { trail.forEach(s => s.visible = false); hist.length = 0; passRing.visible = aim.visible = false; arrows.forEach(m => m.visible = false); for (let i = 0; i < NP; i++) pos[i * 3 + 1] = -50; pg.attributes.position.needsUpdate = true; }
  };
})();

/* ---------- Match ---------- */
let M = null;
const keys = new Set(), pressedAt = {};
let trickKey = 0, trickUntil = 0, trickSel = 0;
function startMatch(o) {
  if (M) disposeMatch();
  initAudio(); setVenue(o.venue || 'city');
  M = { ...o, venue: o.venue || 'city', models: [], tags: [], snaps: [], acc: 0, prev: null, hype: 0.2, lastSend: 0, lastSnap: 0, view: null, msgT: 0, ended: false, paused: false, camPos: new THREE.Vector3(0, 14, HW + 16), camLook: new THREE.Vector3(), mySlot: o.roster.findIndex(r => r.human === o.me), pending: [],
    hist: [], rp: null, goalAt: 0, goalSc: -1, shake: 0, netHit: null, prevB: 0 };
  const vn = VENUES.find(x => x.id === M.venue) || VENUES[0];
  $('inA').src = logoURL(o.teams[0], 120); $('inB').src = logoURL(o.teams[1], 120);
  $('inNA').textContent = o.teams[0].name; $('inNB').textContent = o.teams[1].name;
  $('inSub').textContent = vn.n + ' · ' + (o.solo ? 'Espace pour passer' : '5 contre 5');
  $('trBox').hidden = !o.training; $('score').classList.toggle('tr', !!o.training);
  if (showP) { scene.remove(showP.root); showP = null; }
  rebuildModels();
  $('hLogoA').src = logoURL(o.teams[0], 52); $('hLogoB').src = logoURL(o.teams[1], 52);
  $('hTagA').textContent = o.teams[0].tag; $('hTagB').textContent = o.teams[1].tag;
  stack = []; for (const s of SCREENS) $(s).hidden = true;
  $('hud').hidden = false; document.body.classList.add('inmatch'); drawHint(); buildTouch();
  if (o.sim) { M.prev = new Float32Array(o.sim.P.length * 2 + 3); savePrev(); }
}
function rebuildModels() {
  for (const m of M.models) scene.remove(m.root);
  for (const t of M.tags) scene.remove(t);
  M.models = M.roster.map(r => { const p = new Player(r.ap, M.teams[r.team], r.num, r.role === 'gk', r.name); p.root.visible = !r.off; scene.add(p.root); return p; });
  M.tags = M.roster.map(r => { const s = nameTag(r.human ? r.name : String(r.num), r.human === M.me, !!r.human); s.visible = !r.off; scene.add(s); return s; });
  if (!M.ring) {
    M.ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.64, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.9, depthWrite: false }));
    M.ring.position.y = 0.02; scene.add(M.ring);
    M.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 12).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd21f })); scene.add(M.arrow);
  }
}
function nameTag(txt, me, human) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.font = `800 ${human ? 30 : 26}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(250, g.measureText(txt).width + 22);
  g.fillStyle = me ? 'rgba(255,210,31,.92)' : human ? 'rgba(10,13,19,.75)' : 'rgba(10,13,19,.45)'; g.beginPath(); g.roundRect(128 - w / 2, 12, w, 40, 12); g.fill();
  g.fillStyle = me ? '#111' : '#fff'; g.fillText(txt, 128, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(human ? 1.6 : 1.0, human ? 0.4 : 0.25, 1); s.renderOrder = 5;
  return s;
}
function disposeMatch() {
  for (const m of M.models) scene.remove(m.root);
  for (const t of M.tags) scene.remove(t);
  if (M.ring) { scene.remove(M.ring); scene.remove(M.arrow); }
  $('touch').hidden = true; FX.hide(); document.body.classList.remove('replay'); $('intro').classList.remove('on');
  M = null;
}
function quitMatch(silent) {
  if (!M) return;
  if (R && R.host && !silent) { R.inMatch = false; R.net.all({ t: 'back' }); }
  disposeMatch();
  if (R) { R.inMatch = false; show('lobby'); drawLobby(); if (R.host) lobbyAll(); }
  else show('menu');
}

/* Entrées */
const GAME_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (M && !M.ended && stack.length === 0 && GAME_KEYS.includes(e.code)) e.preventDefault();
  if (!keys.has(e.code)) pressedAt[e.code] = performance.now();
  keys.add(e.code);
  if (!M || M.ended) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (stack.length) { if (stack[stack.length - 1] === 'pause') resume(); } else pause(); }
  const d = /^Digit([1-5])$/.exec(e.code) || /^Numpad([1-5])$/.exec(e.code);
  if (d) { trickKey = +d[1] - 1; trickUntil = performance.now() + 140; }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const held = (...codes) => { const now = performance.now(); return codes.some(c => keys.has(c) || now - (pressedAt[c] || -1e9) < 90); };
let padPrev = [], rsPrev = 0, flick = null;
const touchIn = { x: 0, y: 0, b: 0 };
// Stick droit : un coup sec choisit le geste selon sa direction par rapport au joueur
// (vers l'avant : petit pont, vers l'arrière : roulette, sur le côté : crochet ; clic : sombrero)
function flickTrick(sx, sy) {
  const mi = M && M.view && M.view.ctl ? M.view.ctl[M.me] : null, q = mi != null ? M.view.P[mi] : null; if (!q) return;
  const [fx, fz] = toField(sx, sy), m = Math.hypot(fx, fz) || 1, cx = Math.cos(q.face), cz = Math.sin(q.face);
  const along = (fx * cx + fz * cz) / m, side = (-fx * cz + fz * cx) / m;
  const k = Math.abs(along) > Math.abs(side) ? (along > 0 ? 3 : 2) : 1;
  setFlick(k, fx / m, fz / m);
}
function setFlick(k, fx, fz) {
  if (!unlockedTricks().includes(TRICKS[k].id)) { const t = TRICKS[k]; toast(t.n + ' : à débloquer au niveau ' + t.lv); return; }
  flick = { k, fx, fz, until: performance.now() + 140 };
}
const camF = new THREE.Vector3();
function toField(x, y) { camera.getWorldDirection(camF); camF.y = 0; camF.normalize(); return [-camF.z * x + camF.x * y, camF.x * x + camF.z * y]; }
function readInput() {
  let x = 0, y = 0, b = 0, tk = trickKey, fx = 0, fz = 0;
  if (held('KeyD', 'ArrowRight')) x++; if (held('KeyA', 'ArrowLeft')) x--;
  if (held('KeyW', 'ArrowUp')) y++; if (held('KeyS', 'ArrowDown')) y--;
  if (held('KeyJ')) b |= BTN.PASS; if (held('KeyK', 'Space')) b |= BTN.SHOOT; if (held('KeyL')) b |= BTN.LOB; if (held('KeyI')) b |= BTN.ONE2;
  if (keys.has('ShiftLeft') || keys.has('ShiftRight')) b |= BTN.SPRINT; if (held('KeyE', 'Tab')) b |= BTN.SWITCH;
  if (performance.now() < trickUntil) b |= BTN.TRICK;
  // Manette
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0; if (Math.hypot(ax, ay) > 0.18) { x += ax; y -= ay; }
    const B = i => p.buttons[i] && p.buttons[i].pressed;
    if (B(0)) b |= BTN.PASS; if (B(1)) b |= BTN.SHOOT; if (B(2)) b |= BTN.LOB; if (B(3)) b |= BTN.ONE2; if (B(7) || B(10)) b |= BTN.SPRINT; if (B(4)) b |= BTN.SWITCH; if (B(6)) b |= BTN.JOCK;
    if (B(5)) { b |= BTN.TRICK; tk = trickSel; }
    const rx2 = p.axes[2] || 0, ry2 = p.axes[3] || 0, rm = Math.hypot(rx2, ry2);
    if (rm > 0.75 && rsPrev < 0.35) flickTrick(rx2, -ry2);
    rsPrev = rm;
    if (B(11) && !padPrev[11]) setFlick(4, 0, 0);
    if (B(15) && !padPrev[15]) trickSel = (trickSel + 1) % TRICKS.length; if (B(14) && !padPrev[14]) trickSel = (trickSel + TRICKS.length - 1) % TRICKS.length;
    if (B(9) && !padPrev[9]) { if (stack.length) resume(); else pause(); }
    padPrev = p.buttons.map(x => x.pressed); break;
  }
  // Tactile
  x += touchIn.x; y += touchIn.y; b |= touchIn.b; if (touchIn.b & BTN.TRICK) tk = trickSel;
  if (flick && performance.now() < flick.until) { b |= BTN.TRICK; tk = flick.k; fx = flick.fx; fz = flick.fz; }
  // Écran → terrain (selon la caméra)
  const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
  const rx = -f.z, rz = f.x;
  let mx = rx * x + f.x * y, mz = rz * x + f.z * y; const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  return { mx, mz, b, tk, fx, fz };
}

/* Boucle */
let last = performance.now(), evBall = null, evScore = null;
function savePrev() { const s = M.sim, p = M.prev; s.P.forEach((q, i) => { p[i * 2] = q.x; p[i * 2 + 1] = q.z; }); const n = s.P.length * 2; p[n] = s.b.x; p[n + 1] = s.b.y; p[n + 2] = s.b.z; }
const SKIP = BTN.PASS | BTN.SHOOT | BTN.ONE2;
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = (now - last) / 1000, dt = Math.min(0.05, rawDt); last = now;
  if (rawDt > 0 && rawDt < 0.5) dynRes(rawDt);
  if (M) {
    const inp = readInput(), pressed = inp.b & ~M.prevB; M.prevB = inp.b;
    if (M.sim) {
      const s = M.sim, me = s.ctl[M.me];
      // Présentation des équipes : on peut la passer en solo
      if (M.solo && s.phase === 'intro' && (pressed & SKIP)) s.pt = 99;
      if (me != null && !(stack.length && stack[stack.length - 1] === 'end')) s.P[me].inp = M.rp ? { mx: 0, mz: 0, b: 0, tk: 0, fx: 0, fz: 0 } : inp;
      if (!(M.paused && M.solo) && !M.ended) {
        M.acc += dt;
        while (M.acc >= DT) {
          savePrev(); s.step(DT); M.acc -= DT;
          const ev = s.events; s.events = []; evBall = s.b; evScore = s.score;
          for (const e of ev) { onEv(e); M.pending.push(e); }
        }
      }
      // Diffusion aux invités : 30 images par seconde
      if (R && R.host && R.net && now - M.lastSnap > 33) { M.lastSnap = now; const ev = M.pending; M.pending = []; R.net.all(s.snap(ev)); }
      else if (!R) M.pending.length = 0;
      M.view = simView(M.acc / DT);
    } else {
      if (now - M.lastSend > 33 && R && R.net) { M.lastSend = now; R.net.send({ t: 'in', mx: +inp.mx.toFixed(2), mz: +inp.mz.toFixed(2), b: M.rp ? 0 : inp.b, tk: inp.tk, fx: +inp.fx.toFixed(2), fz: +inp.fz.toFixed(2) }); }
      M.view = snapView(now) || M.view;
    }
    studio(false);
    if (M && M.view) {
      const v = M.view;
      // Historique des images pour le ralenti
      if (!M.rp) { M.hist.push({ t: now, v }); while (M.hist.length && now - M.hist[0].t > 9000) M.hist.shift(); }
      replay(v, dt, now, pressed);
      if (M.rp && M.rp.v) { applyView(M.rp.v, dt * M.rp.rate, true); camReplay(M.rp.v, dt); FX.update(dt * M.rp.rate, M.rp.v.ball); }
      else { applyView(v, dt); camMatch(v, dt); FX.update(dt, v.ball); aids(v, inp); }
      hud(v, inp); offScreen(v);
      $('intro').classList.toggle('on', v.ph === 'intro');
    }
  } else showroom(dt);
  if (M) M.hype = Math.max(0.15, M.hype - dt * 0.12);
  stadium.update(dt, M ? M.hype : 0.1);
  SFX.ambience(dt, M ? M.hype : 0.08);
  renderer.render(scene, camera);
}
// Ralenti du but : on rejoue les ~3 dernières secondes, au ralenti, pendant que les joueurs regagnent leur camp
const RP_START = 3.0;
function replay(v, dt, now, pressed) {
  if (!M.rp && v.ph === 'goal' && v.pt > RP_START && v.pt < GOAL_T - 1 && M.goalAt && !M.rpDone) {
    const t0 = Math.max(M.goalAt - 2700, M.hist.length ? M.hist[0].t : M.goalAt), t1 = M.goalAt + 450;
    M.rp = { t0, t1, tt: t0, rate: (t1 - t0) / ((GOAL_T - RP_START - 0.4) * 1000), v: null, bulged: false };
    M.rpDone = true; document.body.classList.add('replay'); FX.hide(); FX.pass(null); FX.aim(null);
    M.camPos.set(0, 0, 0); // la caméra du ralenti se place directement
  }
  if (!M.rp) return;
  const rp = M.rp;
  rp.tt += dt * 1000 * rp.rate;
  if (rp.tt > rp.t1 || v.ph !== 'goal' || (pressed & SKIP)) {
    if ((pressed & SKIP) && M.solo && M.sim && M.sim.phase === 'goal') M.sim.pt = GOAL_T;
    M.rp = null; document.body.classList.remove('replay'); return;
  }
  const H = M.hist; let i = 0; while (i < H.length - 2 && H[i + 1].t < rp.tt) i++;
  const a = H[i], b = H[i + 1] || a;
  rp.v = mix(a.v, b.v, clamp((rp.tt - a.t) / (b.t - a.t || 1), 0, 1));
  if (!rp.bulged && M.netHit && M.netHit.at >= rp.t0 && rp.tt >= M.netHit.at) { rp.bulged = true; const h = M.netHit; stadium.bulge(h.x, h.z, h.y, h.pw); SFX.net(h.pw * 0.6); }
}
function simView(a) {
  const s = M.sim, p = M.prev, n = s.P.length * 2, b = s.b;
  a = clamp(a, 0, 1);
  return {
    ph: s.phase, pt: s.pt, c: s.clock, h: s.half, s: s.score, ctl: s.ctl, owner: b.owner, hands: b.hands,
    ball: { x: lerp(p[n], b.x, a), y: lerp(p[n + 1], b.y, a), z: lerp(p[n + 2], b.z, a), vx: b.vx, vy: b.vy, vz: b.vz },
    P: s.P.map((q, i) => ({ x: lerp(p[i * 2], q.x, a), z: lerp(p[i * 2 + 1], q.z, a), face: q.face, vx: q.vx, vz: q.vz, anim: q.anim, animT: q.animT, animV: q.animV, stam: q.stam, h: q.act && q.act.h || 1 }))
  };
}
function unpack(m) {
  const P = [];
  for (let i = 0; i < m.p.length; i += 10) P.push({ x: m.p[i], z: m.p[i + 1], face: m.p[i + 2], vx: m.p[i + 3], vz: m.p[i + 4], anim: m.p[i + 5], animT: m.p[i + 6], animV: m.p[i + 7], stam: m.p[i + 8] / 100, h: m.p[i + 9] || 1 });
  const b = m.b;
  return { ph: m.ph, pt: m.pt, c: m.c, h: m.h, s: m.s, ctl: m.ctl, owner: b[6], hands: b[7], ball: { x: b[0], y: b[1], z: b[2], vx: b[3], vy: b[4], vz: b[5] }, P };
}
// Image intermédiaire entre deux images A et B
function mix(A_, B_, t) {
  if (A_ === B_ || t >= 1) return B_;
  return Object.assign({}, B_, {
    ball: { x: lerp(A_.ball.x, B_.ball.x, t), y: lerp(A_.ball.y, B_.ball.y, t), z: lerp(A_.ball.z, B_.ball.z, t), vx: B_.ball.vx, vy: B_.ball.vy, vz: B_.ball.vz },
    P: B_.P.map((q, i) => { const o = A_.P[i]; return Object.assign({}, q, { x: lerp(o.x, q.x, t), z: lerp(o.z, q.z, t), face: lerpA(o.face, q.face, t), animT: q.anim === o.anim ? lerp(o.animT, q.animT, t) : q.animT }); })
  });
}
function snapView(now) {
  const S = M.snaps; if (!S.length) return null;
  // Évènements de chaque image reçue, une seule fois
  for (const sn of S) if (!sn.done) { sn.done = true; sn.v = unpack(sn.s); evBall = sn.v.ball; evScore = sn.v.s; for (const e of sn.s.ev || []) onEv(e); }
  const delay = R && R.net && R.net.relay ? 170 : 90, rt = now - delay;
  while (S.length > 2 && S[1].at <= rt) S.shift();
  const a = S[0], b = S[1];
  if (!b || rt <= a.at) return a.v;
  return mix(a.v, b.v, clamp((rt - a.at) / (b.at - a.at || 1), 0, 1));
}
const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3();
function applyView(v, dt, isReplay) {
  const b = v.ball;
  v.P.forEach((q, i) => {
    const m = M.models[i]; if (!m || M.roster[i].off) return;
    m.root.position.set(q.x, 0, q.z); m.root.rotation.y = Math.PI / 2 - q.face;
    const sp = Math.hypot(q.vx, q.vz);
    const look = Math.atan2(b.z - q.z, b.x - q.x); let d = look - q.face; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    m.lookY += (clamp(-d, -0.9, 0.9) * (Math.abs(d) < 2.2 ? 1 : 0) - m.lookY) * Math.min(1, dt * 6);
    const side = q.anim === A.DIVE ? -Math.cos(q.face) * (q.animV || 0) : 0;
    const cf = Math.cos(q.face), sf = Math.sin(q.face);
    let turn = q.face - m.prevFace; while (turn > Math.PI) turn -= 2 * Math.PI; while (turn < -Math.PI) turn += 2 * Math.PI; m.prevFace = q.face;
    m.turnS = lerp(m.turnS || 0, dt > 0 ? turn / dt : 0, Math.min(1, dt * 8));
    m.pose({ anim: q.anim, animT: q.animT, animV: q.animV, spd: q.anim === A.RUN || q.anim === A.CELEB ? sp : sp * 0.5, lf: q.vx * cf + q.vz * sf, ls: -q.vx * sf + q.vz * cf, turn: m.turnS, side: Math.sign(side), h: q.h,
      ball: v.owner === i, stam: q.stam, jock: q.anim === A.RUN && q.animV === 1, ready: Math.hypot(b.x - q.x, b.z - q.z) < 20 && v.ph !== 'goal' && v.ph !== 'intro' }, dt);
    const tag = M.tags[i]; tag.position.set(q.x, 2.25 * (M.roster[i].ap.h || 1), q.z);
  });
  ball.position.set(b.x, b.y, b.z);
  const sp = Math.hypot(b.vx, b.vz);
  if (sp > 0.05) { tmpV.set(b.vz, 0, -b.vx).normalize(); tmpQ.setFromAxisAngle(tmpV, sp * dt / 0.11); ball.quaternion.premultiply(tmpQ); }
  ballBlob.position.set(b.x, 0.011, b.z); ballBlob.scale.setScalar(1 + b.y * 0.3); ballBlob.material.opacity = 0.35 / (1 + b.y);
  // Joueur contrôlé
  const mi = v.ctl ? v.ctl[M.me] : null;
  if (mi != null && v.P[mi] && !isReplay && v.ph !== 'intro') {
    const q = v.P[mi]; M.ring.visible = M.arrow.visible = true;
    M.ring.position.set(q.x, 0.02, q.z);
    M.ringPulse = Math.max(0, (M.ringPulse || 0) - dt * 3.5); const rs = 1 + M.ringPulse * M.ringPulse * 1.2; M.ring.scale.set(rs, 1, rs); M.arrow.position.set(q.x, 2.65 + Math.sin(performance.now() / 200) * 0.06, q.z);
    M.tags.forEach((t, i) => t.visible = !M.roster[i].off && i !== mi && (!!M.roster[i].human || SET.cam === 'tv'));
  } else { M.ring.visible = M.arrow.visible = false; M.tags.forEach((t, i) => t.visible = !isReplay && !M.roster[i].off && !!M.roster[i].human); }
}
// Aides : coéquipier visé par la passe, point visé par la frappe en cours de chargement
function aids(v, inp) {
  const mi = v.ctl ? v.ctl[M.me] : null, me = mi != null ? v.P[mi] : null;
  if (!me || !SET.hints && !M.training || (v.ph !== 'play' && v.ph !== 'kickoff' && v.ph !== 'fk')) { FX.pass(null); FX.aim(null); FX.runs([]); return; }
  const r = M.roster[mi], has = v.owner === mi || v.hands === mi;
  const m = Math.hypot(inp.mx, inp.mz), dx = m > 0.2 ? inp.mx / m : Math.cos(me.face), dz = m > 0.2 ? inp.mz / m : Math.sin(me.face);
  // Passe (même calcul que la simulation) ; Maj tenu : passe en profondeur
  const thr = !!(inp.b & BTN.SPRINT), sd = (r.team === 0 ? 1 : -1) * (v.h === 2 ? -1 : 1);
  let best = null, bs = -1e9;
  if (has) for (let i = 0; i < v.P.length; i++) {
    const q = v.P[i], rq = M.roster[i]; if (i === mi || rq.team !== r.team || rq.off) continue;
    const vx = q.x - me.x, vz = q.z - me.z, d = Math.hypot(vx, vz); if (d < 2.5) continue;
    const c = (vx * dx + vz * dz) / d; if (c < 0.3) continue;
    let lane = 9; for (let j = 0; j < v.P.length; j++) { const o = v.P[j]; if (M.roster[j].team === r.team || M.roster[j].off) continue; const t = clamp(((o.x - me.x) * vx + (o.z - me.z) * vz) / (d * d), 0, 1); lane = Math.min(lane, Math.hypot(me.x + vx * t - o.x, me.z + vz * t - o.z)); }
    let s = c * 3 - d / 22 - (lane < 0.9 ? 1.2 : 0) - (rq.role === 'gk' ? 1.5 : 0);
    if (thr) s += q.vx * sd * 0.12 + (q.x - me.x) * sd * 0.04;
    if (s > bs) { bs = s; best = q; }
  }
  if (best && thr) { const [x, z] = throughPoint(me, best, sd); FX.pass(v.hands !== mi ? x : null, z, true); }
  else FX.pass(best && v.hands !== mi ? best.x : null, best && best.z);
  // Appels : coéquipiers lancés vers le but adverse, démarqués
  const runs = [];
  if (v.owner === mi) for (let i = 0; i < v.P.length; i++) {
    const q = v.P[i], rq = M.roster[i]; if (i === mi || rq.team !== r.team || rq.off || rq.role === 'gk') continue;
    if (q.vx * sd < 3.2 || (q.x - v.ball.x) * sd < -1.5) continue;
    let open = 9; for (let j = 0; j < v.P.length; j++) if (M.roster[j].team !== r.team && !M.roster[j].off) open = Math.min(open, Math.hypot(v.P[j].x - q.x, v.P[j].z - q.z));
    if (open > 2.2) runs.push(q);
  }
  FX.runs(runs);
  // Frappe
  const near = v.owner === mi || Math.hypot(v.ball.x - me.x, v.ball.z - me.z) < 1.2;
  if (shootStart >= 0 && near && r.role !== 'gk') {
    const gx = sd * (HL + 0.3), pw = clamp((performance.now() - shootStart) / 900, 0.15, 1);
    const lat = latFrom(m > 0.2 ? dz : null), aimZ = lat == null ? autoAimZ(v, r.team, sd) : clamp(lat * (GW - 0.05), -(GW - 0.15), GW - 0.15);
    const tir = ((M.sim ? M.sim.P[mi].st.tir : PROF.st.tir) || 60) / 100, dist = Math.hypot(gx - v.ball.x, aimZ - v.ball.z);
    const err = (0.02 + (1 - tir) * 0.09) * (0.6 + pw * 0.8) * dist * 1.1;
    if (dist < 26) FX.aim(sd * HL, clamp(0.25 + pw * 1.15, 0.3, GH + 0.3), aimZ, clamp(err, 0.22, 1.2), pw); else FX.aim(null);
  } else FX.aim(null);
}
// Copies des calculs de la simulation (pour l'affichage, aussi chez les invités)
function latFrom(dz) { if (dz == null || Math.abs(dz) < 0.35) return null; return Math.sign(dz) * (0.5 + (Math.abs(dz) - 0.35) / 0.65 * 0.5); }
function autoAimZ(v, team, sd) {
  const b = v.ball, gx = sd * HL, gi = M.roster.findIndex(r => r.team !== team && r.role === 'gk' && !r.off), g = gi >= 0 ? v.P[gi] : null, lo = -GW + 0.25, hi = GW - 0.25;
  if (!g) return b.z > 0 ? -1.25 : 1.25;
  const L = Math.abs(gx - b.x) + 0.01, kx = Math.max(0.4, Math.abs(g.x - b.x));
  const kz = b.z + (g.z - b.z) * L / kx, w = Math.min(1.6, 0.62 * L / kx);
  const gL = (kz - w) - lo, gR = hi - (kz + w);
  if (gL < 0.2 && gR < 0.2) return b.z > 0 ? -1.4 : 1.4;
  return gR > gL ? clamp(kz + w + gR * 0.55, lo, hi) : clamp(kz - w - gL * 0.55, lo, hi);
}
function throughPoint(p, q, s) {
  const qs = Math.hypot(q.vx, q.vz);
  let ux = s, uz = -q.z * 0.04;
  if (qs > 2) { ux = ux * 0.6 + q.vx / qs * 0.8; uz = uz * 0.6 + q.vz / qs * 0.8; }
  const un = Math.hypot(ux, uz) || 1, L = 3.5 + Math.hypot(q.x - p.x, q.z - p.z) * 0.18;
  let x = q.x + ux / un * L, z = q.z + uz / un * L;
  const gd = Math.hypot(x - s * HL, z); if (gd < ZR + 0.6) { const k = (ZR + 0.6) / Math.max(gd, 0.01); x = s * HL + (x - s * HL) * k; z *= k; }
  return [clamp(x, -HL + 1, HL - 1), clamp(z, -HW + 1, HW - 1)];
}
// Vibrations : manette (si elle le permet) ou téléphone
function haptic(strong, weak, ms) {
  if (!SET.rumble) return;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) if (p && p.vibrationActuator && p.vibrationActuator.playEffect) { p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) }).catch(() => { }); return; }
  if (TOUCH && navigator.vibrate) navigator.vibrate(Math.round(ms * 0.6));
}
const myIdx = () => M && M.view && M.view.ctl ? M.view.ctl[M.me] : null;
// Flèche au bord de l'écran quand mon joueur est hors champ
const offV = new THREE.Vector3();
function offScreen(v) {
  const el = $('offInd'), mi = v.ctl ? v.ctl[M.me] : null, q = mi != null ? v.P[mi] : null;
  if (!q || M.rp || v.ph === 'intro') { el.hidden = true; return; }
  offV.set(q.x, 1, q.z).project(camera);
  const behind = offV.z > 1, inside = !behind && Math.abs(offV.x) < 0.94 && Math.abs(offV.y) < 0.9;
  if (inside) { el.hidden = true; return; }
  let x = offV.x, y = offV.y; if (behind) { x = -x; y = -y; }
  const k = 0.88 / Math.max(Math.abs(x), Math.abs(y), 0.001); x *= k; y *= k;
  el.hidden = false; el.style.left = ((x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - y) / 2 * innerHeight) + 'px';
  el.firstChild.style.transform = `rotate(${Math.atan2(-y, x)}rad)`;
}
const ZOOM = { proche: 0.82, normal: 1, large: 1.16 };
function camMatch(v, dt) {
  const b = v.ball, mi = v.ctl ? v.ctl[M.me] : null, me = mi != null ? v.P[mi] : null;
  const portrait = innerWidth < innerHeight;
  let pos, look, k = 1 - Math.exp(-dt * 3.2);
  if (v.ph === 'intro') {
    // Travelling autour du terrain pendant la présentation des équipes
    const t = clamp(v.pt / 4.4, 0, 1), e = t * t * (3 - 2 * t), a = lerp(-1.2, 0, e), r = lerp(14.5, portrait ? 25 : 16.5, e);
    pos = new THREE.Vector3(Math.sin(a) * r * 1.15, lerp(3.2, portrait ? 22 : 13.5, e), Math.cos(a) * r);
    look = new THREE.Vector3(0, lerp(1.2, 0, e), lerp(0, -1.5, e)); k = 1 - Math.exp(-dt * 10);
  } else if (v.ph === 'goal' && v.pt > 0.6 && v.pt < RP_START) {
    // Gros plan sur la célébration
    const q = M.goalSc >= 0 ? v.P[M.goalSc] : null;
    const tx = q ? q.x : b.x, tz = q ? q.z : b.z;
    pos = new THREE.Vector3(tx + 0.0, 3.2, tz + 7.5); look = new THREE.Vector3(tx, 1.1, tz);
  } else if (SET.cam === 'joueur' && me) {
    const team = M.roster[mi].team, s = (team === 0 ? 1 : -1) * (v.h === 2 ? -1 : 1), zf = ZOOM[SET.zoom] || 1;
    pos = new THREE.Vector3(me.x - s * 10 * zf, 7.5 * zf, me.z * 0.7); look = new THREE.Vector3(me.x + s * 5, 0, me.z * 0.85 + (b.z - me.z) * 0.2);
  } else {
    // On anticipe : la caméra glisse un peu dans le sens du jeu (vitesse du ballon, équipe qui attaque)
    const zf = ZOOM[SET.zoom] || 1;
    let lead = clamp(b.vx * 0.28, -3.2, 3.2);
    const own = v.owner >= 0 ? v.owner : v.hands; if (own >= 0 && M.roster[own]) lead += ((M.roster[own].team === 0 ? 1 : -1) * (v.h === 2 ? -1 : 1)) * 1.4;
    M.lead = (M.lead || 0) + (lead - (M.lead || 0)) * (1 - Math.exp(-dt * 1.6));
    const fx = (me ? b.x * 0.75 + me.x * 0.25 : b.x) + M.lead, edge = (portrait ? 5 : 9) * (2 - zf);
    const tx = clamp(fx, -HL + edge, HL - edge), tz = b.z * 0.35;
    const back = (portrait ? 25 : 16.5) * zf, up = (portrait ? 22 : 13.5) * zf;
    pos = new THREE.Vector3(tx, up, tz + back); look = new THREE.Vector3(tx, 0, tz - (portrait ? 1 : 1.5));
  }
  M.camPos.lerp(pos, k); M.camLook.lerp(look, k);
  camera.position.copy(M.camPos); camera.lookAt(M.camLook);
  shake(dt);
}
// Caméra du ralenti : au ras du sol, derrière l'action, tournée vers le but
function camReplay(v, dt) {
  const b = v.ball, gs = M.goalSide || Math.sign(b.x) || 1;
  const pos = new THREE.Vector3(b.x - gs * 7, 2.1, b.z * 0.6 + 5.5), look = new THREE.Vector3(b.x + gs * 1.5, Math.min(1.4, b.y + 0.6), b.z * 0.8);
  if (M.camPos.lengthSq() === 0) { M.camPos.copy(pos); M.camLook.copy(look); }
  const k = 1 - Math.exp(-dt * 4);
  M.camPos.lerp(pos, k); M.camLook.lerp(look, k);
  camera.position.copy(M.camPos); camera.lookAt(M.camLook);
}
function shake(dt) {
  if (M.shake < 0.005) return;
  camera.position.x += (Math.random() - 0.5) * M.shake; camera.position.y += (Math.random() - 0.5) * M.shake * 0.6;
  M.shake *= Math.exp(-dt * 7);
}

/* Interface du match */
let msgT = 0;
function showMsg(t, sub = '', dur = 2, cls = '') {
  const m = $('msg'); m.className = 'on ' + cls; m.innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : '');
  clearTimeout(msgT); msgT = setTimeout(() => m.className = '', dur * 1000);
}
const nameOf = i => i >= 0 && M.roster[i] ? M.roster[i].name : '';
function onEv(e) {
  if (!M) return;
  switch (e[0]) {
    case 'kick': SFX.kick(e[1]); if (e[1] > 0.25 && e[2] != null) FX.kick(e[2], e[3], e[1]);
      if (e[4] != null && e[4] === myIdx()) { haptic(0.1 + e[1] * 0.6, 0.15 + e[1] * 0.4, 40 + e[1] * 130); if (e[1] > 0.8 && !M.rp) M.shake = Math.max(M.shake, 0.05); }
      break;
    case 'bounce': SFX.bounce(e[1]); break;
    case 'wall': SFX.wall(e[1]); break;
    case 'netw': SFX.netw(e[1]); break;
    case 'net': SFX.net(e[1]); if (evBall) { M.netHit = { x: evBall.x, z: evBall.z, y: evBall.y, pw: e[1], at: performance.now() }; stadium.bulge(evBall.x, evBall.z, evBall.y, e[1]); } break;
    case 'post': SFX.post(e[1]); SFX.ooh(); haptic(0.6, 0.4, 170); M.hype = Math.min(1, M.hype + 0.4); M.shake = Math.min(0.6, 0.12 + e[1] * 0.025); break;
    case 'whistle': SFX.whistle(e[1]); break;
    case 'goal': {
      const [, team, sc, as, own] = e; SFX.goal(); M.hype = 1; haptic(0.9, 0.7, 380);
      M.goalAt = performance.now(); M.goalSc = own ? -1 : sc; M.goalSide = evBall ? Math.sign(evBall.x) || 1 : 1; M.rpDone = !!M.training; M.shake = 0.12;
      const top = evBall && evBall.y > 1.45 && Math.abs(evBall.z) > 1.3; // dans la lucarne
      if (M.training) { showMsg(top ? 'LUCARNE !' : 'BUT !', '', 1.6, 'goal'); break; }
      M.goalsBy = M.goalsBy || {}; const n = own || sc < 0 ? 0 : (M.goalsBy[sc] = (M.goalsBy[sc] || 0) + 1);
      const sco = evScore || [0, 0], level = sco[0] === sco[1];
      const title = top ? 'LUCARNE !' : level ? 'ÉGALISATION !' : 'BUT !';
      showMsg(title, (own ? 'Contre son camp de ' + nameOf(sc) : nameOf(sc) + (n === 2 ? ' · doublé' : n === 3 ? ' · triplé !' : n > 3 ? ' · ' + n + ' buts !' : '')) + (as >= 0 ? ' · passe décisive de ' + nameOf(as) : ''), 3.4, 'goal');
      break;
    }
    case 'save': if (e[1]) showMsg('Arrêt !', '', 1, ''); M.hype = Math.min(1, M.hype + 0.25); break;
    case 'shot': M.hype = Math.min(1, M.hype + 0.25); break;
    case 'crowd': SFX.ooh(); break;
    case 'feint': if (e[1] === myIdx()) showMsg('Feinte de frappe', '', 0.9); SFX.cheer(0.1); break;
    case 'ctl': if (e[1] === M.me) M.ringPulse = 1; break;
    case 'tackle': SFX.tackle(e[1]); { const mi = myIdx(); if (mi != null && (e[2] === mi || e[3] === mi)) haptic(0.55, 0.3, 120); } break;
    case 'msg': showMsg(e[1], '', e[2] || 1.6); break;
    case 'trick': if (M.view && M.view.ctl && M.view.ctl[M.me] === e[1]) showMsg(TRICKS[e[2]].n, '', 0.9); SFX.cheer(0.12); break;
    case 'end': if (M.sim) { const r = M.sim.result(); if (R && R.host) R.net.all({ t: 'end', r }); setTimeout(() => endMatch(r), 2500); } break;
  }
}
const mmss = s => { s = Math.max(0, Math.ceil(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
let shootStart = -1;
function hud(v, inp) {
  if (M.training) {
    const tr = M.sim.train;
    $('hSc').textContent = tr.goals + ' / ' + tr.shots; $('hClk').textContent = mmss(v.c); $('hHalf').textContent = 'ENTRAÎNEMENT';
    $('trBox').innerHTML = `<b>${tr.goals}</b> but${tr.goals > 1 ? 's' : ''} · <b>${tr.shots}</b> tir${tr.shots > 1 ? 's' : ''} · réussite <b>${tr.shots ? Math.round(tr.goals / tr.shots * 100) : 0} %</b> · <b>${tr.tricks}</b> geste${tr.tricks > 1 ? 's' : ''}<small>Échap : pause et quitter</small>`;
  } else {
    txt('hSc', v.s[0] + ' - ' + v.s[1]);
    txt('hClk', mmss(M.halfLen - v.c));
    if (v.h === 2 && v.ph === 'play' && M.halfLen - v.c < 30 && !M.lastCall) { M.lastCall = true; showMsg('Dernières secondes !', v.s[0] === v.s[1] ? 'Tout est encore possible' : '', 1.8); }
    txt('hHalf', v.ph === 'intro' ? 'PRÉSENTATION' : v.ph === 'half' ? 'MI-TEMPS' : v.ph === 'end' ? 'TERMINÉ' : v.h === 1 ? '1re MT' : '2e MT');
  }
  const mi = v.ctl ? v.ctl[M.me] : null, q = mi != null ? v.P[mi] : null;
  if (q) {
    const r = M.roster[mi];
    txt('meName', r.name + ' · ' + r.num);
    txt('meRole', ROLE_N[r.role]);
    sty('meSta', 'width', (q.stam * 100).toFixed(0) + '%'); sty('meSta', 'background', q.stam < 0.3 ? 'var(--red)' : 'var(--acc)');
  }
  // Boutons tactiles : actions de défense quand l'adversaire a le ballon
  if (TOUCH && q) { const o = v.owner >= 0 ? v.owner : v.hands, def = o >= 0 && M.roster[o].team !== M.roster[mi].team; if (def !== M.touchDef) { M.touchDef = def; document.querySelectorAll('#touch .tb[data-d]').forEach(el => el.innerHTML = def ? el.dataset.d : el.dataset.a); } }
  // Jauge de frappe (calculée ici, aussi chez les invités)
  if (inp.b & BTN.SHOOT) { if (shootStart < 0) shootStart = performance.now(); } else shootStart = -1;
  const near = q && (v.owner === mi || Math.hypot(v.ball.x - q.x, v.ball.z - q.z) < 1.2);
  const pw = shootStart >= 0 && near ? clamp((performance.now() - shootStart) / 900, 0, 1) : 0;
  sty('mePow', 'width', (pw * 100).toFixed(0) + '%');
  if (TOUCH) { const sb = document.querySelector('#touch .tb.shoot'); if (sb) sb.style.setProperty('--pw', (pw * 360).toFixed(0) + 'deg'); }
  // Minimap : 30 fois par seconde suffit
  if ((M.mapTick = (M.mapTick || 0) + 1) % 2 === 0) drawMap(v, mi);
}
function drawMap(v, mi) {
  const c = $('map'), g = c.getContext('2d'), W = c.width, H = c.height, sx = W / (HL * 2 + 2), sz = H / (HW * 2 + 2);
  const X = x => (x + HL + 1) * sx, Y = z => (z + HW + 1) * sz;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.strokeRect(X(-HL), Y(-HW), HL * 2 * sx, HW * 2 * sz);
  g.beginPath(); g.moveTo(X(0), Y(-HW)); g.lineTo(X(0), Y(HW)); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.arc(X(s * HL), Y(0), ZR * sx, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); g.fillStyle = '#fff'; g.fillRect(X(s * HL) - (s > 0 ? 0 : 4), Y(-GW), 4, GW * 2 * sz); }
  v.P.forEach((q, i) => { if (M.roster[i].off) return; const k = M.teams[M.roster[i].team]; g.fillStyle = KIT_COLORS[k.c1]; g.beginPath(); g.arc(X(q.x), Y(q.z), i === mi ? 7 : 5, 0, Math.PI * 2); g.fill(); g.lineWidth = i === mi ? 3 : 1.5; g.strokeStyle = i === mi ? '#ffd21f' : 'rgba(0,0,0,.6)'; g.stroke(); });
  g.fillStyle = '#fff'; g.beginPath(); g.arc(X(v.ball.x), Y(v.ball.z), 3.5, 0, Math.PI * 2); g.fill();
}
function drawHint() {
  const h = $('hint'); h.hidden = !SET.hints || TOUCH;
  const sw = M && M.sim && M.sim.teamCtl[M.me] ? ' · <kbd>E</kbd>changer' : '';
  h.innerHTML = '<kbd>ZQSD</kbd>déplacer · <kbd>Maj</kbd>sprint' + sw + '<br><kbd>J</kbd>passe · <kbd>Maj</kbd>+<kbd>J</kbd>profondeur · <kbd>I</kbd>une-deux · <kbd>L</kbd>centre / piqué<br><kbd>K</kbd>frappe (court : placée, long : puissante) · <kbd>K</kbd>+<kbd>J</kbd>feinte · <kbd>1</kbd>–<kbd>5</kbd>gestes<br>défense : <kbd>J</kbd>tacle · <kbd>K</kbd>épaule · <kbd>L</kbd>contenir · <kbd>I</kbd>pressing · <kbd>Échap</kbd>pause';
}
function pause() { if (!M || M.ended) return; M.paused = true; $('pauseNote').textContent = M.solo ? '' : 'Le match continue pendant la pause (partie en ligne).'; $('paRestart').hidden = !M.solo; $('paRestart').textContent = M.training ? 'Recommencer l\'entraînement' : 'Recommencer le match'; open('pause'); }
function resume() { stack = []; for (const s of SCREENS) $(s).hidden = true; if (M) { M.paused = false; $('hud').hidden = false; } }
$('pauseB').onclick = () => pause();
$('paResume').onclick = () => { SFX.click(); resume(); };
$('paHelp').onclick = () => { SFX.click(); open('help'); };
$('paQuit').onclick = () => { SFX.click(); if (R && !R.host) { leaveRoom(); return; } quitMatch(); };

/* Commandes tactiles */
function buildTouch() {
  const T = $('touch'); T.hidden = !TOUCH; document.body.classList.toggle('touchUI', !!TOUCH); if (!TOUCH) return;
  const team = M.sim && M.sim.teamCtl[M.me];
  // Taille selon l'écran (plus grands sur tablette) et le réglage « Taille des boutons »
  const S = clamp(Math.min(innerWidth, innerHeight) / 390, 0.9, 1.45) * ({ petit: 0.85, normal: 1, grand: 1.18 }[SET.btn] || 1), px = v => Math.round(v * S);
  T.style.setProperty('--fs', px(12) + 'px'); T.style.setProperty('--op', SET.btnOp ?? 0.6);
  // [texte, bouton, droite, bas, taille, texte en défense, classe]
  const btns = [['TIR', BTN.SHOOT, 22, 28, 96, 'ÉPAULE', 'shoot'], ['PASSE', BTN.PASS, 130, 20, 78, 'TACLE'], ['CENTRE', BTN.LOB, 126, 110, 64, 'CONTE-<br>NIR'], ['UNE<br>DEUX', BTN.ONE2, 34, 140, 62, 'PRES-<br>SING'], ['SPRINT', BTN.SPRINT, 216, 18, 68, null, 'spr'], ['GESTE', BTN.TRICK, 206, 98, 60]];
  if (team) btns.push(['CHANGER', BTN.SWITCH, 24, 216, 56]);
  T.innerHTML = `<div class="stick" id="tStick"><div class="knob rest" id="tKnob" style="left:${px(108)}px;top:${innerHeight - px(118)}px;width:${px(124)}px;height:${px(124)}px;margin:${-px(62)}px 0 0 ${-px(62)}px"><i></i></div></div>` +
    btns.map(([l, b, r, bo, s, d, c]) => `<button class="tb${c ? ' ' + c : ''}" data-b="${b}"${d ? ` data-a="${l}" data-d="${d}"` : ''} style="right:${px(r)}px;bottom:${px(bo)}px;width:${px(s)}px;height:${px(s)}px">${l}</button>`).join('') +
    `<button class="tb pill" id="tSel" style="right:${px(276)}px;bottom:${px(104)}px;width:${px(80)}px;height:${px(40)}px">${TRICKS[trickSel].n.split(' ')[0]}</button>`;
  T.querySelectorAll('.tb[data-b]').forEach(el => {
    const b = +el.dataset.b;
    el.addEventListener('touchstart', e => { e.preventDefault(); touchIn.b |= b; el.classList.add('on'); initAudio(); if (SET.rumble && navigator.vibrate) navigator.vibrate(8); }, { passive: false });
    const up = e => { e.preventDefault(); touchIn.b &= ~b; el.classList.remove('on'); };
    el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
  });
  $('tSel').ontouchstart = e => { e.preventDefault(); const ok = unlockedTricks(); do { trickSel = (trickSel + 1) % TRICKS.length; } while (!ok.includes(TRICKS[trickSel].id)); $('tSel').textContent = TRICKS[trickSel].n.split(' ')[0]; };
  // Joystick : visible au repos en bas à gauche ; il se place sous le doigt où qu'on touche dans la moitié gauche
  const st = $('tStick'), kn = $('tKnob'), R0 = [kn.style.left, kn.style.top], m = px(52); let id = null, ox = 0, oy = 0;
  st.addEventListener('touchstart', e => { e.preventDefault(); if (id != null) return; const t = e.changedTouches[0]; id = t.identifier; ox = t.clientX; oy = t.clientY; kn.classList.remove('rest'); kn.style.left = ox + 'px'; kn.style.top = oy + 'px'; kn.firstChild.style.transform = ''; }, { passive: false });
  st.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) {
    let dx = t.clientX - ox, dy = t.clientY - oy; const d = Math.hypot(dx, dy);
    // Le centre suit le doigt s'il va trop loin : on peut changer de direction sans relever le pouce
    if (d > m * 1.35) { const k = (d - m * 1.35) / d; ox += dx * k; oy += dy * k; kn.style.left = ox + 'px'; kn.style.top = oy + 'px'; dx = t.clientX - ox; dy = t.clientY - oy; }
    const dd = Math.hypot(dx, dy); if (dd > m) { dx *= m / dd; dy *= m / dd; }
    // Petite zone morte, puis réponse progressive
    const r = Math.min(1, dd / m), k = r < 0.12 ? 0 : (r - 0.12) / 0.88 / (r || 1);
    touchIn.x = dx / m * k ; touchIn.y = -dy / m * k; kn.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; touchIn.x = touchIn.y = 0; kn.classList.add('rest'); kn.style.left = R0[0]; kn.style.top = R0[1]; kn.firstChild.style.transform = ''; } };
  st.addEventListener('touchend', end); st.addEventListener('touchcancel', end);
}
addEventListener('resize', () => { if (M && TOUCH && !$('hud').hidden) buildTouch(); });

/* Fin de match : résultats et expérience */
function endMatch(r) {
  if (!M || M.ended) return;
  M.ended = true;
  const myI = M.mySlot, mine = r.players[myI] || { team: 0, s: { g: 0, a: 0, pok: 0, tk: 0, sv: 0 } }, t = mine.team, my = r.score[t], op = r.score[1 - t];
  const res = my > op ? 'w' : my === op ? 'd' : 'l';
  // Notes sur 10 et homme du match
  const note = p => { const s = p.s, d = r.score[p.team] - r.score[1 - p.team]; return clamp(6 + s.g + s.a * 0.6 + s.pok * 0.04 - (s.pa - s.pok) * 0.05 + s.tk * 0.15 + s.sv * 0.3 + s.sh * 0.05 + (d > 0 ? 0.4 : d < 0 ? -0.3 : 0) + (p.role === 'gk' && r.score[1 - p.team] === 0 ? 0.6 : 0), 3, 10); };
  const rows = r.players.map((p, i) => ({ p, i, n: note(p) })).sort((a, b) => b.n - a.n);
  const xp = [[res === 'w' ? 'Victoire' : res === 'd' ? 'Match nul' : 'Défaite', res === 'w' ? 120 : res === 'd' ? 70 : 40]];
  if (mine.s.g) xp.push([mine.s.g + ' but' + (mine.s.g > 1 ? 's' : ''), 40 * mine.s.g]);
  if (mine.s.a) xp.push([mine.s.a + ' passe' + (mine.s.a > 1 ? 's' : '') + ' décisive' + (mine.s.a > 1 ? 's' : ''), 25 * mine.s.a]);
  if (mine.s.pok) xp.push([mine.s.pok + ' passes réussies', Math.min(60, mine.s.pok * 3)]);
  if (mine.s.tk) xp.push([mine.s.tk + ' ballons récupérés', Math.min(50, mine.s.tk * 8)]);
  if (mine.role === 'gk' && mine.s.sv) xp.push([mine.s.sv + ' arrêts', Math.min(80, mine.s.sv * 10)]);
  if (mine.role === 'gk' && op === 0) xp.push(['Clean sheet', 40]);
  if (rows[0].i === myI) xp.push(['Homme du match', 50]);
  const gain = xp.reduce((a, x) => a + x[1], 0), before = level().lv;
  PROF.xp += gain; PROF.m++; PROF[res]++; PROF.g += mine.s.g; PROF.a += mine.s.a; saveProf();
  const after = level().lv;
  const un = [...TRICKS.map(x => ['Geste', x]), ...CELEBS.map(x => ['Célébration', x]), ...HAIRS.map(x => ['Coiffure', x]), ...SHOES.map(x => ['Chaussures', x]), ...ACCS.map(x => ['Accessoire', x])].filter(([, x]) => x.lv > before && x.lv <= after);
  $('enTitle').textContent = res === 'w' ? 'Victoire !' : res === 'd' ? 'Match nul' : 'Défaite';
  $('enLogoA').src = logoURL(M.teams[0], 112); $('enLogoB').src = logoURL(M.teams[1], 112);
  $('enSc').textContent = r.score[0] + ' - ' + r.score[1];
  const tp = r.poss[0] + r.poss[1] || 1;
  $('enPoss').textContent = M.teams[0].name + ' contre ' + M.teams[1].name;
  $('enXp').innerHTML = `<span class="lab">Expérience gagnée</span>${xp.map(([n, x]) => `<div class="xpl"><span>${esc(n)}</span><b>+${x}</b></div>`).join('')}<div class="xpl" style="border-top:1px solid var(--line);margin-top:4px;padding-top:6px"><b>Total</b><b style="color:var(--acc)">+${gain} XP</b></div>`
    + (after > before ? `<p style="color:var(--yel);font-weight:800;margin:10px 0 0">⬆ Niveau ${after} ! +${(after - before) * 3} points de caractéristiques à répartir (Mon joueur → Stats).</p>` : '')
    + (un.length ? `<p class="small" style="margin:6px 0 0">Débloqué : ${un.map(([k, x]) => esc(k + ' « ' + x.n + ' »')).join(', ')}</p>` : '');
  const best = rows[0], bp = best.p, bits = [];
  if (bp.s.g) bits.push(bp.s.g + ' but' + (bp.s.g > 1 ? 's' : '')); if (bp.s.a) bits.push(bp.s.a + ' passe' + (bp.s.a > 1 ? 's' : '') + ' D.'); if (bp.s.sv) bits.push(bp.s.sv + ' arrêt' + (bp.s.sv > 1 ? 's' : '')); if (bp.s.tk) bits.push(bp.s.tk + ' récup.'); if (!bits.length) bits.push(bp.s.pok + ' passes réussies');
  $('enMotm').innerHTML = `<span class="lab">Homme du match</span><div class="motm"><img src="${logoURL(M.teams[bp.team], 64)}" alt=""><div style="flex:1"><b>${esc(bp.name)}</b>${best.i === myI ? ' <span style="color:var(--acc)">(toi !)</span>' : ''}<small>${esc(ROLE_N[bp.role] || '')} · ${esc(M.teams[bp.team].name)} · ${bits.join(', ')}</small></div><span class="note">${best.n.toFixed(1)}</span></div>`;
  // Statistiques des deux équipes
  const sum = (t, f) => r.players.filter(p => p.team === t).reduce((a, p) => a + f(p.s), 0);
  const line = (lab, a, b, fa = a, fb = b) => { const t = (a + b) || 1; return `<div class="tsl"><b>${fa}</b><div><span>${lab}</span><i><u style="width:${(a / t * 100).toFixed(0)}%"></u></i></div><b>${fb}</b></div>`; };
  const pa = t => sum(t, s => s.pa), pk = t => sum(t, s => s.pok), pct = t => pa(t) ? Math.round(pk(t) / pa(t) * 100) : 0;
  $('enTeam').innerHTML = `<span class="lab">${esc(M.teams[0].tag)} · statistiques · ${esc(M.teams[1].tag)}</span>`
    + line('Possession', r.poss[0], r.poss[1], Math.round(r.poss[0] / tp * 100) + ' %', Math.round(r.poss[1] / tp * 100) + ' %')
    + line('Tirs', sum(0, s => s.sh), sum(1, s => s.sh)) + line('Passes réussies', pct(0), pct(1), pct(0) + ' %', pct(1) + ' %')
    + line('Ballons récupérés', sum(0, s => s.tk), sum(1, s => s.tk)) + line('Arrêts', sum(0, s => s.sv), sum(1, s => s.sv));
  $('enTable').innerHTML = '<tr><th>Joueur</th><th>Éq.</th><th>Note</th><th>Buts</th><th>P. D.</th><th>Tirs</th><th>Passes</th><th>Récup.</th><th>Arrêts</th></tr>' + rows.map(({ p, i, n }) => `<tr class="${i === myI ? 'me' : ''}"><td>${esc(p.name)}${p.human ? '' : ' 🤖'}</td><td>${esc(M.teams[p.team].tag)}</td><td><b>${n.toFixed(1)}</b></td><td>${p.s.g}</td><td>${p.s.a}</td><td>${p.s.sh}</td><td>${p.s.pok}/${p.s.pa}</td><td>${p.s.tk}</td><td>${p.s.sv}</td></tr>`).join('');
  $('enAgain').textContent = R ? (R.host ? 'Retour au salon' : 'Retour au salon') : 'Rejouer';
  $('enAgain').onclick = () => { SFX.click(); if (R) quitMatch(); else { disposeMatch(); startSolo(); } };
  $('enMenu').onclick = () => { SFX.click(); if (R) leaveRoom(); else { disposeMatch(); show('menu'); } };
  open('end'); $('hud').hidden = true;
}

/* ---------- Démarrage ---------- */
initAccount({
  state: () => ({ lv: level().lv, code: R ? R.code : '', where: M ? 'play' : R ? 'lobby' : 'menu' }),
  name: () => PROF.name, setName: n => { PROF.name = n; saveProf(); drawMenu(); },
  toast, join: c => { if (M || R) { toast('Quitte d\'abord ta partie en cours.'); return; } $('acct').hidden = true; joinRoom(c); }, sound: () => SFX.click()
});
show('menu');
$('load').hidden = true;
const salon = new URLSearchParams(location.search).get('salon');
if (salon) { $('code').value = NET.cleanCode(salon); $('menuErr').textContent = 'Invitation au salon ' + NET.cleanCode(salon) + ' : appuie sur « Rejoindre ».'; }
requestAnimationFrame(frame);
// Pour les tests automatiques
window.__five = { get M() { return M; }, dyn: () => dynK, startSolo, PROF, SET, fx: () => FX.state(), venue: () => stadium.venue, closeup: n => { dbgCam = n; }, showP: () => showP, renderer, rebuildShow };

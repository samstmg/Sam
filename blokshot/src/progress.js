// Défis du jour, récompense de connexion, succès, classement de la semaine et cartes de visite (cadre + titre).
// Tout est gardé dans le profil (PROF), donc sauvegardé avec le compte.

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
export const today = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
// Semaine (lundi → dimanche), ex. « 2026-W51 »
export function weekId(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return t.getUTCFullYear() + '-W' + pad(Math.ceil(((t - y0) / 864e5 + 1) / 7));
}
const dayNum = s => Math.round(Date.parse(s + 'T12:00:00Z') / 864e5);

/* ---------- Défis du jour ---------- */
// k : ce qui compte (kind = élimination avec cette famille d'arme)
const DAILY = [
  { id: 'shotgun', t: 'éliminations au fusil à pompe', n: 10, xp: 600, k: 'kind' },
  { id: 'sniper', t: 'éliminations au sniper', n: 6, xp: 600, k: 'kind' },
  { id: 'smg', t: 'éliminations à la mitraillette', n: 12, xp: 500, k: 'kind' },
  { id: 'rifle', t: "éliminations au fusil d'assaut", n: 15, xp: 500, k: 'kind' },
  { id: 'lmg', t: 'éliminations à la mitrailleuse', n: 10, xp: 500, k: 'kind' },
  { id: 'pistol', t: 'éliminations au pistolet ou au revolver', n: 6, xp: 600, k: 'kind' },
  { id: 'knife', t: 'éliminations au couteau', n: 3, xp: 700, k: 'kind' },
  { id: 'heads', t: 'tirs à la tête mortels', n: 8, xp: 600, k: 'heads' },
  { id: 'kills', t: 'éliminations', n: 25, xp: 500, k: 'kills' },
  { id: 'games', t: 'parties jouées', n: 3, xp: 400, k: 'games' },
  { id: 'wins', t: 'victoires', n: 2, xp: 700, k: 'wins' },
  { id: 'streak', t: "série de 5 éliminations sans mourir", n: 1, xp: 700, k: 'streak' },
  { id: 'gamekills', t: 'partie avec 12 éliminations ou plus', n: 1, xp: 700, k: 'gamekills' },
  { id: 'gun', t: 'partie de Course aux armes', n: 1, xp: 400, k: 'mode' },
  { id: 'snipe', t: 'partie en mode Snipers', n: 1, xp: 400, k: 'mode' },
  { id: 'long', t: 'éliminations à plus de 40 m', n: 3, xp: 600, k: 'long' }
];
const DAILY_N = 3;
function rng(seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function pickDaily(day) {
  const r = rng('blokshot-' + day), pool = DAILY.slice(), out = [];
  while (out.length < DAILY_N) { const i = Math.floor(r() * pool.length); const d = pool.splice(i, 1)[0]; if (d.k === 'mode' && out.some(o => o.k === 'mode')) continue; out.push(d); }
  return out;
}

/* ---------- Succès ---------- */
// v(S) : valeur actuelle ; n : objectif ; ti / fr : titre ou cadre débloqué
export const ACH = [
  { id: 'k1', name: 'Premier sang', d: 'Fais ta première élimination', v: S => S.kills, n: 1, xp: 200 },
  { id: 'k100', name: 'Centurion', d: '100 éliminations', v: S => S.kills, n: 100, xp: 1000 },
  { id: 'k500', name: 'Vétéran du front', d: '500 éliminations', v: S => S.kills, n: 500, xp: 2500, ti: 'veteran' },
  { id: 'k2000', name: 'Machine de guerre', d: '2 000 éliminations', v: S => S.kills, n: 2000, xp: 6000, ti: 'machine', fr: 'flammes' },
  { id: 'h50', name: 'Bonne visée', d: '50 tirs à la tête mortels', v: S => S.heads, n: 50, xp: 1000 },
  { id: 'h500', name: "Tireur d'élite", d: '500 tirs à la tête mortels', v: S => S.heads, n: 500, xp: 4000, ti: 'elite' },
  { id: 'hrow5', name: 'Œil de lynx', d: "5 tirs à la tête d'affilée (sans autre élimination entre)", v: S => S.hrow, n: 5, xp: 2000, ti: 'lynx' },
  { id: 's5', name: 'Inarrêtable', d: 'Série de 5 éliminations sans mourir', v: S => S.best, n: 5, xp: 800 },
  { id: 's10', name: 'Légendaire', d: 'Série de 10 éliminations sans mourir', v: S => S.best, n: 10, xp: 2500, ti: 'legendaire' },
  { id: 'w1', name: 'Première victoire', d: 'Gagne une partie', v: S => S.wins, n: 1, xp: 300 },
  { id: 'w25', name: 'Champion', d: '25 victoires', v: S => S.wins, n: 25, xp: 3000, ti: 'champion', fr: 'royal' },
  { id: 'g10', name: 'Habitué', d: 'Joue 10 parties', v: S => S.games, n: 10, xp: 500 },
  { id: 'g100', name: 'Accro', d: 'Joue 100 parties', v: S => S.games, n: 100, xp: 4000, ti: 'accro' },
  { id: 'knife10', name: 'Ninja', d: '10 éliminations au couteau', v: S => S.c.knife || 0, n: 10, xp: 1500, ti: 'ninja' },
  { id: 'shot100', name: 'Coup de vent', d: '100 éliminations au fusil à pompe', v: S => S.c.shotgun || 0, n: 100, xp: 2000, ti: 'tempete' },
  { id: 'snip100', name: 'Chasseur', d: '100 éliminations au sniper', v: S => S.c.sniper || 0, n: 100, xp: 2000, ti: 'chasseur' },
  { id: 'long5', name: 'Longue portée', d: '5 éliminations à plus de 60 m', v: S => S.c.long60 || 0, n: 5, xp: 1500, ti: 'portee' },
  { id: 'flaw', name: 'Intouchable', d: 'Gagne une partie sans mourir (5 éliminations au moins)', v: S => S.c.flaw || 0, n: 1, xp: 2500, ti: 'intouchable' },
  { id: 'gunwin', name: "Maître d'armes", d: 'Gagne une Course aux armes', v: S => S.c.gunwin || 0, n: 1, xp: 1500, ti: 'maitre' },
  { id: 'dly10', name: 'Assidu', d: 'Réussis 10 défis du jour', v: S => S.c.daily || 0, n: 10, xp: 2000, ti: 'assidu', fr: 'emeraude' },
  { id: 'login7', name: 'Fidèle', d: 'Viens jouer 7 jours de suite', v: S => S.c.loginBest || 0, n: 7, xp: 2000, ti: 'fidele', fr: 'arcenciel' },
  { id: 'lvl50', name: 'Légende vivante', d: 'Atteins le niveau 50', v: S => S.lvl, n: 50, xp: 5000, ti: 'legende' }
];

/* ---------- Cartes de visite ---------- */
// Titres : par niveau, ou gagnés avec un succès
export const TITLES = [
  { id: 'recrue', name: 'Recrue', lvl: 1 }, { id: 'soldat', name: 'Soldat', lvl: 5 }, { id: 'caporal', name: 'Caporal', lvl: 15 },
  { id: 'sergent', name: 'Sergent', lvl: 25 }, { id: 'lieutenant', name: 'Lieutenant', lvl: 40 }, { id: 'capitaine', name: 'Capitaine', lvl: 60 },
  { id: 'commandant', name: 'Commandant', lvl: 80 }, { id: 'general', name: 'Général', lvl: 100 },
  ...ACH.filter(a => a.ti).map(a => ({ id: a.ti, name: { veteran: 'Vétéran', machine: 'Machine de guerre', elite: "Tireur d'élite", lynx: 'Œil de lynx', legendaire: 'Légendaire', champion: 'Champion', accro: 'Accro', ninja: 'Ninja', tempete: 'Tempête', chasseur: 'Chasseur', portee: 'Longue portée', intouchable: 'Intouchable', maitre: "Maître d'armes", assidu: 'Assidu', fidele: 'Fidèle', legende: 'Légende' }[a.ti], ach: a.id }))
];
export const FRAMES = [
  { id: 'aucun', name: 'Aucun', lvl: 1 }, { id: 'bronze', name: 'Bronze', lvl: 5 }, { id: 'argent', name: 'Argent', lvl: 15 },
  { id: 'or', name: 'Or', lvl: 30 }, { id: 'diamant', name: 'Diamant', lvl: 50 }, { id: 'neon', name: 'Néon', lvl: 75 },
  { id: 'flammes', name: 'Flammes', ach: 'k2000' }, { id: 'royal', name: 'Royal', ach: 'w25' }, { id: 'emeraude', name: 'Émeraude', ach: 'dly10' }, { id: 'arcenciel', name: 'Arc-en-ciel', ach: 'login7' }
];
const T_BY = Object.fromEntries(TITLES.map(t => [t.id, t])), F_BY = Object.fromEntries(FRAMES.map(f => [f.id, f]));
export function parseCard(s) { const [f, t] = String(s || '').split('|'); return { f: F_BY[f] ? f : 'aucun', t: T_BY[t] ? t : '' }; }
export const cardStr = c => (F_BY[c.f] ? c.f : 'aucun') + '|' + (T_BY[c.t] ? c.t : '');
// Pseudo avec son cadre, et le titre à côté
export function cardHtml(name, card, extra = '') {
  const c = parseCard(card), t = c.t ? T_BY[c.t].name : '';
  return `<span class="cname cf-${c.f}${extra ? ' ' + extra : ''}">${esc(name)}</span>${t ? `<span class="ctitle">${esc(t)}</span>` : ''}`;
}

/* ---------- État ---------- */
let P = null, save = () => { }, lvlOf = () => 1, notify = () => { };
export function initProgress(prof, o) {
  P = prof; save = o.save; lvlOf = o.lvl; notify = o.notify;
  P.c = P.c || {}; P.ach = P.ach || {};
  if (!P.card) P.card = 'aucun|recrue';
}
const stats = () => ({ kills: P.kills || 0, heads: P.heads || 0, wins: P.wins || 0, games: P.games || 0, best: P.best || 0, hrow: P.c.hrowBest || 0, lvl: lvlOf(), c: P.c });
// Défis du jour (créés le premier jour où on les regarde)
export function dailies() {
  const d = today();
  if (!P.dly || P.dly.d !== d) P.dly = { d, p: {}, ok: {} };
  return pickDaily(d).map(x => ({ id: x.id, text: (x.n > 1 ? x.n + ' ' : '') + (x.n > 1 ? x.t : x.t.charAt(0).toUpperCase() + x.t.slice(1)), n: x.n, xp: x.xp, prog: Math.min(x.n, P.dly.p[x.id] || 0), done: !!P.dly.ok[x.id] }));
}
function bumpDaily(key, sub, by = 1) {
  const list = dailies(), out = [];
  for (const x of pickDaily(P.dly.d)) {
    if (x.k !== key || (sub != null && x.id !== sub && (key === 'kind' || key === 'mode'))) continue;
    if (P.dly.ok[x.id]) continue;
    P.dly.p[x.id] = (P.dly.p[x.id] || 0) + by;
    if (P.dly.p[x.id] >= x.n) { P.dly.ok[x.id] = 1; P.c.daily = (P.c.daily || 0) + 1; P.xp += x.xp; out.push({ type: 'daily', name: list.find(l => l.id === x.id).text, xp: x.xp }); }
  }
  return out;
}
// Nouveaux succès (avec leur XP)
export function checkAch() {
  const S = stats(), out = [];
  for (const a of ACH) if (!P.ach[a.id] && a.v(S) >= a.n) { P.ach[a.id] = Date.now(); P.xp += a.xp; out.push({ type: 'ach', name: a.name, xp: a.xp, ti: a.ti && T_BY[a.ti].name, fr: a.fr && F_BY[a.fr].name }); }
  return out;
}
const done = list => { const all = list.concat(checkAch()); if (all.length) { save(); for (const x of all) notify(x); } else save(); return all; };

// Élimination faite par moi : kind = famille d'arme, dist en mètres
export function onKill({ kind, head, dist, gameKills }) {
  if (!P) return [];
  const fam = kind === 'revolver' ? 'pistol' : kind;
  P.c[fam] = (P.c[fam] || 0) + 1;
  if (dist > 60) P.c.long60 = (P.c.long60 || 0) + 1;
  P.c.hrow = head ? (P.c.hrow || 0) + 1 : 0; P.c.hrowBest = Math.max(P.c.hrowBest || 0, P.c.hrow);
  const w = weekId(); if (!P.wk || P.wk.w !== w) P.wk = { w, k: 0 }; P.wk.k++;
  // Le compteur général (P.kills, P.heads…) est mis à jour en fin de partie ; ici on suit le défi
  const out = [...bumpDaily('kind', fam), ...bumpDaily('kills'), ...(head ? bumpDaily('heads') : []), ...(dist > 40 ? bumpDaily('long') : [])];
  if (gameKills === 12) out.push(...bumpDaily('gamekills'));
  return done(out);
}
export function onStreak(n) { return n === 5 ? done(bumpDaily('streak')) : []; }
export function onDeath() { if (P) P.c.hrow = 0; }
export function onGameEnd({ won, kills, deaths, mode }) {
  if (!P) return [];
  if (won && deaths === 0 && kills >= 5) P.c.flaw = (P.c.flaw || 0) + 1;
  if (won && mode === 'gun') P.c.gunwin = (P.c.gunwin || 0) + 1;
  return done([...bumpDaily('games'), ...(won ? bumpDaily('wins') : []), ...bumpDaily('mode', mode)]);
}

/* ---------- Récompense de connexion ---------- */
export const LOGIN_XP = [200, 300, 400, 500, 600, 800, 1500];
// Une fois par jour : renvoie { day, xp } ou null
export function loginReward() {
  if (!P) return null;
  const d = today(), L = P.lg || {};
  if (L.d === d) return null;
  const streak = L.d && dayNum(d) - dayNum(L.d) === 1 ? (L.s || 0) + 1 : 1, xp = LOGIN_XP[(streak - 1) % 7];
  P.lg = { d, s: streak }; P.c.loginBest = Math.max(P.c.loginBest || 0, streak); P.xp += xp;
  const more = checkAch(); save(); setTimeout(() => more.forEach(notify), 2500);
  return { day: streak, xp };
}

/* ---------- Déblocages ---------- */
export const titleOk = t => t.lvl ? lvlOf() >= t.lvl : !!P.ach[t.ach];
export const frameOk = f => f.lvl ? lvlOf() >= f.lvl : !!P.ach[f.ach];
export const weekKills = () => (P && P.wk && P.wk.w === weekId() ? P.wk.k : 0);
export const achProgress = a => Math.min(a.n, a.v(stats()));

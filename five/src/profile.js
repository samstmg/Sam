// Profil du joueur (gardé sur l'appareil, et en ligne avec un compte) et réglages.
import { STATS, STAT_BASE, STAT_MAX, POINTS_PER_LEVEL, levelOf, defaultAp, defaultTeam, TRICKS, CELEBS } from './data.js';

export const ld = (k, d) => { try { const v = localStorage.getItem('five-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
export const sv = (k, v) => { try { localStorage.setItem('five-' + k, JSON.stringify(v)); } catch (e) { } if (k === 'prof') dispatchEvent(new Event('five-save')); };

const START_POINTS = 6; // points à répartir dès la création du joueur
function fresh() {
  const st = {}; for (const [k] of STATS) st[k] = STAT_BASE;
  return { name: 'Joueur' + Math.floor(100 + Math.random() * 900), ap: defaultAp(), team: defaultTeam(), xp: 0, st, celeb: 'bras', role: 'pt', ctrlTeam: true, m: 0, w: 0, d: 0, g: 0, a: 0 };
}
export const PROF = Object.assign(fresh(), ld('prof', {}));
for (const [k] of STATS) if (typeof PROF.st[k] !== 'number') PROF.st[k] = STAT_BASE;
PROF.ap = Object.assign(defaultAp(), PROF.ap); PROF.team = Object.assign(defaultTeam(), PROF.team);
export const saveProf = () => sv('prof', PROF);
export const level = () => levelOf(PROF.xp);
export function freePoints() {
  const total = START_POINTS + (level().lv - 1) * POINTS_PER_LEVEL;
  let spent = 0; for (const [k] of STATS) spent += PROF.st[k] - STAT_BASE;
  return total - spent;
}
export const ovr = st => Math.round(STATS.reduce((a, [k]) => a + st[k], 0) / STATS.length);
export const unlockedTricks = () => TRICKS.filter(t => t.lv <= level().lv).map(t => t.id);
export const celebOk = id => (CELEBS.find(c => c.id === id) || { lv: 99 }).lv <= level().lv;
export { STAT_MAX };

export const TOUCH = matchMedia('(pointer:coarse)').matches && 'ontouchstart' in window;
export const QUALITY = {
  low: { n: 'Basse', pr: 0.8, shadow: 0, aniso: 1, crowd: 120 },
  med: { n: 'Moyenne', pr: 1.25, shadow: 1024, aniso: 4, crowd: 220 },
  high: { n: 'Haute', pr: 1.75, shadow: 2048, aniso: 8, crowd: 340 }
};
export const SET = Object.assign({ vol: 0.7, quality: TOUCH ? 'med' : 'high', cam: 'tv', diff: 1, dur: 1, hints: true, venue: 'city', trDef: false, zoom: 'normal', rumble: true, btn: 'normal', btnOp: 0.6 }, ld('set', {}));
if (!QUALITY[SET.quality]) SET.quality = 'med';
export const saveSet = () => sv('set', SET);

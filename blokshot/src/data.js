// Blokshot : armes, modes et cartes.

// Taille des personnages (dessin et zone touchable). 1 = taille d'origine.
export const PSCALE = 1.25;

// Armes. dmg = dégâts par balle, head = multiplicateur tête, rate = secondes entre deux tirs,
// spread = dispersion (radians) à l'arrêt, move = dispersion ajoutée en mouvement,
// range = portée (m), ads = grossissement quand on vise.
export const WEAPONS = {
  pistol: { id: 'pistol', name: 'P-9', type: 'Pistolet', slot: 2, dmg: 26, head: 2, rate: 0.15, mag: 12, reload: 1.0, spread: 0.005, move: 0.01, range: 150, ads: 1.3, auto: false, recoil: 0.022, speed: 1.0, sound: [1400, 0.09] },
  smg: { id: 'smg', name: 'Vipère', type: 'Mitraillette', slot: 1, dmg: 17, head: 1.6, rate: 0.068, mag: 32, reload: 1.3, spread: 0.013, move: 0.012, range: 130, ads: 1.35, auto: true, recoil: 0.011, speed: 1.06, sound: [1900, 0.06] },
  rifle: { id: 'rifle', name: 'Faucon', type: "Fusil d'assaut", slot: 1, dmg: 25, head: 1.8, rate: 0.1, mag: 30, reload: 1.6, spread: 0.005, move: 0.015, range: 200, ads: 1.6, auto: true, recoil: 0.015, speed: 0.97, sound: [900, 0.09] },
  shotgun: { id: 'shotgun', name: 'Bourrasque', type: 'Fusil à pompe', slot: 1, dmg: 13, pellets: 9, head: 1.4, rate: 0.7, mag: 6, reload: 1.8, spread: 0.06, move: 0.01, range: 45, ads: 1.2, auto: false, recoil: 0.07, speed: 1.0, sound: [500, 0.16] },
  sniper: { id: 'sniper', name: 'Longue-Vue', type: 'Sniper', slot: 1, dmg: 90, head: 2.5, rate: 0.95, mag: 5, reload: 2.1, spread: 0.0, hip: 0.03, move: 0.04, range: 320, ads: 4, auto: false, recoil: 0.09, speed: 0.92, zoom: true, sound: [300, 0.22] },
  revolver: { id: 'revolver', name: 'Tonnerre', type: 'Revolver', slot: 2, dmg: 48, head: 2, rate: 0.42, mag: 6, reload: 1.8, spread: 0.004, move: 0.015, range: 170, ads: 1.4, auto: false, recoil: 0.06, speed: 1.0, sound: [600, 0.14] },
  lmg: { id: 'lmg', name: 'Mastodonte', type: 'Mitrailleuse', slot: 1, dmg: 22, head: 1.5, rate: 0.085, mag: 60, reload: 2.6, spread: 0.011, move: 0.02, range: 200, ads: 1.5, auto: true, recoil: 0.012, speed: 0.85, sound: [700, 0.1] },
  knife: { id: 'knife', name: 'Lame', type: 'Couteau', slot: 3, dmg: 55, head: 1, rate: 0.45, mag: Infinity, reload: 0, spread: 0, move: 0, range: 2.4, auto: true, recoil: 0, speed: 1.12, melee: true, sound: [0, 0] },
  // ---- Armes ajoutées : base = modèle de départ, look = variantes (s échelle, sup silencieux, scope lunette, drum tambour, ext chargeur long, poly couleur des pièces), lvl = niveau pour la débloquer.
  moineau: { id: 'moineau', base: 'pistol', lvl: 2, name: 'Moineau', type: 'Pistolet compact', slot: 2, dmg: 21, head: 2, rate: 0.11, mag: 15, reload: 0.9, spread: 0.007, move: 0.008, range: 120, ads: 1.25, auto: false, recoil: 0.016, speed: 1.04, sound: [1600, 0.08], look: { s: [0.85, 0.85, 0.85], poly: 0x3a3f4a } },
  aigle: { id: 'aigle', base: 'pistol', lvl: 4, name: 'Aigle', type: 'Pistolet lourd', slot: 2, dmg: 50, head: 2, rate: 0.34, mag: 7, reload: 1.4, spread: 0.006, move: 0.018, range: 170, ads: 1.4, auto: false, recoil: 0.05, speed: 1.0, sound: [700, 0.13], look: { s: [1.15, 1.15, 1.25], poly: 0x5a5f66 } },
  frelon: { id: 'frelon', base: 'pistol', lvl: 8, name: 'Frelon', type: 'Pistolet automatique', slot: 2, dmg: 15, head: 1.5, rate: 0.06, mag: 20, reload: 1.2, spread: 0.014, move: 0.012, range: 110, ads: 1.25, auto: true, recoil: 0.012, speed: 1.02, sound: [1700, 0.06], look: { ext: 1, poly: 0x4a3a22 } },
  ombre: { id: 'ombre', base: 'pistol', lvl: 11, name: 'Ombre', type: 'Pistolet silencieux', slot: 2, dmg: 24, head: 2, rate: 0.16, mag: 12, reload: 1.0, spread: 0.005, move: 0.01, range: 140, ads: 1.3, auto: false, recoil: 0.018, speed: 1.0, sound: [2600, 0.04], look: { sup: 1, poly: 0x15161a } },
  colosse: { id: 'colosse', base: 'revolver', lvl: 14, name: 'Colosse', type: 'Magnum', slot: 2, dmg: 70, head: 2, rate: 0.7, mag: 5, reload: 2.1, spread: 0.003, move: 0.02, range: 220, ads: 1.6, auto: false, recoil: 0.09, speed: 0.98, sound: [420, 0.18], look: { s: [1.1, 1.1, 1.35] } },
  guepe: { id: 'guepe', base: 'smg', lvl: 3, name: 'Guêpe', type: 'Mitraillette', slot: 1, dmg: 14, head: 1.5, rate: 0.055, mag: 40, reload: 1.4, spread: 0.016, move: 0.012, range: 110, ads: 1.3, auto: true, recoil: 0.01, speed: 1.08, sound: [2100, 0.05], look: { s: [0.9, 1, 0.9], ext: 1, poly: 0x5a4a1a } },
  cobra: { id: 'cobra', base: 'smg', lvl: 6, name: 'Cobra', type: 'Mitraillette', slot: 1, dmg: 21, head: 1.6, rate: 0.085, mag: 30, reload: 1.4, spread: 0.011, move: 0.012, range: 145, ads: 1.4, auto: true, recoil: 0.012, speed: 1.05, sound: [1500, 0.07], look: { s: [1, 1, 1.1], poly: 0x3b4a2c } },
  scorpion: { id: 'scorpion', base: 'smg', lvl: 12, name: 'Scorpion', type: 'Mitraillette silencieuse', slot: 1, dmg: 16, head: 1.6, rate: 0.065, mag: 30, reload: 1.3, spread: 0.012, move: 0.01, range: 120, ads: 1.35, auto: true, recoil: 0.009, speed: 1.08, sound: [2600, 0.04], look: { s: [0.95, 0.95, 0.85], sup: 1, poly: 0x2a2030 } },
  tempete: { id: 'tempete', base: 'smg', lvl: 17, name: 'Tempête', type: 'Mitraillette à tambour', slot: 1, dmg: 17, head: 1.5, rate: 0.07, mag: 50, reload: 2.0, spread: 0.014, move: 0.012, range: 125, ads: 1.35, auto: true, recoil: 0.011, speed: 1.02, sound: [1800, 0.06], look: { drum: 1, poly: 0x40302a } },
  loup: { id: 'loup', base: 'rifle', lvl: 3, name: 'Loup', type: "Fusil d'assaut", slot: 1, dmg: 30, head: 1.8, rate: 0.12, mag: 30, reload: 1.7, spread: 0.005, move: 0.016, range: 210, ads: 1.6, auto: true, recoil: 0.018, speed: 0.96, sound: [800, 0.1], look: { poly: 0x5a4632 } },
  chacal: { id: 'chacal', base: 'rifle', lvl: 7, name: 'Chacal', type: "Fusil d'assaut", slot: 1, dmg: 22, head: 1.8, rate: 0.085, mag: 35, reload: 1.6, spread: 0.006, move: 0.015, range: 180, ads: 1.5, auto: true, recoil: 0.013, speed: 0.99, sound: [1000, 0.08], look: { s: [1, 1, 0.92], ext: 1, poly: 0x2e3a48 } },
  tigre: { id: 'tigre', base: 'rifle', lvl: 10, name: 'Tigre', type: 'Fusil compact', slot: 1, dmg: 27, head: 1.8, rate: 0.095, mag: 30, reload: 1.5, spread: 0.006, move: 0.013, range: 190, ads: 1.5, auto: true, recoil: 0.015, speed: 1.0, sound: [950, 0.085], look: { s: [1, 1, 0.82], poly: 0x6a4a1e } },
  vautour: { id: 'vautour', base: 'rifle', lvl: 15, name: 'Vautour', type: 'Fusil de combat', slot: 1, dmg: 34, head: 1.9, rate: 0.14, mag: 20, reload: 1.9, spread: 0.004, move: 0.02, range: 240, ads: 2.2, auto: true, recoil: 0.02, speed: 0.94, sound: [750, 0.11], look: { s: [1, 1, 1.08], scope: 1, poly: 0x3a3a30 } },
  dragon: { id: 'dragon', base: 'rifle', lvl: 19, name: 'Dragon', type: 'Fusil de précision', slot: 1, dmg: 48, head: 2, rate: 0.24, mag: 15, reload: 2.0, spread: 0.002, move: 0.025, range: 280, ads: 2.6, auto: false, recoil: 0.04, speed: 0.93, sound: [500, 0.15], look: { s: [1, 1, 1.15], scope: 1, poly: 0x6a1e1e } },
  canon: { id: 'canon', base: 'shotgun', lvl: 5, name: 'Canon', type: 'Double canon', slot: 1, dmg: 15, pellets: 10, head: 1.4, rate: 0.3, mag: 2, reload: 1.6, spread: 0.075, move: 0.01, range: 35, ads: 1.15, auto: false, recoil: 0.09, speed: 1.0, sound: [420, 0.2], semi: 1, look: { s: [1.05, 1.05, 0.85] } },
  ouragan: { id: 'ouragan', base: 'shotgun', lvl: 9, name: 'Ouragan', type: 'Pompe automatique', slot: 1, dmg: 10, pellets: 8, head: 1.3, rate: 0.26, mag: 10, reload: 2.4, spread: 0.07, move: 0.012, range: 35, ads: 1.15, auto: true, recoil: 0.05, speed: 0.98, sound: [560, 0.14], look: { drum: 1, poly: 0x2a2a2a } },
  tornade: { id: 'tornade', base: 'shotgun', lvl: 13, name: 'Tornade', type: 'Pompe longue portée', slot: 1, dmg: 18, pellets: 6, head: 1.4, rate: 0.8, mag: 7, reload: 2.0, spread: 0.035, move: 0.01, range: 65, ads: 1.3, auto: false, recoil: 0.075, speed: 0.96, sound: [460, 0.17], look: { s: [1, 1, 1.15] } },
  eclair: { id: 'eclair', base: 'sniper', lvl: 8, name: 'Éclair', type: 'Sniper léger', slot: 1, dmg: 72, head: 2.4, rate: 0.75, mag: 6, reload: 1.8, spread: 0.0, hip: 0.022, move: 0.03, range: 280, ads: 3, auto: false, recoil: 0.08, speed: 0.98, zoom: true, sound: [340, 0.2], look: { s: [0.95, 0.95, 0.9], poly: 0x2f3a2a } },
  faucheuse: { id: 'faucheuse', base: 'sniper', lvl: 12, name: 'Faucheuse', type: 'Sniper semi-auto', slot: 1, dmg: 62, head: 2.2, rate: 0.38, mag: 8, reload: 2.2, spread: 0.0, hip: 0.035, move: 0.04, range: 300, ads: 3.5, auto: false, recoil: 0.07, speed: 0.92, zoom: true, semi: 1, sound: [380, 0.18], look: { ext: 1, poly: 0x2a2f38 } },
  harpon: { id: 'harpon', base: 'sniper', lvl: 16, name: 'Harpon', type: 'Sniper lourd', slot: 1, dmg: 130, head: 2.5, rate: 1.4, mag: 4, reload: 2.6, spread: 0.0, hip: 0.04, move: 0.05, range: 360, ads: 4.5, auto: false, recoil: 0.12, speed: 0.86, zoom: true, sound: [220, 0.28], look: { s: [1.1, 1.1, 1.15], poly: 0x1a1a1a } },
  rhino: { id: 'rhino', base: 'lmg', lvl: 11, name: 'Rhino', type: 'Mitrailleuse lourde', slot: 1, dmg: 27, head: 1.5, rate: 0.1, mag: 80, reload: 3.0, spread: 0.012, move: 0.022, range: 210, ads: 1.5, auto: true, recoil: 0.014, speed: 0.8, sound: [620, 0.12], look: { s: [1.05, 1.05, 1.05], poly: 0x4a4030 } },
  bison: { id: 'bison', base: 'lmg', lvl: 18, name: 'Bison', type: 'Mitrailleuse rapide', slot: 1, dmg: 18, head: 1.5, rate: 0.065, mag: 100, reload: 2.8, spread: 0.013, move: 0.02, range: 190, ads: 1.5, auto: true, recoil: 0.011, speed: 0.84, sound: [820, 0.08], look: { drum: 1, poly: 0x2a3440 } },
  // Pas une arme en main : sert au fil des éliminations.
  nade: { id: 'nade', name: 'Grenade', type: 'Grenade', slot: 0, dmg: 0, head: 1, rate: 0, mag: 0, reload: 0, spread: 0, move: 0, range: 0, auto: false, recoil: 0, speed: 1, thrown: true, sound: [0, 0] }
};
// Grenade : dégâts au centre, rayon, délai avant l'explosion, vitesse de lancer, nombre par vie.
export const NADE = { dmg: 110, radius: 6.5, fuse: 1.7, speed: 17, perLife: 2, modes: ['ffa', 'tdm', 'chrono'] };
// Séries d'éliminations sans mourir : message et récompense.
export const STREAKS = { 3: { name: 'Triplé !', nade: 1 }, 5: { name: 'Inarrêtable !', nade: 1, heal: true }, 8: { name: 'Légendaire !', nade: 2, heal: true }, 12: { name: 'Divin !', nade: 2, heal: true } };
// Famille d'une arme (modèle et animations de départ).
export const kindOf = id => (WEAPONS[id] && WEAPONS[id].base) || id;
export const PRIMARIES = Object.values(WEAPONS).filter(w => w.slot === 1).map(w => w.id);
export const SECONDARIES = Object.values(WEAPONS).filter(w => w.slot === 2).map(w => w.id);
// Catégories du choix d'arme principale.
export const PRIM_CATS = [['rifle', "Fusils d'assaut"], ['smg', 'Mitraillettes'], ['shotgun', 'Pompes'], ['sniper', 'Snipers'], ['lmg', 'Mitrailleuses']];
export const wLvl = id => (WEAPONS[id] && WEAPONS[id].lvl) || 1;

/* ---------- Progression ----------
   XP gagnée en partie ; chaque niveau demande un peu plus que le précédent. */
export const XP = { kill: 100, head: 50, streak: 50, game: 100, win: 300 };
export const xpNeed = l => 400 + 100 * l;
export function levelOf(xp) { let l = 1; while (xp >= xpNeed(l)) { xp -= xpNeed(l); l++; } return { lvl: l, into: xp, need: xpNeed(l) }; }
// Tenues (couleur du haut, du pantalon, du bandeau). En équipe, le haut prend la couleur de l'équipe.
export const SKINS = [
  { id: 'recrue', name: 'Recrue', lvl: 1, shirt: 0x8e6bd8, pants: 0x2b2f3a, band: 0x8e6bd8, hat: 'band' },
  { id: 'citron', name: 'Citron', lvl: 2, shirt: 0xd8cf3b, pants: 0x3a3a2b, band: 0x5a8f29, hat: 'cap', vest: 0x4a5a2a },
  { id: 'menthe', name: 'Menthe', lvl: 3, shirt: 0x3bc9a0, pants: 0x234a40, band: 0xffffff, hat: 'beanie', vest: 0x2a4a44 },
  { id: 'corail', name: 'Corail', lvl: 5, shirt: 0xff7a5c, pants: 0x34303a, band: 0xffd27a, hat: 'capBack', vest: 0x4a3a3a },
  { id: 'nuit', name: 'Nuit', lvl: 7, shirt: 0x1d2333, pants: 0x12151e, band: 0x1a1d26, hat: 'mask', vest: 0x2a3048 },
  { id: 'treillis', name: 'Treillis', lvl: 10, shirt: 0x5f6b45, pants: 0x3e4630, band: 0x4f5a38, hat: 'helmet', vest: 0x3e4630 },
  { id: 'neige', name: 'Neige', lvl: 13, shirt: 0xeeeeea, pants: 0xb9c3cc, band: 0x5aa9e6, hat: 'beanie', vest: 0xc9d2da },
  { id: 'lave', name: 'Lave', lvl: 16, shirt: 0xff4d1a, pants: 0x2a1410, band: 0xffc23b, hat: 'headset', vest: 0x2a1a16 },
  { id: 'or', name: 'Or', lvl: 20, shirt: 0xe0b23a, pants: 0x8a6a1a, band: 0xfff2b0, hat: 'crown', vest: 0x6a5020 },
  { id: 'commando', name: 'Commando', lvl: 22, shirt: 0x4a5a3a, pants: 0x2e3826, band: 0x8a1c1c, hat: 'beret', vest: 0x2e3826 },
  { id: 'diamant', name: 'Diamant', lvl: 25, shirt: 0x7fe6ff, pants: 0x2f6f8a, band: 0xe8f8ff, hat: 'visor', vest: 0x2f6f8a },
  { id: 'agent', name: 'Agent', lvl: 30, shirt: 0x17191f, pants: 0x101114, band: 0xffffff, hat: 'shades', vest: 0x23262e }
];
// Camouflages d'arme (couleur du corps de l'arme).
export const CAMOS = [
  { id: 'acier', name: 'Acier', lvl: 1, color: 0x23262b },
  { id: 'sable', name: 'Sable', lvl: 4, color: 0xb89b6a },
  { id: 'foret', name: 'Forêt', lvl: 6, color: 0x4a5e3a },
  { id: 'glace', name: 'Glace', lvl: 9, color: 0x9fd4ff },
  { id: 'rose', name: 'Bonbon', lvl: 12, color: 0xe58fb5 },
  { id: 'rouge', name: 'Rubis', lvl: 15, color: 0xb8322b },
  { id: 'or', name: 'Or', lvl: 18, color: 0xd9a92a },
  { id: 'diamant', name: 'Diamant', lvl: 24, color: 0x7fe6ff }
];
export const skinOf = id => SKINS.find(s => s.id === id) || SKINS[0];
export const camoOf = id => CAMOS.find(s => s.id === id) || CAMOS[0];

export const MODES = {
  ffa: { id: 'ffa', name: 'Chacun pour soi', desc: 'Tout le monde contre tout le monde. Premier à 25 éliminations.', limit: 25, time: 360, teams: false },
  tdm: { id: 'tdm', name: 'Équipes', desc: 'Rouges contre Bleus. Première équipe à 40 éliminations.', limit: 40, time: 480, teams: true },
  gun: { id: 'gun', name: 'Course aux armes', desc: 'Chaque élimination te donne une nouvelle arme. Le premier qui gagne au couteau remporte la partie.', limit: 0, time: 480, teams: false },
  chrono: { id: 'chrono', name: 'Chrono 10 min', desc: 'Tu as 10 minutes pour éliminer le plus de joueurs possible. Pas de limite : le meilleur total gagne.', limit: 0, time: 600, teams: false },
  snipe: { id: 'snipe', name: 'Snipers', desc: 'Sniper et couteau seulement. Une balle suffit.', limit: 20, time: 360, teams: false }
};
// Course aux armes : arme par niveau, et éliminations pour passer au suivant.
export const GUN_LADDER = ['pistol', 'revolver', 'smg', 'shotgun', 'lmg', 'rifle', 'sniper', 'knife'];
export const GUN_KILLS = 2;

/* ---------- Cartes ----------
   Une boîte : [cx, y0, cz, sx, sy, sz, matériau] (centre en x/z, bas en y). */
function mirror4(list, b) {
  const [x, y, z, sx, sy, sz, m] = b;
  const seen = new Set();
  for (const [a, c] of [[x, z], [-x, z], [x, -z], [-x, -z]]) {
    const k = a + ',' + c; if (seen.has(k)) continue; seen.add(k);
    list.push([a, y, c, sx, sy, sz, m]);
  }
}
function mirrorZ(list, b) { list.push(b); if (b[2] !== 0) list.push([b[0], b[1], -b[2], b[3], b[4], b[5], b[6]]); }
// Escalier plein qui descend depuis un bord (x0,z0) dans la direction (dx,dz).
function stairs(list, x0, z0, dx, dz, width, n, m, y0 = 0, h = 0.5, d = 0.6) {
  for (let k = 0; k < n; k++) {
    const along = (k + 0.5) * d, hh = (n - k) * h;
    const cx = x0 + dx * along, cz = z0 + dz * along;
    list.push([cx, y0, cz, dx ? d : width, hh, dz ? d : width, m]);
  }
}
function walls(list, sx, sz, h, m, floor = 'floor') {
  list.push([0, -1, 0, sx + 2, 1, sz + 2, floor]);
  list.push([0, 0, -sz / 2 - 0.5, sx + 2, h, 1, m], [0, 0, sz / 2 + 0.5, sx + 2, h, 1, m]);
  list.push([-sx / 2 - 0.5, 0, 0, 1, h, sz, m], [sx / 2 + 0.5, 0, 0, 1, h, sz, m]);
}

function mapWarehouse() {
  const L = []; walls(L, 64, 48, 8, 'wall');
  // Plateforme centrale et ses escaliers
  L.push([0, 0, 0, 10, 3, 6, 'metal']);
  stairs(L, 5, 0, 1, 0, 3, 6, 'metal'); stairs(L, -5, 0, -1, 0, 3, 6, 'metal');
  // Passerelles le long des murs nord et sud, avec escaliers aux bouts
  mirrorZ(L, [0, 0, -21, 36, 3, 4, 'metal']);
  for (const s of [-1, 1]) { stairs(L, 18, s * 21, 1, 0, 4, 6, 'metal'); stairs(L, -18, s * 21, -1, 0, 4, 6, 'metal'); }
  // Caisses
  mirror4(L, [12, 0, 7, 2, 2, 2, 'crate']); mirror4(L, [12, 2, 7, 1.2, 1.2, 1.2, 'crate']);
  mirror4(L, [20, 0, 3, 2, 2, 4, 'crate']); mirror4(L, [6, 0, 12, 4, 1.2, 1, 'wood']);
  mirror4(L, [25, 0, 12, 2, 2, 2, 'crate']); mirror4(L, [16, 0, 13, 1.2, 1.2, 1.2, 'crate']);
  mirror4(L, [27, 0, 5, 1, 1.3, 5, 'concrete']);
  // Piliers
  mirror4(L, [10, 0, 16, 1, 8, 1, 'concrete']);
  return {
    id: 'warehouse', name: 'Entrepôt', sky: 0x8fb4d8, fog: 0xa9c4de,
    env: { top: 0x3f74b8, hor: 0xb9d2ea, low: 0x8a9aa8, sun: [0.45, 0.8, 0.3], sunCol: 0xfff2d8, clouds: 0.7 }, size: [64, 48], boxes: L,
    spawns: [[-29, 0, -12], [-29, 0, 0], [-29, 0, 12], [29, 0, -12], [29, 0, 0], [29, 0, 12], [0, 3, 0], [-14, 0, 0], [14, 0, 0], [0, 3, -21], [0, 3, 21], [-20, 0, 14], [20, 0, -14]],
    teamSpawns: { r: [[-29, 0, -12], [-29, 0, 0], [-29, 0, 12], [-24, 0, -6], [-24, 0, 6]], b: [[29, 0, -12], [29, 0, 0], [29, 0, 12], [24, 0, -6], [24, 0, 6]] }
  };
}

function mapRooftops() {
  const L = []; walls(L, 70, 70, 3, 'concrete');
  // Quatre immeubles avec toit accessible
  mirror4(L, [20, 0, 20, 12, 6, 12, 'brick']);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) stairs(L, sx * 14, sz * 17, -sx, 0, 3, 12, 'concrete');
  // Ponts entre les toits
  for (const sx of [-1, 1]) L.push([sx * 20, 5.5, 0, 2.4, 0.5, 28, 'wood']);
  for (const sz of [-1, 1]) L.push([0, 5.5, sz * 20, 28, 0.5, 2.4, 'wood']);
  // Rambardes sur les toits
  mirror4(L, [20, 6, 25.6, 12, 0.9, 0.4, 'brick']); mirror4(L, [25.6, 6, 20, 0.4, 0.9, 12, 'brick']);
  // Tour centrale
  L.push([0, 0, 0, 6, 4, 6, 'brick']);
  stairs(L, 0, 3, 0, 1, 2.4, 8, 'concrete'); stairs(L, 0, -3, 0, -1, 2.4, 8, 'concrete');
  // Voitures et couverts dans la rue
  mirror4(L, [8, 0, 12, 4, 1.4, 2, 'carR']); mirror4(L, [12, 0, 6, 2, 1.4, 4, 'carB']);
  mirror4(L, [30, 0, 8, 2, 1.2, 4, 'wood']); mirror4(L, [6, 0, 30, 4, 1.2, 2, 'wood']);
  return {
    id: 'rooftops', name: 'Toits', sky: 0xf2b38a, fog: 0xf0c4a0,
    env: { top: 0x4a5c9c, hor: 0xffb98a, low: 0x9a7a70, sun: [-0.8, 0.22, 0.35], sunCol: 0xffb070, clouds: 0.55 },
    light: { hemi: 1.0, sun: 1.9, sunColor: 0xffc48a }, size: [70, 70], boxes: L,
    spawns: [[-32, 0, 0], [32, 0, 0], [0, 0, -32], [0, 0, 32], [-20, 6, -20], [20, 6, 20], [-20, 6, 20], [20, 6, -20], [0, 4, 0], [-30, 0, -30], [30, 0, 30], [-30, 0, 30], [30, 0, -30]],
    teamSpawns: { r: [[-32, 0, -6], [-32, 0, 6], [-30, 0, -30], [-30, 0, 30], [-20, 6, -20]], b: [[32, 0, -6], [32, 0, 6], [30, 0, -30], [30, 0, 30], [20, 6, 20]] }
  };
}

function mapArena() {
  const L = []; walls(L, 44, 44, 5, 'wall');
  L.push([0, 0, 0, 6, 1.5, 6, 'metal']);
  stairs(L, 3, 0, 1, 0, 2, 3, 'metal'); stairs(L, -3, 0, -1, 0, 2, 3, 'metal');
  stairs(L, 0, 3, 0, 1, 2, 3, 'metal'); stairs(L, 0, -3, 0, -1, 2, 3, 'metal');
  mirror4(L, [8, 0, 8, 2, 5, 2, 'concrete']);
  mirror4(L, [16, 0, 4, 4, 1.2, 1, 'accent']); mirror4(L, [4, 0, 16, 1, 1.2, 4, 'accent']);
  mirror4(L, [14, 0, 14, 2, 2, 2, 'crate']); mirror4(L, [18, 0, 11, 1.2, 2.5, 1.2, 'concrete']);
  mirror4(L, [9, 0, 18, 3, 2, 1, 'wood']);
  return {
    id: 'arena', name: 'Arène', sky: 0x9cc9b9, fog: 0xb4d8cc,
    env: { top: 0x3c8fa8, hor: 0xc4e4da, low: 0x7e9a90, sun: [0.3, 0.85, -0.4], sunCol: 0xfff8e0, clouds: 0.45 }, size: [44, 44], boxes: L,
    spawns: [[-19, 0, -19], [19, 0, 19], [-19, 0, 19], [19, 0, -19], [0, 0, -19], [0, 0, 19], [-19, 0, 0], [19, 0, 0], [0, 1.5, 0]],
    teamSpawns: { r: [[-6, 0, -19], [0, 0, -19], [6, 0, -19], [-12, 0, -19], [12, 0, -19]], b: [[-6, 0, 19], [0, 0, 19], [6, 0, 19], [-12, 0, 19], [12, 0, 19]] }
  };
}

// Ville la nuit : rues entre des immeubles, place centrale, deux passerelles.
function mapNight() {
  const L = []; walls(L, 72, 56, 10, 'brick', 'asphalt');
  // Immeubles (pleins)
  mirror4(L, [24, 0, 17, 14, 9, 10, 'brick']); mirror4(L, [8, 0, 19, 8, 7, 6, 'concrete']);
  // Enseignes lumineuses sur les façades
  mirror4(L, [24, 4, 11.9, 6, 1, 0.2, 'neonP']); mirror4(L, [16.9, 3, 17, 0.2, 1, 5, 'neonB']); mirror4(L, [8, 3.5, 15.9, 4, 0.8, 0.2, 'neonB']);
  // Place centrale : fontaine et statue
  L.push([0, 0, 0, 5, 0.8, 5, 'concrete'], [0, 0.8, 0, 1, 2.2, 1, 'metal']);
  // Passerelles de chaque côté, avec trois escaliers
  for (const s of [-1, 1]) {
    L.push([s * 24, 0, 0, 10, 3, 6, 'metal']);
    stairs(L, s * 19, 0, -s, 0, 3, 6, 'metal'); stairs(L, s * 24, 3, 0, 1, 3, 6, 'metal'); stairs(L, s * 24, -3, 0, -1, 3, 6, 'metal');
  }
  // Voitures et bus
  mirror4(L, [12, 0, 6, 4.2, 1.4, 2, 'carR']); mirror4(L, [6, 0, 9.5, 2, 1.4, 4.2, 'carB']);
  mirrorZ(L, [0, 0, 12, 9, 2.8, 2.6, 'carB']);
  // Lampadaires
  for (const [x, z] of [[15, 9], [31, 9], [15, 25], [31, 25], [33, 0]]) { mirror4(L, [x, 0, z, 0.25, 4, 0.25, 'metal']); mirror4(L, [x, 4, z, 0.7, 0.3, 0.7, 'lamp']); }
  // Conteneurs et poubelles
  mirror4(L, [33, 0, 17, 2.6, 2.6, 5, 'contR']); mirror4(L, [2.5, 0, 25, 1.4, 1.2, 1.4, 'metal']); mirror4(L, [13.5, 0, 22, 2, 1.1, 1.2, 'wood']);
  return {
    id: 'night', name: 'Ville la nuit', sky: 0x121a2c, fog: 0x18213a,
    env: { top: 0x03060f, hor: 0x1e2a4a, low: 0x0a0e18, sun: [0.35, 0.55, -0.6], sunCol: 0xc8d4ff, clouds: 0.25, stars: 0.9, moon: true }, fogNear: 35, fogFar: 150, size: [72, 56], boxes: L,
    light: { hemi: 0.45, sun: 0.35, sunColor: 0x8fa6ff, lamps: [[15, 4, 9], [-15, 4, -9], [-15, 4, 9], [15, 4, -9], [0, 3.5, 0], [33, 4, 0], [-33, 4, 0]] },
    spawns: [[-34, 0, -25], [34, 0, 25], [-34, 0, 25], [34, 0, -25], [0, 0, -25], [0, 0, 25], [-34, 0, 0], [34, 0, 0], [-24, 3, 0], [24, 3, 0], [-14, 0, 0], [14, 0, 0], [-20, 0, 26], [20, 0, -26]],
    teamSpawns: { r: [[-34, 0, -25], [-34, 0, 0], [-34, 0, 25], [-34, 0, -8], [-34, 0, 8]], b: [[34, 0, -25], [34, 0, 0], [34, 0, 25], [34, 0, -8], [34, 0, 8]] }
  };
}

// Base militaire : deux hangars ouverts, une tour de guet, des conteneurs et des sacs de sable.
function mapBase() {
  const L = []; walls(L, 80, 60, 4, 'concrete', 'sand');
  for (const s of [-1, 1]) {
    // Hangar ouvert vers le centre
    L.push([s * 26, 6.5, 0, 14, 0.5, 20, 'metal'], [s * 32.75, 0, 0, 0.5, 6.5, 20, 'metal']);
    L.push([s * 26, 0, 9.75, 14, 6.5, 0.5, 'metal'], [s * 26, 0, -9.75, 14, 6.5, 0.5, 'metal']);
    L.push([s * 29, 0, 5, 2, 2, 2, 'crate'], [s * 29, 0, -6, 3, 1.2, 2, 'wood'], [s * 24, 0, -2, 1.2, 1.2, 1.2, 'crate']);
    // Baraquement avec toit accessible
    L.push([0, 0, s * 22, 12, 3, 6, 'camo']);
    stairs(L, 6, s * 22, 1, 0, 3, 6, 'wood'); stairs(L, -6, s * 22, -1, 0, 3, 6, 'wood');
  }
  // Tour de guet au centre
  mirror4(L, [2.2, 0, 2.2, 0.4, 4, 0.4, 'wood']);
  L.push([0, 4, 0, 5, 0.5, 5, 'wood']);
  mirrorZ(L, [0, 4.5, 2.3, 5, 0.9, 0.3, 'wood']); L.push([2.3, 4.5, 0.85, 0.3, 0.9, 3.3, 'wood'], [-2.3, 4.5, 0, 0.3, 0.9, 4.6, 'wood']);
  stairs(L, 2.5, -1.6, 1, 0, 1.4, 9, 'wood');
  // Conteneurs
  mirror4(L, [14, 0, 21, 6, 2.6, 2.5, 'contR']); mirror4(L, [14, 2.6, 21, 6, 2.6, 2.5, 'contG']); mirror4(L, [33, 0, 22, 2.5, 2.6, 6, 'contG']);
  // Sacs de sable et jeeps
  mirror4(L, [9, 0, 8, 4, 1.1, 0.8, 'sandbag']); mirror4(L, [15, 0, 3, 0.8, 1.1, 4, 'sandbag']); mirror4(L, [6, 0, 14, 2, 1.6, 4, 'camo']);
  mirror4(L, [36, 0, 13, 3, 1.1, 0.8, 'sandbag']); mirror4(L, [20, 0, 13, 1.2, 1.2, 1.2, 'crate']);
  return {
    id: 'base', name: 'Base militaire', sky: 0xc9d5c0, fog: 0xc8d2c0,
    env: { top: 0x5a86b8, hor: 0xdfe4d6, low: 0xa39a80, sun: [0.5, 0.7, 0.45], sunCol: 0xfff0d0, clouds: 0.8 }, fogNear: 70, fogFar: 250, size: [80, 60], boxes: L,
    light: { hemi: 1.25, sun: 1.6, sunColor: 0xfff1d6 },
    spawns: [[-37, 0, -26], [37, 0, 26], [-37, 0, 26], [37, 0, -26], [-26, 0, 0], [26, 0, 0], [0, 4.5, 0], [0, 3, -22], [0, 3, 22], [-12, 0, 0], [12, 0, 0], [0, 0, -27], [0, 0, 27], [-37, 0, 0], [37, 0, 0]],
    teamSpawns: { r: [[-37, 0, -22], [-37, 0, 0], [-37, 0, 22], [-26, 0, -4], [-26, 0, 4]], b: [[37, 0, -22], [37, 0, 0], [37, 0, 22], [26, 0, -4], [26, 0, 4]] }
  };
}

export const MAPS = { warehouse: mapWarehouse(), rooftops: mapRooftops(), arena: mapArena(), night: mapNight(), base: mapBase() };

// Five : données du jeu (terrain, caractéristiques, apparence, progression).

// Terrain fermé (inspiré du city stade et du futsal). x = longueur (d'un but à l'autre), z = largeur, y = hauteur.
export const HL = 18, HW = 11;           // demi-longueur, demi-largeur (36 m × 22 m)
export const GW = 2.5, GH = 2.2, GD = 1.3; // demi-largeur du but (but de 5 m), hauteur (2,20 m), profondeur des filets
export const ZR = 6;                     // surface du gardien : demi-cercle de 6 m devant le but
export const PEN = 7;                    // point de penalty, à 7 m de la ligne de but
export const BR = 0.11, PR = 0.38;       // rayon du ballon, rayon d'un joueur
export const WALL_H = 1.1, NET_H = 5;    // palissade puis filet

export const STATS = [
  ['vit', 'Vitesse', 'Vitesse de course et accélération'],
  ['dri', 'Dribble', 'Contrôle du ballon, gestes techniques, conduite de balle'],
  ['pas', 'Passe', 'Précision et dosage des passes et des centres'],
  ['tir', 'Tir', 'Puissance et précision des frappes'],
  ['def', 'Défense', 'Tacles, interceptions, réflexes du gardien'],
  ['phy', 'Physique', 'Endurance, duels, charges à l\'épaule']
];
export const STAT_BASE = 55, STAT_MAX = 99, POINTS_PER_LEVEL = 3;

// Apparence
export const SKINS = ['#f6d7c3', '#eac0a0', '#d9a37f', '#c18a63', '#a56d48', '#87553a', '#6a3f2a', '#4a2c1d'];
export const HAIR_COLORS = ['#141010', '#2e1f16', '#5a3a22', '#8a5a32', '#c09050', '#e2c27a', '#b5462a', '#8c8c8c', '#e8e8e8', '#2f5bd8', '#d83f8f'];
export const HAIRS = [
  { id: 'rase', n: 'Rasé', lv: 1 }, { id: 'court', n: 'Court', lv: 1 }, { id: 'degrade', n: 'Dégradé', lv: 1 },
  { id: 'boucles', n: 'Boucles', lv: 1 }, { id: 'long', n: 'Long', lv: 1 }, { id: 'queue', n: 'Queue de cheval', lv: 1 },
  { id: 'afro', n: 'Afro', lv: 2 }, { id: 'tresses', n: 'Tresses', lv: 3 }, { id: 'chignon', n: 'Chignon', lv: 4 },
  { id: 'crete', n: 'Crête', lv: 6 }, { id: 'meches', n: 'Mèches', lv: 8 }, { id: 'chauve', n: 'Chauve', lv: 1 }
];
export const BEARDS = [{ id: 'non', n: 'Aucune' }, { id: 'legere', n: 'Légère' }, { id: 'bouc', n: 'Bouc' }, { id: 'pleine', n: 'Pleine' }];
export const SHOES = [
  { id: 'classique', n: 'Classique', lv: 1 }, { id: 'vitesse', n: 'Vitesse', lv: 1 },
  { id: 'montante', n: 'Montante', lv: 3 }, { id: 'retro', n: 'Rétro', lv: 5 }
];
export const SHOE_COLORS = ['#f4f4f4', '#151515', '#ff4d2e', '#ffd21f', '#2ad1ff', '#38e06b', '#ff4fbf', '#7b5cff', '#ff9a1f'];
export const ACCS = [
  { id: 'bandeau', n: 'Bandeau', lv: 1 }, { id: 'poignets', n: 'Poignets', lv: 2 }, { id: 'lunettes', n: 'Lunettes de sport', lv: 4 },
  { id: 'brassard', n: 'Brassard de capitaine', lv: 5 }, { id: 'manches', n: 'Manches longues', lv: 3 }, { id: 'chaussettes', n: 'Chaussettes hautes', lv: 1 }
];
export const PATTERNS = [
  { id: 'uni', n: 'Uni' }, { id: 'rayures', n: 'Rayures' }, { id: 'cerceaux', n: 'Cerceaux' }, { id: 'moitie', n: 'Moitié-moitié' },
  { id: 'bande', n: 'Bande' }, { id: 'diagonale', n: 'Diagonale' }, { id: 'damier', n: 'Damier' }, { id: 'epaules', n: 'Épaules' }
];
export const KIT_COLORS = ['#e8312a', '#1d4fd8', '#f5f5f5', '#141414', '#ffd21f', '#1aa34a', '#ff7a1a', '#7a2fd0', '#18b9c9', '#ff5fa8', '#8a1d2f', '#0c2a5c', '#9aa3ad', '#6bd14a'];
export const LOGO_SHAPES = [{ id: 'ecusson', n: 'Écusson' }, { id: 'rond', n: 'Rond' }, { id: 'bouclier', n: 'Bouclier' }, { id: 'losange', n: 'Losange' }, { id: 'hexagone', n: 'Hexagone' }];
export const LOGO_SYMBOLS = [{ id: 'etoile', n: 'Étoile' }, { id: 'eclair', n: 'Éclair' }, { id: 'couronne', n: 'Couronne' }, { id: 'ballon', n: 'Ballon' }, { id: 'flamme', n: 'Flamme' }, { id: 'lettres', n: 'Initiales' }];

// Gestes techniques et célébrations (débloqués avec les niveaux)
export const TRICKS = [
  { id: 'passement', n: 'Passement de jambes', lv: 1, k: '1', d: 'Feinte : le défenseur part du mauvais côté.' },
  { id: 'crochet', n: 'Crochet', lv: 2, k: '2', d: 'Changement de direction brutal, ballon gardé.' },
  { id: 'roulette', n: 'Roulette', lv: 3, k: '3', d: 'Tour sur soi-même, pied sur le ballon : impossible à tacler pendant le geste.' },
  { id: 'pont', n: 'Petit pont', lv: 5, k: '4', d: 'Le ballon passe entre les jambes de l\'adversaire.' },
  { id: 'sombrero', n: 'Sombrero', lv: 8, k: '5', d: 'Le ballon passe au-dessus de la tête de l\'adversaire.' }
];
export const CELEBS = [
  { id: 'bras', n: 'Bras levés', lv: 1 }, { id: 'avion', n: 'L\'avion', lv: 2 }, { id: 'genoux', n: 'Glissade à genoux', lv: 4 },
  { id: 'salut', n: 'Salut militaire', lv: 6 }, { id: 'danse', n: 'Petite danse', lv: 7 }, { id: 'chut', n: 'Chut !', lv: 9 }, { id: 'salto', n: 'Salto arrière', lv: 12 }
];

// Progression
export const xpNeed = lv => 200 + lv * 60;
export function levelOf(xp) { let lv = 1, x = xp; while (x >= xpNeed(lv)) { x -= xpNeed(lv); lv++; } return { lv, cur: x, need: xpNeed(lv) }; }

// Équipes adverses en solo
export const RIVALS = ['AS Bitume', 'FC Grillage', 'Racing Lucarne', 'US Petit-Pont', 'Sporting Béton', 'Atlético Contre-Pied', 'Inter Sombrero',
  'Dynamo Roulette', 'Olympique Synthé', 'Union Palissade', 'Les Panthères', 'Les Éclairs', 'Stade Lucarne', 'Real Bitume'];
export const FIRST = ['Yanis', 'Inès', 'Moussa', 'Léa', 'Kylian', 'Sarah', 'Nolan', 'Aya', 'Bilal', 'Jade', 'Enzo', 'Maëlys', 'Rayan', 'Lina', 'Hugo',
  'Nora', 'Samir', 'Chloé', 'Théo', 'Amel', 'Lucas', 'Kenza', 'Mathis', 'Zoé', 'Adam', 'Lou', 'Ilyes', 'Manon', 'Ibrahim', 'Camille', 'Sofiane', 'Anaïs'];
export const DIFFS = [
  { n: 'Facile', base: 48, react: 0.42, err: 1.6 }, { n: 'Normal', base: 60, react: 0.28, err: 1.15 },
  { n: 'Difficile', base: 72, react: 0.18, err: 0.85 }, { n: 'Légende', base: 84, react: 0.11, err: 0.6 }
];
export const DURATIONS = [{ n: '2 × 2 min', s: 120 }, { n: '2 × 3 min', s: 180 }, { n: '2 × 5 min', s: 300 }];

const pick = a => a[Math.floor(Math.random() * a.length)];
export function randomAp(female = Math.random() < 0.3) {
  const okHair = HAIRS.filter(h => (female ? h.id !== 'chauve' && h.id !== 'rase' : h.id !== 'chignon'));
  return {
    sex: female ? 'f' : 'm', skin: Math.floor(Math.random() * SKINS.length), hair: pick(okHair).id,
    hc: Math.floor(Math.random() * 6), beard: female ? 'non' : pick(['non', 'non', 'legere', 'bouc', 'pleine']),
    shoe: pick(SHOES).id, sc: Math.floor(Math.random() * SHOE_COLORS.length), acc: Math.random() < 0.3 ? [pick(['bandeau', 'poignets', 'chaussettes'])] : [],
    h: 0.96 + Math.random() * 0.08, num: 2 + Math.floor(Math.random() * 97)
  };
}
export const defaultAp = () => ({ sex: 'm', skin: 2, hair: 'degrade', hc: 0, beard: 'non', shoe: 'vitesse', sc: 2, acc: ['chaussettes'], h: 1, num: 10 });
export const defaultTeam = () => ({ name: 'FC Five', tag: 'FIV', shape: 'ecusson', sym: 'etoile', c1: 0, c2: 2, pat: 'rayures', shorts: 3, socks: 0 });

// Stats d'un bot autour d'une base, selon le poste
export function botStats(base, role) {
  const r = () => Math.round(base + (Math.random() - 0.5) * 14);
  const s = { vit: r(), dri: r(), pas: r(), tir: r(), def: r(), phy: r() };
  if (role === 'gk') { s.def += 10; s.phy += 4; s.tir -= 10; s.dri -= 10; }
  else if (role === 'dc') { s.def += 8; s.phy += 6; s.tir -= 6; }
  else if (role === 'pt') { s.tir += 8; s.dri += 4; s.def -= 8; }
  else { s.vit += 4; s.dri += 4; s.pas += 4; }
  for (const k in s) s[k] = Math.max(30, Math.min(99, s[k]));
  return s;
}

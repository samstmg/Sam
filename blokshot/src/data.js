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
  mamba: { id: 'mamba', base: 'smg', lvl: 21, name: 'Mamba', type: 'Mitraillette lourde', slot: 1, dmg: 24, head: 1.6, rate: 0.09, mag: 28, reload: 1.5, spread: 0.01, move: 0.012, range: 150, ads: 1.4, auto: true, recoil: 0.013, speed: 1.03, sound: [1300, 0.08], look: { s: [1.05, 1.05, 1.15], poly: 0x1e3a2a } },
  lynx: { id: 'lynx', base: 'rifle', lvl: 23, name: 'Lynx', type: "Fusil d'assaut", slot: 1, dmg: 28, head: 1.9, rate: 0.092, mag: 30, reload: 1.5, spread: 0.0045, move: 0.014, range: 220, ads: 1.6, auto: true, recoil: 0.014, speed: 0.98, sound: [880, 0.09], look: { s: [1, 1, 1.04], poly: 0xd8d2c4 } },
  grizzli: { id: 'grizzli', base: 'lmg', lvl: 25, name: 'Grizzli', type: 'Mitrailleuse lourde', slot: 1, dmg: 31, head: 1.5, rate: 0.12, mag: 70, reload: 3.2, spread: 0.011, move: 0.024, range: 230, ads: 1.5, auto: true, recoil: 0.017, speed: 0.78, sound: [520, 0.13], look: { s: [1.1, 1.1, 1.1], drum: 1, poly: 0x5a3a22 } },
  mirage: { id: 'mirage', base: 'pistol', lvl: 26, name: 'Mirage', type: 'Pistolet rapide', slot: 2, dmg: 22, head: 1.8, rate: 0.09, mag: 18, reload: 1.1, spread: 0.008, move: 0.01, range: 130, ads: 1.3, auto: true, recoil: 0.014, speed: 1.03, sound: [1500, 0.07], look: { ext: 1, poly: 0x7a5adf } },
  barracuda: { id: 'barracuda', base: 'shotgun', lvl: 30, name: 'Barracuda', type: 'Pompe tactique', slot: 1, dmg: 14, pellets: 8, head: 1.4, rate: 0.5, mag: 8, reload: 1.9, spread: 0.05, move: 0.01, range: 48, ads: 1.25, auto: false, recoil: 0.06, speed: 1.0, sound: [480, 0.15], look: { poly: 0x2a4a5a } },
  sentinelle: { id: 'sentinelle', base: 'sniper', lvl: 34, name: 'Sentinelle', type: 'Sniper longue portée', slot: 1, dmg: 105, head: 2.6, rate: 1.1, mag: 5, reload: 2.4, spread: 0.0, hip: 0.035, move: 0.045, range: 400, ads: 5, auto: false, recoil: 0.1, speed: 0.9, zoom: true, sound: [260, 0.25], look: { s: [1.05, 1.05, 1.25], poly: 0x3a4a5a } },
  // Armes inspirées de vraies armes (cadence, chargeur et calibre proches de la réalité)
  ak47: { id: 'ak47', base: 'rifle', lvl: 5, name: 'AK-47', type: "Fusil d'assaut · 7,62 mm", slot: 1, dmg: 31, head: 1.9, rate: 0.1, mag: 30, reload: 2.0, spread: 0.007, move: 0.018, range: 210, ads: 1.5, auto: true, recoil: 0.022, speed: 0.96, sound: [620, 0.12], look: { poly: 0x7a4520 } },
  m4a1: { id: 'm4a1', base: 'rifle', lvl: 9, name: 'M4A1', type: "Carabine d'assaut · 5,56 mm", slot: 1, dmg: 24, head: 1.8, rate: 0.075, mag: 30, reload: 1.7, spread: 0.0045, move: 0.014, range: 210, ads: 1.6, auto: true, recoil: 0.012, speed: 0.99, sound: [900, 0.09], look: { s: [1, 1, 0.95], ext: 1, poly: 0x1e1f22 } },
  famas: { id: 'famas', base: 'rifle', lvl: 14, name: 'FAMAS', type: "Fusil d'assaut bullpup · 5,56 mm", slot: 1, dmg: 22, head: 1.8, rate: 0.06, mag: 25, reload: 1.9, spread: 0.006, move: 0.014, range: 190, ads: 1.5, auto: true, recoil: 0.014, speed: 1.0, sound: [960, 0.085], look: { s: [1, 1.05, 0.82], poly: 0x3a3f2a } },
  scarh: { id: 'scarh', base: 'rifle', lvl: 20, name: 'SCAR-H', type: 'Fusil de combat · 7,62 mm', slot: 1, dmg: 35, head: 1.9, rate: 0.1, mag: 20, reload: 1.9, spread: 0.0045, move: 0.02, range: 240, ads: 1.7, auto: true, recoil: 0.022, speed: 0.95, sound: [580, 0.12], look: { s: [1, 1, 1.05], poly: 0xb59a6a } },
  m16a4: { id: 'm16a4', base: 'rifle', lvl: 24, name: 'M16A4', type: 'Fusil semi-automatique · 5,56 mm', slot: 1, dmg: 30, head: 2, rate: 0.09, mag: 30, reload: 1.8, spread: 0.003, move: 0.016, range: 250, ads: 1.8, auto: false, recoil: 0.014, speed: 0.97, semi: 1, sound: [880, 0.09], look: { s: [1, 1, 1.12], scope: 1, poly: 0x222326 } },
  mp5: { id: 'mp5', base: 'smg', lvl: 4, name: 'MP5', type: 'Pistolet-mitrailleur · 9 mm', slot: 1, dmg: 18, head: 1.7, rate: 0.075, mag: 30, reload: 1.4, spread: 0.009, move: 0.01, range: 135, ads: 1.4, auto: true, recoil: 0.009, speed: 1.07, sound: [1500, 0.065], look: { s: [0.95, 0.95, 1], poly: 0x26272a } },
  uzi: { id: 'uzi', base: 'smg', lvl: 7, name: 'UZI', type: 'Pistolet-mitrailleur · 9 mm', slot: 1, dmg: 19, head: 1.5, rate: 0.1, mag: 32, reload: 1.3, spread: 0.016, move: 0.012, range: 110, ads: 1.3, auto: true, recoil: 0.012, speed: 1.1, sound: [1450, 0.07], look: { s: [0.85, 1, 0.75], ext: 1, poly: 0x2e2f33 } },
  p90: { id: 'p90', base: 'smg', lvl: 16, name: 'P90', type: 'Arme de défense · 5,7 mm', slot: 1, dmg: 17, head: 1.6, rate: 0.067, mag: 50, reload: 1.8, spread: 0.01, move: 0.01, range: 140, ads: 1.4, auto: true, recoil: 0.008, speed: 1.06, sound: [1650, 0.06], look: { s: [1, 1.15, 0.8], drum: 1, poly: 0x2a2a2a } },
  m249: { id: 'm249', base: 'lmg', lvl: 13, name: 'M249', type: 'Mitrailleuse légère · 5,56 mm', slot: 1, dmg: 23, head: 1.5, rate: 0.08, mag: 100, reload: 3.0, spread: 0.012, move: 0.022, range: 210, ads: 1.5, auto: true, recoil: 0.012, speed: 0.82, sound: [760, 0.1], look: { drum: 1, poly: 0x3a3f2a } },
  pkm: { id: 'pkm', base: 'lmg', lvl: 28, name: 'PKM', type: 'Mitrailleuse · 7,62 mm', slot: 1, dmg: 30, head: 1.5, rate: 0.092, mag: 100, reload: 3.4, spread: 0.012, move: 0.025, range: 230, ads: 1.5, auto: true, recoil: 0.017, speed: 0.78, sound: [520, 0.13], look: { s: [1.05, 1.05, 1.1], drum: 1, poly: 0x6a3a1a } },
  mosin: { id: 'mosin', base: 'sniper', lvl: 6, name: 'Mosin-Nagant', type: 'Fusil à verrou · 7,62 mm', slot: 1, dmg: 95, head: 2.4, rate: 1.25, mag: 5, reload: 2.6, spread: 0.0, hip: 0.03, move: 0.04, range: 320, ads: 3.2, auto: false, recoil: 0.1, speed: 0.93, zoom: true, sound: [320, 0.22], look: { s: [1, 1, 1.2], poly: 0x6a3a1a } },
  svd: { id: 'svd', base: 'sniper', lvl: 18, name: 'SVD Dragunov', type: 'Fusil de tireur d’élite · 7,62 mm', slot: 1, dmg: 70, head: 2.3, rate: 0.4, mag: 10, reload: 2.3, spread: 0.0, hip: 0.035, move: 0.04, range: 320, ads: 3.5, auto: false, recoil: 0.075, speed: 0.92, zoom: true, semi: 1, sound: [360, 0.2], look: { s: [1, 1, 1.15], ext: 1, poly: 0x6a3a1a } },
  m24: { id: 'm24', base: 'sniper', lvl: 22, name: 'M24', type: 'Fusil à verrou · 7,62 mm', slot: 1, dmg: 100, head: 2.5, rate: 1.15, mag: 5, reload: 2.4, spread: 0.0, hip: 0.035, move: 0.045, range: 350, ads: 4.2, auto: false, recoil: 0.1, speed: 0.9, zoom: true, sound: [300, 0.23], look: { s: [1, 1, 1.1], poly: 0x4a5a3a } },
  m82: { id: 'm82', base: 'sniper', lvl: 40, name: 'M82 .50', type: 'Fusil anti-matériel · 12,7 mm', slot: 1, dmg: 150, head: 2, rate: 0.9, mag: 10, reload: 3.2, spread: 0.0, hip: 0.05, move: 0.06, range: 420, ads: 5, auto: false, recoil: 0.15, speed: 0.82, zoom: true, semi: 1, sound: [200, 0.3], look: { s: [1.2, 1.2, 1.3], poly: 0x3a3c3e } },
  m870: { id: 'm870', base: 'shotgun', lvl: 10, name: 'Pompe 870', type: 'Fusil à pompe · calibre 12', slot: 1, dmg: 14, pellets: 8, head: 1.4, rate: 0.8, mag: 7, reload: 2.0, spread: 0.055, move: 0.01, range: 45, ads: 1.2, auto: false, recoil: 0.075, speed: 1.0, sound: [460, 0.17], look: { s: [1, 1, 1.1], poly: 0x3a2a1a } },
  spas12: { id: 'spas12', base: 'shotgun', lvl: 26, name: 'SPAS-12', type: 'Fusil de combat · calibre 12', slot: 1, dmg: 12, pellets: 8, head: 1.4, rate: 0.35, mag: 8, reload: 2.2, spread: 0.06, move: 0.012, range: 40, ads: 1.2, auto: false, recoil: 0.065, speed: 0.98, semi: 1, sound: [480, 0.16], look: { s: [1.05, 1.05, 1], poly: 0x1a1a1a } },
  m9: { id: 'm9', base: 'pistol', lvl: 3, name: 'M9', type: 'Pistolet · 9 mm', slot: 2, dmg: 25, head: 2, rate: 0.13, mag: 15, reload: 1.1, spread: 0.005, move: 0.01, range: 150, ads: 1.3, auto: false, recoil: 0.02, speed: 1.0, sound: [1350, 0.09], look: { s: [1, 1, 1.08], poly: 0x2a2b2e } },
  g17: { id: 'g17', base: 'pistol', lvl: 5, name: 'G17', type: 'Pistolet · 9 mm', slot: 2, dmg: 24, head: 2, rate: 0.12, mag: 17, reload: 1.0, spread: 0.005, move: 0.009, range: 145, ads: 1.3, auto: false, recoil: 0.019, speed: 1.02, sound: [1400, 0.085], look: { poly: 0x1c1c1e } },
  deagle: { id: 'deagle', base: 'pistol', lvl: 17, name: 'DE .50', type: 'Pistolet lourd · .50 AE', slot: 2, dmg: 62, head: 2, rate: 0.45, mag: 7, reload: 1.6, spread: 0.007, move: 0.022, range: 180, ads: 1.4, auto: false, recoil: 0.08, speed: 0.98, sound: [520, 0.16], look: { s: [1.25, 1.25, 1.35], poly: 0x9a9aa0 } },
  magnum: { id: 'magnum', base: 'revolver', lvl: 12, name: '.357 Magnum', type: 'Revolver · .357', slot: 2, dmg: 52, head: 2, rate: 0.5, mag: 6, reload: 2.0, spread: 0.0035, move: 0.016, range: 190, ads: 1.5, auto: false, recoil: 0.065, speed: 1.0, sound: [560, 0.15], look: { s: [1, 1, 1.25] } },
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
  { id: 'agent', name: 'Agent', lvl: 30, shirt: 0x17191f, pants: 0x101114, band: 0xffffff, hat: 'shades', vest: 0x23262e },
  { id: 'ninja', name: 'Ninja', lvl: 27, shirt: 0x22242e, pants: 0x15161c, band: 0xd23a3a, hat: 'mask', vest: 0x2a1a1a },
  { id: 'pirate', name: 'Pirate', lvl: 29, shirt: 0xf2efe6, pants: 0x2a2238, band: 0xb8322b, hat: 'pirate', vest: 0x5a2a22 },
  { id: 'cowboy', name: 'Cow-boy', lvl: 32, shirt: 0xb8743a, pants: 0x3a4a6a, band: 0x8a5a2a, hat: 'cowboy', vest: 0x6a4a2a },
  { id: 'astro', name: 'Astronaute', lvl: 35, shirt: 0xe8ecf0, pants: 0xc8ced6, band: 0xff8a2a, hat: 'astro', vest: 0xff8a2a },
  { id: 'viking', name: 'Viking', lvl: 38, shirt: 0x6a4a2a, pants: 0x3a2e22, band: 0xc8b48a, hat: 'viking', vest: 0x8a7a5a },
  { id: 'chef', name: 'Chef', lvl: 40, shirt: 0xffffff, pants: 0x22252c, band: 0xd8323a, hat: 'chef', vest: 0xe8e8e8 },
  { id: 'robot', name: 'Robot', lvl: 43, shirt: 0x8a96a6, pants: 0x4a5260, band: 0x46d8ff, hat: 'antenna', vest: 0x5a6676 },
  { id: 'roi', name: 'Roi', lvl: 48, shirt: 0x6a2a8a, pants: 0x2a1a3a, band: 0xffd24a, hat: 'crown', vest: 0xd9a92a },
  { id: 'ange', name: 'Ange', lvl: 50, shirt: 0xfaf6ea, pants: 0xe8e2d0, band: 0xffe9a0, hat: 'halo', vest: 0xf0e2b0 }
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
  { id: 'diamant', name: 'Diamant', lvl: 24, color: 0x7fe6ff },
  { id: 'tigre', name: 'Tigre', lvl: 27, color: 0xe08a2a, c2: 0x1a1410, pat: 'stripes' },
  { id: 'digital', name: 'Numérique', lvl: 30, color: 0x6a7a5a, c2: 0x3a4632, pat: 'pixels' },
  { id: 'urbain', name: 'Urbain', lvl: 33, color: 0x9aa0a8, c2: 0x4a4e56, pat: 'pixels' },
  { id: 'vague', name: 'Océan', lvl: 36, color: 0x2a7ab8, c2: 0x9fe0ff, pat: 'waves' },
  { id: 'lave', name: 'Lave', lvl: 39, color: 0x2a1410, c2: 0xff5a1a, pat: 'cracks' },
  { id: 'galaxie', name: 'Galaxie', lvl: 42, color: 0x2a1650, c2: 0xffffff, pat: 'stars' },
  { id: 'zebre', name: 'Zèbre', lvl: 44, color: 0xf2f2ee, c2: 0x15161a, pat: 'stripes' },
  { id: 'arcenciel', name: 'Arc-en-ciel', lvl: 46, color: 0xff4a4a, c2: 0, pat: 'rainbow' },
  { id: 'damier', name: 'Damier', lvl: 49, color: 0x15161a, c2: 0xe0b23a, pat: 'check' }
];
// Couvre-chefs (au choix, sinon celui de la tenue).
export const HATS = [
  { id: 'auto', name: 'Celui de la tenue', lvl: 1 }, { id: 'none', name: 'Aucun', lvl: 1 }, { id: 'band', name: 'Bandeau', lvl: 1 }, { id: 'cap', name: 'Casquette', lvl: 2 },
  { id: 'beanie', name: 'Bonnet', lvl: 3 }, { id: 'capBack', name: 'Casquette à l\'envers', lvl: 5 }, { id: 'mask', name: 'Cagoule', lvl: 7 }, { id: 'helmet', name: 'Casque', lvl: 10 },
  { id: 'shades', name: 'Lunettes noires', lvl: 12 }, { id: 'headset', name: 'Casque audio', lvl: 16 }, { id: 'crown', name: 'Couronne', lvl: 20 }, { id: 'cowboy', name: 'Chapeau de cow-boy', lvl: 21 },
  { id: 'beret', name: 'Béret', lvl: 22 }, { id: 'pirate', name: 'Tricorne de pirate', lvl: 23 }, { id: 'visor', name: 'Visière', lvl: 25 }, { id: 'tophat', name: 'Haut-de-forme', lvl: 26 },
  { id: 'party', name: 'Chapeau de fête', lvl: 28 }, { id: 'viking', name: 'Casque de viking', lvl: 31 }, { id: 'chef', name: 'Toque de chef', lvl: 34 }, { id: 'astro', name: 'Casque d\'astronaute', lvl: 37 },
  { id: 'antenna', name: 'Antenne de robot', lvl: 41 }, { id: 'halo', name: 'Auréole', lvl: 45 }
];
// Animaux qui te suivent.
export const PETS = [
  { id: 'none', name: 'Aucun', lvl: 1 }, { id: 'chien', name: 'Chien', lvl: 4 }, { id: 'chat', name: 'Chat', lvl: 9 }, { id: 'poussin', name: 'Poussin', lvl: 14 },
  { id: 'renard', name: 'Renard', lvl: 19 }, { id: 'panda', name: 'Panda', lvl: 24 }, { id: 'lapin', name: 'Lapin', lvl: 29 }, { id: 'pingouin', name: 'Pingouin', lvl: 33 },
  { id: 'dragon', name: 'Bébé dragon', lvl: 39 }, { id: 'drone', name: 'Drone', lvl: 47 }
];
// Accessoires d'arme, par emplacement. k = effets (multiplicateurs), lvl = niveau pour le débloquer.
export const ATTS = {
  m: { name: 'Bouche', list: [
    { id: '', name: 'Aucun', lvl: 1 },
    { id: 'sil', name: 'Silencieux', lvl: 6, desc: 'Tir discret, pas de flamme', k: { quiet: 1, recoil: 0.9 } },
    { id: 'frein', name: 'Frein de bouche', lvl: 9, desc: 'Recul −30 %', k: { recoil: 0.7 } },
    { id: 'comp', name: 'Compensateur', lvl: 17, desc: 'Recul −15 %, précision en mouvement +25 %', k: { recoil: 0.85, move: 0.75 } }] },
  o: { name: 'Viseur', list: [
    { id: '', name: 'Aucun', lvl: 1 },
    { id: 'red', name: 'Point rouge', lvl: 5, desc: 'Visée un peu plus proche', k: { ads: 1.1 } },
    { id: 'holo', name: 'Holographique', lvl: 13, desc: 'Visée plus proche', k: { ads: 1.2 } },
    { id: 'acog', name: 'Lunette ×2', lvl: 21, desc: 'Grossissement ×2,2', k: { adsMin: 2.2 } }] },
  g: { name: 'Chargeur', list: [
    { id: '', name: 'Standard', lvl: 1 },
    { id: 'long', name: 'Chargeur long', lvl: 8, desc: '+50 % de balles, recharge un peu plus lente', k: { mag: 1.5, reload: 1.15 } },
    { id: 'rapide', name: 'Chargeur rapide', lvl: 15, desc: 'Recharge −30 %', k: { reload: 0.7 } }] },
  p: { name: 'Poignée', list: [
    { id: '', name: 'Aucune', lvl: 1 },
    { id: 'grip', name: 'Poignée verticale', lvl: 11, desc: 'Dispersion en mouvement −30 %', k: { move: 0.7 } },
    { id: 'laser', name: 'Laser', lvl: 19, desc: 'Tir sans viser plus précis −25 %', k: { spread: 0.75 } }] }
};
// Emplacements possibles selon l'arme.
export function attSlots(id) {
  const W = WEAPONS[id]; if (!W || W.melee || W.thrown) return [];
  const k = kindOf(id), s = ['m'];
  if (!W.zoom && k !== 'revolver') s.push('o');
  if (k !== 'revolver' && !(k === 'shotgun' && !W.auto && W.mag <= 2)) s.push('g');
  if (W.slot === 1) s.push('p');
  return s;
}
export const attOf = (slot, id) => ATTS[slot].list.find(a => a.id === id) || ATTS[slot].list[0];
// Caractéristiques d'une arme avec ses accessoires (att = { m, o, g, p }).
export function withAtts(id, att) {
  const W = WEAPONS[id]; if (!W || !att) return W;
  const R = Object.assign({}, W);
  for (const sl of attSlots(id)) {
    const k = attOf(sl, att[sl]).k; if (!k) continue;
    if (k.recoil) R.recoil *= k.recoil; if (k.move) R.move *= k.move; if (k.spread) { R.spread *= k.spread; if (R.hip) R.hip *= k.spread; }
    if (k.ads) R.ads *= k.ads; if (k.adsMin) R.ads = Math.max(R.ads, k.adsMin);
    if (k.mag) R.mag = Math.round(R.mag * k.mag); if (k.reload) R.reload *= k.reload;
    if (k.quiet) { R.quiet = 1; R.sound = [Math.min(4000, R.sound[0] * 1.8 + 600), R.sound[1] * 0.45]; }
  }
  return R;
}
export const hatOf = id => HATS.find(h => h.id === id) || HATS[0];
export const petOf = id => PETS.find(h => h.id === id) || PETS[0];
export const skinOf = id => SKINS.find(s => s.id === id) || SKINS[0];
export const camoOf = id => CAMOS.find(s => s.id === id) || CAMOS[0];

export const MODES = {
  ffa: { id: 'ffa', name: 'Chacun pour soi', desc: 'Tout le monde contre tout le monde. Premier à 25 éliminations.', limit: 25, time: 360, teams: false },
  tdm: { id: 'tdm', name: 'Équipes', desc: 'Rouges contre Bleus. Première équipe à 40 éliminations.', limit: 40, time: 480, teams: true },
  gun: { id: 'gun', name: 'Course aux armes', desc: 'Toutes les armes du jeu, une par élimination. Le premier qui gagne au couteau remporte la partie.', limit: 0, time: 900, teams: false },
  chrono: { id: 'chrono', name: 'Chrono 10 min', desc: 'Tu as 10 minutes pour éliminer le plus de joueurs possible. Pas de limite : le meilleur total gagne.', limit: 0, time: 600, teams: false },
  snipe: { id: 'snipe', name: 'Snipers', desc: 'Sniper et couteau seulement. Une balle suffit.', limit: 20, time: 360, teams: false }
};
// Course aux armes : arme par niveau, et éliminations pour passer au suivant.
// Toutes les armes : mitraillettes, fusils d'assaut, mitrailleuses, pompes, snipers, puis pistolets, et le couteau pour finir.
// Dans chaque famille, de la plus forte à la plus délicate. Une élimination par arme.
const GUN_ORDER = ['smg', 'rifle', 'lmg', 'shotgun', 'sniper', 'pistol', 'revolver'];
const GUN_LVL = id => (WEAPONS[id].lvl || 0);
export const GUN_LADDER = [...GUN_ORDER.flatMap(k => Object.values(WEAPONS).filter(w => !w.thrown && !w.melee && (w.base || w.id) === k).sort((a, b) => GUN_LVL(b.id) - GUN_LVL(a.id)).map(w => w.id)), 'knife'];
export const GUN_KILLS = 1;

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


// Plage : sable, eau peu profonde, paillotes, tour de sauveteur, palmiers.
function mapBeach() {
  const L = []; walls(L, 76, 56, 3, 'palm', 'sand');
  L.push([0, 0, 23, 76, 0.04, 10, 'water']);
  for (const s of [-1, 1]) L.push([s * 20, 0, 21, 4, 0.45, 12, 'wood'], [s * 30, 0, 14, 2.2, 1.2, 5, 'carB']);
  for (const s of [-1, 1]) { L.push([s * 24, 0, -14, 6, 3, 5, 'wood'], [s * 24, 3, -14, 7, 0.4, 6, 'roof']); }
  L.push([0, 0, -4, 5, 3, 5, 'wood']); stairs(L, 2.5, -4, 1, 0, 2.5, 6, 'wood'); stairs(L, -2.5, -4, -1, 0, 2.5, 6, 'wood');
  for (const [x, z] of [[2.2, -1.8], [-2.2, -1.8], [2.2, -6.2], [-2.2, -6.2]]) L.push([x, 3, z, 0.3, 2, 0.3, 'wood']);
  L.push([0, 5, -4, 5.6, 0.3, 5.6, 'roof']);
  for (const [x, z] of [[10, -20], [32, 2], [14, 8]]) { mirror4(L, [x, 0, z, 0.6, 5, 0.6, 'palm']); mirror4(L, [x, 5, z, 3.4, 0.5, 3.4, 'leaves']); }
  mirror4(L, [8, 0, -12, 2, 1.2, 1.2, 'crate']); mirror4(L, [6, 0, 2, 4, 1, 1, 'sandbag']); mirror4(L, [20, 0, -2, 1.2, 1.2, 3, 'crate']);
  return {
    id: 'beach', name: 'Plage', sky: 0x9fd4f0, fog: 0xbfe6f5,
    env: { top: 0x2a8ad8, hor: 0xbfe6f5, low: 0xd8c89a, sun: [0.4, 0.75, 0.35], sunCol: 0xfff6e0, clouds: 0.5 }, light: { hemi: 1.3, sun: 1.6, sunColor: 0xfff4e0 }, size: [76, 56], boxes: L,
    spawns: [[-34, 0, -24], [34, 0, -24], [-34, 0, 0], [34, 0, 0], [0, 0, -24], [-14, 0, -6], [14, 0, -6], [0, 0, 10], [-12, 0, 16], [12, 0, 16], [0, 3, -4]],
    teamSpawns: { r: [[-34, 0, -24], [-34, 0, -12], [-34, 0, 0], [-34, 0, 8], [-30, 0, -20]], b: [[34, 0, -24], [34, 0, -12], [34, 0, 0], [34, 0, 8], [30, 0, -20]] }
  };
}

// Montagne : neige, lac gelé, chalets, sapins, pylône de télésiège.
function mapSnow() {
  const L = []; walls(L, 70, 70, 4, 'rock', 'snow');
  L.push([0, 0, 0, 14, 0.04, 14, 'ice']);
  mirror4(L, [22, 0, 22, 8, 3.5, 6, 'wood']); mirror4(L, [22, 3.5, 22, 9, 0.5, 7, 'roof']);
  for (const [x, z] of [[10, 22], [28, 8], [8, 12]]) { mirror4(L, [x, 0, z, 0.5, 2, 0.5, 'wood']); mirror4(L, [x, 2, z, 3, 1.4, 3, 'pine']); mirror4(L, [x, 3.4, z, 2, 1.2, 2, 'pine']); mirror4(L, [x, 4.6, z, 1, 1, 1, 'pine']); }
  for (const s of [-1, 1]) { L.push([0, 0, s * 24, 6, 3, 4, 'metal']); stairs(L, 3, s * 24, 1, 0, 3, 6, 'metal'); stairs(L, -3, s * 24, -1, 0, 3, 6, 'metal'); }
  mirror4(L, [14, 0, 6, 3, 2, 2.5, 'rock']); mirror4(L, [6, 0, 16, 2, 1.5, 2, 'rock']);
  mirror4(L, [18, 0, 4, 1.2, 1.2, 1.2, 'snow']); mirror4(L, [18, 1.2, 4, 0.8, 0.8, 0.8, 'snow']); mirror4(L, [26, 0, 2, 2, 1.2, 4, 'crate']);
  return {
    id: 'snow', name: 'Montagne', sky: 0xcfdbe6, fog: 0xdfe8f0,
    env: { top: 0x6a8fb8, hor: 0xe6eef5, low: 0xc8d2dc, sun: [0.3, 0.6, 0.5], sunCol: 0xfff6ea, clouds: 0.9 }, fogNear: 50, fogFar: 200, light: { hemi: 1.35, sun: 1.3, sunColor: 0xf4f8ff }, size: [70, 70], boxes: L,
    spawns: [[-31, 0, -31], [31, 0, 31], [-31, 0, 31], [31, 0, -31], [-31, 0, 0], [31, 0, 0], [0, 0, -31], [0, 0, 31], [0, 3, -24], [0, 3, 24], [-12, 0, 0], [12, 0, 0]],
    teamSpawns: { r: [[-31, 0, -31], [-31, 0, -15], [-31, 0, 0], [-31, 0, 15], [-31, 0, 31]], b: [[31, 0, -31], [31, 0, -15], [31, 0, 0], [31, 0, 15], [31, 0, 31]] }
  };
}

// Chantier : immeuble en construction (étage accessible), échafaudages, conteneurs, grue.
function mapSite() {
  const L = []; walls(L, 72, 60, 5, 'concrete', 'sand');
  L.push([0, 4, 0, 16, 0.5, 12, 'concrete']); mirror4(L, [7.5, 0, 5.5, 1, 4, 1, 'concrete']); mirror4(L, [7.5, 4.5, 5.5, 1, 2.5, 1, 'concrete']);
  stairs(L, 8, 0, 1, 0, 3, 9, 'concrete'); stairs(L, -8, 0, -1, 0, 3, 9, 'concrete');
  mirrorZ(L, [0, 4.5, 5.8, 6, 1, 0.4, 'brick']);
  mirror4(L, [14, 2.7, 25, 12, 0.3, 3, 'metal']); mirror4(L, [8.3, 0, 25, 0.3, 2.7, 0.3, 'metal']); mirror4(L, [19.7, 0, 25, 0.3, 2.7, 0.3, 'metal']);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) stairs(L, sx * 20, sz * 25, sx, 0, 3, 6, 'metal');
  mirror4(L, [28, 0, 10, 5, 2.6, 2.6, 'contR']); for (const s of [-1, 1]) L.push([s * 26, 0, 0, 2.6, 2.6, 6, 'contG']);
  L.push([30, 0, -18, 1.2, 14, 1.2, 'accent'], [22, 14, -18, 18, 0.8, 0.8, 'accent']);
  mirror4(L, [10, 0, 14, 6, 0.8, 0.8, 'metal']); mirror4(L, [18, 0, 10, 4, 1.5, 4, 'sand']); mirror4(L, [4, 0, 16, 3, 1, 1, 'sandbag']);
  return {
    id: 'site', name: 'Chantier', sky: 0xd8c8a8, fog: 0xe8d8bc,
    env: { top: 0x5a8ac0, hor: 0xf0dcc0, low: 0xb0a080, sun: [-0.5, 0.6, 0.4], sunCol: 0xffe2b8, clouds: 0.6 }, fogNear: 60, fogFar: 230, light: { hemi: 1.15, sun: 1.7, sunColor: 0xffe6c0 }, size: [72, 60], boxes: L,
    spawns: [[-33, 0, -27], [33, 0, 27], [-33, 0, 27], [33, 0, -27], [-33, 0, 0], [33, 0, 0], [0, 0, -20], [0, 0, 20], [0, 4.5, 0], [-15, 0, -4], [15, 0, 4]],
    teamSpawns: { r: [[-33, 0, -27], [-33, 0, -14], [-33, 0, 0], [-33, 0, 14], [-33, 0, 27]], b: [[33, 0, -27], [33, 0, -14], [33, 0, 0], [33, 0, 14], [33, 0, 27]] }
  };
}

/* ---------- Petites villes : bâtiments où l'on peut entrer ---------- */
const SH = 3.5; // hauteur d'un étage
// Bâtiment : murs percés (portes au rez-de-chaussée, fenêtres), étages, escaliers intérieurs,
// toit plat (accessible si o.roof). Ajoute ses points de passage pour les bots dans N.
// o : { fl: étages, m: matériau, y: hauteur du sol, doors: côtés avec porte ('n' = -z, 's' = +z, 'e' = +x, 'w' = -x), roof, rm: matériau du toit }
function bld(L, N, cx, cz, w, d, o) {
  const fl = o.fl || 1, m = o.m || 'plasW', y0 = o.y || 0, t = 0.4, doors = o.doors || ['s'], rm = o.rm || 'concrete';
  const xi0 = cx - w / 2 + t, xi1 = cx + w / 2 - t, zi0 = cz - d / 2 + t, zi1 = cz + d / 2 - t;
  const base = doors.includes('n') && !doors.includes('s') ? 's' : 'n';
  const sw = f => (f % 2 ? (base === 'n' ? 's' : 'n') : base);
  const flights = fl - 1 + (o.roof ? 1 : 0), RUN = 4.2, BW = 1.4, x0 = xi0 + 1.2, hx1 = x0 + RUN + 0.3;
  const bandZ = s => s === 'n' ? [zi0, zi0 + BW + 0.1] : [zi1 - BW - 0.1, zi1];
  const midZ = s => s === 'n' ? zi0 + BW / 2 : zi1 - BW / 2;
  const P = (p, flag) => { N.pts.push(flag ? [...p, 1] : p); return N.pts.length - 1; };
  // Murs, étage par étage
  for (let f = 0; f < fl; f++) {
    const yb = y0 + f * SH;
    for (const side of ['n', 's', 'e', 'w']) {
      const ns = side === 'n' || side === 's', len = ns ? w : d - 2 * t, ops = [];
      const door = f === 0 && doors.includes(side), du = 0;
      if (door) ops.push([du - 0.9, du + 0.9, 0, 2.6]);
      const nw = Math.floor(len / 4.5);
      for (let i = 0; i < nw; i++) {
        const u = -len / 2 + len * (i + 0.5) / nw;
        if (door && Math.abs(u - du) < 2.2) continue;
        if (u - 0.75 < -len / 2 + 0.6 || u + 0.75 > len / 2 - 0.6) continue;
        ops.push([u - 0.75, u + 0.75, 1.1, 2.4]);
      }
      ops.sort((a, b) => a[0] - b[0]);
      const put = (u0, u1, h0, h1) => {
        if (u1 - u0 < 0.01 || h1 - h0 < 0.01) return;
        const uc = (u0 + u1) / 2;
        if (ns) L.push([cx + uc, yb + h0, side === 'n' ? cz - d / 2 + t / 2 : cz + d / 2 - t / 2, u1 - u0, h1 - h0, t, m]);
        else L.push([side === 'w' ? cx - w / 2 + t / 2 : cx + w / 2 - t / 2, yb + h0, cz + uc, t, h1 - h0, u1 - u0, m]);
      };
      let u = -len / 2;
      for (const [a, b, h0, h1] of ops) { put(u, a, 0, SH); put(a, b, 0, h0); put(a, b, h1, SH); u = b; }
      put(u, len / 2, 0, SH);
    }
  }
  // Planchers (et toit), percés au-dessus des escaliers
  const slab = (X0, X1, Z0, Z1, y, th, mm, hole) => {
    const R = (a, b, c, e) => { if (b - a > 0.01 && e - c > 0.01) L.push([(a + b) / 2, y, (c + e) / 2, b - a, th, e - c, mm]); };
    if (!hole) return R(X0, X1, Z0, Z1);
    const [hx0, hx1_, hz0, hz1] = hole;
    R(X0, X1, Z0, hz0); R(X0, X1, hz1, Z1); R(X0, hx0, hz0, hz1); R(hx1_, X1, hz0, hz1);
  };
  for (let k = 1; k <= fl; k++) {
    const roof = k === fl, f = k - 1, hasHole = f < flights, [hz0, hz1] = bandZ(sw(f));
    const hole = hasHole ? [x0, hx1, hz0, hz1] : null, top = y0 + k * SH;
    if (roof) {
      slab(cx - w / 2 - 0.15, cx + w / 2 + 0.15, cz - d / 2 - 0.15, cz + d / 2 + 0.15, top, 0.3, rm, hole ? [x0, hx1, sw(f) === 'n' ? cz - d / 2 - 0.15 + t + 0.15 : hz0, sw(f) === 'n' ? hz1 : cz + d / 2 + 0.15 - t - 0.15] : null);
      if (o.roof) {
        L.push([cx, top + 0.3, cz - d / 2 - 0.0, w + 0.3, 0.9, 0.3, m], [cx, top + 0.3, cz + d / 2, w + 0.3, 0.9, 0.3, m]);
        L.push([cx - w / 2, top + 0.3, cz, 0.3, 0.9, d - 0.3, m], [cx + w / 2, top + 0.3, cz, 0.3, 0.9, d - 0.3, m]);
      }
    } else slab(xi0, xi1, zi0, zi1, top - 0.3, 0.3, 'concrete', hole);
    if (hasHole) { // garde-corps le long du trou
      const ze = sw(f) === 'n' ? hz1 + 0.06 : hz0 - 0.06;
      L.push([(x0 + 0.8 + hx1) / 2, roof ? top + 0.3 : top, ze, hx1 - x0 - 0.8, 1, 0.12, 'metal']);
    }
  }
  // Escaliers
  for (let f = 0; f < flights; f++) stairs(L, x0, midZ(sw(f)), 1, 0, BW, 7, 'concrete', y0 + f * SH);
  // Points de passage : centre de chaque étage, bas et haut des escaliers, portes
  const away = s => s === 'n' ? Math.min(zi1 - 0.8, zi0 + BW + 1.2) : Math.max(zi0 + 0.8, zi1 - BW - 1.2);
  const centers = [];
  for (let f = 0; f <= fl - 1 + (o.roof ? 1 : 0); f++) {
    const yb = y0 + f * SH + (f === fl ? 0.3 : 0);
    const sideHere = f < flights ? sw(f) : sw(Math.max(0, f - 1));
    centers.push(P([Math.min(xi1 - 0.8, cx + 1.2), yb, (zi0 + zi1) / 2 + (sideHere === 'n' ? 1 : -1) * Math.min(1.2, (zi1 - zi0) / 2 - BW - 0.4)]));
  }
  for (let f = 0; f < flights; f++) {
    const yb = y0 + f * SH, s = sw(f), zm = midZ(s), yTop = y0 + (f + 1) * SH + (f + 1 === fl ? 0.3 : 0);
    const bot = P([Math.min(xi1 - 0.5, x0 + RUN + 0.7), yb, zm]);
    const top = P([xi0 + 0.6, yTop, zm], 1), out = P([xi0 + 0.6, yTop, away(s)]);
    N.links.push([bot, top], [top, out], [bot, centers[f]], [out, centers[f + 1]]);
  }
  for (const side of doors) {
    const dx = side === 'e' ? 1 : side === 'w' ? -1 : 0, dz = side === 's' ? 1 : side === 'n' ? -1 : 0;
    const ex = cx + dx * w / 2, ez = cz + dz * d / 2;
    const a = P([ex + dx * 1.3, y0, ez + dz * 1.3]), b = P([ex - dx * 1.3, y0, ez - dz * 1.3]);
    N.links.push([a, b], [b, centers[0]]);
  }
}
// Arbre : tronc et feuillage
function tree(L, x, z, y = 0, h = 2.6) { L.push([x, y, z, 0.5, h, 0.5, 'wood'], [x, y + h, z, 2.8, 1.8, 2.8, 'leaves'], [x, y + h + 1.8, z, 1.6, 0.9, 1.6, 'leaves']); }
function lamp(L, x, z, y = 0) { L.push([x, y, z, 0.25, 4, 0.25, 'metal'], [x, y + 4, z, 0.7, 0.3, 0.7, 'lamp']); }
function stall(L, x, z, aw) { L.push([x, 0, z, 3, 1, 1.4, 'wood'], [x - 1.45, 1, z - 0.6, 0.15, 1.5, 0.15, 'wood'], [x + 1.45, 1, z - 0.6, 0.15, 1.5, 0.15, 'wood'], [x, 2.5, z, 3.4, 0.15, 2, aw]); }
// Moitié ouest -> carte entière (symétrie gauche/droite), avec échange de matériaux pour varier.
function symX(L, N, H, HN, swap = {}) {
  for (const b of H) { L.push(b); if (b[0] !== 0) L.push([-b[0], b[1], b[2], b[3], b[4], b[5], swap[b[6]] || b[6]]); }
  const o = N.pts.length, map = [];
  HN.pts.forEach(p => { map.push(N.pts.length); N.pts.push(p); });
  const o2 = N.pts.length; HN.pts.forEach(p => N.pts.push(p[0] === 0 ? [p[0] + 0.01, ...p.slice(1)] : [-p[0], ...p.slice(1)]));
  for (const [a, b] of HN.links) N.links.push([o + a, o + b], [o2 + a, o2 + b]);
}
const mirX = l => l.map(([x, y, z]) => [-x, y, z]);

// Quartier : un carrefour, quatre pâtés de maisons avec immeubles, boutiques et maisons où entrer.
function mapQuartier() {
  const L = [], N = { pts: [], links: [] }, H = [], HN = { pts: [], links: [] };
  walls(L, 96, 80, 12, 'brick', 'asphalt');
  const y = 0.15;
  // Trottoirs des pâtés (côté ouest)
  H.push([-26.5, 0, -23, 41, y, 34, 'pave'], [-26.5, 0, 23, 41, y, 34, 'pave']);
  // Nord-ouest : immeuble de 3 étages (toit accessible) et boutique
  bld(H, HN, -34, -24, 14, 12, { fl: 3, roof: true, m: 'plasY', y, doors: ['s'] });
  bld(H, HN, -15, -26, 10, 9, { fl: 1, m: 'brick', y, doors: ['s', 'e'] });
  H.push([-15, y + 2.6, -20.9, 4.4, 0.15, 1.4, 'awnR']);
  H.push([-24, y, -12, 2, 2, 2, 'crate'], [-21.6, y, -12.4, 1.2, 1.2, 1.2, 'crate'], [-40, y, -10, 6, 1.1, 0.4, 'brick'], [-45.5, y, -26, 2.6, 2.6, 5, 'contR']);
  tree(H, -10, -10, y); tree(H, -27, -35, y);
  // Sud-ouest : maison à étage (toit accessible), garage, jardin
  bld(H, HN, -32, 24, 12, 10, { fl: 2, roof: true, m: 'plasB', y, doors: ['n'] });
  bld(H, HN, -14, 26, 9, 9, { fl: 1, m: 'plasW', y, doors: ['n', 'w'] });
  H.push([-23, y, 12, 10, 0.03, 6, 'grass'], [-23, y, 9.2, 10, 1.3, 0.7, 'hedge'], [-42, y, 12, 6, 1, 0.4, 'brick'], [-23, y, 33, 2, 1.2, 4, 'crate']);
  tree(H, -10, 11, y); tree(H, -44, 35, y);
  // Voitures dans les rues
  H.push([-22, 0, -3, 4.2, 1.4, 2, 'carR'], [-36, 0, 3, 4.2, 1.4, 2, 'carB'], [-12, 0, 3.2, 5, 2.2, 2.2, 'carB'], [-3, 0, -22, 2, 1.4, 4.2, 'carR'], [-3.2, 0, 28, 2, 1.4, 4.2, 'carB']);
  lamp(H, -8, -8, y); lamp(H, -8, 8, y); lamp(H, -30, -7, y); lamp(H, -30, 7, y);
  // Points de passage dans les rues et les cours
  for (const p of [[-44, 0, 0], [-30, 0, 0], [-18, 0, 0], [-8, 0, 0], [0, 0, -36], [0, 0, -22], [0, 0, -10], [0, 0, 10], [0, 0, 22], [0, 0, 36],
    [-43, y, -36], [-24, y, -36], [-8, y, -36], [-43, y, -15], [-24, y, -15], [-8, y, -16], [-43, y, 15], [-24, y, 17], [-8, y, 18], [-41, y, 33], [-30, y, 36], [-8, y, 36]]) HN.pts.push(p);
  symX(L, N, H, HN, { plasY: 'plasP', plasB: 'plasY', carR: 'carB', carB: 'carR', awnR: 'awnG' });
  // Rond-point central
  L.push([0, 0, 0, 5, 0.5, 5, 'pave'], [0, 0.5, 0, 1, 2.4, 1, 'concrete']);
  const sp = [[-44, 0, -3], [-44, 0, 3], [-34, y, -16], [-32, y, 17], [-24, y, -36], [-41, y, 33], [-15, y, -26], [-14, y, 26], [-34, y + 7, -26], [-8, y, -36], [-8, y, 36]];
  return {
    id: 'quartier', name: 'Quartier', sky: 0x9cc3e6, fog: 0xbcd4ea,
    env: { top: 0x3f74b8, hor: 0xc9dcee, low: 0x8a9aa8, sun: [0.5, 0.75, 0.35], sunCol: 0xfff2d8, clouds: 0.7 }, fogNear: 70, fogFar: 240,
    light: { hemi: 1.2, sun: 1.6, sunColor: 0xfff4e0 }, nightLamps: [[-8, 4.3, -8], [8, 4.3, 8], [-8, 4.3, 8], [8, 4.3, -8], [-30, 4.3, -7], [30, 4.3, 7], [-30, 4.3, 7], [30, 4.3, -7]],
    size: [96, 80], boxes: L, nav: N,
    spawns: [...sp, ...mirX(sp)],
    teamSpawns: { r: [[-44, 0, -3], [-44, 0, 3], [-43, y, -15], [-43, y, 15], [-34, y, -16]], b: mirX([[-44, 0, -3], [-44, 0, 3], [-43, y, -15], [-43, y, 15], [-34, y, -16]]) }
  };
}

// Centre-ville : grande place avec marché et fontaine, tour de l'horloge, café, mairie.
function mapCentre() {
  const L = [], N = { pts: [], links: [] }, H = [], HN = { pts: [], links: [] };
  walls(L, 100, 84, 14, 'brick', 'asphalt');
  const y = 0.15;
  // Pâtés ouest (trottoirs) et moitié ouest de la place
  H.push([-39, 0, -27.5, 22, y, 29, 'pave'], [-39, 0, 27.5, 22, y, 29, 'pave'], [-39, 0, 0, 22, y, 16, 'pave']);
  H.push([-9, 0, 0, 18, y, 28, 'pave'], [-9, 0, -33, 18, y, 18, 'pave'], [-9, 0, 33, 18, y, 18, 'pave']);
  // Café (terrasse) et mairie
  bld(H, HN, -38, -24, 12, 10, { fl: 2, roof: true, m: 'plasP', y, doors: ['e', 's'] });
  H.push([-31.4, y + 2.6, -24, 1.4, 0.15, 6, 'awnR']);
  for (const [x, z] of [[-29, -21], [-29, -27], [-34, -16.5]]) H.push([x, y, z, 1, 0.9, 1, 'wood']);
  bld(H, HN, -37, 24, 14, 12, { fl: 2, roof: true, m: 'plasW', y, doors: ['e'] });
  H.push([-29.2, y, 20, 0.6, 3.2, 0.6, 'concrete'], [-29.2, y, 28, 0.6, 3.2, 0.6, 'concrete']);
  // Parking couvert à l'ouest
  bld(H, HN, -41, 0, 10, 8, { fl: 1, roof: true, m: 'concrete', y, doors: ['e'] });
  H.push([-31, 0, -3, 2, 1.4, 4.2, 'carR'], [-31, 0, 4, 2, 1.4, 4.2, 'carB']);
  // Petits immeubles au nord et au sud de la place
  bld(H, HN, -10, -34, 10, 9, { fl: 1, m: 'plasY', y, doors: ['s'] });
  bld(H, HN, -10, 34, 10, 8, { fl: 2, m: 'brick', y, doors: ['n'] });
  // Marché sur la place
  stall(H, -11, -6, 'awnR'); stall(H, -11, 6, 'awnG'); stall(H, -5, -10, 'awnG'); stall(H, -5, 10, 'awnR');
  H.push([-16, y, 0, 1, 1, 4, 'crate'], [-15, y, -12, 2.5, 0.5, 0.7, 'wood'], [-15, y, 12, 2.5, 0.5, 0.7, 'wood']);
  tree(H, -17, -12.8, y); tree(H, -17, 12.8, y);
  // Voitures
  H.push([-23, 0, -14, 2, 1.4, 4.2, 'carB'], [-23.5, 0, 16, 2, 1.4, 4.2, 'carR'], [-12, 0, -21, 4.2, 1.4, 2, 'carR'], [-14, 0, 21.5, 5, 2.2, 2.2, 'carB']);
  lamp(H, -17.5, -13.5, y); lamp(H, -17.5, 13.5, y); lamp(H, -28.5, 0, y);
  for (const p of [[-23, 0, -36], [-23, 0, -24], [-23, 0, -8], [-23, 0, 8], [-23, 0, 24], [-23, 0, 36], [-40, 0, -10.5], [-40, 0, 10.5], [-30, 0, -10.5], [-30, 0, 10.5], [-6, 0, -19], [-6, 0, 19], [0.01, 0, -20], [0.01, 0, 20],
    [-14, y, -2], [-6, y, 0], [-14, y, -13], [-14, y, 13], [-3, y, -13], [-3, y, 13], [-45, y, -38], [-30, y, -38], [-45, y, 38], [-30, y, 38], [-17, y, -40], [-17, y, 40]]) HN.pts.push(p);
  symX(L, N, H, HN, { plasP: 'plasB', plasY: 'plasP', carR: 'carB', carB: 'carR', awnR: 'awnG', awnG: 'awnR' });
  // Fontaine et tour de l'horloge (au centre)
  L.push([0, y, 0, 6, 0.8, 6, 'concrete'], [0, y + 0.8, 0, 1.2, 2, 1.2, 'pave']);
  bld(L, N, 0, -36, 8, 8, { fl: 4, roof: true, m: 'brick', y, doors: ['s'] });
  L.push([0, y, 34, 3, 1.2, 1.2, 'wood']);
  const sp = [[-48.5, y, -6], [-48.5, y, 6], [-38, y, -24], [-37, y, 24], [-23, 0, -36], [-23, 0, 36], [-14, y, -2], [-10, y, -34], [-10, y, 34], [-41, y + 3.8, 0]];
  return {
    id: 'centre', name: 'Centre-ville', sky: 0xa8c8e0, fog: 0xc4d8e8,
    env: { top: 0x4a7ab8, hor: 0xd2e0ec, low: 0x9a9a98, sun: [-0.45, 0.72, 0.4], sunCol: 0xfff0d6, clouds: 0.65 }, fogNear: 70, fogFar: 250,
    light: { hemi: 1.2, sun: 1.6, sunColor: 0xfff2dc }, nightLamps: [[-17.5, 4.4, -13.5], [17.5, 4.4, 13.5], [-17.5, 4.4, 13.5], [17.5, 4.4, -13.5], [-28.5, 4.4, 0], [28.5, 4.4, 0]],
    size: [100, 84], boxes: L, nav: N,
    spawns: [...sp, ...mirX(sp), [0, y, -30]],
    teamSpawns: { r: [[-48.5, y, -6], [-48.5, y, 6], [-45, y, -38], [-45, y, 38], [-40, 0, -10.5]], b: mirX([[-48.5, y, -6], [-48.5, y, 6], [-45, y, -38], [-45, y, 38], [-40, 0, -10.5]]) }
  };
}

// Banlieue : maisons avec jardins, haies et clôtures, station-service, parc.
function mapBanlieue() {
  const L = [], N = { pts: [], links: [] }, H = [], HN = { pts: [], links: [] };
  walls(L, 104, 84, 10, 'hedge', 'asphalt');
  const y = 0.1;
  // Jardins (côté ouest)
  for (const z of [-24, 24]) H.push([-41, 0, z, 18, y, 34, 'grass'], [-14, 0, z, 16, y, 34, 'grass']);
  // Maisons
  bld(H, HN, -41, -26, 11, 9, { fl: 2, m: 'plasY', rm: 'tile', y, doors: ['s'] });
  bld(H, HN, -41, 26, 11, 9, { fl: 2, m: 'plasB', rm: 'tile', y, doors: ['n'] });
  bld(H, HN, -13, -28, 10, 9, { fl: 1, roof: true, m: 'plasW', rm: 'tile', y, doors: ['s', 'e'] });
  bld(H, HN, -13, 27, 10, 9, { fl: 2, roof: true, m: 'plasP', rm: 'tile', y, doors: ['n'] });
  // Clôtures (avec un portail) et haies
  for (const z of [-7.6, 7.6]) {
    H.push([-46, y, z, 8, 1, 0.2, 'wood'], [-35, y, z, 8, 1, 0.2, 'wood']);
    H.push([-18.5, y, z, 7, 1, 0.2, 'wood'], [-9, y, z, 6, 1, 0.2, 'wood']);
  }
  H.push([-31.6, y, -31, 0.8, 1.5, 14, 'hedge'], [-22.4, y, 31, 0.8, 1.5, 14, 'hedge']);
  // Voitures dans les allées et dans la rue
  H.push([-34, y, -14, 2, 1.4, 4.2, 'carR'], [-10, y, 13, 2, 1.4, 4.2, 'carB'], [-24, 0, -3, 4.2, 1.4, 2, 'carB'], [-44, 0, 3, 4.2, 1.4, 2, 'carR']);
  // Cabane de jardin, bac à sable, trampoline (bloc), bois coupé
  H.push([-47, y, -38, 3, 2.4, 3, 'wood'], [-20, y, 37, 3, 0.4, 3, 'sand'], [-47, y, 14, 2, 1, 1, 'wood'], [-20, y, -16, 1.2, 1.2, 1.2, 'crate']);
  tree(H, -36, -38, y); tree(H, -22, -38, y); tree(H, -36, 38, y); tree(H, -6, 38, y); tree(H, -30, 14, y);
  lamp(H, -30, -6); lamp(H, -30, 6);
  for (const p of [[-48, 0, 0], [-36, 0, 0], [-24, 0, 0], [-12, 0, 0], [-29.5, 0, -6], [-29.5, 0, 6],
    [-47, y, -14], [-37.5, y, -14], [-41, y, -38], [-47, y, -30], [-20, y, -14], [-8, y, -14], [-20, y, -38], [-6, y, -38],
    [-44, y, 11], [-35, y, 14], [-41, y, 38], [-20, y, 14], [-8, y, 14], [-16, y, 38], [-30, y, 38], [-30, y, -38]]) HN.pts.push(p);
  // Portails des clôtures : ouvertures en x = -41 et x = -13 (rien à ajouter)
  symX(L, N, H, HN, { plasY: 'plasP', plasB: 'plasW', plasW: 'plasB', plasP: 'plasY', carR: 'carB', carB: 'carR' });
  // Station-service au nord, parc au sud (au centre)
  for (const [x, z] of [[-5, -10], [5, -10], [-5, -17], [5, -17]]) L.push([x, 0, z, 0.5, 4, 0.5, 'metal']);
  L.push([0, 4, -13.5, 12, 0.4, 9, 'awnR'], [-2, 0, -13.5, 0.9, 1.6, 1.4, 'metal'], [2, 0, -13.5, 0.9, 1.6, 1.4, 'metal'], [3.5, 0, -11.5, 2, 1.4, 4.2, 'carB']);
  bld(L, N, 0, -29, 10, 8, { fl: 1, roof: true, m: 'plasW', doors: ['s'] });
  L.push([0, 0, 22, 12, y, 28, 'grass'], [-4, y, 13, 2, 1.4, 0.8, 'hedge'], [4, y, 13, 2, 1.4, 0.8, 'hedge']);
  for (const [x, z] of [[-2.5, 22.5], [2.5, 22.5], [-2.5, 27.5], [2.5, 27.5]]) L.push([x, y, z, 0.3, 2.8, 0.3, 'wood']);
  L.push([0, y + 2.8, 25, 6.2, 0.3, 6.2, 'roof'], [0, y, 34, 3, 0.5, 0.8, 'wood'], [-4, y, 18, 1.4, 1.4, 1.4, 'crate']);
  tree(L, -5, 31, y); tree(L, 5, 31, y);
  for (const p of [[0.01, 0, 0], [0.01, 0, -7], [-8, y, -13.5], [8, y, -13.5], [0.01, y, 17], [0.01, y, 25], [-5, y, 36], [5, y, 36]]) N.pts.push(p);
  const sp = [[-50, 0, -2], [-50, 0, 2], [-41, y, -18], [-41, y, 18], [-13, y, -19], [-13, y, 20], [-44, y, -38], [-16, y, 38], [-41, y + 3.5, -26]];
  return {
    id: 'banlieue', name: 'Banlieue', sky: 0xa6d0ee, fog: 0xc8e2f2,
    env: { top: 0x3a86d0, hor: 0xcfe6f4, low: 0x8aa080, sun: [0.35, 0.8, -0.4], sunCol: 0xfff6e2, clouds: 0.55 }, fogNear: 70, fogFar: 250,
    light: { hemi: 1.3, sun: 1.6, sunColor: 0xfff6e4 }, nightLamps: [[-30, 4.3, -6], [30, 4.3, 6], [-30, 4.3, 6], [30, 4.3, -6], [0, 3.8, -13.5]],
    size: [104, 84], boxes: L, nav: N,
    spawns: [...sp, ...mirX(sp), [0, y, 37], [0, 0, -38]],
    teamSpawns: { r: [[-50, 0, -2], [-50, 0, 2], [-47, y, -14], [-44, y, 11], [-41, y, -38]], b: mirX([[-50, 0, -2], [-50, 0, 2], [-47, y, -14], [-44, y, 11], [-41, y, -38]]) }
  };
}

// Arène urbaine : la taille de l'Arène, avec quatre petits bâtiments aux coins.
function mapCour() {
  const L = [], N = { pts: [], links: [] };
  walls(L, 44, 44, 9, 'wall', 'pave');
  L.push([0, 0, 0, 6, 1.5, 6, 'metal']);
  stairs(L, 3, 0, 1, 0, 2, 3, 'metal'); stairs(L, -3, 0, -1, 0, 2, 3, 'metal');
  stairs(L, 0, 3, 0, 1, 2, 3, 'metal'); stairs(L, 0, -3, 0, -1, 2, 3, 'metal');
  mirror4(L, [7.5, 0, 7.5, 2, 4, 2, 'concrete']);
  mirror4(L, [16, 0, 4, 4, 1.2, 1, 'accent']); mirror4(L, [4, 0, 16, 1, 1.2, 4, 'accent']);
  // Bâtiments : un à étage par équipe (toit accessible), un bas par équipe
  bld(L, N, 15, -15, 9, 9, { fl: 2, roof: true, m: 'plasY', doors: ['w', 's'] });
  bld(L, N, -15, 15, 9, 9, { fl: 2, roof: true, m: 'plasB', doors: ['e', 'n'] });
  bld(L, N, -15, -15, 9, 9, { fl: 1, m: 'brick', doors: ['e', 's'] });
  bld(L, N, 15, 15, 9, 9, { fl: 1, m: 'brick', doors: ['w', 'n'] });
  L.push([-8.5, 0, -18.5, 3, 2, 1, 'wood'], [8.5, 0, 18.5, 3, 2, 1, 'wood'], [19.5, 0, -4, 1.4, 1.4, 1.4, 'crate'], [-19.5, 0, 4, 1.4, 1.4, 1.4, 'crate']);
  for (const p of [[0, 0, -19], [0, 0, 19], [-19, 0, 0], [19, 0, 0], [-8, 0, -4], [8, 0, 4], [-4, 0, 8], [4, 0, -8], [10, 0, 0], [-10, 0, 0], [0, 0, 10], [0, 0, -10], [0, 1.5, 0]]) N.pts.push(p);
  N.links.push([N.pts.length - 1, N.pts.length - 2], [N.pts.length - 1, N.pts.length - 3], [N.pts.length - 1, N.pts.length - 4], [N.pts.length - 1, N.pts.length - 5]);
  return {
    id: 'cour', name: 'Arène urbaine', sky: 0xb4cfe0, fog: 0xc8dce8,
    env: { top: 0x3c86b8, hor: 0xcde2ea, low: 0x8a9a98, sun: [-0.35, 0.8, 0.45], sunCol: 0xfff6e0, clouds: 0.5 }, size: [44, 44], boxes: L, nav: N,
    light: { hemi: 1.2, sun: 1.5, sunColor: 0xfff4e0 },
    spawns: [[-19, 0, -6], [19, 0, 6], [-6, 0, 19], [6, 0, -19], [0, 0, -19], [0, 0, 19], [-19, 0, 0], [19, 0, 0], [0, 1.5, 0], [15, 0, -15], [-15, 0, 15], [-15, 0, -15], [15, 0, 15]],
    teamSpawns: { r: [[-6, 0, -19.5], [0, 0, -19.5], [6, 0, -19.5], [-15, 0, -15], [15, 0, -15]], b: [[-6, 0, 19.5], [0, 0, 19.5], [6, 0, 19.5], [-15, 0, 15], [15, 0, 15]] }
  };
}

// Heure de la journée choisie dans le salon (auto = celle de la carte).
export const TODS = [['auto', 'Auto'], ['jour', 'Jour'], ['soir', 'Coucher'], ['nuit', 'Nuit']];
const TOD = {
  jour: { env: { top: 0x3f74b8, hor: 0xb9d2ea, low: 0x8a9aa8, sun: [0.45, 0.8, 0.3], sunCol: 0xfff2d8, clouds: 0.7 }, light: { hemi: 1.2, sun: 1.5, sunColor: 0xffffff }, sky: 0x8fb4d8, fog: 0xa9c4de, fogNear: 60, fogFar: 220 },
  soir: { env: { top: 0x4a5c9c, hor: 0xffb98a, low: 0x9a7a70, sun: [-0.8, 0.22, 0.35], sunCol: 0xffb070, clouds: 0.55 }, light: { hemi: 1.0, sun: 1.9, sunColor: 0xffc48a }, sky: 0xf2b38a, fog: 0xf0c4a0, fogNear: 60, fogFar: 220 },
  nuit: { env: { top: 0x03060f, hor: 0x1e2a4a, low: 0x0a0e18, sun: [0.35, 0.55, -0.6], sunCol: 0xc8d4ff, clouds: 0.25, stars: 0.9, moon: true }, light: { hemi: 0.5, sun: 0.4, sunColor: 0x8fa6ff }, sky: 0x121a2c, fog: 0x18213a, fogNear: 40, fogFar: 160 }
};
export function timed(map, tod) {
  const T = TOD[tod]; if (!T || !map) return map;
  const M = Object.assign({}, map, { env: T.env, sky: T.sky, fog: T.fog, fogNear: T.fogNear, fogFar: T.fogFar, tod });
  M.light = Object.assign({}, T.light, { lamps: (map.light && map.light.lamps) || [] });
  // La nuit : des lampadaires (lampe + lumière) aux quatre coins du centre, s'il n'y en a pas déjà
  if (tod === 'nuit' && !M.light.lamps.length && map.nightLamps) M.light.lamps = map.nightLamps;
  if (tod === 'nuit' && !M.light.lamps.length) {
    const [w, h] = map.size, pts = [[w / 4, h / 4], [-w / 4, h / 4], [w / 4, -h / 4], [-w / 4, -h / 4], [0, 0]];
    M.light.lamps = pts.map(([x, z]) => [x, 4.3, z]);
    M.boxes = map.boxes.concat(pts.flatMap(([x, z]) => [[x, 0, z, 0.25, 4, 0.25, 'metal'], [x, 4, z, 0.7, 0.3, 0.7, 'lamp']]));
  }
  if (tod !== 'nuit' && map.light && map.light.lamps && map.light.lamps.length) M.light.lamps = [];
  return M;
}

export const MAPS = { warehouse: mapWarehouse(), rooftops: mapRooftops(), arena: mapArena(), night: mapNight(), base: mapBase(), beach: mapBeach(), snow: mapSnow(), site: mapSite(), quartier: mapQuartier(), centre: mapCentre(), banlieue: mapBanlieue(), cour: mapCour() };

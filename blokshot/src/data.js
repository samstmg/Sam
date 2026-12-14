// Blokshot : armes, modes et cartes.

// Armes. dmg = dégâts par balle, head = multiplicateur tête, rate = secondes entre deux tirs,
// spread = dispersion (radians) à l'arrêt, move = dispersion ajoutée en mouvement.
export const WEAPONS = {
  pistol: { id: 'pistol', name: 'P-9', type: 'Pistolet', slot: 2, dmg: 26, head: 2, rate: 0.17, mag: 12, reload: 1.1, spread: 0.008, move: 0.02, range: 90, auto: false, recoil: 0.022, speed: 1.0, sound: [1400, 0.09] },
  smg: { id: 'smg', name: 'Vipère', type: 'Mitraillette', slot: 1, dmg: 17, head: 1.6, rate: 0.068, mag: 32, reload: 1.5, spread: 0.022, move: 0.02, range: 70, auto: true, recoil: 0.011, speed: 1.06, sound: [1900, 0.06] },
  rifle: { id: 'rifle', name: 'Faucon', type: "Fusil d'assaut", slot: 1, dmg: 25, head: 1.8, rate: 0.1, mag: 30, reload: 1.9, spread: 0.009, move: 0.035, range: 120, auto: true, recoil: 0.015, speed: 0.97, sound: [900, 0.09] },
  shotgun: { id: 'shotgun', name: 'Bourrasque', type: 'Fusil à pompe', slot: 1, dmg: 13, pellets: 9, head: 1.4, rate: 0.8, mag: 6, reload: 2.1, spread: 0.075, move: 0.02, range: 32, auto: false, recoil: 0.07, speed: 1.0, sound: [500, 0.16] },
  sniper: { id: 'sniper', name: 'Longue-Vue', type: 'Sniper', slot: 1, dmg: 90, head: 2.5, rate: 1.15, mag: 5, reload: 2.5, spread: 0.0, hip: 0.1, move: 0.08, range: 250, auto: false, recoil: 0.09, speed: 0.92, zoom: true, sound: [300, 0.22] },
  knife: { id: 'knife', name: 'Lame', type: 'Couteau', slot: 3, dmg: 55, head: 1, rate: 0.45, mag: Infinity, reload: 0, spread: 0, move: 0, range: 2.4, auto: true, recoil: 0, speed: 1.12, melee: true, sound: [0, 0] }
};
export const PRIMARIES = ['rifle', 'smg', 'shotgun', 'sniper'];

export const MODES = {
  ffa: { id: 'ffa', name: 'Chacun pour soi', desc: 'Tout le monde contre tout le monde. Premier à 25 éliminations.', limit: 25, time: 360, teams: false },
  tdm: { id: 'tdm', name: 'Équipes', desc: 'Rouges contre Bleus. Première équipe à 40 éliminations.', limit: 40, time: 480, teams: true },
  gun: { id: 'gun', name: 'Course aux armes', desc: 'Chaque élimination te donne une nouvelle arme. Le premier qui gagne au couteau remporte la partie.', limit: 0, time: 480, teams: false },
  snipe: { id: 'snipe', name: 'Snipers', desc: 'Sniper et couteau seulement. Une balle suffit.', limit: 20, time: 360, teams: false }
};
// Course aux armes : arme par niveau, et éliminations pour passer au suivant.
export const GUN_LADDER = ['pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'knife'];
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
function walls(list, sx, sz, h, m) {
  list.push([0, -1, 0, sx + 2, 1, sz + 2, 'floor']);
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
    id: 'warehouse', name: 'Entrepôt', sky: 0x8fb4d8, fog: 0x8fb4d8, size: [64, 48], boxes: L,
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
    id: 'rooftops', name: 'Toits', sky: 0xf2b38a, fog: 0xf0c4a0, size: [70, 70], boxes: L,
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
    id: 'arena', name: 'Arène', sky: 0x9cc9b9, fog: 0xa9d1c3, size: [44, 44], boxes: L,
    spawns: [[-19, 0, -19], [19, 0, 19], [-19, 0, 19], [19, 0, -19], [0, 0, -19], [0, 0, 19], [-19, 0, 0], [19, 0, 0], [0, 1.5, 0]],
    teamSpawns: { r: [[-6, 0, -19], [0, 0, -19], [6, 0, -19], [-12, 0, -19], [12, 0, -19]], b: [[-6, 0, 19], [0, 0, 19], [6, 0, 19], [-12, 0, 19], [12, 0, 19]] }
  };
}

export const MAPS = { warehouse: mapWarehouse(), rooftops: mapRooftops(), arena: mapArena() };

// Moteur du match : physique du ballon, joueurs, règles du five, intelligence des bots.
// Ne dépend pas de three.js : tourne chez l'hôte (ou en solo), les invités reçoivent des images du match.
import { HL, HW, GW, GH, GD, ZR, PEN, BR, PR, WALL_H, DIFFS, TRICKS, CELEBS } from './data.js';

export const DT = 1 / 60;
export const GOAL_T = 8.6; // durée après un but : célébration puis ralenti
const G = 9.81;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hyp = Math.hypot;
const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

export const ROLES = ['gk', 'dc', 'ag', 'ad', 'pt'];
export const ROLE_N = { gk: 'Gardien', dc: 'Défenseur', ag: 'Ailier gauche', ad: 'Ailier droit', pt: 'Pointe' };
const FORM = { gk: [-0.93, 0], dc: [-0.52, 0], ag: [-0.12, -0.55], ad: [-0.12, 0.55], pt: [0.3, 0] };
// Animations (codes partagés avec le rendu)
export const A = { RUN: 0, KICK: 1, PASS: 2, TACKLE: 3, STUMBLE: 4, DIVE: 5, HOLD: 6, TRICK: 7, CELEB: 8, CHARGE: 9, HEAD: 10, THROW: 11, LOB: 12, FALL: 13 };
// Boutons (masque envoyé par chaque joueur humain)
export const BTN = { PASS: 1, SHOOT: 2, LOB: 4, ONE2: 8, SPRINT: 16, SWITCH: 32, TRICK: 64, JOCK: 128 };

// Freinage du ballon qui roule : dv/dt = -(C0 + C1 v) (gazon synthétique)
const C0 = 1.0, C1 = 0.22;
function rollDist(v0, vf) { return (v0 - vf) / C1 - (C0 / (C1 * C1)) * Math.log((C0 + C1 * v0) / (C0 + C1 * vf)); }
// Vitesse de départ pour parcourir d en T secondes, et vitesse à l'arrivée
const K_ROLL = C0 / C1;
function rollV0(d, T) { return (d + K_ROLL * T) * C1 / (1 - Math.exp(-C1 * T)) - K_ROLL; }
function rollVa(v0, T) { return (v0 + K_ROLL) * Math.exp(-C1 * T) - K_ROLL; }
function passSpeed(d, vf) { let lo = vf, hi = 32; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (rollDist(m, vf) < d) lo = m; else hi = m; } return (lo + hi) / 2; }

export class Match {
  // roster : 10 places { name, team, role, st, ap, num, human, tricks, celeb, lv }
  constructor({ roster, halfLen = 180, diff = 1, teams, training = null }) {
    this.training = training; if (training) halfLen = 1e9;
    this.halfLen = halfLen; this.diff = diff; this.D = DIFFS[diff]; this.teams = teams;
    this.t = 0; this.clock = 0; this.half = 1; this.score = [0, 0]; this.events = [];
    this.poss = [0, 0]; this.firstKick = Math.random() < 0.5 ? 0 : 1;
    this.P = roster.map((r, i) => ({
      i, team: r.team, role: r.role, gk: r.role === 'gk', name: r.name, num: r.num, st: r.st, ap: r.ap, lv: r.lv || 1,
      human: r.human || null, tricks: r.tricks || TRICKS.slice(0, 1 + diff + (diff > 1 ? 1 : 0)).map(t => t.id),
      celeb: r.celeb || CELEBS[Math.floor(Math.random() * 4)].id,
      x: 0, z: 0, vx: 0, vz: 0, face: 0, stam: 1, maxStam: 1, wx: 0, wz: 0, spr: false,
      act: null, stun: 0, kickCd: 0, protect: 0, fooled: 0, touchPh: 0,
      anim: A.RUN, animT: 0, animV: 0,
      inp: { mx: 0, mz: 0, b: 0, tk: 0 }, prevB: 0, charge: -1,
      ai: { dec: 0, dir: [1, 0], tx: 0, tz: 0, tT: 0, tackCd: 0, ret: -1, hold: 0, seen: -1, act: null },
      s: { g: 0, a: 0, sh: 0, pa: 0, pok: 0, tk: 0, sv: 0 }
    }));
    // Joueur contrôlé par chaque humain (en solo, on peut changer de joueur)
    this.ctl = {}; for (const p of this.P) if (p.human) this.ctl[p.human] = p.i;
    this.teamCtl = {}; // humain → true s'il peut changer de joueur
    this.b = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, wy: 0, owner: -1, hands: -1, last: -1, lastT: -9, prev: -1, prevT: -9, passFrom: -1, retTo: -1, to: -1, retT: -9, noTouch: -1, noTouchT: 0, handsT: 0 };
    // Entraînement : seuls les humains, le gardien adverse (et un défenseur si demandé) sont sur le terrain
    this.L = this.P.filter(p => !training || p.human || (p.team === 1 && (p.gk || (training.def && p.role === 'dc'))));
    for (const p of this.P) if (!this.L.includes(p)) { p.off = true; p.x = (p.i - 5) * 2; p.z = HW + 40; }
    this.train = { goals: 0, shots: 0, tricks: 0, idle: 0 };
    if (training) { this.firstKick = 0; this.trainReset(); return; }
    this.kickoff(this.firstKick);
    this.events = []; this.phase = 'intro'; this.pt = 0; // présentation des équipes avant le coup d'envoi
  }
  trainReset() {
    const me = this.L.find(p => p.human), s = this.side(0), b = this.b;
    me.x = s * (1 + Math.random() * 7); me.z = (Math.random() - 0.5) * 12; me.vx = me.vz = 0; me.face = s > 0 ? 0 : Math.PI; me.act = null; me.stun = 0; me.kickCd = 0;
    for (const p of this.L) if (p.team === 1) { p.act = null; p.stun = 0; p.vx = p.vz = 0; if (p.gk) { p.x = s * (HL - 1); p.z = 0; } else { p.x = s * (HL - ZR - 2.5); p.z = me.z * 0.4; } }
    Object.assign(b, { x: me.x + s * 0.5, y: BR, z: me.z, vx: 0, vy: 0, vz: 0, wy: 0, owner: me.i, hands: -1, passFrom: -1, retTo: -1, to: -1 });
    this.phase = 'play'; this.pt = 0; this.train.idle = 0;
  }

  side(team) { return (team === 0 ? 1 : -1) * (this.half === 2 ? -1 : 1); } // sens d'attaque (+1 : vers x positif)
  ev(...a) { this.events.push(a); }
  mates(p) { return this.L.filter(q => q.team === p.team && q !== p); }
  opps(p) { return this.L.filter(q => q.team !== p.team); }
  gkOf(team) { return this.P.find(q => q.team === team && q.gk); }
  progress() { return clamp(((this.half - 1) * this.halfLen + this.clock) / (2 * this.halfLen), 0, 1); }

  /* ---------- Coups d'envoi et phases arrêtées ---------- */
  place(team, kicker) {
    const s = this.side(team);
    for (const p of this.L) {
      const ps = this.side(p.team); let [u, v] = FORM[p.role];
      u = Math.min(u, -0.12); if (p.role === 'pt') u = p.team === team ? -0.03 : -0.22;
      p.x = ps * u * HL; p.z = v * HW; p.vx = p.vz = 0; p.face = ps > 0 ? 0 : Math.PI;
      p.act = null; p.stun = 0; p.kickCd = 0; p.anim = A.RUN; p.charge = -1;
      if (p.team === team && p.role === 'pt') { p.x = -s * 0.45; p.z = 0; }
    }
  }
  kickoff(team) {
    this.place(team);
    const k = this.L.find(p => p.team === team && p.role === 'pt');
    Object.assign(this.b, { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, wy: 0, owner: k.i, hands: -1, passFrom: -1, retTo: -1 });
    this.setp = { kind: 'kickoff', team, taker: k.i, x: 0, z: 0 };
    this.phase = 'kickoff'; this.pt = 0;
    this.ev('whistle', 1);
  }
  freeKick(team, x, z, pen) {
    const s = this.side(team), og = s * HL; // but attaqué
    if (pen) { x = og - s * PEN; z = 0; }
    else { // jamais dans une surface, ni collé aux murs
      for (const sg of [-1, 1]) { const d = hyp(x - sg * HL, z); if (d < ZR + 1) { const k = (ZR + 1) / Math.max(d, 0.01); x = sg * HL + (x - sg * HL) * k; z *= k; } }
      x = clamp(x, -HL + 1, HL - 1); z = clamp(z, -HW + 1, HW - 1);
    }
    let taker = null, bd = 1e9;
    for (const p of this.L) if (p.team === team && !p.gk) { const d = hyp(p.x - x, p.z - z); if (d < bd) { bd = d; taker = p; } }
    // Le tireur choisi par un humain : son joueur s'il est de l'équipe
    for (const h in this.ctl) { const p = this.P[this.ctl[h]]; if (p.team === team && !p.gk && (pen || bd > 0)) { if (hyp(p.x - x, p.z - z) < 12 || pen) taker = p; } }
    const a = Math.atan2(-z * 0.3, og - x);
    taker.x = x - Math.cos(a) * 0.55; taker.z = z - Math.sin(a) * 0.55; taker.face = a; taker.vx = taker.vz = 0;
    Object.assign(this.b, { x, y: BR, z, vx: 0, vy: 0, vz: 0, wy: 0, owner: taker.i, hands: -1, passFrom: -1, retTo: -1 });
    for (const p of this.L) { p.act = null; p.stun = 0; p.charge = -1; }
    if (pen) {
      const gk = this.gkOf(1 - team); gk.x = og - s * 0.3; gk.z = 0; gk.vx = gk.vz = 0;
      for (const p of this.L) if (p !== taker && p !== gk) { p.x = clamp(-s * 2 + (p.x - og) * 0 + og - s * (PEN + 4 + Math.random() * 3), -HL + 1, HL - 1); p.z = (p.i % 5 - 2) * 2.2; }
    }
    this.setp = { kind: pen ? 'pen' : 'fk', team, taker: taker.i, x, z };
    this.phase = pen ? 'pen' : 'fk'; this.pt = 0;
    this.ev('whistle', pen ? 2 : 1);
    this.ev('msg', pen ? 'PENALTY !' : 'Coup franc', 1.6);
  }
  foul(byTeam, x, z) {
    this.ev('foul');
    const vt = 1 - byTeam;
    // Faute dans la surface (près du but) : penalty
    this.freeKick(vt, x, z, false);
  }
  gkBall(team, msg) { // relance du gardien (ballon dans les mains)
    const g = this.gkOf(team), sg = -this.side(team);
    g.x = sg * (HL - 1.6); g.z = 0; g.vx = g.vz = 0; g.face = sg > 0 ? Math.PI : 0;
    Object.assign(this.b, { owner: -1, hands: g.i, vx: 0, vy: 0, vz: 0, handsT: this.t, passFrom: -1, retTo: -1 });
    this.touch(g);
    for (const p of this.L) if (!p.gk) { const d = hyp(p.x - sg * HL, p.z); if (d < ZR + 1.5) { const k = (ZR + 1.5) / Math.max(d, 0.01); p.x = sg * HL + (p.x - sg * HL) * k; p.z *= k; } }
    this.ev('whistle', 1); if (msg) this.ev('msg', msg, 1.8);
  }

  /* ---------- Tour de simulation ---------- */
  step(dt = DT) {
    this.t += dt; this.pt += dt;
    const b = this.b;
    if (this.phase === 'play') {
      this.clock += dt;
      const o = b.owner >= 0 ? b.owner : b.hands; if (o >= 0) this.poss[this.P[o].team] += dt;
      if (this.clock >= this.halfLen && !(Math.abs(b.x) > HL - 3 && Math.abs(b.z) < GW + 2 && hyp(b.vx, b.vz) > 5)) this.endHalf();
    }
    this.chasers();
    for (const p of this.L) { if (p.human) this.readInput(p); else this.ai(p, dt); }
    for (const p of this.L) this.move(p, dt);
    this.collide();
    this.ball(dt);
    if (this.phase === 'play' || this.phase === 'kickoff' || this.phase === 'fk' || this.phase === 'pen') { this.touches(dt); this.keepers(); }
    this.rules();
    this.phases(dt);
  }
  endHalf() {
    this.ev('whistle', 3);
    if (this.half === 1) { this.phase = 'half'; this.pt = 0; this.ev('msg', 'MI-TEMPS', 3); }
    else { this.phase = 'end'; this.pt = 0; this.ev('msg', 'FIN DU MATCH', 4); this.ev('end'); }
    this.b.owner = -1;
  }
  phases(dt) {
    const ph = this.phase, sp = this.setp;
    if (this.training) {
      const b = this.b, me = this.L.find(p => p.human);
      if (ph === 'goal' && this.pt > 2.2) this.trainReset();
      else if (ph === 'play') {
        const lost = (b.hands >= 0 && this.t - b.handsT > 1.2) || (b.owner >= 0 && this.P[b.owner].team === 1) || (b.owner < 0 && b.hands < 0 && hyp(b.x - me.x, b.z - me.z) > 3 && hyp(b.vx, b.vz) < 1.5);
        this.train.idle = lost ? this.train.idle + dt : 0;
        if (this.train.idle > (b.hands >= 0 ? 0.01 : 1.6)) this.trainReset();
      }
      return;
    }
    if (ph === 'intro' && this.pt > 4.4) { this.phase = 'kickoff'; this.pt = 0; this.ev('whistle', 1); this.ev('msg', 'Coup d\'envoi !', 1.4); }
    else if (ph === 'goal' && this.pt > GOAL_T) {
      if (this.clock >= this.halfLen) this.endHalf(); else this.kickoff(this.goalTeam === 0 ? 1 : 0);
    } else if (ph === 'half' && this.pt > 3.5) { this.half = 2; this.clock = 0; this.kickoff(1 - this.firstKick); }
    else if ((ph === 'kickoff' || ph === 'fk' || ph === 'pen') && this.b.owner !== sp.taker && this.b.hands < 0) { this.phase = 'play'; this.pt = 0; }
    else if ((ph === 'kickoff' || ph === 'fk') && this.pt > 9) { const p = this.P[sp.taker]; this.passTo(p, this.bestMate(p, Math.cos(p.face), Math.sin(p.face), false) || this.mates(p)[0], false); }
    else if (ph === 'pen' && this.pt > 9) this.shoot(this.P[sp.taker], 0.7, Math.random() < 0.5 ? -0.7 : 0.7);
  }

  /* ---------- Règles : buts, surfaces ---------- */
  rules() {
    const b = this.b;
    if (this.phase === 'play' || this.phase === 'kickoff' || this.phase === 'fk' || this.phase === 'pen') {
      for (const sg of [-1, 1]) {
        if (sg * b.x > HL + BR && Math.abs(b.z) < GW && b.y < GH) {
          const team = this.side(0) === sg ? 0 : 1; // équipe qui attaque ce but
          this.goal(team);
          return;
        }
      }
    }
    if (this.phase !== 'play') return;
    if (b.hands >= 0 && this.t - b.handsT > 6) { const g = this.P[b.hands], bp = this.bestPass(g); this.gkThrow(g, bp ? bp.q : null, -Math.sign(g.x) || 1, 0); }
    // Surfaces : interdites aux joueurs de champ
    for (const p of this.L) {
      if (p.gk) continue;
      for (const sg of [-1, 1]) {
        const d = hyp(p.x - sg * HL, p.z);
        if (d >= ZR) continue;
        const own = -this.side(p.team) === sg;
        if (p.human && this.ctl[p.human] === p.i) {
          if (d > ZR - 0.4) continue; // tolérance : on peut mordre la ligne
          // Faute seulement s'il joue le ballon dans la surface ; sinon on le repousse dehors
          const plays = b.owner === p.i || (b.last === p.i && this.t - b.lastT < 0.05);
          if (plays && !own) { this.ev('msg', 'Surface interdite : relance du gardien', 2); this.gkBall(1 - p.team); return; }
          if (plays && own) { this.ev('msg', 'Défenseur dans la surface : penalty', 1.5); this.freeKick(1 - p.team, 0, 0, true); return; }
        }
        const k = ZR / Math.max(d, 0.01); p.x = sg * HL + (p.x - sg * HL) * k; p.z *= k;
      }
    }
  }
  goal(team) {
    const b = this.b;
    let sc = b.last >= 0 ? this.P[b.last] : null, own = false;
    if (sc && sc.team !== team) own = true;
    if (sc && !own) sc.s.g++;
    let as = null;
    if (!own && b.prev >= 0 && b.prev !== b.last && this.P[b.prev].team === team && b.lastT - b.prevT < 8) { as = this.P[b.prev]; as.s.a++; }
    this.score[team]++; if (this.training) this.train.goals++;
    this.goalTeam = team; this.phase = 'goal'; this.pt = 0;
    this.scorer = sc && !own ? sc.i : -1;
    if (sc && !own) { sc.act = { k: 'celeb', t: 0, dur: 4.2 }; sc.anim = A.CELEB; sc.animT = 0; sc.animV = Math.max(0, CELEBS.findIndex(c => c.id === sc.celeb)); }
    b.owner = -1; b.hands = -1;
    this.ev('goal', team, sc ? sc.i : -1, as ? as.i : -1, own ? 1 : 0);
  }

  /* ---------- Contrôles des humains ---------- */
  readInput(p) {
    const ctrl = this.ctl[p.human];
    if (ctrl !== p.i) { this.ai(p, DT); return; } // joueur que l'humain ne contrôle pas (changement de joueur)
    const I = p.inp, b = this.b;
    p.wx = I.mx; p.wz = I.mz; p.spr = !!(I.b & BTN.SPRINT); p.jock = false; p.callPress = false; p.stance = false; p.shield = false;
    const pr = I.b & ~p.prevB, rel = ~I.b & p.prevB; p.prevB = I.b;
    if (pr & BTN.SWITCH) this.switchPlayer(p.human);
    if (this.phase === 'goal' || this.phase === 'half' || this.phase === 'end' || this.phase === 'intro') { p.wx = p.wz = 0; return; }
    const m = hyp(I.mx, I.mz); let dx = m > 0.2 ? I.mx / m : Math.cos(p.face), dz = m > 0.2 ? I.mz / m : Math.sin(p.face);
    if ((this.phase === 'kickoff' || this.phase === 'fk' || this.phase === 'pen') && this.setp.taker === p.i) { p.wx = p.wz = 0; if (m > 0.2) p.face = Math.atan2(dz, dx); }
    if (b.hands === p.i) { // gardien, ballon en main
      if (pr & BTN.PASS) this.gkThrow(p, this.bestMate(p, dx, dz, false), dx, dz);
      else if (pr & (BTN.SHOOT | BTN.LOB)) this.gkPunt(p, this.bestMate(p, dx, dz, true), dx, dz);
      return;
    }
    const mine = b.owner === p.i, near = !mine && b.owner < 0 && this.canStrike(p);
    const KB = BTN.PASS | BTN.LOB | BTN.ONE2;
    let pr2 = pr;
    if (mine || near) {
      // Touche mémorisée avant l'arrivée du ballon : jeu en une touche
      if (p.buf && this.t - p.buf.t < 0.7) { pr2 |= p.buf.b & (KB | BTN.SPRINT); if (p.buf.dx != null && m <= 0.2) { dx = p.buf.dx; dz = p.buf.dz; } }
      p.buf = null;
      if (p.bufShot && this.t - p.bufShot.t < 0.7 && p.charge < 0) { const bs = p.bufShot; p.bufShot = null; this.shoot(p, bs.pw, bs.lat); return; }
      p.bufShot = null;
    }
    if (mine || near) {
      const pr = pr2;
      if (p.charge >= 0 && (pr & BTN.PASS) && mine && !p.act) { p.charge = -1; this.fakeShot(p); } // feinte de frappe : passe pendant la charge
      else if ((pr & BTN.PASS) && ((I.b | pr) & BTN.SPRINT)) { // passe en profondeur (Maj + passe)
        const q = this.bestMate(p, dx, dz, false, true);
        if (q) {
          const tg = this.throughPoint(p, q), Tr = Math.max(0.6, (hyp(tg[0] - q.x, tg[1] - q.z) - 0.5) / (5.6 + q.st.vit * 0.028) + 0.25);
          this.passTo(p, tg, false, 1, Tr); b.to = q.i; this.passSwitch(p, q);
        }
        else this.passTo(p, [p.x + dx * 13, p.z + dz * 13], false, 1.12);
      }
      else if (pr & BTN.PASS) { const q = this.bestMate(p, dx, dz, false); this.passTo(p, q || [p.x + dx * 10, p.z + dz * 10], false); this.passSwitch(p, q); }
      else if (pr & BTN.LOB) {
        if (!p.gk && this.chipOk(p, dx, dz)) this.chip(p, this.latFrom(m > 0.2 ? dz : null)); // face au but : piqué
        else { const q = this.bestMate(p, dx, dz, true); this.passTo(p, q || [p.x + dx * 16, p.z + dz * 16], true); this.passSwitch(p, q); }
      }
      else if (pr & BTN.ONE2) { const q = this.bestMate(p, dx, dz, false); if (q) { this.passTo(p, q, false); this.b.retTo = p.i; this.b.retT = this.t; } }
      else if ((pr & BTN.TRICK) && mine) { const fl = hyp(I.fx || 0, I.fz || 0) > 0.3; this.trick(p, I.tk, fl ? I.fx : dx, fl ? I.fz : dz); }
      if (pr & BTN.SHOOT) p.charge = this.t;
      if (p.charge >= 0 && ((rel & BTN.SHOOT) || this.t - p.charge > 0.9)) {
        const pw = clamp((this.t - p.charge) / 0.9, 0.15, 1); p.charge = -1;
        this.shoot(p, pw, this.latFrom(m > 0.2 ? dz : null));
      }
      // Sans direction, ballon au pied, adversaire collé : le joueur protège le ballon (dos à lui)
      if (b.owner === p.i && !p.act && p.charge < 0 && m < 0.25) { const [ox, oz] = this.nearestOpp(p); p.shield = hyp(ox, oz) < 1.7; }
    } else if (!p.gk && this.incoming(p)) {
      // Le ballon arrive vers moi : on prépare la remise ou la reprise
      if (pr & KB) p.buf = { b: pr & KB | (I.b & BTN.SPRINT ? BTN.SPRINT : 0), t: this.t, dx: m > 0.2 ? dx : null, dz };
      if (pr & BTN.SHOOT) p.charge = this.t;
      if (p.charge >= 0 && ((rel & BTN.SHOOT) || this.t - p.charge > 0.9)) {
        p.bufShot = { pw: clamp((this.t - p.charge) / 0.9, 0.15, 1), lat: this.latFrom(m > 0.2 ? dz : null), t: this.t }; p.charge = -1;
      }
      // Aide à la réception : sans direction, le joueur va au-devant du ballon
      const sd = p.swDir, sl = sd ? hyp(sd[0], sd[1]) : 0;
      const same = sl > 0.2 && m > 0.2 && this.t - p.swT < 0.5 && (I.mx * sd[0] + I.mz * sd[1]) / (m * sl) > 0.8; // stick encore tenu vers le receveur
      if ((m < 0.2 || same) && b.to === p.i) { const [x, z] = this.interceptPoint(p); this.goTo(p, x, z, false, 0.4); p.spr = !!(I.b & BTN.SPRINT); }
    } else {
      if (p.charge >= 0 && !(I.b & BTN.SHOOT)) p.charge = -1;
      p.buf = p.bufShot = null;
      if (pr & BTN.PASS) { if (p.gk) this.dive(p, dz, 1.0); else this.tackle(p); }
      if (pr & BTN.SHOOT) { if (!p.gk) this.charge(p); }
      // Défense : contenir le porteur (L / LT) et demander le pressing d'un coéquipier (I / Y)
      const o = b.owner >= 0 ? this.P[b.owner] : null;
      if (o && o.team !== p.team && !p.gk) {
        p.jock = !!(I.b & (BTN.LOB | BTN.JOCK)); p.callPress = !!(I.b & BTN.ONE2);
        if (p.jock) {
          p.spr = false;
          if (m < 0.2 && !p.act) { // sans direction : placement automatique entre le porteur et le but, à distance de duel
            const ogx = -this.side(p.team) * HL, gx = ogx - o.x, gz = -o.z, gd = hyp(gx, gz) || 1;
            this.goTo(p, o.x + gx / gd * 1.45 + o.vx * 0.18, o.z + gz / gd * 1.45 + o.vz * 0.18, false, 0.5);
          }
        }
      }
    }
  }
  // En contrôlant toute l'équipe : on prend le receveur dès que la passe part (sauf une-deux)
  passSwitch(p, q) {
    const h = p.human; if (!h || !this.teamCtl[h] || p.gk || !q || Array.isArray(q) || q.gk || q.human) return;
    const I = p.inp; this.setCtl(h, q); q.swT = this.t; q.swDir = [I.mx, I.mz];
  }
  // Feinte de frappe : les défenseurs devant tentent de contrer, le gardien peut plonger
  fakeShot(p) {
    const b = this.b; if (p.act || b.owner !== p.i) return;
    const fx = Math.cos(p.face), fz = Math.sin(p.face);
    p.act = { k: 'trick', id: 'feinte', t: 0, dur: 0.4 }; p.anim = A.TRICK; p.animT = 0; p.animV = 5;
    this.ev('feint', p.i);
    for (const o of this.opps(p)) {
      if (o.gk || o.stun > 0 || o.act) continue;
      const vx = o.x - p.x, vz = o.z - p.z, d = hyp(vx, vz) || 1;
      if (d < 4 && (vx * fx + vz * fz) / d > 0.1 && Math.random() < clamp(0.5 + (p.st.dri - o.st.def) / 110 + (p.st.tir - 60) / 300, 0.15, 0.9)) {
        o.fooled = 0.6; o.act = { k: 'block', t: 0, dur: 0.5 }; o.anim = A.TACKLE; o.animT = 0; o.face = Math.atan2(-vz, -vx);
      }
    }
    const g = this.gkOf(1 - p.team), s = this.side(p.team);
    if (g && !g.act && !g.off && hyp(s * HL - b.x, b.z) < 14 && Math.random() < clamp(0.45 + (p.st.dri - g.st.def) / 140, 0.15, 0.8)) this.dive(g, Math.random() < 0.5 ? -1 : 1, 0.5 + Math.random() * 0.6);
  }
  // Direction initiale d'une frappe enroulée (effet wy) pour qu'elle finisse en (tx, tz)
  curlAim(x, z, tx, tz, v, wy) {
    let ang = Math.atan2(tz - z, tx - x); const sx = Math.sign(tx - x) || 1, L = hyp(tx - x, tz - z) || 1, dt = 1 / 120;
    for (let it = 0; it < 4; it++) {
      let px = x, pz = z, vx = Math.cos(ang) * v, vz = Math.sin(ang) * v, w = wy;
      for (let t = 0; t < 2.5 && (px - tx) * sx < 0; t += dt) {
        const kd = 0.013 * hyp(vx, vz) * dt; vx -= vx * kd; vz -= vz * kd;
        vx += 0.011 * w * vz * dt; vz += -0.011 * w * vx * dt; w *= 1 - 0.25 * dt;
        px += vx * dt; pz += vz * dt;
      }
      ang -= (pz - tz) / L * sx;
    }
    return ang;
  }
  advantage(o) { return this.b.owner === o.i && o.stun <= 0 && this.side(o.team) * o.x > -HL * 0.2; }
  // Direction du stick (axe z du terrain) → visée latérale de la frappe ; null : visée automatique
  latFrom(dz) { if (dz == null || Math.abs(dz) < 0.35) return null; return Math.sign(dz) * (0.5 + (Math.abs(dz) - 0.35) / 0.65 * 0.5); }
  // Visée automatique : le plus grand espace entre le gardien et les poteaux
  autoAimZ(p) {
    const b = this.b, s = this.side(p.team), gx = s * HL, g = this.gkOf(1 - p.team), lo = -GW + 0.25, hi = GW - 0.25;
    if (!g || g.off) return b.z > 0 ? -1.25 : 1.25;
    const L = Math.abs(gx - b.x) + 0.01, kx = Math.max(0.4, Math.abs(g.x - b.x));
    const kz = b.z + (g.z - b.z) * L / kx, w = Math.min(1.6, 0.62 * L / kx); // ombre du gardien sur la ligne de but
    const gL = (kz - w) - lo, gR = hi - (kz + w);
    if (gL < 0.2 && gR < 0.2) return b.z > 0 ? -1.4 : 1.4;
    return gR > gL ? clamp(kz + w + gR * 0.55, lo, hi) : clamp(kz - w - gL * 0.55, lo, hi);
  }
  chipOk(p, dx, dz) {
    const b = this.b, s = this.side(p.team), vx = s * HL - b.x, vz = -b.z, d = hyp(vx, vz);
    return d < 20 && d > 4.5 && (vx * dx + vz * dz) / d > 0.72;
  }
  // Piqué : le ballon monte au-dessus du gardien et redescend sous la barre
  chip(p, lat) {
    const b = this.b, s = this.side(p.team), tir = p.st.tir / 100;
    const aimZ = (lat == null ? this.autoAimZ(p) : lat * (GW - 0.25)) * 0.8, tx = s * (HL + 0.25), d = hyp(tx - b.x, aimZ - b.z);
    const [vx, vy, vz] = this.airAim(b.x, Math.max(b.y, BR), b.z, tx, 1.2, aimZ, 0.85 + d * 0.055);
    const err = (0.025 + (1 - tir) * 0.09) * this.fat(p) * (p.human ? 1 : this.D.err), a = gauss() * err, ca = Math.cos(a), sa = Math.sin(a), k = 1 + gauss() * err * 0.7;
    this.kick(p, (vx * ca - vz * sa) * k, vy * (1 + gauss() * err), (vx * sa + vz * ca) * k, 0, A.LOB, 0.45);
    b.hsBy = p.human ? p.i : -1; // frappe d'un joueur humain (aide contre les gardiens bots)
    p.s.sh++; if (this.training && p.human) this.train.shots++;
    this.ev('shot', p.i);
  }
  // Vitesse initiale pour atteindre (tx, ty, tz) en T secondes, frottement de l'air compris
  airAim(x, y, z, tx, ty, tz, T) {
    let ux = tx - x, uz = tz - z; const d = hyp(ux, uz) || 1; ux /= d; uz /= d;
    let vh = d / T, vy = (ty - y + 0.5 * G * T * T) / T;
    for (let it = 0; it < 4; it++) {
      let px = 0, py = y, hx = vh, hy = vy;
      for (let t = 0; t < T - 1e-6; t += DT) { const sp = hyp(hx, hy); hy -= G * DT; const kd = 0.013 * sp * DT; hx -= hx * kd; hy -= hy * kd; px += hx * DT; py += hy * DT; }
      vh += (d - px) / T; vy += (ty - py) / T;
    }
    return [ux * vh, vy, uz * vh];
  }
  switchPlayer(h) {
    if (!this.teamCtl[h]) return;
    const cur = this.P[this.ctl[h]], b = this.b;
    let best = null, bd = 1e9;
    const to = b.to >= 0 ? this.P[b.to] : null;
    if (to && to !== cur && to.team === cur.team && !to.gk && !to.human) best = to;
    else for (const q of this.L) if (q.team === cur.team && q !== cur && !q.gk && !(q.human && q.human !== h)) { const d = hyp(q.x - b.x, q.z - b.z) + (this.goalSide(q, b.x) ? 0 : 3); if (d < bd) { bd = d; best = q; } }
    if (best) { this.setCtl(h, best); this.swT = this.t; }
  }
  goalSide(q, x) { return (x - q.x) * this.side(q.team) > -0.5; }
  // Le ballon libre se dirige vers ce joueur (passe ou ballon qui roule vers lui)
  incoming(p) {
    const b = this.b; if (b.owner >= 0 || b.hands >= 0) return false;
    if (b.to === p.i) return true;
    const vx = b.vx, vz = b.vz, v = hyp(vx, vz); if (v < 2.5) return false;
    const rx = p.x - b.x, rz = p.z - b.z, along = (rx * vx + rz * vz) / v; if (along < 0 || along > 15) return false;
    return Math.abs(rx * vz - rz * vx) / v < 2;
  }
  // Point de passe en profondeur : devant le coéquipier, dans sa course ou vers le but
  throughPoint(p, q) {
    const s = this.side(p.team), qs = hyp(q.vx, q.vz);
    let ux = s, uz = -q.z * 0.04;
    if (qs > 2) { ux = ux * 0.6 + q.vx / qs * 0.8; uz = uz * 0.6 + q.vz / qs * 0.8; }
    const un = hyp(ux, uz) || 1, L = 3.5 + hyp(q.x - p.x, q.z - p.z) * 0.18;
    let x = q.x + ux / un * L, z = q.z + uz / un * L;
    // Pas dans la surface adverse : le ballon s'arrête devant
    const gd = hyp(x - s * HL, z); if (gd < ZR + 0.6) { const k = (ZR + 0.6) / Math.max(gd, 0.01); x = s * HL + (x - s * HL) * k; z *= k; }
    return [x, z];
  }
  setCtl(h, q) {
    const old = this.P[this.ctl[h]]; if (old === q) return;
    old.human = null; q.inp = old.inp; q.prevB = old.prevB; old.inp = { mx: 0, mz: 0, b: 0, tk: 0 }; old.charge = -1;
    q.human = h; this.ctl[h] = q.i; this.ev('ctl', h, q.i);
  }

  /* ---------- Gestes ---------- */
  canStrike(p) { const b = this.b; return p.kickCd <= 0 && p.stun <= 0 && hyp(b.x - p.x, b.z - p.z) < 1.05 && b.y < 2.3 && this.b.noTouch !== p.i; }
  touch(p) { const b = this.b; if (b.to !== p.i) b.to = -1; if (b.last !== p.i) { b.prev = b.last; b.prevT = b.lastT; } b.last = p.i; b.lastT = this.t; }
  fat(p) { return 1 + (1 - p.stam) * 0.6; } // la fatigue rend moins précis
  kick(p, vx, vy, vz, wy, anim, pw) {
    const b = this.b;
    b.owner = -1; b.hands = -1; b.vx = vx; b.vy = vy; b.vz = vz; b.wy = wy || 0; b.y = Math.max(b.y, BR); b.hsBy = -1;
    b.passFrom = -1; b.retTo = -1; b.to = -1; p.kickCd = 0.3; this.touch(p);
    p.act = { k: 'kick', t: 0, dur: 0.42 }; p.anim = anim; p.animT = 0;
    const d = hyp(vx, vz); if (d > 0.1) p.face = Math.atan2(vz, vx);
    this.ev('kick', pw, b.x, b.z, p.i);
    if (this.phase === 'kickoff' || this.phase === 'fk' || this.phase === 'pen') { this.phase = 'play'; this.pt = 0; }
  }
  bestMate(p, dx, dz, lob, thr) {
    let best = null, bs = -1e9; const sd = this.side(p.team);
    for (const q of this.mates(p)) {
      const vx = q.x - p.x, vz = q.z - p.z, d = hyp(vx, vz); if (d < 2.5) continue;
      const c = (vx * dx + vz * dz) / d; if (c < (lob ? 0.45 : 0.3)) continue;
      let s = c * 3 - d / (lob ? 35 : 22) - (this.laneBlock(p.x, p.z, q.x, q.z, p.team) < 0.9 && !lob ? 1.2 : 0) - (q.gk ? 1.5 : 0);
      if (thr) s += (q.vx * sd) * 0.12 + (q.x - p.x) * sd * 0.04;
      if (s > bs) { bs = s; best = q; }
    }
    return best;
  }
  // Distance du plus proche adversaire à la ligne de passe
  laneBlock(x1, z1, x2, z2, team) {
    let m = 9; const dx = x2 - x1, dz = z2 - z1, L = dx * dx + dz * dz || 1;
    for (const q of this.L) if (q.team !== team) {
      const t = clamp(((q.x - x1) * dx + (q.z - z1) * dz) / L, 0, 1), d = hyp(x1 + dx * t - q.x, z1 + dz * t - q.z);
      if (d < m) m = d;
    }
    return m;
  }
  passTo(p, q, lob, vk = 1, Tarr = 0) {
    const b = this.b; let tx, tz;
    if (Array.isArray(q)) { [tx, tz] = q; }
    else if (lob) { const d0 = hyp(q.x - b.x, q.z - b.z), t = d0 / 11; tx = q.x + q.vx * t * 0.85; tz = q.z + q.vz * t * 0.85; }
    else {
      // Passe dans la course : le point où le ballon (au rythme habituel) et le receveur arrivent ensemble
      const lead = hyp(q.vx, q.vz) > 1.2 ? 0.9 : 0; tx = q.x; tz = q.z;
      if (lead) for (let T = 0.3; T <= 3; T += 0.05) {
        tx = q.x + q.vx * T * lead; tz = q.z + q.vz * T * lead;
        const d = Math.max(1, hyp(tx - b.x, tz - b.z));
        if (rollVa(rollV0(d, T), T) <= clamp((7 + d * 0.3) * vk, 7, 13.5)) break;
      }
    }
    tx = clamp(tx, -HL + 1, HL - 1); tz = clamp(tz, -HW + 1, HW - 1);
    const dx = tx - b.x, dz = tz - b.z, d = Math.max(1, hyp(dx, dz)), pas = p.st.pas / 100;
    const err = (0.012 + (1 - pas) * 0.11) * this.fat(p) * (p.human ? 1 : this.D.err);
    const a = Math.atan2(dz, dx) + gauss() * err;
    if (lob) {
      const T = 0.55 + d * 0.055, vh = d / T * (1.05 + gauss() * err), vy = G * T / 2;
      this.kick(p, Math.cos(a) * vh, vy, Math.sin(a) * vh, 0, A.LOB, 0.55);
    } else {
      let v0 = passSpeed(d, clamp((7 + d * 0.3) * vk, 7, 13.5));
      if (Tarr > 0) { v0 = rollV0(d, Tarr); if (rollVa(v0, Tarr) < 2) v0 = passSpeed(d, 2); v0 = Math.min(v0, 21); } // dosée pour arriver avec le receveur
      const v = clamp(v0 * (1 + gauss() * err * 0.8), 3, 28);
      this.kick(p, Math.cos(a) * v, d > 14 ? 0.8 : 0, Math.sin(a) * v, 0, A.PASS, clamp(v / 25, 0.15, 0.6));
    }
    p.s.pa++; b.passFrom = p.i; b.to = Array.isArray(q) ? -1 : q.i;
  }
  shoot(p, pw, lat) {
    const b = this.b, s = this.side(p.team), gx = s * (HL + 0.3), tir = p.st.tir / 100;
    const head = b.y > 1.3, volley = b.y > 0.5 && !head;
    const fin = p.human && pw < 0.42 && !head && !volley; // frappe placée (appui court) : enroulée, plus précise
    let aimZ = lat == null ? this.autoAimZ(p) : clamp(lat * (p.human ? GW - 0.05 : GW - 0.25), -(GW - 0.15), GW - 0.15);
    if (fin) aimZ *= 0.95;
    let aimY = fin ? 0.4 + pw * 0.6 : 0.25 + pw * 1.15;
    let spd = (pw < 0.5 ? 15 + (pw - 0.15) / 0.35 * 3.5 : 11 + pw * 15) * (0.72 + tir * 0.38) * (0.85 + p.stam * 0.15);
    let errA = (0.02 + (1 - tir) * 0.09) * (0.6 + pw * 0.8) * this.fat(p) * (p.human ? 0.65 : this.D.err), errY = (0.1 + (1 - tir) * 0.45) * (0.5 + pw) * this.fat(p);
    if (fin) { errA *= 0.75; errY *= 0.7; }
    if (head) { spd *= 0.6; errA *= 1.4; aimY = 0.4 + pw * 0.8; } else if (volley) { errA *= 1.3; errY *= 1.4; }
    const dx = gx - b.x, dz = aimZ - b.z, d = hyp(dx, dz);
    let wy = gauss() * 2 + (lat || 0) * -s * 3, a0 = Math.atan2(dz, dx);
    if (fin && Math.abs(aimZ) > 0.5) { wy = Math.sign(aimZ) * s * 11 + gauss(); a0 = this.curlAim(b.x, b.z, gx, aimZ, spd, wy); }
    const a = a0 + gauss() * errA, t = d / spd;
    const vy = clamp((aimY + gauss() * errY - b.y) / t + 0.5 * G * t, -3, 13);
    this.kick(p, Math.cos(a) * spd, vy, Math.sin(a) * spd, wy, head ? A.HEAD : A.KICK, pw);
    b.hsBy = p.human ? p.i : -1; // frappe d'un joueur humain (aide contre les gardiens bots)
    p.s.sh++; if (this.training && p.human) this.train.shots++;
    this.ev('shot', p.i);
  }
  trick(p, k, dx, dz) {
    const T = TRICKS[k]; if (!T || !p.tricks.includes(T.id) || p.act || this.b.owner !== p.i) return;
    const b = this.b, fx = Math.cos(p.face), fz = Math.sin(p.face);
    // Adversaire juste devant
    let q = null, qd = 3.2;
    for (const o of this.opps(p)) { if (o.gk) continue; const vx = o.x - p.x, vz = o.z - p.z, d = hyp(vx, vz); if (d < qd && (vx * fx + vz * fz) / d > 0.3) { qd = d; q = o; } }
    const dri = p.st.dri, beat = o => Math.random() < clamp(0.42 + (dri - o.st.def) / 110 - (o.jockT > 0.25 ? 0.15 : 0), 0.08, 0.9);
    const side = (dx * -fz + dz * fx) >= 0 ? 1 : -1; // à gauche ou à droite du joueur
    p.anim = A.TRICK; p.animT = 0; p.animV = k;
    this.ev('trick', p.i, k); if (this.training) this.train.tricks++;
    if (T.id === 'passement') { p.act = { k: 'trick', id: T.id, t: 0, dur: 0.55, side }; if (q && hyp(q.x - p.x, q.z - p.z) < 3.2 && beat(q)) { q.fooled = 0.55; q.vx += fz * side * 3; q.vz += -fx * side * 3; } }
    else if (T.id === 'crochet') { p.act = { k: 'trick', id: T.id, t: 0, dur: 0.35 }; p.face += side * 1.75; p.vx *= 0.4; p.vz *= 0.4; if (q && beat(q)) q.fooled = 0.4; }
    else if (T.id === 'roulette') { p.act = { k: 'trick', id: T.id, t: 0, dur: 0.7, side }; p.protect = 0.7; if (q && beat(q)) q.fooled = 0.5; }
    else if (T.id === 'pont') {
      p.act = { k: 'trick', id: T.id, t: 0, dur: 0.4 };
      const ok = q && beat(q), v = 7.5;
      this.kick(p, fx * v + p.vx * 0.3, 0, fz * v + p.vz * 0.3, 0, A.TRICK, 0.25); p.anim = A.TRICK; p.animV = k; p.kickCd = 0.15;
      if (q) { if (ok) { q.fooled = 0.7; b.noTouch = q.i; b.noTouchT = 0.6; this.ev('msg', 'Petit pont !', 1.2); } }
    } else if (T.id === 'sombrero') {
      p.act = { k: 'trick', id: T.id, t: 0, dur: 0.45 };
      this.kick(p, fx * 4.3 + p.vx * 0.4, 5.6, fz * 4.3 + p.vz * 0.4, 0, A.TRICK, 0.2); p.anim = A.TRICK; p.animV = k; p.kickCd = 0.18;
      if (q && beat(q)) { q.fooled = 0.8; b.noTouch = q.i; b.noTouchT = 0.9; this.ev('msg', 'Sombrero !', 1.2); }
    }
  }
  tackle(p) {
    if (p.act || p.stun > 0) return;
    p.act = { k: 'tackle', t: 0, dur: 0.5, hit: false }; p.anim = A.TACKLE; p.animT = 0;
    const b = this.b, a = Math.atan2(b.z - p.z, b.x - p.x);
    if (hyp(b.x - p.x, b.z - p.z) < 3) p.face = a;
  }
  charge(p) {
    if (p.act || p.stun > 0) return;
    p.act = { k: 'charge', t: 0, dur: 0.4, hit: false }; p.anim = A.CHARGE; p.animT = 0;
  }
  // Aide au tireur humain face à un gardien bot : 0 si le tireur n'est pas humain, plus forte en facile
  helpGK(g) {
    const b = this.b, s = b.last >= 0 ? this.P[b.last] : null;
    if (!s || b.hsBy !== s.i || s.team === g.team || g.human || this.t - b.lastT > 2) return 0;
    return [0.17, 0.11, 0.07, 0.035][this.diff] || 0;
  }

  // Frappe d'un humain bien placée ou puissante : elle peut échapper au gardien bot (bout des gants)
  slips(g) {
    const help = this.helpGK(g); if (!help) return false;
    // off : distance entre le ballon et l'endroit où se tenait le gardien au départ du tir (plus c'est loin de lui, plus ça passe)
    const b = this.b, sp = hyp(b.vx, b.vy, b.vz), z0 = g.ai.seen >= 0 && g.ai.sz != null ? g.ai.sz : g.z, off = hyp(b.z - z0, Math.max(0, b.y - 1.3));
    const ch = (clamp((sp - 16) / 10, 0, 1) * 0.25 + clamp((off - 0.5) / 1.0, 0, 1) * 0.65) * help / 0.15;
    if (Math.random() > clamp(ch, 0, 0.75)) return false;
    b.vx *= 0.82; b.vz = b.vz * 0.85 + (Math.random() - 0.5) * 1.2; b.vy *= 0.8;
    g.kickCd = 0.5; this.touch(g); this.ev('crowd', 'ooh');
    return true;
  }

  dive(p, dz, h) {
    if (p.act) return;
    const dir = Math.abs(dz) < 0.25 ? 0 : Math.sign(dz);
    p.act = { k: 'dive', t: 0, dur: 1.0, dir, h, sp: (6.5 + p.st.def * 0.02) * (p.human ? 1 : p.ai.slow || 1) };
    p.anim = A.DIVE; p.animT = 0; p.animV = dir;
  }
  gkThrow(p, q, dx, dz) {
    const b = this.b; b.hands = -1; b.y = 1.0;
    if (q) this.passTo(p, q, false); else this.kick(p, dx * 12, 0.5, dz * 12, 0, A.THROW, 0.3);
    p.anim = A.THROW; p.kickCd = 0.6;
  }
  gkPunt(p, q, dx, dz) {
    const b = this.b; b.hands = -1; b.y = 0.6;
    if (q) this.passTo(p, q, true); else this.kick(p, dx * 15, 9, dz * 15, 0, A.KICK, 0.8);
    p.kickCd = 0.6;
  }

  /* ---------- Déplacements ---------- */
  move(p, dt) {
    const b = this.b, a = p.act;
    if (p.kickCd > 0) p.kickCd -= dt;
    if (p.protect > 0) p.protect -= dt;
    if (p.fooled > 0) { p.fooled -= dt; p.wx *= 0.15; p.wz *= 0.15; }
    let mult = 1;
    if (a) {
      a.t += dt;
      if (a.k === 'kick') mult = 0.55;
      else if (a.k === 'trick') {
        mult = a.id === 'roulette' ? 0.35 : a.id === 'passement' ? 0.45 : a.id === 'feinte' ? 0.4 : 0.8;
        if (a.id === 'roulette') { const f = p.face + a.side * Math.PI / 2; p.vx = Math.cos(f) * 2.1 + Math.cos(p.face) * 0.6; p.vz = Math.sin(f) * 2.1 + Math.sin(p.face) * 0.6; }
        if (a.id === 'passement' && a.t >= a.dur - dt && b.owner === p.i) { const f = p.face + a.side * 0.75; p.face = f; p.vx = Math.cos(f) * 5.2; p.vz = Math.sin(f) * 5.2; }
      }
      else if (a.k === 'tackle') { mult = 0.3; if (a.t < 0.18) { p.vx += Math.cos(p.face) * 30 * dt; p.vz += Math.sin(p.face) * 30 * dt; } if (!a.hit && a.t > 0.12) { a.hit = true; this.resolveTackle(p); } }
      else if (a.k === 'charge') { mult = 0.5; if (!a.hit && a.t > 0.1) { a.hit = true; this.resolveCharge(p); } }
      else if (a.k === 'dive') {
        mult = 0;
        if (a.t < 0.5) { const f = 1 - a.t / 0.5; p.vz = a.dir * a.sp * f * (a.sm ? 0.45 : 1); if (a.sx != null) p.vx = a.sx * f; else p.vx *= 0.9; } else { p.vx *= 0.8; p.vz *= 0.8; }
      }
      else if (a.k === 'celeb') mult = a.t < 1.6 ? 0.9 : 0.15;
      else if (a.k === 'block') mult = 0.15;
      if (a.t >= a.dur) { p.act = null; if (p.anim !== A.RUN && p.stun <= 0) { p.anim = A.RUN; } }
    }
    if (p.stun > 0) { p.stun -= dt; mult = 0; if (p.stun <= 0 && p.anim === A.STUMBLE) p.anim = A.RUN; }
    // Vitesse : caractéristiques, sprint, fatigue, ballon au pied
    const vit = p.st.vit, own = b.owner === p.i;
    let top = p.spr && p.stam > 0.04 ? 5.6 + vit * 0.028 : 4.0 + vit * 0.012;
    if (p.stam < 0.35) top *= 0.75 + 0.25 * p.stam / 0.35;
    if (own) top *= 0.84 + p.st.dri * 0.0013;
    if (b.hands === p.i) top *= 0.7;
    if (p.jock) top = Math.min(top, (4.0 + vit * 0.012) * 0.86);
    p.jockT = p.jock ? (p.jockT || 0) + dt : 0;
    if (this.phase === 'goal' && !(a && a.k === 'celeb')) top *= 0.6;
    const wm = Math.min(1, hyp(p.wx, p.wz));
    const tvx = (wm > 0.01 ? p.wx / hyp(p.wx, p.wz) * wm : 0) * top * mult, tvz = (wm > 0.01 ? p.wz / hyp(p.wx, p.wz) * wm : 0) * top * mult;
    if (!(a && (a.k === 'dive' || (a.k === 'trick' && a.id === 'roulette')))) {
      const acc = (wm > 0.05 ? 8 + vit * 0.05 : 13) * dt * (p.stam < 0.2 ? 0.8 : 1) * (p.human ? 1.3 : 1) * (p.jock ? 1.45 : 1);
      const dvx = tvx - p.vx, dvz = tvz - p.vz, dv = hyp(dvx, dvz);
      if (dv > acc) { p.vx += dvx / dv * acc; p.vz += dvz / dv * acc; } else { p.vx = tvx; p.vz = tvz; }
    }
    p.x += p.vx * dt; p.z += p.vz * dt;
    // Orientation : vers où il va (tourner est plus lent avec le ballon à pleine vitesse)
    const sp = hyp(p.vx, p.vz);
    if (!(a && (a.k === 'dive' || a.k === 'trick' || a.k === 'kick'))) {
      let want = null;
      if (p.shield) { const [ox, oz] = this.nearestOpp(p); want = Math.atan2(-oz, -ox); }
      else if (p.jock && b.owner >= 0) want = Math.atan2(b.z - p.z, b.x - p.x);
      else if (wm > 0.15) want = Math.atan2(p.wz, p.wx);
      else if (!own && b.hands !== p.i && sp < 1) want = Math.atan2(b.z - p.z, b.x - p.x);
      if (want != null) { const rate = (own ? 5 + p.st.dri / 20 - sp * 0.35 : 10) * dt * (p.human ? 1.35 : 1); const d = angDiff(p.face, want); p.face += clamp(d, -rate, rate); }
    }
    // Endurance
    const ex = p.spr && sp > 4.2 ? -(0.13 * (1.35 - p.st.phy / 160)) : sp < 1 ? 0.12 * (0.6 + p.st.phy / 200) : 0.065 * (0.6 + p.st.phy / 200);
    p.maxStam = 1 - 0.3 * this.progress() * (1.2 - p.st.phy / 120);
    p.stam = clamp(p.stam + ex * dt, 0, p.maxStam);
    // Murs, surfaces
    p.x = clamp(p.x, -HL + PR, HL - PR); p.z = clamp(p.z, -HW + PR, HW - PR);
    if (p.gk) { const sg = -this.side(p.team), d = hyp(p.x - sg * HL, p.z), m = ZR - 0.3; if (d > m) { p.x = sg * HL + (p.x - sg * HL) * m / d; p.z *= m / d; } if (sg * p.x > HL - 0.35) p.x = sg * (HL - 0.35); }
    else if (!p.human || this.ctl[p.human] !== p.i) { for (const sg of [-1, 1]) { const d = hyp(p.x - sg * HL, p.z); if (d < ZR + 0.05) { const k = (ZR + 0.05) / Math.max(d, 0.01); p.x = sg * HL + (p.x - sg * HL) * k; p.z *= k; } } }
    // Phases arrêtées : distance réglementaire
    const sp_ = this.setp, ph = this.phase;
    if (ph === 'kickoff') {
      const s = this.side(p.team); if (s * p.x > -0.2 && p.i !== sp_.taker) p.x = -s * 0.2;
      if (p.team !== sp_.team) { const d = hyp(p.x, p.z); if (d < 3) { p.x *= 3 / Math.max(d, 0.01); p.z *= 3 / Math.max(d, 0.01); } }
    } else if ((ph === 'fk' || ph === 'pen') && p.i !== sp_.taker && !(ph === 'pen' && p.gk)) {
      const R = ph === 'pen' ? 5 : 4, d = hyp(p.x - sp_.x, p.z - sp_.z);
      if (d < R && (p.team !== sp_.team || ph === 'pen')) { const k = R / Math.max(d, 0.01); p.x = sp_.x + (p.x - sp_.x) * k; p.z = sp_.z + (p.z - sp_.z) * k; }
    }
    if ((ph === 'kickoff' || ph === 'fk' || ph === 'pen') && p.i === sp_.taker) { p.vx = p.vz = 0; }
    // Animation
    if (p.act || p.stun > 0) p.animT += dt; else { p.anim = A.RUN; p.animT += dt; p.animV = p.jock || p.stance || p.shield ? 1 : 0; }
  }
  collide() {
    const P = this.L;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const p = P[i], q = P[j], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), m = PR * 2;
      if (d >= m || d < 1e-4) continue;
      // Le plus costaud pousse l'autre
      const wp = 0.5 + (p.st.phy - q.st.phy) / 250 + (p.act && p.act.k === 'charge' ? 0.2 : 0) - (q.act && q.act.k === 'charge' ? 0.2 : 0);
      const o = m - d, nx = dx / d, nz = dz / d, k = clamp(wp, 0.15, 0.85);
      p.x -= nx * o * (1 - k); p.z -= nz * o * (1 - k); q.x += nx * o * k; q.z += nz * o * k;
      const rv = (q.vx - p.vx) * nx + (q.vz - p.vz) * nz;
      if (rv < 0) { p.vx += nx * rv * (1 - k); p.vz += nz * rv * (1 - k); q.vx -= nx * rv * k; q.vz -= nz * rv * k; }
    }
  }
  resolveTackle(p) {
    const b = this.b, o = b.owner >= 0 ? this.P[b.owner] : null;
    const d = hyp(b.x - p.x, b.z - p.z);
    if (o && o.team !== p.team && d < 1.35) {
      const vx = o.x - p.x, vz = o.z - p.z, dd = hyp(vx, vz) || 1;
      const behind = (Math.cos(o.face) * vx + Math.sin(o.face) * vz) / dd > 0.45; // le tacleur arrive dans le dos
      let P = 0.5 + (p.st.def - o.st.dri) / 110 + (behind ? -0.15 : 0.05) - (1 - p.stam) * 0.15 - (o.protect > 0 ? 1 : 0) + (p.jockT > 0.3 ? 0.08 : 0) - (o.shield ? 0.2 : 0);
      if (!p.human) P -= (1 - this.D.err) * -0.1;
      if (Math.random() < clamp(P, 0.05, 0.9)) {
        b.owner = -1; const f = p.face; b.vx = Math.cos(f) * 3.5 + (Math.random() - 0.5) * 2; b.vz = Math.sin(f) * 3.5 + (Math.random() - 0.5) * 2;
        o.stun = 0.3; o.anim = A.STUMBLE; o.animT = 0; p.kickCd = 0.05; this.touch(p); p.s.tk++;
        this.ev('tackle', 1, p.i, o.i);
      } else {
        p.stun = 0.55; p.anim = A.STUMBLE; p.animT = 0; this.ev('tackle', 0, p.i, o.i);
        if (behind && Math.random() < 0.55 && this.phase === 'play') { if (this.advantage(o)) this.ev('msg', 'Avantage !', 1.2); else { p.anim = A.STUMBLE; this.foul(p.team, o.x, o.z); } }
      }
    } else if (b.owner < 0 && b.hands < 0 && d < 1.2 && b.y < 0.8) { // ballon libre : on le dégage du pied
      this.touch(p); b.vx = Math.cos(p.face) * 6 + b.vx * 0.2; b.vz = Math.sin(p.face) * 6 + b.vz * 0.2; this.ev('kick', 0.3, b.x, b.z, p.i);
    }
  }
  resolveCharge(p) {
    const b = this.b, o = b.owner >= 0 ? this.P[b.owner] : null;
    if (!o || o.team === p.team || hyp(o.x - p.x, o.z - p.z) > 1.3) return;
    const vx = o.x - p.x, vz = o.z - p.z, dd = hyp(vx, vz) || 1, nx = vx / dd, nz = vz / dd;
    const behind = (Math.cos(o.face) * vx + Math.sin(o.face) * vz) / dd > 0.5;
    const away = hyp(b.x - o.x, b.z - o.z) > 2;
    if (behind || away) {
      if (Math.random() < 0.7 && this.phase === 'play') {
        if (this.advantage(o)) { this.ev('msg', 'Avantage !', 1.2); p.stun = 0.3; p.anim = A.STUMBLE; p.animT = 0; } else this.foul(p.team, o.x, o.z);
        return;
      }
    }
    if (Math.random() < clamp(0.5 + (p.st.phy - o.st.phy) / 90 - (o.protect > 0 ? 0.5 : 0) - (o.shield ? 0.12 : 0), 0.12, 0.88)) {
      b.owner = -1; b.vx = o.vx * 0.8; b.vz = o.vz * 0.8;
      o.vx += nx * 3; o.vz += nz * 3; o.stun = 0.4; o.anim = A.STUMBLE; o.animT = 0; this.ev('tackle', 1, p.i, o.i);
    } else { p.vx -= nx * 2.5; p.vz -= nz * 2.5; p.stun = 0.35; p.anim = A.STUMBLE; p.animT = 0; }
  }

  /* ---------- Ballon ---------- */
  ball(dt) {
    const b = this.b;
    if (b.noTouchT > 0) { b.noTouchT -= dt; if (b.noTouchT <= 0) b.noTouch = -1; }
    if (b.hands >= 0) {
      const g = this.P[b.hands];
      b.x = g.x + Math.cos(g.face) * 0.3; b.z = g.z + Math.sin(g.face) * 0.3; b.y = 1.05; b.vx = g.vx; b.vz = g.vz; b.vy = 0;
      return;
    }
    if (b.owner >= 0) { this.dribble(this.P[b.owner], dt); return; }
    const sp = hyp(b.vx, b.vy, b.vz);
    const ground = b.y <= BR + 0.005 && Math.abs(b.vy) < 0.7;
    if (ground) {
      b.y = BR; b.vy = 0;
      const h = hyp(b.vx, b.vz); if (h > 0) { const nh = Math.max(0, h - (C0 + C1 * h) * dt); b.vx *= nh / h; b.vz *= nh / h; }
      b.wy *= 1 - 3 * dt;
    } else {
      b.vy -= G * dt;
      const kd = 0.013 * sp * dt; b.vx -= b.vx * kd; b.vy -= b.vy * kd; b.vz -= b.vz * kd;
      const S = 0.011; b.vx += S * b.wy * b.vz * dt; b.vz += -S * b.wy * b.vx * dt; // effet (Magnus)
      b.wy *= 1 - 0.25 * dt;
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < BR) { b.y = BR; if (b.vy < -0.9) { b.vy = -b.vy * 0.55; b.vx *= 0.88; b.vz *= 0.88; if (b.vy > 2) this.ev('bounce', b.vy); } else b.vy = 0; }
    // Murs de côté : palissade (rebond franc) puis filet (amorti)
    if (Math.abs(b.z) > HW - BR) {
      const s = Math.sign(b.z); b.z = s * (HW - BR);
      if (b.vz * s > 0) { const e = b.y < WALL_H ? 0.72 : 0.3; if (Math.abs(b.vz) > 2.5) this.ev(b.y < WALL_H ? 'wall' : 'netw', Math.abs(b.vz)); b.vz = -b.vz * e; b.vx *= 0.92; }
    }
    for (const sg of [-1, 1]) {
      const fx = sg * b.x;
      if (fx > HL - BR) {
        const mouth = Math.abs(b.z) < GW - BR * 0.3 && b.y < GH - BR * 0.3;
        if (fx < HL + 0.02 && !mouth) {
          if (!(fx > HL - BR && Math.abs(b.z) < GW && b.y < GH)) { // mur du fond
            b.x = sg * (HL - BR);
            if (b.vx * sg > 0) { const e = b.y < WALL_H ? 0.72 : 0.3; if (Math.abs(b.vx) > 2.5) this.ev(b.y < WALL_H ? 'wall' : 'netw', Math.abs(b.vx)); b.vx = -b.vx * e; b.vz *= 0.92; }
          }
        }
        if (fx > HL) { // dans le but : les filets
          if (fx > HL + GD - BR) { b.x = sg * (HL + GD - BR); if (b.vx * sg > 0) { if (Math.abs(b.vx) > 2) this.ev('net', Math.abs(b.vx)); b.vx = -b.vx * 0.12; b.vz *= 0.5; b.vy *= 0.5; } }
          if (Math.abs(b.z) > GW - BR) { const s = Math.sign(b.z); b.z = s * (GW - BR); if (b.vz * s > 0) { b.vz = -b.vz * 0.12; b.vx *= 0.6; } }
          if (b.y > GH - BR) { b.y = GH - BR; if (b.vy > 0) b.vy = -b.vy * 0.12; }
        }
      }
      // Poteaux et barre transversale
      const px = sg * HL;
      for (const pz of [-GW, GW]) {
        const dx = b.x - px, dz = b.z - pz, d = hyp(dx, dz), R = BR + 0.06;
        if (d < R && b.y < GH + 0.06 && d > 1e-4) {
          const nx = dx / d, nz = dz / d; b.x = px + nx * R; b.z = pz + nz * R;
          const vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 1.65 * vn * nx; b.vz -= 1.65 * vn * nz; this.ev('post', -vn); }
        }
      }
      if (Math.abs(b.z) < GW) {
        const dx = b.x - px, dy = b.y - GH, d = hyp(dx, dy), R = BR + 0.06;
        if (d < R && d > 1e-4) {
          const nx = dx / d, ny = dy / d; b.x = px + nx * R; b.y = GH + ny * R;
          const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; this.ev('post', -vn); }
        }
      }
    }
    if (b.y > 14) { b.y = 14; if (b.vy > 0) b.vy = -b.vy * 0.3; } // filet au-dessus du terrain
  }
  dribble(p, dt) {
    const b = this.b, sp = hyp(p.vx, p.vz), a = p.act;
    const fx = Math.cos(p.face), fz = Math.sin(p.face), dri = p.st.dri;
    p.touchPh += sp * dt;
    let d = 0.42 + sp * 0.075 * (1.3 - dri / 150) + 0.16 * Math.min(1, sp / 7) * (0.5 + 0.5 * Math.sin(p.touchPh * 2.6));
    let tx = p.x + fx * d, tz = p.z + fz * d;
    if (a && a.k === 'trick') {
      if (a.id === 'roulette') { const ang = p.face + a.side * (a.t / a.dur) * Math.PI * 2; tx = p.x + Math.cos(ang) * 0.32; tz = p.z + Math.sin(ang) * 0.32; }
      else if (a.id === 'passement') { tx = p.x + fx * 0.42; tz = p.z + fz * 0.42; }
    }
    const k = 9 * (0.7 + dri / 200);
    b.vx = p.vx + (tx - b.x) * k; b.vz = p.vz + (tz - b.z) * k; b.vy = 0; b.y = BR;
    b.x += b.vx * dt; b.z += b.vz * dt;
    b.x = clamp(b.x, -HL + BR, HL - BR); b.z = clamp(b.z, -HW + BR, HW - BR);
    if (hyp(b.x - p.x, b.z - p.z) > 1.8 || p.stun > 0) b.owner = -1;
    // Contact : un adversaire qui met le pied peut chiper le ballon
    if (p.protect > 0) return;
    for (const q of this.L) {
      if (q.team === p.team || q.stun > 0 || q.fooled > 0 || q.kickCd > 0) continue;
      const qd = hyp(b.x - q.x, b.z - q.z); if (qd > 0.62) continue;
      const rate = 1.6 * clamp(0.5 + (q.st.def - dri) / 140, 0.1, 0.95) * (q.gk ? 2 : 1) * (q.jockT > 0.25 ? 1.5 : 1) * (p.shield ? 0.4 : 1);
      if (Math.random() < rate * dt) { this.gain(q); this.ev('tackle', 1, q.i, p.i); q.s.tk++; return; }
    }
  }
  gain(p) {
    const b = this.b, from = b.passFrom >= 0 ? this.P[b.passFrom] : null;
    if (from && from.team === p.team && from !== p) from.s.pok++;
    const ret = b.retTo; b.passFrom = -1; b.retTo = -1; b.to = -1;
    if (p.gk && this.inOwnZone(p, b.x, b.z)) { b.hands = p.i; b.owner = -1; b.handsT = this.t; p.anim = A.HOLD; p.animT = 0; }
    else { b.owner = p.i; b.hands = -1; }
    this.touch(p);
    p.ai.dec = Math.min(p.ai.dec, 0.08 + Math.random() * 0.1);
    const one2 = ret >= 0 && this.P[ret].team === p.team && !p.human && !p.gk && this.t - b.retT < 3;
    if (one2) p.ai.ret = ret;
    // Contrôle orienté : la première touche part dans la direction du stick
    if (p.human && b.owner === p.i) { const I = p.inp, m = hyp(I.mx, I.mz); if (m > 0.3) { const want = Math.atan2(I.mz, I.mx), d = angDiff(p.face, want); p.face += clamp(d, -2.1, 2.1); } }
    // Changement de joueur automatique quand un coéquipier reçoit le ballon (en solo)
    for (const h in this.teamCtl) if (this.teamCtl[h] && this.P[this.ctl[h]].team === p.team && !p.gk && !(p.human && p.human !== h) && !(one2 && this.ctl[h] === ret)) this.setCtl(h, p);
    // En défense : on prend le défenseur le mieux placé si le joueur actuel est loin
    for (const h in this.teamCtl) {
      if (!this.teamCtl[h] || p.gk) continue; const cur = this.P[this.ctl[h]]; if (cur.team === p.team) continue;
      let best = null, bd = 1e9;
      for (const q of this.L) if (q.team === cur.team && !q.gk && !(q.human && q.human !== h)) { const d = hyp(q.x - p.x, q.z - p.z) + (this.goalSide(q, p.x) ? 0 : 2.5); if (d < bd) { bd = d; best = q; } }
      if (best && best !== cur && hyp(cur.x - p.x, cur.z - p.z) > bd + 3) this.setCtl(h, best);
    }
  }
  inOwnZone(p, x, z) { const sg = -this.side(p.team); return hyp(x - sg * HL, z) < ZR && sg * x < HL + 0.2; }
  touches() {
    const b = this.b; if (b.owner >= 0 || b.hands >= 0) return;
    let best = null, bd = 1e9;
    for (const p of this.L) {
      if (p.stun > 0 || p.kickCd > 0 || p.fooled > 0 || b.noTouch === p.i) continue;
      const d = hyp(b.x - p.x, b.z - p.z);
      const reach = p.gk && this.inOwnZone(p, b.x, b.z) ? 0.9 - this.helpGK(p) * 2 : p.human ? 0.8 : 0.72;
      if (d < reach && d < bd && b.y < (p.gk && this.inOwnZone(p, b.x, b.z) ? 2.3 : 1.95)) { bd = d; best = p; }
    }
    if (!best) return;
    const p = best, rel = hyp(b.vx - p.vx, b.vz - p.vz) + Math.abs(b.vy) * 0.4;
    if (p.gk && this.inOwnZone(p, b.x, b.z)) {
      if (this.slips(p)) return;
      if (rel < (15 + p.st.def * 0.1) * (1 - this.helpGK(p) * 1.5)) { this.gain(p); if (rel > 8) { p.s.sv++; this.ev('save', 1); } }
      else this.parry(p);
      return;
    }
    if (b.y > 0.75) { // poitrine ou tête : amorti
      const f = rel < 11 ? 0.25 : 0.6; this.touch(p);
      b.vx = p.vx * 0.9 + (b.vx - p.vx) * -f * 0.3 + Math.cos(p.face) * 1.2; b.vz = p.vz * 0.9 + (b.vz - p.vz) * -f * 0.3 + Math.sin(p.face) * 1.2; b.vy = Math.min(b.vy, 0) * 0.2 - 0.5;
      p.kickCd = 0.18; b.passFrom = b.passFrom >= 0 && this.P[b.passFrom].team === p.team ? b.passFrom : -1;
      if (b.passFrom >= 0) this.P[b.passFrom].s.pok++, b.passFrom = -1;
      this.ev('kick', 0.12, b.x, b.z, p.i); return;
    }
    const ctrlMax = 10.5 + p.st.dri * 0.1 + (p.human ? 1.5 : 0);
    if (rel < ctrlMax) this.gain(p);
    else { // contrôle raté : le ballon rebondit sur le joueur
      this.touch(p); const k = 0.3 + Math.random() * 0.2;
      b.vx = p.vx + (b.vx - p.vx) * -k + (Math.random() - 0.5) * 3; b.vz = p.vz + (b.vz - p.vz) * -k + (Math.random() - 0.5) * 3;
      p.kickCd = 0.25; b.passFrom = -1; this.ev('kick', 0.2, b.x, b.z, p.i);
    }
  }
  parry(g) {
    const b = this.b, sg = -this.side(g.team), sp = hyp(b.vx, b.vy, b.vz);
    this.touch(g); g.kickCd = 0.4;
    b.vx = -sg * (2 + sp * 0.25) * (0.7 + Math.random() * 0.6); b.vz = (Math.sign(b.z - g.z) || 1) * sp * (0.15 + Math.random() * 0.3); b.vy = 1.5 + Math.random() * 4;
    g.s.sv++; this.ev('save', 0); this.ev('crowd', 'ooh');
  }
  // Le gardien en plongeon ou debout : contact avec le corps et les bras
  keepers() {
    const b = this.b;
    if (b.owner >= 0) { // sortie dans les pieds d'un attaquant
      const o = this.P[b.owner];
      for (const g of this.L) {
        const a = g.act; if (!g.gk || g.team === o.team || !a || a.k !== 'dive' || !a.sm || a.done) continue;
        if (hyp(b.x - g.x, b.z - g.z) > 1.05) continue;
        a.done = true;
        if (Math.random() < clamp(0.5 + (g.st.def - o.st.dri) / 140 - (o.protect > 0 ? 0.4 : 0), 0.15, 0.85)) {
          g.s.sv++; this.ev('save', 1); this.ev('crowd', 'ooh'); this.ev('tackle', 1, g.i, o.i);
          o.stun = 0.35; o.anim = A.STUMBLE; o.animT = 0;
          if (this.inOwnZone(g, b.x, b.z)) this.gain(g); else { b.owner = -1; b.vx = (Math.random() - 0.5) * 4; b.vz = (Math.random() - 0.5) * 4; this.touch(g); }
        }
        return;
      }
      return;
    }
    if (b.hands >= 0) return;
    for (const g of this.L) {
      if (!g.gk || g.kickCd > 0) continue;
      if (!this.inOwnZone(g, b.x, b.z)) continue;
      const a = g.act && g.act.k === 'dive' ? g.act : null, help = this.helpGK(g);
      // Sur une frappe d'un joueur humain, le gardien bot couvre un peu moins (bras moins longs, moins de prises)
      let x1 = g.x, y1 = 0.15, z1 = g.z, x2 = g.x, y2 = 2.2, z2 = g.z, R = 0.5 - help * 0.6;
      if (a) { const h = clamp(a.h, 0.3, 2.1), dir = a.dir; if (dir) { z1 = g.z - dir * 0.55; y1 = 0.35; z2 = g.z + dir * (1.0 - help * 1.6); y2 = h; R = 0.42 - help * 0.6; } else { y2 = 2.45; } }
      const vx = x2 - x1, vy = y2 - y1, vz = z2 - z1, L = vx * vx + vy * vy + vz * vz;
      const t = clamp(((b.x - x1) * vx + (b.y - y1) * vy + (b.z - z1) * vz) / L, 0, 1);
      const d = hyp(x1 + vx * t - b.x, y1 + vy * t - b.y, z1 + vz * t - b.z);
      if (d < R + BR) {
        if (this.slips(g)) return;
        const sp = hyp(b.vx, b.vy, b.vz), catchMax = (13 + g.st.def * 0.12) * (a && a.dir ? 0.78 : 1) * (1 - help * 1.5);
        if (sp < catchMax * (0.8 + Math.random() * 0.35)) { this.gain(g); g.s.sv++; if (sp > 9) { this.ev('save', 1); this.ev('crowd', 'ooh'); } }
        else this.parry(g);
        return;
      }
    }
  }

  /* ---------- Intelligence des bots ---------- */
  chasers() {
    // Prévision du ballon (2 s) et joueur le plus rapide à l'atteindre dans chaque équipe
    const b = this.b, pr = this.pred = [];
    let x = b.x, y = b.y, z = b.z, vx = b.vx, vy = b.vy, vz = b.vz;
    const owned = b.owner >= 0 || b.hands >= 0;
    for (let i = 0; i < 24; i++) {
      const dt = 0.1;
      if (!owned) {
        if (y > BR + 0.05 || vy > 0.5) { vy -= G * dt; y += vy * dt; if (y < BR) { y = BR; vy = -vy * 0.5; if (vy < 1) vy = 0; } }
        const h = hyp(vx, vz); if (y <= BR + 0.05 && h > 0) { const nh = Math.max(0, h - (C0 + C1 * h) * dt); vx *= nh / h; vz *= nh / h; }
        x += vx * dt; z += vz * dt;
        if (Math.abs(z) > HW - BR) { z = Math.sign(z) * (HW - BR); vz = -vz * 0.7; }
        if (Math.abs(x) > HL - BR && !(Math.abs(z) < GW)) { x = Math.sign(x) * (HL - BR); vx = -vx * 0.7; }
      }
      pr.push([x, y, z]);
    }
    this.chase = [null, null];
    for (const team of [0, 1]) {
      let best = null, bt = 1e9;
      for (const p of this.L) {
        if (p.team !== team || p.gk || p.stun > 0 || p.kickCd > 0) continue;
        if (b.to >= 0 && this.P[b.to].team === team) { if (b.to === p.i) { best = p; break; } continue; }
        const sp = 5.6 + p.st.vit * 0.028;
        let tt = 3;
        for (let i = 0; i < pr.length; i++) { const [px, py, pz] = pr[i]; const d = hyp(px - p.x, pz - p.z) - 0.6; if (d <= sp * (i + 1) * 0.1 && py < 2) { tt = (i + 1) * 0.1; break; } }
        tt += hyp(b.x - p.x, b.z - p.z) * 0.01;
        if (tt < bt) { bt = tt; best = p; }
        if (best === p && b.to === p.i) break;
      }
      this.chase[team] = best;
    }
  }
  interceptPoint(p) {
    const sp = (5.6 + p.st.vit * 0.028) * 0.9;
    for (let i = 0; i < this.pred.length; i++) { const [x, y, z] = this.pred[i]; if (hyp(x - p.x, z - p.z) - 0.5 <= sp * (i + 1) * 0.1 && y < 1.8) return [x, z]; }
    const l = this.pred[this.pred.length - 1]; return [l[0], l[2]];
  }
  goTo(p, x, z, sprint, slowR = 1.4) {
    // Les joueurs de champ restent hors des surfaces
    if (!p.gk) for (const sg of [-1, 1]) { const d = hyp(x - sg * HL, z), R = ZR + 0.4; if (d < R) { const k = R / Math.max(d, 0.01); x = sg * HL + (x - sg * HL) * k; z *= k; } }
    x = clamp(x, -HL + 0.6, HL - 0.6); z = clamp(z, -HW + 0.6, HW - 0.6);
    const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz);
    if (d < 0.15) { p.wx = p.wz = 0; p.spr = false; return d; }
    const m = clamp(d / slowR, 0, 1); p.wx = dx / d * m; p.wz = dz / d * m;
    p.spr = sprint && d > 2.5 && p.stam > 0.3;
    return d;
  }
  formation(p, attacking) {
    const b = this.b, s = this.side(p.team), [bu, bv] = FORM[p.role];
    const ballU = b.x * s / HL, ballV = b.z / HW;
    let u = attacking ? bu + 0.32 + ballU * 0.35 : bu - 0.04 + ballU * 0.42;
    let v = bv * (attacking ? 1.1 : 0.85) + ballV * 0.3;
    if (p.role === 'pt' && attacking) u = Math.max(u, 0.55);
    u = clamp(u, -0.8, 0.82); v = clamp(v, -0.85, 0.85);
    return [s * u * HL, v * HW];
  }
  ai(p, dt) {
    const b = this.b, ph = this.phase;
    p.ai.dec -= dt; if (p.ai.tackCd > 0) p.ai.tackCd -= dt;
    p.spr = false; p.jock = false; p.callPress = false; p.stance = false; p.shield = false;
    if (ph === 'goal') {
      if (this.scorer >= 0 && p.team === this.P[this.scorer].team && p.i !== this.scorer && !p.gk && this.pt < 3) { const sc = this.P[this.scorer]; this.goTo(p, sc.x - Math.cos(p.i) * 1.2, sc.z - Math.sin(p.i) * 1.2, true); }
      else { const [x, z] = this.formation(p, false); this.goTo(p, x * 0.5, z, false); p.wx *= 0.5; p.wz *= 0.5; }
      return;
    }
    if (ph === 'half' || ph === 'end' || ph === 'intro') { p.wx = p.wz = 0; return; }
    if (ph === 'kickoff' || ph === 'fk' || ph === 'pen') { this.aiSet(p); return; }
    if (p.gk) { this.aiGK(p, dt); return; }
    if (b.owner === p.i) { this.aiCarrier(p, dt); return; }
    const o = b.owner >= 0 ? this.P[b.owner] : b.hands >= 0 ? this.P[b.hands] : null;
    // Une-deux : remise en une touche
    if (p.ai.ret >= 0) p.ai.ret = -1;
    if (o && o.team === p.team) this.aiSupport(p);
    else if (o) this.aiDefend(p, o);
    else {
      const ch = this.chase[p.team];
      if (ch === p) {
        const [x, z] = this.interceptPoint(p);
        this.goTo(p, x, z, true, 0.3);
        // Reprise directe si le ballon arrive vite près du but adverse
        if (this.canStrike(p) && hyp(b.vx, b.vz) > 7 && hyp(this.side(p.team) * HL - p.x, p.z) < 11 && Math.random() < 0.3) this.shoot(p, 0.8, (Math.random() - 0.5) * 1.6);
      } else {
        const lastTeam = b.last >= 0 ? this.P[b.last].team : -1;
        const [x, z] = this.formation(p, lastTeam === p.team);
        this.goTo(p, x, z, hyp(x - p.x, z - p.z) > 6);
      }
    }
  }
  aiSet(p) {
    const sp = this.setp, b = this.b;
    if (p.i === sp.taker) {
      p.wx = p.wz = 0;
      if (this.pt < (sp.kind === 'kickoff' ? 0.9 : 1.3)) return;
      const s = this.side(p.team), dG = hyp(s * HL - b.x, b.z);
      if (sp.kind === 'pen') { this.shoot(p, 0.55 + Math.random() * 0.4, (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.5)); return; }
      if (sp.kind === 'fk' && dG < 13) { this.shoot(p, 0.75, (Math.random() - 0.5) * 1.8); return; }
      const q = this.bestPass(p); this.passTo(p, q ? q.q : this.mates(p).find(m => !m.gk), false);
      return;
    }
    if (sp.kind === 'pen') { p.wx = p.wz = 0; if (p.gk && p.team !== sp.team) this.aiGK(p, DT); return; }
    if (p.gk) { this.aiGK(p, DT); return; }
    const [x, z] = this.formation(p, p.team === sp.team);
    this.goTo(p, x, z, false);
  }
  aiSupport(p) {
    const b = this.b, c = b.owner >= 0 ? this.P[b.owner] : this.P[b.hands];
    if (p.ai.dec <= 0 || hyp(p.ai.tx - p.x, p.ai.tz - p.z) < 0.5) {
      p.ai.dec = 0.45 + Math.random() * 0.4;
      const [fx, fz] = this.formation(p, true), s = this.side(p.team);
      let best = [fx, fz], bs = -1e9;
      for (let k = 0; k < 7; k++) {
        const x = k ? fx + (Math.random() - 0.3) * 7 * s : fx, z = k ? fz + (Math.random() - 0.5) * 7 : fz;
        if (Math.abs(x) > HL - 1 || Math.abs(z) > HW - 1) continue;
        let open = 9; for (const o of this.opps(p)) open = Math.min(open, hyp(o.x - x, o.z - z));
        let crowd = 0; for (const m of this.mates(p)) if (m !== c && m !== p) crowd += Math.max(0, 4 - hyp(m.x - x, m.z - z));
        const dc = hyp(x - c.x, z - c.z), lane = this.laneBlock(c.x, c.z, x, z, p.team);
        const sc = Math.min(open, 5) * 0.5 + Math.min(lane, 3) * 0.6 + (x * s / HL) * (c.human ? 1.8 : 1.2) - Math.abs(dc - 8) * 0.12 - crowd * 0.4 - hyp(x - p.x, z - p.z) * 0.05;
        if (sc > bs) { bs = sc; best = [x, z]; }
      }
      p.ai.tx = best[0]; p.ai.tz = best[1];
    }
    this.goTo(p, p.ai.tx, p.ai.tz, hyp(p.ai.tx - p.x, p.ai.tz - p.z) > 4);
  }
  aiDefend(p, o) {
    const b = this.b, s = this.side(p.team), ogx = -s * HL;
    const ch = this.chase[p.team];
    // Pressing : le plus proche va au porteur
    let presser = null, pd = 1e9;
    for (const q of this.L) if (q.team === p.team && !q.gk && q.stun <= 0) { const d = hyp(q.x - o.x, q.z - o.z); if (d < pd) { pd = d; presser = q; } }
    if (presser === p && b.hands < 0) { this.pressCarrier(p, o); return; }
    // Pressing demandé par un joueur humain de l'équipe : le coéquipier le plus proche y va aussi
    if (b.hands < 0 && this.L.some(q => q.team === p.team && q.callPress)) {
      let best = null, bd = 1e9;
      for (const q of this.L) if (q.team === p.team && !q.gk && q !== presser && !q.callPress && !(q.human && this.ctl[q.human] === q.i) && q.stun <= 0) { const d = hyp(q.x - o.x, q.z - o.z); if (d < bd) { bd = d; best = q; } }
      if (best === p) { this.pressCarrier(p, o); return; }
    }
    // Marquage : l'attaquant le plus dangereux pas encore marqué
    if (p.ai.dec <= 0) {
      p.ai.dec = this.D.react + Math.random() * 0.2;
      const taken = new Set([presser && presser.i]);
      const mine = this.L.filter(q => q.team === p.team && !q.gk && q !== presser).sort((a, c) => a.i - c.i);
      const threats = this.L.filter(q => q.team !== p.team && !q.gk && q !== o).sort((a, c) => hyp(a.x - ogx, a.z) - hyp(c.x - ogx, c.z));
      // Affectation simple : chaque défenseur prend la menace la plus proche de lui encore libre
      const assign = {};
      for (const m of mine) { let bt = null, bd = 1e9; for (const t of threats) { if (taken.has('t' + t.i)) continue; const d = hyp(t.x - m.x, t.z - m.z); if (d < bd) { bd = d; bt = t; } } if (bt) { taken.add('t' + bt.i); assign[m.i] = bt.i; } }
      p.ai.mark = assign[p.i] != null ? assign[p.i] : -1;
    }
    const t = p.ai.mark >= 0 ? this.P[p.ai.mark] : null;
    if (t) {
      const gx = ogx - t.x, gz = -t.z, gd = hyp(gx, gz) || 1;
      const bx = b.x - t.x, bz = b.z - t.z, bd = hyp(bx, bz) || 1;
      this.goTo(p, t.x + gx / gd * 1.5 + bx / bd * 0.6, t.z + gz / gd * 1.5 + bz / bd * 0.6, hyp(t.x - p.x, t.z - p.z) > 4);
    } else {
      const [x, z] = this.formation(p, false); this.goTo(p, x, z, false);
    }
    // Interception d'une passe qui passe près
    if (ch === p && b.owner < 0) { const [x, z] = this.interceptPoint(p); this.goTo(p, x, z, true, 0.3); }
  }
  pressCarrier(p, o) {
    const b = this.b, ogx = -this.side(p.team) * HL;
    const gx = ogx - o.x, gz = -o.z, gd = hyp(gx, gz) || 1;
    const d = hyp(o.x - p.x, o.z - p.z);
    const tx = o.x + gx / gd * 0.9 + o.vx * 0.15, tz = o.z + gz / gd * 0.9 + o.vz * 0.15;
    this.goTo(p, tx, tz, d > 2.5, 0.6);
    p.stance = d < 2.8; // posture de duel (visuelle)
    const react = this.D.react;
    if (d < 1.5 && p.ai.tackCd <= 0 && !p.act && p.fooled <= 0) {
      p.ai.tackCd = 0.4 + react * 3 + Math.random() * 0.6;
      const facing = (Math.cos(p.face) * (b.x - p.x) + Math.sin(p.face) * (b.z - p.z)) / (hyp(b.x - p.x, b.z - p.z) || 1);
      const r = Math.random();
      if (facing > 0.4 && r < 0.45 + this.diff * 0.1) this.tackle(p);
      else if (r < 0.65 && d < 1.2 && p.st.phy > o.st.phy) this.charge(p);
    }
  }
  bestPass(p) {
    const s = this.side(p.team), gx = s * HL;
    let best = null;
    for (const q of this.mates(p)) {
      const d = hyp(q.x - p.x, q.z - p.z); if (d < 3 || d > 26) continue;
      const lane = this.laneBlock(p.x, p.z, q.x, q.z, p.team);
      let open = 9; for (const o of this.opps(p)) open = Math.min(open, hyp(o.x - q.x, o.z - q.z));
      const gain = (hyp(gx - p.x, p.z) - hyp(gx - q.x, q.z)) / HL;
      const sc = gain * 1.6 + Math.min(open, 5) * 0.18 + Math.min(lane, 2.5) * 0.5 - (lane < 0.9 ? 1.2 : 0) - d * 0.025 - (q.gk ? 1.2 : 0) + (q.human ? 0.25 : 0);
      if (!best || sc > best.s) best = { q, s: sc, lane, open };
    }
    return best;
  }
  aiCarrier(p, dt) {
    const b = this.b, s = this.side(p.team), gx = s * HL;
    if (this.training) { p.wx = p.wz = 0; return; }
    if (p.ai.ret >= 0) { // une-deux : remise immédiate dans la course
      const r = this.P[p.ai.ret]; p.ai.ret = -1;
      this.passTo(p, r, false); return;
    }
    if (p.ai.dec > 0) { this.steer(p); return; }
    p.ai.dec = this.D.react * (0.7 + Math.random() * 0.6);
    const dG = hyp(gx - p.x, p.z);
    let front = 9, near = 9, fq = null;
    const fx = Math.cos(p.face), fz = Math.sin(p.face);
    for (const o of this.opps(p)) { const vx = o.x - p.x, vz = o.z - p.z, d = hyp(vx, vz); near = Math.min(near, d); if (!o.gk && d < front && (vx * fx + vz * fz) / d > 0.2) { front = d; fq = o; } }
    const n = () => (Math.random() - 0.5) * 0.35 * this.D.err;
    let shootS = -9;
    if (dG < 16 && s * p.x > 0) {
      const lane = Math.min(this.laneBlock(p.x, p.z, gx, -GW * 0.7, p.team), this.laneBlock(p.x, p.z, gx, GW * 0.7, p.team));
      const ang = Math.abs(p.z) / (Math.abs(gx - p.x) + 1);
      shootS = 1.3 - dG / 12 + (lane > 1 ? 0.35 : -0.25) - ang * 0.5 + (p.st.tir - 65) / 120 + (dG < 8 ? 0.5 : 0) + n();
    }
    const bp = this.bestPass(p);
    let passS = bp ? bp.s * 0.6 + (near < 1.6 ? 0.45 : 0) + n() : -9;
    let dribS = 0.35 + Math.min(front, 6) * 0.06 - (front < 1.4 ? 0.5 : 0) + (p.st.dri - 65) / 200 + n();
    // Geste technique face à un défenseur proche
    if (fq && front < 2.4 && front > 0.9 && p.tricks.length && Math.random() < 0.22 * p.st.dri / 75 && !p.act) {
      const k = TRICKS.findIndex(t => t.id === p.tricks[Math.floor(Math.random() * p.tricks.length)]);
      const side = Math.random() < 0.5 ? 1 : -1;
      this.trick(p, k, Math.cos(p.face + side), Math.sin(p.face + side));
      return;
    }
    if (shootS > passS && shootS > dribS && shootS > 0.15) {
      if (fq && front < 2.3 && !p.act && Math.random() < 0.1 * p.st.dri / 70) { this.fakeShot(p); p.ai.dec = 0.45; return; }
      const g = this.gkOf(1 - p.team), z = g.z > 0.2 ? -1 : g.z < -0.2 ? 1 : (Math.random() < 0.5 ? -1 : 1);
      if (Math.abs(gx - g.x) > 2.6 && dG > 6 && dG < 17 && Math.abs(g.x - p.x) > 2.5 && Math.random() < 0.3 + p.st.tir / 500) { this.chip(p, null); return; }
      this.shoot(p, clamp(0.45 + dG / 25 + Math.random() * 0.25, 0.3, 1), z * (0.55 + Math.random() * 0.4));
      return;
    }
    if (passS > dribS && bp) {
      const lob = bp.lane < 0.9 && hyp(bp.q.x - p.x, bp.q.z - p.z) > 9;
      if (Math.random() < 0.12 && !lob && !bp.q.human) { this.passTo(p, bp.q, false); this.b.retTo = p.i; this.b.retT = this.t; }
      else this.passTo(p, bp.q, lob);
      return;
    }
    this.steer(p);
  }
  steer(p) {
    // Conduite de balle : vers le but, en évitant les adversaires, les murs et les surfaces
    const s = this.side(p.team), gx = s * (HL - ZR - 1.2);
    let dx = gx - p.x, dz = (Math.abs(p.x - gx) < 4 ? -p.z * 0.6 : -p.z * 0.15), d = hyp(dx, dz) || 1; dx /= d; dz /= d;
    let ax = 0, az = 0;
    for (const o of this.opps(p)) {
      const vx = p.x - o.x, vz = p.z - o.z, dd = hyp(vx, vz); if (dd > 5 || dd < 0.01) continue;
      const w = (5 - dd) / 5; ax += vx / dd * w * 1.6; az += vz / dd * w * 1.6;
    }
    if (Math.abs(p.z) > HW - 2.5) az -= Math.sign(p.z) * 1.2;
    let wx = dx + ax, wz = dz + az;
    const od = hyp(s * HL - p.x, p.z); if (od < ZR + 2.2) { wx = -s * 0.3; wz = p.z > 0 ? -1 : 1; }
    const m = hyp(wx, wz) || 1; p.wx = wx / m; p.wz = wz / m;
    p.spr = p.stam > 0.35 && hyp(...this.nearestOpp(p)) > 3;
  }
  nearestOpp(p) { let b = [9, 9], bd = 1e9; for (const o of this.opps(p)) { const d = hyp(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = [o.x - p.x, o.z - p.z]; } } return b; }
  aiGK(p, dt) {
    const b = this.b, sg = -this.side(p.team), gx = sg * HL;
    if (b.hands === p.i) {
      p.wx = p.wz = 0;
      if (this.training) return;
      const held = this.t - b.handsT, bp0 = held > 0.5 ? this.bestPass(p) : null;
      const quick = bp0 && bp0.lane > 2 && (bp0.q.x - p.x) * -sg > 6 && hyp(bp0.q.x - p.x, bp0.q.z - p.z) < 18;
      if (held > (quick ? 0.55 : 1.1 + Math.random() * 0.4) || held > 5) {
        const bp = bp0 || this.bestPass(p);
        if (bp && hyp(bp.q.x - p.x, bp.q.z - p.z) < 18 && bp.lane > 1) this.gkThrow(p, bp.q);
        else { const q = this.mates(p).filter(m => !m.gk).sort((a, c) => (c.x * -sg) - (a.x * -sg))[0]; this.gkPunt(p, q, -sg, 0); }
      }
      return;
    }
    if (p.act && p.act.k === 'dive') return;
    if (b.owner === p.i) { // ballon au pied (hors de sa surface) : il le prend en main s'il peut, sinon il relance tout de suite
      p.wx = p.wz = 0;
      if (this.inOwnZone(p, b.x, b.z)) { b.owner = -1; b.hands = p.i; b.handsT = this.t; p.anim = A.HOLD; p.animT = 0; return; }
      if (p.kickCd > 0 || this.training) return;
      const bp = this.bestPass(p);
      if (bp) this.passTo(p, bp.q, bp.lane < 0.9 && hyp(bp.q.x - p.x, bp.q.z - p.z) > 9);
      else this.kick(p, -sg * 13, 4, -p.z * 0.4, 0, A.KICK, 0.6);
      return;
    }
    // Tir cadré qui arrive : réflexe, puis plongeon
    const toward = b.vx * sg > 4 && b.owner < 0;
    if (toward) {
      const t = (p.x - b.x) / b.vx;
      if (t > 0 && t < 1.2) {
        if (p.ai.seen < 0) { p.ai.seen = this.t; p.ai.sz = p.z; }
        // Frappe d'un joueur humain : le gardien bot plonge un peu moins vite (selon la difficulté)
        const help = this.helpGK(p);
        const rd = (0.3 - p.st.def * 0.0022) * (0.75 + this.D.react) + help * 1.2;
        p.ai.slow = 1 - help * 1.2;
        const zc = b.z + b.vz * t, yc = Math.max(BR, b.y + b.vy * t - 4.9 * t * t);
        const tg = (gx - b.x) / b.vx, zg = b.z + b.vz * tg;
        // Pris de vitesse par la frappe d'un humain : appuis figés pendant le temps de réaction
        if (help > 0 && Math.abs(zg) < GW + 0.5 && this.t - p.ai.seen <= rd) { p.wx = p.wz = 0; p.vx *= 0.8; p.vz *= 0.8; return; }
        if (Math.abs(zg) < GW + 0.5 && this.t - p.ai.seen > rd) {
          const need = zc - p.z;
          if (yc > GH + 0.55 && Math.abs(gx - p.x) > 1.2) { // ballon piqué au-dessus de lui : il recule vers sa ligne
            this.goTo(p, gx - sg * 0.5, clamp(zg, -GW + 0.3, GW - 0.3), true, 0.3); p.spr = true; return;
          }
          if (Math.abs(need) > 0.6 || yc > 2.1) this.dive(p, Math.sign(need), clamp(yc, 0.3, 2.1));
          else this.goTo(p, p.x, zc, false, 0.2);
          return;
        }
      }
    } else { p.ai.seen = -1; p.ai.slow = 1; }
    // Placement : entre le ballon et le centre du but, sort face à un attaquant seul
    const bx = b.x - gx, bz = b.z, bd = hyp(bx, bz) || 1;
    let r = clamp(0.7 + bd * 0.09, 0.7, 2.6);
    const o = b.owner >= 0 ? this.P[b.owner] : null;
    if (o && o.team !== p.team && bd < 9) r = clamp(bd - 1.3, 0.8, ZR - 0.6);
    // Attaquant seul tout près : plongeon dans les pieds
    if (o && o.team !== p.team && !p.act && p.ai.tackCd <= 0) {
      const db = hyp(b.x - p.x, b.z - p.z);
      if (db < 1.8 && bd < ZR + 1.2) {
        p.ai.tackCd = 0.7 + this.D.react * 2;
        if (Math.random() < 0.3 + p.st.def / 250) { this.dive(p, Math.sign(b.z - p.z) || 1, 0.3); p.act.sm = true; p.act.sx = (b.x - p.x) / (db || 1) * 5; p.act.dur = 0.9; return; }
      }
    }
    if (!o && b.hands < 0) {
      if (this.inOwnZone(p, b.x, b.z) && hyp(b.vx, b.vz) < 6) { this.goTo(p, b.x, b.z, true, 0.2); return; }
      // Ballon en profondeur qui va entrer dans la surface : il sort s'il arrive avant les attaquants
      const pr = this.pred, spd = 5.4 + p.st.vit * 0.025, bv = hyp(b.vx, b.vz);
      const onTarget = b.vx * sg > 2 && Math.abs(b.z + b.vz * (gx - b.x) / b.vx) < GW + 0.6;
      if (bv < 12 && !onTarget) for (let i = 0; i < pr.length; i++) {
        const [x, y, z] = pr[i]; if (y > 2.2 || !this.inOwnZone(p, x, z)) continue;
        const t = (i + 1) * 0.1; if (hyp(x - p.x, z - p.z) - 0.7 > spd * t + 0.3) continue;
        let oppT = 9; for (const q of this.opps(p)) if (!q.gk && q.stun <= 0) oppT = Math.min(oppT, Math.max(0, hyp(x - q.x, z - q.z) - 0.7) / (5.6 + q.st.vit * 0.028));
        if (oppT < t + 0.3) break;
        this.goTo(p, x, z, true, 0.2); return;
      }
    }
    const tx = gx + bx / bd * r, tz = clamp(bz / bd * r, -GW - 0.4, GW + 0.4);
    this.goTo(p, tx, tz, bd < 10, 0.5);
  }

  /* ---------- Réseau : image compacte du match ---------- */
  snap(ev) {
    const r = v => Math.round(v * 100) / 100, b = this.b;
    const p = [];
    for (const q of this.P) p.push(r(q.x), r(q.z), r(q.face), r(q.vx), r(q.vz), q.anim, r(q.animT), q.anim === A.DIVE ? q.animV : q.animV | 0, Math.round(q.stam * 100), q.anim === A.DIVE && q.act ? r(q.act.h) : 0);
    return { t: 'snap', ph: this.phase, pt: r(this.pt), c: r(this.clock), h: this.half, s: this.score, b: [r(b.x), r(b.y), r(b.z), r(b.vx), r(b.vy), r(b.vz), b.owner, b.hands], p, ctl: this.ctl, ev, poss: this.poss.map(r) };
  }
  result() {
    return { score: this.score, poss: this.poss, players: this.P.map(p => ({ name: p.name, team: p.team, human: p.human, role: p.role, s: p.s })) };
  }
}

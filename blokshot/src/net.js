// Réseau. L'hôte est le joueur qui crée le salon : tout passe par lui.
// 1) Connexion directe entre appareils (WebRTC via PeerJS) : la plus rapide.
// 2) Si elle est bloquée (wifi d'école, d'entreprise…), relais par une base Firebase Realtime Database :
//    les messages passent par un serveur web, comme n'importe quel site, donc ça marche partout.
//    L'hôte écoute les deux à la fois ; l'invité essaie la connexion directe puis bascule tout seul.
import { Peer } from 'peerjs';
import { initializeApp } from 'firebase/app';
import { getDatabase, connectDatabaseEmulator, ref, child, get, set, push, update, remove, onChildAdded, onChildRemoved, onValue, onDisconnect, serverTimestamp } from 'firebase/database';

const PREFIX = 'blokshot-v1-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
export const cleanCode = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const Q = new URLSearchParams(location.search);

/* ---------- Réglages (relais.json, à côté de index.html) ----------
   { "firebase": "https://ton-projet-default-rtdb.europe-west1.firebasedatabase.app",
     "metered": { "app": "", "apiKey": "" } }      (relais TURN en plus, facultatif) */
let CFG = null;
async function getJSON(url, ms) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { cache: 'no-store', signal: ac.signal }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(t); }
}
async function loadCfg() {
  if (CFG) return CFG;
  const j = (await getJSON('relais.json?t=' + Date.now(), 4000)) || {}, ice = [];
  if (Array.isArray(j.iceServers)) ice.push(...j.iceServers.filter(s => s && s.urls));
  const M = j.metered && typeof j.metered === 'object' ? j.metered : { app: j.metered, apiKey: j.apiKey };
  if (M.app && M.apiKey) {
    const app = String(M.app).replace(/^https?:\/\//, '').replace(/\.metered\.live.*$/, '');
    const a = await getJSON(`https://${app}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(M.apiKey)}`, 6000);
    if (Array.isArray(a)) ice.push(...a.filter(s => s && s.urls));
  }
  const f = typeof j.firebase === 'string' ? j.firebase.trim().replace(/\/+$/, '') : '';
  const fb = /^https:\/\/[a-z0-9.-]+\.(firebaseio\.com|firebasedatabase\.app)$/.test(f) ? f : '';
  CFG = { ice, fb: Q.get('fbemu') ? 'emu' : fb };
  return CFG;
}

function peerOptions() {
  // STUN pour trouver son adresse, puis des relais (TURN) pour les réseaux qui bloquent la connexion directe.
  const o = { debug: 0, config: { iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    ...((CFG && CFG.ice) || []),
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }
  ], sdpSemantics: 'unified-plan' } };
  // Serveur local pour les tests : ?peer=127.0.0.1:9000
  const q = Q.get('peer');
  if (q) { const [host, port] = q.split(':'); Object.assign(o, { host, port: +port || 9000, path: '/', secure: false }); }
  return o;
}

const ERR = {
  'peer-unavailable': 'Salon introuvable. Vérifie le code, ou demande à ton ami de recréer le salon.',
  'network': 'Impossible de joindre le serveur de connexion : pas d\'internet, ou ce réseau le bloque (certains wifi d\'école ou d\'entreprise). Essaie en 4G/5G.',
  'server-error': 'Le serveur de connexion ne répond pas. Réessaie dans un moment.',
  'browser-incompatible': 'Ton navigateur ne permet pas le jeu en ligne. Essaie Chrome, Firefox ou Safari à jour.',
  'unavailable-id': 'Ce code est déjà pris.',
  'relay': 'Le relais ne répond pas. Vérifie ta connexion internet et réessaie.',
  'webrtc': 'Impossible de relier les deux appareils : ce réseau (souvent un wifi d\'école ou d\'entreprise) bloque la connexion entre joueurs. Astuce : connecte un des deux appareils au partage de connexion d\'un téléphone, ou passe en 4G/5G.'
};
export const errText = e => ERR[e && e.type] || ('Erreur de connexion' + (e && e.type ? ' (' + e.type + ')' : '') + '.');
const timeout = (p, ms, type) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ type }), ms))]);

/* ---------- Connexion directe (PeerJS) ---------- */
function p2pHost(code, on) {
  return new Promise((resolve, reject) => {
    const peer = new Peer(PREFIX + code, peerOptions());
    const conns = new Map();
    let opened = false;
    peer.on('open', () => { opened = true; resolve(api); });
    peer.on('error', e => { if (!opened) { try { peer.destroy(); } catch (x) { } reject(e); } else on.error && on.error(e); });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
    peer.on('connection', c => {
      c.on('open', () => { conns.set(c.peer, c); on.join(c.peer); });
      c.on('data', d => on.msg(c.peer, d));
      const bye = () => { if (conns.delete(c.peer)) on.leave(c.peer); };
      c.on('close', bye); c.on('error', bye);
      if (c.peerConnection) c.peerConnection.addEventListener('iceconnectionstatechange', () => { const s = c.peerConnection.iceConnectionState; if (s === 'failed' || s === 'closed') bye(); });
    });
    const api = {
      send(id, m) { const c = conns.get(id); if (c && c.open) try { c.send(m); } catch (e) { } },
      all(m, except) { for (const [id, c] of conns) if (id !== except && c.open) try { c.send(m); } catch (e) { } },
      close() { for (const c of conns.values()) try { c.close(); } catch (e) { } peer.destroy(); }
    };
  });
}
function p2pJoin(code, on, ms) {
  return new Promise((resolve, reject) => {
    const peer = new Peer(peerOptions());
    let done = false;
    const fail = e => { if (done) return; done = true; try { peer.destroy(); } catch (x) { } reject(e); };
    const timer = setTimeout(() => fail({ type: 'webrtc' }), ms);
    peer.on('error', e => { if (!done) fail(e); else on.error && on.error(e); });
    peer.on('open', () => {
      const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      c.on('open', () => {
        if (done) return;
        clearTimeout(timer); done = true;
        resolve({ relay: false, send(m) { if (c.open) try { c.send(m); } catch (e) { } }, close() { try { c.close(); } catch (e) { } peer.destroy(); } });
      });
      // Échec de la liaison détecté dès qu'il arrive (sans attendre la fin du délai)
      const watch = setInterval(() => { const pc = c.peerConnection; if (done) return clearInterval(watch); if (pc && (pc.iceConnectionState === 'failed' || pc.connectionState === 'failed')) { clearInterval(watch); fail({ type: 'webrtc' }); } }, 250);
      c.on('data', d => on.msg(d));
      c.on('close', () => { if (done) on.close(); });
      c.on('error', () => { if (done) on.close(); else fail({ type: 'webrtc' }); });
    });
  });
}

/* ---------- Relais Firebase ----------
   bs/<code>/h          : présence de l'hôte (le salon disparaît quand il part)
   bs/<code>/cl/<id>    : présence de chaque invité
   bs/<code>/up         : file des messages invités → hôte
   bs/<code>/down/<id>  : file des messages hôte → invité
   Chaque message est lu puis effacé. */
let DB = null;
function db() {
  if (DB) return DB;
  const emu = Q.get('fbemu');
  const app = initializeApp({ databaseURL: emu ? 'https://demo-blokshot-default-rtdb.firebaseio.com' : CFG.fb, projectId: emu ? 'demo-blokshot' : undefined }, 'blokshot');
  DB = getDatabase(app);
  if (emu) { const [h, p] = emu.split(':'); connectDatabaseEmulator(DB, h, +p || 9100); }
  return DB;
}
const rid = () => Array.from({ length: 10 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');

async function fbHost(code, on) {
  const root = ref(db(), 'bs/' + code), offs = [], known = new Set();
  if ((await timeout(get(child(root, 'h')), 8000, 'relay')).exists()) throw { type: 'unavailable-id' };
  await onDisconnect(root).remove();
  await set(child(root, 'h'), { t: serverTimestamp() });
  offs.push(onChildAdded(child(root, 'up'), s => {
    const v = s.val(); remove(s.ref);
    if (!v || typeof v.f !== 'string' || typeof v.m !== 'string' || !/^[a-z0-9]{10}$/.test(v.f)) return;
    const id = 'fb:' + v.f;
    let m; try { m = JSON.parse(v.m); } catch (e) { return; }
    if (!known.has(id)) { if (!m || m.t !== 'hello') return; known.add(id); on.join(id); }
    on.msg(id, m);
  }));
  offs.push(onChildRemoved(child(root, 'cl'), s => { const id = 'fb:' + s.key; if (known.delete(id)) on.leave(id); }));
  const down = child(root, 'down');
  return {
    send(id, m) { if (known.has(id)) push(child(down, id.slice(3)), { m: JSON.stringify(m) }); },
    all(m, except) {
      const s = JSON.stringify(m), u = {};
      for (const id of known) if (id !== except) u[id.slice(3) + '/' + push(down).key] = { m: s };
      if (Object.keys(u).length) update(down, u);
    },
    close() { offs.forEach(f => f()); onDisconnect(root).cancel(); remove(root); }
  };
}
async function fbJoin(code, on) {
  const root = ref(db(), 'bs/' + code), cid = rid(), offs = [];
  if (!(await timeout(get(child(root, 'h')), 10000, 'relay')).exists()) throw { type: 'peer-unavailable' };
  await onDisconnect(child(root, 'cl/' + cid)).remove(); await onDisconnect(child(root, 'down/' + cid)).remove();
  await set(child(root, 'cl/' + cid), true);
  let open = true, lastSt = 0;
  offs.push(onChildAdded(child(root, 'down/' + cid), s => { const v = s.val(); remove(s.ref); if (!open || !v || typeof v.m !== 'string') return; let m; try { m = JSON.parse(v.m); } catch (e) { return; } on.msg(m); }));
  offs.push(onValue(child(root, 'h'), s => { if (!s.exists() && open) { open = false; on.close(); } }));
  const up = child(root, 'up');
  return {
    relay: true,
    send(m) {
      if (!open) return;
      if (m.t === 'st') { const t = performance.now(); if (t - lastSt < 75) return; lastSt = t; } // position : 13 fois par seconde suffit
      push(up, { f: cid, m: JSON.stringify(m) });
    },
    close() { open = false; offs.forEach(f => f()); remove(child(root, 'cl/' + cid)); remove(child(root, 'down/' + cid)); }
  };
}

/* ---------- Ce qu'utilise le jeu ---------- */
// Hôte : crée le salon (connexion directe + relais si réglé) et attend les joueurs.
export async function host(code, on) {
  await loadCfg();
  let p2p = null, fb = null, err = null;
  try { p2p = await p2pHost(code, on); } catch (e) { err = e; if (e && e.type === 'unavailable-id') throw e; }
  if (CFG.fb) try { fb = await fbHost(code, on); } catch (e) { if (e && e.type === 'unavailable-id') { if (p2p) p2p.close(); throw e; } err = err || e; }
  if (!p2p && !fb) throw err;
  let lastSnap = 0;
  return {
    relay: !!fb,
    send(id, m) { if (id.startsWith('fb:')) { if (fb) fb.send(id, m); } else if (p2p) p2p.send(id, m); },
    all(m, except) {
      if (p2p) p2p.all(m, except);
      if (fb) { if (m.t === 'snap') { const t = performance.now(); if (t - lastSnap < 95) return; lastSnap = t; } fb.all(m, except); } // 10 images par seconde par le relais
    },
    close() { if (p2p) p2p.close(); if (fb) fb.close(); }
  };
}
// Invité : connexion directe d'abord ; si elle échoue, le relais (ou tout de suite avec ?relais=1).
export async function join(code, on) {
  await loadCfg();
  let err = null;
  if (!(CFG.fb && Q.get('relais') === '1')) {
    try { return await p2pJoin(code, on, CFG.fb ? 6000 : 25000); } catch (e) { err = e; if (!CFG.fb) throw e; }
  }
  try { return await fbJoin(code, on); } catch (e) { throw (e && e.type === 'peer-unavailable' && err && err.type !== 'peer-unavailable') ? err : e; }
}

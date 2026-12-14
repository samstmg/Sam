// Réseau pair-à-pair (WebRTC via PeerJS). L'hôte est le joueur qui crée le salon : tout passe par lui.
import { Peer } from 'peerjs';

const PREFIX = 'blokshot-v1-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
export const cleanCode = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

// Relais en plus, réglés dans relais.json (à côté de index.html). Deux formes possibles :
//   { "metered": "nom-de-ton-app", "apiKey": "ta clé" }   (compte gratuit sur metered.ca)
//   { "iceServers": [ { "urls": "turns:...:443?transport=tcp", "username": "...", "credential": "..." } ] }
let extra = null;
async function getJSON(url, ms) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { cache: 'no-store', signal: ac.signal }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(t); }
}
async function loadRelays() {
  if (extra) return extra;
  const list = [], j = await getJSON('relais.json?t=' + Date.now(), 4000);
  if (j && Array.isArray(j.iceServers)) list.push(...j.iceServers.filter(s => s && s.urls));
  if (j && j.metered && j.apiKey) {
    const app = String(j.metered).replace(/^https?:\/\//, '').replace(/\.metered\.live.*$/, '');
    const a = await getJSON(`https://${app}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(j.apiKey)}`, 6000);
    if (Array.isArray(a)) list.push(...a.filter(s => s && s.urls));
  }
  extra = list;
  return list;
}
export const relayCount = () => extra ? extra.length : 0;

function peerOptions() {
  // STUN pour trouver son adresse, puis des relais (TURN) pour les réseaux qui bloquent la connexion directe
  // (wifi d'école ou d'entreprise, partage de connexion, box qui isole les appareils).
  // Ports 80 et 443 : ceux du web, rarement bloqués.
  const o = { debug: 0, config: { iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    ...(extra || []),
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }
  ], sdpSemantics: 'unified-plan' } };
  // Serveur local pour les tests : ?peer=127.0.0.1:9000
  const q = new URLSearchParams(location.search).get('peer');
  if (q) { const [host, port] = q.split(':'); Object.assign(o, { host, port: +port || 9000, path: '/', secure: false }); }
  return o;
}

const ERR = {
  'peer-unavailable': 'Salon introuvable. Vérifie le code, ou demande à ton ami de recréer le salon.',
  'network': 'Impossible de joindre le serveur de connexion : pas d\'internet, ou ce réseau le bloque (certains wifi d\'école ou d\'entreprise). Essaie en 4G/5G.',
  'server-error': 'Le serveur de connexion ne répond pas. Réessaie dans un moment.',
  'browser-incompatible': 'Ton navigateur ne permet pas le jeu en ligne. Essaie Chrome, Firefox ou Safari à jour.',
  'unavailable-id': 'Ce code est déjà pris.',
  'webrtc': 'Impossible de relier les deux appareils : ce réseau (souvent un wifi d\'école ou d\'entreprise) bloque la connexion entre joueurs. Astuce : connecte un des deux appareils au partage de connexion d\'un téléphone, ou passe en 4G/5G.'
};
export const errText = e => ERR[e && e.type] || ('Erreur de connexion' + (e && e.type ? ' (' + e.type + ')' : '') + '.');

// Hôte : crée le salon et attend les joueurs.
export async function host(code, on) {
  await loadRelays();
  return new Promise((resolve, reject) => {
    const peer = new Peer(PREFIX + code, peerOptions());
    const conns = new Map();
    let opened = false;
    peer.on('open', () => { opened = true; resolve(api); });
    peer.on('error', e => { if (!opened) reject(e); else on.error && on.error(e); });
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
      kick(id) { const c = conns.get(id); if (c) c.close(); },
      close() { for (const c of conns.values()) try { c.close(); } catch (e) { } peer.destroy(); },
      count: () => conns.size
    };
  });
}

// Invité : rejoint le salon d'un ami.
export async function join(code, on) {
  await loadRelays();
  return new Promise((resolve, reject) => {
    const peer = new Peer(peerOptions());
    let done = false;
    const fail = e => { if (done) return; done = true; try { peer.destroy(); } catch (x) { } reject(e); };
    const timer = setTimeout(() => fail({ type: 'webrtc' }), 25000);
    peer.on('error', e => { if (!done) fail(e); else on.error && on.error(e); });
    peer.on('open', () => {
      const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      c.on('open', () => {
        clearTimeout(timer); done = true;
        resolve({ send(m) { if (c.open) try { c.send(m); } catch (e) { } }, close() { try { c.close(); } catch (e) { } peer.destroy(); } });
      });
      c.on('data', d => on.msg(d));
      c.on('close', () => { if (done) on.close(); });
      c.on('error', () => { if (done) on.close(); else fail({ type: 'webrtc' }); });
    });
  });
}

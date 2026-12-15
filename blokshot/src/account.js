// Comptes et amis (Firebase, projet jeux-sam, appelé en REST sans SDK).
// Compte : pseudo + mot de passe (adresse interne pseudo@blokshot.invalid, jamais utilisée pour écrire).
// bs_users/{uid} : profil public (pseudo, niveau, en ligne, code du salon) ; bs_saves/{uid} : progression (privée) ;
// bs_links/{a_b} : demande d'ami (ok = false) ou amitié (ok = true). Règles : lb/firestore.rules.
// La connexion est partagée avec le classement mondial (clé samlb-auth) : le même joueur, le même identifiant.
const KEY = 'AIzaSyC1hT4pmTUDPE8aauZ_90VzGQvxbatFFLQ', PID = 'jeux-sam', MAIL = '@blokshot.invalid';
const AUTH = 'https://identitytoolkit.googleapis.com/v1', TOK = 'https://securetoken.googleapis.com/v1';
const DOC = `projects/${PID}/databases/(default)/documents`, FS = 'https://firestore.googleapis.com/v1/' + DOC;
const SAVE_KEYS = ['prof', 'prim', 'sec']; // ce qui forme la progression (clés blokshot-…)
const ONLINE = 150e3;
// Semaine en cours (lundi → dimanche), comme dans progress.js
function weekNow(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-W' + String(Math.ceil(((t - y0) / 864e5 + 1) / 7)).padStart(2, '0'); } // vu il y a moins de 2 min 30 : en ligne

const lget = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const lset = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);

let acct = lget('blokshot-acct'); // { uid, n } si connecté
let invited = new Set(), invCode = '', seenInv = new Set(lget('blokshot-inv-seen') || []), synced = false, dirty = false, adoptNow = false, extraOk = true;
const xpOf = o => (o && o.prof && +o.prof.xp) || 0;
let api = null, friends = [], beatT = 0, lastState = '', saveT = 0, listT = 0, busy = false, tab = 'signup';

/* ---------- Connexion ---------- */
const errText = c => ({
  EMAIL_EXISTS: 'Ce pseudo est déjà pris. Choisis-en un autre, ou connecte-toi si c\'est ton compte.',
  EMAIL_NOT_FOUND: 'Pseudo ou mot de passe incorrect.', INVALID_PASSWORD: 'Pseudo ou mot de passe incorrect.', INVALID_LOGIN_CREDENTIALS: 'Pseudo ou mot de passe incorrect.',
  USER_DISABLED: 'Ce compte est désactivé.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Trop d\'essais. Attends quelques minutes.',
  CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Reconnecte-toi puis réessaie.', TOKEN_EXPIRED: 'Reconnecte-toi puis réessaie.'
}[String(c).split(' ')[0]] || (String(c).startsWith('WEAK_PASSWORD') ? 'Mot de passe trop court (6 caractères minimum).' : 'Connexion impossible. Vérifie ta connexion internet et réessaie.'));
async function idp(path, body) {
  const r = await fetch(`${AUTH}/${path}?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || 'NETWORK');
  return j;
}
const keep = j => { const a = { uid: j.localId || j.user_id, rt: j.refreshToken || j.refresh_token, id: j.idToken || j.id_token, exp: Date.now() + (+(j.expiresIn || j.expires_in) || 3600) * 1000 }; lset('samlb-auth', a); return a; };
async function token() {
  let a = lget('samlb-auth');
  if (a && a.id && a.exp > Date.now() + 60000) return a;
  if (a && a.rt) {
    const r = await fetch(`${TOK}/token?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.rt) });
    if (r.ok) return keep(await r.json());
    if (r.status === 400 && acct) { acct = null; lset('blokshot-acct', null); lset('samlb-auth', null); friends = []; draw(); throw new Error('TOKEN_EXPIRED'); }
  }
  return null;
}
async function myTok() { const a = await token(); if (!a || !acct || a.uid !== acct.uid) throw new Error('TOKEN_EXPIRED'); return a; }

/* ---------- Firestore ---------- */
const S = v => ({ stringValue: String(v) }), I = v => ({ integerValue: String(v | 0) }), B = v => ({ booleanValue: !!v });
const val = x => !x ? null : x.stringValue != null ? x.stringValue : x.integerValue != null ? +x.integerValue : x.booleanValue != null ? x.booleanValue : x.timestampValue != null ? Date.parse(x.timestampValue) : null;
const flat = d => { const o = { id: d.name.split('/').pop() }; for (const k in d.fields || {}) o[k] = val(d.fields[k]); return o; };
async function fs(path, body, auth = true, method = 'POST') {
  const h = { 'Content-Type': 'application/json' };
  if (auth) h.Authorization = 'Bearer ' + (await myTok()).id;
  const r = await fetch(`${FS}${path}${path.includes('?') ? '&' : '?'}key=${KEY}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.status) || 'NETWORK'); e.code = r.status; throw e; }
  return j;
}
const commit = (writes, opt) => fs(':commit', { writes }, true, 'POST', opt);
const query = (col, field, value) => fs(':runQuery', { structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: S(value) } }, limit: 200 } })
  .then(r => r.filter(x => x.document).map(x => flat(x.document)));

/* ---------- Progression ---------- */
function localSave() { const o = {}; for (const k of SAVE_KEYS) { const v = lget('blokshot-' + k); if (v != null) o[k] = v; } return o; }
async function upload(keepalive) {
  if (!acct || !synced) return;
  if (!keepalive) {
    // Le compte a peut-être avancé sur un autre appareil : on ne recule jamais
    const cloud = await download();
    if (xpOf(cloud) > xpOf(localSave())) { adopt(cloud); return; }
  }
  const a = await myTok(), p = JSON.stringify(localSave());
  const body = { writes: [{ update: { name: `${DOC}/bs_saves/${a.uid}`, fields: { p: S(p) } }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] }] };
  const r = await fetch(`${FS}:commit?key=${KEY}`, { method: 'POST', keepalive: !!keepalive && p.length < 60000, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.id }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('SAVE ' + r.status);
  dirty = false;
  lset('blokshot-acct-saved', Date.now()); drawSaved();
}
async function download() {
  try { const d = await fs(`/bs_saves/${acct.uid}`, null, true, 'GET'); return JSON.parse(val(d.fields && d.fields.p) || 'null'); }
  catch (e) { if (e.code === 404) return null; throw e; }
}
// Une partie, un niveau, un équipement changé : on sauvegarde quelques secondes plus tard
addEventListener('blokshot-save', () => { if (!acct) return; dirty = true; clearTimeout(saveT); saveT = setTimeout(() => upload().catch(() => { }), 4000); });

/* ---------- Présence ---------- */
async function beat(on = true, keepalive = false) {
  if (!acct) return;
  const a = await myTok(), st = api.state();
  if (st.code !== invCode) { invCode = st.code; invited.clear(); }
  const fields = { n: S(acct.n), k: S(acct.n.toLowerCase()), lv: I(st.lv), on: B(on), c: S(on && st.code ? st.code : ''), w: S(on ? st.where : '') };
  if (on && st.code && invited.size) fields.i = S([...invited].slice(-20).join(','));
  // Classement de la semaine et carte de visite (si les règles du serveur le permettent déjà)
  if (extraOk) { fields.wk = I(st.wk || 0); fields.wi = S(st.wi || ''); fields.cd = S(String(st.cd || '').slice(0, 40)); }
  const send = f => fetch(`${FS}:commit?key=${KEY}`, { method: 'POST', keepalive, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.id }, body: JSON.stringify({ writes: [{ update: { name: `${DOC}/bs_users/${a.uid}`, fields: f }, updateTransforms: [{ fieldPath: 'seen', setToServerValue: 'REQUEST_TIME' }] }] }) });
  const r = await send(fields);
  if (r.status === 403 && extraOk && !keepalive) { extraOk = false; delete fields.wk; delete fields.wi; delete fields.cd; await send(fields); }
  lastState = JSON.stringify([st.code, st.where, st.lv, st.cd]);
}
addEventListener('pagehide', () => { if (acct) { clearTimeout(saveT); if (dirty) upload(true).catch(() => { }); beat(false, true).catch(() => { }); } });
document.addEventListener('visibilitychange', () => { if (acct && !document.hidden) { beat().catch(() => { }); refresh(); } });

/* ---------- Amis ---------- */
const pair = (x, y) => x < y ? [x, y] : [y, x];
async function refresh() {
  if (!acct) { friends = []; draw(); return; }
  try {
    const me = acct.uid, [A, Bs] = await Promise.all([query('bs_links', 'a', me), query('bs_links', 'b', me)]);
    const links = [...A, ...Bs], ids = [...new Set(links.map(l => l.a === me ? l.b : l.a))];
    const users = {};
    if (ids.length) {
      const r = await fs(':batchGet', { documents: ids.map(id => `${DOC}/bs_users/${id}`) });
      for (const x of r) if (x.found) { const u = flat(x.found); users[u.id] = u; }
    }
    friends = links.map(l => { const o = l.a === me ? l.b : l.a, u = users[o] || { n: '?', lv: 1 }; return { id: l.id, uid: o, ok: l.ok, mine: l.f === me, n: u.n, lv: u.lv || 1, on: !!u.on && Date.now() - (u.seen || 0) < ONLINE, seen: u.seen || 0, c: u.c || '', w: u.w || '', wk: u.wi === weekNow() ? u.wk || 0 : 0, cd: u.cd || '', inv: !!u.on && !!u.c && (u.i || '').split(',').includes(me) }; });
    friends.sort((x, y) => (y.on - x.on) || (x.n || '').localeCompare(y.n || ''));
  } catch (e) { if (e.message === 'TOKEN_EXPIRED') { draw(); return; } }
  draw(); badge(); drawInvite(); checkInvites();
}
async function addFriend(name) {
  const k = String(name || '').trim().toLowerCase();
  if (!k) return 'Écris le pseudo de ton ami.';
  if (k === acct.n.toLowerCase()) return 'C\'est ton propre pseudo.';
  const u = (await query('bs_users', 'k', k))[0];
  if (!u) return 'Aucun joueur avec ce pseudo. Il doit d\'abord créer son compte Blokshot.';
  const [a, b] = pair(acct.uid, u.id), id = a + '_' + b;
  const old = friends.find(f => f.id === id);
  if (old && old.ok) return 'Vous êtes déjà amis.';
  if (old && !old.mine) { await accept(id); return 'Vous êtes maintenant amis !'; }
  if (old) return 'Demande déjà envoyée.';
  try { await commit([{ update: { name: `${DOC}/bs_links/${id}`, fields: { a: S(a), b: S(b), f: S(acct.uid), ok: B(false) } }, currentDocument: { exists: false } }]); }
  catch (e) { await refresh(); const f = friends.find(x => x.id === id); if (f && !f.mine && !f.ok) { await accept(id); return 'Vous êtes maintenant amis !'; } throw e; }
  await refresh(); return 'Demande envoyée à ' + u.n + '.';
}
const accept = id => commit([{ update: { name: `${DOC}/bs_links/${id}`, fields: { ok: B(true) } }, updateMask: { fieldPaths: ['ok'] } }]);
const removeLink = id => commit([{ delete: `${DOC}/bs_links/${id}` }]);

/* ---------- Compte ---------- */
const NAME_RE = /^[A-Za-z0-9_.-]{3,14}$/;
function checkName(n) { return NAME_RE.test(n) ? '' : 'Pseudo : 3 à 14 caractères, lettres sans accent, chiffres, _ . -'; }
async function signup(n, pw) {
  const bad = checkName(n); if (bad) throw new Error(bad);
  if (pw.length < 6) throw new Error('Mot de passe trop court (6 caractères minimum).');
  const email = n.toLowerCase() + MAIL;
  let j, anon = null;
  try { anon = !acct && await token(); } catch (e) { anon = null; }
  // On garde le même identifiant que le classement mondial : le compte anonyme reçoit un pseudo et un mot de passe
  if (anon) { try { j = await idp('accounts:update', { idToken: anon.id, email, password: pw, returnSecureToken: true }); } catch (e) { if (e.message !== 'EMAIL_EXISTS') j = null; else throw e; } }
  if (!j) j = await idp('accounts:signUp', { email, password: pw, returnSecureToken: true });
  keep(j); acct = { uid: j.localId, n }; lset('blokshot-acct', acct); synced = true;
  await Promise.all([upload(), beat()]);
  api.setName(n);
}
async function login(n, pw) {
  if (!n || !pw) throw new Error('Écris ton pseudo et ton mot de passe.');
  const j = await idp('accounts:signInWithPassword', { email: n.trim().toLowerCase() + MAIL, password: pw, returnSecureToken: true });
  keep(j); acct = { uid: j.localId, n: n.trim() }; lset('blokshot-acct', acct);
  // Le pseudo exact (majuscules) est celui du profil public
  try { const u = await fs(`/bs_users/${acct.uid}`, null, true, 'GET'); const nn = val(u.fields && u.fields.n); if (nn) { acct.n = nn; lset('blokshot-acct', acct); } } catch (e) { }
  const cloud = await download();
  synced = true;
  if (cloud && cloud.prof && xpOf(cloud) >= xpOf(localSave())) {
    // On reprend la progression du compte, puis on recharge le jeu pour l'appliquer partout
    for (const k of SAVE_KEYS) lset('blokshot-' + k, cloud[k] != null ? cloud[k] : null);
    lset('blokshot-name', acct.n); lset('samlb-name', acct.n);
    await beat().catch(() => { });
    location.reload(); return;
  }
  await Promise.all([upload(), beat()]);
  api.setName(acct.n);
}
function logoutLocal() {
  acct = null; lset('blokshot-acct', null); lset('samlb-auth', null); friends = [];
  // La progression reste sur le compte ; l'appareil repart d'un profil neuf
  for (const k of SAVE_KEYS) lset('blokshot-' + k, null);
}
async function logout() {
  clearTimeout(saveT);
  try { await upload(); } catch (e) { if (!confirm('La sauvegarde en ligne a échoué (connexion ?). Te déconnecter quand même ? Tes derniers progrès sur cet appareil seront perdus.')) return; }
  try { await beat(false); } catch (e) { }
  logoutLocal(); location.reload();
}

/* ---------- Interface ---------- */
const ago = t => { const s = (Date.now() - t) / 1000; return !t ? 'jamais vu' : s < 3600 ? 'vu il y a ' + Math.max(1, Math.round(s / 60)) + ' min' : s < 86400 ? 'vu il y a ' + Math.round(s / 3600) + ' h' : 'vu il y a ' + Math.round(s / 86400) + ' j'; };
function badge() { const n = friends.filter(f => !f.ok && !f.mine).length, b = $('bAcctN'); if (b) { b.textContent = n; b.hidden = !n; } }
function drawSaved() { const e = $('acSaved'); if (!e) return; const t = lget('blokshot-acct-saved'); e.textContent = t ? 'Progression sauvegardée en ligne ✓' : ''; }
function draw() {
  const box = $('acBody'); if (!box) return;
  $('acTitle').textContent = acct ? 'Compte et amis' : 'Compte';
  if (!acct) {
    box.innerHTML = `<p class="small" style="margin:0 0 12px">Crée un compte pour sauvegarder ta progression en ligne : tu la retrouves sur n'importe quel appareil, et tu peux ajouter tes amis.</p>
      <div class="tabs" id="acTabs"><button data-t="signup" aria-selected="${tab === 'signup'}">Créer un compte</button><button data-t="login" aria-selected="${tab === 'login'}">Se connecter</button></div>
      <label class="lab" for="acName">Pseudo</label><input id="acName" maxlength="14" autocomplete="username" spellcheck="false" autocapitalize="off">
      <label class="lab" for="acPw">Mot de passe</label><input id="acPw" type="password" maxlength="64" autocomplete="${tab === 'signup' ? 'new-password' : 'current-password'}">
      ${tab === 'signup' ? '<label class="lab" for="acPw2">Mot de passe (encore)</label><input id="acPw2" type="password" maxlength="64" autocomplete="new-password">' : ''}
      <p class="err" id="acErr"></p>
      <button class="btn" id="acGo">${tab === 'signup' ? 'Créer mon compte' : 'Me connecter'}</button>
      <p class="small" style="margin:10px 0 0">${tab === 'signup' ? 'Ta progression actuelle (niveau, tenues, armes…) est gardée dans ton nouveau compte. Retiens bien ton mot de passe : on ne peut pas le récupérer.' : 'Tu retrouves la progression de ton compte.'}</p>`;
    $('acName').value = tab === 'signup' ? (api.name() || '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 14) : '';
    $('acTabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; draw(); } };
    const go = async () => {
      if (busy) return; const n = $('acName').value.trim(), pw = $('acPw').value;
      if (tab === 'signup' && pw !== $('acPw2').value) { $('acErr').textContent = 'Les deux mots de passe ne sont pas pareils.'; return; }
      busy = true; $('acGo').disabled = true; $('acErr').textContent = '';
      try { if (tab === 'signup') await signup(n, pw); else await login(n, pw); api.toast(tab === 'signup' ? 'Compte créé !' : 'Connecté !'); draw(); refresh(); }
      catch (e) { $('acErr').textContent = /^[A-Z_]+( |$)/.test(e.message) || e instanceof TypeError ? errText(e.message) : e.message; }
      busy = false; if ($('acGo')) $('acGo').disabled = false;
    };
    $('acGo').onclick = go; for (const id of ['acName', 'acPw', 'acPw2']) if ($(id)) $(id).onkeydown = e => { if (e.key === 'Enter') go(); };
    return;
  }
  const keepIn = $('acAdd'), keepV = keepIn ? keepIn.value : '', keepF = keepIn && document.activeElement === keepIn, keepE = $('acErr') ? $('acErr').textContent : '';
  const inc = friends.filter(f => !f.ok && !f.mine), out = friends.filter(f => !f.ok && f.mine), ok = friends.filter(f => f.ok);
  const row = (f, btns) => `<div class="frow"><span class="fdot ${f.ok ? f.on ? 'on' : 'off' : 'wait'}"></span><span class="fn"><b>${api.card(f.n, f.cd)}</b><small>niveau ${f.lv | 0}${f.ok ? ' · ' + (f.on ? (f.w === 'play' ? 'en ligne · en partie' : f.w === 'lobby' ? 'en ligne · dans un salon' : 'en ligne') : 'hors ligne · ' + ago(f.seen)) : ''}</small></span>${btns}</div>`;
  box.innerHTML = `<div class="frow me"><span class="fdot on"></span><span class="fn"><b>${esc(acct.n)}</b><small id="acSaved"></small></span><button class="btn alt sm" id="acOut">Déconnexion</button></div>
    <label class="lab" for="acAdd">Ajouter un ami</label>
    <div class="row"><input id="acAdd" maxlength="14" placeholder="Pseudo de ton ami" autocomplete="off" spellcheck="false" autocapitalize="off"><button class="btn alt" id="acAddB" style="margin:0;min-height:50px">Envoyer</button></div>
    <p class="err" id="acErr"></p>
    ${inc.length ? '<span class="lab">Demandes reçues</span>' + inc.map(f => row(f, `<button class="btn sm" data-a="ok" data-id="${f.id}">Accepter</button><button class="btn alt sm" data-a="no" data-id="${f.id}">Refuser</button>`)).join('') : ''}
    ${ok.length ? `<span class="lab">🏆 Classement de la semaine (éliminations)</span><div class="wkrank">${[{ n: acct.n, wk: api.state().wk || 0, cd: api.state().cd, me: 1 }, ...ok].sort((x, y) => y.wk - x.wk).map((f, i) => `<div class="${f.me ? 'me' : ''}"><em>${['🥇', '🥈', '🥉'][i] || i + 1}</em>${api.card(f.n, f.cd)}<b>${f.wk | 0}</b></div>`).join('')}</div>` : ''}
    <span class="lab">Amis (${ok.filter(f => f.on).length} en ligne sur ${ok.length})</span>
    ${ok.length ? ok.map(f => row(f, `${f.on && f.c && f.c !== api.state().code ? `<button class="btn sm" data-a="join" data-c="${esc(f.c)}">Rejoindre</button>` : ''}<button class="btn alt sm" data-a="del" data-id="${f.id}" data-n="${esc(f.n)}" title="Retirer">✕</button>`)).join('') : '<p class="small">Pas encore d\'amis. Ajoute-les avec leur pseudo Blokshot.</p>'}
    ${out.length ? '<span class="lab">Demandes envoyées</span>' + out.map(f => row(f, `<span class="small">en attente</span><button class="btn alt sm" data-a="no" data-id="${f.id}" title="Annuler">✕</button>`)).join('') : ''}`;
  drawSaved();
  $('acAdd').value = keepV; $('acErr').textContent = keepE; if (keepF) $('acAdd').focus();
  $('acOut').onclick = () => { if (confirm('Te déconnecter ? Ta progression reste sauvegardée dans ton compte.')) logout(); };
  const add = async () => {
    if (busy) return; busy = true; $('acErr').textContent = '';
    try { const m = await addFriend($('acAdd').value); api.toast(m); if (/envoyée|amis !/.test(m)) $('acAdd').value = ''; else $('acErr').textContent = m; }
    catch (e) { $('acErr').textContent = 'Impossible pour l\'instant. Vérifie ta connexion et réessaie.'; }
    busy = false; refresh();
  };
  $('acAddB').onclick = add; $('acAdd').onkeydown = e => { if (e.key === 'Enter') add(); };
  box.onclick = async e => {
    const b = e.target.closest('button[data-a]'); if (!b || busy) return;
    const a = b.dataset.a;
    if (a === 'join') { api.join(b.dataset.c); return; }
    if (a === 'del' && !confirm('Retirer ' + b.dataset.n + ' de tes amis ?')) return;
    busy = true; b.disabled = true;
    try { if (a === 'ok') { await accept(b.dataset.id); api.toast('Vous êtes maintenant amis !'); } else await removeLink(b.dataset.id); }
    catch (er) { api.toast('Impossible pour l\'instant. Réessaie.'); }
    busy = false; refresh();
  };
}

/* ---------- Démarrage ---------- */
// a : { state() → { lv, code, where }, name(), setName(n), toast(s), join(code) }
export function initAccount(a) {
  api = a;
  draw(); drawSaved();
  if (acct) { beat().catch(() => { }); refresh(); syncStart(); }
  document.body.insertAdjacentHTML('beforeend', '<div id="invBar" hidden></div><div class="invPop" id="invPop" hidden><div class="panel"><button class="back" id="invClose">← Retour</button><h2 class="t">Inviter un ami</h2><div id="invList"></div></div></div>');
  $('invClose').onclick = () => $('invPop').hidden = true;
  $('invPop').onclick = e => { if (e.target.id === 'invPop') $('invPop').hidden = true; };
  // Présence toutes les minutes (et dès que le salon ou la partie change), amis toutes les 30 s quand l'écran est ouvert
  setInterval(() => {
    if (!acct || document.hidden) return;
    const st = api.state(), s = JSON.stringify([st.code, st.where, st.lv]);
    beatT++;
    if (adoptNow && st.where === 'menu') { adoptNow = false; api.toast('Progression de ton compte récupérée'); setTimeout(() => location.reload(), 900); }
    if (s !== lastState || beatT % 12 === 0) beat().catch(() => { });
    if (synced && !adoptNow && beatT % 24 === 0) download().then(c => { if (xpOf(c) > xpOf(localSave())) adopt(c); }).catch(() => { });
    const open = $('acct') && !$('acct').hidden;
    if (open || !$('invPop').hidden ? beatT % 3 === 0 : beatT % 4 === 0) refresh();
  }, 5000);
}
// Reprendre la progression du compte (plus avancée) : tout de suite au menu, sinon à la fin de la partie
function adopt(cloud) {
  for (const s of SAVE_KEYS) lset('blokshot-' + s, cloud[s] != null ? cloud[s] : null);
  dirty = false; adoptNow = true;
  if (api.state().where === 'menu') { api.toast('Progression de ton compte récupérée'); setTimeout(() => location.reload(), 900); }
}
async function syncStart() {
  for (let k = 0; k < 5 && acct && !synced; k++) {
    try {
      const cloud = await download(), local = localSave();
      if (cloud && cloud.prof && xpOf(cloud) > xpOf(local)) {
        synced = true; adopt(cloud); return;
      }
      synced = true; if (!cloud || xpOf(local) > xpOf(cloud)) upload().catch(() => { });
    } catch (e) { if (e.message === 'TOKEN_EXPIRED') return; await new Promise(r => setTimeout(r, 4000 * (k + 1))); }
  }
}
export function openAccount() { draw(); if (acct) refresh(); }
export const account = () => acct;

/* ---------- Invitations dans un salon ---------- */
// Inviter : le code de mon salon et la liste des amis invités sont dans mon profil public ; l'ami le voit à son prochain rafraîchissement.
export async function inviteFriend(uid) {
  const st = api.state(); if (!acct || !st.code) return;
  if (st.code !== invCode) { invCode = st.code; invited.clear(); }
  invited.delete(uid); invited.add(uid);
  await beat();
}
export function openInvite() {
  $('invPop').hidden = false; drawInvite();
  if (acct) refresh();
}
function drawInvite() {
  const box = $('invList'); if (!box || $('invPop').hidden) return;
  const st = api.state();
  if (!acct) {
    box.innerHTML = '<p class="small">Pour inviter tes amis directement, crée un compte Blokshot (menu, bouton « Compte et amis ») et ajoute-les avec leur pseudo.</p><p class="small">Sinon, envoie-leur le lien du salon avec « Copier le lien ».</p>';
    return;
  }
  if (!st.code) { box.innerHTML = '<p class="small">Crée d\'abord un salon en ligne.</p>'; return; }
  const ok = friends.filter(f => f.ok);
  if (!ok.length) { box.innerHTML = '<p class="small">Pas encore d\'amis. Ajoute-les depuis le menu, bouton « Compte et amis ».</p>'; return; }
  box.innerHTML = ok.map(f => {
    const here = f.c === st.code, sent = invited.has(f.uid) && st.code === invCode;
    const b = here ? '<span class="small">dans ton salon</span>' : !f.on ? '<span class="small">hors ligne</span>'
      : `<button class="btn ${sent ? 'alt ' : ''}sm" data-inv="${f.uid}">${sent ? 'Invité ✓' : 'Inviter'}</button>`;
    return `<div class="frow"><span class="fdot ${f.on ? 'on' : 'off'}"></span><span class="fn"><b>${esc(f.n)}</b><small>niveau ${f.lv | 0} · ${f.on ? (f.w === 'play' ? 'en partie' : f.w === 'lobby' ? 'dans un salon' : 'en ligne') : ago(f.seen)}</small></span>${b}</div>`;
  }).join('') + '<p class="small" style="margin-top:10px">Ton ami reçoit l\'invitation dans les secondes qui suivent, avec un bouton pour te rejoindre.</p>';
  box.onclick = async e => {
    const b = e.target.closest('button[data-inv]'); if (!b) return;
    b.disabled = true; b.textContent = 'Envoi…';
    try { await inviteFriend(b.dataset.inv); api.toast('Invitation envoyée !'); } catch (er) { api.toast('Impossible pour l\'instant. Réessaie.'); }
    drawInvite();
  };
}
// Réception : une bannière avec « Rejoindre »
function checkInvites() {
  const bar = $('invBar'); if (!bar) return;
  const st = api.state();
  const f = friends.find(x => x.ok && x.on && x.inv && x.c !== st.code && !seenInv.has(x.uid + ':' + x.c));
  if (!f) { if (!bar.dataset.k || !friends.some(x => x.inv && x.uid + ':' + x.c === bar.dataset.k)) bar.hidden = true; return; }
  const k = f.uid + ':' + f.c;
  if (bar.dataset.k === k && !bar.hidden) return;
  bar.dataset.k = k; bar.hidden = false;
  bar.innerHTML = `<span>📨 <b>${esc(f.n)}</b> t'invite dans son salon</span><button class="btn sm" id="invJoin">Rejoindre</button><button class="btn alt sm" id="invNo" title="Ignorer">✕</button>`;
  api.sound && api.sound();
  const seen = () => { seenInv.add(k); lset('blokshot-inv-seen', [...seenInv].slice(-30)); bar.hidden = true; };
  $('invNo').onclick = seen;
  $('invJoin').onclick = () => { seen(); api.join(f.c); };
}

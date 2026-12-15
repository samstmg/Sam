/* Classement mondial des jeux de Sam.
   Base de données : Firebase (Firestore + connexion anonyme), appelée en REST, sans SDK.
   Chaque joueur a un compte anonyme ; son meilleur score par classement est un document lb_<classement>/<uid>.
   Les règles de sécurité sont dans lb/firestore.rules. */
(function () {
  "use strict";

  // Configuration Firebase (publique par nature : la sécurité vient des règles).
  const CFG = Object.assign({
    apiKey: "AIzaSyC1hT4pmTUDPE8aauZ_90VzGQvxbatFFLQ",
    projectId: "jeux-sam"
  }, window.SAMLB_CFG || {});
  const ON = !!(CFG.apiKey && CFG.projectId);
  const EMU = CFG.emulator; // "http://localhost" en test local
  const AUTH = EMU ? EMU + ":9099/identitytoolkit.googleapis.com/v1" : "https://identitytoolkit.googleapis.com/v1";
  const TOKEN = EMU ? EMU + ":9099/securetoken.googleapis.com/v1" : "https://securetoken.googleapis.com/v1";
  const FS = (EMU ? EMU + ":8080/v1" : "https://firestore.googleapis.com/v1") + `/projects/${CFG.projectId}/databases/(default)/documents`;

  /* ---------- Classements ---------- */
  const mmss = s => { s = Math.abs(s); return (s / 60 | 0) + ":" + String(s % 60).padStart(2, "0"); };
  const big = (n, l) => {
    const u = l === "fr" ? ["", "k", "M", "Md", "T"] : ["", "K", "M", "B", "T"]; let i = 0;
    while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    let s = i ? (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n) + "") : Math.floor(n) + "";
    if (l === "fr") s = s.replace(".", ",");
    s += i ? " " + u[i] : "";
    return l === "fr" ? s + " €" : "$" + s;
  };
  const BOARDS = {
    pigeon: { game: "Pigeon de Paris", t: { fr: "Record", en: "Best score" }, f: (v, l) => Math.round(v).toLocaleString(l) + (l === "fr" ? " miettes" : " crumbs") },
    blokshot: { game: "Blokshot", sub: 1, t: { fr: "Éliminations", en: "Eliminations" }, f: (v, l) => Math.round(v).toLocaleString(l) + (l === "fr" ? " élim." : " kills") },
    "blokshot-chrono": { game: "Blokshot", sub: 1, t: { fr: "Chrono 10 min", en: "10-min blitz" }, f: (v, l) => Math.round(v).toLocaleString(l) + (l === "fr" ? " élim." : " kills") },
    garage: { game: "Garage Tycoon 2", t: { fr: "Total gagné", en: "Total earned" }, f: big },
    "sudoku-facile": { game: "Sudoku", t: { fr: "Facile", en: "Easy" }, time: 1, f: mmss },
    "sudoku-moyen": { game: "Sudoku", t: { fr: "Moyen", en: "Medium" }, time: 1, f: mmss },
    "sudoku-difficile": { game: "Sudoku", t: { fr: "Difficile", en: "Hard" }, time: 1, f: mmss },
    "sudoku-expert": { game: "Sudoku", t: { fr: "Expert", en: "Expert" }, time: 1, f: mmss }
  };
  const col = b => "lb_" + b.replace(/-/g, "_");
  // Valeur classée : plus grand = meilleur. Pour un temps, on garde l'opposé des secondes.
  const val = (b, v) => BOARDS[b].time ? -Math.round(v) : Math.round(v);

  /* ---------- Textes ---------- */
  const TXT = {
    fr: {
      title: "Classement mondial", you: "toi", rank: "{r}e sur {t}", first: "1er sur {t}", none: "Personne pour l'instant. La première place est à prendre.",
      mine: "Ton meilleur", noScore: "Pas encore de score. Joue une partie !", pseudo: "Ton pseudo", change: "Changer", save: "Valider",
      ask: "Choisis un pseudo pour apparaître dans le classement mondial.", bad: "2 à 16 caractères : lettres, chiffres, espace, point, tiret.",
      rude: "Choisis un autre pseudo.", err: "Classement indisponible pour l'instant. Vérifie ta connexion.", load: "Chargement…", close: "Fermer",
      cheat: "Un score impossible n'est pas pris en compte.", top: "Top {n}"
    },
    en: {
      title: "World leaderboard", you: "you", rank: "#{r} of {t}", first: "#1 of {t}", none: "Nobody yet. First place is up for grabs.",
      mine: "Your best", noScore: "No score yet. Play a game!", pseudo: "Your name", change: "Change", save: "Save",
      ask: "Pick a name to appear on the world leaderboard.", bad: "2 to 16 characters: letters, numbers, space, dot, dash.",
      rude: "Pick another name.", err: "Leaderboard unavailable right now. Check your connection.", load: "Loading…", close: "Close",
      cheat: "Impossible scores don't count.", top: "Top {n}"
    }
  };
  let lang = (document.documentElement.lang || "fr").slice(0, 2) === "en" ? "en" : "fr";
  const T = (k, o) => (TXT[lang][k] || k).replace(/\{(\w+)\}/g, (m, x) => o && o[x] != null ? o[x] : m);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Stockage local ---------- */
  const ld = (k, d) => { try { const v = localStorage.getItem("samlb-" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const sv = (k, v) => { try { localStorage.setItem("samlb-" + k, JSON.stringify(v)); } catch (e) { } };
  let name = ld("name", "");
  const best = ld("best", {});   // meilleur score local par classement (valeur classée)
  const sent = ld("sent", {});   // dernier score envoyé et accepté

  /* ---------- Pseudo ---------- */
  const NAME_RE = /^[A-Za-z0-9À-ÖØ-öø-ÿ][A-Za-z0-9À-ÖØ-öø-ÿ _.\-]{0,14}[A-Za-z0-9À-ÖØ-öø-ÿ_.\-]$/;
  const RUDE = ["admin", "moderat", "pute", "salope", "connard", "connasse", "encul", "nique", "batard", "bâtard", "pd", "fdp", "ntm", "tg", "nazi", "hitler", "fuck", "shit", "bitch", "cunt", "dick", "nigg", "negro", "fag", "whore", "porn", "sex", "bite", "couille", "chatte", "merde"];
  function checkName(n) {
    n = n.trim().replace(/\s+/g, " ");
    if (!NAME_RE.test(n)) return [null, T("bad")];
    const flat = n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[ _.\-]/g, "").replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s");
    if (RUDE.some(w => w.length <= 3 ? flat === w || flat.startsWith(w) && flat.length <= w.length + 2 : flat.includes(w.normalize("NFD").replace(/[̀-ͯ]/g, "")))) return [null, T("rude")];
    return [n, ""];
  }

  /* ---------- Connexion anonyme ---------- */
  let auth = ld("auth", null); // {uid, rt, id, exp}
  async function token() {
    auth = ld("auth", null); // relu à chaque fois : un compte Blokshot peut s'être connecté entre-temps
    if (auth && auth.id && auth.exp > Date.now() + 60000) return auth;
    if (auth && auth.rt) {
      const r = await fetch(`${TOKEN}/token?key=${CFG.apiKey}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(auth.rt) });
      if (r.ok) { const j = await r.json(); auth = { uid: j.user_id, rt: j.refresh_token, id: j.id_token, exp: Date.now() + (+j.expires_in) * 1000 }; sv("auth", auth); return auth; }
      // Panne passagère, ou joueur connecté à son compte Blokshot : on ne remplace surtout pas son identifiant
      if (r.status !== 400 || localStorage.getItem("blokshot-acct")) throw new Error("auth " + r.status);
    }
    const r = await fetch(`${AUTH}/accounts:signUp?key=${CFG.apiKey}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) });
    if (!r.ok) throw new Error("auth " + r.status);
    const j = await r.json();
    auth = { uid: j.localId, rt: j.refreshToken, id: j.idToken, exp: Date.now() + (+j.expiresIn) * 1000 }; sv("auth", auth);
    return auth;
  }

  /* ---------- Firestore ---------- */
  const num = x => x == null ? 0 : +(x.integerValue != null ? x.integerValue : x.doubleValue);
  async function push(b, n, v) {
    const a = await token();
    const body = { writes: [{
      update: { name: `projects/${CFG.projectId}/databases/(default)/documents/${col(b)}/${a.uid}`, fields: { n: { stringValue: n }, s: { integerValue: String(v) } } },
      updateTransforms: [{ fieldPath: "t", setToServerValue: "REQUEST_TIME" }]
    }] };
    const r = await fetch(`${FS}:commit?key=${CFG.apiKey}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + a.id }, body: JSON.stringify(body) });
    return r.ok;
  }
  async function query(b, extra) {
    const r = await fetch(`${FS}:runQuery?key=${CFG.apiKey}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery: Object.assign({ from: [{ collectionId: col(b) }] }, extra) }) });
    if (!r.ok) throw new Error("query " + r.status);
    return (await r.json()).filter(x => x.document).map(x => ({ id: x.document.name.split("/").pop(), n: x.document.fields.n.stringValue, s: num(x.document.fields.s) }));
  }
  async function count(b, above) {
    const sq = { from: [{ collectionId: col(b) }] };
    if (above != null) sq.where = { fieldFilter: { field: { fieldPath: "s" }, op: "GREATER_THAN", value: { integerValue: String(above) } } };
    const r = await fetch(`${FS}:runAggregationQuery?key=${CFG.apiKey}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: sq, aggregations: [{ alias: "c", count: {} }] } }) });
    if (!r.ok) throw new Error("count " + r.status);
    const j = await r.json();
    return num(j[0] && j[0].result && j[0].result.aggregateFields && j[0].result.aggregateFields.c);
  }
  async function rankOf(b) {
    if (sent[b] == null) return null;
    const [above, total] = await Promise.all([count(b, sent[b]), count(b)]);
    return { rank: above + 1, total: Math.max(total, above + 1) };
  }

  // Envoie tous les meilleurs scores pas encore envoyés (ou un seul classement).
  const pending = {};
  async function flush(only) {
    if (!ON || !name) return;
    for (const b of Object.keys(best)) {
      if (only && b !== only) continue;
      if (!BOARDS[b] || (sent[b] != null && sent[b] >= best[b])) continue;
      if (pending[b]) { await pending[b]; continue; }
      pending[b] = push(b, name, best[b]).then(ok => { if (ok) { sent[b] = best[b]; sv("sent", sent); } return ok; }).catch(() => false).finally(() => { delete pending[b]; });
      await pending[b];
    }
  }

  /* ---------- API ---------- */
  // Enregistre un score. Renvoie {rank,total}, {needName:true} ou null.
  async function submit(b, v, opt) {
    if (!BOARDS[b] || !(v > 0)) return null;
    const x = val(b, v);
    if (best[b] == null || x > best[b]) { best[b] = x; sv("best", best); delete cache[b]; }
    if (!ON) return null;
    if (!name) return { needName: true };
    try {
      await flush(b);
      if (opt && opt.quiet) return null;
      return await rankOf(b);
    } catch (e) { return null; }
  }

  /* ---------- Interface ---------- */
  const CSS = `
.slb-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(10,10,14,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:grid;place-items:center;padding:16px;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f4f1ea;animation:slbIn .18s ease-out}
@keyframes slbIn{from{opacity:0}}
.slb{width:min(440px,100%);max-height:min(680px,100%);display:flex;flex-direction:column;background:#17161c;border:1px solid #2d2b35;border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.5);overflow:hidden}
.slb-inline .slb{width:100%;max-height:none;box-shadow:none}
.slb-h{padding:20px 20px 12px;display:flex;align-items:flex-start;gap:12px}
.slb-h h2{margin:0;font:700 21px/1.15 system-ui,-apple-system,sans-serif;letter-spacing:-.01em;flex:1}
.slb-h h2 small{display:block;font:600 11px/1 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#f5b83d;margin-bottom:6px}
.slb-x{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#25232c;color:#cfcbd8;font-size:16px}
.slb-x:hover{background:#322f3b;color:#fff}
.slb-tabs{display:flex;gap:6px;padding:0 20px 12px;flex-wrap:wrap}
.slb-tabs button{all:unset;cursor:pointer;padding:7px 13px;border-radius:999px;background:#25232c;color:#cfcbd8;font-size:13.5px;font-weight:600}
.slb-tabs button[aria-pressed=true]{background:#f5b83d;color:#1a1408}
.slb-me{margin:0 20px 12px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,#2a2433,#221f2a);display:flex;align-items:center;gap:12px}
.slb-me b{font-size:20px;color:#f5b83d;white-space:nowrap}
.slb-me span{color:#b9b4c4;font-size:13px;display:block}
.slb-me div{flex:1;min-width:0}
.slb-l{list-style:none;margin:0;padding:0 12px 8px;overflow:auto;flex:1;min-height:120px}
.slb-l li{display:flex;align-items:center;gap:12px;padding:9px 10px;border-radius:12px}
.slb-l li:nth-child(odd){background:#1c1b22}
.slb-l li.me{background:#3a2f15;box-shadow:inset 0 0 0 1px #f5b83d}
.slb-r{width:30px;text-align:center;font-weight:700;color:#8f8a9c;font-variant-numeric:tabular-nums}
.slb-l li:nth-child(-n+3) .slb-r{font-size:19px}
.slb-n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.slb-n i{font-style:normal;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#1a1408;background:#f5b83d;border-radius:6px;padding:2px 6px;margin-left:6px;vertical-align:2px}
.slb-s{font-variant-numeric:tabular-nums;font-weight:700;white-space:nowrap}
.slb-msg{padding:26px 16px;text-align:center;color:#b9b4c4}
.slb-f{padding:12px 20px 18px;border-top:1px solid #2a2830;display:flex;align-items:center;gap:10px;font-size:13.5px;color:#b9b4c4}
.slb-f b{color:#f4f1ea}
.slb-f .sp{flex:1}
.slb-btn{all:unset;cursor:pointer;padding:9px 16px;border-radius:999px;background:#f5b83d;color:#1a1408;font-weight:700;font-size:14px;text-align:center}
.slb-btn:hover{background:#ffcb5c}
.slb-btn.alt{background:#25232c;color:#f4f1ea}
.slb-form{margin:0 20px 14px;padding:14px;border-radius:14px;background:#211f28}
.slb-form p{margin:0 0 10px;color:#d8d4e0}
.slb-form div{display:flex;gap:8px}
.slb-form input{flex:1;min-width:0;font:inherit;font-size:16px;color:#fff;background:#121116;border:1px solid #3a3744;border-radius:10px;padding:10px 12px;outline:none}
.slb-form input:focus{border-color:#f5b83d}
.slb-form small{display:block;margin-top:8px;color:#ff8a7a;min-height:1em}
.slb-btn:focus-visible,.slb-x:focus-visible,.slb-tabs button:focus-visible{outline:2px solid #f5b83d;outline-offset:2px}`;
  function css() { if (document.getElementById("slb-css")) return; const s = document.createElement("style"); s.id = "slb-css"; s.textContent = CSS; document.head.appendChild(s); }

  const cache = {};
  async function top(b) {
    const c = cache[b];
    if (c && Date.now() - c.at < 30000) return c.rows;
    const rows = await query(b, { orderBy: [{ field: { fieldPath: "s" }, direction: "DESCENDING" }], limit: 50 });
    cache[b] = { at: Date.now(), rows };
    return rows;
  }

  let ui = null;
  function open(boards, opt) {
    opt = opt || {};
    if (typeof boards === "string") boards = [boards];
    boards = boards.filter(b => BOARDS[b]);
    if (!boards.length) return;
    css();
    close();
    const host = opt.into || document.body;
    const ov = document.createElement("div");
    ov.className = opt.into ? "slb-inline" : "slb-ov";
    if (!opt.into) { ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", T("title")); }
    host.appendChild(ov);
    // Les touches tapées dans le classement ne doivent pas piloter le jeu.
    ["keydown", "keyup", "keypress"].forEach(t => ov.addEventListener(t, e => { if (e.key !== "Escape") e.stopPropagation(); }));
    ["pointerdown", "pointermove", "pointerup", "touchstart", "touchmove", "touchend", "mousedown", "wheel"].forEach(t => ov.addEventListener(t, e => e.stopPropagation(), { passive: true }));
    ui = { ov, boards, cur: opt.board && boards.includes(opt.board) ? opt.board : boards[0], into: !!opt.into, onClose: opt.onClose, editing: false };
    if (!opt.into) {
      ov.addEventListener("click", e => { if (e.target === ov) close(); });
      ui.key = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
      document.addEventListener("keydown", ui.key, true);
    }
    draw();
  }
  function close() {
    if (!ui) return;
    if (ui.key) document.removeEventListener("keydown", ui.key, true);
    if (!ui.into) ui.ov.remove();
    const f = ui.onClose; ui = null; if (f) f();
  }
  async function draw() {
    if (!ui) return;
    const u = ui, b = u.cur, B = BOARDS[b];
    const game = B.game;
    const tabs = u.boards.length > 1 ? `<div class="slb-tabs" role="tablist">${u.boards.map(x => `<button role="tab" data-b="${x}" aria-pressed="${x === b}">${esc(new Set(u.boards.map(y => BOARDS[y].game)).size === 1 ? BOARDS[x].t[lang] : BOARDS[x].game + ((BOARDS[x].time || BOARDS[x].sub) ? " · " + BOARDS[x].t[lang] : ""))}</button>`).join("")}</div>` : "";
    const needName = !name || u.editing;
    const form = needName ? `<form class="slb-form"><p>${esc(T("ask"))}</p><div><input maxlength="16" autocomplete="nickname" spellcheck="false" placeholder="${esc(T("pseudo"))}" value="${esc(name)}" aria-label="${esc(T("pseudo"))}"><button class="slb-btn" type="submit">${esc(T("save"))}</button></div><small></small></form>` : "";
    u.ov.innerHTML = `<div class="slb">
      <div class="slb-h"><h2><small>🌍 ${esc(T("title"))}</small>${esc(game)}${u.boards.length === 1 && B.t ? ` · ${esc(B.t[lang])}` : ""}</h2>${u.into ? "" : `<button class="slb-x" aria-label="${esc(T("close"))}">✕</button>`}</div>
      ${tabs}${form}
      <div class="slb-me"><div><span>${esc(T("mine"))}</span>${best[b] != null ? `<b>${esc(B.f(Math.abs(best[b]), lang))}</b>` : `<span style="color:#f4f1ea">${esc(T("noScore"))}</span>`}</div><div style="flex:none;text-align:right"><span>&nbsp;</span><b class="slb-rk"></b></div></div>
      <ol class="slb-l"><li class="slb-msg" style="background:none">${esc(T("load"))}</li></ol>
      ${name && !u.editing ? `<div class="slb-f"><span>${esc(T("pseudo"))} : <b>${esc(name)}</b></span><span class="sp"></span><button class="slb-btn alt" data-a="name">${esc(T("change"))}</button></div>` : ""}
    </div>`;
    const $ = s => u.ov.querySelector(s);
    if ($(".slb-x")) $(".slb-x").onclick = close;
    u.ov.querySelectorAll(".slb-tabs button").forEach(x => x.onclick = () => { u.cur = x.dataset.b; draw(); });
    if ($("[data-a=name]")) $("[data-a=name]").onclick = () => { u.editing = true; draw(); };
    if (form) {
      const f = $(".slb-form"), inp = $(".slb-form input");
      if (!u.into || u.editing) setTimeout(() => inp.focus(), 30);
      f.onsubmit = async e => {
        e.preventDefault();
        const [n, err] = checkName(inp.value);
        if (!n) { $(".slb-form small").textContent = err; return; }
        const changed = n !== name;
        name = n; sv("name", name); u.editing = false;
        if (changed) { for (const k of Object.keys(sent)) delete sent[k]; sv("sent", sent); Object.keys(cache).forEach(k => delete cache[k]); }
        draw();
        await flush();
        Object.keys(cache).forEach(k => delete cache[k]);
        if (ui === u) draw();
      };
    }
    if (!ON) { $(".slb-l").innerHTML = `<li class="slb-msg">${esc(T("err"))}</li>`; return; }
    try {
      if (name) await flush(b);
      const [rows, rk] = await Promise.all([top(b), name ? rankOf(b).catch(() => null) : null]);
      if (ui !== u || u.cur !== b) return;
      const me = auth && auth.uid;
      $(".slb-l").innerHTML = rows.length ? rows.map((r, i) => `<li class="${r.id === me ? "me" : ""}"><span class="slb-r">${i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span><span class="slb-n">${esc(r.n)}${r.id === me ? `<i>${esc(T("you"))}</i>` : ""}</span><span class="slb-s">${esc(B.f(Math.abs(r.s), lang))}</span></li>`).join("")
        : `<li class="slb-msg" style="background:none">${esc(T("none"))}</li>`;
      if (rk) $(".slb-rk").textContent = rk.rank === 1 ? T("first", { t: rk.total }) : T("rank", { r: rk.rank, t: rk.total });
      const mine = $(".slb-l li.me"); if (mine && mine.offsetTop > $(".slb-l").clientHeight) mine.scrollIntoView({ block: "center" });
    } catch (e) {
      if (ui === u) $(".slb-l").innerHTML = `<li class="slb-msg" style="background:none">${esc(T("err"))}</li>`;
    }
  }

  // Texte court pour un écran de fin de partie : « 🌍 12e mondial sur 340 ».
  function line(res) {
    if (!res) return "";
    if (res.needName) return lang === "fr" ? "🌍 Entre dans le classement mondial" : "🌍 Join the world leaderboard";
    return lang === "fr" ? `🌍 ${res.rank === 1 ? "1er" : res.rank + "e"} mondial sur ${res.total}` : `🌍 #${res.rank} worldwide of ${res.total}`;
  }

  window.SamLB = {
    on: ON, boards: BOARDS, submit, open, close, line,
    get name() { return name; },
    setLang(l) { lang = l === "en" ? "en" : "fr"; if (ui) draw(); },
    best(b) { return best[b] == null ? null : Math.abs(best[b]); }
  };
})();

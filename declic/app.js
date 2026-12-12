(function () {
  "use strict";
  const D = window.DECLIC;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const ld = (k, d) => { try { const v = localStorage.getItem("declic2-" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const sv = (k, v) => { try { localStorage.setItem("declic2-" + k, JSON.stringify(v)); } catch (e) {} };

  const ICON = {
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h11v15l-5.5-4-5.5 4z"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 4.5h6v6M19.5 4.5l-9 9M17.5 13.5v5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1h5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };

  let A = ld("answers", {});
  let saved = ld("saved", []);
  let step = 0;
  let resFilter = "all", libFilter = "all", libSearch = "";

  /* ---------- Utilitaires ---------- */
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 1900);
  }
  function copyText(s, msg) {
    const ok = () => toast(msg || "Copié dans le presse-papiers");
    const fb = () => {
      const ta = document.createElement("textarea"); ta.value = s; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { toast("Impossible de copier : sélectionne le texte à la main"); }
      ta.remove();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(ok, fb); else fb();
  }
  // Texte avec [champs] -> HTML avec champs éditables
  function slots(t) {
    return esc(t).replace(/\[([^\]]+)\]/g, (m, ph) => `<span class="slot" contenteditable="true" spellcheck="false" role="textbox" aria-label="${ph}" data-ph="${ph}"></span>`);
  }
  function readText(el) {
    let s = "";
    el.childNodes.forEach(n => {
      if (n.nodeType === 3) s += n.textContent;
      else if (n.classList && n.classList.contains("slot")) { const v = n.textContent.trim(); s += v || "[" + n.dataset.ph + "]"; }
      else s += readText(n);
    });
    return s;
  }
  document.addEventListener("keydown", e => {
    if (e.target.classList && e.target.classList.contains("slot") && e.key === "Enter") { e.preventDefault(); e.target.blur(); }
  });
  document.addEventListener("paste", e => {
    if (!e.target.classList || !e.target.classList.contains("slot")) return;
    e.preventDefault();
    const txt = (e.clipboardData || window.clipboardData).getData("text").replace(/\s+/g, " ");
    document.execCommand("insertText", false, txt);
  });
  document.addEventListener("input", e => {
    if (e.target.classList && e.target.classList.contains("slot")) {
      e.target.classList.toggle("filled", e.target.textContent.trim() !== "");
      if (!e.target.textContent && e.target.innerHTML) e.target.innerHTML = "";
    }
  });

  function itemHTML(t, i, opts) {
    opts = opts || {};
    const isSaved = saved.includes(t);
    return `<li class="item" data-t="${esc(t)}">
      <span class="item-n">${pad(i + 1)}</span>
      <div class="item-body">${opts.cat ? `<span class="item-cat">${esc(opts.cat)}</span>` : ""}<p class="ptxt">${slots(t)}</p></div>
      <div class="item-act">
        <button class="icon-btn" data-act="copy" aria-label="Copier">${ICON.copy}</button>
        <button class="icon-btn save" data-act="save" aria-pressed="${isSaved}" aria-label="${isSaved ? "Retirer des enregistrées" : "Enregistrer"}">${ICON.save}</button>
      </div></li>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const item = b.closest("[data-t]");
    if (b.dataset.act === "copy" && item) { copyText(readText($(".ptxt", item))); flash(b); }
    if (b.dataset.act === "save" && item) {
      const t = item.dataset.t;
      if (saved.includes(t)) { saved = saved.filter(x => x !== t); toast("Retirée des enregistrées"); }
      else { saved.unshift(t); toast("Enregistrée dans la bibliothèque"); }
      sv("saved", saved);
      $$(`[data-t="${CSS.escape(t)}"] [data-act=save]`).forEach(x => x.setAttribute("aria-pressed", saved.includes(t)));
      updSaved();
      if (current === "bibliotheque" && libFilter === "saved") renderLib();
    }
  });
  function flash(b) {
    if (b._t) clearTimeout(b._t); else b._h = b.innerHTML;
    b.innerHTML = b._h.replace(/<svg[\s\S]*?<\/svg>/, ICON.check); b.classList.add("done-flash");
    b._t = setTimeout(() => { b.innerHTML = b._h; b.classList.remove("done-flash"); b._t = null; }, 1400);
  }

  /* ---------- Mes dossiers ---------- */
  function dossierTitle(a) {
    const g = D.GOALS.find(x => x[0] === a.goal); if (!g) return "Dossier";
    const extra = a.r_mat || a.p_desc || a.k_quoi || a.d_desc || a.e_sect || "";
    return g[1] + (extra ? " · " + (extra.length > 48 ? extra.slice(0, 46) + "…" : extra) : "");
  }
  function saveDossier() {
    let ds = ld("dossiers", []);
    const key = JSON.stringify(A);
    ds = ds.filter(d => JSON.stringify(d.a) !== key);
    ds.unshift({ t: Date.now(), a: JSON.parse(key) });
    sv("dossiers", ds.slice(0, 8));
  }
  function renderDossiers() {
    const ds = ld("dossiers", []);
    $("#hDossiers").hidden = !ds.length;
    $("#dList").innerHTML = ds.map((d, i) => {
      const dt = new Date(d.t);
      const s = D.SITUATIONS.find(x => x[0] === d.a.sit);
      return `<li class="dossier"><time datetime="${dt.toISOString()}">${dt.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</time>
        <div><h3>${esc(dossierTitle(d.a))}</h3><p>${esc([s ? s[1] : "", d.a.det || ""].filter(Boolean).join(", "))}</p></div>
        <div class="row"><button class="btn" data-open="${i}">Ouvrir</button><button class="icon-btn" data-del="${i}" aria-label="Supprimer ce dossier"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 11v6M14 11v6M6.5 7l1 12h9l1-12M9.5 7V4.5h5V7"/></svg></button></div></li>`;
    }).join("");
  }
  $("#dList").addEventListener("click", e => {
    const o = e.target.closest("[data-open]"), d = e.target.closest("[data-del]");
    const ds = ld("dossiers", []);
    if (o) { A = JSON.parse(JSON.stringify(ds[+o.dataset.open].a)); sv("answers", A); sv("done", 1); location.hash = "#resultats"; }
    if (d) { ds.splice(+d.dataset.del, 1); sv("dossiers", ds); renderDossiers(); toast("Dossier supprimé"); }
  });
  $("#wipe").addEventListener("click", () => {
    if (!confirm("Effacer toutes tes données Déclic sur cet appareil ?")) return;
    Object.keys(localStorage).filter(k => k.startsWith("declic")).forEach(k => localStorage.removeItem(k));
    A = {}; saved = []; $("#aIn").value = ""; toast("Données effacées"); updSaved();
  });
  // Section active dans les sommaires
  function setTocOn(h) {
    $$(".toc a, .mtoc a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === h));
    const m = $(`.mtoc a[href="${h}"]`); if (m && getComputedStyle($(".mtoc")).display !== "none") m.parentNode.scrollTo({ left: m.offsetLeft - 20, behavior: "smooth" });
  }
  const secObs = "IntersectionObserver" in window ? new IntersectionObserver(es => {
    if (Date.now() - lockToc < 1200) return; es.forEach(en => { if (en.isIntersecting) setTocOn("#" + en.target.id); });
  }, { rootMargin: "-30% 0px -60% 0px" }) : null;
  if (secObs) $$(".rsec").forEach(s => secObs.observe(s));
  let lockToc = 0;
  $$(".toc a, .mtoc a").forEach(a => a.addEventListener("click", e => {
    e.preventDefault(); const h = a.getAttribute("href"), t = $(h); if (!t) return;
    lockToc = Date.now(); setTocOn(h); t.scrollIntoView({ behavior: "smooth", block: "start" });
  }));

  function updSaved() { $$(".saved-n").forEach(x => { x.textContent = saved.length ? saved.length : ""; }); }

  /* ---------- Questionnaire ---------- */
  const DETAIL_PH = { college: "Ex. : 4e, 3e", lycee: "Ex. : Terminale STMG, Seconde, 1re pro", sup: "Ex. : BTS comptabilité, L2 droit", salarie: "Ex. : comptable, vendeuse, technicien", indep: "Ex. : graphiste, artisan, e-commerce", recherche: "Ex. : après un bac pro commerce", autre: "Décris ta situation en quelques mots" };
  function questions() {
    const g = A.goal;
    const qs = [
      { id: "sit", sec: "Toi", type: "one", q: "Où en es-tu en ce moment ?", opts: D.SITUATIONS.map(s => [s[0], s[1], s[2]]) },
      { id: "det", sec: "Toi", type: "text", opt: A.sit !== "autre", q: A.sit === "college" || A.sit === "lycee" ? "En quelle classe, quelle filière ?" : A.sit === "sup" ? "Quelles études ?" : A.sit === "autre" ? "Quelle est ta situation ?" : "Dans quel métier, quel domaine ?", hint: "Ça permet d'adapter le niveau des réponses.", ph: DETAIL_PH[A.sit] || "" },
      { id: "goal", sec: "Ton objectif", type: "one", q: "Qu'est-ce que tu veux faire avec l'IA ?", hint: "Choisis le plus important pour toi aujourd'hui. Tu pourras refaire le questionnaire pour un autre objectif.", opts: D.GOALS }
    ];
    if (g && D.FOLLOW[g]) D.FOLLOW[g].forEach(f => qs.push(Object.assign({ sec: "Ton objectif" }, f)));
    qs.push(
      { id: "ints", sec: "Tes goûts", type: "multi", max: 4, opt: 1, q: "Qu'est-ce qui t'intéresse en dehors de ça ?", hint: "Jusqu'à 4. L'IA s'en servira pour ses exemples et ses comparaisons, ce qui rend les explications plus parlantes.", opts: D.INTERESTS.map(x => [x[0], x[1]]) },
      { id: "time", sec: "Tes préférences", type: "one", q: "Combien de temps veux-tu y consacrer ?", opts: D.TIMES.map(x => [x[0], x[1], x[2]]) },
      { id: "lvl", sec: "Tes préférences", type: "one", q: "Tu utilises déjà une IA ?", opts: D.LEVELS },
      { id: "style", sec: "Tes préférences", type: "one", q: "Quel ton de réponse préfères-tu ?", opts: D.STYLES.map(x => [x[0], x[1], x[2]]) },
      { id: "obj", sec: "Pour finir", type: "area", opt: 1, q: "En une phrase, quel résultat veux-tu obtenir ?", hint: "Facultatif, mais c'est ce qui rend le prompt vraiment personnel.", ph: "Ex. : avoir au moins 14 en maths au bac" }
    );
    return qs;
  }

  function drawQ() {
    const qs = questions(); const Q = qs[step]; const v = A[Q.id];
    $("#qProg").style.width = (step / (qs.length + (A.goal ? 0 : 3)) * 100) + "%";
    $("#qSec").textContent = Q.sec;
    const total = qs.length + (A.goal ? 0 : 3);
    $("#qCount").innerHTML = `<b>${pad(step + 1)}</b> / ${pad(total)}`;
    let h = `<h2 class="q-title">${esc(Q.q)}</h2>`;
    if (Q.hint) h += `<p class="q-hint">${esc(Q.hint)}</p>`;
    if (Q.type === "text") {
      h += `<input class="q-input" id="fld" maxlength="80" autocomplete="off" placeholder="${esc(Q.ph || "")}" value="${esc(v || "")}">`;
      if (Q.sugg) h += `<div class="sugg">${Q.sugg.map(s => `<button type="button" class="sugg-b">${esc(s)}</button>`).join("")}</div>`;
    } else if (Q.type === "area") {
      h += `<textarea class="q-input q-area" id="fld" maxlength="240" rows="2" placeholder="${esc(Q.ph || "")}">${esc(v || "")}</textarea>`;
    } else {
      const sel = Q.type === "multi" ? (v || []) : [v];
      h += `<div class="opts ${Q.opts.length > 8 ? "opts-grid" : ""}" role="${Q.type === "multi" ? "group" : "radiogroup"}">` + Q.opts.map((o, i) =>
        `<button type="button" class="opt" data-k="${o[0]}" aria-pressed="${sel.includes(o[0])}">
          <span class="opt-key">${Q.type === "multi" && sel.includes(o[0]) ? ICON.check : String.fromCharCode(65 + i)}</span>
          <span class="opt-txt"><span class="opt-l">${esc(o[1])}</span>${o[2] ? `<span class="opt-d">${esc(o[2])}</span>` : ""}</span>
        </button>`).join("") + "</div>";
      if (Q.type === "multi") h += `<p class="q-note" id="qNote"></p>`;
    }
    const box = $("#qBox"); box.innerHTML = h; box.classList.remove("in"); void box.offsetWidth; box.classList.add("in");
    $("#qBack").style.visibility = step ? "visible" : "hidden";
    $("#qNext").innerHTML = (step === qs.length - 1 ? "Voir mon dossier" : "Continuer") + ICON.arrow;
    const f = $("#fld");
    if (f) {
      f.addEventListener("input", () => { A[Q.id] = f.value.trim(); upd(); });
      if (Q.type === "area") f.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); next(); } });
      if (matchMedia("(pointer:fine)").matches) setTimeout(() => f.focus(), 30);
    }
    upd();
  }
  function upd() {
    const qs = questions(); const Q = qs[step]; const v = A[Q.id];
    const ok = Q.opt || (Q.type === "multi" ? v && v.length : !!v);
    $("#qNext").disabled = !ok;
    if (Q.type === "multi") {
      const n = (v || []).length;
      $$(".opt").forEach(o => { o.disabled = n >= Q.max && o.getAttribute("aria-pressed") !== "true"; });
      $("#qNote").textContent = n ? `${n} sur ${Q.max} choisi${n > 1 ? "s" : ""}` : "Facultatif";
    }
    $("#qHelp").textContent = Q.type === "one" || Q.type === "multi" ? "Raccourcis : les lettres pour choisir, Entrée pour continuer" : "Entrée pour continuer";
  }
  function choose(k) {
    const Q = questions()[step];
    if (Q.type === "one") {
      const changedGoal = Q.id === "goal" && A.goal !== k;
      A[Q.id] = k;
      if (changedGoal) Object.keys(D.FOLLOW).forEach(g => D.FOLLOW[g].forEach(f => { if (g !== k) delete A[f.id]; }));
      $$(".opt").forEach(o => o.setAttribute("aria-pressed", o.dataset.k === k));
      upd(); setTimeout(next, 200);
    } else if (Q.type === "multi") {
      let v = A[Q.id] || [];
      if (v.includes(k)) v = v.filter(x => x !== k); else if (v.length < Q.max) v = v.concat(k);
      A[Q.id] = v;
      $$(".opt").forEach((o, i) => {
        const on = v.includes(o.dataset.k); o.setAttribute("aria-pressed", on);
        $(".opt-key", o).innerHTML = on ? ICON.check : String.fromCharCode(65 + i);
      });
      upd();
    }
  }
  function next() {
    const qs = questions();
    if ($("#qNext").disabled) return;
    sv("answers", A);
    if (step >= qs.length - 1) { sv("done", 1); saveDossier(); location.hash = "#resultats"; return; }
    step++; drawQ(); window.scrollTo(0, 0);
  }
  function back() { if (step > 0) { step--; drawQ(); } }
  $("#qBox").addEventListener("click", e => {
    const o = e.target.closest(".opt"); if (o && !o.disabled) { choose(o.dataset.k); return; }
    const s = e.target.closest(".sugg-b");
    if (s) { const f = $("#fld"); const Q = questions()[step]; f.value = s.textContent; A[Q.id] = f.value; upd(); f.focus(); }
  });
  $("#qNext").addEventListener("click", next);
  $("#qBack").addEventListener("click", back);
  document.addEventListener("keydown", e => {
    if (current !== "questionnaire" || e.metaKey || e.ctrlKey || e.altKey) return;
    const inField = e.target.matches("input,textarea");
    if (e.key === "Enter" && !(e.target.tagName === "TEXTAREA")) { if (!e.target.closest("button")) { e.preventDefault(); next(); } return; }
    if (inField) return;
    const Q = questions()[step];
    if ((Q.type === "one" || Q.type === "multi") && /^[a-z]$/i.test(e.key)) {
      const i = e.key.toUpperCase().charCodeAt(0) - 65;
      if (Q.opts[i]) { e.preventDefault(); const o = $$(".opt")[i]; if (!o.disabled) choose(Q.opts[i][0]); }
    }
  });

  /* ---------- Contexte et génération ---------- */
  const optOf = (id, k) => { for (const g in D.FOLLOW) for (const f of D.FOLLOW[g]) if (f.id === id) { const o = f.opts.find(x => x[0] === k); return o; } return null; };
  function ctx() {
    const a = A, c = { a };
    const s = D.SITUATIONS.find(x => x[0] === a.sit);
    c.who = s && s[3] ? s[3] + (a.det ? " (" + a.det.replace(/\.$/, "") + ")" : "") + "." : (a.det ? "Ma situation : " + a.det.replace(/\.$/, "") + "." : "");
    c.mat = a.r_mat || "";
    const o3 = (id) => { const o = optOf(id, a[id]); return o && o[3] ? o[3] : ""; };
    c.ech = o3("r_ech"); c.cible = o3("e_cible"); c.wtype = o3("w_type"); c.hor = o3("o_hor"); c.kniv = o3("k_niv");
    c.cibleCourt = { stage: "stages", job: "jobs", alt: "alternances", emploi: "postes", changer: "métiers" }[a.e_cible] || "";
    const t = D.TIMES.find(x => x[0] === a.time) || D.TIMES[1];
    c.timeTxt = t[3]; c.dur = t[4];
    c.ints = (a.ints || []).map(k => D.INTERESTS.find(x => x[0] === k)[2]);
    return c;
  }
  const list = arr => arr.length < 2 ? arr.join("") : arr.slice(0, -1).join(", ") + " et " + arr[arr.length - 1];
  const aDe = s => s.startsWith("les ") ? "aux " + s.slice(4) : s.startsWith("le ") ? "au " + s.slice(3) : "à " + s;
  const sentence = s => { s = (s || "").trim(); if (!s) return ""; s = s[0].toUpperCase() + s.slice(1); return /[.!?]$/.test(s) ? s : s + "."; };
  function buildPrompt() {
    const c = ctx(), g = A.goal;
    const st = D.STYLES.find(x => x[0] === A.style);
    let steps = D.STEPS[g](c).trim();
    if (!/question/i.test(steps)) steps += " Si tu as besoin de précisions, pose-moi tes questions une par une.";
    return [
      ["Rôle", D.ROLE[g](c)],
      ["Contexte", [c.who, D.CONTEXT[g](c), c.ints.length ? `Pour tes exemples et tes comparaisons, sache que je m'intéresse ${list(c.ints.map(aDe))}.` : "", A.lvl === "jamais" ? "J'utilise rarement les assistants IA." : ""].filter(Boolean).join(" ").replace(/\s+/g, " ")],
      ["Objectif", A.obj ? sentence(A.obj) : D.GOAL_TXT[g](c)],
      ["Déroulé", steps],
      ["Format", [c.timeTxt, st ? st[3] : "", A.lvl === "jamais" ? "Si ma demande n'est pas claire, demande-moi des précisions plutôt que de deviner." : ""].filter(Boolean).join(" ")]
    ];
  }
  function promptText() {
    return $$("#pBlock .p-row").map(r => $(".p-lab", r).textContent + " : " + $(".p-val", r).innerText.trim()).join("\n\n");
  }

  /* ---------- Résultats ---------- */
  function renderRes() {
    if (!A.goal || !A.time) { location.hash = "#questionnaire"; return; }
    const c = ctx(), g = A.goal;
    const goal = D.GOALS.find(x => x[0] === g);
    // Résumé
    const bits = [];
    const s = D.SITUATIONS.find(x => x[0] === A.sit); if (s) bits.push(s[1] + (A.det ? ", " + A.det : ""));
    bits.push(goal[1]);
    D.FOLLOW[g].forEach(f => { const v = A[f.id]; if (!v) return; if (f.type === "one") { const o = f.opts.find(x => x[0] === v); if (o) bits.push(o[1]); } else bits.push(v); });
    const t = D.TIMES.find(x => x[0] === A.time); if (t) bits.push(t[1]);
    $("#rSum").innerHTML = bits.map(b => `<span>${esc(b)}</span>`).join("");
    $("#rTitle").innerHTML = { reviser: "Ton plan pour <em>réviser</em>.", projet: "Ton plan pour faire <em>avancer</em> ton projet.", emploi: "Ton plan pour <em>décrocher</em> la place.", decider: "Ton plan pour <em>décider</em> sereinement.", ecrire: "Ton plan pour <em>écrire</em> mieux.", organiser: "Ton plan pour <em>t'organiser</em>.", argent: "Ton plan pour tes <em>finances</em>.", competence: "Ton plan pour <em>progresser</em>.", explorer: "De quoi <em>explorer</em> sans t'ennuyer." }[g];

    // 01 Prompt
    $("#pBlock").innerHTML = buildPrompt().map(([l, v]) => `<div class="p-row"><span class="p-lab">${l}</span><div class="p-val" contenteditable="true" spellcheck="false">${esc(v)}</div></div>`).join("");

    // 02 Plan
    $("#plan").innerHTML = D.PLAN[g](c).map(([ti, p], i) => `<li class="step" data-t="${esc(p)}">
      <span class="step-n">${i + 1}</span>
      <div class="step-body"><h4>${esc(ti)}</h4><p class="ptxt">${slots(p)}</p></div>
      <div class="item-act"><button class="icon-btn" data-act="copy" aria-label="Copier">${ICON.copy}</button><button class="icon-btn save" data-act="save" aria-pressed="${saved.includes(p)}" aria-label="Enregistrer">${ICON.save}</button></div></li>`).join("");

    // 03 Questions
    const cats = [g];
    (A.ints || []).forEach(k => { const cc = D.INT_CAT[k]; if (cc && !cats.includes(cc)) cats.push(cc); });
    if (cats.length < 3) ["explorer", "numerique", "quotidien"].forEach(x => { if (cats.length < 3 && !cats.includes(x)) cats.push(x); });
    resCats = cats;
    $("#rFilters").innerHTML = `<button class="chip" data-f="all" aria-pressed="${resFilter === "all"}">Pour toi</button>` + cats.map(k => `<button class="chip" data-f="${k}" aria-pressed="${resFilter === k}">${esc(D.CATS.find(x => x[0] === k)[1])}</button>`).join("");
    renderResQ();

    // 04 Activités
    const ts = A.time;
    const acts = D.ACTS.map((x, i) => ({ x, s: (x[3].split(" ").includes(g) ? 4 : 0) + (x[2].split(" ").includes(ts) ? 2 : 0) + (x[3].split(" ").some(z => cats.includes(z)) ? 1 : 0) - i * 0.01 }))
      .sort((p, q) => q.s - p.s).slice(0, 4).map(o => o.x);
    const durL = { "10": "10 min", "60": "1 h", "long": "Plusieurs semaines" };
    $("#acts").innerHTML = acts.map(a => `<article class="act" data-t="${esc(a[4])}">
      <span class="act-dur">${a[2].split(" ").map(d => durL[d]).join(" · ")}</span>
      <h4>${esc(a[0])}</h4><p>${esc(a[1])}</p>
      <div class="act-p"><span class="mini-lab">Pour commencer</span><p class="ptxt">${slots(a[4])}</p>
      <div class="item-act"><button class="btn-sm" data-act="copy">${ICON.copy}Copier</button><button class="icon-btn save" data-act="save" aria-pressed="${saved.includes(a[4])}" aria-label="Enregistrer">${ICON.save}</button></div></div></article>`).join("");

    // 05 Conseils
    $("#tips").innerHTML = (D.TIPS[A.lvl] || D.TIPS.parfois).map((x, i) => `<div class="tip"><span class="tip-n">${pad(i + 1)}</span><h4>${esc(x[0])}</h4><p>${esc(x[1])}</p></div>`).join("");
    updSaved();
  }
  let resCats = [];
  function renderResQ() {
    let items = [];
    if (resFilter === "all") {
      items = D.LIB[resCats[0]].map(t => [t, resCats[0]]);
      resCats.slice(1).forEach(k => D.LIB[k].slice(0, 3).forEach(t => items.push([t, k])));
    } else items = D.LIB[resFilter].map(t => [t, resFilter]);
    $("#rQ").innerHTML = items.map(([t, k], i) => itemHTML(t, i, { cat: resFilter === "all" ? D.CATS.find(x => x[0] === k)[1] : "" })).join("");
    $$("#rFilters .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === resFilter));
  }
  $("#rFilters").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; resFilter = b.dataset.f; renderResQ(); });
  $("#pCopy").addEventListener("click", e => { copyText(promptText(), "Prompt copié. Colle-le dans ton IA."); flash(e.currentTarget); });
  function openIn(base, name) {
    const txt = promptText();
    copyText(txt, `Prompt copié. Ouverture de ${name}…`);
    setTimeout(() => window.open(base + encodeURIComponent(txt), "_blank", "noopener"), 250);
  }
  $("#pClaude").addEventListener("click", () => openIn("https://claude.ai/new?q=", "Claude"));
  $("#pGpt").addEventListener("click", () => openIn("https://chatgpt.com/?q=", "ChatGPT"));
  $("#pReset").addEventListener("click", () => { renderRes(); toast("Texte d'origine rétabli"); });
  $("#rEdit").addEventListener("click", () => { step = 0; location.hash = "#questionnaire"; });
  $("#rShare").addEventListener("click", () => {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(A)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const url = location.origin + location.pathname + "#d=" + code;
    if (navigator.share && matchMedia("(pointer:coarse)").matches) navigator.share({ title: "Mon dossier Déclic", url }).catch(() => {});
    else copyText(url, "Lien du dossier copié");
  });
  $("#rPrint").addEventListener("click", () => window.print());

  /* ---------- Analyseur ---------- */
  function analyse() {
    const raw = $("#aIn").value;
    const txt = raw.replace(/[’‘]/g, "'");
    const words = (txt.match(/[\p{L}\p{N}]+/gu) || []).length;
    const res = D.CRITERIA.map(c => ({ c, ok: c[2].test(txt) }));
    let score = res.filter(r => r.ok).length * 16 + (words >= 40 ? 20 : words >= 20 ? 12 : words >= 8 ? 6 : 2);
    if (!words) score = 0;
    const warn = D.SENSITIVE.filter(x => x[0].test(txt)).map(x => x[1]);
    const verdict = !words ? ["Colle ou écris un prompt", "L'analyse se fait en direct, sur ton appareil. Rien n'est envoyé."]
      : score < 40 ? ["Trop vague", "L'IA va deviner ce que tu veux. Ajoute les éléments ci-dessous pour une réponse vraiment utile."]
      : score < 70 ? ["Correct, mais incomplet", "Il manque des éléments qui changeraient beaucoup la qualité de la réponse."]
      : score < 90 ? ["Bonne demande", "Presque parfait. Un ou deux ajouts et c'est une demande de pro."]
      : ["Excellente demande", "Tout y est. L'IA a ce qu'il faut pour te répondre précisément."];
    $("#aScore").textContent = score;
    $("#aRing").style.strokeDashoffset = 301.6 * (1 - score / 100);
    $("#aRing").style.stroke = !words ? "var(--rule-2)" : score < 40 ? "var(--acc)" : score < 70 ? "#b5650d" : "var(--ok)";
    $("#aVerdict").textContent = verdict[0]; $("#aVerdictP").textContent = verdict[1];
    $("#aWords").textContent = words + (words > 1 ? " mots" : " mot");
    $("#aCrit").innerHTML = res.map(r => `<li class="${r.ok ? "ok" : "ko"}"><span class="crit-i">${r.ok ? ICON.check : '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>'}</span><div><h4>${r.c[1]}</h4><p>${r.ok ? "Présent." : esc(r.c[3])}</p></div></li>`).join("")
      + `<li class="${words >= 20 ? "ok" : "ko"}"><span class="crit-i">${words >= 20 ? ICON.check : '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>'}</span><div><h4>Précision</h4><p>${words >= 20 ? "Assez détaillé." : "Trop court : une bonne demande fait souvent 30 à 80 mots."}</p></div></li>`;
    $("#aWarn").hidden = !warn.length;
    if (warn.length) $("#aWarn").innerHTML = `<b>Attention à tes données.</b> Ton texte semble contenir ${list(warn)}. Ne partage jamais ce genre d'information avec une IA.`;
    const missing = res.filter(r => !r.ok).map(r => r.c);
    const box = $("#aBetter");
    if (!words || !missing.length) { box.hidden = true; return; }
    box.hidden = false;
    const order = ["role", "ctx", "goal", "steps", "format"];
    const parts = [];
    order.forEach(k => {
      const m = missing.find(c => c[0] === k);
      if (k === "goal" && !m) return;
      if (m) parts.push(`<p class="ab-add"><span class="ab-tag">+ ${m[1]}</span><span class="ptxt">${slots(m[4])}</span></p>`);
      if (k === "ctx") parts.push(`<p class="ab-orig"><span class="ab-tag">Ta demande</span><span class="ptxt">${esc(sentenceUp(raw.trim()))}</span></p>`);
    });
    $("#aBetterTxt").innerHTML = parts.join("");
  }
  const sentenceUp = s => s ? s[0].toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? "" : ".") : s;
  let aT;
  $("#aIn").addEventListener("input", () => { clearTimeout(aT); aT = setTimeout(analyse, 120); sv("analyse", $("#aIn").value); });
  $("#aIn").value = ld("analyse", "");
  $("#aSamples").innerHTML = D.SAMPLES.map((x, i) => `<button class="chip" data-i="${i}">${esc(x.length > 38 ? x.slice(0, 36) + "…" : x)}</button>`).join("");
  $("#aSamples").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; $("#aIn").value = D.SAMPLES[+b.dataset.i]; analyse(); sv("analyse", $("#aIn").value); });
  $("#aCopy").addEventListener("click", () => copyText($$("#aBetterTxt .ptxt").map(readText).join("\n\n"), "Version améliorée copiée"));
  $("#aClear").addEventListener("click", () => { $("#aIn").value = ""; sv("analyse", ""); analyse(); $("#aIn").focus(); });

  /* ---------- Bibliothèque ---------- */
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function renderLib() {
    $("#lFilters").innerHTML = `<button class="chip" data-f="all">Tout</button>` + D.CATS.map(c => `<button class="chip" data-f="${c[0]}">${esc(c[1])}</button>`).join("") + `<button class="chip chip-saved" data-f="saved">${ICON.save}Enregistrées <span class="saved-n"></span></button>`;
    $$("#lFilters .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === libFilter));
    const q = norm(libSearch.trim());
    const match = t => !q || norm(t).includes(q);
    let h = "", n = 0;
    if (libFilter === "saved") {
      const it = saved.filter(match);
      n = it.length;
      h = it.length ? `<ol class="items">${it.map((t, i) => itemHTML(t, i)).join("")}</ol>` : `<p class="empty">${saved.length ? "Aucun résultat." : "Rien d'enregistré pour l'instant. Utilise l'icône signet à côté d'une question pour la retrouver ici."}</p>`;
    } else {
      D.CATS.forEach(([k, l]) => {
        if (libFilter !== "all" && libFilter !== k) return;
        const it = D.LIB[k].filter(match); if (!it.length) return; n += it.length;
        h += `<section class="lib-sec"><h3><span>${esc(l)}</span><small>${it.length}</small></h3><ol class="items">${it.map((t, i) => itemHTML(t, i)).join("")}</ol></section>`;
      });
      if (!n) h = `<p class="empty">Aucune question ne correspond à « ${esc(libSearch)} ».</p>`;
    }
    $("#lList").innerHTML = h;
    $("#lCount").textContent = n + (n > 1 ? " questions" : " question");
    updSaved();
  }
  $("#lFilters").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; libFilter = b.dataset.f; renderLib(); });
  $("#lSearch").addEventListener("input", e => { libSearch = e.target.value; renderLib(); });

  /* ---------- Méthode ---------- */
  function renderMethod() {
    $("#mFormula").innerHTML = D.FORMULA.map((f, i) => `<li><span class="f-n">${pad(i + 1)}</span><div><h4>${f[0]}</h4><p>${esc(f[1])}</p></div><p class="f-ex">« ${esc(f[2])} »</p></li>`).join("");
    const lv = [["jamais", "Pour débuter"], ["parfois", "Pour aller plus loin"], ["souvent", "Pour les habitués"]];
    $("#mTips").innerHTML = lv.map(([k, l]) => `<div class="tips-col"><span class="mini-lab">${l}</span>${D.TIPS[k].map(t => `<div class="tip"><h4>${esc(t[0])}</h4><p>${esc(t[1])}</p></div>`).join("")}</div>`).join("");
    $("#mRules").innerHTML = D.RULES.map((r, i) => `<li><span class="f-n">${pad(i + 1)}</span><div><h4>${esc(r[0])}</h4><p>${esc(r[1])}</p></div></li>`).join("");
  }

  /* ---------- Navigation ---------- */
  let current = "";
  const VIEWS = ["accueil", "questionnaire", "resultats", "analyseur", "bibliotheque", "methode", "confidentialite"];
  function route() {
    let h = location.hash.replace("#", "") || "accueil";
    if (!VIEWS.includes(h)) h = "accueil";
    const prev = current; current = h;
    VIEWS.forEach(v => { $("#v-" + v).hidden = v !== h; });
    $$(".nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + h));
    document.body.dataset.view = h;
    if (h === "questionnaire") { if (prev !== "questionnaire") { if (prev !== "resultats") step = Math.min(step, questions().length - 1); } drawQ(); }
    if (h === "resultats") renderRes();
    if (h === "bibliotheque") renderLib();
    if (h === "methode") renderMethod();
    if (h === "analyseur") { analyse(); if (matchMedia("(pointer:fine)").matches) setTimeout(() => $("#aIn").focus(), 50); }
    if (h === "accueil") { $("#resume").hidden = !ld("done", 0); renderDossiers(); }
    document.title = { accueil: "Déclic : trouve quoi demander à une IA", questionnaire: "Questionnaire · Déclic", resultats: "Ton dossier · Déclic", analyseur: "Analyseur de prompt · Déclic", confidentialite: "Confidentialité · Déclic", bibliotheque: "Bibliothèque de prompts · Déclic", methode: "Méthode · Déclic" }[h];
    if (prev !== h) window.scrollTo(0, 0);
  }
  // Lien partagé : #d=...
  function readShared() {
    const m = location.hash.match(/^#d=([\w-]+)/);
    if (!m) return false;
    try {
      const b = m[1].replace(/-/g, "+").replace(/_/g, "/");
      const obj = JSON.parse(decodeURIComponent(escape(atob(b))));
      if (obj && obj.goal) { A = obj; sv("answers", A); sv("done", 1); }
    } catch (e) {}
    history.replaceState(null, "", location.pathname + "#resultats");
    return true;
  }
  window.addEventListener("hashchange", () => { readShared(); route(); });
  readShared();
  $$("[data-start]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); step = 0; if (location.hash === "#questionnaire") route(); else location.hash = "#questionnaire"; }));
  $("#qQuit").addEventListener("click", () => { location.hash = ld("done", 0) ? "#resultats" : ""; });
  route();
  updSaved();
  window.__declic = { get A() { return A; }, questions, buildPrompt, D };
})();

(function () {
  "use strict";
  const D = window.DECLIC;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const ld = (k, d) => { try { const v = localStorage.getItem("declic3-" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const sv = (k, v) => { try { localStorage.setItem("declic3-" + k, JSON.stringify(v)); } catch (e) {} };
  const list = arr => arr.length < 2 ? arr.join("") : arr.slice(0, -1).join(", ") + " et " + arr[arr.length - 1];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const ICON = {
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h11v15l-5.5-4-5.5 4z"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 4.5h6v6M19.5 4.5l-9 9M17.5 13.5v5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1h5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4.5M8 8.5l4-4 4 4M5.5 12.5v6a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-6"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  const TIME_L = { vite: "5 min", moyen: "1 h", long: "Plusieurs semaines" };
  const AREA = k => D.AREAS.find(a => a[0] === k) || [k, k, k];

  let A = ld("answers", {});
  let saved = ld("saved", []);
  let done = ld("done", []);
  let step = 0;
  let resFilter = "all", libFilter = "all", libSearch = "", libFocus = null;
  let picks = [];

  /* ---------- Utilitaires ---------- */
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 1900);
  }
  function copyText(s, msg) {
    const ok = () => toast(msg || "Copié. Colle-le dans ton IA.");
    const fb = () => {
      const ta = document.createElement("textarea"); ta.value = s; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { toast("Impossible de copier : sélectionne le texte à la main"); }
      ta.remove();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(ok, fb); else fb();
  }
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
  function flash(b) {
    if (b._t) clearTimeout(b._t); else b._h = b.innerHTML;
    b.innerHTML = b._h.replace(/<svg[\s\S]*?<\/svg>/, ICON.check); b.classList.add("done-flash");
    b._t = setTimeout(() => { b.innerHTML = b._h; b.classList.remove("done-flash"); b._t = null; }, 1400);
  }
  function openIn(where, txt) {
    const base = where === "claude" ? "https://claude.ai/new?q=" : "https://chatgpt.com/?q=";
    copyText(txt, `Copié. Ouverture de ${where === "claude" ? "Claude" : "ChatGPT"}…`);
    setTimeout(() => window.open(base + encodeURIComponent(txt), "_blank", "noopener"), 250);
  }
  document.addEventListener("keydown", e => {
    if (e.target.classList && e.target.classList.contains("slot") && e.key === "Enter") { e.preventDefault(); e.target.blur(); }
  });
  document.addEventListener("paste", e => {
    if (!e.target.classList || !e.target.classList.contains("slot")) return;
    e.preventDefault();
    document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text").replace(/\s+/g, " "));
  });
  document.addEventListener("input", e => {
    if (e.target.classList && e.target.classList.contains("slot")) {
      e.target.classList.toggle("filled", e.target.textContent.trim() !== "");
      if (!e.target.textContent && e.target.innerHTML) e.target.innerHTML = "";
    }
  });

  /* ---------- Cartes d'idées ---------- */
  function intPhrase(idea) {
    const mine = A.ints || [];
    if (!mine.length) return null;
    const tags = (idea[5] || "").split(" ");
    const k = mine.find(x => tags.includes(x)) || mine[Math.floor(Math.random() * mine.length)];
    return D.INTERESTS.find(x => x[0] === k)[2];
  }
  function fillPrompt(idea) {
    const p = intPhrase(idea);
    return idea[3].replace(/\{int\}/g, p || "[un sujet qui te plaît]");
  }
  function ideaHTML(idea, opts) {
    opts = opts || {};
    const prompt = opts.prompt || fillPrompt(idea);
    const isSaved = saved.includes(idea[1]), isDone = done.includes(idea[1]);
    return `<article class="idea${opts.top ? " idea-top" : ""}${isDone ? " is-done" : ""}" data-id="${esc(idea[1])}">
      <div class="idea-meta"><span class="idea-area">${esc(AREA(idea[0])[1])}<span class="idea-time"> · ${TIME_L[idea[4]]}</span></span>
        <span class="idea-marks">
          <button class="mark done" data-act="done" aria-pressed="${isDone}" title="Je l'ai testée">${ICON.check}<span>${isDone ? "Testée" : "Testée ?"}</span></button>
          <button class="icon-btn save" data-act="save" aria-pressed="${isSaved}" aria-label="${isSaved ? "Retirer des enregistrées" : "Enregistrer"}" title="Enregistrer">${ICON.save}</button>
        </span></div>
      <h3>${esc(idea[1])}</h3>
      <p class="idea-desc">${esc(idea[2])}</p>
      <div class="idea-p"><span class="mini-lab">À demander</span><p class="ptxt">${slots(prompt)}</p></div>
      <div class="idea-act">
        <button class="btn-sm primary" data-act="copy">${ICON.copy}Copier</button>
        <button class="btn-sm" data-act="gpt">ChatGPT ${ICON.out}</button>
        <button class="btn-sm" data-act="claude">Claude ${ICON.out}</button>
        <button class="btn-sm ghost" data-act="share" aria-label="Partager cette idée" title="Partager cette idée">${ICON.share}</button>
      </div>
      <div class="idea-next" hidden>
        <span class="mini-lab">Et ensuite ? Envoie-lui :</span>
        <div class="next-list">${nextFor(idea).map(x => `<button class="next" data-act="next" data-t="${esc(x)}">${ICON.copy}<span>${esc(x)}</span></button>`).join("")}</div>
      </div></article>`;
  }
  const NEXT_AREA = {
    sante: "Adapte ça si je n'ai que 10 minutes par jour.",
    argent: "Mets tout ça dans un tableau avec les montants.",
    travail: "Sois plus exigeant, comme un vrai recruteur.",
    orga: "Transforme ça en checklist à cocher.",
    relations: "Propose une version plus courte et plus naturelle.",
    moral: "Donne-moi une seule petite chose à faire aujourd'hui.",
    culture: "Pose-moi 3 questions pour vérifier que j'ai retenu.",
    apprendre: "Interroge-moi maintenant, une question à la fois.",
    crea: "Propose 3 versions complètement différentes.",
    projets: "Joue l'avocat du diable : qu'est-ce qui pourrait rater ?",
    quotidien: "Donne-moi la version la moins chère possible.",
    fun: "Rends ça plus drôle, et un peu plus difficile."
  };
  function nextFor(idea) {
    return [NEXT_AREA[idea[0]], "Plus simple, s'il te plaît : je n'ai pas tout compris.", "Donne-moi un exemple concret avec ma situation."].filter(Boolean);
  }
  const slug = t => norm(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function showNext(card) {
    const n = $(".idea-next", card); if (!n || !n.hidden) return;
    n.hidden = false; n.classList.add("in");
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const card = b.closest("[data-id]"); if (!card) return;
    const txt = () => readText($(".ptxt", card));
    const act = b.dataset.act;
    if (act === "copy" || act === "gpt" || act === "claude") {
      // Un passage à compléter est resté vide : on le signale une fois, le clic suivant copie quand même.
      card._warned = card._warned || new Set();
      const empties = $$(".ptxt .slot", card).filter(x => !x.textContent.trim());
      const empty = empties.find(x => !card._warned.has(x));
      if (empty) {
        card._warned.add(empty);
        empty.classList.add("nudge"); setTimeout(() => empty.classList.remove("nudge"), 700);
        empty.focus();
        const last = empties.every(x => card._warned.has(x));
        toast(`Complète « ${empty.dataset.ph} »` + (last ? ", ou reclique pour copier quand même." : " d'abord."));
        return;
      }
      card._warned = null;
      if (act === "copy") { copyText(txt()); flash(b); } else openIn(act, txt());
      showNext(card);
    }
    if (act === "next") { copyText(b.dataset.t, "Copié. Envoie-le à la suite dans la même discussion."); flash(b); }
    if (act === "share") {
      const url = location.origin + location.pathname + "#i=" + slug(card.dataset.id);
      if (navigator.share && matchMedia("(pointer:coarse)").matches) navigator.share({ title: card.dataset.id + " · Déclic", text: "Une idée de chose à demander à l'IA :", url }).catch(() => {});
      else copyText(url, "Lien de l'idée copié");
    }
    if (act === "save") {
      const id = card.dataset.id;
      if (saved.includes(id)) { saved = saved.filter(x => x !== id); toast("Retirée de tes idées enregistrées"); }
      else { saved.unshift(id); toast("Idée enregistrée"); }
      sv("saved", saved);
      $$(`[data-id="${CSS.escape(id)}"] [data-act=save]`).forEach(x => x.setAttribute("aria-pressed", saved.includes(id)));
      updSaved();
      if (current === "bibliotheque" && libFilter === "saved") renderLib();
    }
    if (act === "done") {
      const id = card.dataset.id, was = done.includes(id);
      done = was ? done.filter(x => x !== id) : [id].concat(done);
      sv("done", done);
      $$(`[data-id="${CSS.escape(id)}"]`).forEach(c => {
        c.classList.toggle("is-done", !was);
        const m = $("[data-act=done]", c); m.setAttribute("aria-pressed", !was); $("span", m).textContent = was ? "Testée ?" : "Testée";
      });
      if (!was) toast(done.length === 1 ? "Première idée testée, bravo" : `${done.length} idées testées`);
      updDone();
      if (current === "bibliotheque" && libFilter === "done") renderLib();
    }
  });
  function updDone() {
    $$(".done-n").forEach(x => { x.textContent = done.length ? done.length : ""; });
    const n = done.length, tot = D.IDEAS.length, el = $("#rDone");
    if (el) { el.hidden = !n; el.innerHTML = n ? `<b>${n}</b> idée${n > 1 ? "s" : ""} testée${n > 1 ? "s" : ""} sur ${tot}<i style="--p:${Math.round(n / tot * 100)}%"></i>` : ""; }
  }
  function updSaved() { $$(".saved-n").forEach(x => { x.textContent = saved.length ? saved.length : ""; }); }

  /* ---------- Questionnaire ---------- */
  function questions() {
    return [
      { id: "age", type: "one", q: "Tu as quel âge ?", hint: "Pour te proposer des idées qui collent à ta vie.", opts: D.AGES },
      { id: "areas", type: "multi", max: 4, opt: 1, q: "Qu'est-ce que tu aimerais améliorer ?", hint: "Jusqu'à 4 choix. Si tu ne sais pas, passe : on te proposera un peu de tout.", opts: D.AREAS.map(a => [a[0], a[2]]) },
      { id: "ints", type: "multi", max: 5, opt: 1, q: "Qu'est-ce qui te plaît ?", hint: "Jusqu'à 5. Les idées seront adaptées à tes goûts.", opts: D.INTERESTS.map(x => [x[0], x[1]]) },
      { id: "time", type: "one", q: "Tu as combien de temps ?", opts: D.TIMES },
      { id: "lvl", type: "one", q: "Tu utilises déjà l'IA ?", hint: "ChatGPT, Claude, Gemini, Le Chat…", opts: D.LEVELS }
    ];
  }
  function drawQ() {
    const qs = questions(); const Q = qs[step]; const v = A[Q.id];
    $("#qProg").style.width = (step / qs.length * 100) + "%";
    $("#qCount").innerHTML = `<b>${pad(step + 1)}</b> / ${pad(qs.length)}`;
    const sel = Q.type === "multi" ? (v || []) : [v];
    let h = `<h2 class="q-title">${esc(Q.q)}</h2>` + (Q.hint ? `<p class="q-hint">${esc(Q.hint)}</p>` : "");
    h += `<div class="opts ${Q.opts.length > 6 ? "opts-grid" : ""}" role="${Q.type === "multi" ? "group" : "radiogroup"}">` + Q.opts.map((o, i) =>
      `<button type="button" class="opt" data-k="${o[0]}" aria-pressed="${sel.includes(o[0])}">
        <span class="opt-key">${Q.type === "multi" && sel.includes(o[0]) ? ICON.check : String.fromCharCode(65 + i)}</span>
        <span class="opt-txt"><span class="opt-l">${esc(o[1])}</span>${o[2] ? `<span class="opt-d">${esc(o[2])}</span>` : ""}</span>
      </button>`).join("") + "</div>";
    if (Q.type === "multi") h += `<p class="q-note" id="qNote"></p>`;
    const box = $("#qBox"); box.innerHTML = h; box.classList.remove("in"); void box.offsetWidth; box.classList.add("in");
    $("#qBack").style.visibility = step ? "visible" : "hidden";
    upd();
  }
  function upd() {
    const qs = questions(); const Q = qs[step]; const v = A[Q.id];
    const n = Q.type === "multi" ? (v || []).length : 0;
    $("#qNext").disabled = !(Q.opt || (Q.type === "multi" ? n : !!v));
    $("#qNext").innerHTML = (step === qs.length - 1 ? "Voir mes idées" : Q.type === "multi" && !n ? "Passer" : "Continuer") + ICON.arrow;
    if (Q.type === "multi") {
      $$(".opt").forEach(o => { o.disabled = n >= Q.max && o.getAttribute("aria-pressed") !== "true"; });
      $("#qNote").textContent = n ? `${n} sur ${Q.max}` : "Facultatif";
    }
    $("#qHelp").textContent = "Raccourcis : les lettres pour choisir, Entrée pour continuer";
  }
  function choose(k) {
    const Q = questions()[step];
    if (Q.type === "one") {
      A[Q.id] = k;
      $$(".opt").forEach(o => o.setAttribute("aria-pressed", o.dataset.k === k));
      upd(); setTimeout(next, 200);
    } else {
      let v = A[Q.id] || [];
      if (v.includes(k)) v = v.filter(x => x !== k); else if (v.length < Q.max) v = v.concat(k);
      A[Q.id] = v;
      $$(".opt").forEach((o, i) => { const on = v.includes(o.dataset.k); o.setAttribute("aria-pressed", on); $(".opt-key", o).innerHTML = on ? ICON.check : String.fromCharCode(65 + i); });
      upd();
    }
  }
  function next() {
    const qs = questions();
    if ($("#qNext").disabled) return;
    sv("answers", A);
    if (step >= qs.length - 1) { picks = []; location.hash = "#resultats"; return; }
    step++; drawQ(); window.scrollTo(0, 0);
  }
  $("#qBox").addEventListener("click", e => { const o = e.target.closest(".opt"); if (o && !o.disabled) choose(o.dataset.k); });
  $("#qNext").addEventListener("click", next);
  $("#qBack").addEventListener("click", () => { if (step > 0) { step--; drawQ(); } });
  document.addEventListener("keydown", e => {
    if (current !== "questionnaire" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Enter") { if (!e.target.closest("button")) { e.preventDefault(); next(); } return; }
    const Q = questions()[step];
    if (/^[a-z]$/i.test(e.key)) {
      const i = e.key.toUpperCase().charCodeAt(0) - 65;
      if (Q.opts[i]) { e.preventDefault(); const o = $$(".opt")[i]; if (!o.disabled) choose(Q.opts[i][0]); }
    }
  });

  /* ---------- Sélection des idées ---------- */
  function allowed(idea) {
    if (idea[6] === "adulte" && A.age === "m") return false;
    if (idea[6] === "jeune" && (A.age === "b" || A.age === "c")) return false;
    return true;
  }
  function pickIdeas() {
    const areas = A.areas && A.areas.length ? A.areas : D.AREAS.map(a => a[0]);
    const ints = A.ints || [];
    const scored = D.IDEAS.filter(allowed).map(i => ({
      i, s: (areas.includes(i[0]) ? 10 : 0) + 3 * (i[5] || "").split(" ").filter(t => ints.includes(t)).length + (i[4] === A.time ? 2 : 0) + Math.random() * 2.5 - (done.includes(i[1]) ? 6 : 0)
    })).sort((a, b) => b.s - a.s);
    // Alterner les domaines pour varier
    const byArea = {};
    scored.filter(o => areas.includes(o.i[0])).forEach(o => { (byArea[o.i[0]] = byArea[o.i[0]] || []).push(o.i); });
    const order = Object.keys(byArea).sort((a, b) => scored.findIndex(o => o.i[0] === a) - scored.findIndex(o => o.i[0] === b));
    const out = [];
    let more = true;
    while (more && out.length < 18) {
      more = false;
      order.forEach(k => { if (byArea[k].length && out.length < 18) { out.push(byArea[k].shift()); more = true; } });
    }
    // Compléter avec les idées liées aux goûts, si peu de domaines
    if (out.length < 12) scored.forEach(o => { if (out.length < 12 && !out.includes(o.i)) out.push(o.i); });
    // La première : celle qui colle le mieux au temps disponible
    const best = out.findIndex(i => i[4] === A.time && !done.includes(i[1]));
    if (best > 0) out.unshift(out.splice(best, 1)[0]);
    return out;
  }

  /* ---------- Résultats ---------- */
  function renderRes() {
    if (!A.time || !A.lvl) { step = 0; location.hash = "#questionnaire"; return; }
    if (!picks.length) picks = pickIdeas().map(i => ({ i, p: fillPrompt(i) }));
    const areas = A.areas && A.areas.length ? A.areas : [];
    $("#rTitle").innerHTML = `${picks.length} idées pour <em>toi.</em>`;
    const bits = [];
    const age = D.AGES.find(x => x[0] === A.age); if (age) bits.push(age[1]);
    areas.forEach(k => bits.push(AREA(k)[1]));
    (A.ints || []).forEach(k => bits.push(D.INTERESTS.find(x => x[0] === k)[1]));
    $("#rSum").innerHTML = bits.map(b => `<span>${esc(b)}</span>`).join("");
    $("#rTop").innerHTML = ideaHTML(picks[0].i, { top: 1, prompt: picks[0].p });
    const inPicks = [...new Set(picks.slice(1).map(o => o.i[0]))];
    if (resFilter !== "all" && !inPicks.includes(resFilter)) resFilter = "all";
    $("#rFilters").innerHTML = `<button class="chip" data-f="all">Tout <small>${picks.length - 1}</small></button>` + inPicks.map(k => `<button class="chip" data-f="${k}">${esc(AREA(k)[1])} <small>${picks.slice(1).filter(o => o.i[0] === k).length}</small></button>`).join("");
    renderResList();
    $("#tips").innerHTML = (D.TIPS[A.lvl] || D.TIPS.parfois).map((x, i) => `<div class="tip"><span class="tip-n">${pad(i + 1)}</span><h4>${esc(x[0])}</h4><p>${esc(x[1])}</p></div>`).join("");
    updSaved(); updDone();
  }
  function renderResList() {
    const items = picks.slice(1).filter(o => resFilter === "all" || o.i[0] === resFilter);
    $("#rList").innerHTML = items.map(o => ideaHTML(o.i, { prompt: o.p })).join("");
    $$("#rFilters .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === resFilter));
  }
  $("#rFilters").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; resFilter = b.dataset.f; renderResList(); });
  $("#rMore").addEventListener("click", () => { picks = []; resFilter = "all"; renderRes(); window.scrollTo({ top: $("#rTop").offsetTop - 100, behavior: "smooth" }); toast("Nouvelles idées"); });
  $("#rSurprise").addEventListener("click", () => {
    const shown = picks.map(o => o.i);
    const pool = D.IDEAS.filter(allowed).filter(i => !shown.includes(i));
    const i = pool.length ? pool[Math.floor(Math.random() * pool.length)] : shown[Math.floor(Math.random() * shown.length)];
    picks = picks.filter(o => o.i !== i); picks.unshift({ i, p: fillPrompt(i) });
    renderRes(); window.scrollTo({ top: $("#rTop").offsetTop - 100, behavior: "smooth" });
  });
  $("#rEdit").addEventListener("click", () => { step = 0; location.hash = "#questionnaire"; });
  $("#rShare").addEventListener("click", () => {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(A)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const url = location.origin + location.pathname + "#d=" + code;
    if (navigator.share && matchMedia("(pointer:coarse)").matches) navigator.share({ title: "Mes idées Déclic", url }).catch(() => {});
    else copyText(url, "Lien copié");
  });

  /* ---------- Toutes les idées ---------- */
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function renderLib() {
    $("#lFilters").innerHTML = `<button class="chip" data-f="all">Tout</button>` + D.AREAS.map(a => `<button class="chip" data-f="${a[0]}">${esc(a[1])}</button>`).join("") + `<button class="chip" data-f="saved">${ICON.save}Enregistrées <span class="saved-n"></span></button><button class="chip" data-f="done">${ICON.check}Testées <span class="done-n"></span></button>`;
    $$("#lFilters .chip").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === libFilter));
    const q = norm(libSearch.trim());
    const match = i => !q || norm(i[1] + " " + i[2] + " " + i[3]).includes(q);
    let items = D.IDEAS.filter(match);
    $("#lFocus").hidden = !libFocus;
    $("#lList").classList.toggle("solo", !!libFocus);
    if (libFocus) { items = D.IDEAS.filter(i => i[1] === libFocus); $("#lFocusT").textContent = `Une idée partagée avec toi. Il y en a ${D.IDEAS.length - 1} autres.`; setTimeout(() => $("#lFocus").scrollIntoView({ block: "start", behavior: "smooth" }), 60); }
    if (libFilter === "saved") items = saved.map(t => D.IDEAS.find(i => i[1] === t)).filter(Boolean).filter(match);
    else if (libFilter === "done") items = done.map(t => D.IDEAS.find(i => i[1] === t)).filter(Boolean).filter(match);
    else if (libFilter !== "all") items = items.filter(i => i[0] === libFilter);
    $("#lList").innerHTML = items.length ? items.map(i => ideaHTML(i)).join("")
      : `<p class="empty">${libFilter === "saved" && !saved.length ? "Rien d'enregistré pour l'instant. Utilise le signet sur une idée pour la retrouver ici." : libFilter === "done" && !done.length ? "Aucune idée testée pour l'instant. Quand tu en as essayé une, clique sur « Testée ? » pour suivre tes progrès." : "Aucune idée ne correspond."}</p>`;
    $("#lCount").textContent = items.length + (items.length > 1 ? " idées" : " idée");
    updSaved(); updDone();
  }
  $("#lFilters").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; libFilter = b.dataset.f; libFocus = null; renderLib(); });
  $("#lFocusAll").addEventListener("click", () => { libFocus = null; renderLib(); });
  $("#lSearch").addEventListener("input", e => { libSearch = e.target.value; libFocus = null; renderLib(); });

  /* ---------- Accueil : exemples ---------- */
  function renderSamples() {
    const titles = ["Un programme de sport fait pour toi", "Savoir où part ton argent", "Trouver le cadeau parfait", "Passer un entretien blanc", "Cuisiner avec ce que tu as", "L'aventure dont tu es le héros"];
    $("#hSamples").innerHTML = titles.map(t => D.IDEAS.find(i => i[1] === t)).filter(Boolean).map(i =>
      `<a class="sample" href="#bibliotheque" data-area="${i[0]}"><span class="idea-area">${esc(AREA(i[0])[1])}</span><h3>${esc(i[1])}</h3><p>${esc(i[2])}</p></a>`).join("");
  }
  function renderDay() {
    const pool = D.IDEAS.filter(allowed);
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
    const i = pool[(day * 37) % pool.length];
    $("#hDay").innerHTML = ideaHTML(i, { top: 1 });
    $("#hDayDate").textContent = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  }
  $("#hSamples").addEventListener("click", e => { const a = e.target.closest(".sample"); if (a) libFilter = a.dataset.area; });

  /* ---------- Analyseur ---------- */
  const sentenceUp = s => s ? s[0].toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? "" : ".") : s;
  const XS = '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>';
  function analyse() {
    const raw = $("#aIn").value;
    const txt = raw.replace(/[’‘]/g, "'");
    const words = (txt.match(/[\p{L}\p{N}]+/gu) || []).length;
    const res = D.CRITERIA.map(c => ({ c, ok: c[2].test(txt) }));
    let score = res.filter(r => r.ok).length * 16 + (words >= 40 ? 20 : words >= 20 ? 12 : words >= 8 ? 6 : 2);
    if (!words) score = 0;
    const warn = D.SENSITIVE.filter(x => x[0].test(txt)).map(x => x[1]);
    const verdict = !words ? ["Colle ou écris une demande", "L'analyse se fait en direct, sur ton appareil. Rien n'est envoyé."]
      : score < 40 ? ["Trop vague", "L'IA va deviner ce que tu veux. Ajoute les éléments ci-dessous pour une réponse vraiment utile."]
      : score < 70 ? ["Correct, mais incomplet", "Il manque des éléments qui changeraient beaucoup la qualité de la réponse."]
      : score < 90 ? ["Bonne demande", "Presque parfait. Un ou deux ajouts et c'est une demande de pro."]
      : ["Excellente demande", "Tout y est. L'IA a ce qu'il faut pour te répondre précisément."];
    $("#aScore").textContent = score;
    $("#aRing").style.strokeDashoffset = 301.6 * (1 - score / 100);
    $("#aRing").style.stroke = !words ? "var(--rule-2)" : score < 40 ? "var(--acc)" : score < 70 ? "#b5650d" : "var(--ok)";
    $("#aVerdict").textContent = verdict[0]; $("#aVerdictP").textContent = verdict[1];
    $("#aWords").textContent = words + (words > 1 ? " mots" : " mot");
    $("#aCrit").innerHTML = res.map(r => `<li class="${r.ok ? "ok" : "ko"}"><span class="crit-i">${r.ok ? ICON.check : XS}</span><div><h4>${r.c[1]}</h4><p>${r.ok ? "Présent." : esc(r.c[3])}</p></div></li>`).join("")
      + `<li class="${words >= 20 ? "ok" : "ko"}"><span class="crit-i">${words >= 20 ? ICON.check : XS}</span><div><h4>Précision</h4><p>${words >= 20 ? "Assez détaillé." : "Trop court : une bonne demande fait souvent 30 à 80 mots."}</p></div></li>`;
    $("#aWarn").hidden = !warn.length;
    if (warn.length) $("#aWarn").innerHTML = `<b>Attention à tes données.</b> Ton texte semble contenir ${list(warn)}. Ne partage jamais ce genre d'information avec une IA.`;
    const missing = res.filter(r => !r.ok).map(r => r.c);
    const box = $("#aBetter");
    if (!words || !missing.length) { box.hidden = true; return; }
    box.hidden = false;
    const parts = [];
    ["role", "ctx", "goal", "steps", "format"].forEach(k => {
      const m = missing.find(c => c[0] === k);
      if (m) parts.push(`<p class="ab-add"><span class="ab-tag">+ ${m[1]}</span><span class="ptxt">${slots(m[4])}</span></p>`);
      if (k === "ctx") parts.push(`<p class="ab-orig"><span class="ab-tag">Ta demande</span><span class="ptxt">${esc(sentenceUp(raw.trim()))}</span></p>`);
    });
    $("#aBetterTxt").innerHTML = parts.join("");
  }
  let aT;
  $("#aIn").addEventListener("input", () => { clearTimeout(aT); aT = setTimeout(analyse, 120); sv("analyse", $("#aIn").value); });
  $("#aIn").value = ld("analyse", "");
  $("#aSamples").innerHTML = D.SAMPLES.map((x, i) => `<button class="chip" data-i="${i}">${esc(x.length > 38 ? x.slice(0, 36) + "…" : x)}</button>`).join("");
  $("#aSamples").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; $("#aIn").value = D.SAMPLES[+b.dataset.i]; analyse(); sv("analyse", $("#aIn").value); });
  $("#aCopy").addEventListener("click", e => { copyText($$("#aBetterTxt .ptxt").map(readText).join("\n\n"), "Version améliorée copiée"); flash(e.currentTarget); });
  $("#aClear").addEventListener("click", () => { $("#aIn").value = ""; sv("analyse", ""); analyse(); $("#aIn").focus(); });

  /* ---------- Méthode ---------- */
  function renderMethod() {
    $("#mFormula").innerHTML = D.FORMULA.map((f, i) => `<li><span class="f-n">${pad(i + 1)}</span><div><h4>${f[0]}</h4><p>${esc(f[1])}</p></div><p class="f-ex">« ${esc(f[2])} »</p></li>`).join("");
    const lv = [["jamais", "Pour débuter"], ["parfois", "Pour aller plus loin"], ["souvent", "Pour les habitués"]];
    $("#mTips").innerHTML = lv.map(([k, l]) => `<div class="tips-col"><span class="mini-lab">${l}</span>${D.TIPS[k].map(t => `<div class="tip"><h4>${esc(t[0])}</h4><p>${esc(t[1])}</p></div>`).join("")}</div>`).join("");
    $("#mRules").innerHTML = D.RULES.map((r, i) => `<li><span class="f-n">${pad(i + 1)}</span><div><h4>${esc(r[0])}</h4><p>${esc(r[1])}</p></div></li>`).join("");
  }

  /* ---------- Confidentialité ---------- */
  $("#wipe").addEventListener("click", () => {
    if (!confirm("Effacer toutes tes données Déclic sur cet appareil ?")) return;
    Object.keys(localStorage).filter(k => k.startsWith("declic")).forEach(k => localStorage.removeItem(k));
    A = {}; saved = []; done = []; picks = []; $("#aIn").value = ""; toast("Données effacées"); updSaved(); updDone();
  });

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
    if (h === "questionnaire") drawQ();
    if (h === "resultats") renderRes();
    if (h === "bibliotheque") renderLib();
    if (h === "methode") renderMethod();
    if (h === "analyseur") { analyse(); if (matchMedia("(pointer:fine)").matches) setTimeout(() => $("#aIn").focus(), 50); }
    if (h === "accueil") { $("#resume").hidden = !(A.time && A.lvl); renderDay(); }
    document.title = { accueil: "Déclic : quoi demander à une IA pour améliorer ta vie", questionnaire: "5 questions · Déclic", resultats: "Tes idées · Déclic", analyseur: "Analyseur · Déclic", bibliotheque: "Toutes les idées · Déclic", methode: "Méthode · Déclic", confidentialite: "Confidentialité · Déclic" }[h];
    if (prev !== h) window.scrollTo(0, 0);
  }
  function readShared() {
    const mi = location.hash.match(/^#i=([\w-]+)/);
    if (mi) {
      const idea = D.IDEAS.find(i => slug(i[1]) === mi[1]);
      libFocus = idea ? idea[1] : null; libFilter = "all"; libSearch = ""; $("#lSearch").value = "";
      history.replaceState(null, "", location.pathname + "#bibliotheque");
      return;
    }
    const m = location.hash.match(/^#d=([\w-]+)/);
    if (!m) return;
    try {
      const obj = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")))));
      if (obj && obj.time) { A = obj; picks = []; sv("answers", A); }
    } catch (e) {}
    history.replaceState(null, "", location.pathname + "#resultats");
  }
  window.addEventListener("hashchange", () => { readShared(); route(); });
  readShared();
  $$("[data-start]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); step = 0; if (location.hash === "#questionnaire") route(); else location.hash = "#questionnaire"; }));
  $("#qQuit").addEventListener("click", () => { location.hash = ""; });
  renderSamples();
  route();
  updSaved(); updDone();
  window.__declic = { get A() { return A; }, questions, pickIdeas, D };
})();

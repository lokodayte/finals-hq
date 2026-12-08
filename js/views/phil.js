(function () {
  var F = FHQ, U = F.u, E = F.E;
  var TABS = [["start", "Today"], ["learn", "Topics"], ["review", "Review"], ["defs", "Words"], ["compare", "Compare"], ["practice", "Practice"], ["howto", "How to answer"], ["essay", "Essay"], ["card", "Index card"], ["scope", "What’s on it"]];
  F.views.phil = function (el, q) {
    // Exam III preparation system is the default; the older tools stay reachable under "Older study tools"
    if (F.X3 && F.X3.isTab(q.tab)) {
      var dd = F.P.deadline("phil-exam");
      el.innerHTML = '<div class="x-head"><h1>' + F.ui.badge("phil") + ' Philosophy — Exam III prep</h1><span class="small muted">' + (dd && dd.date ? U.esc(U.dayName(dd.date, true)) + " · " + U.fmt12(dd.time) + " · in " + U.esc(U.countdown(U.deadlineDate(dd))) : "") + '</span></div>' + F.ui.tabs(F.X3.TABS, q.tab || "x-dash", "#/phil") + '<div id="phBody"></div><p class="tiny muted x-old">Scope = your professor’s “Potential Topics for Exam 3”. <a href="#/phil?tab=start">Older study tools (lessons, notes, practice tests — include material not on Exam III)</a></p>';
      F.X3.render(el.querySelector("#phBody"), q);
      return;
    }
    var tab = q.tab || "start", d = F.P.deadline("phil-exam");
    el.innerHTML = '<div class="page-h"><div><h1>' + F.ui.badge("phil") + ' Philosophy — Exam III</h1><div class="muted small">' + (d && d.date ? U.dayName(d.date, true) + " · " + U.fmt12(d.time) + " · " + U.esc(d.place) + " · " + U.countdown(U.deadlineDate(d)) : "") + ' · scope inferred (not confirmed)</div></div><div class="row"><a class="btn primary" href="#/exams?subject=phil">Practice tests</a><a class="btn" href="#/flashcards?subject=phil">Flashcards</a></div></div>' + '<div class="notice info small">These are the older study tools. They include material that is <strong>not</strong> on the Exam III topic list. <a href="#/phil?tab=x-dash">← Back to Exam III prep</a></div>' + F.ui.tabs(TABS, tab, "#/phil") + '<div id="phBody"></div>';
    var b = el.querySelector("#phBody");
    if (tab === "defs") return defs(b, q);
    if (tab === "learn" && q.t && q.m !== "notes") { if (q.m === "review") F.PL.review(b, q); else F.PL.guide(b, q); return; }
    var V_ = {start: F.PL.dashboard, scope: scope, learn: learn, compare: compare, practice: practice, essay: essay, card: F.PL.card, review: F.PL.reviewTab, howto: F.PL.howto, essential: F.PL.essential};
    if (tab === "review" || tab === "start" || tab === "card" || tab === "howto" || tab === "essential") return (V_[tab])(b, q);
    (V_[tab] || V_.start)(b, q);
    if (F.gloss) F.gloss(b);
  };
  function scope(b) {
    var s = F.philScope, so = F.S.phil.scopeOut;
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Exam III scope</h2><p class="small">' + U.esc(s.examFormat) + '</p><div class="notice small">' + U.esc(s.inferred) + '</div><p class="small muted">Untick a reading if your professor says it is NOT on the exam — it will be dropped from your Philosophy practice and readiness topic list display.</p>' +
      F.philThinkers.map(function (t) { return '<label class="chk"><input type="checkbox" data-sc="' + t.id + '"' + (so[t.id] ? "" : " checked") + '><span><strong>' + U.esc(t.date) + "</strong> — " + U.esc(t.name) + " " + F.ui.src(t.source) + "</span></label>"; }).join("") +
      '</div><div class="stack"><div class="card"><h2>Missing materials</h2><ul>' + s.missing.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + '</ul></div><div class="card"><h2>Your progress</h2>' + topicTable() + "</div></div></div>";
    b.querySelectorAll("[data-sc]").forEach(function (c) { c.onchange = function () { F.S.phil.scopeOut[c.getAttribute("data-sc")] = !c.checked; F.store.save(); }; });
  }
  function topicTable() {
    var ts = E.topicStats("phil");
    return '<table class="tbl"><thead><tr><th>Thinker</th><th>Answers</th><th>Recent</th><th>Status</th></tr></thead><tbody>' + Object.keys(ts).map(function (k) { var o = ts[k]; return '<tr><td><a href="#/phil?tab=learn&t=' + k + '">' + U.esc(E.topicName("phil", k)) + "</a></td><td>" + o.n + "</td><td>" + U.pct(o.acc) + '</td><td class="lv-' + o.level + '">' + E.levelLabel[o.level] + "</td></tr>"; }).join("") + '</tbody></table><p class="tiny muted">Written answers count with your own rubric score (self-assessed).</p>';
  }
  /* ---------- visual learning (dual coding + argument maps + retrieval) ---------- */
  function V(id) { return (F.philVisual || {})[id] || {icon: "🦉", short: id}; }
  function chip(id, active, mode) { var v = V(id); return '<a class="ph-chip' + (active ? " on" : "") + '" href="#/phil?tab=learn&t=' + id + (mode ? "&m=" + mode : "") + '"><span class="e">' + v.icon + "</span>" + U.esc(v.short) + "</a>"; }

  function conceptMap() {
    var M = F.philMap, N = M.nodes, so = F.S.phil.scopeOut || {}, h = '<svg class="ph-map" viewBox="0 0 900 520" role="img" aria-label="Map of how the Exam III thinkers connect">';
    M.groups.forEach(function (g) { h += '<rect x="' + g[1] + '" y="' + g[2] + '" width="' + g[3] + '" height="' + g[4] + '" rx="22" fill="' + g[5] + '" fill-opacity=".08" stroke="' + g[5] + '" stroke-opacity=".35" stroke-dasharray="6 5"/>' + (g[6] === "br" ? '<text text-anchor="end" x="' + (g[1] + g[3] - 16) + '" y="' + (g[2] + g[4] - 14) : '<text x="' + (g[1] + 16) + '" y="' + (g[2] + 26)) + '" class="grp" fill="' + g[5] + '">' + U.esc(g[0]) + "</text>"; });
    M.edges.forEach(function (e) {
      var a = N[e[0]], c = N[e[1]], mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, d, lx = mx, ly = my;
      if (e[3]) { var cy = Math.max(a[1], c[1]) + e[3]; d = "M" + a[0] + " " + a[1] + " Q" + mx + " " + cy + " " + c[0] + " " + c[1]; ly = (a[1] + 2 * cy + c[1]) / 4; }
      else d = "M" + a[0] + " " + a[1] + " L" + c[0] + " " + c[1];
      h += '<path d="' + d + '" class="edge"/><g class="elab"><rect x="' + (lx - e[2].length * 3.4 - 8) + '" y="' + (ly - 11) + '" width="' + (e[2].length * 6.8 + 16) + '" height="22" rx="11"/><text x="' + lx + '" y="' + (ly + 4) + '">' + U.esc(e[2]) + "</text></g>";
    });
    Object.keys(N).forEach(function (id) { var p = N[id], v = V(id); h += '<a href="#/phil?tab=learn&t=' + id + '" class="node' + (so[id] ? " out" : "") + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="32"/><text x="' + p[0] + '" y="' + (p[1] + 10) + '" class="ico">' + v.icon + '</text><text x="' + p[0] + '" y="' + (p[1] + 50) + '" class="nm">' + U.esc(v.short) + "</text></a>"; });
    return h + "</svg>";
  }

  function argMap(m) {
    var n = 0, h = '<div class="am" id="am">', hit = m.objection && m.objection.hits;
    function box(cls, label, text) { return '<div class="am-box ' + cls + (label === hit ? " hit" : "") + '" tabindex="0"><span class="lb">' + label + '</span><span class="tx">' + U.esc(text) + "</span></div>"; }
    m.stages.forEach(function (st, si) {
      var cl = m.stages.length > 1 ? "C" + (si + 1) : "C";
      h += '<div class="am-row">' + (si > 0 ? '<div class="am-box carry"><span class="lb">C' + si + "</span><span class=\"tx\">from above</span></div>" + (st.ps.length ? '<span class="am-plus">+</span>' : "") : "");
      h += st.ps.map(function (p) { n++; return box("prem", "P" + n, p); }).join('<span class="am-plus">+</span>');
      h += '</div><div class="am-arrow">⬇︎ <span>so…</span></div><div class="am-row">' + box("concl", cl, st.c) + "</div>";
    });
    if (m.objection) h += '<div class="am-ob"><div class="am-box obj"><span class="lb">⚡ Objection → attacks ' + U.esc(hit) + '</span><span class="tx">' + U.esc(m.objection.text) + '</span></div><div class="am-side">⬅︎</div><div class="am-box rep"><span class="lb">🛡️ Reply</span><span class="tx">' + U.esc(m.reply) + "</span></div></div>";
    return h + "</div>";
  }

  function learn(b, q) {
    var t = F.philThinkers.filter(function (x) { return x.id === q.t; })[0], all = F.philThinkers;
    if (!t) {
      b.innerHTML = '<div class="section-t">🗺️ How everything connects <span class="tiny muted" style="font-weight:500">tap a circle to open it</span></div><div class="card ph-mapcard">' + conceptMap() + "</div>" +
        '<div class="section-t">🦉 The thinkers, in class order</div><div class="ph-grid">' + all.map(function (x) { var v = V(x.id); return '<a class="ph-card" href="#/phil?tab=learn&t=' + x.id + '"><div class="e">' + v.icon + '</div><div><strong>' + U.esc(v.short) + '</strong> <span class="tiny muted">' + U.esc(x.date) + '</span><div class="small">' + U.esc(v.big || x.oneLine) + "</div></div></a>"; }).join("") + "</div>";
      return;
    }
    var v = V(t.id), qs = F.philQuestions.filter(function (x) { return x.topic === t.id; });
    var idx = all.indexOf(t), prev = all[idx - 1], next = all[idx + 1];
    var h = '<div class="ph-chips"><a class="ph-chip" href="#/phil?tab=learn"><span class="e">🗺️</span>Map</a>' + all.map(function (x) { return chip(x.id, x === t, "notes"); }).join("") + "</div>";
    h += F.PL.modeBar(t.id, "notes");
    h += '<div class="ph-hero"><div class="e">' + v.icon + '</div><div><div class="row"><span class="pill">' + U.esc(t.date) + "</span>" + F.ui.src(t.source) + '</div><h1>' + U.esc(t.name) + '</h1><p class="big">' + U.esc(v.big || t.oneLine) + "</p></div></div>";
    if (v.scene) h += '<div class="ph-scene"><div class="e">' + v.scene.ico + '</div><div><div class="tiny lbl">PICTURE IT</div>' + U.esc(v.scene.text) + "</div></div>";
    if (v.chain) h += '<div class="ph-chain">' + v.chain.map(function (c) { return '<div class="st"><div class="e">' + c[0] + "</div><strong>" + U.esc(c[1]) + '</strong><div class="tiny muted">' + U.esc(c[2]) + "</div></div>"; }).join('<div class="ar">➜</div>') + "</div>";
    var steps = (F.philPlain || {})[t.id];
    if (steps) h += '<div class="section-t">🪜 The idea in simple steps</div><ol class="ph-steps">' + steps.map(function (x) { return "<li><span>" + U.esc(x) + "</span></li>"; }).join("") + "</ol>";
    if (v.map) h += '<div class="section-t">🧩 The argument as a picture <button class="btn sm" id="quizT" style="float:right">🙈 Quiz me</button></div><div class="tiny muted" id="quizHint" style="margin:-.3rem 0 .5rem">Read it top to bottom: the premises add up to the conclusion. The red box attacks one step.</div>' + argMap(v.map);
    if (v.remember) h += '<div class="section-t">⭐ Remember 3 things</div><div class="ph-rem">' + v.remember.map(function (r, i) { return '<div class="r"><span class="n">' + (i + 1) + "</span><span>" + U.esc(r) + "</span></div>"; }).join("") + "</div>";
    var gl = (F.philGlossary || []).filter(function (g) { return g.who === t.id; });
    h += '<div class="section-t">🏷️ Definitions to know <span class="tiny muted" style="font-weight:500">guess the meaning, then tap</span> <a class="btn sm" style="float:right" href="#/phil?tab=defs&who=' + t.id + '">All definitions →</a></div><div class="ph-terms" data-nogloss>' + gl.map(function (g) { return '<button class="term"><span class="f">' + U.esc(g.t) + '</span><span class="bk"><span class="pl">' + U.esc(g.plain) + '</span><span class="ex">📝 Exam: ' + U.esc(g.exam) + "</span></span></button>"; }).join("") + "</div>";
    h += '<div class="row" style="margin:1rem 0"><a class="btn primary" href="#/exams?start=learn&subject=phil&topic=' + t.id + '">✏️ Practise ' + qs.length + ' questions</a><a class="btn" href="#/flashcards?subject=phil&topic=' + t.id + '">🃏 Flashcards</a></div>';
    h += '<div class="card"><div class="tiny lbl">🧠 FROM MEMORY</div><p class="small" style="margin:.2rem 0 .4rem">Cover the page. Write the main claim + the best objection in 2 sentences. (Recalling beats re-reading.)</p><textarea id="ownW" rows="3">' + U.esc(F.S.notes["phil-" + t.id] || "") + "</textarea></div>";
    h += '<div class="notice small">📚 Full notes: everything in detail. Reading them is useful, but it does not change your topic status — the checks, tests and recall do.</div><div class="section-t">📚 Want more detail?</div>' +
      F.ui.more("📖 Full explanation", '<div class="notice info small">' + U.md(t.simple) + "</div>" + U.md(t.detailed)) +
      F.ui.more("🧾 Full argument (exam wording)", '<ol class="plain">' + t.argument.map(function (p) { return '<li class="formula" style="margin:.25rem 0">' + U.esc(p) + "</li>"; }).join("") + "</ol>") +
      F.ui.more("⚡ All objections & replies", "<ul>" + t.objections.map(function (o) { return "<li>" + U.esc(o) + "</li>"; }).join("") + "</ul>") +
      F.ui.more("🔗 Links to other thinkers", "<ul>" + t.connections.map(function (o) { return "<li>" + U.esc(o) + "</li>"; }).join("") + "</ul>") +
      F.ui.more("🚫 Common mistakes", "<ul>" + t.mistakes.map(function (o) { return "<li>" + U.esc(o) + "</li>"; }).join("") + "</ul>");
    h += '<div class="row between" style="margin-top:1rem">' + (prev ? '<a class="btn" href="#/phil?tab=learn&m=notes&t=' + prev.id + '">‹ ' + V(prev.id).icon + " " + U.esc(V(prev.id).short) + "</a>" : "<span></span>") + (next ? '<a class="btn" href="#/phil?tab=learn&m=notes&t=' + next.id + '">' + V(next.id).icon + " " + U.esc(V(next.id).short) + " ›</a>" : "") + "</div>";
    b.innerHTML = h;
    b.querySelector("#ownW").oninput = function () { F.S.notes["phil-" + t.id] = this.value; F.store.saveSoon(); };
    b.querySelectorAll(".term").forEach(function (x) { x.onclick = function () { x.classList.toggle("flip"); }; });
    var am = b.querySelector("#am"), qt = b.querySelector("#quizT");
    if (am) {
      am.querySelectorAll(".am-box").forEach(function (x) { x.onclick = x.onkeydown = function (e) { if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return; if (am.classList.contains("quiz")) { x.classList.add("shown"); if (!am.querySelector(".am-box:not(.shown):not(.carry)")) { F.celebrate("You rebuilt the whole argument! 🎉"); } } }; });
      qt.onclick = function () {
        var on = am.classList.toggle("quiz"); am.querySelectorAll(".shown").forEach(function (x) { x.classList.remove("shown"); });
        qt.textContent = on ? "👀 Show all" : "🙈 Quiz me";
        b.querySelector("#quizHint").textContent = on ? "Say each box out loud, then tap it to check." : "Read it top to bottom: the premises add up to the conclusion. The red box attacks one step.";
      };
    }
    scrollChip(b);
  }
  function scrollChip(b) { var c = b.querySelector(".ph-chip.on"); if (c && c.parentNode.scrollTo) c.parentNode.scrollLeft = c.offsetLeft - 40; }

  /* ---------- all definitions: exam wording + plain words, search, filter, self-quiz ---------- */
  var defsQuiz = false;
  function defs(b, q) {
    var G = F.philGlossary || [], who = q.who || "all", query = q.q || "", pri = q.pri || "all", PG = F.PG;
    var groups = [["general", "🧰", "Toolkit"]].concat(F.philThinkers.map(function (t) { var v = V(t.id); return [t.id, v.icon, v.short]; }));
    b.innerHTML = '<div class="defs-top"><input type="search" id="dfQ" placeholder="🔎 Search a word… (e.g. harm, consent, virtue)" value="' + U.esc(query) + '"><div class="row"><button class="btn sm" id="dfQuiz"></button><button class="btn sm" onclick="window.print()">🖨️ Print</button><label class="chk small"><input type="checkbox" id="dfRu"' + (F.S.settings.philRu !== false ? " checked" : "") + '> 🇷🇺 Russian help</label></div></div>' +
      '<div class="row wrap" id="dfPri" style="margin:.2rem 0 .4rem"><span class="tiny muted">Show:</span>' + [["all", "All levels"], ["E", "⭐ Essential only"], ["forget", "🔁 Words I keep forgetting"]].map(function (p) { return '<button class="btn sm" data-p="' + p[0] + '">' + p[1] + "</button>"; }).join("") + '<span class="tiny muted">Levels are based on your course notes, not a prediction of the exam.</span></div>' +
      '<div class="ph-chips" id="dfWho"><button class="ph-chip" data-w="all"><span class="e">📚</span>All</button>' + groups.map(function (g) { return '<button class="ph-chip" data-w="' + g[0] + '"><span class="e">' + g[1] + "</span>" + U.esc(g[2]) + "</button>"; }).join("") + '</div><div class="tiny muted" id="dfN" style="margin:.2rem 0 .6rem"></div><div id="dfList"></div>';
    var list = b.querySelector("#dfList");
    function card(g) {
      var v = g.who === "general" ? {icon: "🧰", short: "Toolkit"} : V(g.who);
      var ru = PG.ru(g.t), mis = (F.philMis || {})[g.t], w = F.S.phil.g.words[g.t];
      return '<div class="def-card" tabindex="0" data-term="' + U.esc(g.t) + '"><div class="dc-h"><strong class="dc-t">' + U.esc(g.t) + '</strong><span class="dc-who">' + PG.priBadge(PG.pri(g.t)) + " " + v.icon + " " + U.esc(v.short) + '</span></div><div class="dc-body"><div class="dc-plain">' + U.esc(g.plain) + "</div>" + (ru ? '<div class="vc-ru" lang="ru">🇷🇺 ' + U.esc(ru[0]) + (ru[1] ? ' <span class="muted">— ' + U.esc(ru[1]) + "</span>" : "") + "</div>" : "") + (g.ex ? '<div class="dc-ex">💡 ' + U.esc(g.ex) + "</div>" : "") + '<div class="dc-exam"><span>📝 Exam answer</span>' + U.esc(g.exam) + "</div>" + (mis ? '<div class="vc-mis">⚠️ ' + U.esc(mis) + "</div>" : "") + '<div class="vc-b" data-nogloss><button class="btn sm' + (w && w.s === "know" ? " on" : "") + '" data-w="know">✓ I know this</button><button class="btn sm' + (w && w.s === "forget" ? " on" : "") + '" data-w="forget">🔁 I keep forgetting</button></div></div><div class="dc-hidden">Say the definition out loud, then tap to check 👀</div></div>';
    }
    function draw() {
      var qq = b.querySelector("#dfQ").value.trim().toLowerCase();
      b.querySelectorAll("#dfWho .ph-chip").forEach(function (c) { c.classList.toggle("on", c.getAttribute("data-w") === who); });
      var W = F.S.phil.g.words;
      b.querySelectorAll("#dfPri [data-p]").forEach(function (c) { c.classList.toggle("on", c.getAttribute("data-p") === pri); });
      var items = G.filter(function (g) { return (who === "all" || g.who === who) && (pri === "all" || (pri === "E" ? PG.pri(g.t) === "E" : W[g.t] && W[g.t].s === "forget")) && (!qq || (g.t + " " + g.plain + " " + g.exam + " " + (g.m || []).join(" ") + " " + ((F.philRu || {})[g.t] || []).join(" ")).toLowerCase().indexOf(qq) >= 0); });
      b.querySelector("#dfN").textContent = items.length + (items.length === 1 ? " definition" : " definitions") + (defsQuiz ? " · quiz mode: tap a card to check yourself" : "");
      var h = "";
      if (who === "all" && !qq) groups.forEach(function (gr) { var its = items.filter(function (g) { return g.who === gr[0]; }); if (its.length) h += '<div class="section-t">' + gr[1] + " " + U.esc(gr[2]) + '</div><div class="defs-grid">' + its.map(card).join("") + "</div>"; });
      else h = items.length ? '<div class="defs-grid">' + items.map(card).join("") + "</div>" : '<div class="notice">No match. Try a shorter word, or pick “All”.</div>';
      list.innerHTML = h; list.classList.toggle("quiz", defsQuiz);
      b.querySelector("#dfQuiz").textContent = defsQuiz ? "👀 Show all" : "🙈 Quiz me";
      list.querySelectorAll(".def-card").forEach(function (c) { c.onclick = function (e) { if (e.target.closest("[data-w]")) return; if (defsQuiz) c.classList.toggle("shown"); }; });
      list.querySelectorAll(".def-card [data-w]").forEach(function (x) { x.onclick = function () { var c = x.closest(".def-card"), term = c.getAttribute("data-term"); PG.markWord(term, x.getAttribute("data-w"), (PG.term(term) || {}).who); c.querySelectorAll("[data-w]").forEach(function (y) { y.classList.toggle("on", y === x); }); F.ui.toast(x.getAttribute("data-w") === "know" ? "Marked as known ✓" : "Added to your vocabulary review 🔁"); }; });
      list.querySelectorAll(".dc-body").forEach(function (x) { F.gloss(x, {wordsOnly: true}); });
    }
    b.querySelector("#dfQ").oninput = draw;
    b.querySelector("#dfQuiz").onclick = function () { defsQuiz = !defsQuiz; draw(); };
    b.querySelector("#dfRu").onchange = function () { F.S.settings.philRu = this.checked; F.store.save(); draw(); };
    b.querySelectorAll("#dfPri [data-p]").forEach(function (c) { c.onclick = function () { pri = c.getAttribute("data-p"); draw(); }; });
    b.querySelectorAll("#dfWho .ph-chip").forEach(function (c) { c.onclick = function () { who = c.getAttribute("data-w"); draw(); }; });
    draw();
  }

  function compare(b, q) {
    var tr = F.PL.compareTrainer(b, q || {});
    if (q && q.c) { b.innerHTML = tr; F.PL.wireCompare(b, q); return; }
    b.innerHTML = tr + '<div class="section-t">🧭 Big questions — who says what</div><div class="tiny muted" style="margin-bottom:.6rem">Each card is one big exam question. Tap a thinker to open them.</div><div class="ph-bq">' + (F.philBigQuestions || []).map(function (c) {
      return '<div class="card bq"><h3><span class="e">' + c.ico + "</span> " + U.esc(c.q) + "</h3>" + c.a.map(function (a) { return '<div class="ans">' + chip(a[0]) + '<div class="say">' + U.esc(a[1]) + "</div></div>"; }).join("") + "</div>";
    }).join("") + '</div><div class="section-t">📊 Detailed tables</div>' + F.philComparisons.map(function (c) {
      return F.ui.more(U.esc(c.title), '<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th>' + c.cols.map(function (x) { return "<th>" + U.esc(x) + "</th>"; }).join("") + "</tr></thead><tbody>" + c.rows.map(function (r) { return "<tr><th>" + U.esc(r[0]) + "</th>" + r.slice(1).map(function (x) { return "<td>" + U.esc(x) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>");
    }).join("");
  }
  function practice(b) {
    var kinds = {mcq: 0, tf: 0, short: 0, argument: 0, essay: 0}; F.philQuestions.forEach(function (q) { kinds[q.kind]++; });
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Practice tests</h2>' + F.philExams.map(function (x) { return '<div class="row between" style="margin:.4rem 0"><div><strong>' + U.esc(x.title) + '</strong><div class="tiny muted">' + x.questions.length + " questions · " + x.minutes + ' min</div></div><a class="btn sm primary" href="#/exams?start=sim&exam=' + x.id + '">Start timed</a></div>'; }).join("") +
      '<p class="tiny muted">' + U.esc(F.philExams[0].desc) + '</p></div><div class="card"><h2>Question bank</h2><p>' + kinds.mcq + " multiple choice · " + kinds.tf + " true/false · " + kinds.short + " short answer · " + kinds.argument + " argument analysis · " + kinds.essay + ' essays</p><div class="row"><a class="btn" href="#/exams?start=learn&subject=phil">Learning mode (all)</a><a class="btn" href="#/exams?start=learn&subject=phil&kind=short,argument,essay">Written only</a><a class="btn" href="#/exams?start=quick&subject=phil&min=10">10-min quiz</a></div><div class="notice info small">Written answers are <strong>self-assessed</strong> against a model answer and rubric. Keyword matching cannot reliably grade philosophical reasoning, so this app doesn’t pretend to.</div></div></div>';
  }
  function essay(b) {
    var n = F.S.notes;
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Essay planner (exam essays)</h2><label class="f">Essay question</label><select id="esQ">' + F.philQuestions.filter(function (q) { return q.kind === "essay"; }).map(function (q) { return '<option value="' + q.id + '">' + U.esc(q.parts[0].prompt.slice(0, 90)) + "…</option>"; }).join("") + "</select>" +
      F.philEssayPlan.map(function (s, i) { return '<label class="f">' + U.esc(s) + '</label><textarea data-ep="' + i + '" rows="2">' + U.esc(n["ep" + i] || "") + "</textarea>"; }).join("") + '</div><div class="card"><h2>Essay rubric</h2><ul>' + F.philEssayRubric.map(function (r) { return "<li>" + U.esc(r) + "</li>"; }).join("") + '</ul><div class="notice small">On the exam: spend ~3 minutes planning with this skeleton. Graders reward a clear thesis, accurate reconstruction, and a real objection + reply.</div></div></div>';
    b.querySelectorAll("[data-ep]").forEach(function (t) { t.oninput = function () { n["ep" + t.getAttribute("data-ep")] = t.value; F.store.saveSoon(); }; });
  }
  function card(b) {
    var c = F.S.phil.card;
    b.innerHTML = '<div class="notice info small">Syllabus: <strong>one index card (front and back)</strong> is allowed. Build it here, then copy it by hand. Keep it to cues — argument skeletons, key terms, connections — not paragraphs.</div><div class="grid g2"><div class="card"><h2>Front</h2><textarea id="cF" rows="14" class="mono">' + U.esc(c.front) + '</textarea><div class="tiny muted" id="cFw"></div></div><div class="card"><h2>Back</h2><textarea id="cB" rows="14" class="mono">' + U.esc(c.back) + '</textarea><div class="tiny muted" id="cBw"></div></div></div><div class="row" style="margin-top:.6rem"><button class="btn" id="cSeed">Insert a suggested skeleton (only into empty sides)</button><button class="btn" onclick="window.print()">Print</button></div>';
    function upd() { c.front = b.querySelector("#cF").value; c.back = b.querySelector("#cB").value; b.querySelector("#cFw").textContent = U.words(c.front) + " words"; b.querySelector("#cBw").textContent = U.words(c.back) + " words"; F.store.saveSoon(); }
    b.querySelector("#cF").oninput = upd; b.querySelector("#cB").oninput = upd; upd();
    b.querySelector("#cSeed").onclick = function () {
      if (!c.front.trim()) b.querySelector("#cF").value = "PLATO VIII: oligarchy (wealth, pilot analogy, 2 cities, drones) → democracy (freedom, all desires equal) → tyranny (smoke→fire)\nDU BOIS: wisdom of all; excluded know own needs; power→education; guardianship fails; industrial democracy\nMILL: tyranny of majority (+social); harm principle; own good not enough; persuade≠compel; utility as progressive beings; 3 regions\nCARRITT: measurement (not fatal); justice/distribution (fatal); qualities ≠ hedonism; promises; punish innocent → forgot rights\nANNAS: virtue = reflective disposition, skill analogy (+disanalogies), no inner conflict, eudaimonia, relativism & situationism replies";
      if (!c.back.trim()) b.querySelector("#cB").value = "CRITO: never do wrong/retaliate; Laws = parents/educators; implicit agreement (70 yrs); persuade or obey; exile at trial\nKING: just vs unjust law (moral law, degrades personality, majority/minority, unjust application); 4 steps; creative tension; accept penalty; white moderate\nWOLF: meaning = active engagement + objective value (+success); Blob, useless, bankrupt, alienated; ≠ morality/happiness; 'get over it'\nRELATIVISM: disagreement ≠ no truth; reformer's dilemma; tolerance self-undermining\nDEATH: Epicurus (no subject); Lucretius symmetry; deprivation (Nagel)\nCOMPARE: Crito vs King · Plato vs Du Bois · Mill vs Carritt";
      upd();
    };
  }
})();

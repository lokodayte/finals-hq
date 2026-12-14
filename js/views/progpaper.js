/* Programming — paper-exam preparation (#/prog?v=first|trace|paper|pexam|ready|sessdone).
   Your real Programming final is on PAPER, so this file adds the stages between "code that runs" and "code on paper":
     1. Executable practice (the existing Coding Gym)      2. First-Attempt coding (no Run / tests / hints before the first submit)
     3. Mental execution + Handwritten programming         4. Paper mock finals (timed, locked on submit)
   Handwritten questions are printed PDF worksheets (F.Sheet, js/sheet.js) that you write on; blank pages stay available.
   Handwriting uses the shared engine (F.Ink / F.PW). Nothing here recognises handwriting automatically:
   after submitting you compare with the verified solution, transcribe and run it, or export it for AI review. */
(function () {
  var F = FHQ, U = F.u, G = F.G, PY = F.PY, GE = F.GE;
  var P = F.gymPaper = {};
  function esc(s) { return U.esc(s == null ? "" : String(s)); }
  function md(s) { return U.md(s || ""); }
  function UI() { return F.gymUI; }
  function st() { return G.st(); }
  function save() { F.store.saveSoon(); }
  function pct(x) { return x == null ? "—" : Math.round(x * 100) + "%"; }
  var VIEW = {code: "code", first: "first", trace: "trace", paper: "paper"};

  /* ---------------------------------------------------------------- finite sessions */
  P.sessBar = function (kind, mode) {
    var s = G.sess(kind), g = st();
    if (!s) {
      var def = g.settings.sessLen == null ? 10 : g.settings.sessLen;
      var base = "#/prog?v=" + VIEW[kind] + (mode ? "&mode=" + mode : "");
      return '<div class="sess-bar gsess no-print"><span class="small">Start a finite session:</span>' + [5, 10, 15, 25, 0].map(function (n) { return '<a class="btn sm' + (n === def ? " primary" : "") + '" href="' + base + "&startsess=" + n + '">' + (n || "Unlimited") + "</a>"; }).join("") + '<span class="tiny muted">(or just keep practising with no limit)</span></div>';
    }
    var done = s.items.length, ok = s.items.filter(function (i) { return i.res === "pass" || i.res === "ok"; }).length, ind = s.items.filter(function (i) { return i.indep; }).length;
    var sm = G.summary();
    return '<div class="sess-bar gsess no-print"><strong>' + esc(s.mode === "focus" ? "Focused Review" : G.SESS_KINDS[kind]) + "</strong> · " + done + (s.size ? " of " + s.size + " done · " + Math.max(0, s.size - done) + " left" : " done (unlimited)") +
      " · " + ok + " correct · " + ind + " on your own · overall " + sm.indep + " exercises solved alone" + (s.size ? F.ui.bar(done / s.size) : "") +
      '<button type="button" class="btn sm" data-gsend="' + kind + '">End session</button></div>';
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-gsend]"); if (!b) return;
    var k = b.getAttribute("data-gsend");
    F.ui.confirm("End this session now? Everything you did is saved.", function () { G.sessEnd(k); F.go("#/prog?v=sessdone&kind=" + k); });
  });
  P.sessdone = function (el, q) {
    var g = st(), kind = q.kind || "code"; if (G.sessFull(kind)) G.sessEnd(kind);
    var list = g.sessHist.filter(function (s) { return s.kind === kind; }), s = list[list.length - 1];
    if (!s) { el.innerHTML = UI().header("home") + '<div class="card">No finished session yet.</div>'; return; }
    var ok = s.items.filter(function (i) { return i.res === "pass" || i.res === "ok"; }).length, ind = s.items.filter(function (i) { return i.indep; }).length, sk = s.items.filter(function (i) { return i.res === "skip"; }).length;
    var tags = {}; g.log.forEach(function (e) { if (e.ev === "submit" && !e.pass && e.ts >= s.start && e.ts <= s.end) (e.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
    var mins = Math.round((s.end - s.start) / 6e4), names = Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; }).slice(0, 4);
    var next = kind === "code" ? "#/prog?v=first" : kind === "first" ? "#/prog?v=trace" : kind === "trace" ? "#/prog?v=paper" : "#/prog?v=pexam";
    var foc = s.mode === "focus", mine = kind === "paper" ? sessAtts(s) : [];
    el.innerHTML = UI().header("home") + '<div class="card"><h2>Session complete 🎉 — ' + esc(foc ? "Focused Review" : G.SESS_KINDS[kind]) + '</h2><div class="gym-kpis">' +
      [[s.items.length, "done"], [ok, "correct"], [ind, "on your own"], [sk, "skipped"], [mins + " min", "time"]].map(function (k) { return UI().kpi(k[0], k[1]); }).join("") + "</div>" +
      (kind === "paper" ? '<p class="small">Your handwriting is saved and not graded yet. Export it as one PDF, give it to an AI, then import the grading. Or open an answer and check it yourself.</p><div class="row"><button class="btn primary" data-a="sexp"' + (mine.length ? "" : " disabled") + ">Export this session for AI grading (" + mine.length + ')</button><button class="btn" data-a="simp">Import AI grading</button></div>' : '<p class="small"><strong>Mistakes the grader recognised:</strong> ' + (names.length ? names.map(function (t) { return esc(G.TAGS[t] || t) + " ×" + tags[t]; }).join(", ") : "none recorded") + "</p>") +
      '<div class="row"><a class="btn' + (kind === "paper" ? "" : " primary") + '" href="' + (foc ? "#/prog" : next) + '">' + (foc ? "Back to my steps" : "Recommended next stage →") + "</a>" + '<a class="btn" href="#/prog?v=' + VIEW[kind] + (foc ? "&mode=focus" : "") + "&startsess=" + (s.size || 10) + '">Another session</a><a class="btn" href="#/prog?v=ready">Readiness</a></div></div>';
    var sx = el.querySelector('[data-a="sexp"]'); if (sx) sx.onclick = function () { F.PG.export(mine, {id: s.id, title: (foc ? "Focused Review" : "Practice session") + ", " + new Date(s.start).toLocaleDateString("en-US")}); };
    var si = el.querySelector('[data-a="simp"]'); if (si) si.onclick = function () { F.PG.dialog(); };
  };

  function sessAtts(s) { return st().paper.filter(function (a) { return a.mode === "practice" && a.ts >= s.start && a.ts <= (s.end || Infinity) && s.items.some(function (i) { return i.id === a.ex; }); }); }

  /* ---------------------------------------------------------------- reference sheet (always allowed, never counts as help) */
  function refButton() { return '<button type="button" class="btn sm" data-refopen>📖 Reference sheet</button>'; }
  function wireRef(root, struct) {
    root.querySelectorAll("[data-refopen]").forEach(function (b) {
      b.onclick = function () { var m = F.ui.modal("Reference — official sheet (allowed; never counts as help)", '<div class="gx-ref-modal"></div>', {wide: true}); UI().refPanel(m.el.querySelector(".gx-ref-modal"), struct || "baseline", true, {}); };
    });
  }

  /* ---------------------------------------------------------------- 2. First-Attempt coding */
  function faFor(id) { return st().fa.filter(function (a) { return a.ex === id; })[0] || null; }
  function pickFirst() {
    var g = st(), ex = {};
    g.fa.forEach(function (a) { ex[a.ex] = 1; });
    Object.keys(g.ex).forEach(function (id) { if (g.ex[id].tries > 0 || g.ex[id].everSol) ex[id] = 1; });
    var cand = G.bank.filter(function (x) { return !ex[x.id] && x.t !== "review" && x.kind !== "script"; });
    if (!cand.length) return null;
    cand.sort(function (a, b) { return Math.abs(a.lv - G.level(G.topicOf(a))) - Math.abs(b.lv - G.level(G.topicOf(b))) || (a.lv - b.lv) || (a.id < b.id ? -1 : 1); });
    // rotate through topics
    var last = g.fa.length ? G.byId(g.fa[g.fa.length - 1].ex) : null;
    var other = cand.filter(function (x) { return !last || G.topicOf(x) !== G.topicOf(last); });
    return (other[0] || cand[0]).id;
  }
  P.first = function (el, q, fns) {
    var g = st(), id = q.ex;
    if (!id || !G.byId(id)) {
      id = pickFirst();
      if (!id) { el.innerHTML = UI().header("first") + '<div class="card"><h2>Every exercise has been attempted</h2><p class="small">First-attempt mode only uses exercises you have never submitted (so the first try is really the first). Continue with <a href="#/prog?v=paper">handwritten practice</a>.</p></div>'; return; }
      history.replaceState(null, "", "#/prog?v=first&ex=" + encodeURIComponent(id));
    }
    var x = G.byId(id), prev = faFor(id);
    PY.load().catch(function () {});
    var top = UI().header("first") + P.sessBar("first") +
      '<div class="notice info small"><strong>First attempt:</strong> no Run, no tests and no hints before you submit — like the exam, you get one honest try. Your first submission is saved permanently and is never overwritten. Afterwards you can correct it with Run and tests. The reference sheet is always allowed.</div>';
    if (prev) return firstResult(el, x, prev, top);
    el.innerHTML = top + '<div class="pw" style="grid-template-columns:minmax(300px,1fr) minmax(0,1.3fr)"><section class="pw-q card gx-prob">' + UI().probHtml(x, {exam: true, mode: "endless"}) + "</section>" +
      '<section class="pw-ink" style="display:flex;flex-direction:column;gap:.5rem"><div class="row">' + refButton() + '<span class="gx-sp"></span><button class="btn primary" data-a="fasub">Submit first attempt</button></div><div class="gx-ed" style="flex:1;min-height:320px"></div><div class="gx-out"></div></section></div>';
    wireRef(el, x.struct);
    var key = "fa:" + id, start = g.drafts[key] != null ? g.drafts[key] : UI().starterRaw(x), api, edHost = el.querySelector(".gx-ed");
    var saveD = U.debounce(function (v) { g.drafts[key] = v; save(); }, 300);
    if (x.kind === "line") {
      edHost.innerHTML = '<pre class="code">' + esc(x.template).replace("____", '</pre><input class="ld-in" style="width:100%" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your line of code" placeholder="type the missing line"><pre class="code">') + "</pre>";
      var inp = edHost.querySelector(".ld-in"); inp.value = start; inp.oninput = function () { saveD(inp.value); };
      api = {raw: function () { return inp.value; }};
    } else {
      var ed = GE.create(edHost, {value: start, font: g.settings.font, label: "Python code editor", onChange: saveD});
      api = {raw: function () { return ed.get(); }};
    }
    // no Run / Submit keyboard shortcuts exist in this mode (Ctrl/⌘+Enter does nothing here)
    function blockKeys(e) { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); } }
    document.addEventListener("keydown", blockKeys, true); fns.push(function () { document.removeEventListener("keydown", blockKeys, true); });
    el.querySelector('[data-a="fasub"]').onclick = function () {
      var raw = api.raw();
      if (!raw.trim() || raw.trim() === UI().starterRaw(x).trim()) { F.ui.toast("Write your answer first."); return; }
      F.ui.confirm("Submit your first attempt? It will be saved permanently exactly as it is now.", function () {
        var out = el.querySelector(".gx-out"), b = el.querySelector('[data-a="fasub"]'); b.disabled = true;
        out.innerHTML = '<div class="gx-loading">' + UI().loadText(PY.status(), "Running the tests on your first attempt…") + "</div>";
        PY.json("tests", {code: UI().codeOf(x, raw), ex: x, which: "all"}).then(function (t) {
          var pass = t.total > 0 && t.passed === t.total;
          G.startAttempt(x.id);
          G.onSubmit(x.id, t, {mode: "first"});
          var rec = {id: U.uid("fa"), ex: x.id, ts: Date.now(), dev: F.S.deviceId, code: raw, pass: pass, p: t.passed, tot: t.total, tags: (t.feedback || []).map(function (f) { return f.tag; }).filter(Boolean)};
          g.fa.push(rec); delete g.drafts[key]; g.drafts[x.id] = raw;
          G.sessMark("first", x.id, pass ? "pass" : "fail", pass);
          F.store.save();
          firstResult(el, x, rec, top, t);
        }).catch(function (e) { b.disabled = false; out.innerHTML = '<div class="notice bad small">The tests could not run (' + esc(e.message || e) + "). Nothing was recorded — your answer is still here. Check your connection (Python downloads once) and submit again.</div>"; });
      });
    };
  };
  function firstResult(el, x, rec, top, t) {
    var full = G.sessFull("first");
    el.innerHTML = top + '<div class="card"><div class="card-h"><h2>' + esc(x.title) + '</h2><span class="tiny muted">First attempt · ' + new Date(rec.ts).toLocaleString() + "</span></div>" +
      '<div class="gx-res ' + (rec.pass ? "pass" : "fail") + '"><strong>' + (rec.pass ? "✓ Correct on the first try — " + rec.tot + "/" + rec.tot + " tests" : "✗ First try: " + rec.p + " of " + rec.tot + " tests passed") + "</strong></div>" +
      (t ? UI().testsHtml(t, x, "all", null) : "") +
      '<div class="tiny muted" style="margin-top:.5rem">Your first submission (saved, never overwritten):</div><pre class="code">' + esc(UI().codeOf(x, rec.code)) + "</pre>" +
      '<div class="row">' + (rec.pass ? "" : '<a class="btn primary" href="' + UI().hashFor("endless", "", x.id) + '">Correct it (Run, tests and hints now allowed)</a>') +
      '<a class="btn' + (rec.pass ? " primary" : "") + '" href="' + (full ? "#/prog?v=sessdone&kind=first" : "#/prog?v=first") + '" data-endif="' + (full ? 1 : 0) + '">' + (full ? "Finish session →" : "Next first attempt →") + "</a></div></div>";
    var b = el.querySelector("[data-endif='1']"); if (b) b.onclick = function () { G.sessEnd("first"); };
    var sb = el.querySelector(".gsess"); if (sb) sb.outerHTML = P.sessBar("first");
  }

  /* ---------------------------------------------------------------- 3a. Mental execution */
  var TR = F.gymTrace || [];
  var TRBY = {}; TR.forEach(function (t) { TRBY[t.id] = t; });
  function trHist(tid) { return st().trace.filter(function (a) { return a.t === tid; }); }
  function pickTrace() {
    var cand = TR.slice(), now = Date.now();
    function score(t) { var h = trHist(t.id), last = h[h.length - 1]; if (!h.length) return 100 - TR.indexOf(t) * 0.01; if (last && !last.ok) return 60 - (now - last.ts) / 864e5 * -1; return 10 - h.filter(function (a) { return a.ok; }).length * 3; }
    var recent = st().trace.slice(-6).map(function (a) { return a.t; });
    cand = cand.filter(function (t) { return recent.indexOf(t.id) < 0; });
    cand.sort(function (a, b) { return score(b) - score(a); });
    return cand[0] || TR[0];
  }
  function normOut(s) { return String(s || "").replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/\s+$/, ""); }).join("\n").replace(/\n+$/, ""); }
  function normVal(s) { return String(s || "").trim().replace(/"/g, "'").replace(/\s+/g, ""); }
  function gradeVal(ans, got) {
    var a = normVal(ans), b = normVal(got);
    if (a === b) return {ok: true};
    if (/^\(.*\)$/.test(a) && "(" + b + ")" === a) return {ok: true};
    var na = +a, nb = +b;
    if (a !== "" && b !== "" && !isNaN(na) && !isNaN(nb) && na === nb) return {ok: false, part: true, msg: "Right number, but Python writes it as " + ans + (/\./.test(ans) ? " (a float, because of / or float())" : " (a whole number)") + "."};
    return {ok: false};
  }
  P.trace = function (el, q, fns) {
    var t = (q.t && TRBY[q.t]) || pickTrace();
    if (!q.t) history.replaceState(null, "", "#/prog?v=trace&t=" + t.id);
    var h = UI().header("trace") + P.sessBar("trace") +
      '<div class="grid g2"><div class="card"><div class="card-h"><h2>' + esc(t.title) + '</h2><span class="pill">' + esc(t.cat) + "</span></div>" +
      '<p class="small">Read the code and work it out in your head (or on the scratch paper). Nothing is run until you check.</p>' +
      '<pre class="code tr-code">' + t.code.split("\n").map(function (l, i) { return '<span class="ln">' + (i + 1) + "</span>" + esc(l); }).join("\n") + "</pre>" +
      '<details class="small tr-scratch"><summary>✍️ Scratch paper (handwriting)</summary><div class="tr-ink" style="height:420px;display:flex"></div></details></div>' +
      '<div class="card"><p><strong>' + md(t.q) + "</strong></p>" + answerUI(t) + '<div class="row" style="margin-top:.6rem"><button class="btn primary" data-a="trcheck">Check</button><span class="tiny muted">Answers were produced by actually running this code.</span></div><div class="tr-res"></div></div></div>';
    el.innerHTML = h;
    var mounted = null;
    el.querySelector(".tr-scratch").addEventListener("toggle", function () { if (this.open && !mounted) { mounted = F.Ink.mount(el.querySelector(".tr-ink"), {docId: "tr:scratch:" + t.id, paper: {type: "grid"}, label: "Scratch paper"}); fns.push(function () { mounted.destroy(); }); } });
    el.querySelector('[data-a="trcheck"]').onclick = function () {
      var r = gradeTrace(t, el), a = {id: U.uid("tr"), t: t.id, ts: Date.now(), dev: F.S.deviceId, ok: r.ok, score: r.score, ans: r.ans};
      st().trace.push(a); G.sessMark("trace", t.id, r.ok ? "ok" : "wrong", r.ok); F.store.save();
      el.querySelectorAll(".tr-ans input,.tr-ans textarea,.tr-ans select").forEach(function (i) { i.disabled = true; });
      this.disabled = true;
      var full = G.sessFull("trace");
      el.querySelector(".tr-res").innerHTML = '<div class="gx-res ' + (r.ok ? "pass" : "fail") + '"><strong>' + (r.ok ? "✓ Correct" : r.part ? "◐ Partly right" : "✗ Not quite") + "</strong>" + (r.msg ? " — " + esc(r.msg) : "") + "</div>" + r.show +
        '<div class="small" style="margin-top:.4rem"><strong>Why:</strong> ' + esc(t.why) + "</div>" +
        '<div class="row" style="margin-top:.6rem"><a class="btn primary" href="' + (full ? "#/prog?v=sessdone&kind=trace" : "#/prog?v=trace") + '" data-endif="' + (full ? 1 : 0) + '">' + (full ? "Finish session →" : "Next →") + '</a><a class="btn" href="#/prog?v=trace&t=' + t.id + '">Try this one again</a></div>';
      var b = el.querySelector("[data-endif='1']"); if (b) b.onclick = function () { G.sessEnd("trace"); };
    };
  };
  function answerUI(t) {
    if (t.kind === "out") return '<div class="tr-ans"><label class="small" for="trOut">Exactly what is printed (one printed line per line)</label><textarea id="trOut" rows="6" spellcheck="false" autocapitalize="off" autocorrect="off" style="width:100%;font-family:var(--mono,monospace)"></textarea></div>';
    if (t.kind === "val") return '<div class="tr-ans"><label class="small" for="trVal">Your answer, written the way Python would show it</label><input id="trVal" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" style="width:100%;font-family:var(--mono,monospace)"><div class="tiny muted">e.g. 9 · 20.0 · \'Lamp\' · [\'Lamp\', \'Chair\'] · None · (9, 9)</div></div>';
    if (t.kind === "intent") return '<div class="tr-ans"><div class="small">Does it do what it should?</div><label><input type="radio" name="trW" value="yes"> Yes, it is correct</label> <label><input type="radio" name="trW" value="no"> No, it has a bug</label><label class="small" for="trVal" style="display:block;margin-top:.4rem">What does it actually return?</label><input id="trVal" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" style="width:100%;font-family:var(--mono,monospace)"></div>';
    if (t.kind === "err") return '<div class="tr-ans"><label class="small" for="trErr">What happens?</label><select id="trErr"><option value=""></option>' + t.choices.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("") + '</select> <label class="small">Line <input id="trLine" type="text" inputmode="numeric" style="width:4rem"></label><div class="tiny muted">Leave the line empty if there is no error.</div></div>';
    if (t.kind === "table") return '<div class="tr-ans"><table class="tbl trace-tbl"><thead><tr><th>Pass</th>' + t.vars.map(function (v) { return "<th><code>" + esc(v) + "</code></th>"; }).join("") + "</tr></thead><tbody>" +
      t.rows.map(function (r, i) { return "<tr><td>" + (i + 1) + "</td>" + t.vars.map(function (v, j) { return '<td><input type="text" data-c="' + i + ":" + j + '" spellcheck="false" autocapitalize="off" style="width:5.5rem;font-family:var(--mono,monospace)"></td>'; }).join("") + "</tr>"; }).join("") + "</tbody></table><div class=\"tiny muted\">Values AFTER each pass through the loop.</div></div>";
    return "";
  }
  function gradeTrace(t, el) {
    var q = function (s) { return el.querySelector(s); };
    if (t.kind === "out") {
      var got = q("#trOut").value, ok = normOut(got) === normOut(t.ans);
      return {ok: ok, score: ok ? 1 : 0, ans: got, show: ok ? "" : '<div class="gx-cmp"><div><div class="tiny muted">Real output</div><pre>' + esc(t.ans) + '</pre></div><div><div class="tiny muted">Your answer</div><pre>' + esc(got) + "</pre></div></div>"};
    }
    if (t.kind === "val") {
      var v = q("#trVal").value, r = gradeVal(t.ans, v);
      return {ok: r.ok, part: r.part, msg: r.msg, score: r.ok ? 1 : r.part ? 0.5 : 0, ans: v, show: r.ok ? "" : '<div class="small">Real value: <code>' + esc(t.ans) + "</code></div>"};
    }
    if (t.kind === "intent") {
      var w = (el.querySelector('input[name="trW"]:checked') || {}).value, vv = q("#trVal").value, rv = gradeVal(t.ans, vv), wok = (w === "yes") === t.works;
      var sc = (wok ? 0.5 : 0) + (rv.ok ? 0.5 : rv.part ? 0.25 : 0);
      return {ok: wok && rv.ok, part: sc > 0 && sc < 1, score: sc, ans: {works: w, val: vv}, msg: !wok ? (t.works ? "The code is actually correct." : "The code does NOT do what it should.") : "",
        show: '<div class="small">It returns <code>' + esc(t.ans) + "</code>; the intended result is <code>" + esc(t.intended) + "</code> → " + (t.works ? "correct." : "it has a bug.") + "</div>"};
    }
    if (t.kind === "err") {
      var c = q("#trErr").value, ln = q("#trLine").value.trim(), cok = c === t.ans, lok = t.line == null ? true : +ln === t.line;
      return {ok: cok && lok, part: cok && !lok, score: cok ? (lok ? 1 : 0.5) : 0, ans: {err: c, line: ln}, msg: cok && !lok ? "Right error, wrong line." : "",
        show: '<div class="small">Real result: <strong>' + esc(t.ans) + "</strong>" + (t.line ? " on line " + t.line : "") + (t.out ? '</div><div class="tiny muted">Printed before that:</div><pre class="code tiny-code">' + esc(t.out) + "</pre>" : "</div>")};
    }
    if (t.kind === "table") {
      var n = 0, okc = 0, ans = [];
      t.rows.forEach(function (r, i) { ans.push([]); r.forEach(function (cell, j) { var inp = el.querySelector('[data-c="' + i + ":" + j + '"]'), g = gradeVal(cell, inp.value); ans[i].push(inp.value); n++; if (g.ok) okc++; inp.classList.add(g.ok ? "ok" : "no"); inp.closest("td").classList.add(g.ok ? "ok" : "no"); }); });
      return {ok: okc === n, part: okc > 0 && okc < n, score: okc / n, ans: ans, msg: okc + " of " + n + " cells right.",
        show: '<table class="tbl trace-tbl"><thead><tr><th>Pass</th>' + t.vars.map(function (v) { return "<th>" + esc(v) + "</th>"; }).join("") + "</tr></thead><tbody>" + t.rows.map(function (r, i) { return "<tr><td>" + (i + 1) + "</td>" + r.map(function (c) { return "<td><code>" + esc(c) + "</code></td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>"};
    }
    return {ok: false, score: 0, ans: null, show: ""};
  }

  /* ---------------------------------------------------------------- 3b. Handwritten programming */
  var RUBRIC = {
    code: ["The def / class / method header matches exactly (name, parameters, self).", "I used the right data: correct row indexes, attributes or reference-sheet functions.", "The loop and if-conditions do exactly what the task asks (including edge cases).",
      "I return / print / save exactly what is asked (return vs print, the right value).", "My indentation is consistent and every block is clearly inside the right statement.", "No syntax slips: colons, brackets, quotes, == vs =, lowercase status values."],
    line: ["My single line does exactly what the task asks.", "Correct names, indexes and brackets.", "No syntax slips (colon, quotes, == vs =)."],
    debug: ["I found the line with the bug.", "My fix changes only what is wrong.", "The fixed code now handles the examples and edge cases."],
    script: ["The statements are in the right order (create → approve → log in → act).", "Constructors and methods are called with the right arguments, exactly as on the reference sheet.", "Status rules respected (pending items/accounts can't be used yet).", "I can say what each statement prints."]
  };
  function rubricFor(x) { return RUBRIC[x.kind] || RUBRIC.code; }
  function paperScore(a) {
    if (a.mode === "exam" && !a.strokes && !(a.tr || []).length && !a.rub) return {v: 0, src: "blank page"};
    var ex = (a.tr || []).filter(function (t) { return t.exact; })[0];
    if (ex) return {v: ex.tot ? ex.p / ex.tot : 0, src: "exact transcription, tests run"};
    if (a.aig && a.aig.st !== "needs_review") return {v: a.aig.max ? a.aig.pts / a.aig.max : 0, src: "AI review (imported)"};
    if (a.rub) return {v: a.rub.filter(Boolean).length / a.rub.length, src: "self-assessed rubric"};
    return {v: null, src: "not assessed yet"};
  }
  P.paperScore = paperScore;
  /* worksheet (default) or blank pages */
  function wantSheet() { return st().settings.paperMode !== "blank"; }
  function modeSwitch(isSheet, href) { return '<span class="seg" role="group" aria-label="Paper"><a href="' + href + '&m=sheet"' + (isSheet ? ' class="on" aria-current="true"' : "") + '>Worksheet</a><a href="' + href + '&m=blank"' + (isSheet ? "" : ' class="on" aria-current="true"') + ">Blank pages</a></span>"; }
  function pickPaper() { // the next question that was not written by hand yet
    var g = st(), tried = {}; g.paper.forEach(function (a) { tried[a.ex] = 1; });
    var L = G.bank.filter(function (x) { return x.t !== "review" && x.kind !== "line" && x.lv >= 3; });
    return (L.filter(function (x) { return !tried[x.id]; }).sort(function (a, b) { return (G.rec(a.id) ? 1 : 0) - (G.rec(b.id) ? 1 : 0) || b.lv - a.lv || (a.id < b.id ? -1 : 1); })[0] || L[0]).id;
  }
  function paperList(el) {
    var g = st(), rv = G.bank.filter(function (x) { return x.t === "review"; });
    var best = {}; g.paper.forEach(function (a) { var s = paperScore(a).v; if (s != null && (best[a.ex] == null || s > best[a.ex])) best[a.ex] = s; });
    var tried = {}; g.paper.forEach(function (a) { tried[a.ex] = (tried[a.ex] || 0) + 1; });
    var doneRv = rv.filter(function (x) { return best[x.id] >= 0.8; }).length;
    var open = F.PG.open();
    var h = UI().header("paper") + P.sessBar("paper") +
      '<div class="card"><h2>Handwritten programming</h2><p class="small">Each question is a printed worksheet: write on it with the Pencil, like in the real exam. You can switch to blank pages. While you write there is <strong>no</strong> running, syntax checking, autocomplete, auto-indent, hints or solutions. After you submit, your handwriting is locked and saved separately; then you compare it with the verified solution, transcribe and run it, or export it for AI review. Handwriting is <strong>not</strong> recognised automatically.</p>' +
      '<div class="row"><a class="btn primary" href="#/prog?v=paper&ex=' + pickPaper() + '">Next unfamiliar question →</a><a class="btn" href="#/prog?v=paper&ex=' + (rv.filter(function (x) { return !tried[x.id]; })[0] || rv[0]).id + '">Next professor\'s review question</a><a class="btn" href="#/prog?v=pexam">Paper mock finals</a></div></div>';
    if (g.paper.length) h += '<div class="card"><h2>AI grading</h2><p class="small">' + (open.length ? open.length + " written answer" + (open.length > 1 ? "s are" : " is") + " not graded yet. Export them as one PDF, give it to an AI, then import the grading." : "Every written answer has a grade.") + '</p><div class="row">' + (open.length ? '<button class="btn" data-a="oexp">Export for AI grading (' + Math.min(open.length, 30) + ")</button>" : "") + '<button class="btn" data-a="oimp">Import AI grading</button></div></div>';
    h += '<div class="card"><div class="card-h"><h2>Professor\'s review — all 22, handwritten</h2><span class="tiny muted">' + doneRv + '/22 with ≥ 80% (exact transcription passing tests, AI review or self-check)</span></div>' + F.ui.bar(doneRv / 22) +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Question</th><th>Handwritten attempts</th><th>Best</th><th></th></tr></thead><tbody>' + rv.map(function (x) {
        return "<tr><td>" + esc(x.rq) + "</td><td>" + esc(x.title) + "</td><td>" + (tried[x.id] || 0) + "</td><td>" + (best[x.id] != null ? pct(best[x.id]) : "—") + '</td><td><a class="btn sm" href="#/prog?v=paper&ex=' + x.id + '">' + (tried[x.id] ? "Again" : "Write") + "</a></td></tr>";
      }).join("") + "</tbody></table></div></div>";
    var mine = g.paper.slice().reverse().slice(0, 25);
    h += '<div class="card"><h2>My handwritten answers</h2>' + (mine.length ? '<div class="thumbs">' + mine.map(function (a) { var x = G.byId(a.ex), sc = paperScore(a); return x ? '<a class="thumb" style="color:inherit;text-decoration:none" href="#/prog?v=paper&att=' + a.id + '"><div data-th="' + esc(a.ink) + '" style="height:120px;display:flex;align-items:center;justify-content:center" class="tiny muted">…</div><div class="tiny"><strong>' + esc(x.title).slice(0, 38) + '</strong></div><div class="tiny muted">' + (a.exam ? "paper final · " : "") + new Date(a.ts).toLocaleDateString() + " · " + (sc.v == null ? "not assessed" : pct(sc.v)) + "</div></a>" : ""; }).join("") + "</div>" : '<p class="small muted">None yet.</p>') + "</div>";
    el.innerHTML = h;
    var ox = el.querySelector('[data-a="oexp"]'); if (ox) ox.onclick = function () { F.PG.export(open.slice(-30), {title: "Handwritten answers, not graded yet"}); };
    var oi = el.querySelector('[data-a="oimp"]'); if (oi) oi.onclick = function () { F.PG.dialog(); };
    el.querySelectorAll("[data-th]").forEach(function (d) { F.Ink.thumb(d.getAttribute("data-th"), 170).then(function (t) { d.innerHTML = t ? '<img alt="handwriting preview" src="' + t.url + '">' : "no handwriting saved"; }, function () { d.textContent = "storage unavailable"; }); });
  }
  function qPanel(x, o) {
    o = o || {};
    // everything the question relies on comes right after the task: the code to change or complete, existing code, data, file contents
    var start = x.kind === "line" ? x.template : x.starter, L = start ? [{t: x.kind === "debug" ? "Code to correct" : "Code given with the question (copy what you need onto your paper)", c: start}] : [];
    return '<div class="pw-card gx-prob">' + UI().probHtml(x, {exam: true, mode: "endless", paper: true, given: UI().givenHtml(L.concat(F.Sheet.context(x)))}) + "</div>";
  }
  var CODE_PAPER = {type: "code", guides: true, margin: true};
  P.paper = function (el, q, fns) {
    if (q.att) return paperReview(el, q, fns);
    var g = st(), foc = q.mode === "focus";
    if (!q.ex || !G.byId(q.ex)) {
      if (!foc && !q.next) return paperList(el);
      if (G.sessFull("paper")) { F.go("#/prog?v=sessdone&kind=paper"); return; }
      q = Object.assign({}, q, {ex: foc ? G.nextFocus("paper") : pickPaper()}); history.replaceState(null, "", "#/prog?v=paper" + (foc ? "&mode=focus" : "") + "&ex=" + encodeURIComponent(q.ex));
    }
    var x = G.byId(q.ex), gone = false, ids = {sheet: "pg:" + x.id + ":sheet", blank: "pg:" + x.id + ":draft"}; fns.push(function () { gone = true; });
    if (q.m === "sheet" || q.m === "blank") { if (g.settings.paperMode !== q.m) { g.settings.paperMode = q.m; save(); } }
    el.innerHTML = UI().header("paper") + '<p class="small muted">Opening your page…</p>';
    function count(id) { return F.Ink.load(id).then(F.Ink.strokeCount, function () { return 0; }); }
    return Promise.all([count(ids.sheet), count(ids.blank)]).then(function (n) {
      if (gone) return;
      // unfinished writing always opens first, on the kind of page it was written on
      var sheet = q.m ? q.m === "sheet" : n[0] && n[1] ? wantSheet() : n[1] ? false : n[0] ? true : wantSheet(); open(sheet, sheet ? n[1] : n[0]);
    });
    function open(sheet, otherN) {
      var docId = sheet ? ids.sheet : ids.blank, href = "#/prog?v=paper" + (foc ? "&mode=focus" : "") + "&ex=" + encodeURIComponent(x.id);
      var top = UI().header("paper") + (G.sess("paper") ? P.sessBar("paper") : "") + '<div class="sess-bar no-print"><a href="#/prog?v=paper">← Handwritten</a> · ' + esc(x.title) + '<span class="gx-sp"></span>' + modeSwitch(sheet, href) + refButton() + '<button class="btn primary sm" data-a="psub">Submit handwritten answer</button></div>' +
        (otherN ? '<div class="notice info small no-print">You also have unfinished writing for this question on ' + (sheet ? "blank pages" : "the worksheet") + '. <a href="' + href + "&m=" + (sheet ? "blank" : "sheet") + '">Open it</a></div>' : "");
      var meta = {subject: "prog", ex: x.id}, ws = sheet ? F.Sheet.build(x) : null;
      var sh = F.PW.mount(el, {top: top, sheet: ws, qHtml: sheet ? "" : qPanel(x) + '<div class="notice small">While writing: no running, checking, autocomplete or hints. The reference sheet is allowed.</div>', docId: docId, paper: CODE_PAPER, meta: meta, fileName: "handwritten-" + x.id, exportTitle: x.title, exportText: F.gymBrief ? F.gymBrief.text(x) : "", label: x.title, fsHtml: refButton()});
      fns.push(function () { sh.destroy(); });
      wireRef(el, x.struct); UI().wirePill(el, fns);
      el.querySelector('[data-a="psub"]').onclick = function () {
        sh.ink.flush().catch(function () {}).then(function () {
          var d = sh.ink.doc(), n = F.Ink.strokeCount(d), wid = (d && d.ws || {}).id;
          F.ui.confirm((n ? "" : "Your page is empty. ") + "Submit this handwritten answer? It will be locked and saved as your original; after that you can compare, transcribe or export it.", function () {
            var inkId = "pg:" + x.id + ":" + U.uid("a");
            (n ? Promise.resolve() : F.DB.put("ink", d)).then(function () { return F.Ink.copy(docId, inkId, {locked: true, lockedAt: Date.now(), meta: Object.assign({subject: "prog", ex: x.id, kind: "submitted"}, wid ? {ws: wid} : {})}); }).then(function () {
              var a = {id: U.uid("pa"), ex: x.id, ts: Date.now(), dev: F.S.deviceId, ink: inkId, mode: "practice", tr: [], rub: null, strokes: n}; if (wid) a.ws = wid;
              g.paper.push(a); G.sessMark("paper", x.id, "submitted", false); F.store.save();
              return F.DB.put("ink", F.Ink.blank(docId, meta, CODE_PAPER, ws)).then(function () { F.go("#/prog?v=paper&att=" + a.id); });
            }).catch(function (e) { F.ui.toast("Could not save your handwriting: " + e.message + " — nothing was submitted; your page is unchanged.", "bad"); });
          });
        });
      };
    }
  };
  function paperReview(el, q, fns) {
    var g = st(), a = g.paper.filter(function (p) { return p.id === q.att; })[0], x = a && G.byId(a.ex);
    if (!x) { el.innerHTML = UI().header("paper") + '<div class="card">Answer not found.</div>'; return; }
    var tab = q.tab || "compare", rub = rubricFor(x), sc = paperScore(a);
    var exam = a.exam ? g.pexams.filter(function (e) { return e.id === a.exam; })[0] : null;
    var back = exam ? '<a href="#/prog?v=pexam&report=' + exam.id + '">← Paper final results</a>' : '<a href="#/prog?v=paper">← Handwritten</a>';
    var ps = !exam && G.sess("paper"), pm = ps && ps.mode === "focus" ? "&mode=focus" : "&next=1", go = !ps ? "" : G.sessFull("paper") ? '<a class="btn primary sm" href="#/prog?v=sessdone&kind=paper">Finish session →</a>' : '<a class="btn primary sm" href="#/prog?v=paper' + pm + '">Next question →</a>';
    var qh = '<div class="pw-card"><div class="row between"><span>' + back + "</span>" + go + "</div>" + '<h2 style="margin:.3rem 0">' + esc(x.title) + '</h2><div class="tiny muted">Submitted ' + new Date(a.ts).toLocaleString() + ' · your handwriting on the right is locked (original kept). Score: <strong>' + (sc.v == null ? "not assessed yet" : pct(sc.v)) + "</strong> <span class=\"tiny\">(" + esc(sc.src) + ")</span></div>" +
      '<div class="tabs" role="tablist" style="margin-top:.5rem">' + [["compare", "A · Compare with solution"], ["run", "B · Transcribe & run"], ["ai", "C · AI grading"]].map(function (t) { return '<a role="tab" class="tab' + (t[0] === tab ? " on" : "") + '" href="#/prog?v=paper&att=' + a.id + "&tab=" + t[0] + '">' + t[1] + "</a>"; }).join("") + "</div></div>";
    if (tab === "compare") {
      qh += (a.aig ? '<div class="pw-card">' + F.PG.box(a) + "</div>" : "") + (a.ws ? "" : qPanel(x)) + '<div class="pw-card"><h3>Verified solution</h3><pre class="code">' + F.hl(UI().solCode(x)) + '</pre><div class="small">' + md(x.why) + "</div>" +
        '<div class="rubric clarify"><div><strong>Self-check your handwritten code</strong> <span class="gtag self">self-assessed</span></div>' + rub.map(function (r, i) { return '<label><input type="checkbox" data-r="' + i + '"' + (a.rub && a.rub[i] ? " checked" : "") + "> " + esc(r) + "</label>"; }).join("") +
        '<button class="btn sm" data-a="rsave">Save self-check</button> <span class="tiny muted" data-rst></span></div></div>';
    } else if (tab === "run") {
      qh += '<div class="pw-card"><h3>Transcribe and run</h3><p class="small">Type your handwritten code below <strong>exactly as written</strong> (keep your mistakes) — that copy measures your paper accuracy. If you fix something while typing, choose “corrected”. Plain text box: no highlighting, no auto-indent, no autocomplete.</p>' +
        '<textarea class="tr-box" rows="14" spellcheck="false" autocapitalize="off" autocorrect="off" style="width:100%;font-family:var(--mono,monospace);tab-size:4"></textarea>' +
        '<div class="row"><label><input type="radio" name="trx" value="exact" checked> Exact copy of my handwriting</label><label><input type="radio" name="trx" value="fixed"> Corrected version</label><button class="btn primary" data-a="trun">Run the tests</button></div><div class="tr-out"></div>' +
        ((a.tr || []).length ? '<h4>Saved transcriptions</h4><table class="tbl"><tbody>' + a.tr.map(function (t) { return "<tr><td>" + (t.exact ? "exact copy" : "corrected") + "</td><td>" + new Date(t.ts).toLocaleString() + "</td><td>" + t.p + "/" + t.tot + " tests</td></tr>"; }).join("") + "</tbody></table>" : "") + "</div>";
    } else {
      qh += '<div class="pw-card"><h3>AI grading</h3><p class="small">Creates one PDF with the question, your handwriting on it and a grading request. The solution is <strong>not</strong> included. Give it to any AI assistant, then import the JSON it returns. Finals HQ itself sends nothing anywhere and does not read your handwriting.</p><div class="row"><button class="btn' + (a.aig ? "" : " primary") + '" data-a="aiexp">Export this answer (PDF)</button><button class="btn" data-a="aiimp">Import AI grading</button></div>' + F.PG.box(a) +
        '<label class="small" style="display:block;margin-top:.6rem"><input type="checkbox" data-a="aimark"' + (a.ai ? " checked" : "") + '> I got AI feedback on this answer (for your own tracking)</label></div>';
    }
    var sh = F.PW.mount(el, {top: UI().header("paper"), qHtml: qh, docId: a.ink, doc: a.ink ? null : F.Ink.blank("none", {}, CODE_PAPER, exam && exam.sheet ? F.Sheet.build(x) : null), readOnly: true, fileName: "handwritten-" + x.id});
    fns.push(function () { sh.destroy(); });
    var root = sh.q;
    var rs = root.querySelector('[data-a="rsave"]');
    if (rs) rs.onclick = function () { var arr = []; root.querySelectorAll("[data-r]").forEach(function (c) { arr[+c.getAttribute("data-r")] = c.checked; }); a.rub = arr; a.rubTs = Date.now(); F.store.save(); root.querySelector("[data-rst]").textContent = "Saved: " + arr.filter(Boolean).length + "/" + arr.length; };
    var tr = root.querySelector('[data-a="trun"]');
    if (tr) tr.onclick = function () {
      var code = root.querySelector(".tr-box").value, exact = root.querySelector('input[name="trx"]:checked').value === "exact", out = root.querySelector(".tr-out");
      if (!code.trim()) { F.ui.toast("Type your code first."); return; }
      if (exact && (a.tr || []).some(function (t) { return t.exact; })) { F.ui.toast("You already saved an exact copy — this one will be stored as an additional transcription; the first exact copy still counts."); }
      tr.disabled = true; out.innerHTML = '<div class="gx-loading">' + UI().loadText(PY.status(), "Running the tests…") + "</div>";
      PY.json("tests", {code: UI().codeOf(x, code), ex: x, which: "all"}).then(function (t) {
        a.tr = a.tr || []; a.tr.push({ts: Date.now(), code: code, exact: exact, p: t.passed, tot: t.total, pass: t.total > 0 && t.passed === t.total}); F.store.save();
        out.innerHTML = UI().testsHtml(t, x, "all", null) + '<p class="tiny muted">Saved as ' + (exact ? "an exact transcription" : "a corrected version") + ". Your original handwriting is unchanged.</p>";
      }).catch(function (e) { out.innerHTML = '<div class="notice bad small">Could not run (' + esc(e.message || e) + "). Nothing was saved.</div>"; }).then(function () { tr.disabled = false; });
    };
    var ai = root.querySelector('[data-a="aiexp"]');
    if (ai) ai.onclick = function () { F.PG.export([a], {title: x.title}); };
    var im = root.querySelector('[data-a="aiimp"]'); if (im) im.onclick = function () { F.PG.dialog(); };
    var am = root.querySelector('[data-a="aimark"]'); if (am) am.onchange = function () { a.ai = am.checked; F.store.save(); };
  }

  /* ---------------------------------------------------------------- 4. Paper mock finals */
  function exDef(id) { return G.EXAMS.filter(function (e) { return e.id === id; })[0]; }
  function linkActive() { var g = st(); if (g.activePaper) { var i = g.pexams.map(function (e) { return e.id; }).indexOf(g.activePaper.id); if (i < 0) g.pexams.push(g.activePaper); else if (g.pexams[i] !== g.activePaper) g.pexams[i] = g.activePaper; } }
  function pexScore(e) {
    var g = st(), n = 0, sum = 0, pending = 0;
    (e.atts || []).forEach(function (id) { var a = g.paper.filter(function (p) { return p.id === id; })[0]; if (!a) return; n++; var s = paperScore(a); if (s.v == null) pending++; else sum += s.v; });
    return {score: n > pending ? sum / (n - pending) : null, pending: pending, n: n};
  }
  P.pexScore = pexScore;
  P.pexam = function (el, q, fns) {
    var g = st(); linkActive();
    if (q.print) return printExam(el, q.print);
    if (q.report) return pexReport(el, q.report);
    var ae = g.activePaper;
    if (!ae) return pexSetup(el, q);
    var d = exDef(ae.set), i = Math.max(0, Math.min(d.qs.length - 1, q.i != null ? +q.i : ae.cur || 0)); ae.cur = i; save();
    var x = G.byId(d.qs[i]);
    // an exam keeps the kind of page it was started with
    var nav = (i > 0 ? '<a class="btn sm" href="#/prog?v=pexam&i=' + (i - 1) + '">◀ Previous</a>' : "") + (i < d.qs.length - 1 ? '<a class="btn sm primary" href="#/prog?v=pexam&i=' + (i + 1) + '">Next ▶</a>' : "");
    var top = UI().header("pexam") + '<div class="sess-bar wb-exam-bar no-print"><strong>' + esc(d.title) + " (paper)</strong> · Question " + (i + 1) + " of " + d.qs.length + ' · <span id="pxClock"></span><div class="qnav">' +
      d.qs.map(function (id, k) { return '<a href="#/prog?v=pexam&i=' + k + '" class="' + (k === i ? "on " : "") + (ae.touched && ae.touched[id] ? "done" : "") + '" aria-label="Question ' + (k + 1) + '">' + (k + 1) + "</a>"; }).join("") + "</div>" + (ae.sheet ? nav : "") + refButton() + '<button class="btn sm danger" data-a="pxsub">Submit exam</button></div>';
    var sh = F.PW.mount(el, {top: top, sheet: ae.sheet ? F.Sheet.build(x, {n: i + 1, of: d.qs.length, head: d.title + " (paper)"}) : null, fsHtml: nav + refButton(), qHtml: ae.sheet ? "" : qPanel(x) + '<div class="notice small">Paper exam: no running, checking, autocomplete, hints or solutions until you submit. The reference sheet is allowed. Everything saves automatically.</div>' +
      '<div class="row">' + (i > 0 ? '<a class="btn" href="#/prog?v=pexam&i=' + (i - 1) + '">◀ Previous</a>' : "") + (i < d.qs.length - 1 ? '<a class="btn primary" href="#/prog?v=pexam&i=' + (i + 1) + '">Next ▶</a>' : "") + "</div>",
      docId: "pe:" + ae.id + ":" + x.id, paper: CODE_PAPER, meta: {subject: "prog", ex: x.id, exam: ae.id}, fileName: "paper-final-" + x.id, label: x.title});
    fns.push(function () { sh.destroy(); });
    wireRef(el, x.struct);
    var mark = setInterval(function () { if (sh.ink.strokes && sh.ink.strokes() > 0) { ae.touched = ae.touched || {}; if (!ae.touched[x.id]) { ae.touched[x.id] = Date.now(); save(); var a = el.querySelector('.qnav a[aria-label="Question ' + (i + 1) + '"]'); if (a) a.classList.add("done"); } } }, 2000);
    fns.push(function () { clearInterval(mark); });
    function blockKeys(e) { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); } }
    document.addEventListener("keydown", blockKeys, true); fns.push(function () { document.removeEventListener("keydown", blockKeys, true); });
    el.querySelector('[data-a="pxsub"]').onclick = function () { F.ui.confirm("Submit the paper final? All your handwriting will be locked and you'll see the review. This can't be undone.", function () { sh.ink.flush().catch(function () {}).then(finish); }); };
    var clk = el.querySelector("#pxClock");
    function tick() {
      if (!clk.isConnected) { clearInterval(iv); return; }
      var el2 = Math.floor((Date.now() - ae.start) / 1000);
      if (ae.min) { var left = ae.min * 60 - el2; if (left <= 0) { clearInterval(iv); F.ui.toast("Time is up — submitting.", "bad"); sh.ink.flush().catch(function () {}).then(finish); return; } clk.textContent = "⏱ " + Math.floor(left / 60) + ":" + U.pad(left % 60) + " left"; clk.className = left < 300 ? "bad" : ""; }
      else clk.textContent = "⏱ " + Math.floor(el2 / 60) + ":" + U.pad(el2 % 60);
    }
    var iv = setInterval(tick, 1000); tick(); fns.push(function () { clearInterval(iv); });
    function finish() {
      if (ae.done) return;
      var ids = d.qs;
      Promise.all(ids.map(function (id) { var dId = "pe:" + ae.id + ":" + id; return F.Ink.load(dId).then(function (doc) { return doc ? F.Ink.lock(dId).then(function () { return {id: id, ink: dId, n: F.Ink.strokeCount(doc), ws: (doc.ws || {}).id}; }) : {id: id, ink: null, n: 0}; }); }))
        .then(function (rs) {
          ae.atts = rs.map(function (r) { var a = {id: "pa-" + ae.id + "-" + r.id, ex: r.id, ts: Date.now(), dev: F.S.deviceId, ink: r.ink, mode: "exam", exam: ae.id, tr: [], rub: null, strokes: r.n}; if (r.ws) a.ws = r.ws; if (!g.paper.some(function (p) { return p.id === a.id; })) g.paper.push(a); return a.id; });
          ae.done = true; ae.end = Date.now(); g.activePaper = null; F.store.save();
          F.go("#/prog?v=pexam&report=" + ae.id);
        }, function (e) { F.ui.toast("Could not lock your handwriting: " + e.message + ". The exam is still open — try again.", "bad"); });
    }
  };
  function pexSetup(el, q) {
    var g = st(), sel = q.pick || "pf1";
    var past = g.pexams.filter(function (e) { return e.done; }).slice().reverse();
    el.innerHTML = UI().header("pexam") + '<div class="card"><h2>Paper mock finals</h2><p class="small">Handwritten, timed, like your real exam. Allowed: the official reference sheet. Not available until you submit: running code, syntax checking, autocomplete, hints, solutions and feedback — other practice pages are locked while the exam runs. After submitting, export the whole exam as one PDF for AI grading, or review each answer yourself.</p>' +
      '<div class="notice warn small">Not confirmed by your professor: the real exam length. Set the timer to match it.</div>' +
      '<div class="ex-pick">' + G.EXAMS.map(function (e) { return '<label class="ex-opt"><input type="radio" name="pex" value="' + e.id + '"' + (e.id === sel ? " checked" : "") + "><span><strong>" + esc(e.title) + '</strong><span class="tiny muted">' + e.qs.length + " questions · " + e.qs.map(function (id) { return esc(G.byId(id).title); }).join(" · ") + "</span></span></label>"; }).join("") + "</div>" +
      '<div class="row"><label class="small">Timer (minutes, 0 = none) <input id="pxMin" type="text" inputmode="numeric" style="width:5rem" value="' + (g.settings.examMin || 60) + '"></label><button class="btn primary big" data-a="pxstart">Start paper final</button><button type="button" class="btn" id="pxPrint">Blank PDF to print</button></div><fieldset class="row small" style="border:0;padding:0;margin:.6rem 0 0"><legend class="sr-only">Pages</legend><label><input type="radio" name="pxm" value="sheet"' + (wantSheet() ? " checked" : "") + '> Printed worksheets (question on the page)</label><label><input type="radio" name="pxm" value="blank"' + (wantSheet() ? "" : " checked") + '> Blank pages (question beside them)</label></fieldset></div>' +
      '<div class="card"><h2>Past paper finals</h2>' + (past.length ? '<table class="tbl"><tbody>' + past.map(function (e) { var s = pexScore(e); return "<tr><td>" + esc(exDef(e.set).title) + "</td><td>" + new Date(e.end).toLocaleDateString() + "</td><td>" + pct(s.score) + (s.pending ? ' <span class="tiny muted">(' + s.pending + " not assessed)</span>" : "") + '</td><td><a href="#/prog?v=pexam&report=' + e.id + '">Review</a></td></tr>'; }).join("") + "</tbody></table>" : '<p class="small muted">None yet.</p>') + "</div>";
    el.querySelector("#pxPrint").onclick = function () { blankExam(el.querySelector('input[name="pex"]:checked').value); };
    el.querySelector('[data-a="pxstart"]').onclick = function () {
      var set = el.querySelector('input[name="pex"]:checked').value, min = Math.max(0, Math.round(+el.querySelector("#pxMin").value || 0));
      g.settings.examMin = min; g.activePaper = {id: U.uid("px"), set: set, start: Date.now(), min: min, cur: 0, dev: F.S.deviceId, done: false, touched: {}}; if (el.querySelector('input[name="pxm"]:checked').value === "sheet") g.activePaper.sheet = 1;
      g.pexams.push(g.activePaper); F.store.save(); F.go("#/prog?v=pexam&i=0");
    };
  }
  function pexReport(el, id) {
    var g = st(), e = g.pexams.filter(function (x) { return x.id === id; })[0];
    if (!e) { el.innerHTML = UI().header("pexam") + '<div class="card">Exam not found.</div>'; return; }
    var s = pexScore(e), d = exDef(e.set);
    var rows = (e.atts || []).map(function (aid, k) { var a = g.paper.filter(function (p) { return p.id === aid; })[0]; if (!a) return ""; var x = G.byId(a.ex), sc = paperScore(a); return "<tr><td>" + (k + 1) + "</td><td>" + esc(x.title) + "</td><td>" + (a.strokes ? "written" : '<span class="bad">blank</span>') + "</td><td>" + (sc.v == null ? '<span class="tiny muted">not assessed</span>' : pct(sc.v) + ' <span class="tiny muted">' + esc(sc.src) + "</span>") + '</td><td><a class="btn sm" href="#/prog?v=paper&att=' + a.id + '">Review</a></td></tr>'; }).join("");
    el.innerHTML = UI().header("pexam") + '<div class="card"><h2>' + esc(d.title) + ' — paper final results</h2><div class="gym-kpis">' + UI().kpi(s.score == null ? "—" : pct(s.score), s.pending ? "score of the " + (s.n - s.pending) + " assessed answers" : "score") + UI().kpi(s.pending, "answers not assessed yet") + UI().kpi(Math.round((e.end - e.start) / 6e4) + " min", "time" + (e.min ? " of " + e.min : "")) + "</div>" +
      '<p class="small">Each answer is scored by your exact transcription (tests run) when you have one, otherwise by an imported AI grading, otherwise by your self-check. Nothing is marked correct automatically from handwriting.</p>' +
      '<table class="tbl"><thead><tr><th>#</th><th>Question</th><th>Page</th><th>Score</th><th></th></tr></thead><tbody>' + rows + "</tbody></table>" +
      '<div class="row"><button class="btn' + (s.pending ? " primary" : "") + '" data-a="pxpdf">Export the whole exam for AI grading (one PDF)</button><button class="btn" data-a="pximp">Import AI grading</button><a class="btn" href="#/prog?v=pexam">Paper finals</a></div></div>';
    el.querySelector('[data-a="pxpdf"]').onclick = function () {
      F.PG.export((e.atts || []).map(function (aid) { return g.paper.filter(function (p) { return p.id === aid; })[0]; }).filter(Boolean), {id: e.id, title: d.title + " (paper)", sheet: e.sheet});
    };
    el.querySelector('[data-a="pximp"]').onclick = function () { F.PG.dialog(); };
  }
  function blankExam(set) {
    var d = exDef(set) || G.EXAMS[0];
    return F.Sheet.blankPDF(d.qs.map(G.byId), d.title + " (paper)").then(function (u8) { return F.Ink.deliver(new Blob([u8], {type: "application/pdf"}), "worksheet-" + d.id + ".pdf"); }).catch(function (e) { F.ui.toast("The PDF could not be made: " + e.message, "bad"); });
  }
  function printExam(el, set) { // old links to the printable version
    var d = exDef(set) || G.EXAMS[0];
    el.innerHTML = UI().header("pexam") + '<div class="card"><h2>' + esc(d.title) + ' — to print</h2><p class="small">A PDF with all ' + d.qs.length + ' questions, the given code and space to write. No solutions.</p><div class="row"><button class="btn primary" data-a="bl">Create the PDF</button><a class="btn" href="#/prog?v=pexam">Back</a></div></div>';
    el.querySelector('[data-a="bl"]').onclick = function () { blankExam(d.id); };
  }

  /* ---------------------------------------------------------------- readiness (four separate measures) */
  P.ready = function (el) {
    var g = st(), s = G.summary();
    var faFirst = {}; g.fa.forEach(function (a) { if (!faFirst[a.ex]) faFirst[a.ex] = a; });
    var faList = Object.keys(faFirst).map(function (k) { return faFirst[k]; }), faOk = faList.filter(function (a) { return a.pass; }).length;
    var trFirst = {}; g.trace.forEach(function (a) { if (!trFirst[a.t]) trFirst[a.t] = a; });
    var trList = Object.keys(trFirst).map(function (k) { return trFirst[k]; }), trOk = trList.reduce(function (n, a) { return n + (a.score || 0); }, 0);
    var pp = g.paper.filter(function (a) { return a.mode === "practice"; }), ppS = pp.map(paperScore).filter(function (x) { return x.v != null; });
    var exactT = []; g.paper.forEach(function (a) { var e = (a.tr || []).filter(function (t) { return t.exact; })[0]; if (e) exactT.push(e); });
    var rv = G.bank.filter(function (x) { return x.t === "review"; }), best = {}; g.paper.forEach(function (a) { var v = paperScore(a).v; if (v != null && (best[a.ex] == null || v > best[a.ex])) best[a.ex] = v; });
    var rvHand = rv.filter(function (x) { return best[x.id] >= 0.8; }).length;
    var px = g.pexams.filter(function (e) { return e.done; }).map(function (e) { return {e: e, s: pexScore(e)}; });
    function box(t, v, sub, src) { return '<div class="gk"><div class="tiny muted">' + esc(t) + '</div><div class="kpi">' + v + '</div><div class="src-l">' + esc(sub) + "</div>" + (src ? '<div class="tiny muted">' + esc(src) + "</div>" : "") + "</div>"; }
    var faAcc = faList.length ? faOk / faList.length : null, trAcc = trList.length ? trOk / trList.length : null, hwAcc = ppS.length ? ppS.reduce(function (n, x) { return n + x.v; }, 0) / ppS.length : null;
    var stage, why;
    if (s.solved < 25 || s.indepPct < 60) { stage = 1; why = "Build working code first: " + s.solved + " exercises solved, " + s.indepPct + "% without help (target: 25+ solved, 60%+ alone)."; }
    else if (faList.length < 10 || faAcc < 0.7) { stage = 2; why = "First-attempt accuracy: " + (faList.length ? pct(faAcc) + " over " + faList.length + " exercises" : "no data yet") + " (target 70%+ over 10+)."; }
    else if (trList.length < 20 || trAcc < 0.8 || pp.length < 10 || rvHand < 22) { stage = 3; why = "Mental execution " + (trList.length ? pct(trAcc) : "—") + " (target 80%+ on 20+), handwritten answers " + pp.length + " (target 10+), professor's review handwritten " + rvHand + "/22."; }
    else { stage = 4; why = "Ready for full paper finals — aim for ≥ 95%."; }
    var ST = [["Executable practice", "#/prog?v=code"], ["First-attempt coding", "#/prog?v=first"], ["Mental execution + handwriting", "#/prog?v=paper"], ["Paper mock finals", "#/prog?v=pexam"]];
    el.innerHTML = UI().header("ready") + '<div class="card"><h2>Programming readiness — your exam is on paper</h2><p class="small">Four separate measures, from real data only. A-level targets (preparation goals, not a grade prediction): all 22 review questions handwritten at ≥ 80%, and ≥ 95% on paper mock finals.</p>' +
      '<div class="ready-grid">' +
      box("1 · Executable coding", s.solved + " solved", s.indepPct + "% without help · review " + s.reviewDone + "/22 alone", "tests run automatically") +
      box("2 · First-attempt accuracy", pct(faAcc), faList.length + " first attempts · " + faOk + " passed", "first submission only, never overwritten") +
      box("3a · Mental execution", pct(trAcc), trList.length + " of " + TR.length + " tasks tried (first try)", "answers verified by running the code") +
      box("3b · Handwritten code", pct(hwAcc), pp.length + " handwritten answers · " + exactT.length + " exact transcriptions", "exact transcription, AI review or self-check") +
      box("Professor's review, handwritten", rvHand + "/22", "≥ 80% per question", "") +
      box("4 · Paper mock finals", px.length ? pct(px[px.length - 1].s.score) : "—", px.length + " taken" + (px.length && px[px.length - 1].s.pending ? " · " + px[px.length - 1].s.pending + " answers not assessed" : ""), "latest result") +
      "</div></div>" +
      '<div class="card"><h2>Recommended stage: ' + stage + " — " + esc(ST[stage - 1][0]) + '</h2><p class="small">' + esc(why) + '</p><div class="row">' + ST.map(function (x, k) { return '<a class="btn' + (k + 1 === stage ? " primary" : "") + '" href="' + x[1] + '">' + (k + 1) + ". " + esc(x[0]) + "</a>"; }).join("") + '</div><p class="tiny muted">You can choose any stage yourself.</p></div>';
  };
})();

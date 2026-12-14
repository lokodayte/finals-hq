/* Programming — Python Coding Gym (#/prog).
   v=home | code | review | exam | shell | stats | data ; mode=endless|weak|topic|review|debug|diag ; topic= ; ex=id
   Feedback here is produced by fixed rules in the grader (py/gym_harness.py) — it is not an AI tutor. */
(function () {
  var F = FHQ, U = F.u, G = F.G, PY = F.PY, GE = F.GE, R = F.gymRef;
  var MARK = "____";
  var MODES = {endless: "Endless practice", weak: "Weakness mode", topic: "Topic practice", review: "Professor's Review", debug: "Debugging", focus: "Focused Review — Files & OOP", diag: "Coding diagnostic"};
  var KIND = {line: "Write one line", code: "Write code", debug: "Fix the bug", script: "IDLE statements"};
  var SECTIONS = {1: "Hashing & passwords", 2: "Classes & inheritance", 3: "Marist Exchange methods (review's simplified rows)", 4: "IDLE shell statements (real baseline code)", 5: "Files"};
  var TABS = [["home", "My steps"], ["code", "Code"], ["review", "Professor's review"], ["paper", "Handwritten"], ["pexam", "Paper finals"], ["tools", "More"]], TSUB = {first: "tools", trace: "tools", exam: "tools", shell: "tools", ready: "tools", stats: "tools", data: "tools", sessdone: "home"};
  /* views that could run code, show hints or solutions — blocked while a paper final is in progress */
  var BLOCK_IN_PAPER = {code: 1, first: 1, trace: 1, paper: 1, review: 1, exam: 1, shell: 1, stats: 1, sessdone: 1};
  var GRADING = false, SH = {scn: "fresh", log: [], hist: [], hi: 0, gen: -1, more: false, insp: true, busy: false};

  function esc(s) { return U.esc(s); }
  function md(s) { return U.md(s || ""); }
  function c(s) { return "<code>" + esc(s) + "</code>"; }
  function st() { return G.st(); }
  function lineCode(x, line) { return x.template.split("\n").map(function (ln) { if (ln.trim() === MARK) return ln.slice(0, ln.length - ln.replace(/^\s+/, "").length) + String(line || "").trim(); return ln; }).join("\n"); }
  function starterRaw(x) { return x.kind === "line" ? "" : (x.starter || ""); }
  function codeOf(x, raw) { return x.kind === "line" ? lineCode(x, raw) : raw; }
  function solCode(x) { return x.kind === "line" ? lineCode(x, x.sol) : x.sol; }
  function hashFor(mode, topic, id) { return "#/prog?v=code&mode=" + mode + (topic ? "&topic=" + topic : "") + (id ? "&ex=" + encodeURIComponent(id) : ""); }
  function pyRepr(v) {
    if (v === null || v === undefined) return "None"; if (v === true) return "True"; if (v === false) return "False";
    if (typeof v === "string") return "'" + v.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n") + "'";
    if (Array.isArray(v)) return "[" + v.map(pyRepr).join(", ") + "]";
    if (typeof v === "object") return "{" + Object.keys(v).map(function (k) { return pyRepr(k) + ": " + pyRepr(v[k]); }).join(", ") + "}";
    return String(v);
  }
  function download(name, text) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], {type: "application/json"})); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  function setCleanup(fns) { F.cleanup = function () { fns.forEach(function (f) { try { f(); } catch (e) {} }); document.body.classList.remove("gym-focus"); }; }

  /* ---------------------------------------------------------------- page frame */
  function header(v) {
    var compact = v === "code" || v === "exam" || v === "shell" || v === "first" || v === "paper" || v === "pexam", h = "";
    if (compact) h += '<div class="gx-head"><h1 class="sr-only">Programming — Python Coding Gym</h1>';
    else h += '<div class="page-h"><div><h1>Programming — Python Coding Gym</h1><p class="muted small">Four steps to the paper final. You only need the marked one.</p></div><span class="py-pill" id="pyPill"></span></div>';
    var tabs = '<div class="tabs" role="tablist">' + TABS.map(function (t) { return '<a role="tab" class="tab' + (t[0] === (TSUB[v] || v) ? " on" : "") + '" aria-selected="' + (t[0] === (TSUB[v] || v)) + '" href="#/prog?v=' + t[0] + '">' + t[1] + "</a>"; }).join("") + "</div>";
    h = compact ? h + tabs + '<span class="py-pill" id="pyPill"></span></div>' : h + tabs;
    if (st().activeExam && v !== "exam") h += '<div class="notice info">An exam simulation is running and its timer keeps going. <a href="#/prog?v=exam">Return to the exam →</a></div>';
    if (st().activePaper && v !== "pexam") h += '<div class="notice warn">A paper final is in progress. <a href="#/prog?v=pexam">Return to the exam →</a></div>';
    return h;
  }
  function wirePill(el, fns) {
    var p = el.querySelector("#pyPill"); if (!p) return;
    function up(s) {
      p.className = "py-pill " + (s.state === "error" ? "err" : s.stage >= 4 ? "ok" : s.stage > 0 ? "load" : "");
      p.textContent = s.state === "error" ? "Python: error" : s.stage >= 4 ? (s.busy ? "Python: running…" : "Python ready") : s.stage > 0 ? "Python loading " + s.stage + "/4" : "Python loads when you run code";
      p.title = s.error || s.text || "";
    }
    up(PY.status()); fns.push(PY.on(up));
  }
  function loadText(s, what) {
    if (s.stage >= 4 || s.stage === 0 && s.state !== "loading") return '<span class="spin" aria-hidden="true"></span> ' + esc(what);
    return '<div><span class="spin" aria-hidden="true"></span> ' + esc(s.text || "Loading Python…") + "</div>" + F.ui.bar(s.stage / 4) + '<div class="tiny muted">The first run downloads Python (about 10 MB). After that it starts in a second or two.</div>';
  }

  F.views.prog = function (el, q) {
    G.st();
    var v = q.v || "home", fns = [];
    setCleanup(fns);
    if (st().activePaper && BLOCK_IN_PAPER[v]) { el.innerHTML = header(v) + '<div class="card"><h2>Not available during the paper final</h2><p class="small">Running code, hints, solutions and practice are locked until you submit. The official reference sheet stays available.</p><div class="row"><a class="btn primary" href="#/prog?v=pexam">Return to the exam</a><a class="btn" href="#/prog?v=data">Reference sheet</a></div></div>'; return; }
    if (q.startsess != null && !st().activePaper) { // start a finite session from a link, then drop the parameter from the address
      var kind = {code: "code", first: "first", trace: "trace", paper: "paper"}[v] || "code";
      G.sessStart(kind, +q.startsess, q.mode || null, q.topic || null);
      history.replaceState(null, "", location.hash.replace(/&startsess=\d+/, "").replace(/&startsess=$/, ""));
    }
    var P = F.gymPaper || {};
    var fn = {home: home, tools: tools, code: code, review: review, exam: exam, shell: shell, stats: stats, data: data, first: P.first, trace: P.trace, paper: P.paper, pexam: P.pexam, ready: P.ready, sessdone: P.sessdone}[v] || home;
    fn(el, q, fns);
    wirePill(el, fns);
  };

  /* ---------------------------------------------------------------- home */
  function kpi(v, l) { return '<div class="gk"><div class="kpi">' + esc(v) + '</div><div class="tiny muted">' + esc(l) + "</div></div>"; }
  function home(el, q, fns) {
    var p = F.Coach.coding(), k = p.counts, o = F.Coach.card(p);
    el.innerHTML = header("home") + (o ? F.pathUI.now(o, "Continue Coding") : '<section class="now s-prog"><h2>Every step is done 🎉</h2><p>Take another paper final if you want more practice, or rest.</p></section>') + '<div class="card"><h2>Your four steps</h2>' + F.pathUI.steps(p) + "</div>" + focusCard() +
      '<div class="trio"><div><b>' + k.alone + '</b><span>solved on your own</span></div><div><b>' + k.helped + '</b><span>solved with hints or the solution</span></div><div><b>' + k.open + "</b><span>tried, not solved yet</span></div></div>";
  }
  function focusCard() {
    var g = st(), n = G.FOCUS.filter(function (x) { return g.ex[x.id] && g.ex[x.id].indep || g.paper.some(function (a) { return a.ex === x.id && F.gymPaper.paperScore(a).v >= 0.8; }); }).length;
    function go(kind, label) { var s = G.sess(kind), b = "#/prog?v=" + kind + "&mode=focus"; return "<div><span class=\"small\"><strong>" + label + "</strong></span> " + (s && s.mode === "focus" && !G.sessFull(kind) ? '<a class="btn sm primary" href="' + b + '">Continue (' + s.items.length + " of " + s.size + ")</a>" : [3, 6].map(function (k) { return '<a class="btn sm" href="' + b + "&startsess=" + k + '">' + k + " questions</a>"; }).join(" ")) + "</div>"; }
    return '<div class="card" id="focusCard"><div class="card-h"><h2>Focused Review — Files & OOP</h2>' + (n ? '<span class="tiny muted">' + n + " of 12 solved</span>" : "") + '</div><p class="small">Short sessions on files and classes, from easy to exam style. Optional: it does not change your four steps.</p><div class="row" style="gap:.5rem 1.4rem">' + go("code", "On the computer") + go("paper", "By hand, on a worksheet") + "</div></div>";
  }
  /* all modes, levels and data, one click away */
  function tools(el, q, fns) {
    var s = G.summary(), cont = false, cur, g = st();
    var h = header("tools");
    h += '<div class="card gym-hero"><div class="gh-l"><div class="tiny muted">' + (cont ? "Pick up where you left off" : "Adaptive practice across every topic") + "</div><h2>" + (cont ? esc(cur.title) : "Start coding") + "</h2>" +
      '<div class="row"><a class="btn primary big" href="' + (cont ? hashFor(g.curMode || "endless", g.curTopic, g.cur) : hashFor("endless")) + '">' + (cont ? "Continue coding →" : "Start coding →") + "</a>" +
      (!s.diagDone ? '<a class="btn" href="#/prog?v=code&mode=diag">Take the 8-problem diagnostic</a>' : "") + "</div></div>" +
      '<div class="gym-kpis">' + kpi(s.solved, "exercises solved") + kpi(s.indepPct + "%", "of them without help") + kpi(s.reviewDone + "/" + s.reviewTotal, "review questions solved alone") + kpi(s.streak, "day streak") + kpi(U.dur(s.today), "coding today") + "</div></div>";
    h += '<h2 class="section-t">Your exam is on paper — practise in stages</h2>' + F.ui.tiles([
      {ico: "1️⃣", title: "Executable practice", sub: "Write, run, test (below)", href: hashFor("endless")},
      {ico: "2️⃣", title: "First attempt", sub: "No Run or hints before you submit", href: "#/prog?v=first", main: true},
      {ico: "🧠", title: "Mental execution", sub: "Predict output, values, errors", href: "#/prog?v=trace", main: true},
      {ico: "✍️", title: "Handwritten code", sub: "Apple Pencil, all 22 review questions", href: "#/prog?v=paper", main: true},
      {ico: "📄", title: "Paper mock finals", sub: "Timed, locked on submit", href: "#/prog?v=pexam", main: true},
      {ico: "📈", title: "Readiness", sub: "Four separate measures", href: "#/prog?v=ready"}
    ], "sm");
    h += '<h2 class="section-t">Modes</h2>' + F.ui.tiles([
      {ico: "♾️", title: "Endless", sub: "Adaptive. The default.", href: hashFor("endless")},
      {ico: "🎯", title: "Weak spots", sub: "Topics you fail most", href: hashFor("weak")},
      {ico: "📝", title: "Professor's Review", sub: "The 22 review questions", href: "#/prog?v=review"},
      {ico: "🐞", title: "Debugging", sub: "Find and fix the bug", href: hashFor("debug")},
      {ico: "⏱️", title: "Final exam simulation", sub: "Timed, no hints", href: "#/prog?v=exam"},
      {ico: "🐚", title: "IDLE shell", sub: "Try Marist Exchange commands", href: "#/prog?v=shell"},
      {ico: "📖", title: "Reference sheet", sub: "Official sheet + row indexes", href: "#/prog?v=data"}
    ], "sm");
    h += '<div class="card"><div class="card-h"><h2>Topics & levels</h2><span class="tiny muted">L1 one line · L2 small fill-in · L3 a function · L4 multi-step / classes · L5 exam style</span></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Topic</th><th>Level</th><th>Solved</th><th>Without help</th><th>Recent fail rate</th><th></th></tr></thead><tbody>' +
      G.TOPICS.map(function (t) {
        var i = G.topicInfo(t);
        return "<tr><td>" + esc(G.topicName(t)) + '</td><td><select data-lv="' + t + '" aria-label="Level for ' + esc(G.topicName(t)) + '">' + [1, 2, 3, 4, 5].map(function (n) { return "<option" + (n === i.level ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select>" + (i.manual ? ' <span class="tiny muted">set by you</span>' : "") +
          "</td><td>" + i.solvedDistinct + "/" + i.total + "</td><td>" + i.indepDistinct + "</td><td>" + (i.attempts ? U.pct(i.failRate) + ' <span class="tiny muted">(' + i.attempts + " submits)</span>" : "—") + '</td><td><a href="' + hashFor("topic", t) + '">Practice</a></td></tr>';
      }).join("") + "</tbody></table></div>" +
      '<p class="tiny muted">Levels change by themselves: 3 different exercises solved without help at your level → level up. Two struggles (solution viewed, 4 failed submits, or skipping after 2 fails) → level down. You can set any level here.</p></div>';
    h += '<div class="card"><div class="card-h"><h2>Progress data</h2><span class="tiny muted">Only Programming progress — Statistics is not touched.</span></div><div class="row">' +
      '<button class="btn" data-a="export">⬇ Export progress (JSON)</button><a class="btn" href="#/settings?tab=data">⬆ Import & merge (Settings)</a>' +
      '<button class="btn danger" data-a="reset">Reset Programming progress…</button></div>' +
      '<p class="tiny muted">Python runs in your browser (Pyodide, downloaded once from cdn.jsdelivr.net). No account, no server, no AI service.</p></div>';
    el.innerHTML = h;
    el.querySelectorAll("[data-lv]").forEach(function (s) { s.onchange = function () { G.setLevel(s.getAttribute("data-lv"), +s.value); F.ui.toast(G.topicName(s.getAttribute("data-lv")) + " set to Level " + s.value); F.render(); }; });
    el.querySelector('[data-a="export"]').onclick = function () { download("finals-hq-coding-gym-" + U.today() + ".json", F.store.exportGym()); };
    if (el.querySelector("#gymImport")) el.querySelector("#gymImport").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return; var rd = new FileReader();
      rd.onload = function () { F.ui.confirm("Replace your current Coding Gym progress with the progress in “" + f.name + "”?", function () { try { F.store.importGym(rd.result); F.ui.toast("Coding Gym progress imported.", "good"); F.render(); } catch (err) { F.ui.toast(err.message, "bad"); } }); };
      rd.readAsText(f);
    };
    el.querySelector('[data-a="reset"]').onclick = function () { if (F.Cloud.state.on) { F.ui.toast("Cloud sync is on. Turn it off on the Sync page before you reset anything.", "bad"); return; } F.ui.confirm("Erase ALL Coding Gym progress (levels, solved exercises, drafts, exam results)? Statistics and everything else stay. This can't be undone — export first if unsure.", function () { F.store.resetSubject("prog"); F.ui.toast("Programming progress reset."); F.render(); }); };
  }

  /* ---------------------------------------------------------------- reference panel */
  function refPanel(host, struct, exam, opts) {
    opts = opts || {};
    var g = st();
    host.innerHTML = '<div class="ref-h"><strong>Reference</strong><span class="tiny muted">' + (exam ? "Official sheet + data structures — allowed in the exam" : "Opening it never counts as a hint") + "</span>" + (opts.close ? '<button class="icon-btn" data-rclose aria-label="Close reference">✕</button>' : "") + "</div>" +
      '<input type="search" class="ref-q" placeholder="Search: find_item, status, price…" aria-label="Search the reference">' +
      '<div class="ref-tabs" role="tablist">' + [["sigs", "By category"], ["orig", "Original sheet"], ["data", "Members / Items"]].map(function (t) { return '<button class="btn sm" role="tab" data-rt="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>" +
      '<div class="ref-b"></div>' + (opts.grip ? '<div class="ref-grip" title="Drag to resize" aria-hidden="true"></div>' : "");
    var inp = host.querySelector(".ref-q"), body = host.querySelector(".ref-b");
    function paint() {
      var t = g.settings.refTab || "sigs";
      host.querySelectorAll("[data-rt]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-rt") === t); b.setAttribute("aria-selected", b.getAttribute("data-rt") === t); });
      body.innerHTML = t === "orig" ? R.originalHtml(inp.value) : t === "data" ? R.dataHtml(struct, exam) : R.sigsHtml(inp.value, exam);
    }
    host.querySelectorAll("[data-rt]").forEach(function (b) { b.onclick = function () { g.settings.refTab = b.getAttribute("data-rt"); F.store.saveSoon(); paint(); }; });
    inp.oninput = function () { if (g.settings.refTab === "data") g.settings.refTab = "sigs"; paint(); };
    if (opts.close) host.querySelector("[data-rclose]").onclick = opts.close;
    if (opts.grip) {
      var grip = host.querySelector(".ref-grip");
      grip.onpointerdown = function (e) {
        e.preventDefault(); grip.setPointerCapture(e.pointerId);
        var box = opts.grip.getBoundingClientRect();
        grip.onpointermove = function (m) { var w = Math.max(260, Math.min(760, box.right - m.clientX)); g.settings.refW = Math.round(w); opts.grip.style.setProperty("--refw", w + "px"); };
        grip.onpointerup = function () { grip.onpointermove = null; F.store.saveSoon(); };
      };
    }
    paint();
  }

  /* ---------------------------------------------------------------- problem panel */
  function avail(x) {
    var rows = [];
    if (x.env === "baseline") rows.push(["av", "Available", "The real Marist Exchange code is loaded — every function and class on the reference sheet." + (x.given && x.given.length ? " Useful here: " + x.given.map(c).join(", ") + "." : "")]);
    else if (x.module) rows.push(["av", "Available", c("marist_exchange_baseline_code.py") + " (the professor's baseline file) can be imported, exactly as in IDLE."]);
    else if (x.given && x.given.length) rows.push(["av", "Available", x.given.map(c).join(", ") + " — already defined, just use it."]);
    if (x.files && x.kind !== "script") rows.push(["init", "Files ready", Object.keys(x.files).map(c).join(", ")]);
    if (x.data) rows.push(["init", "Already set up", '<span class="md-inline">' + md(x.data) + "</span>"]);
    else if (x.setup && x.env === "baseline") rows.push(["init", "Already set up", "Practice data in Members and Items."]);
    if (x.kind === "script") rows.push(["write", "You write", "The statements, in order, as you would type them in IDLE."]);
    else if (x.func) rows.push(["write", "You write", c(x.func) + (x.kind === "line" ? " — only the missing line" : x.kind === "debug" ? " — find and fix the bug" : "")]);
    if (x.forbid && x.forbid.length) rows.push(["no", "Not allowed", x.forbid.map(function (f) { return c(f + "()"); }).join(", ") + " — write that logic yourself."]);
    rows.push(["st", "Data structure", x.struct === "baseline" ? "Baseline rows — Members 6 columns, Items 7 columns." : x.struct === "review" ? "<strong>Review guide's simplified Items row (5 columns)</strong> — not the baseline row." : "Only the data in this problem."]);
    return '<div class="gx-av">' + rows.map(function (r) { return '<div class="av-' + r[0] + '"><span>' + r[1] + "</span><div>" + r[2] + "</div></div>"; }).join("") + "</div>";
  }
  function givenHtml(L) { return L.map(function (c) { return '<div class="given-h">' + esc(c.t) + '</div><pre class="code tiny-code">' + esc(c.c) + "</pre>"; }).join(""); }
  function exampleLine(t) {
    var e = t.exp || {};
    if (t.call) return t.call + (t.ret !== false && "ret" in e ? "   →   " + pyRepr(e.ret) : "");
    return t.name || (t.do || "").split("\n")[0];
  }
  function probHtml(x, o) {
    var h = '<div class="gx-meta"><span class="pill">Level ' + x.lv + '</span><span class="pill">' + esc(x.t === "review" ? "Review " + x.rq + " · " + SECTIONS[x.sec] : G.topicName(x.t)) + '</span><span class="pill">' + KIND[x.kind] + "</span>" + (o.exam ? "" : '<span class="pill">' + esc(MODES[o.mode] || "") + "</span>") + "</div>";
    h += '<h2 class="gx-title">' + esc(x.title) + "</h2>";
    if (o.why) h += '<div class="tiny muted">Why this one: ' + esc(o.why) + "</div>";
    h += '<div class="gx-prompt">' + md(o.paper ? F.Sheet.prompt(x) : x.prompt) + "</div>" + (o.given || "");
    var ctx = !o.paper && F.Sheet ? F.Sheet.context(x) : []; if (ctx.length) h += F.ui.more("Show the code and data this question uses", givenHtml(ctx));
    if (F.gymBrief) h += F.gymBrief.html(x, {noExample: !!x.example});
    if (x.example) h += '<div class="small">' + md(x.example) + "</div>";
    if (x.orig) h += F.ui.more("Professor's original wording", '<pre class="gx-orig">' + esc(x.orig) + "</pre>", !!o.exam);
    if (x.note) h += '<div class="notice small">' + md(x.note) + "</div>";
    h += avail(x);
    if (!o.exam) {
      var vis = x.tests.filter(function (t) { return !t.hidden; }).slice(0, 3);
      if (vis.length && x.kind !== "script") h += '<div class="gx-ex"><div class="tiny muted">Visible tests (Submit also runs hidden ones)</div><pre class="code">' + vis.map(function (t) { return esc(exampleLine(t)); }).join("\n") + "</pre></div>";
    }
    return h;
  }

  /* ---------------------------------------------------------------- result rendering */
  function errHtml(e, raw) {
    if (!e) return "";
    if (raw) return '<div class="gx-err"><code>' + esc(e.type + (e.msg ? ": " + e.msg : "")) + "</code>" + (e.line ? ' <span class="tiny">(line ' + e.line + ")</span>" : "") + "</div>";
    return '<div class="gx-err"><strong>' + esc(e.type === "Rule" ? "Not allowed here" : e.type) + (e.line ? " on line " + e.line : "") + "</strong>" + (e.code ? " " + c(String(e.code).trim()) : "") +
      "<div>" + esc(e.simple || e.msg || "") + "</div>" + (e.tip ? '<div class="tiny">Tip: ' + esc(e.tip) + "</div>" : "") + (e.where ? '<div class="tiny muted">' + esc(e.where) + "</div>" : "") + "</div>";
  }
  function failHtml(res, t) {
    var label = res.hidden ? "Hidden test" + (res.name ? ": " + res.name : "") : (t && (t.name || t.call)) || "Test";
    var h = '<div class="gx-fail"><div class="tiny muted">✗ ' + esc(label) + "</div>";
    if (!res.hidden && t && t.do && !t.call) h += '<pre class="code tiny-code">' + esc(t.do) + "</pre>";
    if (res.error) h += errHtml(res.error);
    (res.fails || []).slice(0, 3).forEach(function (f) {
      if (f.block || String(f.expected).length > 60 || String(f.got).length > 60) h += '<div class="gx-cmp"><div><div class="tiny muted">Expected — ' + esc(f.what) + "</div><pre>" + esc(f.expected) + '</pre></div><div><div class="tiny muted">Your result</div><pre>' + esc(f.got) + "</pre></div></div>";
      else h += '<div class="gx-row"><span class="tiny muted">' + esc(f.what) + ":</span> expected " + c(f.expected) + ", got " + c(f.got) + "</div>";
    });
    return h + "</div>";
  }
  function testsHtml(t, x, which, r) {
    var tests = x.tests.filter(function (tt) { return which === "all" || !tt.hidden; });
    var pass = t.total > 0 && t.passed === t.total, h = "";
    if (which === "all") h += '<div class="gx-res ' + (pass ? "pass" : "fail") + '"><strong>' + (pass ? "✓ All " + t.total + " tests passed" : "✗ " + t.passed + " of " + t.total + " tests passed") + "</strong>" +
      (pass && r ? " — " + (r.indep ? "solved independently." : "solved with help (hint or solution). It will come back later.") : "") + "</div>";
    else h += '<div class="gx-res ' + (pass ? "pass" : "fail") + ' sm"><strong>Visible tests: ' + t.passed + "/" + t.total + "</strong>" + (pass ? " — now press Submit (hidden tests too)." : "") + "</div>";
    if (r && r.notes) r.notes.forEach(function (n) { h += '<div class="notice info small">' + esc(n) + "</div>"; });
    if (t.error && !t.results.length) h += errHtml(t.error);
    var shown = 0;
    t.results.forEach(function (res, i) { if (!res.ok && shown < 2) { h += failHtml(res, tests[i]); shown++; } });
    var fb = (t.feedback || []).slice(0, 2);
    if (fb.length) h += '<ul class="gx-fb">' + fb.map(function (f) { return "<li>" + esc(f.msg) + (f.line ? ' <span class="tiny muted">(line ' + f.line + ")</span>" : "") + "</li>"; }).join("") + "</ul>";
    return h;
  }
  function runHtml(r, raw) {
    var out = r.out || "";
    var h = '<div class="tiny muted">Output</div><pre class="console">' + (out ? esc(out) : '<span class="muted">(nothing printed' + (raw ? "" : " — if your code only defines functions, Submit runs the tests") + ")</span>") + "</pre>";
    return h + errHtml(r.error, raw);
  }

  /* ---------------------------------------------------------------- workspace (practice + exam) */
  /* o: {exam, strict, mode, topic, why, initial, save(raw), onPass, diag} */
  function workspace(host, x, o, fns) {
    var g = st(), busy = false, solShown = false, att = o.exam ? null : G.rec(x.id).att, advTimer = null;
    if (window.innerWidth <= 1100) g.settings.refOpen = false; // on small screens the panel is an overlay: open it only on request
    host.innerHTML = '<div class="gx" data-ref="' + (g.settings.refOpen ? 1 : 0) + '" style="--refw:' + (g.settings.refW || 380) + 'px">' +
      '<section class="card gx-prob">' + probHtml(x, o) + '<div class="gx-hints-h"></div></section>' +
      '<section class="gx-main"><div class="gx-bar">' +
      (o.strict ? '<span class="tiny muted">Strict mode: no running</span>' : '<button class="btn" data-a="run" title="Ctrl/⌘ + Enter" aria-label="Run" aria-keyshortcuts="Control+Enter Meta+Enter">▶ Run</button>') +
      (o.exam ? "" : '<button class="btn primary" data-a="submit" title="Ctrl/⌘ + Shift + Enter" aria-label="Submit" aria-keyshortcuts="Control+Shift+Enter Meta+Shift+Enter">✓ Submit</button>') +
      '<button class="btn danger" data-a="stop" aria-label="Stop" hidden>■ Stop</button><span class="gx-sp"></span>' +
      '<button class="btn sm" data-a="font-" aria-label="Smaller code">A−</button><button class="btn sm" data-a="font+" aria-label="Bigger code">A+</button>' +
      '<button class="btn sm" data-a="reset" title="Back to the starting code" aria-label="Reset code">↺ Reset</button>' + (o.exam ? "" : '<button class="btn sm" data-a="focus" title="Hide everything but the problem and editor (Esc to leave)" aria-label="Focus mode">⛶ Focus</button>') +
      '<button class="btn sm" data-a="ref" title="Ctrl/⌘ + /" aria-label="Reference" aria-keyshortcuts="Control+/ Meta+/">📖 Reference</button></div>' +
      '<div class="gx-ed"></div><div class="gx-out" aria-live="polite"><div class="tiny muted">' + (o.strict ? "Write your answer. It is graded when you submit the exam." : "Ctrl/⌘+Enter runs" + (o.exam ? " (output only — tests run when you submit the exam)." : " · Ctrl/⌘+Shift+Enter submits.")) + "</div></div>" +
      (o.exam ? "" : '<div class="gx-foot row between"><label class="tiny"><input type="checkbox" data-a="auto"' + (g.settings.autoAdvance ? " checked" : "") + "> Auto-advance after a pass</label>" +
        '<div class="row">' + (o.mode === "diag" ? '<button class="btn sm" data-a="giveup">I can\'t solve this →</button>' : '<button class="btn sm" data-a="skip">Skip</button>') + '<button class="btn primary" data-a="next" hidden>Next exercise →</button></div></div>') +
      "</section>" +
      '<aside class="card gx-ref"></aside></div>';
    var gx = host.querySelector(".gx"), edHost = host.querySelector(".gx-ed"), outEl = host.querySelector(".gx-out"), refEl = host.querySelector(".gx-ref");
    function btn(a) { return host.querySelector('[data-a="' + a + '"]'); }

    /* editor */
    var raw0 = o.initial != null ? o.initial : starterRaw(x), api;
    var saveRaw = U.debounce(function (v) { if (o.save) o.save(v); }, 300);
    if (x.kind === "line") {
      var tl = x.template.replace(/\n$/, "").split("\n"), markAt = -1;
      edHost.innerHTML = '<div class="ld" style="--ge-font:' + g.settings.font + 'px">' + tl.map(function (ln, i) {
        if (ln.trim() === MARK) { markAt = i; var ind = ln.length - ln.replace(/^\s+/, "").length; return '<div class="ld-row"><span class="ld-ind">' + new Array(ind + 1).join(" ") + '</span><input class="ld-in" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your line of code" placeholder="type the missing line, then Enter"></div>'; }
        return '<div class="ld-line">' + (F.hl(ln) || " ") + "</div>";
      }).join("") + "</div>";
      var inp = edHost.querySelector(".ld-in"); inp.value = raw0;
      inp.oninput = function () { inp.parentNode.classList.remove("err"); saveRaw(inp.value); };
      inp.onkeydown = function (e) { if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); if (o.exam) { if (!o.strict) doRun(); } else doSubmit(); } };
      api = {raw: function () { return inp.value; }, get: function () { return lineCode(x, inp.value); }, set: function (v) { inp.value = v; }, focus: function () { inp.focus(); },
        setFont: function (px) { edHost.querySelector(".ld").style.setProperty("--ge-font", px + "px"); }, refresh: function () {}, markError: function (l) { if (l === markAt + 1) inp.parentNode.classList.add("err"); }};
      setTimeout(function () { inp.focus(); }, 50);
    } else {
      var ed = GE.create(edHost, {value: raw0, font: g.settings.font, label: "Python code editor", onChange: function (v) { saveRaw(v); }, onReady: function (a) { if (!o.exam || true) a.focus(); }});
      api = {raw: function () { return ed.get(); }, get: function () { return ed.get(); }, set: function (v) { ed.set(v); }, focus: function () { ed.focus(); }, setFont: ed.setFont, refresh: ed.refresh, markError: ed.markError};
    }

    /* reference */
    function paintRef() { if (g.settings.refOpen) refPanel(refEl, x.struct, !!o.exam, {close: toggleRef, grip: gx}); else refEl.innerHTML = ""; }
    function toggleRef() { g.settings.refOpen = !g.settings.refOpen; gx.setAttribute("data-ref", g.settings.refOpen ? 1 : 0); F.store.saveSoon(); paintRef(); setTimeout(api.refresh, 30); }
    paintRef();

    /* hints (practice only; not in the diagnostic or exams) */
    var hintsEl = host.querySelector(".gx-hints-h");
    function paintHints() {
      if (o.exam || o.mode === "diag") { hintsEl.innerHTML = o.mode === "diag" ? '<p class="tiny muted">Diagnostic: no hints — it measures where to start. The reference panel is fine to use.</p>' : ""; return; }
      var n = Math.min(att.hints || 0, x.hints.length), tot = x.hints.length + 1, h = '<div class="gx-hints"><div class="row between"><strong class="small">Hints</strong><span class="tiny muted">' + (att.sol ? "Solution viewed — this one won't count as mastered" : n ? n + " used — this attempt counts as assisted" : "A hint makes this attempt “assisted”") + "</span></div>";
      for (var i = 0; i < n; i++) h += '<div class="gx-hint"><span class="pill">' + (i + 1) + "</span><div>" + md(x.hints[i]) + "</div></div>";
      if (n < x.hints.length && !att.sol) h += '<button class="btn sm" data-h="hint">💡 Hint ' + (n + 1) + " of " + tot + "</button>";
      else if (!att.sol) h += '<button class="btn sm danger" data-h="sol">Show the solution (hint ' + tot + " of " + tot + ")</button>";
      else if (solShown) h += '<div class="gx-sol"><div class="tiny muted">Solution</div><pre class="code">' + F.hl(solCode(x)) + '</pre><div class="small">' + md(x.why) + '</div><button class="btn sm primary" data-h="hide">Hide it and write it again from scratch</button></div>';
      else h += '<div class="tiny muted">Write it again from scratch. A different exercise on the same skill is scheduled soon.</div><button class="btn sm" data-h="show">Show the solution again</button>';
      hintsEl.innerHTML = h + "</div>";
      hintsEl.querySelectorAll("[data-h]").forEach(function (b) {
        b.onclick = function () {
          var a = b.getAttribute("data-h");
          if (a === "hint") { G.onHint(x.id, n + 1); att = G.rec(x.id).att; }
          if (a === "sol") { F.ui.confirm("Show the solution? This attempt won't count as solved independently. You'll then hide it and write it again from scratch, and a different exercise on the same skill will be scheduled.", function () { G.onSolution(x.id); att = G.rec(x.id).att; solShown = true; paintHints(); }); return; }
          if (a === "hide") { solShown = false; api.set(starterRaw(x)); if (o.save) o.save(starterRaw(x)); api.focus(); }
          if (a === "show") solShown = true;
          paintHints();
        };
      });
    }
    paintHints();

    /* run / submit */
    function setBusy(b) {
      busy = b;
      ["run", "submit"].forEach(function (a) { var e = btn(a); if (e) e.disabled = b; });
      var s = btn("stop"); if (s) s.hidden = !b;
    }
    function loading(what) { outEl.innerHTML = '<div class="gx-loading" data-what="' + esc(what) + '">' + loadText(PY.status(), what) + "</div>"; }
    fns.push(PY.on(function (s) { var l = outEl.querySelector(".gx-loading"); if (l && busy) l.innerHTML = loadText(s, l.getAttribute("data-what") || "Running…"); }));
    function showErr(e) {
      var stopped = e && e.stopped;
      outEl.innerHTML = '<div class="notice ' + (stopped ? "" : "bad") + ' small">' + esc((e && e.message || String(e)) + (stopped && e.why === "stop" ? " Python restarts by itself on your next run (a few seconds)." : "")) + (stopped ? "" : ' <button class="btn sm" data-a="retry">Try again</button>') + "</div>";
      var rb = outEl.querySelector('[data-a="retry"]'); if (rb) rb.onclick = function () { outEl.innerHTML = ""; };
    }
    function doRun() {
      if (busy || o.strict) return;
      var code = api.get(); if (!o.exam) G.onRun(x.id);
      setBusy(true); loading("Running your code…");
      var res = {};
      PY.json("run", {code: code, ex: x}).then(function (r) {
        res.run = r; if (r.error) api.markError(r.error.line);
        if (o.exam || x.kind === "script") return null;
        return PY.json("tests", {code: code, ex: x, which: "visible"});
      }).then(function (t) {
        outEl.innerHTML = runHtml(res.run, !!o.exam) + (t ? testsHtml(t, x, "visible") : "");
        if (t && t.error) api.markError(t.error.line);
      }).catch(showErr).then(function () { setBusy(false); });
    }
    function doSubmit() {
      if (busy || o.exam) return;
      var code = api.get(); setBusy(true); loading("Running the tests…");
      PY.json("tests", {code: code, ex: x, which: "all"}).then(function (t) {
        var r = G.onSubmit(x.id, t, {mode: o.mode});
        att = G.rec(x.id).att;
        outEl.innerHTML = testsHtml(t, x, "all", r);
        if (t.error) api.markError(t.error.line);
        if (r.pass) onPass(r);
        paintHints();
      }).catch(showErr).then(function () { setBusy(false); });
    }
    function onPass(r) {
      if (!o.exam && o.mode !== "diag" && G.sessMark) { G.sessMark("code", x.id, "pass", r.indep); var sb = host.ownerDocument.querySelector(".gsess"); if (sb && F.gymPaper) sb.outerHTML = F.gymPaper.sessBar("code"); }
      var nb = btn("next"); if (nb) { nb.hidden = false; nb.focus(); }
      var sk = btn("skip") || btn("giveup"); if (sk) sk.hidden = true;
      if (o.mode === "diag") { var rr = G.rec(x.id); G.diagResult(x.id, r.indep && rr.att.fails <= 1 ? "indep" : "late"); }
      if (r.notes.some(function (n) { return /Level up/.test(n); })) F.celebrate(); else F.ui.toast(r.indep ? "Passed — solved independently ✓" : "Passed ✓", "good");
      if (g.settings.autoAdvance) advTimer = setTimeout(goNext, 1800);
    }
    fns.push(function () { clearTimeout(advTimer); });
    function goNext() {
      if (G.sessFull && G.sessFull("code")) { F.go("#/prog?v=sessdone&kind=code"); return; }
      var nid = G.next(o.mode, {topic: o.topic, exclude: [x.id]});
      g.nextWhy = nid ? {id: nid, why: G.lastWhy || null} : null; G.lastWhy = null;
      F.go(nid ? hashFor(o.mode, o.topic, nid) : hashFor(o.mode, o.topic) + "&done=1");
    }

    /* buttons */
    host.querySelectorAll(".gx-bar [data-a], .gx-foot [data-a]").forEach(function (b) {
      var a = b.getAttribute("data-a");
      b.onclick = function () {
        if (a === "run") doRun();
        else if (a === "submit") doSubmit();
        else if (a === "stop") PY.stop();
        else if (a === "font-" || a === "font+") { g.settings.font = Math.max(11, Math.min(24, (g.settings.font || 15) + (a === "font+" ? 1 : -1))); api.setFont(g.settings.font); F.store.saveSoon(); }
        else if (a === "reset") F.ui.confirm("Replace your code with the starting code?", function () { api.set(starterRaw(x)); if (o.save) o.save(starterRaw(x)); api.focus(); });
        else if (a === "focus") { document.body.classList.toggle("gym-focus"); setTimeout(api.refresh, 30); }
        else if (a === "ref") toggleRef();
        else if (a === "next") goNext();
        else if (a === "skip") { G.onSkip(x.id); if (G.sessMark) G.sessMark("code", x.id, "skip", false); goNext(); }
        else if (a === "giveup") { G.diagResult(x.id, "fail"); G.onSkip(x.id); goNext(); }
      };
      if (a === "auto") b.onchange = function () { g.settings.autoAdvance = b.checked; F.store.saveSoon(); };
    });
    function onKey(e) {
      if (document.querySelector(".modal-bg")) return;
      var mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (e.shiftKey) doSubmit(); else doRun(); }
      else if (mod && (e.key === "/" || e.code === "Slash")) { e.preventDefault(); e.stopPropagation(); toggleRef(); }
      else if (e.key === "Escape" && document.body.classList.contains("gym-focus")) { document.body.classList.remove("gym-focus"); setTimeout(api.refresh, 30); }
    }
    document.addEventListener("keydown", onKey, true);
    fns.push(function () { document.removeEventListener("keydown", onKey, true); });
    return api;
  }

  /* ---------------------------------------------------------------- code view */
  function code(el, q, fns) {
    var g = st(), mode = MODES[q.mode] ? q.mode : "endless", topic = q.topic || "", id = q.ex, why = null;
    PY.load().catch(function () {}); GE.preload();
    if (mode === "topic" && !topic) {
      el.innerHTML = header("code") + '<div class="card"><h2>Pick a topic</h2>' + F.ui.tiles(G.TOPICS.map(function (t) { return {ico: "▸", title: G.topicName(t), sub: "Level " + G.level(t), href: hashFor("topic", t)}; }), "sm") + "</div>";
      return;
    }
    if (!id || !G.byId(id)) {
      var cr = g.cur && G.rec(g.cur);
      if (mode === "diag" && g.diag.done && !q.ex) return diagSummary(el, q);
      if (!q.done && cr && cr.att && !cr.att.done && g.curMode === mode && (mode !== "topic" || g.curTopic === topic) && G.byId(g.cur)) id = g.cur;
      else { id = G.next(mode, {topic: topic}); why = G.lastWhy; G.lastWhy = null; }
      if (!id) return diagSummary(el, q);
      history.replaceState(null, "", hashFor(mode, topic, id));
    } else if (g.nextWhy && g.nextWhy.id === id) why = g.nextWhy.why;
    g.nextWhy = null;
    var x = G.byId(id);
    G.startAttempt(id); g.curMode = mode; g.curTopic = topic; F.store.saveSoon();
    var top = '<div class="gx-top row between"><div class="row"><strong>' + esc(MODES[mode]) + (mode === "topic" ? ": " + esc(G.topicName(topic)) : "") + "</strong>" +
      (mode === "diag" ? '<span class="tiny muted">Problem ' + (Object.keys(g.diag.res).length + 1) + " of " + G.diagList().length + "</span>" : '<span class="tiny muted">' + esc(G.topicName(G.topicOf(x))) + " · your level " + G.level(G.topicOf(x)) + "</span>") + "</div>" +
      '<div class="row tiny"><a href="' + hashFor("endless") + '">Endless</a>·<a href="' + hashFor("weak") + '">Weak spots</a>·<a href="' + hashFor("debug") + '">Debugging</a>·<a href="#/prog?v=review">Review</a></div></div>';
    el.innerHTML = header("code") + (mode !== "diag" && F.gymPaper ? F.gymPaper.sessBar("code", mode) : "") + top + '<div id="ws"></div>';
    workspace(el.querySelector("#ws"), x, {mode: mode, topic: topic, why: why, initial: g.drafts[id] != null ? g.drafts[id] : null,
      save: function (v) { if (v === starterRaw(x)) delete g.drafts[id]; else g.drafts[id] = v; F.store.saveSoon(); }}, fns);
    /* active coding time: counts only while you are typing/clicking here (idle > 90 s is not counted) */
    var last = Date.now();
    function act() { last = Date.now(); }
    el.addEventListener("keydown", act, true); el.addEventListener("pointerdown", act, true);
    var iv = setInterval(function () { if (document.visibilityState === "visible" && Date.now() - last < 90000) G.tick(15); }, 15000);
    fns.push(function () { clearInterval(iv); });
  }
  function diagSummary(el, q) {
    var g = st(), list = G.diagList();
    var h = header("code") + '<div class="card"><h2>Diagnostic results</h2><p class="small">Your starting level per topic. It keeps adapting as you practise. Search & modifying follows Lists; Inheritance follows Classes.</p><table class="tbl"><thead><tr><th>Problem</th><th>Topic</th><th>Result</th><th>Level now</th></tr></thead><tbody>' +
      list.map(function (id) { var x = G.byId(id), rr = g.diag.res[id]; return "<tr><td>" + esc(x.title) + "</td><td>" + esc(G.topicName(x.t)) + "</td><td>" + (rr === "indep" ? '<span class="good">solved quickly</span>' : rr === "late" ? "solved after a few tries" : rr === "fail" ? '<span class="bad">not solved</span>' : "—") + "</td><td>" + G.level(x.t) + "</td></tr>"; }).join("") +
      '</tbody></table><div class="row" style="margin-top:.7rem"><a class="btn primary" href="' + hashFor("endless") + '">Start Endless practice →</a><button class="btn" id="retake">Retake the diagnostic</button></div></div>';
    el.innerHTML = h;
    el.querySelector("#retake").onclick = function () { g.diag = {done: false, res: {}}; list.forEach(function (id) { var r = G.rec(id); if (r) r.att = null; }); F.store.save(); F.go(hashFor("diag")); };
  }

  /* ---------------------------------------------------------------- professor's review */
  var STATUS_CLS = {not: "", practicing: "warn", assisted: "info", independent: "good", mastered: "good strong"};
  function review(el, q, fns) {
    var rv = G.bank.filter(function (x) { return x.t === "review"; }), counts = {not: 0, practicing: 0, assisted: 0, independent: 0, mastered: 0};
    rv.forEach(function (x) { counts[G.reviewStatus(x.id)]++; });
    var h = header("review");
    h += '<div class="card"><div class="card-h"><h2>Professor\'s Review — 22 questions</h2><div class="row"><a class="btn primary" href="' + hashFor("review") + '">Practise the next open question →</a><a class="btn" href="#/prog?v=exam&pick=rev">All 22 as a timed exam</a></div></div>' +
      '<div class="row small">' + Object.keys(counts).map(function (k) { return '<span class="rv-st ' + STATUS_CLS[k] + '">' + G.REVIEW_LABEL[k] + ": " + counts[k] + "</span>"; }).join("") + "</div>" +
      '<p class="tiny muted">Mastered = solved without help AND solved a related exercise without help. Solving with a hint or after viewing the solution counts as “with assistance”. Names, starter code and assumptions come from the review guide; anything Finals HQ had to assume is marked on the question.</p></div>';
    [1, 2, 3, 4, 5].forEach(function (sec) {
      var qs = rv.filter(function (x) { return x.sec === sec; }), done = qs.filter(function (x) { var s = G.reviewStatus(x.id); return s === "independent" || s === "mastered"; }).length;
      h += '<div class="card"><div class="card-h"><h3>' + sec + ". " + esc(SECTIONS[sec]) + '</h3><span class="tiny muted">' + done + "/" + qs.length + " solved independently</span></div>" + F.ui.bar(done / qs.length) +
        '<div class="rv-list">' + qs.map(function (x) {
          var s = G.reviewStatus(x.id), rel = G.related(x.id);
          return '<div class="rv-row"><span class="rv-st ' + STATUS_CLS[s] + '">' + G.REVIEW_LABEL[s] + '</span><a href="' + hashFor("review", "", x.id) + '"><strong>' + esc(x.rq.replace("R", "")) + "</strong> " + esc(x.title) + "</a>" +
            (rel.length ? '<span class="tiny muted">Related: ' + rel.map(function (y) { var ry = G.rec(y.id); return '<a href="' + hashFor("endless", "", y.id) + '">' + esc(y.title) + "</a>" + (ry && ry.indep ? " ✓" : ""); }).join(" · ") + "</span>" : "") + "</div>";
        }).join("") + "</div></div>";
    });
    el.innerHTML = h;
  }

  /* ---------------------------------------------------------------- exam simulation */
  function exam(el, q, fns) {
    var g = st(), ae = g.activeExam;
    if (q.report != null && g.exams[+q.report]) return examReport(el, +q.report);
    if (!ae) return examSetup(el, q);
    PY.load().catch(function () {}); GE.preload();
    if (GRADING) { el.innerHTML = header("exam") + '<div class="card"><h2>Grading…</h2></div>'; return; }
    if (Date.now() >= ae.start + ae.durMin * 60000) return finishExam(el, true);
    var x = G.byId(ae.qs[ae.cur]) || G.byId(ae.qs[0]);
    var h = header("exam") + '<div class="exam-bar"><strong>' + esc(ae.title) + '</strong><div class="row qnav">' + ae.qs.map(function (id, i) {
      var a = ae.answers[id], xx = G.byId(id), done = a != null && a.trim() && a.trim() !== starterRaw(xx).trim();
      return '<button class="btn sm' + (i === ae.cur ? " on" : "") + (done ? " answered" : "") + '" data-q="' + i + '" aria-label="Question ' + (i + 1) + (done ? " (answered)" : "") + '">' + (i + 1) + "</button>";
    }).join("") + '</div><span class="x-clock mono" id="exClock" aria-live="off"></span><button class="btn primary" id="exFinish">Submit exam</button></div>' +
      '<p class="tiny muted">Allowed: the official reference sheet and the data structures (📖 Reference). No hints, feedback or solutions until you submit. ' + (ae.strict ? "Strict mode: code can't be run." : "Run shows output and raw Python errors only.") + " Answers save automatically.</p>" +
      '<div id="ws"></div>';
    el.innerHTML = h;
    workspace(el.querySelector("#ws"), x, {exam: true, strict: ae.strict, mode: "exam", initial: ae.answers[x.id] != null ? ae.answers[x.id] : null,
      save: function (v) { ae.answers[x.id] = v; F.store.saveSoon(); var b = el.querySelector('[data-q="' + ae.cur + '"]'); if (b) b.classList.toggle("answered", !!v.trim() && v.trim() !== starterRaw(x).trim()); }}, fns);
    el.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () { F.store.save(); ae.cur = +b.getAttribute("data-q"); F.store.save(); F.render(); }; });
    el.querySelector("#exFinish").onclick = function () {
      var open = ae.qs.filter(function (id) { var a = ae.answers[id]; return !(a != null && a.trim() && a.trim() !== starterRaw(G.byId(id)).trim()); }).length;
      F.ui.confirm("Submit the exam now?" + (open ? " " + open + " question" + (open === 1 ? " is" : "s are") + " still unanswered." : ""), function () { F.store.save(); finishExam(el, false); });
    };
    var clock = el.querySelector("#exClock");
    function tick() {
      var left = Math.max(0, ae.start + ae.durMin * 60000 - Date.now()), m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
      clock.textContent = "⏱ " + m + ":" + U.pad(s); clock.classList.toggle("low", left < 5 * 60000);
      if (left <= 0) { clearInterval(iv); F.store.save(); finishExam(el, true); }
    }
    var iv = setInterval(tick, 1000); tick();
    fns.push(function () { clearInterval(iv); F.store.save(); });
  }
  function examSetup(el, q) {
    var g = st(), pick = q.pick || "pf1", d = F.P && F.P.deadline("prog-exam");
    var h = header("exam") + '<div class="card"><h2>Final exam simulation</h2>' +
      '<p class="small">Like the real exam: problem text, a Python editor, a timer, the <strong>official reference sheet</strong> and the data structures. No hints, no feedback, no solutions and no suggestions until you submit. Afterwards you get a report and targeted practice.</p>' +
      '<div class="ex-pick">' + G.EXAMS.map(function (e) {
        return '<label class="ex-opt"><input type="radio" name="exam" value="' + e.id + '"' + (e.id === pick ? " checked" : "") + "><span><strong>" + esc(e.title) + '</strong><span class="tiny muted">' + e.qs.length + " questions · " + e.qs.map(function (id) { return esc(G.byId(id).title); }).join(" · ") + "</span></span></label>";
      }).join("") + "</div>" +
      '<div class="row" style="margin:.6rem 0"><label class="small">Time limit <input type="number" id="exMin" min="5" max="240" step="5" value="' + (g.settings.examMin || 60) + '" style="width:5rem"> minutes</label>' +
      '<label class="small"><input type="checkbox" id="exStrict"' + (g.settings.strictExam ? " checked" : "") + "> Strict: no running code (paper-like)</label></div>" +
      '<p class="tiny muted">The real exam\'s length and number of questions are not confirmed. ' + (d && d.date ? "Your planner has it on " + esc(U.dayName(d.date, true)) + (d.time ? ", " + esc(d.time) + (d.end ? "–" + esc(d.end) : "") : "") + ". " : "") + "Practice finals use verified exercises from the bank; the default 60 minutes is only a starting point.</p>" +
      '<button class="btn primary big" id="exStart">Start the exam →</button></div>';
    var past = g.exams.slice().reverse();
    if (past.length) h += '<div class="card"><h3>Past simulations</h3><table class="tbl"><thead><tr><th>When</th><th>Exam</th><th>Score</th><th>Time used</th><th></th></tr></thead><tbody>' + past.map(function (e) {
      var i = g.exams.indexOf(e);
      return "<tr><td>" + esc(new Date(e.ts).toLocaleString()) + "</td><td>" + esc(e.title) + (e.strict ? ' <span class="pill">strict</span>' : "") + "</td><td><strong>" + Math.round(e.score * 100) + "%</strong></td><td>" + U.dur(e.usedSec / 60) + " of " + e.durMin + 'm</td><td><a href="#/prog?v=exam&report=' + i + '">Report</a></td></tr>';
    }).join("") + "</tbody></table></div>";
    el.innerHTML = h;
    el.querySelector("#exStart").onclick = function () {
      var id = el.querySelector('input[name="exam"]:checked').value, e = G.EXAMS.filter(function (z) { return z.id === id; })[0];
      var min = Math.max(5, Math.min(240, +el.querySelector("#exMin").value || 60)), strict = el.querySelector("#exStrict").checked;
      g.settings.examMin = min; g.settings.strictExam = strict;
      g.activeExam = {id: e.id, title: e.title, qs: e.qs.slice(), start: Date.now(), durMin: min, strict: strict, answers: {}, cur: 0};
      F.store.save(); F.go("#/prog?v=exam");
    };
  }
  function finishExam(el, auto) {
    var g = st(), ae = g.activeExam; if (!ae || GRADING) return;
    GRADING = true;
    el.innerHTML = header("exam") + '<div class="card"><h2>' + (auto ? "Time's up — grading your answers" : "Grading your answers") + '</h2><div id="gprog" class="gx-loading"></div></div>';
    var per = [], i = 0, prog = el.querySelector("#gprog");
    function step() {
      if (i >= ae.qs.length) return done();
      var id = ae.qs[i], x = G.byId(id), raw = ae.answers[id], answered = raw != null && raw.trim() && raw.trim() !== starterRaw(x).trim();
      if (prog) prog.innerHTML = loadText(PY.status(), "Question " + (i + 1) + " of " + ae.qs.length + "…");
      if (!answered) { per.push({id: id, passed: 0, total: x.tests.length, answered: false, code: raw || ""}); i++; return step(); }
      PY.json("tests", {code: codeOf(x, raw), ex: x, which: "all"}).then(function (t) {
        G.onSubmit(id, t, {mode: "exam", x: ae.id + "@" + ae.start});
        per.push({id: id, passed: t.passed, total: t.total, answered: true, code: raw, tags: t.tags,
          err: t.error ? {type: t.error.type, line: t.error.line, simple: t.error.simple, tip: t.error.tip} : null, fb: (t.feedback || []).map(function (f) { return f.msg; }).slice(0, 2),
          fails: t.results.map(function (r, k) { r._t = x.tests[k]; return r; }).filter(function (r) { return !r.ok; }).slice(0, 3).map(function (r) { return {name: r.name || (r._t && (r._t.call || (r._t.do || "").split("\n")[0])) || "", hidden: r.hidden, err: r.error ? r.error.type + ": " + r.error.simple : null, f: (r.fails || []).slice(0, 2).map(function (f) { return {w: f.what, e: String(f.expected).slice(0, 400), g: String(f.got).slice(0, 400)}; })}; })});
      }).catch(function (e) { per.push({id: id, passed: 0, total: x.tests.length, answered: true, code: raw, err: {type: "Stopped", simple: e.message}}); })
        .then(function () { i++; step(); });
    }
    function done() {
      var score = per.reduce(function (s, p) { return s + (p.total ? p.passed / p.total : 0); }, 0) / per.length;
      g.exams.push({id: ae.id, title: ae.title, start: ae.start, ts: Date.now(), durMin: ae.durMin, usedSec: Math.round((Math.min(Date.now(), ae.start + ae.durMin * 60000) - ae.start) / 1000), strict: ae.strict, auto: !!auto, score: score, per: per});
      g.activeExam = null; GRADING = false; F.store.save();
      F.go("#/prog?v=exam&report=" + (g.exams.length - 1));
    }
    step();
  }
  function examReport(el, idx) {
    var g = st(), e = g.exams[idx], weak = e.per.filter(function (p) { return p.passed < p.total; }).map(function (p) { return p.id; });
    var h = header("exam") + '<div class="card"><div class="card-h"><h2>' + esc(e.title) + " — " + Math.round(e.score * 100) + '%</h2><span class="tiny muted">' + esc(new Date(e.ts).toLocaleString()) + " · " + U.dur(e.usedSec / 60) + " of " + e.durMin + " min" + (e.auto ? " · submitted when time ran out" : "") + (e.strict ? " · strict" : "") + "</span></div>" +
      '<p class="small">Score = share of tests passed, averaged over the questions. ' + (weak.length ? weak.length + " question" + (weak.length === 1 ? "" : "s") + " to work on." : "Every question passed all tests. 🎉") + "</p>" +
      '<div class="row">' + (weak.length ? '<button class="btn primary" id="target">Targeted practice on these weak spots →</button>' : "") + '<a class="btn" href="#/prog?v=exam">Back to exam setup</a></div></div>';
    e.per.forEach(function (p, i) {
      var x = G.byId(p.id); if (!x) return;
      var ok = p.passed === p.total;
      h += '<div class="card"><div class="card-h"><h3>' + (i + 1) + ". " + esc(x.title) + '</h3><span class="' + (ok ? "good" : "bad") + '"><strong>' + p.passed + "/" + p.total + "</strong> tests" + (p.answered ? "" : " — not answered") + "</span></div>";
      if (p.err) h += errHtml(p.err);
      (p.fails || []).forEach(function (f) {
        h += '<div class="gx-fail"><div class="tiny muted">✗ ' + esc(f.hidden ? "Hidden test" + (f.name ? ": " + f.name : "") : f.name || "Test") + "</div>" + (f.err && !(p.err && f.err === p.err.type + ": " + p.err.simple) ? '<div class="small">' + esc(f.err) + "</div>" : "") +
          f.f.map(function (z) { return '<div class="gx-cmp"><div><div class="tiny muted">Expected — ' + esc(z.w) + "</div><pre>" + esc(z.e) + '</pre></div><div><div class="tiny muted">Your result</div><pre>' + esc(z.g) + "</pre></div></div>"; }).join("") + "</div>";
      });
      if (p.fb && p.fb.length) h += '<ul class="gx-fb">' + p.fb.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul>";
      h += F.ui.more("Your answer", '<pre class="code">' + F.hl(codeOf(x, p.code || "")) + "</pre>") + F.ui.more("Model solution", '<pre class="code">' + F.hl(solCode(x)) + '</pre><div class="small">' + md(x.why) + "</div>") +
        '<a class="small" href="' + hashFor(x.t === "review" ? "review" : "endless", "", x.id) + '">Practise this question →</a></div>';
    });
    el.innerHTML = h;
    var tb = el.querySelector("#target"); if (tb) tb.onclick = function () { G.targeted(weak); F.go(hashFor("weak")); };
  }

  /* ---------------------------------------------------------------- IDLE shell */
  var GUIDED = {
    fresh: ["from marist_exchange_baseline_code import *", "LoadSystem()", 'CreateAccount("M300", "Sally Seller", "sally.seller@marist.edu", "lamp123", "Seller")', 'roger = SuperAdmin("SA100", "secret")', 'roger.approve_account("M300")',
      'seller = Seller("M300", "lamp123")', 'seller.add_item("I300", "Desk Lamp", "LED desk lamp", 25.00, "lamp.jpg")', 'roger.approve_item("I300")', 'CreateAccount("M301", "Ben Buyer", "ben.buyer@marist.edu", "buy123", "Buyer")',
      'roger.approve_account("M301")', 'buyer = Buyer("M301", "buy123")', 'buyer.search_items("lamp")', 'buyer.buy_item("I300")', "ShowAllItems()"],
    other: ["from marist_exchange_baseline_code import *", "LoadSystem()", "ShowAllMembers()", "ShowAllItems()", 'Member.find_item("I201")']
  };
  function shell(el, q, fns) {
    var g = st(), scns = (F.gymMeta && F.gymMeta.scenarios) || [], exam = !!g.activeExam;
    if (!scns.some(function (s) { return s.id === SH.scn; })) SH.scn = scns[0].id;
    var scn = scns.filter(function (s) { return s.id === SH.scn; })[0], insp = SH.insp && !exam;
    PY.load().catch(function () {});
    var steps = GUIDED[scn.id] || GUIDED.other;
    var h = header("shell") + '<div class="card"><div class="row between"><div class="row"><label class="small">Scenario <select id="scn">' + scns.map(function (s) { return '<option value="' + s.id + '"' + (s.id === SH.scn ? " selected" : "") + ">" + esc(s.title) + "</option>"; }).join("") + "</select></label>" +
      '<button class="btn sm" id="shReset">↺ Reset Scenario</button>' + (exam ? '<span class="tiny muted">Inspector hidden during an exam simulation.</span>' : '<label class="small"><input type="checkbox" id="shInsp"' + (insp ? " checked" : "") + "> Inspector</label>") + "</div>" +
      '<span class="tiny muted">Like IDLE: one line, Enter. ↑/↓ history. Blank line ends a block.</span></div><div class="tiny muted">' + md(scn.note) + "</div></div>" +
      '<div class="sh-grid' + (insp ? " insp" : "") + '"><div class="card sh-con"><pre class="sh-log" id="shLog" aria-live="polite"></pre><div class="sh-inrow"><span class="sh-p" id="shP">&gt;&gt;&gt;</span><input id="shIn" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Python shell input"><button class="btn sm danger" id="shStop" hidden>■ Stop</button></div></div>' +
      (insp ? '<aside class="card sh-insp" id="shInsp2"><div class="tiny muted">Run a command to see Members, Items, objects and CSV files.</div></aside>' : "") + "</div>" +
      '<div class="card"><h3>' + (scn.id === "fresh" ? "Guided: the review's full workflow" : "Starting commands") + '</h3><p class="tiny muted">' + (scn.id === "fresh" ? "Seller account → approval → item → item approval → buyer → purchase. This order was checked by running it on the professor's baseline code (buy_item is Finals HQ's practice version from the specification). Click a line to put it in the prompt, then press Enter." : "Click a line to put it in the prompt, then press Enter.") + "</p>" +
      '<ol class="sh-steps">' + steps.map(function (s, i) { return '<li><button class="btn sm mono" data-step="' + i + '">' + esc(s) + "</button></li>"; }).join("") + "</ol></div>";
    el.innerHTML = h;
    var log = el.querySelector("#shLog"), inp = el.querySelector("#shIn"), pr = el.querySelector("#shP"), stopB = el.querySelector("#shStop"), inspEl = el.querySelector("#shInsp2");
    function paintLog() { log.innerHTML = SH.log.map(function (l) { return '<span class="sl-' + l.k + '">' + esc(l.t) + "</span>"; }).join(""); log.scrollTop = log.scrollHeight; pr.textContent = SH.more ? "..." : ">>>"; }
    function add(k, t) { if (t) SH.log.push({k: k, t: t.slice(-8000)}); if (SH.log.length > 400) SH.log = SH.log.slice(-400); }
    function reset(note) {
      SH.more = false; SH.busy = true;
      return PY.call("shell_reset", scn.files).then(function () { SH.gen = PY.status().gen; add("sys", (note || "=== Scenario: " + scn.title + " ===") + "\n"); SH.busy = false; paintLog(); refreshInsp(); })
        .catch(function (e) { SH.busy = false; add("err", e.message + "\n"); paintLog(); });
    }
    function refreshInsp() { if (!inspEl) return; PY.json("shell_state").then(function (s) { if (inspEl.isConnected) inspEl.innerHTML = inspHtml(s); }).catch(function () {}); }
    function push(line) {
      if (SH.busy) return;
      if (line.trim()) SH.hist.push(line); SH.hi = SH.hist.length;
      var pre = SH.gen !== PY.status().gen || SH.gen < 0 ? reset(SH.gen < 0 ? null : "=== Python was restarted, so the scenario started over ===") : Promise.resolve();
      pre.then(function () {
        add("in", (SH.more ? "... " : ">>> ") + line + "\n"); paintLog();
        SH.busy = true; stopB.hidden = false;
        return PY.json("shell_push", line).then(function (r) {
          SH.more = r.more; add("out", r.out);
          if (r.error) add("err", r.error.type + (r.error.msg ? ": " + r.error.msg : "") + "\n   → " + r.error.simple + (r.error.tip ? "\n   Tip: " + r.error.tip : "") + "\n");
          if (!r.more) refreshInsp();
        }).catch(function (e) { SH.more = false; add("err", (e.stopped ? "Stopped. Python restarted, so the shell state is gone — press Reset Scenario or type a command to start over." : e.message) + "\n"); SH.gen = -2; });
      }).then(function () { SH.busy = false; stopB.hidden = true; paintLog(); inp.focus(); });
    }
    inp.onkeydown = function (e) {
      if (e.key === "Enter") { e.preventDefault(); var v = inp.value; inp.value = ""; push(v); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (SH.hi > 0) { SH.hi--; inp.value = SH.hist[SH.hi] || ""; } }
      else if (e.key === "ArrowDown") { e.preventDefault(); if (SH.hi < SH.hist.length) { SH.hi++; inp.value = SH.hist[SH.hi] || ""; } }
      else if (e.key === "Tab") { e.preventDefault(); inp.value += "    "; }
    };
    stopB.onclick = function () { PY.stop(); };
    el.querySelector("#scn").onchange = function () { SH.scn = this.value; SH.log = []; SH.gen = -1; F.render(); };
    el.querySelector("#shReset").onclick = function () { SH.log = []; reset(); };
    var ib = el.querySelector("#shInsp"); if (ib) ib.onchange = function () { SH.insp = ib.checked; F.render(); };
    el.querySelectorAll("[data-step]").forEach(function (b) { b.onclick = function () { inp.value = steps[+b.getAttribute("data-step")]; inp.focus(); }; });
    paintLog();
    if (SH.gen < 0 || SH.gen !== PY.status().gen) { if (!SH.log.length || SH.gen === -1) { SH.log = []; reset(); } } else refreshInsp();
    inp.focus();
  }
  function inspHtml(s) {
    function tbl(rows, cols, idxStatus) {
      if (!rows) return '<div class="tiny muted">Not imported yet — run <code>from marist_exchange_baseline_code import *</code> and <code>LoadSystem()</code>.</div>';
      if (!rows.length) return '<div class="tiny muted">(empty list)</div>';
      return '<div class="tbl-wrap"><table class="tbl tiny"><thead><tr>' + cols.map(function (c0, i) { return "<th>[" + i + "] " + esc(c0) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.map(function (r) {
        return "<tr>" + r.map(function (v, i) { var t = String(v); if (i === 3 && cols[3] === "hashed_pw") t = t.slice(0, 8) + "…"; return "<td" + (i === idxStatus ? ' class="st-' + esc(t) + '"' : "") + ">" + esc(t) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
    }
    var h = "<h4>Members</h4>" + tbl(s.members, ["memberID", "name", "email", "hashed_pw", "role", "status"], 5) +
      "<h4>Items</h4>" + tbl(s.items, ["itemID", "name", "description", "price", "imageName", "sellerID", "status"], 6) +
      "<h4>Objects you created</h4>" + (s.objects.length ? "<ul class=\"small\">" + s.objects.map(function (o) { return "<li><code>" + esc(o.name) + "</code> = " + esc(o.cls) + " (memberID " + esc(o.memberID) + ", role " + esc(o.role) + ", status " + esc(o.status) + ")</li>"; }).join("") + "</ul>" : '<div class="tiny muted">None yet. Example: <code>roger = SuperAdmin("SA100", "secret")</code></div>') +
      "<h4>CSV files</h4>" + Object.keys(s.files).filter(function (n) { return /\.csv$/i.test(n); }).map(function (n) { return '<div class="tiny muted">' + esc(n) + '</div><pre class="code tiny-code">' + (esc(s.files[n]) || '<span class="muted">(empty)</span>') + "</pre>"; }).join("");
    return h;
  }

  /* ---------------------------------------------------------------- stats & mistakes */
  function stats(el, q, fns) {
    var g = st(), sub = g.log.filter(function (e) { return e.ev === "submit"; }), pass = sub.filter(function (e) { return e.pass; }).length;
    var hints = 0, sols = 0; Object.keys(g.ex).forEach(function (id) { var r = g.ex[id]; if (r.everSol) sols++; });
    sub.forEach(function (e) { if (e.hints) hints++; });
    var s = G.summary(), rec = G.recurring();
    var h = header("stats");
    if (!sub.length) h += '<div class="notice info">No submits yet — these numbers fill in as you practise. Nothing here is estimated.</div>';
    h += '<div class="grid g4">' + [["Submits", sub.length], ["Passed submits", sub.length ? pass + " (" + U.pct(pass / sub.length) + ")" : "—"], ["Exercises solved", s.solved + " / " + G.bank.length], ["Solved without help", s.indep],
      ["Submits after a hint", hints], ["Solutions viewed", sols], ["Active coding time", U.dur(s.minutes)], ["Day streak", s.streak]].map(function (k) { return '<div class="card"><div class="tiny muted">' + k[0] + '</div><div class="kpi">' + esc(k[1]) + "</div></div>"; }).join("") + "</div>";
    h += '<div class="grid g2"><div class="card"><div class="card-h"><h2>Recurring mistakes</h2><a class="btn sm" href="' + hashFor("weak") + '">Practise weak spots →</a></div>' +
      (rec.length ? '<table class="tbl"><thead><tr><th>Mistake</th><th>Times</th></tr></thead><tbody>' + rec.slice(0, 12).map(function (r) { return "<tr><td>" + esc(r.label) + "</td><td>" + r.n + "</td></tr>"; }).join("") + "</tbody></table>" : '<p class="small muted">No tagged mistakes yet.</p>') +
      '<p class="tiny muted">Counted from failed submits, by the grader\'s fixed rules (e.g. print instead of return, capitalized status).</p></div>' +
      '<div class="card"><h2>By topic</h2><table class="tbl"><thead><tr><th>Topic</th><th>Level</th><th>Solved</th><th>Alone</th><th>Recent fails</th></tr></thead><tbody>' + G.TOPICS.map(function (t) {
        var i = G.topicInfo(t); return "<tr><td>" + esc(G.topicName(t)) + "</td><td>" + i.level + "</td><td>" + i.solvedDistinct + "/" + i.total + "</td><td>" + i.indepDistinct + "</td><td>" + (i.attempts ? U.pct(i.failRate) : "—") + "</td></tr>";
      }).join("") + "</tbody></table></div></div>";
    var recent = g.log.filter(function (e) { return e.ev === "submit" || e.ev === "solution" || e.ev === "skip"; }).slice(-15).reverse();
    h += '<div class="card"><h2>Recent activity</h2>' + (recent.length ? '<table class="tbl"><thead><tr><th>When</th><th>Exercise</th><th>Result</th></tr></thead><tbody>' + recent.map(function (e) {
      var x = G.byId(e.id); if (!x) return "";
      var res = e.ev === "solution" ? "viewed the solution" : e.ev === "skip" ? "skipped" : e.pass ? '<span class="good">passed</span>' + (e.assisted ? " (with help)" : "") + (e.mode === "exam" ? " · exam" : "") : '<span class="bad">' + e.p + "/" + e.tot + "</span>" + ((e.tags || []).length ? ' <span class="tiny muted">' + esc((e.tags || []).map(function (t) { return G.TAGS[t] || t; }).slice(0, 2).join(", ")) + "</span>" : "");
      return "<tr><td>" + esc(new Date(e.ts).toLocaleString([], {month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"})) + '</td><td><a href="' + hashFor("endless", "", e.id) + '">' + esc(x.title) + "</a></td><td>" + res + "</td></tr>";
    }).join("") + "</tbody></table>" : '<p class="small muted">Nothing yet.</p>') + "</div>";
    if (g.exams.length) h += '<div class="card"><h2>Exam simulations</h2><table class="tbl"><tbody>' + g.exams.slice().reverse().map(function (e) { var i = g.exams.indexOf(e); return "<tr><td>" + esc(new Date(e.ts).toLocaleDateString()) + "</td><td>" + esc(e.title) + "</td><td><strong>" + Math.round(e.score * 100) + '%</strong></td><td><a href="#/prog?v=exam&report=' + i + '">Report</a></td></tr>'; }).join("") + "</tbody></table></div>";
    el.innerHTML = h;
  }

  /* ---------------------------------------------------------------- reference page */
  function data(el, q, fns) {
    el.innerHTML = header("data") + '<div class="grid g2"><div class="card ref-page" id="refPage"></div><div class="card"><h2>Members and Items rows</h2>' + R.dataHtml("baseline", false) +
      '<div class="notice small">All statuses are lowercase in the code: <code>pending</code>, <code>approved</code>, <code>disabled</code>, <code>sold</code>, <code>removed</code>. Roles are capitalized: <code>Buyer</code>, <code>Seller</code>, <code>Administrator</code>, <code>SuperAdmin</code>.</div>' +
      '<h3>What the IDLE scenarios start with</h3><ul class="small">' + ((F.gymMeta && F.gymMeta.scenarios) || []).map(function (s) { return "<li><strong>" + esc(s.title) + "</strong> — " + esc(s.note.replace(/\*\*/g, "")) + "</li>"; }).join("") + '</ul><a class="btn sm" href="#/prog?v=shell">Open the IDLE shell →</a>' +
      '<p class="tiny muted">Behaviour notes come from reading the professor\'s baseline file. ShowLandingPage, buy_item and remove_account are only in the specification, not in that file — Finals HQ adds practice versions (orange notes), and their printed messages are Finals HQ\'s own wording.</p></div></div>';
    refPanel(el.querySelector("#refPage"), "baseline", false, {});
  }
  /* shared with js/views/progpaper.js (handwritten, first-attempt, mental execution, paper finals) */
  F.gymUI = {header: header, refPanel: refPanel, probHtml: probHtml, givenHtml: givenHtml, starterRaw: starterRaw, solCode: solCode, codeOf: codeOf, hashFor: hashFor, wirePill: wirePill, errHtml: errHtml, testsHtml: testsHtml, failHtml: failHtml, loadText: loadText, SECTIONS: SECTIONS, KIND: KIND, kpi: kpi};
})();

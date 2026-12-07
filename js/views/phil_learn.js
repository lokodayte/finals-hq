/* Philosophy learning UI: dashboard, guided lessons (11 steps), quick review, review queue,
   comparison trainer, answer-writing trainer, Essential Exam Preparation, index-card builder.
   Uses F.PG (js/philstate.js) for all state. Every button is backed by real content in js/content/phil_*.js. */
(function () {
  var F = FHQ, U = F.u, E = F.E, G = F.PG, PL = F.PL = {};
  function il(s) { return U.esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>"); }
  function L(id) { return G.L(id); }
  function srcLabel(s) {
    return {teach: '<span class="srcl teach">🧪 Teaching example (invented)</span>', reading: '<span class="srcl read">📖 From the reading (paraphrased)</span>', notes: '<span class="srcl notes">🗒️ From your course notes (standard summary)</span>'}[s] || "";
  }
  function replySrc(s) {
    return {reading: '<span class="srcl read">📖 Reply given in the reading</span>', notes: '<span class="srcl notes">🗒️ Reply from your course notes</span>', teach: '<span class="srcl teach">🧪 Possible reply — written for teaching, not from the reading</span>'}[s] || "";
  }
  function statusChip(id) { var s = G.STATUS[G.status(id)]; return '<span class="stchip st-' + G.status(id) + '" title="' + U.esc(G.statusWhy(id)) + '">' + s[0] + " " + s[1] + "</span>"; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function order(n, seed) { var a = []; for (var i = 0; i < n; i++) a.push(i); var h = hash(seed); for (var j = n - 1; j > 0; j--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; var k = h % (j + 1), t = a[j]; a[j] = a[k]; a[k] = t; } return a; }
  PL.inSession = function () { var s = F.S.phil.g.session; return s && !s.done ? s : null; };

  /* ---------- multiple-choice widget (options shuffled deterministically; explanations for every wrong option) ---------- */
  function mcq(host, x, opt) {
    opt = opt || {};
    var ord = order(x.o.length, opt.seed || x.q), picked = null;
    function draw() {
      var h = '<div class="mq"><div class="mq-q">' + il(x.q) + '</div><div class="mq-o" role="group">' + ord.map(function (i, d) {
        var cls = picked == null ? "" : i === x.a ? " right" : i === picked ? " wrong" : " dim";
        return '<button class="mq-b' + cls + '" data-i="' + i + '"' + (picked != null ? " disabled" : "") + '><span class="mq-l">' + "ABCD"[d] + "</span><span>" + il(x.o[i]) + "</span></button>";
      }).join("") + "</div>";
      if (picked != null && opt.feedback !== false) {
        var ok = picked === x.a;
        h += '<div class="fb ' + (ok ? "ok" : "no") + '">' + (ok ? "✓ Correct. " + il(x.why) : "✗ Not quite.<div class=\"small\"><strong>Why your answer is wrong:</strong> " + il((x.no && x.no[picked]) || "It does not match what the philosopher argues.") + '</div><div class="small"><strong>Why “' + il(x.o[x.a]) + '” is right:</strong> ' + il(x.why) + "</div>") + "</div>";
      }
      if (picked == null && opt.skip) h += '<button class="btn sm ghost mq-skip">Skip for now (recorded as skipped, not learned)</button>';
      host.innerHTML = h + "</div>";
      host.querySelectorAll(".mq-b").forEach(function (b) { b.onclick = function () { if (picked != null) return; picked = +b.getAttribute("data-i"); draw(); if (opt.onAnswer) opt.onAnswer(picked === x.a, picked); }; });
      var sk = host.querySelector(".mq-skip"); if (sk) sk.onclick = function () { if (opt.onSkip) opt.onSkip(); };
      if (F.gloss) F.gloss(host, {wordsOnly: picked == null});
    }
    draw();
  }
  PL.mcq = mcq;
  function bankX(q) { // existing bank question → widget shape
    var p = q.parts[0];
    if (p.type === "tf") return {q: p.prompt, o: ["True", "False"], a: p.answer ? 0 : 1, why: p.why || q.solution, no: null, tf: true};
    return {q: p.prompt, o: p.choices, a: p.answer, why: q.solution, no: p.no};
  }

  /* ---------- session banner ---------- */
  PL.sessionBar = function () {
    var s = PL.inSession(); if (!s) return "";
    return '<div class="sess"><div><strong>⏱️ ' + s.mins + '-minute session</strong> · step ' + (s.i + 1) + " of " + s.steps.length + '</div><ol class="sess-l">' + s.steps.map(function (st, i) { return '<li class="' + (i < s.i ? "done" : i === s.i ? "now" : "") + '"><a href="' + st.href + '">' + U.esc(st.label) + "</a> <span class=\"tiny muted\">" + st.mins + " min</span></li>"; }).join("") + '</ol><div class="row"><button class="btn sm primary" data-sess="next">✓ Step done → next</button><button class="btn sm" data-sess="end">End session</button></div></div>';
  };
  PL.wireSession = function (root, rerender) {
    root.querySelectorAll("[data-sess]").forEach(function (b) { b.onclick = function () {
      if (b.getAttribute("data-sess") === "end") { F.ui.toast(G.sessionEnd() ? "Session ended — the timer is paused." : "Session ended.", "info"); rerender(); return; }
      G.sessionNext(); var s = F.S.phil.g.session; if (s && !s.done && s.steps[s.i]) F.go(s.steps[s.i].href); else { G.sessionEnd(); rerender(); }
    }; });
  };

  /* =========================================================== DASHBOARD */
  PL.dashboard = function (b) {
    var d = F.P.deadline("phil-exam"), nx = G.next(), ids = G.topics(), all = F.philThinkers.map(function (t) { return t.id; });
    var weak = G.weakConcepts(), words = G.forgotten(), due = G.queue().length, remaining = ids.filter(function (id) { return G.status(id) === "none" || G.status(id) === "learning"; });
    var mleft = ids.reduce(function (s, id) { return s + G.minutesLeft(id); }, 0);
    var h = PL.sessionBar();
    h += '<div class="pd-top"><div class="pd-count"><div class="tiny lbl">EXAM III</div><div class="pd-big">' + (d && d.date ? U.countdown(U.deadlineDate(d)) : "date not set") + '</div><div class="tiny muted">' + (d && d.date ? U.esc(U.dayName(d.date, true)) + " · " + U.fmt12(d.time) : "") + "</div></div>" +
      '<a class="pd-now" href="' + nx.href + '"><span class="tiny lbl">STUDY THIS NOW</span><span class="pd-t">' + U.esc(nx.title) + '</span><span class="small">' + U.esc(nx.why) + '</span><span class="btn primary">Start' + (nx.mins ? " · ≈ " + Math.max(1, Math.round(nx.mins)) + " min" : "") + " →</span></a></div>";
    h += '<div class="pd-sess"><span class="small"><strong>How much time do you have?</strong></span>' + [5, 15, 30, 45, 60].map(function (m) { return '<button class="btn sm" data-min="' + m + '">' + m + " min</button>"; }).join("") + '<span class="tiny muted">Builds a plan from your weak spots and starts the focus timer.</span></div>';
    var cont = ids.filter(function (id) { var t = G.T(id); return t.max >= 0 && t.max < 10; })[0] || (F.S.phil.g.last && F.S.phil.g.last.topic) || ids[0];
    var fresh = G.essentialOrder().filter(function (id) { return G.status(id) === "none"; })[0];
    var acts = [
      ["▶️", "Continue learning", cont ? G.name(cont) + " · step " + (G.T(cont).stage + 1) : "", "#/phil?tab=learn&t=" + cont + "&m=guide"],
      ["🌱", "Learn a new topic", fresh ? G.name(fresh) : "all started ✓", fresh ? "#/phil?tab=learn&t=" + fresh + "&m=guide" : "#/phil?tab=learn"],
      ["🔁", "Review my mistakes", weak.length + " concept" + (weak.length === 1 ? "" : "s") + " · " + E.unresolved("phil").length + " practice", "#/phil?tab=review&only=mistakes"],
      ["🏷️", "Quick vocabulary review", words.length + " word" + (words.length === 1 ? "" : "s") + " to relearn", "#/phil?tab=review&only=words"],
      ["⚖️", "Compare philosophers", "6 comparisons", "#/phil?tab=compare"],
      ["🎯", "Take a practice exam", "timed, like the real one", "#/exams?subject=phil"],
      ["🗂️", "Prepare my index card", F.S.phil.cardItems.length + " items", "#/phil?tab=card"],
      ["📚", "Open full notes", "every detail", "#/phil?tab=learn&t=" + (cont || "relativism") + "&m=notes"]];
    h += '<div class="pd-acts">' + acts.map(function (a) { return '<a class="pd-a" href="' + a[3] + '"><span class="e">' + a[0] + "</span><span><strong>" + a[1] + '</strong><span class="tiny muted">' + U.esc(a[2]) + "</span></span></a>"; }).join("") + "</div>";
    var rec = G.recommendations();
    if (rec.length) h += '<div class="section-t">🎯 What I need to review</div><div class="stack">' + rec.slice(0, 4).map(recHtml).join("") + "</div>";
    // readiness by topic
    var rows = all.map(function (id) { return {id: id, st: G.status(id), sc: {exam: 5, ready: 4, main: 3, practice: 1, learning: 2, none: 0}[G.status(id)]}; });
    var started = rows.filter(function (r) { return r.st !== "none" && G.inScope(r.id); });
    var strong = started.slice().sort(function (a, b) { return b.sc - a.sc; })[0], weakT = started.slice().sort(function (a, b) { return a.sc - b.sc; })[0];
    h += '<div class="section-t">📈 Readiness by topic <span class="tiny muted" style="font-weight:500">estimates from your answers — not a grade</span></div>';
    if (strong && weakT && strong.id !== weakT.id) h += '<div class="small" style="margin-bottom:.4rem">💪 Strongest: <strong>' + U.esc(G.name(strong.id)) + "</strong> · 🧗 Needs most work: <strong>" + U.esc(G.name(weakT.id)) + "</strong></div>";
    h += '<div class="pd-topics">' + rows.map(function (r) {
      var out = !G.inScope(r.id), t = G.T(r.id);
      return '<a class="pd-tp' + (out ? " out" : "") + '" href="#/phil?tab=learn&t=' + r.id + '&m=guide"><span class="e">' + G.icon(r.id) + '</span><span class="nm">' + U.esc(G.name(r.id)) + "</span>" + (out ? '<span class="tiny muted">excluded in “What’s on it”</span>' : statusChip(r.id) + '<span class="tiny muted">' + (t.max >= 10 ? "lesson done" : "≈ " + G.minutesLeft(r.id) + " min left") + "</span>") + "</a>";
    }).join("") + "</div>";
    h += '<div class="pd-foot tiny muted">' + remaining.length + " topic" + (remaining.length === 1 ? "" : "s") + " still to learn · ≈ " + Math.round(mleft / 6) / 10 + " h of guided lessons left · " + due + ' review items due · <a href="#/phil?tab=essential">⭐ Essential Exam Preparation</a> · ' + U.esc((F.philScope || {}).inferred ? "Scope is inferred from the syllabus, not confirmed by the professor." : "") + "</div>";
    var today = U.today(), pt = F.S.tasks.filter(function (x) { return x.subject === "phil" && x.date === today && !x.done && !x.dismissed; })[0];
    if (pt) h += '<div class="notice info small">🗓️ From your planner today: <strong>' + U.esc(pt.title) + "</strong> (" + pt.dur + " min)</div>";
    b.innerHTML = h;
    b.querySelectorAll("[data-min]").forEach(function (x) { x.onclick = function () { var m = +x.getAttribute("data-min"), r = G.startSession(m); F.ui.toast(r.timer ? "Session started — focus timer running for " + m + " min" : "Session planned (your focus timer was already running)", "good"); var s = F.S.phil.g.session; F.go(s.steps[0].href); }; });
    PL.wireSession(b, function () { PL.dashboard(b); });
  };
  function recHtml(r) {
    return '<div class="rec"><div>' + U.esc(r.text) + '</div><div class="row">' + (r.review ? '<a class="btn sm" href="' + r.review + '">📖 Review step ' + (r.stage + 1) + "</a>" : "") + '<a class="btn sm primary" href="' + r.practice + '">✏️ ' + (r.concept ? "Answer 3 new questions" : "Review them") + "</a></div></div>";
  }

  /* =========================================================== TOPIC: mode bar */
  PL.modeBar = function (id, mode) {
    var t = G.T(id);
    return '<div class="modes" role="tablist">' + [["guide", "🌱 Learn from scratch"], ["review", "⚡ Quick review"], ["notes", "📚 Full notes"]].map(function (m) {
      return '<a role="tab" aria-selected="' + (m[0] === mode) + '" class="mode' + (m[0] === mode ? " on" : "") + '" href="#/phil?tab=learn&t=' + id + "&m=" + m[0] + '">' + m[1] + "</a>";
    }).join("") + '<span class="mode-st">' + statusChip(id) + (mode === "guide" ? ' <span class="tiny muted">≈ ' + G.minutesLeft(id) + " min left" + (t.ess ? " · Essential mode" : "") + "</span>" : "") + "</span></div>";
  };
  function chips(id, mode) { return '<div class="ph-chips">' + F.philThinkers.map(function (x) { return '<a class="ph-chip' + (x.id === id ? " on" : "") + (G.inScope(x.id) ? "" : " out") + '" href="#/phil?tab=learn&t=' + x.id + "&m=" + mode + '"><span class="e">' + G.icon(x.id) + "</span>" + U.esc(G.name(x.id)) + "</a>"; }).join("") + "</div>"; }

  /* =========================================================== GUIDED LESSON */
  var helpState = {};
  PL.guide = function (b, q) {
    var id = q.t, Ls = L(id), t = G.T(id), th = F.philThinkers.filter(function (x) { return x.id === id; })[0];
    if (!Ls) { b.innerHTML = '<div class="notice">No guided lesson for this topic.</div>'; return; }
    if (q.ess === "1") { t.ess = true; G.save(); } else if (q.ess === "0") { t.ess = false; G.save(); }
    var i = q.s != null && q.s !== "" ? Math.max(0, Math.min(G.STAGES.length - 1, +q.s)) : t.stage || 0;
    G.visit(id, i);
    helpState = {ex: 0};
    var st = G.STAGES[i], R = stage[st.k](id, Ls, t);
    var h = PL.sessionBar() + chips(id, "guide") + PL.modeBar(id, "guide");
    h += '<div class="gl-top"><span class="e">' + G.icon(id) + '</span><div><div class="tiny muted">' + U.esc(th.name) + " · " + U.esc(th.date) + " " + F.ui.src(th.source) + '</div><div class="gs-name">Step ' + (i + 1) + " of " + G.STAGES.length + ": " + st.ico + " " + U.esc(st.n) + "</div></div></div>";
    if (th.source === "supp") h += '<div class="notice small">⚠️ ' + (id === "mlk" ? "Your PDF of the Letter is a scan that could not be read here. This lesson follows the standard summary in your notes — check details against the text, and don’t quote from memory." : id === "death" ? "The assigned reading (LA Chapter 4) was not provided. This lesson follows a standard summary — check it against your class notes." : "The assigned reading for this topic was not provided. This lesson follows a standard summary — check it against your class notes.") + "</div>";
    h += '<div class="gs-dots" aria-label="Lesson steps">' + G.STAGES.map(function (s, k) { return '<a href="#/phil?tab=learn&t=' + id + "&m=guide&s=" + k + '" class="gs-dot' + (k === i ? " on" : t.seen[k] ? " seen" : "") + '" title="' + (k + 1) + ". " + U.esc(s.n) + '" aria-label="Step ' + (k + 1) + ": " + U.esc(s.n) + '">' + (k + 1) + "</a>"; }).join("") + "</div>";
    h += '<div class="card gs-card" id="gsCard">' + R.html + "</div>";
    var help = R.help || {};
    h += '<div class="gs-help">' +
      '<button class="btn sm" data-h="lost">😕 I don’t understand</button>' +
      (help.examples && help.examples.length ? '<button class="btn sm" data-h="ex">🔁 Give me another example</button>' : "") +
      (help.simpler ? '<button class="btn sm" data-h="simple">🪶 Explain this more simply</button>' : "") +
      (help.academic ? '<button class="btn sm" data-h="acad">🎓 Show academic explanation</button>' : "") +
      (help.card ? '<button class="btn sm" data-h="card">🗂️ Add to index card</button>' : "") +
      '<button class="btn sm" data-h="mark">🔖 Mark for review</button></div><div id="gsExtra"></div>';
    h += '<div class="row between gs-nav">' + (i > 0 ? '<a class="btn" id="gsPrev" href="#/phil?tab=learn&t=' + id + "&m=guide&s=" + (i - 1) + '">‹ Previous</a>' : "<span></span>") +
      (i < G.STAGES.length - 1 ? '<a class="btn primary" id="gsNext" href="#/phil?tab=learn&t=' + id + "&m=guide&s=" + (i + 1) + '">Next: ' + U.esc(G.STAGES[i + 1].n) + " ›</a>" : '<a class="btn primary" href="#/phil">Back to Today ›</a>') + "</div>";
    b.innerHTML = h;
    var card = b.querySelector("#gsCard");
    if (R.wire) R.wire(card);
    if (R.gloss !== false && F.gloss) F.gloss(card, {wordsOnly: R.gloss === "words"});
    var extra = b.querySelector("#gsExtra");
    function show(title, html) { extra.innerHTML = '<div class="card alt-ex"><div class="tiny lbl">' + title + "</div>" + html + "</div>"; if (F.gloss) F.gloss(extra); extra.scrollIntoView({block: "nearest", behavior: "smooth"}); }
    b.querySelectorAll("[data-h]").forEach(function (x) { x.onclick = function () {
      var k = x.getAttribute("data-h");
      if (k === "ex") { var ex = help.examples[helpState.ex++ % help.examples.length]; show("🔁 ANOTHER EXAMPLE " + (helpState.ex) + "/" + help.examples.length, "<p>" + il(ex) + "</p>" + (help.exSrc ? srcLabel(help.exSrc) : "")); }
      if (k === "simple") show("🪶 MORE SIMPLY", "<p>" + il(help.simpler) + "</p>");
      if (k === "acad") show("🎓 ACADEMIC VERSION — the wording to aim for in the exam", "<p>" + il(help.academic) + "</p>");
      if (k === "card") { G.addCard(help.card[0], help.card[1], id); }
      if (k === "mark") { var mk = F.S.phil.g.marks; if (mk.some(function (m) { return m.topic === id && m.stage === i; })) { F.ui.toast("Already marked — it is under Review → Bookmarked steps", "info"); return; } mk.push({topic: id, stage: i, ts: Date.now()}); G.save(); F.ui.toast("Marked — you’ll find it under Review → Bookmarked steps", "good"); }
      if (k === "lost") {
        var cat = {q: "main", scene: "main", believe: "main", reason: "reasoning", check: "main", vocab: "definition", arg: "reasoning", obj: "objection", explain: "english", exam: "english", test: "main"}[st.k];
        G.logMiss({topic: id, cat: cat, c: null, src: "lost", stage: i});
        var parts = [];
        if (help.simpler) parts.push("<p><strong>In simpler words:</strong> " + il(help.simpler) + "</p>");
        var exs = help.examples && help.examples.length ? help.examples : Ls.scene.more;
        if (exs && exs.length) parts.push("<p><strong>Another example:</strong> " + il(exs[helpState.ex++ % exs.length]) + "</p>");
        parts.push('<p class="small">💡 Words with a dotted underline can be tapped for a simple meaning' + (F.S.settings.philRu !== false ? " and Russian translation" : "") + ". The key words for this topic are in step 6.</p>");
        parts.push('<p class="small muted">Noted — this step will come back in your review recommendations.</p>');
        show("😕 LET’S TRY IT ANOTHER WAY", parts.join(""));
      }
    }; });
    function key(e) { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || e.metaKey || e.ctrlKey || e.altKey || document.querySelector(".modal-bg")) return; if (e.key === "ArrowRight" && b.querySelector("#gsNext")) location.hash = b.querySelector("#gsNext").getAttribute("href"); if (e.key === "ArrowLeft" && b.querySelector("#gsPrev")) location.hash = b.querySelector("#gsPrev").getAttribute("href"); }
    document.addEventListener("keydown", key); F.cleanup = function () { document.removeEventListener("keydown", key); };
    PL.wireSession(b, function () { F.render(); });
  };

  var stage = {};
  stage.q = function (id, Ls) {
    return {html: '<div class="gs-bigq">' + U.esc(Ls.q.text) + '</div><div class="tiny lbl">WHY THIS QUESTION MATTERS</div><ul class="gs-list">' + Ls.q.why.map(function (x) { return "<li>" + il(x) + "</li>"; }).join("") + '</ul><p class="tiny muted">Read the question, think of your own answer for 10 seconds, then press Next.</p>', help: {examples: Ls.scene.more, exSrc: "teach"}};
  };
  stage.scene = function (id, Ls) {
    var s = Ls.scene;
    return {html: '<div class="row between"><h3>🎬 ' + U.esc(s.title) + "</h3>" + srcLabel(s.src) + "</div><p>" + il(s.text) + '</p><div class="gs-people">' + s.people.map(function (p) { return '<div class="gs-p"><div class="gs-pn">' + U.esc(p[0]) + '</div><div class="gs-ps">' + il(p[1]) + '</div><div class="gs-pv">→ ' + il(p[2]) + "</div></div>"; }).join("") + "</div>" + (s.note ? '<p class="small muted">ℹ️ ' + il(s.note) + "</p>" : "") +
      (id === "plato" && Ls.chain ? chainHtml(Ls.chain) : "") + (id === "death" ? timeline() : ""), help: {examples: s.more, exSrc: "teach"}};
  };
  function chainHtml(c) { return '<div class="ph-chain">' + c.map(function (x) { return '<div class="st"><div class="e">' + x[0] + "</div><strong>" + U.esc(x[1]) + '</strong><div class="tiny muted">' + U.esc(x[2]) + "</div></div>"; }).join('<div class="ar">➜</div>') + "</div>"; }
  function timeline() {
    return '<svg class="tl-svg" viewBox="0 0 640 120" role="img" aria-label="Timeline: before birth, your life, after death"><rect x="10" y="45" width="190" height="30" rx="8" class="tl-void"/><rect x="220" y="45" width="200" height="30" rx="8" class="tl-life"/><rect x="440" y="45" width="190" height="30" rx="8" class="tl-void"/>' +
      '<text x="105" y="35" class="tl-t">before birth (prenatal)</text><text x="320" y="35" class="tl-t">your life</text><text x="535" y="35" class="tl-t">after death (posthumous)</text><text x="105" y="100" class="tl-s">not regretted</text><text x="320" y="100" class="tl-s">experiences</text><text x="535" y="100" class="tl-s">feared? Lucretius: why?</text><path d="M420 60 l20 0" class="tl-a"/></svg>';
  }
  stage.believe = function (id, Ls) {
    return {html: '<ol class="gs-steps">' + Ls.believe.pts.map(function (x) { return "<li><span>" + il(x) + "</span></li>"; }).join("") + '</ol><p class="tiny muted">Test: could you explain this to a friend who never studied philosophy? If not, try “Explain this more simply.”</p>' + (id === "plato" && Ls.chain ? chainHtml(Ls.chain) : ""),
      help: {simpler: Ls.believe.simpler, academic: Ls.believe.academic, examples: Ls.scene.more, exSrc: "teach", card: [Ls.exam.def, "definition"]}};
  };
  stage.reason = function (id, Ls) {
    var r = Ls.reason;
    return {html: '<p class="small">' + il(r.intro) + '</p><ol class="gs-steps num">' + r.steps.map(function (x) { return "<li><span>" + il(x) + "</span></li>"; }).join("") + "</ol>" +
      (r.extra || []).map(function (e) { return '<div class="gs-extra"><div class="tiny lbl">' + U.esc(e[0]) + "</div><p>" + il(e[1]) + "</p></div>"; }).join("") + '<p class="small gs-link">🔗 ' + il(r.link) + "</p>",
      help: {simpler: r.simpler, academic: r.academic, examples: Ls.scene.more, exSrc: "teach", card: [G.name(id) + ": " + r.simpler, "argument"]}};
  };
  stage.check = function (id, Ls, t) {
    return {html: '<p class="small">Before more complicated material, check the main idea. Wrong answers are fine — you’ll get an explanation and a second, different question.</p><div id="ckBox"></div>', gloss: false, help: {simpler: Ls.believe.simpler},
      wire: function (el) {
        var box = el.querySelector("#ckBox");
        function run(ci) {
          if (ci >= Ls.check.length) { box.innerHTML = '<div class="notice good">✅ Checks finished. ' + summary() + " Press <strong>Next</strong> for the key words.</div>"; return; }
          var c = Ls.check[ci], rec = t.checks[ci] || (t.checks[ci] = {});
          box.innerHTML = '<div class="tiny lbl">CHECK ' + (ci + 1) + " OF " + Ls.check.length + '</div><div id="ckQ"></div><div id="ckAfter"></div>';
          mcq(box.querySelector("#ckQ"), c, {seed: id + ci, skip: true,
            onSkip: function () { rec.skipped = true; rec.first = false; G.save(); run(ci + 1); },
            onAnswer: function (ok, pick) {
              rec.first = ok; rec.skipped = false; G.answer(id, {id: "chk" + ci, tag: c.tag, c: c.c}, ok, {src: "check", qid: "chk-" + id + "-" + ci});
              var after = box.querySelector("#ckAfter");
              if (ok) { after.innerHTML = '<button class="btn primary sm">Next check ›</button>'; after.querySelector("button").onclick = function () { run(ci + 1); }; return; }
              var other = c.tag === "reasoning" ? Ls.reason.simpler : Ls.believe.simpler;
              after.innerHTML = '<div class="card alt-ex"><div class="tiny lbl">🔁 THE SAME IDEA, ANOTHER WAY</div><p>' + il(other) + '</p></div><div class="tiny lbl">NOW TRY A DIFFERENT QUESTION ON THE SAME IDEA</div><div id="ckAlt"></div>';
              if (F.gloss) F.gloss(after.querySelector(".alt-ex"));
              mcq(after.querySelector("#ckAlt"), c.alt, {seed: id + ci + "alt", skip: true,
                onSkip: function () { rec.alt = null; G.save(); run(ci + 1); },
                onAnswer: function (ok2) { rec.alt = ok2; G.answer(id, {id: "alt" + ci, tag: c.tag, c: c.c}, ok2, {src: "check", qid: "alt-" + id + "-" + ci}); var n = document.createElement("div"); n.innerHTML = '<button class="btn primary sm" style="margin-top:.5rem">Next ›</button>'; after.appendChild(n); n.querySelector("button").onclick = function () { run(ci + 1); }; }});
            }});
        }
        function summary() { var v = Ls.check.map(function (c, k) { return t.checks[k] || {}; }); var f = v.filter(function (x) { return x.first; }).length, s = v.filter(function (x) { return x.skipped; }).length; return f + " of " + Ls.check.length + " right first time" + (s ? " · " + s + " skipped" : "") + "."; }
        var startAt = 0; while (startAt < Ls.check.length && t.checks[startAt] && (t.checks[startAt].first || t.checks[startAt].alt != null || t.checks[startAt].skipped)) startAt++;
        if (startAt >= Ls.check.length && Ls.check.length) { box.innerHTML = '<div class="notice good">✅ You already did these checks: ' + summary() + '</div><button class="btn sm" id="ckRe">Try them again (practice only)</button>'; box.querySelector("#ckRe").onclick = function () { Ls.check.forEach(function (c, k) { delete t.checks[k]; }); run(0); }; }
        else run(startAt);
      }};
  };
  function vocabCard(term, id, showExam) {
    var gl = G.term(term); if (!gl) return "";
    var ru = G.ru(term), w = F.S.phil.g.words[term], mis = (F.philMis || {})[term];
    return '<div class="vc" data-term="' + U.esc(term) + '"><div class="vc-h"><strong>' + U.esc(gl.t) + "</strong>" + G.priBadge(G.pri(term)) + '</div><div class="vc-plain">' + U.esc(gl.plain) + "</div>" +
      (ru ? '<div class="vc-ru" lang="ru">🇷🇺 ' + U.esc(ru[0]) + (ru[1] ? ' <span class="muted">— ' + U.esc(ru[1]) + "</span>" : "") + "</div>" : "") +
      (gl.ex ? '<div class="vc-ex">💡 ' + U.esc(gl.ex) + "</div>" : "") + (mis ? '<div class="vc-mis">⚠️ ' + U.esc(mis) + "</div>" : "") +
      '<details class="vc-exam"' + (showExam ? " open" : "") + '><summary>📝 Exam definition</summary><div>' + U.esc(gl.exam) + "</div></details>" +
      '<div class="vc-b"><button class="btn sm' + (w && w.s === "know" ? " on" : "") + '" data-w="know">✓ I know this</button><button class="btn sm' + (w && w.s === "forget" ? " on" : "") + '" data-w="forget">🔁 I keep forgetting</button><button class="btn sm ghost" data-w="card" title="Add to index card">🗂️</button></div></div>';
  }
  PL.vocabCard = vocabCard;
  PL.wireVocab = function (el, id) {
    el.querySelectorAll(".vc").forEach(function (c) { var term = c.getAttribute("data-term"); c.querySelectorAll("[data-w]").forEach(function (b) { b.onclick = function () {
      var k = b.getAttribute("data-w"); if (k === "card") { var gl = G.term(term); G.addCard(gl.t + " = " + gl.exam, "definition", id || gl.who); return; }
      G.markWord(term, k, id || (G.term(term) || {}).who); c.querySelectorAll("[data-w=know],[data-w=forget]").forEach(function (x) { x.classList.toggle("on", x === b); }); F.ui.toast(k === "know" ? "Marked as known ✓" : "Added to your vocabulary review 🔁");
    }; }); });
  };
  stage.vocab = function (id, Ls, t) {
    var ess = Ls.vocab.filter(function (x) { return G.pri(x) === "E"; }), rest = Ls.vocab.filter(function (x) { return G.pri(x) !== "E"; });
    return {html: '<p class="small">Now that you know the idea, here are its names. Read the simple meaning first, then open the exam definition. Mark each word honestly — “I keep forgetting” words come back in Review.</p><div class="vc-grid">' + ess.map(function (x) { return vocabCard(x, id); }).join("") + "</div>" +
      (rest.length ? (t.ess ? F.ui.more("More words (Important / Extra) — " + rest.length, '<div class="vc-grid">' + rest.map(function (x) { return vocabCard(x, id); }).join("") + "</div>") : '<div class="vc-grid" style="margin-top:.6rem">' + rest.map(function (x) { return vocabCard(x, id); }).join("") + "</div>") : ""),
      wire: function (el) { PL.wireVocab(el, id); }, help: {}};
  };
  stage.arg = function (id, Ls) {
    var h = '<div class="gs-intro"><strong>Two words first:</strong> a <strong>premise</strong> is a reason. A <strong>conclusion</strong> is the point those reasons are supposed to support. Below, the argument appears one step at a time.</div>';
    h += Ls.arg.map(function (a, ai) {
      return '<div class="ga" data-ai="' + ai + '"><h3>' + U.esc(a.title) + "</h3>" + a.parts.map(function (p, pi) {
        return '<div class="ga-p k-' + p.k.replace(/\d/g, "") + '"' + (pi > 0 ? " hidden" : "") + '><span class="ga-k">' + U.esc(p.k) + '</span><div><div class="ga-s">' + il(p.s) + '</div><div class="ga-f" hidden>🎓 ' + il(p.f) + "</div>" + (p.ex ? '<div class="tiny muted">e.g. ' + il(p.ex) + "</div>" : "") + (p.link ? '<div class="ga-l">↳ ' + il(p.link) + "</div>" : "") + "</div></div>";
      }).join("") + '<div class="row"><button class="btn sm primary" data-more="' + ai + '">Show next step ↓</button><button class="btn sm" data-all="' + ai + '">Show all</button><button class="btn sm ghost" data-card="' + ai + '">🗂️ Add skeleton to card</button></div>' + (a.weak ? '<div class="ga-weak" hidden>🎯 ' + il(a.weak) + "</div>" : "") + "</div>";
    }).join("");
    h += '<label class="chk small"><input type="checkbox" id="gaFormal"> Show the formal (exam) wording under each step</label>';
    return {html: h, help: {simpler: Ls.reason.simpler, academic: Ls.arg.map(function (a) { return a.title + ": " + a.parts.map(function (p) { return p.k + ". " + p.f; }).join(" "); }).join("  |  "), card: [G.name(id) + " — " + Ls.arg[0].parts.map(function (p) { return p.k + " " + p.s; }).join(" · "), "argument"]},
      wire: function (el) {
        function reveal(ai, all) { var box = el.querySelector('[data-ai="' + ai + '"]'), hid = box.querySelectorAll(".ga-p[hidden]"); if (all) hid.forEach(function (x) { x.hidden = false; }); else if (hid[0]) hid[0].hidden = false; if (!box.querySelector(".ga-p[hidden]")) { var w = box.querySelector(".ga-weak"); if (w) w.hidden = false; box.querySelector("[data-more]").disabled = true; } }
        el.querySelectorAll("[data-more]").forEach(function (b) { b.onclick = function () { reveal(b.getAttribute("data-more")); }; });
        el.querySelectorAll("[data-all]").forEach(function (b) { b.onclick = function () { reveal(b.getAttribute("data-all"), true); }; });
        el.querySelectorAll("[data-card]").forEach(function (b) { b.onclick = function () { var a = Ls.arg[+b.getAttribute("data-card")]; G.addCard(G.name(id) + " — " + a.title + ": " + a.parts.map(function (p) { return p.k + " " + p.s; }).join(" · "), "argument", id); }; });
        el.querySelector("#gaFormal").onchange = function () { var on = this.checked; el.querySelectorAll(".ga-f").forEach(function (x) { x.hidden = !on; }); };
      }};
  };
  stage.obj = function (id, Ls, t) {
    var chatO = Ls.obj.filter(function (o) { return o.chat; })[0];
    var h = '<p class="small">Philosophers disagree. For each objection: who disagrees, which step they attack, why it matters, and how the philosopher could answer.</p>';
    if (chatO) h += '<div class="chat"><div class="tiny lbl">💬 A SHORT CONVERSATION <span class="muted">(written for teaching — paraphrased, not quotations)</span></div>' + chatO.chat.map(function (c, k) { return '<div class="bub ' + (k % 2 ? "r" : "l") + '"><strong>' + U.esc(c[0]) + ":</strong> " + il(c[1]) + "</div>"; }).join("") + "</div>";
    function card(o) {
      return '<div class="ob">' + G.priBadge(o.pri) + '<div class="ob-r"><span class="ob-k">🗣️ Who</span><span>' + U.esc(o.by) + '</span></div><div class="ob-r"><span class="ob-k">⚡ Says</span><span>' + il(o.says) + '</span></div><div class="ob-r"><span class="ob-k">🎯 Attacks</span><span>' + il(o.hits) + '</span></div><div class="ob-r"><span class="ob-k">❗ Why it matters</span><span>' + il(o.why) + '</span></div><div class="ob-r rep"><span class="ob-k">🛡️ Reply</span><span>' + il(o.reply) + "<br>" + replySrc(o.rsrc) + "</span></div></div>";
    }
    var ess = Ls.obj.filter(function (o) { return o.pri === "E"; }), rest = Ls.obj.filter(function (o) { return o.pri !== "E"; });
    h += ess.map(card).join("") + (rest.length ? (t.ess ? F.ui.more("More objections (Important / Extra) — " + rest.length, rest.map(card).join("")) : rest.map(card).join("")) : "");
    var o0 = ess[0] || Ls.obj[0];
    return {html: h, help: {card: [G.name(id) + " objection: " + o0.says.replace(/\*\*/g, "").slice(0, 160) + " → Reply: " + o0.reply, "objection"], examples: Ls.scene.more, exSrc: "teach"}};
  };
  stage.explain = function (id, Ls, t) {
    var x = Ls.explain;
    return {html: '<div class="gs-bigq small-q">🗣️ ' + U.esc(x.prompt) + '</div><p class="small">Type it, or say it out loud. Don’t scroll up. The model answer stays hidden until you have tried.</p><textarea id="exT" rows="6" placeholder="In my own words…">' + U.esc(t.explain || "") + '</textarea><div class="row"><button class="btn primary" id="exShow">Check my explanation</button><button class="btn" id="exAloud">I said it out loud — show the model</button><span class="tiny muted" id="exN"></span></div><div id="exOut"></div>', gloss: false,
      help: {card: [Ls.exam.short, "answer"]},
      wire: function (el) {
        var ta = el.querySelector("#exT"), n = el.querySelector("#exN");
        function cnt() { n.textContent = U.words(ta.value) + " words"; }
        ta.oninput = function () { t.explain = ta.value; G.save(); cnt(); }; cnt();
        function reveal(aloud) {
          if (!aloud && U.words(ta.value) < 12) { F.ui.toast("Write at least a couple of sentences first (or choose “said it out loud”)."); return; }
          var txt = ta.value.toLowerCase();
          var hits = x.list.map(function (it) { var f = it[1].filter(function (k) { return txt.indexOf(k) >= 0; }); return {t: it[0], f: f}; });
          var o = el.querySelector("#exOut");
          o.innerHTML = (aloud ? "" : '<div class="card alt-ex"><div class="tiny lbl">🔎 KEYWORD HINTS — these only look for words, they can’t judge meaning</div><ul class="kw">' + hits.map(function (h) { return '<li class="' + (h.f.length ? "y" : "n") + '">' + (h.f.length ? "✓ " : "○ ") + U.esc(h.t) + (h.f.length ? ' <span class="tiny muted">(found: ' + U.esc(h.f.join(", ")) + ")</span>" : ' <span class="tiny muted">(no matching words — check yourself)</span>') + "</li>"; }).join("") + "</ul></div>") +
            '<div class="card"><div class="tiny lbl">📝 MODEL ANSWER</div><p>' + il(x.model) + '</p><div class="tiny lbl">✅ CHECKLIST — tick what YOUR answer really included</div>' + x.list.map(function (it, k) { return '<label class="chk"><input type="checkbox" data-ck="' + k + '"><span>' + U.esc(it[0]) + "</span></label>"; }).join("") +
            '<div class="tiny lbl" style="margin-top:.6rem">🚫 COMMON MISTAKES</div><ul>' + x.mistakes.map(function (m) { return "<li>" + U.esc(m) + "</li>"; }).join("") + '</ul><div class="tiny lbl">HOW WELL DID YOU UNDERSTAND IT?</div><div class="row wrap">' +
            [[3, "💪 I explained it well"], [2, "🙂 Mostly"], [1, "😕 Not really"], ["en", "🗣️ I understood, but couldn’t say it in English"]].map(function (r) { return '<button class="btn sm" data-rate="' + r[0] + '">' + r[1] + "</button>"; }).join("") + "</div></div>";
          if (F.gloss) F.gloss(o);
          o.querySelectorAll("[data-rate]").forEach(function (b) { b.onclick = function () {
            var r = b.getAttribute("data-rate"), ticks = o.querySelectorAll("[data-ck]:checked").length;
            t.self = r === "en" ? 1 : Math.min(+r, ticks >= x.list.length - 1 ? 3 : ticks >= 2 ? 2 : 1);
            if (r === "en") G.logMiss({topic: id, cat: "english", c: null, src: "explain"});
            else if (t.self <= 1) G.logMiss({topic: id, cat: "main", c: null, src: "explain"});
            G.save(); o.querySelectorAll("[data-rate]").forEach(function (y) { y.classList.toggle("on", y === b); });
            F.ui.toast(r === "en" ? "Noted. Step 10 shows how the simple idea becomes exam English." : "Saved: self-assessment " + t.self + "/3 (ticked " + ticks + " of " + x.list.length + ")", "good");
          }; });
        }
        el.querySelector("#exShow").onclick = function () { reveal(false); };
        el.querySelector("#exAloud").onclick = function () { reveal(true); };
      }};
  };
  stage.exam = function (id, Ls) {
    var x = Ls.exam;
    function blk(lbl, html, cardTxt, kind) { return '<div class="ex-b"><div class="row between"><div class="tiny lbl">' + lbl + '</div><button class="btn sm ghost" data-add="' + U.esc(cardTxt) + '" data-kind="' + kind + '">🗂️ Add</button></div>' + html + "</div>"; }
    return {html: '<p class="small">Short, accurate answers you can realistically write. First see how the simple idea becomes exam English:</p><table class="tbl bridge"><thead><tr><th>Simple idea</th><th>Exam wording</th></tr></thead><tbody>' + x.bridge.map(function (r) { return "<tr><td>" + il(r[0]) + "</td><td>" + il(r[1]) + "</td></tr>"; }).join("") + "</tbody></table>" +
      blk("ONE-SENTENCE DEFINITION", "<p>" + il(x.def) + "</p>", x.def, "definition") + blk("SHORT ANSWER (2–4 sentences)", "<p>" + il(x.short) + "</p>", x.short, "answer") +
      blk("ARGUMENT QUESTION (longer answer)", "<p>" + il(x.long) + "</p>", x.long.slice(0, 380), "argument") + blk("ESSAY OUTLINE", '<ol class="small">' + x.outline.map(function (o) { return "<li>" + il(o) + "</li>"; }).join("") + "</ol>", x.outline.join(" → "), "outline"),
      help: {simpler: Ls.believe.simpler, academic: Ls.believe.academic},
      wire: function (el) { el.querySelectorAll("[data-add]").forEach(function (b) { b.onclick = function () { G.addCard(b.getAttribute("data-add"), b.getAttribute("data-kind"), id); }; }); }};
  };
  stage.test = function (id, Ls, t) {
    return {html: '<div id="tsBox"></div>', gloss: false, help: {}, wire: function (el) {
      var box = el.querySelector("#tsBox"), answers = [], qs = Ls.test;
      function intro() {
        var last = t.tests[t.tests.length - 1];
        box.innerHTML = '<h3>🏁 Mastery test — ' + qs.length + ' new questions</h3><p class="small">These were NOT shown in the lesson. They test: main idea, reasoning, vocabulary, applying the theory to a new case, objections, and common mistakes. Answer all, then you’ll get explanations for every question and a review plan.</p>' +
          (last ? '<div class="notice info small">Last result: <strong>' + Math.round(last.score * 100) + "%</strong> (" + U.esc(U.dayName(last.day)) + "). " + (last.day === U.today() ? "A retake today is good practice, but counts less as evidence — the same questions are easier the second time." : "") + "</div>" : "") +
          '<button class="btn primary" id="tsGo">' + (last ? "Retake the test" : "Start the test") + "</button>";
        box.querySelector("#tsGo").onclick = function () { answers = []; ask(0); };
      }
      function ask(k) {
        if (k >= qs.length) return finish();
        box.innerHTML = '<div class="tiny lbl">QUESTION ' + (k + 1) + " OF " + qs.length + " · LEVEL " + qs[k].l + " — " + ["", "recognition", "understanding", "application", "exam preparation"][qs[k].l] + '</div><div id="tsQ"></div>';
        mcq(box.querySelector("#tsQ"), qs[k], {seed: id + qs[k].id, feedback: false, onAnswer: function (ok, pick) { answers[k] = {ok: ok, pick: pick}; setTimeout(function () { ask(k + 1); }, 350); }});
      }
      function finish() {
        var right = answers.filter(function (a) { return a.ok; }).length, score = right / qs.length, last = t.tests[t.tests.length - 1];
        qs.forEach(function (x, k) { var bq = E.Q["ph-g-" + id + "-" + x.id]; G.answer(id, x, answers[k].ok, {bankQ: bq, choice: answers[k].pick, qid: bq && bq.id, mode: "guided", src: "test"}); });
        G.saveTest(id, score, qs.length); if (last && last.day === U.today()) t.tests[t.tests.length - 1].repeat = true; G.save();
        var missed = qs.filter(function (x, k) { return !answers[k].ok; }), cx = {};
        missed.forEach(function (x) { cx[x.c] = 1; });
        var h = '<h3>' + (score >= 0.85 ? "🎉 " : score >= 0.7 ? "👍 " : "🌱 ") + right + " / " + qs.length + " (" + Math.round(score * 100) + "%)</h3>";
        h += Object.keys(cx).length ? '<div class="card alt-ex"><div class="tiny lbl">📌 WHAT TO REVIEW</div>' + Object.keys(cx).map(function (c) { var i = Ls.cx[c]; return '<div class="row between" style="margin:.25rem 0"><span>' + U.esc(i[0]) + '</span><a class="btn sm" href="#/phil?tab=learn&t=' + id + "&m=guide&s=" + i[1] + '">Review step ' + (i[1] + 1) + "</a></div>"; }).join("") + '<a class="btn sm primary" href="#/phil?tab=review&only=mistakes">✏️ Practise new questions on these</a></div>' : '<div class="notice good">No mistakes. Come back tomorrow for a quick recall check — that spaced evidence is what moves a topic to “exam-ready.”</div>';
        h += '<div class="section-t">Every question, explained</div>' + qs.map(function (x, k) {
          var a = answers[k]; return '<div class="ts-r ' + (a.ok ? "ok" : "no") + '"><div class="small"><strong>' + (a.ok ? "✓" : "✗") + " " + il(x.q) + '</strong></div><div class="small">Your answer: ' + il(x.o[a.pick]) + (a.ok ? "" : '<br>Right answer: <strong>' + il(x.o[x.a]) + "</strong>") + '</div><div class="small muted">' + il(x.why) + (a.ok ? "" : " " + il(x.no && x.no[a.pick] ? "(Why yours is wrong: " + x.no[a.pick] + ")" : "")) + "</div></div>";
        }).join("");
        h += '<div class="notice small">Status now: ' + statusChip(id) + " — " + U.esc(G.statusWhy(id)) + "</div>";
        box.innerHTML = h; if (F.gloss) F.gloss(box);
      }
      intro();
    }};
  };

  /* =========================================================== QUICK REVIEW (5–10 min) */
  PL.review = function (b, q) {
    var id = q.t, Ls = L(id), th = F.philThinkers.filter(function (x) { return x.id === id; })[0];
    var h = PL.sessionBar() + chips(id, "review") + PL.modeBar(id, "review");
    h += '<div class="qr-h"><span class="e">' + G.icon(id) + '</span><div><h2>' + U.esc(th.name) + '</h2><div class="tiny muted">Quick review · ≈ 7–10 minutes · ' + F.ui.src(th.source) + "</div></div></div>";
    if (th.source === "supp") h += '<div class="notice small">⚠️ Reading not available — this summary follows your course notes. Check against your class notes.</div>';
    h += '<div class="qr"><section><div class="tiny lbl">💡 MAIN IDEAS</div><ul>' + Ls.believe.pts.map(function (x) { return "<li>" + il(x) + "</li>"; }).join("") + "</ul></section>";
    h += '<section><div class="tiny lbl">🏷️ ESSENTIAL WORDS</div><table class="tbl small"><tbody>' + Ls.vocab.filter(function (x) { return G.pri(x) === "E"; }).map(function (x) { var gl = G.term(x), ru = G.ru(x); return "<tr><th>" + U.esc(x) + "</th><td>" + U.esc(gl.plain) + (ru ? '<div class="tiny muted" lang="ru">🇷🇺 ' + U.esc(ru[0]) + "</div>" : "") + "</td></tr>"; }).join("") + "</tbody></table></section>";
    h += '<section><div class="tiny lbl">🧩 THE ARGUMENT</div>' + Ls.arg.map(function (a) { return '<div class="small"><strong>' + U.esc(a.title) + '</strong></div><ol class="small qr-arg">' + a.parts.map(function (p) { return "<li><strong>" + p.k + "</strong> " + il(p.f) + "</li>"; }).join("") + "</ol>" + (a.weak ? '<div class="tiny">🎯 ' + il(a.weak) + "</div>" : ""); }).join("") + "</section>";
    h += '<section><div class="tiny lbl">⚡ KEY OBJECTIONS</div><ul class="small">' + Ls.obj.filter(function (o) { return o.pri !== "X"; }).map(function (o) { return "<li><strong>" + U.esc(o.by) + ":</strong> " + il(o.says) + " <em>→ " + il(o.reply) + "</em> " + replySrc(o.rsrc) + "</li>"; }).join("") + "</ul></section>";
    h += '<section><div class="tiny lbl">🚫 COMMON EXAM MISTAKES</div><ul class="small">' + Ls.explain.mistakes.concat(th.mistakes.filter(function (m) { return Ls.explain.mistakes.indexOf(m) < 0; })).map(function (m) { return "<li>" + U.esc(m) + "</li>"; }).join("") + "</ul></section>";
    var cmps = (F.philCompareT || []).filter(function (c) { return c.a.who === id || c.b.who === id; });
    if (cmps.length) h += '<section><div class="tiny lbl">⚖️ COMPARISONS</div>' + cmps.map(function (c) { return '<p class="small"><strong>' + U.esc(c.title) + ":</strong> " + U.esc(c.disagree) + ' <a href="#/phil?tab=compare&c=' + c.id + '">open →</a></p>'; }).join("") + "</section>";
    h += '<section><div class="tiny lbl">🧠 MEMORY TEST — answer in your head, then reveal</div>' + Ls.review.memory.map(function (m, i) { return '<div class="mem"><div class="small"><strong>' + U.esc(m[0]) + '</strong></div><button class="btn sm" data-mem="' + i + '">Show answer</button><div class="mem-a" hidden><div class="small">' + U.esc(m[1]) + '</div><div class="row"><button class="btn sm" data-r="ok">✓ Got it</button><button class="btn sm" data-r="part">≈ Partly</button><button class="btn sm" data-r="no">✗ Forgot</button></div></div></div>'; }).join("") + "</section>";
    h += '<section><div class="tiny lbl">📝 EXAM-READY ANSWERS</div><p class="small"><strong>Definition:</strong> ' + il(Ls.exam.def) + '</p><p class="small"><strong>Short answer:</strong> ' + il(Ls.exam.short) + '</p><div class="row"><a class="btn sm" href="#/phil?tab=learn&t=' + id + '&m=guide&s=10">🏁 Mastery test</a><a class="btn sm" href="#/exams?start=learn&subject=phil&topic=' + id + '">✏️ Practice questions</a></div></section></div>';
    b.innerHTML = h;
    b.querySelectorAll("[data-mem]").forEach(function (x) { x.onclick = function () { x.hidden = true; x.nextElementSibling.hidden = false; }; });
    b.querySelectorAll(".mem").forEach(function (m) { m.querySelectorAll("[data-r]").forEach(function (r) { r.onclick = function () { G.recallDone(id, r.getAttribute("data-r")); m.querySelectorAll("[data-r]").forEach(function (y) { y.disabled = true; y.classList.toggle("on", y === r); }); }; }); });
    if (F.gloss) F.gloss(b.querySelector(".qr"));
    PL.wireSession(b, function () { F.render(); });
  };

  /* =========================================================== REVIEW QUEUE */
  var run = null;
  PL.reviewTab = function (b, q) {
    var opts = {only: q.only, topic: q.topic, concept: q.c, limit: +q.n || 12};
    if (q.go === "1" || q.only || q.c || q.n) { if (!run || run.key !== location.hash) run = {key: location.hash, items: G.queue(opts), i: 0, ok: 0}; return runner(b); }
    run = null;
    var rec = G.recommendations(), qu = G.queue(), marks = F.S.phil.g.marks.slice(-8).reverse(), mc = G.missCounts();
    var h = PL.sessionBar() + '<div class="grid g2"><div class="card"><h2>🔁 Review session</h2><p class="small">Built from your own history: first the ideas you got wrong (with NEW questions), then words you keep forgetting, then topics you haven’t recalled recently, then a few light checks on strong topics. Topics you haven’t studied yet are suggested on the Today page.</p><div class="row wrap"><a class="btn primary" href="#/phil?tab=review&go=1">Start (' + qu.length + " items)</a>" +
      '<a class="btn" href="#/phil?tab=review&only=mistakes">Only mistakes</a><a class="btn" href="#/phil?tab=review&only=words">Only words</a><a class="btn" href="#/phil?tab=review&only=recall">Only recall</a></div></div>' +
      '<div class="card"><h2>🧭 Mistake types</h2><p class="tiny muted">Counted from question tags and your own ratings — a guide, not a diagnosis.</p>' + (Object.keys(mc).length ? '<ul class="small">' + Object.keys(mc).sort(function (a, b2) { return mc[b2] - mc[a]; }).map(function (k) { return "<li>" + U.esc(G.CAT[k] || k) + ": <strong>" + mc[k] + "</strong></li>"; }).join("") + "</ul>" : '<p class="small muted">No mistakes recorded yet.</p>') + "</div></div>";
    h += '<div class="section-t">🎯 What I need to review</div>' + (rec.length ? '<div class="stack">' + rec.map(recHtml).join("") + "</div>" : '<p class="small muted">Nothing specific yet. Finish a lesson’s checks or mastery test and this list will fill with exact recommendations.</p>');
    if (marks.length) h += '<div class="section-t">🔖 Bookmarked steps</div><div class="stack">' + marks.map(function (m) { return '<a class="rec" href="#/phil?tab=learn&t=' + m.topic + "&m=guide&s=" + m.stage + '">' + G.icon(m.topic) + " " + U.esc(G.name(m.topic)) + " · step " + (m.stage + 1) + ": " + U.esc(G.STAGES[m.stage].n) + "</a>"; }).join("") + "</div>";
    b.innerHTML = h; PL.wireSession(b, function () { F.render(); });
  };
  function runner(b) {
    var it = run.items[run.i];
    var top = PL.sessionBar() + '<div class="row between"><a class="btn sm" href="#/phil?tab=review">‹ Review home</a><span class="tiny muted">' + Math.min(run.i + 1, run.items.length) + " / " + run.items.length + "</span></div>";
    if (!run.items.length) { b.innerHTML = top + '<div class="notice good" style="margin-top:.8rem">Nothing due here right now 🎉 Learn a new topic or take a mastery test — new items will appear here.</div>'; PL.wireSession(b, function () { F.render(); }); return; }
    if (!it) { b.innerHTML = top + '<div class="card" style="margin-top:.8rem"><h2>Done!</h2><p>' + run.ok + " of " + run.items.length + ' right or remembered.</p><div class="row"><a class="btn primary" href="#/phil">Back to Today</a><a class="btn" href="#/phil?tab=review">Review home</a></div></div>'; PL.wireSession(b, function () { F.render(); }); return; }
    var h = top + '<div class="card rv" style="margin-top:.6rem"><div class="tiny muted">' + U.esc(it.why) + '</div><div id="rvBody"></div><div id="rvNext"></div></div>';
    b.innerHTML = h; PL.wireSession(b, function () { F.render(); });
    var body = b.querySelector("#rvBody"), nx = b.querySelector("#rvNext");
    function next(ok) { if (ok) run.ok++; nx.innerHTML = '<button class="btn primary" style="margin-top:.6rem">Next ›</button>'; nx.querySelector("button").onclick = function () { run.i++; runner(b); }; nx.querySelector("button").focus(); }
    if (it.kind === "q") {
      var x = bankX(it.q);
      body.innerHTML = '<div class="tiny lbl">' + G.icon(it.q.topic) + " " + U.esc(G.name(it.q.topic)) + '</div><div id="rvQ"></div>';
      mcq(body.querySelector("#rvQ"), x, {seed: it.q.id, onAnswer: function (ok, pick) { G.answer(it.q.topic, {id: it.q.id, tag: it.q.tag, c: it.q.concept}, ok, {bankQ: it.q.synthetic ? null : it.q, choice: x.tf ? pick === 0 : pick, qid: it.q.id, mode: "review", src: "review"}); next(ok); }});
    } else if (it.kind === "word") {
      var term = it.key.replace(/^w:/, ""), gl = G.term(term), hard = !gl, ru = hard ? (F.S.settings.philRu !== false ? (F.philHardRu || {})[term] : null) : G.ru(term);
      body.innerHTML = '<div class="tiny lbl">🏷️ WHAT DOES THIS MEAN?</div><div class="rv-term">' + U.esc(term) + '</div><button class="btn" id="rvShow">Show meaning</button><div id="rvA" hidden><div class="vc-plain">' + U.esc(hard ? (F.philHardWords || {})[term] || "" : gl.plain) + "</div>" + (ru ? '<div class="vc-ru" lang="ru">🇷🇺 ' + U.esc(hard ? ru : ru[0]) + "</div>" : "") + (!hard && gl.ex ? '<div class="vc-ex">💡 ' + U.esc(gl.ex) + "</div>" : "") + (!hard ? '<details class="vc-exam"><summary>📝 Exam definition</summary>' + U.esc(gl.exam) + "</details>" : "") + '<div class="row"><button class="btn sm" data-k="1">✓ I knew it</button><button class="btn sm" data-k="0">✗ I forgot</button></div></div>';
      body.querySelector("#rvShow").onclick = function () { this.hidden = true; body.querySelector("#rvA").hidden = false; };
      body.querySelectorAll("[data-k]").forEach(function (k) { k.onclick = function () { var ok = k.getAttribute("data-k") === "1"; if (!F.S.phil.g.words[it.key]) F.S.phil.g.words[it.key] = {box: 0, n: 0, s: "forget", topic: it.topic || (gl && gl.who)}; G.rateWord(it.key, ok); body.querySelectorAll("[data-k]").forEach(function (y) { y.disabled = true; }); next(ok); }; });
    } else {
      body.innerHTML = '<div class="tiny lbl">🧠 RECALL · ' + G.icon(it.topic) + " " + U.esc(G.name(it.topic)) + '</div><div class="rv-term small-q">' + U.esc(it.m[0]) + '</div><p class="tiny muted">Answer in your head or out loud first.</p><button class="btn" id="rvShow">Show answer</button><div id="rvA" hidden><p>' + U.esc(it.m[1]) + '</p><div class="row"><button class="btn sm" data-k="ok">✓ Got it</button><button class="btn sm" data-k="part">≈ Partly</button><button class="btn sm" data-k="no">✗ Forgot</button></div></div>';
      body.querySelector("#rvShow").onclick = function () { this.hidden = true; body.querySelector("#rvA").hidden = false; };
      body.querySelectorAll("[data-k]").forEach(function (k) { k.onclick = function () { G.recallDone(it.topic, k.getAttribute("data-k")); body.querySelectorAll("[data-k]").forEach(function (y) { y.disabled = true; }); next(k.getAttribute("data-k") === "ok"); }; });
    }
    if (F.gloss && it.kind !== "q") F.gloss(body, {wordsOnly: true});
  }

  /* =========================================================== COMPARISON TRAINER */
  PL.compareTrainer = function (b, q) {
    var C = F.philCompareT || [], cur = C.filter(function (c) { return c.id === q.c; })[0];
    if (!cur) {
      return '<div class="section-t">⚖️ Comparison trainer <span class="tiny muted" style="font-weight:500">pick one — each takes about 5 minutes</span></div><div class="cmp-grid">' + C.map(function (c) { return '<a class="cmp-c" href="#/phil?tab=compare&c=' + c.id + '"><span class="e">' + c.ico + "</span><span><strong>" + U.esc(c.title) + '</strong><span class="small">' + U.esc(c.q) + "</span></span></a>"; }).join("") + "</div>";
    }
    function side(s) { return '<div class="cmp-s"><div class="cmp-n">' + G.icon(s.who) + " " + U.esc(s.name) + '</div><div class="small"><strong>Believes:</strong> ' + il(s.believes) + '</div><div class="small"><strong>Why:</strong> ' + il(s.why) + "</div></div>"; }
    return '<div class="row between"><a class="btn sm" href="#/phil?tab=compare">‹ All comparisons</a><span class="tiny muted">' + cur.ico + " " + U.esc(cur.title) + '</span></div><div class="card cmp"><div class="tiny lbl">1 · THE SHARED QUESTION</div><div class="gs-bigq small-q">' + U.esc(cur.q) + '</div><div class="tiny lbl">2 · WHAT EACH SIDE BELIEVES — AND WHY</div><div class="cmp-two">' + side(cur.a) + side(cur.b) + "</div>" +
      '<div class="tiny lbl">3 · WHERE THEY AGREE / DISAGREE</div><p class="small">🤝 ' + il(cur.share) + '</p><p class="small">⚔️ <strong>Main disagreement:</strong> ' + il(cur.disagree) + "</p>" + (cur.note ? '<div class="notice small">⚠️ ' + il(cur.note) + "</div>" : "") +
      '<div class="tiny lbl">4 · ONE CASE, TWO ANSWERS <span class="srcl teach">🧪 teaching example</span></div><p class="small">' + il(cur.kase.text) + '</p><div class="cmp-two"><div class="cmp-s small">' + G.icon(cur.a.who) + " " + il(cur.kase.a) + '</div><div class="cmp-s small">' + G.icon(cur.b.who) + " " + il(cur.kase.b) + "</div></div>" +
      '<div class="tiny lbl">5 · EXAM-READY COMPARISON</div><p>' + il(cur.exam) + '</p><button class="btn sm" id="cmpCard">🗂️ Add to index card</button><div class="tiny lbl" style="margin-top:.8rem">6 · PRACTICE</div><div id="cmpQ"></div></div>';
  };
  PL.wireCompare = function (b, q) {
    var cur = (F.philCompareT || []).filter(function (c) { return c.id === q.c; })[0]; if (!cur) return;
    b.querySelector("#cmpCard").onclick = function () { G.addCard(cur.title + ": " + cur.disagree, "comparison", cur.topic); };
    var host = b.querySelector("#cmpQ");
    cur.qs.forEach(function (x, i) { var d = document.createElement("div"); d.style.marginBottom = ".8rem"; host.appendChild(d); var bq = E.Q["ph-c-" + cur.id + "-" + (i + 1)]; mcq(d, x, {seed: cur.id + i, onAnswer: function (ok, pick) { G.answer(cur.topic, {id: bq.id, tag: "confuse", c: null}, ok, {bankQ: bq, choice: pick, qid: bq.id, mode: "compare", src: "compare", cat: "confuse"}); }}); });
    if (F.gloss) F.gloss(b.querySelector(".cmp"), {wordsOnly: true});
  };

  /* =========================================================== HOW TO ANSWER */
  PL.howto = function (b) {
    var n = F.S.notes;
    b.innerHTML = '<p class="small">Philosophy answers follow a few patterns. Learn the pattern, see it used on a real topic, then try one yourself. <span class="tiny muted">Templates are general study advice — your professor has not specified a required format.</span></p>' + F.philWriting.map(function (w) {
      return '<div class="card how"><h3>' + w.ico + " " + U.esc(w.t) + '</h3><div class="tpl">' + il(w.tpl) + '</div><div class="tiny lbl">WORKED EXAMPLE</div><p class="small">' + il(w.ex) + '</p><ul class="small">' + w.tips.map(function (t) { return "<li>" + il(t) + "</li>"; }).join("") + '</ul><details><summary>✍️ Try it yourself</summary><textarea rows="4" data-hw="' + w.id + '" placeholder="Use the template on any topic…">' + U.esc(n["howto-" + w.id] || "") + '</textarea><div class="tiny muted">Check: does it follow every part of the template? Compare with the worked example.</div></details></div>';
    }).join("") + '<div class="card"><h3>🔤 From simple English to academic English</h3><table class="tbl small"><thead><tr><th>Instead of…</th><th>Write…</th></tr></thead><tbody>' + F.philPhrases.map(function (p) { return "<tr><td>" + U.esc(p[0]) + "</td><td><strong>" + U.esc(p[1]) + "</strong></td></tr>"; }).join("") + "</tbody></table></div>";
    b.querySelectorAll("[data-hw]").forEach(function (t) { t.oninput = function () { n["howto-" + t.getAttribute("data-hw")] = t.value; F.store.saveSoon(); }; });
    if (F.gloss) F.gloss(b, {wordsOnly: true});
  };

  /* =========================================================== ESSENTIAL EXAM PREPARATION */
  PL.essential = function (b) {
    var ids = G.essentialOrder();
    b.innerHTML = '<div class="card"><h2>⭐ Essential Exam Preparation</h2><p class="small">The most important ideas first. In Essential mode each lesson shows the <strong>Essential</strong> words and objections first and folds the rest away. Order: foundations (relativism, Mill) → political thinkers → ethics → law → life and death.</p><p class="tiny muted">“Essential / Important / Extra” are based on the existing course notes. They are not predictions of what the professor will ask.</p></div><div class="stack">' +
      ids.map(function (id, k) { var t = G.T(id), mins = G.minutesLeft(id); return '<div class="ess-r"><span class="n">' + (k + 1) + '</span><span class="e">' + G.icon(id) + '</span><span class="nm"><strong>' + U.esc(G.name(id)) + "</strong> " + statusChip(id) + '<span class="tiny muted">' + (t.max >= 10 ? "lesson done" : "≈ " + mins + " min left") + '</span></span><a class="btn sm primary" href="#/phil?tab=learn&t=' + id + '&m=guide&ess=1">' + (t.max >= 0 ? "Continue" : "Start") + '</a><a class="btn sm" href="#/phil?tab=learn&t=' + id + '&m=review">Quick review</a></div>'; }).join("") + "</div>";
  };

  /* =========================================================== INDEX CARD */
  var SIZES = {"3x5": [5, 3, "in"], "4x6": [6, 4, "in"], "5x8": [8, 5, "in"], "A6": [148, 105, "mm"], "A7": [105, 74, "mm"]};
  PL.card = function (b) {
    var P = F.S.phil, items = P.cardItems, sz = P.cardSize;
    var h = '<div class="notice info small">Syllabus: <strong>one index card (front and back)</strong> is allowed. Your professor didn’t give a size, so choose yours below. Use cues — argument skeletons, key words, comparisons — not paragraphs. The card is a memory aid, not a replacement for learning.</div>';
    h += '<div class="row wrap" style="margin:.6rem 0"><label class="small">Card size <select id="cSz">' + Object.keys(SIZES).map(function (k) { return '<option value="' + k + '"' + (sz.preset === k ? " selected" : "") + ">" + k.replace("x", " × ") + (SIZES[k][2] === "in" ? " in" : "") + "</option>"; }).join("") + '<option value="custom"' + (sz.preset === "custom" ? " selected" : "") + '>Custom…</option></select></label>' +
      '<span id="cCust"' + (sz.preset === "custom" ? "" : " hidden") + '><input id="cW" type="number" step="0.1" min="1" value="' + sz.w + '" style="width:5rem"> × <input id="cH" type="number" step="0.1" min="1" value="' + sz.h + '" style="width:5rem"> <select id="cU"><option' + (sz.unit === "in" ? " selected" : "") + '>in</option><option' + (sz.unit === "mm" ? " selected" : "") + ">mm</option></select></span>" +
      '<button class="btn sm primary" id="cPrint">🖨️ Print front & back</button></div>';
    var sug = G.cardSuggestions();
    if (sug.length) h += '<div class="card"><div class="tiny lbl">💡 SUGGESTED FOR YOU — from your weakest topics and forgotten words (not everything)</div>' + sug.slice(0, 8).map(function (s, i) { return '<div class="sug"><span class="pill">' + U.esc(s.kind) + "</span><span class=\"small\">" + U.esc(s.text) + '</span><button class="btn sm" data-sug="' + i + '">+ Add</button></div>'; }).join("") + "</div>";
    ["front", "back"].forEach(function (side) {
      var its = items.filter(function (x) { return x.side === side; });
      h += '<div class="card"><div class="row between"><h2>' + (side === "front" ? "Front" : "Back") + '</h2><span class="tiny muted" id="cw-' + side + '"></span></div>' + (its.length ? its.map(function (x) {
        return '<div class="ci" data-id="' + x.id + '"><span class="pill">' + U.esc(x.kind) + (x.topic ? " · " + U.esc(G.name(x.topic)) : "") + '</span><textarea rows="2" data-edit>' + U.esc(x.text) + '</textarea><div class="ci-b"><button class="btn sm ghost" data-mv="up" title="Move up">↑</button><button class="btn sm ghost" data-mv="down" title="Move down">↓</button><button class="btn sm ghost" data-flip title="Move to the other side">⇄</button><button class="btn sm ghost" data-del title="Delete">✕</button></div></div>';
      }).join("") : '<p class="small muted">No items yet. Use “🗂️ Add to index card” in any lesson, or the suggestions above.</p>') +
        '<label class="f">Free notes (' + side + ')</label><textarea rows="3" class="mono" data-free="' + side + '">' + U.esc(P.card[side] || "") + '</textarea><div class="row"><input data-new="' + side + '" placeholder="Add your own line…" style="flex:1"><button class="btn sm" data-addnew="' + side + '">+ Add</button></div></div>';
    });
    h += '<div id="printCard" aria-hidden="true"></div>';
    b.innerHTML = h;
    function counts() { ["front", "back"].forEach(function (side) { var w = items.filter(function (x) { return x.side === side; }).reduce(function (s, x) { return s + U.words(x.text); }, 0) + U.words(P.card[side]); var el = b.querySelector("#cw-" + side); if (el) el.textContent = w + " words" + (w > 260 ? " · probably too much for one side" : ""); }); }
    counts();
    b.querySelector("#cSz").onchange = function () { var v = this.value; if (v === "custom") { sz.preset = "custom"; } else { sz.preset = v; sz.w = SIZES[v][0]; sz.h = SIZES[v][1]; sz.unit = SIZES[v][2]; } F.store.save(); PL.card(b); };
    ["cW", "cH", "cU"].forEach(function (k) { var e = b.querySelector("#" + k); if (e) e.onchange = function () { sz.w = +b.querySelector("#cW").value || sz.w; sz.h = +b.querySelector("#cH").value || sz.h; sz.unit = b.querySelector("#cU").value; F.store.save(); }; });
    b.querySelectorAll("[data-sug]").forEach(function (x) { x.onclick = function () { var s = sug[+x.getAttribute("data-sug")]; if (G.addCard(s.text, s.kind, s.topic)) PL.card(b); }; });
    b.querySelectorAll(".ci").forEach(function (row) {
      var it = items.filter(function (x) { return x.id === row.getAttribute("data-id"); })[0];
      row.querySelector("[data-edit]").oninput = function () { it.text = this.value; F.store.saveSoon(); counts(); };
      row.querySelector("[data-del]").onclick = function () { items.splice(items.indexOf(it), 1); F.store.save(); PL.card(b); };
      row.querySelector("[data-flip]").onclick = function () { it.side = it.side === "front" ? "back" : "front"; F.store.save(); PL.card(b); };
      row.querySelectorAll("[data-mv]").forEach(function (m) { m.onclick = function () { var same = items.filter(function (x) { return x.side === it.side; }), k = same.indexOf(it), other = same[k + (m.getAttribute("data-mv") === "up" ? -1 : 1)]; if (!other) return; var a = items.indexOf(it), c = items.indexOf(other); items[a] = other; items[c] = it; F.store.save(); PL.card(b); }; });
    });
    b.querySelectorAll("[data-free]").forEach(function (t) { t.oninput = function () { P.card[t.getAttribute("data-free")] = t.value; F.store.saveSoon(); counts(); }; });
    b.querySelectorAll("[data-addnew]").forEach(function (x) { x.onclick = function () { var side = x.getAttribute("data-addnew"), inp = b.querySelector('[data-new="' + side + '"]'); if (G.addCard(inp.value, "note", null)) { items[items.length - 1].side = side; F.store.save(); PL.card(b); } }; });
    b.querySelector("#cPrint").onclick = function () {
      var u = sz.unit === "mm" ? "mm" : "in", pc = b.querySelector("#printCard");
      pc.innerHTML = ["front", "back"].map(function (side) { return '<div class="pcard" style="width:' + sz.w + u + ";height:" + sz.h + u + '"><div class="pc-side">' + side.toUpperCase() + "</div>" + items.filter(function (x) { return x.side === side; }).map(function (x) { return "<div>• " + U.esc(x.text) + "</div>"; }).join("") + (P.card[side] ? '<div style="white-space:pre-wrap">' + U.esc(P.card[side]) + "</div>" : "") + "</div>"; }).join("");
      document.body.classList.add("print-card"); window.print(); setTimeout(function () { document.body.classList.remove("print-card"); }, 500);
    };
  };
})();

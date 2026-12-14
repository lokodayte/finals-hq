(function () {
  var F = FHQ, U = F.u, E = F.E;
  var SUBS = [["stats", "Statistics"]];
  var MODES = {diag: "Diagnostic", learn: "Learning", sim: "Exam simulation", weak: "Weakness", quick: "Quick review", final: "Final review", one: "Single question"};
  var TIMED = {sim: 1, quick: 1};
  var FEEDBACK = {learn: 1, weak: 1, final: 1, one: 1};

  function pool(sub) {
    return E.subjQ[sub] || E.subjQ.stats;
  }
  function newSession(mode, sub, qids, title, minutes, extra) {
    var s = {id: U.uid("ex"), mode: mode, subject: sub, title: title, qids: qids, resp: {}, flags: {}, checked: {}, cur: 0, startedAt: Date.now(), minutes: minutes || 0, endAt: minutes ? Date.now() + minutes * 60000 : 0, extended: 0, submitted: false};
    if (extra) Object.keys(extra).forEach(function (k) { s[k] = extra[k]; });
    F.S.activeExam = s; F.store.save(); return s;
  }
  function build(q) {
    var sub = q.subject || (q.exam ? E.subjectOfExam(q.exam) : "stats"), mode = q.start, P = pool(sub), ids, title, min = 0;
    var topics = q.topic ? q.topic.split(",") : null, kinds = q.kind ? q.kind.split(",") : null;
    function filt(L) { return L.filter(function (x) { return (!topics || topics.indexOf(x.topic) >= 0) && (!kinds || kinds.indexOf(x.kind) >= 0); }); }
    if (mode === "one") { var one = E.Q[q.q]; if (!one) return null; return newSession("one", one.subject, [one.id], one.title); }
    if (mode === "sim") {
      var ex = E.examById(q.exam); if (!ex) return null;
      return newSession("sim", E.subjectOfExam(ex.id), ex.questions.slice(), ex.title, ex.minutes, {examId: ex.id});
    }
    if (mode === "diag") {
      var byT = {}; P.forEach(function (x) { if (x.diff <= 2) (byT[x.topic] = byT[x.topic] || []).push(x); });
      ids = []; Object.keys(byT).forEach(function (t) { ids = ids.concat(E.pick(byT[t], 1).map(function (x) { return x.id; })); });
      return newSession("diag", sub, U.shuffle(ids), F.subjects[sub].name + " diagnostic");
    }
    if (mode === "learn") { var L = filt(P); ids = E.pick(L, Math.min(L.length, 15), {spreadTopics: !topics}).map(function (x) { return x.id; }); title = F.subjects[sub].name + " — learning" + (topics ? ": " + topics.map(function (t) { return E.topicName(sub, t); }).join(", ") : ""); return newSession("learn", sub, ids, title); }
    if (mode === "weak") {
      var mis = E.unresolved(sub).map(function (m) { return m.qid; }), ts = E.topicStats(sub);
      var weakT = Object.keys(ts).filter(function (t) { return ts[t].n > 0 && ts[t].acc < 0.8; });
      mis.forEach(function (id) { var t = E.Q[id].topic; if (weakT.indexOf(t) < 0) weakT.push(t); });
      var extra = E.pick(P.filter(function (x) { return weakT.indexOf(x.topic) >= 0 && mis.indexOf(x.id) < 0; }), 12, {spreadTopics: true}).map(function (x) { return x.id; });
      ids = mis.slice(0, 10).concat(extra).slice(0, 15);
      if (!ids.length) return "empty";
      return newSession("weak", sub, ids, F.subjects[sub].name + " — weakness practice");
    }
    if (mode === "quick") {
      min = +q.min || 10; var L2 = filt(P).filter(function (x) { return x.kind !== "essay" && x.kind !== "code"; }), picked = [], tot = 0;
      E.pick(L2, L2.length, {spreadTopics: true}).some(function (x) { var m = E.estMinutes(x); if (tot + m <= min * 1.05 || !picked.length) { picked.push(x.id); tot += m; } return tot >= min * 0.9; });
      return newSession("quick", sub, picked, min + "-minute " + F.subjects[sub].name + " quiz", min);
    }
    if (mode === "final") {
      var ts2 = E.topicStats(sub), core = P.filter(function (x) { return x.core && x.kind !== "essay"; });
      core.sort(function (a, b) { var A = ts2[a.topic].acc == null ? 0.5 : ts2[a.topic].acc, B2 = ts2[b.topic].acc == null ? 0.5 : ts2[b.topic].acc; return A - B2; });
      var mist = E.unresolved(sub).map(function (m) { return m.qid; }).slice(0, 6);
      ids = mist.concat(E.pick(core.slice(0, 40), 14, {spreadTopics: true}).map(function (x) { return x.id; }).filter(function (id) { return mist.indexOf(id) < 0; })).slice(0, 18);
      return newSession("final", sub, ids, F.subjects[sub].name + " — final review");
    }
    return null;
  }

  F.views.exams = function (el, q) {
    var S = F.S;
    // Only Statistics uses the exam center now. Programming practice lives in the Coding Gym.
    if (q.subject === "prog" || (q.exam && q.exam.indexOf("prog") === 0)) { history.replaceState(null, "", "#/prog"); return F.views.prog(el, {}); }
    if (q.subject && q.subject !== "stats") q.subject = "stats";
    if (S.activeExam && S.activeExam.subject !== "stats") { S.activeExam = null; F.store.save(); }
    if (q.start) {
      var act = S.activeExam;
      var go = function () {
        var s = build(q); history.replaceState(null, "", "#/exams");
        if (s === "empty") { F.ui.toast("No mistakes or weak topics yet — take a diagnostic or learning set first."); F.render(); return; }
        if (!s) { F.ui.toast("Couldn’t build that session", "bad"); F.render(); return; }
        if (s.mode === "sim" && s.subject === "stats" && S.settings.statsTablesInSim === "ask") askTables(s, el); else { s.allowTables = s.subject === "stats" && (S.settings.statsTablesInSim === "yes" || !TIMED[s.mode] && s.mode !== "diag"); F.store.save(); run(el); }
      };
      if (act && !act.submitted && (TIMED[act.mode] || act.mode === "diag") && Object.keys(act.resp).length) {
        history.replaceState(null, "", "#/exams");
        F.ui.confirm("You have an unfinished " + MODES[act.mode] + " (“" + act.title + "”). Start a new session and discard it?", go);
        lobby(el, q); return;
      }
      return go();
    }
    if (q.resume && S.activeExam) return run(el);
    if (q.result) return results(el, S.examHistory.filter(function (h) { return h.id === q.result; })[0]);
    lobby(el, q);
  };
  function askTables(s, el) {
    var m = F.ui.modal("Permitted resources", "<p>Your professor’s rules for tables/calculators on the final aren’t known. For this simulation, should the z/t tables be available?</p><div class=\"row end\"><button class=\"btn\" id=\"tbNo\">No resources (strict)</button><button class=\"btn primary\" id=\"tbYes\">Allow tables</button></div><p class=\"tiny muted\">Change the default in Settings once you know the rules.</p>");
    m.el.querySelector("#tbNo").onclick = function () { s.allowTables = false; F.store.save(); m.close(); run(el); };
    m.el.querySelector("#tbYes").onclick = function () { s.allowTables = true; F.store.save(); m.close(); run(el); };
  }

  function lobby(el, q) {
    var S = F.S, sub = q.subject || "stats", act = S.activeExam, exams = E.exams[sub];
    var hist = S.examHistory.filter(function (h) { return h.subject === sub; }).slice().reverse();
    var h = '<div class="page-h"><div><h1>Exam center</h1><div class="muted small">All questions have verified answers. Numeric answers accept reasonable rounding (table vs exact).</div></div><div class="row">' + SUBS.map(function (s) { return '<a class="btn sm ' + (sub === s[0] ? "on" : "") + '" href="#/exams?subject=' + s[0] + '">' + F.ui.badge(s[0]) + " " + s[1] + "</a>"; }).join("") + "</div></div>";
    if (act && !act.submitted) h += '<div class="notice info"><strong>Unfinished:</strong> ' + U.esc(act.title) + " (" + MODES[act.mode] + ", " + Object.keys(act.resp).length + "/" + act.qids.length + ' answered) <a class="btn sm primary" href="#/exams?resume=1">Resume</a> <button class="btn sm" id="discard">Discard</button></div>';
    var ex = U.esc;
    var modesH = '<div class="grid g2">' +
      card("Diagnostic", "One question per topic, no feedback until the end. Shows where to start — not mastery.", '<a class="btn primary" href="#/exams?start=diag&subject=' + sub + '">Start diagnostic</a>') +
      card("Learning mode", "Immediate feedback, hints and full solutions. Pick a topic or mix.", '<div class="row"><select id="lTopic"><option value="">Mixed topics</option>' + Object.keys(E.topics[sub]).map(function (t) { return '<option value="' + t + '">' + ex(E.topicName(sub, t)) + "</option>"; }).join("") + '</select><button class="btn primary" id="lGo">Start</button></div>') +
      card("Weakness mode", E.unresolved(sub).length + " unresolved mistakes + new questions from weak topics.", '<a class="btn primary" href="#/exams?start=weak&subject=' + sub + '">Practise weaknesses</a>') +
      card("Quick review", "Timed short quiz, results at the end.", '<div class="row">' + [5, 10, 15].map(function (m) { return '<a class="btn" href="#/exams?start=quick&subject=' + sub + "&min=" + m + '">' + m + " min</a>"; }).join("") + "</div>") +
      card("Final review", "Essential (core) questions, weakest topics first, plus your open mistakes. Feedback on.", '<a class="btn primary" href="#/exams?start=final&subject=' + sub + '">Start final review</a>') +
      card("Question bank", pool(sub).length + " questions in " + Object.keys(E.topics[sub]).length + " topics.", '<a class="btn" href="#/exams?start=learn&subject=' + sub + '">Random mixed set</a>') + "</div>";
    var simH = '<div class="card"><h2>Exam simulations (timed, answers hidden, auto-submit)</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Exam</th><th>Questions</th><th>Time</th><th>Best</th><th>Last</th><th></th></tr></thead><tbody>' + exams.map(function (x) {
      var hs = S.examHistory.filter(function (hh) { return hh.examId === x.id && hh.score != null; }), best = hs.length ? Math.max.apply(null, hs.map(E.recScore)) : null, last = hs.length ? E.recScore(hs[hs.length - 1]) : null;
      return "<tr><td><strong>" + ex(x.title) + '</strong><div class="tiny muted">' + ex(x.desc || "") + "</div></td><td>" + x.questions.length + "</td><td>" + x.minutes + " min</td><td>" + U.pct(best) + "</td><td>" + U.pct(last) + '</td><td><a class="btn sm primary" href="#/exams?start=sim&exam=' + x.id + '">Start</a></td></tr>';
    }).join("") + '</tbody></table></div><p class="tiny muted">' + "Times are editable estimates — your calendar shows the real exam as 8:00–9:00 AM. " + "You can choose a one-time +10-minute practice extension when time runs out (the result is marked “extended”).</p></div>";
    var histH = '<div class="card"><h2>History</h2>' + (hist.length ? '<table class="tbl"><thead><tr><th>Date</th><th>Session</th><th>Mode</th><th>Score</th><th></th></tr></thead><tbody>' + hist.slice(0, 25).map(function (x) { return "<tr><td>" + new Date(x.end).toLocaleString([], {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}) + "</td><td>" + ex(x.title) + (x.extended ? ' <span class="pill">extended</span>' : "") + "</td><td>" + MODES[x.mode] + "</td><td>" + U.pct(E.recScore(x)) + (x.pending ? ' <span class="tiny muted">' + x.pending + " pending</span>" : "") + '</td><td><a class="btn sm" href="#/exams?result=' + x.id + '">Review</a></td></tr>'; }).join("") + "</tbody></table>" : '<p class="muted">No completed sessions yet.</p>') + "</div>";

    var nextSim = exams.filter(function (x) { return !S.examHistory.some(function (hh) { return hh.examId === x.id; }); })[0] || exams[0];
    h += F.ui.tiles([
      {ico: "✏️", title: "Learn with hints", sub: "Instant feedback + full solutions", href: "#/exams?start=learn&subject=" + sub, main: true},
      {ico: "⚡", title: "Quick 10-minute quiz", sub: "A short warm-up", href: "#/exams?start=quick&subject=" + sub + "&min=10", main: true},
      {ico: "🎯", title: "Full practice exam", sub: nextSim ? nextSim.title + " · " + nextSim.minutes + " min" : "", href: "#/exams?start=sim&exam=" + (nextSim ? nextSim.id : ""), main: true}], "big");
    h += '<div class="section-t">🎯 All practice exams</div>' + F.ui.tiles(exams.map(function (x) {
      var hs = S.examHistory.filter(function (hh) { return hh.examId === x.id && hh.score != null; }), best = hs.length ? Math.max.apply(null, hs.map(E.recScore)) : null;
      return {ico: best == null ? "📝" : best >= 0.8 ? "🌟" : "✅", title: x.title, sub: x.questions.length + " questions · " + x.minutes + " min" + (best == null ? " · not tried yet" : " · best " + U.pct(best)), href: "#/exams?start=sim&exam=" + x.id};
    }));
    h += F.ui.more("🧭 More ways to practise (diagnostic, weak spots, final review, by topic)", modesH) + F.ui.more("📜 Past results", histH) + F.ui.more("ℹ️ How the practice exams work", simH);
    el.innerHTML = h;
    function card(t, d, a) { return '<div class="card"><h3>' + t + '</h3><p class="small muted">' + d + "</p>" + a + "</div>"; }
    var lg = el.querySelector("#lGo"); if (lg) lg.onclick = function () { var t = el.querySelector("#lTopic").value; F.go("#/exams?start=learn&subject=" + sub + (t ? "&topic=" + t : "")); };
    var dc = el.querySelector("#discard"); if (dc) dc.onclick = function () { F.ui.confirm("Discard the unfinished session? Answers in it will be lost.", function () { F.S.activeExam = null; F.store.save(); lobby(el, q); }); };
  }

  /* ---------- runner ---------- */
  var timerIv = null;
  function run(el) {
    var s = F.S.activeExam; if (!s) return lobby(el, {});
    var fb = !!FEEDBACK[s.mode], timed = !!s.endAt;
    function draw() {
      var qid = s.qids[s.cur], q = E.Q[qid];
      var answered = function (id) { var r = s.resp[id]; return r && Object.keys(r).some(function (k) { return !/^o/.test(k) && r[k] != null && r[k] !== ""; }); };
      var nAns = s.qids.filter(answered).length;
      var h = '<div class="exam-bar"><div class="row">' + F.ui.badge(s.subject) + "<strong>" + U.esc(s.title) + '</strong><span class="pill">' + MODES[s.mode] + "</span></div>" +
        '<div class="row"><span class="small">' + nAns + "/" + s.qids.length + " answered</span>" + (timed ? '<span class="clock" id="clk">--:--</span>' : "") + (s.allowTables ? '<button class="btn sm" id="tblBtn">z/t tables</button>' : "") + '<button class="btn sm" id="saveExit">Save & exit</button>' + (s.subject === "stats" ? '<button class="btn sm" id="expAll" title="Download the whole test as it is now, for an AI reviewer">Export</button>' : "") + (fb ? '<button class="btn sm primary" id="finish">Finish</button>' : '<button class="btn sm primary" id="submit">Submit</button>') + "</div></div>";
      h += '<div class="grid g3"><div class="span2"><div class="row between" style="margin-bottom:.4rem"><span class="small muted">Question ' + (s.cur + 1) + " of " + s.qids.length + '</span><button class="btn sm ' + (s.flags[qid] ? "on" : "") + '" id="flag">⚑ ' + (s.flags[qid] ? "Flagged" : "Flag for later") + "</button></div>" + F.ui.bar((s.cur + 1) / s.qids.length) + '<div id="qhost" style="margin-top:.6rem"></div><div class="row between" style="margin-top:.6rem"><button class="btn" id="prev" ' + (s.cur ? "" : "disabled") + '>← Previous</button><span class="tiny muted">← → to navigate · F to flag</span><button class="btn" id="next">' + (s.cur < s.qids.length - 1 ? "Next / skip →" : "Last question") + "</button></div></div>" +
        '<div><div class="card"><h3>Questions</h3><div class="qnav">' + s.qids.map(function (id, i) {
          var cls = i === s.cur ? " cur" : ""; if (answered(id)) cls += " ans"; if (s.flags[id]) cls += " flag";
          if (fb && s.checked[id] != null) cls += s.checked[id] >= 0.999 ? " right" : " wrong";
          return '<button class="qn' + cls + '" data-go="' + i + '" aria-label="Question ' + (i + 1) + '">' + (i + 1) + "</button>";
        }).join("") + '</div><p class="tiny muted" style="margin-top:.5rem">' + (fb ? "Feedback is on: check each answer." : "Answers are hidden until you submit. Flag (●) and come back.") + " Progress saves automatically.</p></div>" +
        (s.mode === "diag" ? '<div class="notice small">Diagnostic: don’t look anything up. A blank is better than a guess you can’t explain.</div>' : "") + "</div></div>";
      el.innerHTML = h;
      F.C.question(el.querySelector("#qhost"), q, {
        mode: fb ? "learn" : "sim", resp: s.resp[qid] || (s.resp[qid] = {}), checked: fb && s.checked[qid] != null, recorded: s.checked[qid] != null, recMode: s.mode,
        onChange: function () { F.store.saveSoon(); updNav(); },
        onRecord: function (g) { s.checked[qid] = g.score; F.store.save(); updNav(); },
        onCheck: function () { updNav(); }
      });
      function updNav() { var b = el.querySelectorAll(".qn"); s.qids.forEach(function (id, i) { if (b[i]) { b[i].classList.toggle("ans", answered(id)); if (fb && s.checked[id] != null) b[i].classList.add(s.checked[id] >= 0.999 ? "right" : "wrong"); } }); }
      el.querySelector("#prev").onclick = function () { if (s.cur) { s.cur--; F.store.saveSoon(); draw(); } };
      el.querySelector("#next").onclick = function () { if (s.cur < s.qids.length - 1) { s.cur++; F.store.saveSoon(); draw(); } };
      el.querySelector("#flag").onclick = function () { s.flags[qid] = !s.flags[qid]; F.store.saveSoon(); draw(); };
      el.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { s.cur = +b.getAttribute("data-go"); F.store.saveSoon(); draw(); }; });
      el.querySelector("#saveExit").onclick = function () { F.store.save(); F.go("#/exams?subject=" + s.subject); };
      var tb = el.querySelector("#tblBtn"); if (tb) tb.onclick = function () { F.ui.modal("z and t tables", '<div class="grid g2"><div>' + F.zTableHtml(null) + "</div><div>" + F.tTableHtml(null, null) + "</div></div>", {wide: true}); };
      var sub = el.querySelector("#submit");
      if (sub) sub.onclick = function () {
        var un = s.qids.filter(function (id) { return !answered(id); }).length, fl = s.qids.filter(function (id) { return s.flags[id]; }).length;
        F.ui.confirm((un ? un + " unanswered. " : "") + (fl ? fl + " flagged. " : "") + "Submit now?", function () { submit(el); });
      };
      var xa = el.querySelector("#expAll"); if (xa) xa.onclick = function () { F.store.save(); F.ASview.exportTest("quiz:" + s.id); };
      var fin = el.querySelector("#finish"); if (fin) fin.onclick = function () { submit(el); };
      tickClock();
    }
    function tickClock() {
      if (!timed) return; var c = document.getElementById("clk"); var left = s.endAt - Date.now();
      if (c) { c.textContent = F.T.fmt(Math.max(0, left)); c.classList.toggle("low", left < 5 * 60000); }
      if (left <= 0 && !s.submitted && !s.expiring) {
        s.expiring = true;
        if (!s.extended && s.mode === "sim") {
          var m = F.ui.modal("Time’s up", '<p>Time is up. In the real exam your paper is collected now.</p><p class="small muted">Auto-submitting in <strong id="axs">20</strong> s.</p><div class="row end"><button class="btn" id="ext">+10 min practice extension (marked “extended”)</button><button class="btn primary" id="subNow">Submit now</button></div>', {onClose: function () { if (!s.submitted && !s.extended) submit(el); }});
          var n = 20, iv2 = setInterval(function () { n--; var x = document.getElementById("axs"); if (x) x.textContent = n; if (n <= 0) { clearInterval(iv2); m.close(); } }, 1000);
          m.el.querySelector("#ext").onclick = function () { clearInterval(iv2); s.extended = 10; s.endAt = Date.now() + 10 * 60000; s.expiring = false; F.store.save(); m.close(); };
          m.el.querySelector("#subNow").onclick = function () { clearInterval(iv2); m.close(); };
        } else submit(el);
      }
    }
    clearInterval(timerIv); timerIv = setInterval(tickClock, 500);
    function key(e) {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (e.key === "ArrowRight" && s.cur < s.qids.length - 1) { s.cur++; draw(); }
      else if (e.key === "ArrowLeft" && s.cur > 0) { s.cur--; draw(); }
      else if (e.key === "f" || e.key === "F") { s.flags[s.qids[s.cur]] = !s.flags[s.qids[s.cur]]; F.store.saveSoon(); draw(); }
    }
    document.addEventListener("keydown", key);
    F.cleanup = function () { clearInterval(timerIv); document.removeEventListener("keydown", key); };
    draw();
  }

  function submit(el) {
    var s = F.S.activeExam; if (!s || s.submitted) return;
    s.submitted = true; clearInterval(timerIv);
    var fb = !!FEEDBACK[s.mode], scores = [], byTopic = {}, pending = 0;
    s.qids.forEach(function (id) {
      var q = E.Q[id], r = s.resp[id] || {}, g;
      if (fb) { g = s.checked[id] != null ? {score: s.checked[id]} : E.gradeQ(q, r); if (s.checked[id] == null && g.score != null && !g.self && !g.review) { E.record(q, r, s.mode); s.checked[id] = g.score; } }
      else { g = E.gradeQ(q, r); if (g.score != null && !g.review && !(g.self && g.pending)) { if (!(q.parts.some(function (p) { return p.type === "written" || p.type === "code"; }))) E.record(q, r, s.mode); else if (!g.self) E.record(q, r, s.mode); } }
      var sc = s.checked[id] != null ? s.checked[id] : g.score;
      var needSelf = !!g.review || q.parts.some(function (p, i) { return (p.type === "written" && !(r[i] && r[i].selfSaved)) || (p.type === "code" && !(r[i] && (r[i].tests === true || r[i].selfSaved))); });
      if (needSelf && s.checked[id] == null) { pending++; sc = null; }
      var t = byTopic[q.topic] = byTopic[q.topic] || {n: 0, sum: 0, graded: 0};
      t.n++; if (sc != null) { t.sum += sc; t.graded++; scores.push(sc); }
    });
    var rec = {id: s.id, examId: s.examId || "", mode: s.mode, subject: s.subject, title: s.title, start: s.startedAt, end: Date.now(), qids: s.qids, resp: s.resp, checked: s.checked, extended: s.extended,
      score: scores.length ? scores.reduce(function (a, b) { return a + b; }, 0) / s.qids.length : null, graded: scores.length, pending: pending, byTopic: byTopic, allowTables: s.allowTables};
    if (pending) rec.score = scores.length ? scores.reduce(function (a, b) { return a + b; }, 0) / (s.qids.length) : null;
    F.S.examHistory.push(rec); F.S.activeExam = null; F.store.save();
    F.go("#/exams?result=" + rec.id);
  }

  function recalc(rec) {
    var scores = [], pending = 0, byTopic = {};
    rec.qids.forEach(function (id) {
      var q = E.Q[id], r = rec.resp[id] || {}, g = E.gradeQ(q, r);
      var needSelf = q.parts.some(function (p, i) { return (p.type === "written" && !(r[i] && r[i].selfSaved)) || (p.type === "code" && !(r[i] && (r[i].tests === true || r[i].selfSaved))); });
      var sc = rec.checked && rec.checked[id] != null ? rec.checked[id] : needSelf || g.review ? null : g.score;
      if (sc == null) pending++;
      var t = byTopic[q.topic] = byTopic[q.topic] || {n: 0, sum: 0, graded: 0}; t.n++; if (sc != null) { t.sum += sc; t.graded++; scores.push(sc); }
    });
    rec.score = scores.length ? scores.reduce(function (a, b) { return a + b; }, 0) / rec.qids.length : null; rec.pending = pending; rec.byTopic = byTopic; rec.graded = scores.length;
  }

  function results(el, rec) {
    if (!rec || !rec.qids.every(function (id) { return E.Q[id]; })) { el.innerHTML = '<p>This result belongs to a subject that was removed (its record is kept in your saved data). <a href="#/exams">Back</a></p>'; return; }
    if (!rec.cheered && rec.score != null) { rec.cheered = true; F.store.save(); setTimeout(function () { if (rec.score >= 0.8) F.celebrate("Brilliant — " + Math.round(rec.score * 100) + "%! 🎉"); else F.ui.toast(rec.score >= 0.6 ? "Solid effort! Review the misses below and you’ll climb fast. 💪" : "Every question you got wrong is now in your Mistakes notebook — that’s how you improve. 🌱", "good"); }, 250); }
    var sub = rec.subject, mins = Math.round((rec.end - rec.start) / 60000);
    var h = '<div class="page-h"><div><h1>Results — ' + U.esc(rec.title) + '</h1><div class="muted small">' + MODES[rec.mode] + " · " + new Date(rec.end).toLocaleString() + " · " + mins + " min" + (rec.extended ? ' · <span class="warn">used +' + rec.extended + " min extension</span>" : "") + '</div></div><div class="row"><a class="btn" href="#/exams?subject=' + sub + '">Exam center</a><a class="btn primary" href="#/exams?start=weak&subject=' + sub + '">Practise mistakes</a></div></div>';
    var at = sub === "stats" ? F.AS.build("quiz:" + rec.id) : null, as = at && at.sum, byT = {};
    if (as) as.topics.forEach(function (t) { byT[t.topic] = t.acc; });
    if (at) h += '<div id="asPanel"></div>';
    h += '<div class="grid g3"><div class="card"><div class="small muted">Score</div><div class="ring-score">' + (as ? Math.round(as.low * 100) + "%" : rec.score == null ? "—" : Math.round(rec.score * 100) + "%") + "</div>" + (as && as.pending ? '<div class="notice info small">' + as.counts.review + " answer" + (as.counts.review > 1 ? "s are" : " is") + " still pending (possible score " + Math.round(as.low * 100) + "–" + Math.round(as.high * 100) + "%). Pending is not wrong: self-assess written answers below, or import an AI review.</div>" : "") + (rec.mode === "diag" ? '<p class="small muted">Diagnostic = 1 question per topic. It points to where to start; it can’t prove mastery.</p>' : "") + "</div>" +
      '<div class="card span2"><h3>By topic</h3><table class="tbl"><thead><tr><th>Topic</th><th>Questions</th><th>Score</th><th>Next step</th></tr></thead><tbody>' + Object.keys(rec.byTopic).map(function (t) {
        var o = rec.byTopic[t], sc = as && t in byT ? byT[t] : o.graded ? o.sum / o.graded : null, lv = sc == null ? "" : sc < 0.6 ? "relearn" : sc < 0.8 ? "targeted" : sc < 0.9 ? "review" : "maintain";
        var lesson = F.statsLessons.filter(function (l) { return l.topics.indexOf(t) >= 0; })[0];
        return "<tr><td>" + U.esc(E.topicName(sub, t)) + "</td><td>" + o.n + '</td><td class="lv-' + lv + '">' + U.pct(sc) + "</td><td class=\"small\">" + (sc == null ? "self-assess" : sc < 0.8 ? (lesson ? '<a href="#/library?lesson=' + lesson.id + '">lesson</a> → ' : "") + '<a href="#/exams?start=learn&subject=' + sub + "&topic=" + t + '">practice</a>' : "keep reviewing") + "</td></tr>";
      }).join("") + "</tbody></table>" + (Object.keys(rec.byTopic).some(function (t) { return rec.byTopic[t].n < 5; }) ? '<p class="tiny muted">Topics with fewer than 5 answers overall are not classified as mastered.</p>' : "") + "</div></div>";
    h += '<div class="card" style="margin-top:.9rem"><div class="row between"><h2 style="margin:0">Review answers</h2><div class="row"><label class="chk small"><input type="checkbox" id="onlyWrong"> only incorrect / unassessed</label></div></div><div id="rv"></div></div>';
    el.innerHTML = h;
    if (at) F.ASview.panel(el.querySelector("#asPanel"), "quiz:" + rec.id, {onChange: function () { results(el, rec); }});
    var Q = {}; if (at) at.questions.forEach(function (x) { Q[x.id] = x; });
    function drawReview() {
      var only = el.querySelector("#onlyWrong").checked, host = el.querySelector("#rv"); host.innerHTML = "";
      rec.qids.forEach(function (id, i) {
        var q = E.Q[id], r = rec.resp[id] || {}, g = E.gradeQ(q, r), sc = rec.checked && rec.checked[id] != null ? rec.checked[id] : g.score;
        var needSelf = q.parts.some(function (p, k) { return (p.type === "written" && !(r[k] && r[k].selfSaved)) || (p.type === "code" && !(r[k] && (r[k].tests === true || r[k].selfSaved))); });
        var x = Q[id], stt = x ? x.status : null;
        if (only && (x ? stt === "correct" : sc >= 0.999 && !needSelf)) return;
        var wrap = document.createElement("div"); wrap.style.marginTop = ".8rem";
        wrap.innerHTML = '<div class="row between"><strong>' + (i + 1) + ". " + (x ? F.ASview.chip(stt) + (stt === "partial" || stt === "review" ? ' <span class="small muted">' + F.AS.pts(x.earned) + (x.pending ? "–" + F.AS.pts(x.earned + x.pending) : "") + " of " + x.points + " points</span>" : "") : needSelf ? '<span class="warn">needs self-assessment</span>' : sc >= 0.999 ? '<span class="good">✓ correct</span>' : sc > 0 ? '<span class="warn">partly correct (' + Math.round(sc * 100) + "%)</span>" : '<span class="bad">✗ incorrect</span>') + (rec.flags && rec.flags[id] ? " ⚑" : "") + "</strong>" + (needSelf ? '<button class="btn sm primary" data-ss="' + id + '">Save self-assessment</button>' : "") + "</div><div class=\"qh\"></div>" + (x ? x.parts.map(function (p) { return F.ASview.partAI(p); }).join("") : "");
        host.appendChild(wrap);
        F.C.question(wrap.querySelector(".qh"), q, {mode: "review", resp: r, allowSelf: needSelf, onChange: function () { F.store.saveSoon(); }});
        var ss = wrap.querySelector("[data-ss]");
        if (ss) ss.onclick = function () {
          q.parts.forEach(function (p, k) { if (p.type === "written" || p.type === "code") { r[k] = r[k] || {}; if (!r[k].checks) r[k].checks = p.rubric.map(function () { return false; }); r[k].selfSaved = true; } });
          rec.resp[id] = r; var g2 = E.record(q, r, rec.mode); rec.checked = rec.checked || {}; rec.checked[id] = g2.score; recalc(rec); F.store.save(); results(el, rec);
        };
      });
      if (!host.children.length) host.innerHTML = '<p class="muted">Nothing to show — all correct.</p>';
    }
    el.querySelector("#onlyWrong").onchange = drawReview; drawReview();
  }
})();

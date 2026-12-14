/* F.Coach — decides what to do next, from saved work only (no guesses, no random picks):
   1. unfinished work comes first (a running exam, then the page you worked on last). What comes after it is linked too;
   2. otherwise the first open step of the subject whose exam comes first. Finished steps and mastered exercises are never suggested again. */
(function () {
  var F = FHQ, U = F.u, C = F.Coach = {};
  function wb() { return F.WB.ensure(); } function gym() { return F.G.st(); }
  function pl(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function mins(ms) { return Math.max(0, Math.round(ms / 60000)); }
  function filled(x) { return x != null && (typeof x === "object" ? Object.keys(x).some(function (k) { return filled(x[k]); }) : String(x).trim() !== ""); }
  C.filled = filled;

  /* ---------------------------------------------------------------- where you stopped */
  C.note = function () { // called while you work; kept small: one entry, synced
    var l = F.S.last, h = location.hash; if (l && l.h === h && Date.now() - l.ts < 30000) return; F.S.last = {h: h, ts: Date.now()}; F.store.saveSoon();
  };
  var EX = function (g, id) { return (g.ex || {})[id]; };
  C.unfinished = function () {
    var out = [], w = wb(), g = gym(), S = F.S, last = S.last || {}, now = Date.now();
    function add(sub, kind, title, where, left, link, ts, run) { var same = last.h && last.h.split("&n=")[0] === link; out.push({sub: sub, kind: kind, title: title, where: where, left: left, link: link, ts: Math.max(ts || 0, same ? last.ts : 0), run: !!run}); }
    var a = w.active; if (a && !a.done) { var qs = F.WB.examQs(a.set), n = qs.filter(function (q) { return filled((a.answers || {})[q.id]); }).length, tl = a.min ? a.start + a.min * 6e4 - now : null; add("stats", "mock", F.WB.examTitle(a.set), "Question " + ((a.i || 0) + 1) + " of " + qs.length + " · " + n + " answered", tl == null ? pl(qs.length - n, "question") + " left" : tl > 0 ? mins(tl) + " min left on the clock" : "time is up — submit it", "#/stats?tab=mock", a.start, true); }
    var q = S.activeExam; if (q && !q.submitted) { var an = q.qids.filter(function (x) { return filled((q.resp || {})[x]); }).length; add(q.subject || "stats", "quiz", q.title || "Quick quiz", an + " of " + q.qids.length + " answered", pl(q.qids.length - an, "question") + " left", "#/exams?resume=1", q.startedAt, !!q.minutes); }
    var e = g.activeExam; if (e) { var en = e.qs.filter(function (x) { return filled((e.answers || {})[x]); }).length; add("prog", "gexam", e.title || "Exam simulation", "Task " + ((e.cur || 0) + 1) + " of " + e.qs.length + " · " + en + " started", e.durMin ? Math.max(0, mins(e.start + e.durMin * 6e4 - now)) + " min left on the clock" : pl(e.qs.length - en, "task") + " left", "#/prog?v=exam", e.start, true); }
    var p = g.activePaper; if (p && !p.done) add("prog", "pexam", p.title || "Paper mock final", "in progress", "", "#/prog?v=pexam", p.start, true);
    var s = w.sess; if (s && !s.end) add("stats", "sess", "Practice session", "Question " + Math.min((s.done || []).length + 1, s.size || 9e9) + (s.size ? " of " + s.size : ""), s.size ? pl(s.size - s.done.length, "question") + " left" : "ends when you want", "#/stats?tab=solve&sess=1", s.start);
    Object.keys(w.drafts).forEach(function (k) { // answers typed but not checked yet
      var d = w.drafts[k], qq = F.WB.byId(k.slice(k.indexOf(":") + 1)); if (!qq || qq.set === "mock" || !d || !filled(d.vals) || s && !s.end && s.cur === qq.id) return;
      var la = F.WB.attemptsFor(qq.id).slice(-1)[0]; if (la && (la.ts >= (d.ts || 0) || F.Rec.eq(la.vals, d.vals))) return;
      add("stats", "draft", qq.set === "official" ? "Practice test, question " + qq.n + ": " + qq.title : qq.title, "answer started, not checked yet", "1 question", "#/stats?tab=solve&q=" + qq.id, d.ts);
    });
    var id = g.cur, x = id && F.G.byId(id), r = x && EX(g, id); if (x && r && r.att && !r.att.done) add("prog", "code", x.title, g.drafts[id] != null ? "your code is saved" : "opened, nothing written yet", "1 exercise", codeLink(g.curMode || "endless", g.curTopic, id), Math.max(r.att.start || 0, r.lastTs || 0));
    return out.sort(function (m, n) { return (n.run ? 1 : 0) - (m.run ? 1 : 0) || n.ts - m.ts; });
  };
  function codeLink(mode, topic, id) { return "#/prog?v=code&mode=" + mode + (topic ? "&topic=" + topic : "") + "&ex=" + encodeURIComponent(id); }

  /* ---------------------------------------------------------------- Statistics: six steps */
  function wrong(p) { return p && (p.status === "incorrect" || p.status === "partial"); } // confirmed only; "review" = waiting for AI, never counted as a mistake
  C.stats = function () {
    var w = wb(), off = F.statsOfficial.qs, at = F.AS.build("official"), parts = 0, ai = 0, openQ = [], bad = {}, firstMock = null, n;
    at.questions.forEach(function (q, i) { if (!q.att && !(q.parts.length && q.parts.every(function (p) { return p.status !== "unanswered"; }))) openQ.push(off[i]); });
    off.forEach(function (q) { var ats = F.WB.attemptsFor(q.id).map(F.WB.live); q.parts.forEach(function (p) { parts++; if (ats.some(function (l) { return l[p.id] && l[p.id].ai; })) ai++; }); });
    w.exams.forEach(function (e) { if (e.done && e.min > 0 && e.set !== "official" && (!firstMock || e.end < firstMock)) firstMock = e.end; });
    /* every question that was ever confirmed wrong; open = the latest attempt still is */
    w.att.forEach(function (a) { var q = F.WB.byId(a.qid); if (!q) return; var lv = F.WB.live(a), b = Object.keys(lv).some(function (k) { return wrong(lv[k]); }); if (!b && !bad[a.qid]) return; var o = bad[a.qid] = bad[a.qid] || {q: q, ts: a.ts}; o.open = b; o.last = a.ts; if (b) o.ts = a.ts; });
    /* a mock question can't be opened again: it counts as repaired after a right answer to another question of the same topic */
    function right(a) { var lv = F.WB.live(a), k = Object.keys(lv); return k.length && k.every(function (p) { return !wrong(lv[p]) && lv[p].status !== "unanswered"; }); }
    Object.keys(bad).forEach(function (k) { var o = bad[k]; if (o.q.set === "mock" && o.open) o.open = !w.att.some(function (a) { var q = F.WB.byId(a.qid); return q && q.set !== "mock" && q.topic === o.q.topic && a.ts > o.ts && right(a); }); });
    var all = Object.keys(bad).map(function (k) { return bad[k]; }), offBad = all.filter(function (x) { return x.q.set === "official"; }), offOpen = offBad.filter(function (x) { return x.open; }), restOpen = all.filter(function (x) { return x.open && x.q.set !== "official"; }), sim = null;
    /* weak topics: something confirmed wrong (or named by the AI reviewer) that was not followed by two right answers to other questions of the topic */
    var topics = {}; function weak(t, ts, why) { if (!F.WB.topicKnown(t)) return; var o = topics[t]; if (!o) topics[t] = {t: t, ts: ts, why: why}; else if (ts > o.ts) { o.ts = ts; o.why = why; } }
    all.forEach(function (x) { if (x.q.set !== "mock") weak(x.q.topic, x.ts, "a mistake in “" + x.q.title + "”"); });
    var gr = (F.S.ai || {}).grades || {}; Object.keys(gr).forEach(function (k) { (gr[k].topics || []).forEach(function (t) { weak(typeof t === "string" ? t : t.topic, gr[k].ts, "named in the AI review"); }); });
    var tl = Object.keys(topics).map(function (k) { var o = topics[k], ok = {}; w.att.forEach(function (a) { var q = F.WB.byId(a.qid); if (!q || q.topic !== k || a.ts <= o.ts || q.set === "official") return; if (right(a)) ok[q.id] = 1; }); o.ok = Math.min(2, Object.keys(ok).length); o.done = o.ok >= 2; return o; });
    var weakOpen = tl.filter(function (x) { return !x.done; }), ex = F.S.ai && F.S.ai.exports && F.S.ai.exports[at.id], set = w.settings, L = [];
    function step(title, done, total, ok, why, link, act, unit, x) { L.push(Object.assign({n: L.length + 1, title: title, done: done, total: total, ok: ok, why: why, link: link, act: act, unit: unit}, x)); }
    n = openQ[0];
    step("Complete the professor's practice test", off.length - openQ.length, off.length, !openQ.length, "It is the closest thing to your real final.", n ? "#/stats?tab=solve&q=" + n.id : "#/stats?tab=test", n ? "Question " + n.n + ": " + n.title : "Practice test", "question");
    step("Check every answer with an AI", ai, parts, ai >= parts || !!set.skipAI, ex ? "You exported the test. Next: import the grading file the AI gave you." : "The app can't judge written explanations. An AI checks all answers in one file.", "#/stats?tab=results&a=official", ex ? "Import the AI's grading" : "Export the whole test", "answer part", {skip: !!set.skipAI && ai < parts, exported: !!ex});
    n = offOpen[0]; step("Fix your wrong answers", offBad.length - offOpen.length, offBad.length, !offOpen.length, n ? "Read why it was wrong, then solve it again." : "No confirmed mistakes are open.", n ? "#/stats?tab=solve&q=" + n.q.id : "#/stats?tab=test", n ? "Question " + n.q.n + ": " + n.q.title : "Practice test", "question");
    n = weakOpen[0]; var pk = n && F.WB.pick("topic", n.t), other = n && pk && F.WB.qState(pk).mastered && F.WB.pick("topic", n.t, [pk.id]); if (other && !F.WB.qState(other).mastered) pk = other;
    step("Practise your weak topics", tl.length - weakOpen.length, tl.length, !weakOpen.length, n ? F.WB.topicName(n.t) + ": " + n.why + ". Two right answers to new questions close this topic (" + n.ok + " of 2)." : "No weak topic is open.", pk ? "#/stats?tab=solve&q=" + pk.id : "#/stats?tab=work", pk ? pk.title : "Practice", "topic");
    step("Take one full timed mock final", firstMock ? 1 : 0, 1, !!firstMock, "No help, with the clock running, like the real exam.", "#/stats?tab=mock", "Start a mock final", "mock final");
    n = restOpen[0]; if (n && n.q.set === "mock") sim = F.WB.pick("topic", n.q.topic); step("Review what is left, and the formulas", all.length - restOpen.length - offOpen.length, all.length, !!firstMock && !restOpen.length && !offOpen.length, n ? sim ? "You missed “" + n.q.title + "” in a mock final. Solve a similar question to repair it." : "Still wrong the last time you answered it." : "Read the formula sheet once more.", n ? "#/stats?tab=solve&q=" + (sim || n.q).id : "#/stats?tab=formulas", n ? (sim || n.q).title : "Formula sheet", "question");
    var cur = L.filter(function (x) { return !x.ok; })[0] || null, cnt = at.sum.counts, o = F.WB.official();
    return {sub: "stats", steps: L, cur: cur, counts: {total: off.length, parts: parts, attempted: o.tried, completed: off.length - openQ.length, correct: cnt.correct, partial: cnt.partial, incorrect: cnt.incorrect, review: cnt.review, unanswered: cnt.unanswered, mastered: o.qMastered}, weak: weakOpen};
  };

  /* tests with parts that only an AI (or you) can judge */
  C.waiting = function () {
    return F.AS.list().slice(0, 20).map(function (x) { var at = F.AS.build(x.ref); if (!at || !at.finished || !at.sum.counts.review) return null; var ex = ((F.S.ai || {}).exports || {})[at.id]; return {ref: x.ref, title: at.title, n: at.sum.counts.review, exported: ex ? ex.ts : 0}; }).filter(Boolean);
  };

  /* ---------------------------------------------------------------- Programming: four steps (the exam is on paper) */
  C.coding = function () {
    var g = gym(), G = F.G, rv = G.bank.filter(function (x) { return x.t === "review"; }), L = [], order = {practicing: 0, assisted: 1, not: 2};
    function step(title, done, total, ok, why, link, act, unit) { L.push({n: L.length + 1, title: title, done: done, total: total, ok: ok, why: why, link: link, act: act, unit: unit}); }
    var st = rv.map(function (x) { return {x: x, s: G.reviewStatus(x.id)}; }), open = st.filter(function (y) { return y.s in order; }).sort(function (a, b) { return order[a.s] - order[b.s]; }), n = open[0];
    step("Solve the professor's review on your own", rv.length - open.length, rv.length, !open.length, !n ? "All solved without help." : n.s === "assisted" ? "You solved this one with help. Now do it without hints." : n.s === "practicing" ? "You started this one; it does not pass yet." : "The review is the closest thing to your real final.", n ? codeLink("review", null, n.x.id) : "#/prog?v=review", n ? n.x.title : "Professor's review", "question");
    /* real mistakes outside the review: failed and never solved, or only solved with help */
    var mis = Object.keys(g.ex).filter(function (id) { var x = G.byId(id), r = g.ex[id]; return x && x.t !== "review" && (r.fails > 0 || r.assistedSolve || r.everSol); }), mo = mis.filter(function (id) { return !g.ex[id].indep; }).sort(function (a, b) { return (g.ex[a].solved ? 1 : 0) - (g.ex[b].solved ? 1 : 0) || (g.ex[b].lastTs || 0) - (g.ex[a].lastTs || 0); }), m = mo[0] && G.byId(mo[0]);
    step("Fix your coding mistakes", mis.length - mo.length, mis.length, !mo.length, m ? (g.ex[m.id].solved ? "Solved only with help so far." : "Your last try did not pass.") + " Topic: " + G.topicName(m.t) + "." : "No open mistakes.", m ? codeLink("weak", null, m.id) : "#/prog?v=stats", m ? m.title : "Mistakes", "exercise");
    var best = {}; g.paper.forEach(function (a) { var v = F.gymPaper && F.gymPaper.paperScore ? F.gymPaper.paperScore(a).v : null; if (v != null && (best[a.ex] == null || v > best[a.ex])) best[a.ex] = v; }); var ho = rv.filter(function (x) { return !(best[x.id] >= 0.8); });
    step("Write the review answers by hand", rv.length - ho.length, rv.length, !ho.length, "Your exam is on paper. Write, then check yourself (80% or more counts).", ho[0] ? "#/prog?v=paper&ex=" + encodeURIComponent(ho[0].id) : "#/prog?v=paper", ho[0] ? ho[0].title : "Handwritten code", "question");
    var px = g.pexams.filter(function (e) { return e.done; }).length; step("Take one paper mock final", Math.min(1, px), 1, px > 0, "Timed, no running code, like the real exam.", "#/prog?v=pexam", "Start a paper final", "mock final");
    var ids = Object.keys(g.ex).filter(function (id) { return G.byId(id); });
    return {sub: "prog", steps: L, cur: L.filter(function (x) { return !x.ok; })[0] || null, counts: {tried: ids.filter(function (i) { return g.ex[i].tries > 0; }).length, alone: ids.filter(function (i) { return g.ex[i].indep; }).length, helped: ids.filter(function (i) { return g.ex[i].solved && !g.ex[i].indep; }).length, open: ids.filter(function (i) { return g.ex[i].tries > 0 && !g.ex[i].solved; }).length}};
  };

  /* ---------------------------------------------------------------- exams and the one next step */
  C.exams = function (now) {
    return [["prog", "prog-exam"], ["stats", "stats-exam"]].map(function (x) { var d = F.P.deadline(x[1]), dt = d && U.deadlineDate(d); return {sub: x[0], d: d, at: dt ? +dt : null, over: !!(d && d.done || dt && +dt < (now || Date.now()))}; }).sort(function (a, b) { return (a.at || 9e15) - (b.at || 9e15); });
  };
  C.path = function (sub) { return sub === "prog" ? C.coding() : C.stats(); };
  var NAME = {stats: "Statistics", prog: "Programming"};
  /* what follows the thing on the card: the next item of the same step, else the next open step */
  function after(p, link, sub) {
    var c = p && p.cur; if (!c) return null; var t = function (x) { return {title: (sub && sub !== p.sub ? NAME[p.sub] + ": " : "") + x.title, link: x.link}; };
    if (c.link !== link) return t(c); if (c.total - c.done > 1) return {title: "the next " + c.unit + " of this step (" + (c.total - c.done - 1) + " more)"};
    var n = p.steps.filter(function (x) { return !x.ok && x.n > c.n; })[0]; return n ? t(n) : null;
  }
  function fromWork(u, p) { return {resume: true, sub: u.sub, title: u.title, why: u.run ? "This exam is still running." : "You stopped here.", where: u.where, left: u.left, link: u.link, after: after(p, u.link, u.sub)}; }
  function fromStep(p) { var s = p.cur; return {sub: p.sub, title: s.act, why: s.why, where: NAME[p.sub] + ", step " + s.n + " of " + p.steps.length + ": " + s.title, left: s.total ? pl(Math.max(0, s.total - s.done), s.unit) + " left in this step" : "", link: s.link, after: after(p, s.link)}; }
  /* the card of one subject page */
  C.card = function (p) { var u = C.unfinished().filter(function (x) { return x.sub === p.sub; })[0]; return u ? fromWork(u, p) : p.cur ? fromStep(p) : null; };
  C.next = function (now) {
    var ex = C.exams(now), live = ex.filter(function (e) { return !e.over; }), un = C.unfinished().filter(function (u) { return u.run || live.some(function (e) { return e.sub === u.sub; }); });
    var paths = live.map(function (e) { return Object.assign({exam: e}, C.path(e.sub)); }), first = paths.filter(function (p) { return p.cur; })[0], o = un[0] ? fromWork(un[0], first) : first ? fromStep(first) : null; // a running exam, else what you worked on last, else the first open step
    return {next: o, exams: ex, paths: paths, unfinished: un, allDone: !o && live.length > 0, over: !live.length};
  };
})();

/* Learning engine: question registry, grading, attempts, mistakes (1/3/7-day reviews), topic stats,
   readiness (transparent), flashcards (spaced repetition), recommendations. */
(function () {
  var F = FHQ, U = F.u;
  var E = F.E = {};

  /* ---------- registry ---------- */
  E.Q = {};
  E.subjQ = {stats: F.statsQuestions, prog: F.progQuestions, phil: F.philQuestions};
  [F.statsQuestions, F.progQuestions, F.philQuestions].forEach(function (L) { L.forEach(function (q) { E.Q[q.id] = q; }); });
  E.topics = {stats: F.statsTopics, prog: F.progTopics, phil: F.philTopics};
  E.topicName = function (sub, t) { return (E.topics[sub] && E.topics[sub][t]) || t; };

  // Philosophy practice tests built deterministically from the bank
  (function () {
    var orig = F.philQuestions.filter(function (q) { return !q.g; }); // guided/comparison questions are not added to the original tests
    var objective = orig.filter(function (q) { return q.kind === "mcq" || q.kind === "tf"; });
    var shorts = orig.filter(function (q) { return q.kind === "short"; });
    var args = orig.filter(function (q) { return q.kind === "argument"; });
    var essays = orig.filter(function (q) { return q.kind === "essay"; });
    F.philExams = [0, 1, 2].map(function (k) {
      var ids = objective.filter(function (_, i) { return i % 3 === k; }).map(function (q) { return q.id; });
      ids = ids.concat(shorts.filter(function (_, i) { return i % 3 === k; }).map(function (q) { return q.id; }));
      ids.push(args[k % args.length].id); ids.push(essays[k % essays.length].id);
      return {id: "phil-ex" + (k + 1), title: "Philosophy Practice Test " + (k + 1), minutes: 75, desc: "Multiple choice + true/false, short answers, one argument analysis and one essay (self-graded with rubrics). 75 minutes = one class period (format per syllabus; length not confirmed).", questions: ids};
    });
  })();
  E.exams = {stats: F.statsExams, prog: F.progExams, phil: F.philExams};
  E.examById = function (id) { var all = F.statsExams.concat(F.progExams, F.philExams); for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return null; };
  E.subjectOfExam = function (id) { return id.indexOf("stats") === 0 ? "stats" : id.indexOf("prog") === 0 ? "prog" : "phil"; };

  /* ---------- grading ---------- */
  E.parseNum = function (s) {
    if (s == null) return NaN; s = String(s).trim().replace(/[,$\s]/g, "").replace(/−/g, "-");
    if (/%$/.test(s)) return parseFloat(s) / 100;
    if (/^-?\d*\.?\d+\/\d*\.?\d+$/.test(s)) { var p = s.split("/"); return parseFloat(p[0]) / parseFloat(p[1]); }
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? parseFloat(s) : NaN;
  };
  E.normOut = function (s) { return String(s || "").replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/\s+$/, ""); }).join("\n").replace(/\n+$/, "").replace(/^\n+/, ""); };
  // returns {score: 0..1 | null, auto: bool}
  E.gradePart = function (p, r) {
    if (r == null || r === "") return {score: p.type === "written" || p.type === "code" ? null : 0, auto: true, blank: true};
    switch (p.type) {
      case "mcq": return {score: +r === p.answer ? 1 : 0, auto: true};
      case "tf": return {score: (r === true || r === "true") === p.answer ? 1 : 0, auto: true};
      case "num": var v = E.parseNum(r); return {score: isFinite(v) && Math.abs(v - p.answer) <= (p.tol || 0) + 1e-9 ? 1 : 0, auto: true};
      case "output": return {score: E.normOut(r) === E.normOut(p.answer) ? 1 : 0, auto: true};
      case "order":
        if (!Array.isArray(r) || r.length !== p.lines.length) return {score: 0, auto: true};
        var pos = {}; r.forEach(function (li, i) { pos[li] = i; });
        var ok = p.deps.every(function (d) { return pos[d[0]] < pos[d[1]]; });
        return {score: ok ? 1 : 0, auto: true};
      case "written":
        if (!r.checks) return {score: null, auto: false};
        var n = p.rubric.length, c = r.checks.filter(Boolean).length; return {score: n ? c / n : 0, auto: false};
      case "code":
        if (r.tests === true) return {score: 1, auto: true};
        if (r.checks) { var m = p.rubric.length, k = r.checks.filter(Boolean).length; return {score: m ? k / m : 0, auto: false}; }
        if (r.tests === false) return {score: 0, auto: true, pendingSelf: true};
        return {score: null, auto: false};
    }
    return {score: null, auto: false};
  };
  E.gradeQ = function (q, resp) {
    resp = resp || {}; var scores = [], pending = false, self = false;
    q.parts.forEach(function (p, i) { var g = E.gradePart(p, resp[i]); if (g.score == null) pending = true; else scores.push(g.score); if (!g.auto) self = true; });
    return {score: pending && !scores.length ? null : scores.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, q.parts.length), pending: pending, self: self};
  };
  E.answerText = function (p, r) {
    if (r == null || r === "") return "(blank)";
    if (p.type === "mcq") return p.choices[r] || "(blank)";
    if (p.type === "tf") return String(r);
    if (p.type === "order") return r.map(function (i) { return p.lines[i]; }).join("\n");
    if (p.type === "written") return r.text || "";
    if (p.type === "code") return r.code || "";
    return String(r);
  };
  E.correctText = function (p) {
    if (p.type === "mcq") return p.choices[p.answer];
    if (p.type === "tf") return p.answer ? "True" : "False";
    if (p.type === "num") return p.answer + (p.unit ? " " + p.unit : "") + (p.tol ? " (± " + p.tol + ")" : "");
    if (p.type === "order") return p.lines.join("\n");
    if (p.type === "written") return p.model;
    if (p.type === "code") return p.reference;
    return String(p.answer);
  };

  /* ---------- attempts & mistakes ---------- */
  E.examDateFor = function (sub) {
    var key = {stats: "stats-exam", prog: "prog-exam", phil: "phil-exam"}[sub];
    var d = F.S.deadlines.filter(function (x) { return x.id === key; })[0]; return d && d.date ? d.date : null;
  };
  function reviewSchedule(sub) {
    var today = U.today(), ex = E.examDateFor(sub), gaps = [1, 3, 7];
    if (ex) {
      var left = U.daysBetween(today, ex) - 1; // last useful day = day before exam
      if (left < 1) gaps = [0];
      else if (left < 7) gaps = gaps.map(function (g) { return Math.max(1, Math.round(g * left / 7)); }).filter(function (g, i, a) { return a.indexOf(g) === i; });
    }
    return gaps.map(function (g) { return {due: U.addDays(today, g), done: false, ok: null}; });
  }
  E.record = function (q, resp, mode) {
    var g = E.gradeQ(q, resp); if (g.score == null) return g;
    var S = F.S, now = Date.now();
    S.attempts.push({qid: q.id, subject: q.subject, topic: q.topic, score: Math.round(g.score * 1000) / 1000, ts: now, mode: mode, self: g.self});
    var wrong = g.self ? g.score < 0.6 : g.score < 0.999, m = S.mistakes[q.id];
    if (wrong) {
      var mine = q.parts.map(function (p, i) { return E.answerText(p, resp[i]); }).join(" | ");
      if (!m) m = S.mistakes[q.id] = {qid: q.id, subject: q.subject, topic: q.topic, first: now, count: 0, mastered: false, okDays: []};
      m.count++; m.last = now; m.myAnswer = mine.slice(0, 600); m.mastered = false; m.okDays = []; m.reviews = reviewSchedule(q.subject);
    } else if (m && !m.mastered) {
      var d = U.today();
      if (m.okDays.indexOf(d) < 0) m.okDays.push(d);
      (m.reviews || []).some(function (r) { if (!r.done && r.due <= d) { r.done = true; r.ok = true; return true; } });
      var firstDay = U.ymd(new Date(m.last));
      var laterDays = m.okDays.filter(function (x) { return x > firstDay; });
      if (laterDays.length >= 2 || (laterDays.length >= 1 && (m.reviews || []).every(function (r) { return r.done; }))) { m.mastered = true; m.masteredAt = now; }
    }
    F.store.saveSoon();
    return g;
  };
  E.mistakesDue = function (sub) {
    var t = U.today();
    return Object.keys(F.S.mistakes).map(function (k) { return F.S.mistakes[k]; }).filter(function (m) {
      return !m.mastered && E.Q[m.qid] && (!sub || m.subject === sub) && (m.reviews || []).some(function (r) { return !r.done && r.due <= t; });
    });
  };
  E.unresolved = function (sub) { return Object.keys(F.S.mistakes).map(function (k) { return F.S.mistakes[k]; }).filter(function (m) { return !m.mastered && E.Q[m.qid] && (!sub || m.subject === sub); }); };

  /* ---------- topic stats ---------- */
  E.MIN_TOPIC = 5; E.MIN_READY = 20;
  E.topicStats = function (sub) {
    var out = {}; Object.keys(E.topics[sub]).forEach(function (t) { if (sub === "phil" && F.S.phil && F.S.phil.scopeOut[t]) return; out[t] = {topic: t, n: 0, recent: [], acc: null}; });
    F.S.attempts.forEach(function (a) { if (a.subject === sub && out[a.topic]) { out[a.topic].n++; out[a.topic].recent.push(a.score); } });
    Object.keys(out).forEach(function (t) {
      var o = out[t], r = o.recent.slice(-10);
      o.acc = r.length ? r.reduce(function (x, y) { return x + y; }, 0) / r.length : null;
      o.level = o.n < E.MIN_TOPIC ? "insufficient" : o.acc < 0.6 ? "relearn" : o.acc < 0.8 ? "targeted" : o.acc < 0.9 ? "review" : "maintain";
    });
    return out;
  };
  E.levelLabel = {insufficient: "Not enough evidence", relearn: "Relearn (<60%)", targeted: "Targeted practice (60–79%)", review: "Review & challenge (80–89%)", maintain: "Maintain (≥90%)"};

  /* ---------- readiness: 40% accuracy, 25% coverage, 25% latest simulation, 10% unresolved mistakes ---------- */
  E.readiness = function (sub) {
    var att = F.S.attempts.filter(function (a) { return a.subject === sub; });
    var ts = E.topicStats(sub), topics = Object.keys(ts);
    var res = {subject: sub, n: att.length, need: E.MIN_READY, blocking: [], parts: {}};
    var covered = topics.filter(function (t) { return ts[t].n >= E.MIN_TOPIC; });
    topics.forEach(function (t) {
      var o = ts[t];
      if (o.n < E.MIN_TOPIC) res.blocking.push({topic: t, why: o.n ? "only " + o.n + " answer" + (o.n > 1 ? "s" : "") + " (need " + E.MIN_TOPIC + ")" : "not practised yet"});
      else if (o.acc < 0.8) res.blocking.push({topic: t, why: Math.round(o.acc * 100) + "% recent accuracy"});
    });
    var unres = E.unresolved(sub).length;
    if (unres) res.blocking.push({topic: null, why: unres + " unresolved mistake" + (unres > 1 ? "s" : "")});
    if (att.length < E.MIN_READY) { res.score = null; res.label = "Not assessed yet"; return res; }
    var withData = topics.filter(function (t) { return ts[t].acc != null; });
    var acc = withData.reduce(function (s, t) { return s + ts[t].acc; }, 0) / withData.length;
    var cov = covered.length / topics.length;
    var sims = F.S.examHistory.filter(function (e) { return e.subject === sub && e.mode === "sim" && e.score != null; });
    var sim = sims.length ? sims[sims.length - 1].score : null;
    var mist = 1 - Math.min(1, unres / 10);
    res.parts = {accuracy: acc, coverage: cov, simulation: sim, mistakes: mist};
    var w = {accuracy: 0.4, coverage: 0.25, simulation: 0.25, mistakes: 0.1};
    if (sim == null) { w = {accuracy: 0.4 / 0.75, coverage: 0.25 / 0.75, simulation: 0, mistakes: 0.1 / 0.75}; res.provisional = true; }
    res.weights = w;
    res.score = acc * w.accuracy + cov * w.coverage + (sim || 0) * w.simulation + mist * w.mistakes;
    res.label = Math.round(res.score * 100) + "%" + (res.provisional ? " (provisional — no full simulation yet)" : "");
    return res;
  };

  /* ---------- flashcards ---------- */
  E.allCards = function () {
    var C = [];
    F.statsLessons.forEach(function (l) {
      (l.definitions || []).forEach(function (d, i) { C.push({id: "sc-" + l.id + "-d" + i, subject: "stats", topic: l.topics[0], front: d[0], back: d[1], src: l.source}); });
      (l.formulas || []).forEach(function (f, i) { C.push({id: "sc-" + l.id + "-f" + i, subject: "stats", topic: l.topics[0], front: "Formula: " + f.name + "\nWhen do you use it?", back: f.f + "\n\nWhen: " + f.when + "\nWhy: " + f.why, src: l.source}); });
    });
    C.push({id: "sc-zstar", subject: "stats", topic: "ci-prop", front: "z* for 90%, 95%, 99% confidence", back: "1.645 · 1.96 · 2.576", src: "prof"});
    C.push({id: "sc-never-accept", subject: "stats", topic: "ht-decision", front: "p-value > α. What do you write?", back: "Fail to reject H₀ — there is NOT convincing evidence for Hₐ (in context). Never 'accept H₀'.", src: "prof"});
    C.push({id: "sc-cond-test", subject: "stats", topic: "ht-prop", front: "Large-counts condition: interval vs test?", back: "Interval: np̂ ≥ 10 and n(1 − p̂) ≥ 10.\nTest: np₀ ≥ 10 and n(1 − p₀) ≥ 10.", src: "prof"});
    F.progLessons.forEach(function (l) { (l.definitions || []).forEach(function (d, i) { C.push({id: "pc-" + l.id + "-d" + i, subject: "prog", topic: l.topics[0], front: d[0], back: d[1], src: l.source}); }); });
    F.pySyntax.forEach(function (g, gi) { g.items.forEach(function (it, i) { C.push({id: "pc-syn-" + gi + "-" + i, subject: "prog", topic: "basics", front: "Write: " + it[0] + " (" + g.group + ")", back: it[1], code: true, src: "supp"}); }); });
    C.push({id: "pc-mem-idx", subject: "prog", topic: "exchange", front: "Members row indexes", back: "0 memberID · 1 name · 2 email · 3 hashed_pw · 4 role · 5 status", src: "prof"});
    C.push({id: "pc-item-idx", subject: "prog", topic: "exchange", front: "Items row indexes (baseline)", back: "0 itemID · 1 name · 2 description · 3 price · 4 imageName · 5 sellerID · 6 status", src: "prof"});
    F.philFlashcards.forEach(function (c) { C.push({id: c.id, subject: "phil", topic: c.topic, front: c.front, back: c.back, src: c.source}); });
    F.business.slides.forEach(function (s) { C.push({id: "bc-" + s.n, subject: "bus", topic: "slides", front: "Slide " + s.n + ": " + s.title + " — key points?", back: s.bullets.join("\n"), src: "prof"}); });
    (F.S.customCards || []).forEach(function (c) { C.push({id: c.id, subject: c.subject, topic: "custom", front: c.front, back: c.back, custom: true, src: "custom"}); });
    return C;
  };
  E.cardState = function (id) { return F.S.cards[id] || null; };
  E.rateCard = function (card, r) {
    var S = F.S, now = Date.now(), DAY = 864e5, st = S.cards[card.id] || {ivl: 0, ease: 2.5, reps: 0, lapses: 0, firstSeen: now};
    if (r === "again") { st.lapses++; st.reps = 0; st.ivl = 0; st.ease = Math.max(1.3, st.ease - 0.2); st.due = now + 10 * 60e3; }
    else {
      if (r === "hard") { st.ivl = st.reps ? Math.max(1, st.ivl * 1.2) : 0.5; st.ease = Math.max(1.3, st.ease - 0.15); }
      if (r === "good") st.ivl = st.reps === 0 ? 1 : st.reps === 1 ? 3 : st.ivl * st.ease;
      if (r === "easy") { st.ivl = st.reps === 0 ? 3 : st.ivl * st.ease * 1.3; st.ease += 0.15; }
      st.reps++;
      var ex = E.examDateFor(card.subject); // keep reviews before the exam
      if (ex) { var left = U.daysBetween(U.today(), ex) - 1; if (left >= 1) st.ivl = Math.min(st.ivl, left); }
      st.due = now + st.ivl * DAY;
    }
    st.last = now; st.lastRating = r; S.cards[card.id] = st; F.store.saveSoon();
  };
  E.cardMastered = function (id) { var s = F.S.cards[id]; return !!(s && s.reps >= 2 && s.ivl >= 3); };
  E.dueCards = function (sub) {
    var now = Date.now(), all = E.allCards().filter(function (c) { return !sub || c.subject === sub; });
    var due = all.filter(function (c) { var s = F.S.cards[c.id]; return s && s.due <= now; });
    var todayNew = Object.keys(F.S.cards).filter(function (k) { var s = F.S.cards[k]; return s.firstSeen && U.ymd(new Date(s.firstSeen)) === U.today(); }).length;
    var allowance = Math.max(0, (F.S.settings.newCardsPerDay || 25) - todayNew);
    var fresh = all.filter(function (c) { return !F.S.cards[c.id]; }).slice(0, allowance);
    return {due: due, fresh: fresh, all: all};
  };

  /* ---------- recommendations (rule-based, local) ---------- */
  E.recommend = function () {
    var R = [], S = F.S, today = U.today();
    function add(pri, subject, title, why, link) { R.push({pri: pri, subject: subject, title: title, why: why, link: link}); }
    var exams = S.deadlines.filter(function (d) { return d.kind === "exam" && d.date && !d.done && U.deadlineDate(d) > new Date(); })
      .sort(function (a, b) { return U.deadlineDate(a) - U.deadlineDate(b); });
    var missed = F.P ? F.P.missed() : [];
    if (missed.length) add(0, "general", "Re-plan " + missed.length + " missed task" + (missed.length > 1 ? "s" : ""), "Unfinished tasks from earlier days are spread over the remaining days (not all dumped on tomorrow).", "#/planner?redistribute=1");
    ["stats", "prog", "phil"].forEach(function (sub) {
      var ex = exams.filter(function (d) { return d.subject === sub; })[0];
      var days = ex ? U.daysBetween(today, ex.date) : 99;
      var nAtt = S.attempts.filter(function (a) { return a.subject === sub; }).length;
      var ts = E.topicStats(sub), name = F.subjects[sub].name;
      var urgency = days <= 3 ? 1 : days <= 7 ? 2 : 3;
      if (nAtt === 0 && (!ex || days >= 0)) add(urgency, sub, name + ": take the diagnostic", "No practice data yet — the diagnostic shows where to start.", "#/exams?start=diag&subject=" + sub);
      var weak = Object.keys(ts).map(function (t) { return ts[t]; }).filter(function (o) { return o.n >= E.MIN_TOPIC && o.acc < 0.8; }).sort(function (a, b) { return a.acc - b.acc; });
      weak.slice(0, 2).forEach(function (o) {
        var lesson = sub === "stats" ? F.statsLessons.filter(function (l) { return l.topics.indexOf(o.topic) >= 0; })[0] : sub === "prog" ? F.progLessons.filter(function (l) { return l.topics.indexOf(o.topic) >= 0; })[0] : null;
        var verb = o.acc < 0.6 ? "Relearn" : "Targeted practice";
        add(urgency, sub, verb + ": " + E.topicName(sub, o.topic) + " (" + Math.round(o.acc * 100) + "%)", (o.acc < 0.6 ? "Below 60% → short lesson, then new questions." : "60–79% → targeted exercises.") + (ex ? " Exam in " + days + " day" + (days === 1 ? "" : "s") + "." : ""),
          lesson ? "#/library?lesson=" + lesson.id + "&then=" + o.topic : sub === "phil" ? "#/phil?tab=learn&t=" + o.topic : "#/exams?start=learn&subject=" + sub + "&topic=" + o.topic);
      });
      var untested = Object.keys(ts).filter(function (t) { return ts[t].n === 0; });
      if (nAtt > 0 && untested.length && days <= 7) add(urgency + 1, sub, name + ": " + untested.length + " topic" + (untested.length > 1 ? "s" : "") + " never practised", "Coverage counts toward readiness: " + untested.slice(0, 4).map(function (t) { return E.topicName(sub, t); }).join(", ") + (untested.length > 4 ? "…" : ""), "#/exams?start=learn&subject=" + sub + "&topic=" + untested[0]);
      var md = E.mistakesDue(sub).length;
      if (md) add(urgency, sub, "Review " + md + " " + name + " mistake" + (md > 1 ? "s" : "") + " due today", "Spaced review (≈1, 3, 7 days, compressed before the exam).", "#/mistakes?subject=" + sub + "&due=1");
      var recent = S.attempts.filter(function (a) { return a.subject === sub && !a.self; }).slice(-20);
      if (recent.length >= 20 && recent.reduce(function (s, a) { return s + a.score; }, 0) / 20 >= 0.9) add(4, sub, name + ": consistently ≥90% — shift time elsewhere", "Last 20 answers ≥90%. Keep light review; give extra time to weaker subjects.", "#/analytics");
      if (sub === "stats") {
        var pv = Object.keys(S.mistakes).map(function (k) { return S.mistakes[k]; }).filter(function (m) { return !m.mastered && (m.topic === "ht-decision" || m.topic === "t-dist" || m.topic === "ht-prop" || m.topic === "ht-mean"); });
        if (pv.length >= 2) add(urgency, "stats", "p-value lesson + visualizer", pv.length + " unresolved mistakes on p-values / tests. Use the visualizer to see the shaded tail, then retry.", "#/stats?tab=viz");
      }
      if (ex && days <= 3 && days >= 1 && !S.examHistory.some(function (e) { return e.subject === sub && e.mode === "sim" && U.daysBetween(U.ymd(new Date(e.end || e.start)), today) <= 4; }))
        add(1, sub, name + ": full simulation now (" + days + " day" + (days > 1 ? "s" : "") + " left)", "Your rule: full-length practice exam ≈3 days before.", "#/exams?tab=sim&subject=" + sub);
    });
    var cd = E.dueCards().due.length;
    if (cd) add(3, "general", cd + " flashcard" + (cd > 1 ? "s" : "") + " due", "Active recall keeps formulas and terms fresh.", "#/flashcards");
    var proj = S.project.tasks.filter(function (t) { return !t.done; }).length;
    if (proj) add(2, "project", "Project: " + proj + " task" + (proj > 1 ? "s" : "") + " left", "Core features before testing; due date " + (S.deadlines.filter(function (d) { return d.id === "project"; })[0].date || "not set — set it in Settings"), "#/project");
    R.sort(function (a, b) { return a.pri - b.pri; });
    return R;
  };

  /* ---------- question selection without excessive repetition ---------- */
  E.pick = function (pool, n, opts) {
    opts = opts || {};
    var seen = {}; F.S.attempts.forEach(function (a) { seen[a.qid] = (seen[a.qid] || 0) + 1; });
    var shuffled = U.shuffle(pool);
    shuffled.sort(function (a, b) { return (seen[a.id] || 0) - (seen[b.id] || 0); });
    if (opts.spreadTopics) {
      var byT = {}, out = []; shuffled.forEach(function (q) { (byT[q.topic] = byT[q.topic] || []).push(q); });
      var keys = Object.keys(byT); var i = 0;
      while (out.length < n && keys.some(function (k) { return byT[k].length; })) { var k = keys[i++ % keys.length]; if (byT[k].length) out.push(byT[k].shift()); }
      return out;
    }
    return shuffled.slice(0, n);
  };
  E.estMinutes = function (q) { var m = 0; q.parts.forEach(function (p) { m += {mcq: 1.5, tf: 1, num: 2.5, output: 2, order: 3, written: q.kind === "essay" ? 20 : 6, code: 8}[p.type] || 2; }); return m; };
})();

/* Philosophy learning model (local, deterministic): guided-lesson progress, concept evidence,
   mistake categories, vocabulary marks, spaced review queue, topic status, study sessions, index-card items.
   Everything lives in S.phil (finalsHQ.v1) so it is included in backups. Nothing here guesses a grade. */
(function () {
  var F = FHQ, U = F.u, E = F.E, G = F.PG = {};
  var DAY = 864e5;

  G.STAGES = [
    {k: "q", n: "The question", ico: "❓"}, {k: "scene", n: "Imagine it", ico: "🎬"}, {k: "believe", n: "What they believe", ico: "💡"},
    {k: "reason", n: "Why they believe it", ico: "🪜"}, {k: "check", n: "Check yourself", ico: "✅"}, {k: "vocab", n: "Key words", ico: "🏷️"},
    {k: "arg", n: "The formal argument", ico: "🧩"}, {k: "obj", n: "Objections & replies", ico: "⚡"}, {k: "explain", n: "Explain it yourself", ico: "🗣️"},
    {k: "exam", n: "Exam-ready answer", ico: "📝"}, {k: "test", n: "Mastery test", ico: "🏁"}];
  G.CAT = {definition: "not knowing a definition", main: "not understanding the main idea", reasoning: "not understanding the reasoning",
    confuse: "confusing two philosophers", objection: "misunderstanding an objection", forgot: "forgetting a concept",
    english: "struggling to express it in English", apply: "applying the theory to a new case"};
  var TAG2CAT = {vocab: "definition", main: "main", reasoning: "reasoning", confuse: "confuse", objection: "objection", apply: "apply", mistake: "main"};
  G.STATUS = {
    none: ["⚪", "Not started"], learning: ["🌱", "Learning"], main: ["💡", "Understands the main idea"],
    practice: ["🟠", "Needs more practice"], ready: ["🔵", "Ready for review"], exam: ["🟢", "Exam-ready (estimate)"]};

  /* ---------- storage: nested defaults for existing users (called from F.store.load) ---------- */
  G.defaults = function () { return {t: {}, concept: {}, miss: [], words: {}, marks: [], recall: {}, session: null, last: null}; };
  F.philMigrate = function (S) {
    var p = S.phil;
    if (!p.card || typeof p.card !== "object") p.card = {front: "", back: ""};
    if (!p.scopeOut || typeof p.scopeOut !== "object") p.scopeOut = {};
    if (!Array.isArray(p.cardItems)) p.cardItems = [];
    if (!p.cardSize) p.cardSize = {preset: "3x5", w: 5, h: 3, unit: "in"};
    if (!p.g || typeof p.g !== "object") p.g = G.defaults();
    var d = G.defaults(); Object.keys(d).forEach(function (k) { if (p.g[k] === undefined) p.g[k] = d[k]; });
    if (S.settings.philRu === undefined) S.settings.philRu = true;
    if (F.X3) F.X3.migrate(p);
    // the old default note stated "Not cumulative" as fact; update it only if the user never edited it
    (S.deadlines || []).forEach(function (d) { if (d.id === "phil-exam" && d.note === "Syllabus lists Exam III on 12/9; class meets 3:30–4:45. Not cumulative. One index card (front & back) allowed.") d.note = "Syllabus lists Exam III on 12/9; class meets 3:30–4:45. Probably covers only the material since Exam II — inferred, not confirmed by the professor. One index card (front & back) allowed."; });
  };
  function g() { return F.S.phil.g; }
  G.T = function (id) { var t = g().t; if (!t[id]) t[id] = {stage: 0, max: -1, seen: {}, checks: {}, self: null, explain: "", tests: [], ess: false}; return t[id]; };
  G.inScope = function (id) { return !(F.S.phil.scopeOut || {})[id]; };
  G.topics = function () { return F.philThinkers.map(function (t) { return t.id; }).filter(G.inScope); };
  G.L = function (id) { return (F.philGuided || {})[id]; };
  G.name = function (id) { var v = (F.philVisual || {})[id]; return v ? v.short : E.topicName("phil", id); };
  G.icon = function (id) { var v = (F.philVisual || {})[id]; return v ? v.icon : "🦉"; };
  G.save = function () { F.store.saveSoon(); };

  /* ---------- vocabulary ---------- */
  var GL = null;
  G.term = function (t) { if (!GL) { GL = {}; (F.philGlossary || []).forEach(function (x) { GL[x.t] = x; }); } return GL[t]; };
  G.pri = function (t) {
    if ((F.philEssential || []).indexOf(t) >= 0) return "E";
    for (var id in F.philGuided) if (F.philGuided[id].vocab.indexOf(t) >= 0) return "I";
    return "X";
  };
  G.PRI = {E: ["Essential", "pri-e"], I: ["Important", "pri-i"], X: ["Extra", "pri-x"]};
  G.priBadge = function (p) { var x = G.PRI[p] || G.PRI.X; return '<span class="pri ' + x[1] + '" title="' + x[0] + ' — based on your course notes, not a prediction of the exam">' + x[0] + "</span>"; };
  G.ru = function (t) { return F.S.settings.philRu !== false ? (F.philRu || {})[t] : null; };
  G.wordKey = function (t, isHard) { return (isHard ? "w:" : "") + t; };
  G.markWord = function (key, s, topic) {
    var w = g().words[key] || {box: 0, n: 0};
    w.s = s; w.ts = Date.now(); w.topic = topic || w.topic || null;
    if (s === "forget") { w.box = 0; w.due = Date.now(); logMiss({topic: w.topic, cat: "definition", c: null, what: key.replace(/^w:/, ""), src: "word"}); }
    else { w.box = Math.max(w.box, 2); w.due = Date.now() + 2 * DAY; }
    g().words[key] = w; G.save();
  };
  G.rateWord = function (key, ok) {
    var w = g().words[key] || {box: 0, n: 0, s: "forget"}; w.n++; w.last = Date.now();
    if (ok) { w.box = Math.min(4, w.box + 1); if (w.box >= 3) w.s = "know"; }
    else { if (w.s === "know") logMiss({topic: w.topic, cat: "forgot", c: null, what: key.replace(/^w:/, ""), src: "word"}); w.box = 0; w.s = "forget"; }
    w.due = Date.now() + capDays([0.007, 1, 1, 2, 3][w.box]) * DAY; // 10 min, then 1/1/2/3 days, capped before the exam
    g().words[key] = w; G.save();
  };
  function capDays(d) { var ex = E.examDateFor("phil"); if (!ex) return d; var left = U.daysBetween(U.today(), ex) - 1; return left >= 1 ? Math.min(d, left) : Math.min(d, 0.1); }
  G.forgotten = function () { var W = g().words; return Object.keys(W).filter(function (k) { return W[k].s === "forget"; }); };
  G.wordsDue = function () { var W = g().words, now = Date.now(); return Object.keys(W).filter(function (k) { return W[k].s === "forget" && (W[k].due || 0) <= now; }); };

  /* ---------- answers, concepts, mistakes ---------- */
  function logMiss(m) { m.ts = Date.now(); var L = g().miss; L.push(m); if (L.length > 400) L.splice(0, L.length - 400); }
  G.logMiss = function (m) { logMiss(m); G.save(); };
  /* x: question-like {id?, tag, c}; bankQ: registered question (to record in attempts/mistakes) */
  G.answer = function (topic, x, ok, ctx) {
    ctx = ctx || {};
    var C = g().concept, key = x.c, now = Date.now(), day = U.today(), qk = ctx.qid || x.id || "?"; // one id per question, wherever it is asked
    if (key) {
      var c = C[key] || (C[key] = {ok: 0, bad: 0, okQ: {}, badQ: {}, topic: topic});
      if (ok) { c.ok++; c.lastOk = now; c.okQ[qk] = day; }
      else {
        var wasFixed = c.bad && G.conceptFixed(key);
        c.bad++; c.lastBad = now; c.lastBadQ = qk; c.badDay = day; c.badQ[c.lastBadQ] = day;
        if (wasFixed) logMiss({topic: topic, cat: "forgot", c: key, qid: ctx.qid, src: ctx.src});
      }
    }
    if (!ok) logMiss({topic: topic, cat: ctx.cat || TAG2CAT[x.tag] || "main", c: key, qid: ctx.qid, src: ctx.src || "lesson"});
    if (ctx.bankQ) E.record(ctx.bankQ, {0: ctx.choice}, ctx.mode || "guided");
    g().last = {topic: topic, ts: now}; G.save();
  };
  /* a concept counts as fixed only with NEW evidence: a different question answered right, or the same one on a later day */
  G.conceptFixed = function (key) {
    var c = g().concept[key]; if (!c || !c.bad) return true;
    if (!c.lastOk || c.lastOk < c.lastBad) return false;
    function nm(q) { return String(q).replace(/^ph-g-[a-z]+-/, ""); } // old saves stored short ids ("t2") for the same question
    return Object.keys(c.okQ).some(function (q) { return nm(q) !== nm(c.lastBadQ) ? c.okQ[q] >= c.badDay : c.okQ[q] > c.badDay; });
  };
  G.weakConcepts = function (topic) {
    var C = g().concept, out = [];
    Object.keys(C).forEach(function (k) { var c = C[k]; if ((!topic || c.topic === topic) && G.inScope(c.topic) && c.bad && !G.conceptFixed(k)) out.push(k); });
    return out.sort(function (a, b) { return C[b].lastBad - C[a].lastBad; });
  };
  G.strongConcepts = function (topic) {
    var C = g().concept; return Object.keys(C).filter(function (k) { var c = C[k]; return c.topic === topic && c.ok && (!c.bad || G.conceptFixed(k)); });
  };
  G.conceptLabel = function (key) { var id = key.split(":")[0], map = {rel: "relativism", pl: "plato", db: "dubois", mi: "mill", ut: "util", vi: "virtue", cr: "crito", mk: "mlk", wo: "wolf", de: "death"}, L = G.L(map[id]); return L && L.cx[key] ? {topic: map[id], label: L.cx[key][0], stage: L.cx[key][1]} : {topic: map[id], label: key, stage: 4}; };
  G.catOf = function (topic, key) {
    var m = g().miss.filter(function (x) { return x.c === key; }); return m.length ? m[m.length - 1].cat : "main";
  };

  /* ---------- review recommendations ("What I need to review") ---------- */
  G.recommendations = function (topic) {
    var out = [];
    (topic ? [topic] : G.topics()).forEach(function (id) {
      var weak = G.weakConcepts(id); if (!weak.length) return;
      var strong = G.strongConcepts(id).map(function (k) { return G.conceptLabel(k).label; });
      weak.slice(0, 2).forEach(function (k) {
        var info = G.conceptLabel(k), cat = G.catOf(id, k);
        var lead = strong.length ? "You understand " + strong[0] + ", but " : "";
        var verb = {definition: "you don’t yet know the meaning behind", reasoning: "the reasoning is not secure yet for", confuse: "you are mixing up", objection: "you misread", forgot: "you have forgotten", english: "you found it hard to express", apply: "you could not yet apply", main: "you are unsure about"}[cat] || "you are unsure about";
        out.push({topic: id, concept: k, cat: cat, text: G.name(id) + ": " + lead + verb + " " + info.label + ".", stage: info.stage,
          review: "#/phil?tab=learn&t=" + id + "&m=guide&s=" + info.stage, practice: "#/phil?tab=review&topic=" + id + "&c=" + encodeURIComponent(k)});
      });
    });
    var words = G.forgotten(); if (words.length && !topic) out.push({topic: null, text: words.length + " word" + (words.length > 1 ? "s" : "") + " you keep forgetting: " + words.slice(0, 4).map(function (w) { return w.replace(/^w:/, ""); }).join(", ") + (words.length > 4 ? "…" : "") + ".", cat: "definition", practice: "#/phil?tab=review&only=words"});
    return out;
  };
  G.missCounts = function () { var o = {}; g().miss.forEach(function (m) { if (!m.topic || G.inScope(m.topic)) o[m.cat] = (o[m.cat] || 0) + 1; }); return o; };

  /* ---------- status per topic (transparent rules; an estimate, never a grade) ---------- */
  G.testBest = function (id) { var t = G.T(id); return t.tests.length ? Math.max.apply(null, t.tests.map(function (x) { return x.score; })) : null; };
  G.evidence = function (id) {
    var t = G.T(id), L = G.L(id), ev = {};
    ev.progress = (t.max + 1) / G.STAGES.length;
    var ck = Object.keys(t.checks).map(function (k) { return t.checks[k]; }).filter(function (c) { return !c.skipped; });
    ev.comprehension = ck.length ? ck.filter(function (c) { return c.first; }).length / ck.length : null;
    var ess = (L ? L.vocab : []).filter(function (x) { return G.pri(x) === "E"; }), W = g().words;
    var known = ess.filter(function (x) { return W[x] && W[x].s === "know"; }).length, rated = ess.filter(function (x) { return W[x]; }).length;
    ev.vocab = rated ? known / ess.length : null;
    var byTag = {}; F.S.attempts.forEach(function (a) { if (a.subject !== "phil" || a.topic !== id) return; var q = E.Q[a.qid]; if (!q || !q.g) return; var k = q.tag === "objection" ? "objection" : q.tag === "apply" ? "apply" : q.tag === "reasoning" ? "argument" : null; if (k) (byTag[k] = byTag[k] || []).push(a.score); });
    ["argument", "apply", "objection"].forEach(function (k) { var a = (byTag[k] || []).slice(-4); ev[k] = a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null; });
    ev.self = t.self; ev.test = G.testBest(id);
    var ts = E.topicStats("phil")[id]; ev.practice = ts && ts.n ? ts.acc : null; ev.practiceN = ts ? ts.n : 0;
    ev.weak = G.weakConcepts(id).length;
    return ev;
  };
  G.status = function (id) {
    var t = G.T(id), ev = G.evidence(id), fair = t.tests.filter(function (x) { return !x.repeat; }), last = fair[fair.length - 1] || t.tests[t.tests.length - 1];
    if (t.max < 0 && !ev.practiceN) return "none";
    if (!last) return ev.comprehension != null && t.max >= 4 && ev.comprehension >= 0.5 ? "main" : "learning";
    if (last.score < 0.7 || ev.weak >= 2) return "practice";
    var spaced = F.S.attempts.some(function (a) { return a.subject === "phil" && a.topic === id && a.score >= 0.999 && U.ymd(new Date(a.ts)) > last.day; }) || Object.keys(g().recall).some(function (k) { var r = g().recall[k]; return k === id && r.okDay && r.okDay > last.day; });
    var practiceOk = ev.practiceN >= 5 && ev.practice >= 0.8;
    if (last.score >= 0.85 && (t.self == null || t.self >= 2) && !ev.weak && (spaced || practiceOk)) return "exam";
    return "ready";
  };
  G.statusWhy = function (id) {
    var s = G.status(id), t = G.T(id), last = t.tests[t.tests.length - 1];
    return {none: "You haven’t opened this lesson yet.", learning: "Lesson in progress — finish the steps and the checks.", main: "Checks passed. Take the mastery test to show you can apply it.",
      practice: last && last.score < 0.7 ? "Mastery test below 70% — review the steps it points to, then try new questions." : "Several concepts still need a correct answer on new questions.",
      ready: "Test passed. For exam-ready: ≥85% on the test, no open weak concepts, and a correct answer on a later day (spaced recall).", exam: "Strong evidence: test ≥85%, nothing open, and a correct recall on a later day. Still an estimate, not a grade."}[s];
  };

  /* ---------- time estimates (reading ≈110 words/min + ≈1.2 min per question) ---------- */
  function words(x) { if (x == null) return 0; if (typeof x === "string") return U.words(x); if (Array.isArray(x)) return x.reduce(function (s, y) { return s + words(y); }, 0); if (typeof x === "object") return Object.keys(x).reduce(function (s, k) { return k === "cx" || k === "covers" ? s : s + words(x[k]); }, 0); return 0; }
  G.stageMinutes = function (id, i) {
    var L = G.L(id), k = G.STAGES[i].k; if (!L) return 0;
    if (k === "check") return L.check.length * 1.5;
    if (k === "test") return L.test.length * 1.3 + 2;
    if (k === "explain") return 6;
    if (k === "vocab") return L.vocab.length * 0.6;
    var w = words(k === "q" ? L.q : k === "scene" ? [L.scene.text, L.scene.people, L.scene.note] : k === "believe" ? L.believe.pts : k === "reason" ? [L.reason.steps, L.reason.extra] : k === "arg" ? L.arg : k === "obj" ? L.obj : [L.exam.short, L.exam.long, L.exam.def]);
    return Math.max(1, w / 110);
  };
  G.minutesLeft = function (id) { var t = G.T(id), m = 0; for (var i = 0; i < G.STAGES.length; i++) if (!t.seen[i]) m += G.stageMinutes(id, i); return Math.round(m); };
  G.minutesTotal = function (id) { var m = 0; for (var i = 0; i < G.STAGES.length; i++) m += G.stageMinutes(id, i); return Math.round(m); };

  /* ---------- review queue (deterministic spaced repetition) ----------
     priority 1 wrong concepts · 2 forgotten words · 3 not reviewed recently · 4 (not studied → suggestion) · 5 known topics */
  G.queue = function (opts) {
    opts = opts || {}; var out = [], recentQ = {}, now = Date.now();
    F.S.attempts.forEach(function (a) { if (now - a.ts < 15 * 60e3) recentQ[a.qid] = 1; });
    var pool = E.subjQ.phil.filter(function (q) { return G.inScope(q.topic) && (q.kind === "mcq" || q.kind === "tf"); });
    // the lesson's own check questions (and their second versions) also test one concept each — usable as "a different question"
    var checkPool = [];
    G.topics().forEach(function (tp) { var Lx = G.L(tp); if (!Lx) return; Lx.check.forEach(function (ch, ci) {
      [[ch, "chk-"], [ch.alt, "alt-"]].forEach(function (v) { if (v[0] && ch.c) checkPool.push({id: v[1] + tp + "-" + ci, topic: tp, kind: "mcq", concept: ch.c, tag: ch.tag, synthetic: true,
        parts: [{type: "mcq", prompt: v[0].q, choices: v[0].o, answer: v[0].a, no: v[0].no}], solution: v[0].why}); }); }); });
    var lastConceptHit = false;
    function questionFor(topic, concept, avoid) {
      function same(q) { return !!avoid && (q.id === avoid || q.id === "ph-g-" + q.topic + "-" + avoid); } // older saves stored short test ids
      var c = concept ? pool.concat(checkPool).filter(function (q) { return q.concept === concept && !same(q) && !recentQ[q.id]; }) : [];
      lastConceptHit = c.length > 0;
      if (!c.length) c = pool.filter(function (q) { return q.topic === topic && !same(q) && !recentQ[q.id]; });
      var seen = {}; F.S.attempts.forEach(function (a) { seen[a.qid] = (seen[a.qid] || 0) + 1; });
      c.sort(function (a, b) { return (seen[a.id] || 0) - (seen[b.id] || 0) || (a.id < b.id ? -1 : 1); });
      return c[0];
    }
    var used = {};
    if (!opts.only || opts.only === "mistakes") {
      var weak = opts.concept ? [opts.concept] : G.weakConcepts(opts.topic);
      weak.forEach(function (k) {
        var c = g().concept[k], q = questionFor(c ? c.topic : opts.topic, k, c && c.lastBadQ);
        if (q && !used[q.id]) { used[q.id] = 1; out.push({kind: "q", q: q, why: lastConceptHit ? "You missed this idea — here is a different question on it." : "You missed “" + G.conceptLabel(k).label + "”. There is no other question on exactly this idea yet, so here is a new question on the same topic. To fix the idea itself, reread its lesson step.", pri: 1}); }
      });
      if (opts.topic && opts.concept) { // "answer three new questions"
        for (var n = 0; n < 6 && out.filter(function (x) { return x.kind === "q"; }).length < 3; n++) { var q2 = questionFor(opts.topic, null, null); if (!q2 || used[q2.id]) { pool = pool.filter(function (x) { return x !== q2; }); continue; } used[q2.id] = 1; pool = pool.filter(function (x) { return x !== q2; }); out.push({kind: "q", q: q2, why: "New question on " + G.name(opts.topic) + ".", pri: 1}); }
      }
      E.mistakesDue("phil").forEach(function (m) { var q = E.Q[m.qid]; if (q && !used[q.id] && (q.kind === "mcq" || q.kind === "tf") && G.inScope(q.topic) && !recentQ[q.id]) { used[q.id] = 1; out.push({kind: "q", q: q, why: "A practice mistake that is due for review.", pri: 1}); } });
    }
    if (!opts.only || opts.only === "words") {
      var W = g().words, keys = opts.only === "words" ? G.forgotten() : G.wordsDue();
      keys.sort(function (a, b) { return (W[a].due || 0) - (W[b].due || 0); }).forEach(function (k) { out.push({kind: "word", key: k, why: "A word you marked “I keep forgetting.”", pri: 2}); });
      if (opts.only === "words" && out.length < 8) {
        // top up with essential words of topics you have started (deterministic order)
        G.topics().filter(function (id) { return G.T(id).max >= 5; }).forEach(function (id) { G.L(id).vocab.forEach(function (t) { if (out.length < 10 && G.pri(t) === "E" && !(W[t] && W[t].s === "know") && !out.some(function (x) { return x.key === t; })) out.push({kind: "word", key: t, topic: id, why: "Essential word from " + G.name(id) + ".", pri: 2}); }); });
      }
    }
    if (!opts.only || opts.only === "recall") {
      var R = g().recall;
      G.topics().filter(function (id) { return G.T(id).max >= 3 || G.T(id).tests.length; }).map(function (id) {
        var last = (R[id] || {}).last || 0, st = G.status(id);
        return {id: id, last: last, pri: st === "exam" ? 5 : 3};
      }).filter(function (x) { return now - x.last > (x.pri === 5 ? 2 : 1) * DAY - 3600e3; }).sort(function (a, b) { return a.pri - b.pri || a.last - b.last; }).forEach(function (x) {
        var mem = G.L(x.id).review.memory, i = ((R[x.id] || {}).n || 0) % mem.length;
        out.push({kind: "recall", topic: x.id, m: mem[i], mi: i, why: x.pri === 5 ? "Light check on a topic you know well." : "You haven’t recalled this topic recently.", pri: x.pri});
      });
    }
    out.sort(function (a, b) { return a.pri - b.pri; });
    return out.slice(0, opts.limit || 12);
  };
  G.recallDone = function (topic, rating) {
    var R = g().recall, r = R[topic] || (R[topic] = {n: 0}); r.n++; r.last = Date.now();
    if (rating === "ok") r.okDay = U.today();
    if (rating === "no") logMiss({topic: topic, cat: "forgot", c: null, src: "recall"});
    G.save();
  };

  /* ---------- what to do now ---------- */
  G.next = function () {
    var S = g(), ids = G.topics();
    if (S.session && !S.session.done) { var st = S.session.steps[S.session.i]; if (st) return {title: "Continue your " + S.session.mins + "-minute session: " + st.label, why: "Step " + (S.session.i + 1) + " of " + S.session.steps.length + ".", href: st.href, mins: st.mins}; }
    var prog = ids.filter(function (id) { var t = G.T(id); return t.max >= 0 && !t.tests.length; }).sort(function (a, b) { return (G.T(b).at || 0) - (G.T(a).at || 0); })[0];
    if (prog) { var t = G.T(prog); return {title: "Continue learning " + G.name(prog), why: "You stopped at step " + (t.stage + 1) + " of " + G.STAGES.length + " (“" + G.STAGES[t.stage].n + "”). About " + G.minutesLeft(prog) + " min left.", href: "#/phil?tab=learn&t=" + prog + "&m=guide", mins: G.minutesLeft(prog), topic: prog}; }
    var weak = G.weakConcepts(); if (weak.length >= 2) return {title: "Review my mistakes (" + weak.length + ")", why: "Concepts you answered wrong come first — with new questions, not the same ones.", href: "#/phil?tab=review&only=mistakes", mins: Math.min(15, weak.length * 2)};
    var fresh = ids.filter(function (id) { return G.status(id) === "none"; });
    if (fresh.length) { var ord = essentialOrder().filter(function (id) { return fresh.indexOf(id) >= 0; })[0] || fresh[0]; return {title: "Learn a new topic: " + G.name(ord), why: fresh.length + " topic" + (fresh.length > 1 ? "s" : "") + " not started. This one is next in the Essential order. ≈ " + G.minutesLeft(ord) + " min.", href: "#/phil?tab=learn&t=" + ord + "&m=guide", mins: G.minutesLeft(ord), topic: ord}; }
    var q = G.queue(); if (q.length) return {title: "Review session (" + q.length + " items)", why: "Mistakes first, then forgotten words, then topics you haven’t recalled recently.", href: "#/phil?tab=review", mins: Math.round(q.length * 1.2)};
    var notReady = ids.filter(function (id) { return G.status(id) !== "exam"; });
    if (notReady.length) return {title: "Quick review: " + G.name(notReady[0]), why: "Strengthen it toward exam-ready.", href: "#/phil?tab=learn&t=" + notReady[0] + "&m=review", mins: 8, topic: notReady[0]};
    return {title: "Take a timed practice test", why: "Everything looks strong — practise under time pressure.", href: "#/exams?subject=phil", mins: 75};
  };
  /* Essential Exam Preparation: foundations first, then topics that build on them */
  function essentialOrder() { return ["relativism", "mill", "plato", "dubois", "util", "virtue", "crito", "mlk", "wolf", "death"].filter(G.inScope); }
  G.essentialOrder = essentialOrder;

  /* ---------- study sessions (uses the existing focus timer) ---------- */
  G.planSession = function (mins) {
    var steps = [], ids = G.topics(), q = G.queue(), nx = G.next(), words = G.wordsDue().length + G.forgotten().length;
    function add(label, href, m) { steps.push({label: label, href: href, mins: m}); }
    var lessonTopic = nx.topic || ids.filter(function (id) { return G.status(id) !== "exam"; })[0] || ids[0];
    var cur = G.T(lessonTopic);
    if (mins <= 5) {
      if (words) add("Quick vocabulary review", "#/phil?tab=review&only=words", 5);
      else if (q.length) add("Review " + Math.min(4, q.length) + " items", "#/phil?tab=review&n=4", 5);
      else add("Quick review: " + G.name(lessonTopic), "#/phil?tab=learn&t=" + lessonTopic + "&m=review", 5);
    } else if (mins <= 15) {
      if (q.length) add("Warm-up review (" + Math.min(3, q.length) + " items)", "#/phil?tab=review&n=3", 4);
      add((cur.max >= 0 ? "Continue " : "Learn ") + G.name(lessonTopic) + ": the core argument + a check", "#/phil?tab=learn&t=" + lessonTopic + "&m=guide", mins - (q.length ? 4 : 0));
    } else {
      var rev = mins >= 45 ? 8 : 5, test = mins >= 45 ? 10 : 6;
      add("Review: mistakes and forgotten words", "#/phil?tab=review&n=" + (mins >= 45 ? 8 : 5), rev);
      add((cur.max >= 0 ? "Continue " : "Learn ") + G.name(lessonTopic) + " (guided lesson)", "#/phil?tab=learn&t=" + lessonTopic + "&m=guide", mins - rev - test - (mins >= 45 ? 8 : 0));
      add("Mastery test or explain-it-yourself: " + G.name(lessonTopic), "#/phil?tab=learn&t=" + lessonTopic + "&m=guide&s=" + (cur.tests.length ? 8 : 10), test);
      if (mins >= 45) add("Compare philosophers (one comparison)", "#/phil?tab=compare", 8);
    }
    return steps;
  };
  G.startSession = function (mins) {
    var S = g(); S.session = {mins: mins, steps: G.planSession(mins), i: 0, start: Date.now(), done: false};
    var tm = F.S.timer, running = tm && tm.running && !tm.done;
    if (!running && F.T) { F.T.start(mins, "phil", "", "focus"); S.session.ownTimer = true; }
    F.store.save();
    return {timer: !running};
  };
  G.sessionNext = function () { var s = g().session; if (!s) return; s.i++; if (s.i >= s.steps.length) { s.done = true; F.celebrate("Session complete! 🎉"); } F.store.save(); };
  G.sessionEnd = function () { var s = g().session, tm = F.S.timer, paused = false; if (s && s.ownTimer && tm && tm.running && tm.subject === "phil" && F.T) { F.T.pause(); paused = true; } g().session = null; F.store.save(); return paused; };

  /* ---------- lesson progress ---------- */
  G.visit = function (id, i) { var t = G.T(id); t.stage = i; t.seen[i] = 1; if (i > t.max) t.max = i; t.at = Date.now(); g().last = {topic: id, ts: Date.now()}; G.save(); };
  G.saveTest = function (id, score, n) { var t = G.T(id); t.tests.push({score: score, n: n, ts: Date.now(), day: U.today()}); F.store.save(); };

  /* ---------- index card items ---------- */
  function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  G.addCard = function (text, kind, topic) {
    var items = F.S.phil.cardItems, n = norm(text);
    if (!n) return false;
    if (items.some(function (x) { var m = norm(x.text); return m === n || (n.length > 30 && (m.indexOf(n) >= 0 || n.indexOf(m) >= 0)); })) { F.ui.toast("Already on your index card — no duplicate added."); return false; }
    var front = items.filter(function (x) { return x.side === "front"; }).length, back = items.length - front;
    items.push({id: U.uid("ci"), side: front <= back ? "front" : "back", kind: kind || "note", topic: topic || null, text: String(text).slice(0, 400)});
    F.store.save(); F.ui.toast("Added to your index card 🗂️", "good"); return true;
  };
  G.cardSuggestions = function () {
    var out = [], ids = G.topics(), order = ids.map(function (id) { var st = G.status(id); return {id: id, w: {none: 3, learning: 2, practice: 0, main: 1, ready: 2, exam: 4}[st] + (G.weakConcepts(id).length ? -1 : 0)}; }).sort(function (a, b) { return a.w - b.w; });
    order.slice(0, 4).forEach(function (o) {
      var L = G.L(o.id); if (!L) return;
      out.push({kind: "argument", topic: o.id, text: G.name(o.id) + ": " + L.arg[0].parts.map(function (p) { return p.k + " " + p.s; }).join(" · ")});
      out.push({kind: "definition", topic: o.id, text: L.exam.def});
    });
    G.forgotten().slice(0, 4).forEach(function (k) { var t = k.replace(/^w:/, ""), gl = G.term(t); out.push({kind: "word", topic: gl ? gl.who : null, text: t + " = " + (gl ? gl.plain : (F.philHardWords || {})[t] || "")}); });
    (F.philCompareT || []).filter(function (c) { return ids.indexOf(c.a.who) >= 0 || ids.indexOf(c.b.who) >= 0; }).slice(0, 2).forEach(function (c) { out.push({kind: "comparison", topic: c.topic, text: c.title + ": " + c.disagree}); });
    var have = F.S.phil.cardItems.map(function (x) { return norm(x.text); });
    return out.filter(function (s) { return have.indexOf(norm(s.text)) < 0; });
  };
})();

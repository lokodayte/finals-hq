/* F.G — Coding Gym engine: progress, deterministic adaptive selection, review mastery, statistics.
   Everything here is computed from what you actually did (submits, hints, solutions, time) — no estimates.

   Rules (deterministic; same history → same next exercise):
   - INDEPENDENT solve = all tests pass with no hint and no solution viewed in that attempt.
   - LEVEL UP (max 5): 3 different exercises solved independently at the topic's current level (or above)
     since the level last changed.
   - STRUGGLE = solution viewed, or 4+ failed submits, or skipping after 2+ failed submits.
     After a struggle an easier exercise (level − 1) with the same skill is queued next.
     2 struggles at the same level → LEVEL DOWN (min 1).
   - SOLUTION VIEWED: the same exercise comes back 6 exercises later (from scratch) and a different exercise
     with the same skill 3 exercises later. A solution-assisted solve never counts as mastery.
   - SYNTAX TROUBLE: 3+ syntax-type mistakes in your last 6 submits → a Level 1 "write one line" drill.
   - RETENTION: every 5th exercise re-checks one you solved independently at least 12 exercises ago.
   - You can set any topic's level by hand (Topic levels on the Programming page). */
(function () {
  var F = FHQ, U = F.u;
  var G = F.G = {};
  G.bank = F.gymBank || [];
  var BY = {}; G.bank.forEach(function (x) { BY[x.id] = x; });
  G.byId = function (id) { return BY[id]; };
  G.TOPICS = ["func", "loop", "list", "search", "calc", "class", "inherit", "hash", "file", "mx"];
  G.topicName = function (t) { return ((F.gymMeta || {}).topics || {})[t] || t; };
  var SYNTAX = {syntax: 1, colon: 1, indent: 1, brackets: 1, "eq-assign": 1};
  G.TAGS = {
    "print-return": "print instead of return", "no-return": "missing return", "return-in-loop": "return inside the loop (too early)",
    "reset-in-loop": "counter/total reset inside the loop", "loop-var": "changing the loop variable instead of the list", self: "self / attributes",
    "status-case": "capitalized status ('Approved')", role: "role name ('Admin' vs 'Administrator')", range: "range() boundaries", newline: "missing '\\n' when writing",
    strip: "forgot strip() on file lines", "type-convert": "text vs number (float/int)", "file-mode": "file mode ('w' vs 'a')", syntax: "syntax", colon: "missing colon",
    indent: "indentation", brackets: "brackets / quotes", "eq-assign": "= vs ==", "no-init": "variable not created first", name: "misspelled / unknown name",
    args: "wrong number of arguments", none: "using None (not found)", index: "wrong index", login: "login order (approve first)", condition: "or-condition", "zero-div": "dividing by zero",
    "file-missing": "wrong file name", header: "CSV header line", attr: "method on the wrong class/type", "infinite-loop": "infinite loop", logic: "wrong result (logic)", type: "type error",
    "file-write": "writing a list to a file", rule: "used a function the exercise doesn't allow", list: "string vs list", call: "calling a non-function", value: "invalid value", unpack: "unpacking", key: "dictionary key"
  };

  function fresh() {
    return {v: 1, created: Date.now(), n: 0, levels: {}, manual: {}, sinceLevel: {}, ex: {}, log: [], queue: [], served: [], drafts: {},
      time: {}, diag: {done: false, res: {}}, exams: [], activeExam: null, focus: null, cur: null,
      settings: {font: 15, autoAdvance: false, refOpen: false, refW: 380, refTab: "sigs", strictExam: false, examMin: 60, sessLen: 10},
      /* added in the handwriting update (all additive): */
      timeDev: null,      // {deviceId: {day: seconds}} — g.time is their sum (lets laptop + iPad backups merge without double counting)
      fa: [],             // First-Attempt coding: [{id, ex, ts, dev, code, pass, p, tot, tags, pred, fixes:[{ts, code, pass, p, tot}]}]
      trace: [],          // Mental execution answers: [{id, t (task id), ts, dev, ok, score, ans}]
      paper: [],          // Handwritten answers: [{id, ex, ts, dev, ink, mode, exam, tr:{code, exact, ts, p, tot, pass, tags}, rub:{}, selfScore, ai}]
      pexams: [], activePaper: null,
      sess: null, sessHist: []}; // finite sessions
  }
  G.ensure = function (S) {
    if (!S.gym || typeof S.gym !== "object") S.gym = fresh();
    var b = fresh(), g = S.gym;
    Object.keys(b).forEach(function (k) { if (g[k] === undefined) g[k] = b[k]; });
    Object.keys(b.settings).forEach(function (k) { if (g.settings[k] === undefined) g.settings[k] = b.settings[k]; });
    G.TOPICS.forEach(function (t) { if (!g.levels[t]) g.levels[t] = 2; if (!g.sinceLevel[t]) g.sinceLevel[t] = {indep: [], struggles: 0}; });
    if (g.log.length > 4000) g.log = g.log.slice(-4000);
    if (!g.timeDev || typeof g.timeDev !== "object") { // migrate: existing time belongs to this device
      g.timeDev = {}; var dev = S.deviceId || "this-device"; g.timeDev[dev] = {};
      Object.keys(g.time || {}).forEach(function (d) { g.timeDev[dev][d] = g.time[d]; });
    }
  };
  /* ---------------------------------------------------------------- finite sessions (one per kind: code, first, trace, paper)
     A session has a fixed length chosen at the start (default 10; 0 = unlimited). Mistakes never extend it. */
  G.SESS_KINDS = {code: "Coding practice", first: "First-attempt coding", trace: "Mental execution", paper: "Handwritten practice"};
  function sessMap() { var g = G.st(); if (!g.sess || typeof g.sess !== "object" || Array.isArray(g.sess)) g.sess = {}; return g.sess; }
  G.sess = function (kind) { var s = sessMap()[kind]; return s && !s.end ? s : null; };
  G.sessStart = function (kind, size, mode, topic) {
    var m = sessMap(), old = m[kind];
    if (old && !old.end) G.sessEnd(kind);
    m[kind] = {id: U.uid("gs"), kind: kind, mode: mode || null, topic: topic || null, size: size == null ? (G.st().settings.sessLen || 10) : +size, start: Date.now(), dev: F.S.deviceId, items: []};
    save(); return m[kind];
  };
  /* res: pass | fail | skip | ok | wrong | submitted ; counts each exercise once per session (repeats don't inflate) */
  G.sessMark = function (kind, id, res, indep) {
    var s = G.sess(kind); if (!s) return null;
    var it = s.items.filter(function (i) { return i.id === id; })[0];
    if (it) { if (res === "pass" || res === "ok") { it.res = res; it.indep = it.indep || !!indep; } }
    else s.items.push({id: id, res: res, indep: !!indep, ts: Date.now()});
    save(); return s;
  };
  G.sessFull = function (kind) { var s = G.sess(kind); return !!(s && s.size && s.items.length >= s.size); };
  G.sessEnd = function (kind) {
    var s = sessMap()[kind]; if (!s || s.end) return s;
    s.end = Date.now(); var g = G.st(); g.sessHist.push(s); if (g.sessHist.length > 300) g.sessHist = g.sessHist.slice(-300); save(); return s;
  };
  /* g.time[day] = sum over devices (recomputed after a merge) */
  G.recomputeTime = function () {
    var g = G.st(), t = {};
    Object.keys(g.timeDev).forEach(function (dev) { var m = g.timeDev[dev]; Object.keys(m).forEach(function (d) { t[d] = (t[d] || 0) + m[d]; }); });
    g.time = t;
  };
  G.st = function () { if (!F.S.gym) G.ensure(F.S); return F.S.gym; };
  function save() { F.store.saveSoon(); }
  function rec(id) { var g = G.st(); return g.ex[id] || (g.ex[id] = {tries: 0, fails: 0, runs: 0, solved: false, indep: false, everSol: false, att: null, firstTs: Date.now(), lastTs: 0, lastIndepN: null, assistedSolve: false}); }
  G.rec = function (id) { return G.st().ex[id] || null; };
  G.level = function (t) { return G.st().levels[t] || 2; };
  G.topicOf = function (x) { return x.t === "review" ? reviewTopic(x) : x.t; };
  function reviewTopic(x) { return {1: "hash", 2: "class", 3: "mx", 4: "mx", 5: "file"}[x.sec] || "mx"; }

  /* ---------------------------------------------------------------- attempts */
  G.startAttempt = function (id, fromScratch) {
    var r = rec(id);
    if (!r.att || fromScratch || r.att.done) r.att = {hints: 0, sol: false, fails: 0, start: Date.now(), done: false};
    G.st().cur = id; save(); return r.att;
  };
  G.onRun = function (id) { var r = rec(id); r.runs++; r.lastTs = Date.now(); save(); };
  G.onHint = function (id, lv) { var r = rec(id); if (!r.att) G.startAttempt(id); r.att.hints = Math.max(r.att.hints, lv); if (lv >= 4) G.onSolution(id); save(); };
  G.onSolution = function (id) {
    var g = G.st(), r = rec(id), x = BY[id]; if (!r.att) G.startAttempt(id);
    if (r.att.sol) return; r.att.sol = true; r.everSol = true; r.att.hints = 4;
    g.log.push({id: id, ts: Date.now(), ev: "solution", n: g.n});
    struggle(x, "solution");
    enqueue(id, g.n + 6, "retry after viewing the solution");
    var alt = sameSkill(x, x.lv, [id]); if (alt) enqueue(alt.id, g.n + 3, "same skill as a solution you viewed");
    save();
  };
  G.onSkip = function (id) {
    var g = G.st(), r = rec(id), x = BY[id];
    g.log.push({id: id, ts: Date.now(), ev: "skip", n: g.n});
    if (r.att && r.att.fails >= 2 && !r.att.done) struggle(x, "skip");
    if (r.att) r.att.done = true;
    g.n++; save();
  };
  /* res = {passed, total, tags, error}; ctx = {mode} → {pass, indep, notes:[]} */
  G.onSubmit = function (id, res, ctx) {
    var g = G.st(), r = rec(id), x = BY[id], notes = [];
    if (!r.att) G.startAttempt(id);
    var pass = res.total > 0 && res.passed === res.total, assisted = r.att.hints > 0 || r.att.sol;
    r.tries++; r.lastTs = Date.now();
    g.log.push({id: id, ts: Date.now(), ev: "submit", x: (ctx && ctx.x) || undefined, pass: pass, p: res.passed, tot: res.total, tags: res.tags || [], assisted: assisted, hints: r.att.hints, n: g.n, mode: ctx && ctx.mode});
    if (!pass) {
      r.fails++; r.att.fails++;
      if (r.att.fails === 4) { struggle(x, "fails"); notes.push("Four tries without passing — an easier exercise on the same skill is coming next."); }
      var last = g.log.filter(function (e) { return e.ev === "submit"; }).slice(-6), syn = 0;
      last.forEach(function (e) { if ((e.tags || []).some(function (t) { return SYNTAX[t]; })) syn++; });
      if (syn >= 3 && !(g.queue.some(function (q) { return BY[q.id] && BY[q.id].kind === "line"; }))) {
        var drill = pickLine(G.topicOf(x));
        if (drill) { enqueue(drill.id, g.n + 1, "syntax practice (one line)"); notes.push("Several syntax mistakes in a row — a one-line drill is queued."); }
      }
      save(); return {pass: false, indep: false, notes: notes};
    }
    var first = !r.solved;
    r.solved = true; r.att.done = true;
    var indep = !assisted;
    if (indep) { r.indep = true; r.lastIndepN = g.n; enqueueRetention(id); } else r.assistedSolve = true;
    if (ctx && ctx.mode !== "exam") {
      var t = G.topicOf(x), L = G.level(t), sl = g.sinceLevel[t];
      if (indep && x.lv >= L && sl && sl.indep.indexOf(id) < 0) {
        sl.indep.push(id);
        if (sl.indep.length >= 3 && L < 5) { g.levels[t] = L + 1; g.sinceLevel[t] = {indep: [], struggles: 0}; notes.push("Level up! " + G.topicName(t) + " is now Level " + (L + 1) + "."); }
      }
    }
    // an independent solve clears pending retries of this exercise; an assisted one keeps them (redo it from scratch later)
    if (indep) g.queue = g.queue.filter(function (q) { return !(q.id === id && q.why !== "retention check"); });
    g.n++;
    save();
    return {pass: true, indep: indep, first: first, notes: notes};
  };
  function struggle(x, why) {
    var g = G.st(), t = G.topicOf(x), sl = g.sinceLevel[t]; if (!sl) return;
    if (x.lv < G.level(t) - 1) return; // struggling far below the level says little about this level
    sl.struggles++;
    var easier = sameSkill(x, Math.max(1, x.lv - 1), [x.id]);
    if (easier) enqueue(easier.id, g.n + 1, "easier exercise on the same skill");
    if (sl.struggles >= 2 && g.levels[t] > 1) { g.levels[t]--; g.sinceLevel[t] = {indep: [], struggles: 0}; }
  }
  function enqueue(id, due, why) { var g = G.st(); if (g.queue.some(function (q) { return q.id === id && q.why === why; })) return; g.queue.push({id: id, due: due, why: why}); }
  function enqueueRetention(id) { var g = G.st(); g.queue = g.queue.filter(function (q) { return !(q.id === id && q.why === "retention check"); }); g.queue.push({id: id, due: g.n + 12, why: "retention check"}); }
  /* a concept you already showed on your own: another exercise with only the same skills, not harder, adds nothing new */
  function covered(x) {
    var g = G.st(), r = g.ex[x.id]; if (r && r.solved) return r.indep ? 1 : 0;
    return G.bank.some(function (y) { var ry = g.ex[y.id]; return y !== x && ry && ry.indep && y.lv >= x.lv && G.topicOf(y) === G.topicOf(x) && y.kind !== "line" && (x.sk || []).every(function (k) { return (y.sk || []).indexOf(k) >= 0; }); }) ? 1 : 0;
  }
  function overlap(a, b) { var s = 0; (a.sk || []).forEach(function (k) { if ((b.sk || []).indexOf(k) >= 0) s++; }); return s; }
  function sameSkill(x, lv, exclude) {
    var t = G.topicOf(x), c = G.bank.filter(function (y) { return y.t === t && exclude.indexOf(y.id) < 0 && y.kind !== "script"; });
    c.sort(function (a, b) { return (Math.abs(a.lv - lv) - Math.abs(b.lv - lv)) || (overlap(b, x) - overlap(a, x)) || (seen(a.id) - seen(b.id)) || (a.id < b.id ? -1 : 1); });
    return c[0] || null;
  }
  function pickLine(t) {
    var c = G.bank.filter(function (y) { return y.kind === "line" && (y.t === t || !t); });
    if (!c.length) c = G.bank.filter(function (y) { return y.kind === "line"; });
    c.sort(function (a, b) { return (seen(a.id) - seen(b.id)) || (a.id < b.id ? -1 : 1); });
    return c[0];
  }
  function seen(id) { var r = G.st().ex[id]; return r ? r.tries + (r.att ? 1 : 0) : 0; }

  /* ---------------------------------------------------------------- selection */
  function candidates(t, L, mode) {
    var c = G.bank.filter(function (y) { return y.t === t && (mode !== "debug" || y.kind === "debug"); });
    var g = G.st(), cov = {}; c.forEach(function (x) { cov[x.id] = covered(x); });
    c.sort(function (a, b) {
      var ra = g.ex[a.id], rb = g.ex[b.id];
      var fa = ra && ra.indep && g.n - (ra.lastIndepN || 0) < 30 ? 1 : 0, fb = rb && rb.indep && g.n - (rb.lastIndepN || 0) < 30 ? 1 : 0;
      var da = Math.abs(a.lv - L) + (a.lv > L ? 0.5 : 0), db = Math.abs(b.lv - L) + (b.lv > L ? 0.5 : 0);
      return (fa - fb) || (cov[a.id] - cov[b.id]) || (da - db) || (seen(a.id) - seen(b.id)) || (a.id < b.id ? -1 : 1);
    });
    return c;
  }
  var PRIO = {file: 5, class: 5, inherit: 3}; // files and classes come up a little more often; every other topic stays in the mix
  function topicScore(t) {
    var g = G.st(), L = G.level(t), recent = g.log.filter(function (e) { return e.ev === "submit" && BY[e.id] && G.topicOf(BY[e.id]) === t; }).slice(-8);
    var fails = recent.filter(function (e) { return !e.pass; }).length, lastServed = g.served.lastIndexOf(t);
    var since = lastServed < 0 ? 99 : g.served.length - lastServed;
    return L * 10 + G.topicInfo(t).indepDistinct - fails * 4 - Math.min(since, 10) * 1.5 - (PRIO[t] || 0);
  }
  G.weakTopics = function () {
    return G.TOPICS.map(function (t) {
      var info = G.topicInfo(t); return {t: t, score: info.failRate * 50 - info.level * 8 - info.indepDistinct, info: info};
    }).sort(function (a, b) { return (b.score - a.score) || (a.t < b.t ? -1 : 1); });
  };
  /* Focused Review — Files & OOP: 12 optional exercises (extra: 1 in the bank). They are never counted as open or failed work. */
  G.FOCUS = (function () { var f = G.bank.filter(function (x) { return x.focus === "file"; }), o = G.bank.filter(function (x) { return x.focus === "oop"; }), out = []; f.forEach(function (x, i) { out.push(x); if (o[i]) out.push(o[i]); }); return out; })();
  /* kind: code | paper. New ones first (files and classes in turn, easy → exam style), then tried but not solved, then covered or solved ones. */
  G.nextFocus = function (kind) {
    var g = G.st(), s = G.sess(kind), used = {}, best = {}; if (s) s.items.forEach(function (i) { used[i.id] = 1; });
    if (kind === "paper") g.paper.forEach(function (a) { var v = F.gymPaper ? F.gymPaper.paperScore(a).v : null; best[a.ex] = Math.max(best[a.ex] || 0, v == null ? 0.5 : v); });
    var L = G.FOCUS.map(function (x, i) { var r = g.ex[x.id], p = best[x.id], grp = kind === "paper" ? (p == null ? 0 : p < 0.8 ? 1 : 3) : r && r.indep ? 3 : r && r.tries ? 1 : covered(x) ? 2 : 0; return {id: x.id, k: (used[x.id] ? 10 : 0) + grp, i: i}; });
    L.sort(function (a, b) { return a.k - b.k || a.i - b.i; }); return L[0] ? L[0].id : null;
  };
  /* mode: endless | weak | topic | debug | review | diag | focus ; opts {topic, exclude} */
  G.next = function (mode, opts) {
    opts = opts || {}; var g = G.st(), exclude = opts.exclude || [];
    function ok(id) { return BY[id] && exclude.indexOf(id) < 0; }
    if (mode === "review") {
      var rv = G.bank.filter(function (x) { return x.t === "review"; });
      var open = rv.filter(function (x) { var s = G.reviewStatus(x.id); return s !== "independent" && s !== "mastered" && ok(x.id); });
      return (open[0] || rv.filter(function (x) { return ok(x.id); })[0] || rv[0]).id;
    }
    if (mode === "focus") return G.nextFocus("code");
    if (mode === "diag") { var d = G.diagList().filter(function (id) { return !(id in g.diag.res) && ok(id); }); return d[0] || null; }
    // 1. queued work that is due (filtered by mode)
    var due = g.queue.filter(function (q) { return q.due <= g.n && ok(q.id) && (mode !== "topic" || BY[q.id].t === opts.topic) && (mode !== "debug" || BY[q.id].kind === "debug"); })
      .sort(function (a, b) { return (a.due - b.due) || (a.id < b.id ? -1 : 1); });
    if (due.length && (mode !== "endless" || due[0].why !== "retention check" || g.n % 5 === 4)) return take(due[0]);
    // 2. retention every 5th exercise (endless / weak)
    if ((mode === "endless" || mode === "weak") && g.n % 5 === 4) {
      var ret = g.queue.filter(function (q) { return q.why === "retention check" && ok(q.id); }).sort(function (a, b) { return a.due - b.due; })[0];
      if (ret && ret.due - 12 <= g.n - 6) return take(ret);
    }
    // 3. topic choice
    var t;
    if (mode === "topic" && opts.topic) t = opts.topic;
    else if (mode === "weak") { var w = G.weakTopics(); t = (g.focus && g.focus.topics && g.focus.topics.length && (!g.focus.until || g.n < g.focus.until) ? g.focus.topics[g.n % g.focus.topics.length] : w[g.n % 3].t); }
    else if (mode === "debug") {
      var dbg = G.bank.filter(function (x) { return x.kind === "debug" && ok(x.id); });
      dbg.sort(function (a, b) { var ra = g.ex[a.id], rb = g.ex[b.id]; return ((ra && ra.solved ? 1 : 0) - (rb && rb.solved ? 1 : 0)) || (Math.abs(a.lv - G.level(a.t)) - Math.abs(b.lv - G.level(b.t))) || (seen(a.id) - seen(b.id)) || (a.id < b.id ? -1 : 1); });
      return dbg[0] ? dbg[0].id : null;
    } else {
      var recentT = g.served.slice(-2);
      var ts = G.TOPICS.filter(function (x) { return recentT.indexOf(x) < 0; }).map(function (x) { return {t: x, s: topicScore(x)}; }).sort(function (a, b) { return (a.s - b.s) || (a.t < b.t ? -1 : 1); });
      t = ts[0].t;
    }
    var c = candidates(t, G.level(t), mode).filter(function (x) { return ok(x.id); });
    if (!c.length) c = G.bank.filter(function (x) { return ok(x.id) && x.t !== "review"; });
    var pick = c[0];
    g.served.push(t); if (g.served.length > 50) g.served = g.served.slice(-50);
    save();
    return pick.id;
  };
  function take(q) { var g = G.st(); g.queue = g.queue.filter(function (x) { return x !== q; }); g.served.push(BY[q.id].t); save(); G.lastWhy = q.why; return q.id; }

  /* ---------------------------------------------------------------- diagnostic */
  G.diagList = function () {
    return ["func", "loop", "list", "calc", "class", "hash", "file", "mx"].map(function (t) {
      var c = G.bank.filter(function (x) { return x.t === t && x.lv === 3 && x.kind === "code" && !x.extra; }).sort(function (a, b) { return a.id < b.id ? -1 : 1; });
      return c[0] && c[0].id;
    }).filter(Boolean);
  };
  /* outcome: 'indep' (passed within 2 submits) | 'late' (passed later) | 'fail' (gave up) */
  G.diagResult = function (id, outcome) {
    var g = G.st(); g.diag.res[id] = outcome;
    var t = BY[id].t, lv = outcome === "indep" ? 3 : outcome === "late" ? 2 : 1;
    if (!g.manual[t]) { g.levels[t] = lv; g.sinceLevel[t] = {indep: [], struggles: 0}; }
    if (t === "list" && !g.manual.search) g.levels.search = lv;
    if (t === "class" && !g.manual.inherit) g.levels.inherit = lv;
    if (G.diagList().every(function (x) { return x in g.diag.res; })) g.diag.done = true;
    save();
  };
  G.setLevel = function (t, lv) { var g = G.st(); g.levels[t] = Math.max(1, Math.min(5, lv)); g.manual[t] = true; g.sinceLevel[t] = {indep: [], struggles: 0}; save(); };

  /* ---------------------------------------------------------------- review mastery */
  G.related = function (qid) {
    var x = BY[qid]; if (!x) return [];
    var linked = G.bank.filter(function (y) { return y.review === qid; });
    var topics = {1: ["hash"], 2: ["class", "inherit"], 3: ["mx"], 4: ["mx"], 5: ["file"]}[x.sec] || ["mx"];
    var scored = G.bank.filter(function (y) { return y.t !== "review" && !y.extra && y.review !== qid && topics.indexOf(y.t) >= 0 && y.kind !== "line"; })
      .map(function (y) { return {y: y, s: overlap(x, y)}; }).filter(function (o) { return o.s >= 1; })
      .sort(function (a, b) { return (b.s - a.s) || (Math.abs(a.y.lv - x.lv) - Math.abs(b.y.lv - x.lv)) || (a.y.id < b.y.id ? -1 : 1); });
    var out = linked.concat(scored.filter(function (o) { return o.s >= 2; }).map(function (o) { return o.y; }));
    if (out.length < 2) out = out.concat(scored.filter(function (o) { return o.s === 1; }).map(function (o) { return o.y; }));
    return out.slice(0, 4);
  };
  /* not | practicing | assisted | independent | mastered */
  G.reviewStatus = function (qid) {
    var r = G.st().ex[qid];
    if (!r || (!r.tries && !r.runs)) return "not";
    if (!r.solved) return "practicing";
    if (!r.indep) return "assisted";
    var rel = G.related(qid).some(function (y) { var ry = G.st().ex[y.id]; return ry && ry.indep; });
    return rel ? "mastered" : "independent";
  };
  G.REVIEW_LABEL = {not: "Not attempted", practicing: "Practicing", assisted: "Solved with assistance", independent: "Solved independently", mastered: "Mastered"};

  /* ---------------------------------------------------------------- stats */
  G.topicInfo = function (t) {
    var g = G.st(), ids = G.bank.filter(function (x) { return x.t === t && (!x.extra || g.ex[x.id] && g.ex[x.id].solved); }).map(function (x) { return x.id; });
    var indep = 0, solved = 0; ids.forEach(function (id) { var r = g.ex[id]; if (r && r.solved) solved++; if (r && r.indep) indep++; });
    var sub = g.log.filter(function (e) { return e.ev === "submit" && BY[e.id] && G.topicOf(BY[e.id]) === t; }).slice(-15);
    var failRate = sub.length ? sub.filter(function (e) { return !e.pass; }).length / sub.length : 0;
    return {level: G.level(t), total: ids.length, solvedDistinct: solved, indepDistinct: indep, attempts: sub.length, failRate: failRate, manual: !!g.manual[t]};
  };
  G.recurring = function () {
    var c = {}; G.st().log.forEach(function (e) { if (e.ev === "submit" && !e.pass) (e.tags || []).forEach(function (t) { if (t !== "logic") c[t] = (c[t] || 0) + 1; }); });
    return Object.keys(c).map(function (k) { return {tag: k, n: c[k], label: G.TAGS[k] || k}; }).sort(function (a, b) { return b.n - a.n; });
  };
  G.streak = function () {
    var days = {}; G.st().log.forEach(function (e) { if (e.ev === "submit" && e.pass) days[U.ymd(new Date(e.ts))] = 1; });
    var n = 0, d = U.today(); if (!days[d]) d = U.addDays(d, -1);
    while (days[d]) { n++; d = U.addDays(d, -1); }
    return n;
  };
  G.tick = function (sec) {
    var g = G.st(), d = U.today(), dev = F.S.deviceId || "this-device";
    var m = g.timeDev[dev] || (g.timeDev[dev] = {}); m[d] = (m[d] || 0) + sec;
    g.time[d] = (g.time[d] || 0) + sec; save();
  };
  G.activeMinutes = function (day) { var g = G.st(); if (day) return Math.round((g.time[day] || 0) / 60); return Math.round(Object.keys(g.time).reduce(function (s, k) { return s + g.time[k]; }, 0) / 60); };
  G.summary = function () {
    var g = G.st(), ids = Object.keys(g.ex), solved = 0, indep = 0;
    ids.forEach(function (id) { if (!BY[id]) return; if (g.ex[id].solved) solved++; if (g.ex[id].indep) indep++; });
    var rv = G.bank.filter(function (x) { return x.t === "review"; }), rdone = rv.filter(function (x) { var s = G.reviewStatus(x.id); return s === "independent" || s === "mastered"; }).length;
    var ex = g.exams.filter(function (e) { return e.score != null; }), last = ex.length ? ex[ex.length - 1] : null;
    return {solved: solved, indep: indep, indepPct: solved ? Math.round(indep / solved * 100) : 0, streak: G.streak(), minutes: G.activeMinutes(), today: G.activeMinutes(U.today()),
      reviewDone: rdone, reviewTotal: rv.length, lastExam: last ? Math.round(last.score * 100) : null, diagDone: g.diag.done};
  };
  G.recommend = function () {
    var g = G.st(), s = G.summary(), out = [];
    function add(pri, title, why, link) { out.push({pri: pri, subject: "prog", title: title, why: why, link: link}); }
    var d = F.P && F.P.deadline("prog-exam"), days = d && d.date ? U.daysBetween(U.today(), d.date) : 99;
    if (days < 0) return out;
    var urg = days <= 3 ? 1 : 2;
    if (!s.diagDone) add(urg, "Coding Gym: take the coding diagnostic", "8 short problems set your starting level in each topic.", "#/prog?v=code&mode=diag");
    if (s.reviewDone < s.reviewTotal) add(urg, "Professor's Review: " + (s.reviewTotal - s.reviewDone) + " question" + (s.reviewTotal - s.reviewDone === 1 ? "" : "s") + " not yet solved independently", "The review guide is the closest thing to the real exam.", "#/prog?v=review");
    var w = G.weakTopics()[0];
    if (w && w.info.attempts >= 3 && w.info.failRate >= 0.4) add(urg, "Coding Gym: Weakness mode — " + G.topicName(w.t), Math.round(w.info.failRate * 100) + "% of your recent submits in this topic failed.", "#/prog?v=code&mode=weak");
    if (!g.exams.length && s.solved >= 10) add(urg, "Coding Gym: take a final exam simulation", "No timed simulation yet.", "#/prog?v=exam");
    return out;
  };
  G.recommendNext = function () {
    var s = G.summary(), r = G.recommend();
    if (r.length) return r[0];
    return {title: "Endless coding", why: "Adaptive practice across all topics.", link: "#/prog?v=code&mode=endless"};
  };

  /* after an exam: practise the weak spots (same-skill exercises now, the exam questions again a little later) */
  G.targeted = function (ids) {
    var g = G.st(), topics = [];
    ids.forEach(function (id) {
      var x = BY[id]; if (!x) return; var t = G.topicOf(x); if (topics.indexOf(t) < 0) topics.push(t);
      var alt = sameSkill(x, x.lv, [id]); if (alt) enqueue(alt.id, g.n, "practice after the exam");
      enqueue(id, g.n + 4, "retry an exam question");
    });
    g.focus = {topics: topics, until: g.n + 15}; save();
  };

  /* ---------------------------------------------------------------- exams (practice finals built from verified exercises) */
  G.EXAMS = [
    {id: "pf1", title: "Practice final 1", qs: ["hs-07", "in-05", "mx-21", "fl-14", "mx-25", "sr-11"]},
    {id: "pf2", title: "Practice final 2", qs: ["hs-08", "cl-10", "mx-22", "fl-17", "mx-27", "ca-12"]},
    {id: "pf3", title: "Practice final 3", qs: ["hs-10", "cl-14", "mx-18", "fl-18", "mx-24", "ls-20"]},
    {id: "rev", title: "Professor's Review — all 22 questions", qs: G.bank.filter(function (x) { return x.t === "review"; }).map(function (x) { return x.id; })}
  ].map(function (e) { e.qs = e.qs.filter(function (id) { return BY[id]; }); return e; });
})();

/* F.WB — Statistics handwritten workbook: the professor's practice test, practice sessions, advanced problems,
   mock finals, mastery and readiness. Data lives in F.S.wb (localStorage, small); handwriting in IndexedDB.
   Attempt records: {id, qid, set, ts, dev, mode: learn|exam, indep, vals, parts:{pid:{auto, st, rub[], rubN, tags}}, ink, exam}
   - Solutions appear only after "Check my answers". A later attempt on the SAME day after seeing a solution is
     practice, not independent (it does not count toward mastery). Next day it counts again.
   - A part is mastered when its auto-graded fields are fully right AND every rubric line was ticked in your
     self-assessment. Written explanations are never marked correct automatically. */
(function () {
  var F = FHQ, U = F.u, esc = U.esc, G = F.WBG;
  var WB = F.WB = {};
  var OFF = F.statsOfficial, BANK = F.statsWB || {practice: [], adv: [], mock: [], exams: []};
  var BY = {};
  OFF.qs.forEach(function (q) { q.set = "official"; BY[q.id] = q; });
  BANK.practice.forEach(function (q) { q.set = "practice"; BY[q.id] = q; });
  BANK.adv.forEach(function (q) { q.set = "adv"; BY[q.id] = q; });
  BANK.mock.forEach(function (q) { q.set = "mock"; BY[q.id] = q; });
  WB.byId = function (id) { return BY[id]; };
  /* A correct number alone is not mastery: numeric parts without their own rubric get a short
     show-your-work self-check (the handwritten steps), so mastery needs the work as well as the result. */
  var WORK = {descriptive: "My handwriting shows the formula with the data substituted (not only the result).",
    probability: "I wrote which rule I used (complement / addition / disjoint) with the numbers.",
    normal: "I wrote z = (x − μ)/σ with the numbers and which area I need (left, right or between).",
    "ci-prop": "I wrote the interval as estimate ± critical value × SE with the numbers substituted.",
    "ci-mean": "I wrote the interval as estimate ± critical value × SE with the numbers substituted (correct df / critical value)."};
  Object.keys(BY).forEach(function (id) {
    var q = BY[id];
    q.parts.forEach(function (p) {
      G.prep(p);
      if ((p.rubric || []).length) return;
      if (!p.fields.some(function (f) { return f.type === "num" && !f.optional && !f.learnOnly; })) return;
      p.rubric = [WORK[q.topic] || "My handwriting shows the method with the numbers substituted (not only the result).", "My final answer is labelled and rounded as the instructions say."];
      p.rubricAuto = true;
    });
  });
  WB.TOPICS = [["sampling", "Sampling & bias"], ["param-stat", "Statistic vs. parameter"], ["descriptive", "Mean, variance, s"], ["probability", "Probability rules"], ["normal", "Normal & z-table"],
    ["ci-prop", "CI for a proportion"], ["ci-mean", "CI for a mean"], ["ci-interp", "Interpreting intervals"], ["ht-prop", "Test for a proportion"], ["ht-mean", "Test for a mean"], ["ht-decision", "p-values & decisions"]];
  var TNAME = {}; WB.TOPICS.forEach(function (t) { TNAME[t[0]] = t[1]; });
  WB.topicName = function (t) { return TNAME[t] || t; };
  WB.topicKnown = function (t) { return Object.prototype.hasOwnProperty.call(TNAME, t); };
  WB.examQs = function (id) { if (id === "official") return OFF.qs; var e = BANK.exams.filter(function (x) { return x.id === id; })[0]; return e ? e.qs.map(WB.byId) : []; };
  WB.examTitle = function (id) { return id === "official" ? "Professor's practice test (as an exam)" : (BANK.exams.filter(function (x) { return x.id === id; })[0] || {}).title || id; };
  /* parts of an attempt as judged NOW: re-graded from the stored answers (grading fixes reach old attempts) and, when
     there is one, with the imported AI review. The stored automatic result itself is never changed. */
  WB.live = function (a) { return F.AS ? F.AS.liveParts(a) : a.parts || {}; };
  WB.TAGS = {"n-vs-n1": "dividing by n instead of n − 1", tail: "wrong tail (left vs right)", between: "area between two values", addition: "addition rule (overlap)", "p0-vs-phat": "p̂ instead of p₀ in a test",
    "z-vs-t": "z instead of t", "two-tail": "one- vs two-tailed p-value", alpha: "comparing with the wrong α", accept: "“accept H₀”", "sqrt-n": "dividing by n instead of √n", rounding: "rounding", bounds: "lower / upper bound swapped",
    "hyp-param": "hypotheses about p̂ / x̄", "hyp-dir": "direction of Hₐ", "hyp-op": "“=” in Hₐ", hyp: "hypotheses", sign: "sign of the statistic", "valid-prob": "probability outside 0–1",
    conditions: "stating conditions", conclusion: "conclusion in context", interp: "interpreting an interval", method: "choosing the method"};

  WB.ensure = function (S0) { // S0: another state (used for the defaults in js/records.js)
    var S = S0 || F.S;
    if (!S.wb || typeof S.wb !== "object") S.wb = {};
    var w = S.wb, d = {v: 1, att: [], drafts: {}, seen: {}, sess: null, sessHist: [], exams: [], active: null, settings: {sessLen: 5, examMin: 0, res: {formula: false, z: true, t: true}}};
    Object.keys(d).forEach(function (k) { if (w[k] === undefined) w[k] = d[k]; });
    Object.keys(d.settings).forEach(function (k) { if (w.settings[k] === undefined) w.settings[k] = d.settings[k]; });
    // after a reload, w.active and its entry in w.exams are separate copies: keep one object (the active one wins)
    if (w.active) {
      var i = -1; w.exams.forEach(function (e, k) { if (e.id === w.active.id) i = k; });
      if (i < 0) w.exams.push(w.active); else if (w.exams[i] !== w.active) w.exams[i] = w.active;
    }
    return w;
  };
  function st() { return WB.ensure(); }
  function save() { F.store.saveSoon(); }
  function now() { return Date.now(); }
  function dayStart() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }

  /* ---------------------------------------------------------------- mastery & stats */
  WB.attemptsFor = function (qid) { return st().att.filter(function (a) { return a.qid === qid; }); };
  WB.partState = function (pid, qid) {
    var list = WB.attemptsFor(qid).filter(function (a) { return a.parts && a.parts[pid]; });
    if (!list.length) return {tried: false};
    var last = list[list.length - 1], lastIndep = list.filter(function (a) { return a.indep; }).slice(-1)[0];
    var pr = lastIndep && WB.live(lastIndep)[pid], lp = WB.live(last)[pid] || last.parts[pid];
    return {tried: true, last: lp, status: lp.status || "review", mastered: !!(pr && G.partMastered(pr)), pendingSelf: !!(pr && !pr.ai && pr.rubN && !pr.rub), lastTs: last.ts};
  };
  WB.qState = function (q) {
    var ps = q.parts.map(function (p) { return WB.partState(p.id, q.id); });
    return {tried: ps.some(function (x) { return x.tried; }), mastered: ps.every(function (x) { return x.mastered; }), parts: ps, nMastered: ps.filter(function (x) { return x.mastered; }).length};
  };
  WB.official = function () {
    var qs = OFF.qs.map(WB.qState), parts = 0, pm = 0;
    qs.forEach(function (s) { parts += s.parts.length; pm += s.nMastered; });
    return {qMastered: qs.filter(function (s) { return s.mastered; }).length, qTotal: qs.length, pMastered: pm, pTotal: parts, tried: qs.filter(function (s) { return s.tried; }).length, list: qs};
  };

  /* recent mistakes by tag/skill (real data only) */
  WB.weak = function () {
    var w = {}, since = now() - 21 * 864e5;
    st().att.forEach(function (a) {
      if (a.ts < since) return;
      var lv = WB.live(a);
      Object.keys(a.parts || {}).forEach(function (pid) {
        var pr = lv[pid] || a.parts[pid], q = BY[a.qid]; if (!q) return;
        var p = q.parts.filter(function (x) { return x.id === pid; })[0]; if (!p) return;
        var bad = pr.ai ? !pr.ai.full : pr.auto != null && pr.auto < 1, selfBad = !pr.ai && pr.rub && pr.rub.filter(Boolean).length < pr.rubN;
        (pr.tags || []).forEach(function (t) { w[t] = (w[t] || 0) + 1; });
        if (bad || selfBad) (p.skills || []).forEach(function (s) { w["skill:" + s] = (w["skill:" + s] || 0) + 1; });
        if (selfBad) { var tg = /conclusion|decision/.test((p.skills || []).join()) ? "conclusion" : /conditions/.test((p.skills || []).join()) ? "conditions" : /interp/.test((p.skills || []).join()) ? "interp" : null; if (tg) w[tg] = (w[tg] || 0) + 1; }
        if (pr.methodWrong && !(pr.ai && pr.ai.full)) w.method = (w.method || 0) + 1;
      });
    });
    return w;
  };
  WB.weakList = function () {
    var w = WB.weak();
    return Object.keys(w).filter(function (k) { return k.indexOf("skill:") < 0; }).map(function (k) { return {tag: k, n: w[k], name: WB.TAGS[k] || k}; }).sort(function (a, b) { return b.n - a.n; });
  };

  /* ---------------------------------------------------------------- selection (deterministic) */
  var ORDER = WB.TOPICS.map(function (t) { return t[0]; });
  WB.pick = function (mode, topic, exclude) {
    var w = st(), pool = mode === "adv" ? BANK.adv : BANK.practice.concat(mode === "weak" ? BANK.adv : []);
    if (mode === "topic" && topic) pool = pool.filter(function (q) { return q.topic === topic; });
    exclude = exclude || [];
    var recent = {}; w.att.forEach(function (a) { recent[a.qid] = Math.max(recent[a.qid] || 0, a.ts); });
    var weak = WB.weak(), t0 = now();
    var cand = pool.filter(function (q) { return exclude.indexOf(q.id) < 0 && !(recent[q.id] && t0 - recent[q.id] < 20 * 6e4); });
    if (!cand.length) cand = pool.filter(function (q) { return exclude.indexOf(q.id) < 0; });
    if (!cand.length) return null;
    function score(q) {
      var s = 0, qs = WB.qState(q);
      if (qs.mastered) s -= 50;
      if (!qs.tried) s += 20;
      var skills = []; q.parts.forEach(function (p) { skills = skills.concat(p.skills || []); });
      var wk = 0; skills.forEach(function (k) { wk += weak["skill:" + k] || 0; });
      s += (mode === "weak" ? 12 : 4) * Math.min(wk, 5);
      if (recent[q.id]) s -= Math.max(0, 15 - (t0 - recent[q.id]) / 864e5 * 3);
      // spread topics: favour topics you have practised least
      var tn = w.att.filter(function (a) { return BY[a.qid] && BY[a.qid].topic === q.topic; }).length;
      s -= Math.min(tn, 20) * 0.8;
      s -= ORDER.indexOf(q.topic) * 0.01;
      return s;
    }
    cand.sort(function (a, b) { return score(b) - score(a) || (a.id < b.id ? -1 : 1); });
    return cand[0];
  };
  /* a different question that practises the same skill (offered after a mistake) */
  WB.sameSkill = function (q, pid) {
    var p = q.parts.filter(function (x) { return x.id === pid; })[0], sk = (p && p.skills) || [];
    var pool = BANK.practice.concat(BANK.adv).filter(function (x) { return x.id !== q.id && x.parts.some(function (pp) { return (pp.skills || []).some(function (s) { return sk.indexOf(s) >= 0; }); }); });
    pool.sort(function (a, b) { var ta = WB.attemptsFor(a.id).length, tb = WB.attemptsFor(b.id).length; return ta - tb || (a.id < b.id ? -1 : 1); });
    return pool[0] || null;
  };

  /* ---------------------------------------------------------------- recording */
  WB.record = function (q, vals, graded, o) {
    var w = st(), seen = w.seen[q.id];
    // answers of one exam have fixed IDs: if two open devices submit the same exam, it is still one set of attempts
    var a = {id: o.exam ? "wa-" + o.exam + "-" + q.id : U.uid("wa"), qid: q.id, set: q.set, ts: now(), dev: F.S.deviceId, mode: o.mode || "learn", indep: !(seen && seen >= dayStart()) && !o.assisted,
      vals: JSON.parse(JSON.stringify(vals || {})), parts: {}, ink: o.ink || null, exam: o.exam || null, sess: o.sess || null, dur: o.dur || null};
    q.parts.forEach(function (p) {
      var g = graded[p.id];
      a.parts[p.id] = {auto: g.auto, st: g.st, rev: g.rev || undefined, tags: g.tags, rubN: (p.rubric || []).length, rub: null, methodWrong: g.fields.method && g.fields.method.st !== "ok" ? true : undefined};
    });
    if (o.exam) { var dup = w.att.filter(function (x) { return x.id === a.id; })[0]; if (dup) return dup; }
    w.att.push(a); save(); return a;
  };
  WB.setRubric = function (attId, pid, arr) {
    var a = st().att.filter(function (x) { return x.id === attId; })[0]; if (!a || !a.parts[pid]) return;
    a.parts[pid].rub = arr; a.parts[pid].rubTs = now(); save();
  };
  WB.markSeen = function (qid) { st().seen[qid] = now(); save(); };

  /* ---------------------------------------------------------------- readiness (real data, labelled by source) */
  WB.readiness = function () {
    var w = st(), att = w.att, nf = 0, nfok = 0, hyp = 0, hypok = 0, dec = 0, decok = 0, meth = 0, methok = 0, cond = 0, condok = 0, interp = 0, interpok = 0, conc = 0, concok = 0, ind = 0, indok = 0, adv = 0, advok = 0;
    att.slice(-200).forEach(function (a) {
      var q = BY[a.qid], lv = WB.live(a); if (!q) return;
      q.parts.forEach(function (p) {
        var pr = lv[p.id]; if (!pr) return;
        var vals = (a.vals || {})[p.id] || {};
        p.fields.forEach(function (f) {
          if (f.learnOnly || f.type === "written") return;
          var r = G.field(f, vals[f.k]); if (r.st === "skip" || r.st === "blank" || r.st === "review") return;
          var ok = r.st === "ok" || !!(pr.ai && pr.ai.full);
          if (f.type === "num") { nf++; if (ok) nfok++; }
          if (f.type === "hyp") { hyp++; if (ok) hypok++; }
          if (f.k === "dec") { dec++; if (ok) decok++; }
          if (f.k === "method") { meth++; if (ok) methok++; }
          if (f.k === "met" || f.k === "s" || f.k === "f") { cond++; if (ok) condok++; }
        });
        var sk = (p.skills || []).join(" ");
        if (pr.ai || pr.rub && pr.rubN) {
          var fr = pr.ai ? pr.ai.pts / pr.ai.max : pr.rub.filter(Boolean).length / pr.rubN;
          if (/conditions/.test(sk)) { cond++; condok += fr; }
          if (/ci-interp/.test(sk)) { interp++; interpok += fr; }
          if (/conclusion/.test(sk)) { conc++; concok += fr; }
        }
        if (a.set === "practice" || a.set === "adv") { ind++; if (a.indep && G.partMastered(pr)) indok++; }
        if (a.set === "adv") { adv++; if (G.partMastered(pr)) advok++; }
      });
    });
    function r(ok, n) { return n ? {v: ok / n, n: n} : {v: null, n: 0}; }
    var ex = w.exams.filter(function (e) { return e.done; }).slice(-5);
    return {official: WB.official(), num: r(nfok, nf), hyp: r(hypok, hyp), dec: r(decok, dec), method: r(methok, meth), cond: r(condok, cond), interp: r(interpok, interp), conc: r(concok, conc), indep: r(indok, ind), adv: r(advok, adv), exams: ex};
  };
})();

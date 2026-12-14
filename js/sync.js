/* F.Sync — full backups (progress + handwriting), import preview, safe merge, recoverable snapshots.
   Designed for using a laptop and an iPad separately, with no account and no server:
     1. Export a full backup on one device (JSON file: all progress + every handwritten page).
     2. Import it on the other: you see a PREVIEW first; a snapshot of this device is saved automatically;
        then the two are MERGED — nothing on this device is erased.
   Merge rules (no double counting, stable IDs):
   - Records with IDs (attempts, sessions, exams, handwritten answers, tasks…) → union by ID.
   - Records without IDs (old Statistics attempts, Gym log events) → union by (time + item + event).
   - Coding Gym per-exercise counters → the larger value (never the sum); yes/no flags → yes if either says yes.
   - Study time is stored per device and per day → each device's own time is kept once (max), totals recomputed.
   - Handwriting: union by page ID. Submitted (locked) pages are never replaced. If the same unlocked page differs,
     the newer one stays and the other is kept as a separate "conflict copy" — nothing is lost.
   - Preferences, settings, drafts and other single values → this device's value is kept; differences are listed
     in the preview, and you can choose the imported value for each one. */
(function () {
  var F = FHQ, U = F.u;
  var S = F.Sync = {};
  var FORMAT = "finalsHQ-full-backup";

  S.backup = function () {
    return F.DB.all("ink").catch(function () { return []; }).then(function (ink) {
      return {format: FORMAT, fv: 1, created: new Date().toISOString(), device: F.S.deviceId, dataVersion: F.S.v, state: JSON.parse(F.store.raw()), ink: ink};
    });
  };
  S.download = function () {
    return S.backup().then(function (b) {
      var txt = JSON.stringify(b), name = "finals-hq-full-backup-" + U.today() + ".json";
      var blob = new Blob([txt], {type: "application/json"});
      if (F.Ink && F.Ink.deliver) F.Ink.deliver(blob, name); else { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
      return {size: txt.length, ink: b.ink.length};
    });
  };

  /* -------------------------------------------------------- validation */
  S.parse = function (text) {
    var o; try { o = JSON.parse(text); } catch (e) { throw new Error("This file is not valid JSON (it may be damaged or not a Finals HQ backup)."); }
    var state = null, ink = [], kind;
    if (o && o.format === FORMAT) { state = o.state; ink = Array.isArray(o.ink) ? o.ink : []; kind = "full backup (progress + handwriting)"; }
    else if (o && o.kind === "coding-gym-progress" && o.gym) { state = {gym: o.gym}; kind = "Coding Gym progress only"; }
    else if (o && o.app === "Finals HQ" && o.data) { state = o.data; kind = "older backup (progress only, no handwriting)"; }
    else if (o && o.settings && o.tasks) { state = o; kind = "raw data (progress only)"; }
    if (!state || typeof state !== "object") throw new Error("This file is not a Finals HQ backup.");
    if (state.v && +state.v > F.S.v) throw new Error("This backup was made by a NEWER version of Finals HQ (data version " + state.v + "). Reload the app to update it first, then import again.");
    if (state.gym && (typeof state.gym !== "object" || (state.gym.ex && typeof state.gym.ex !== "object") || (state.gym.log && !Array.isArray(state.gym.log)))) throw new Error("The Coding Gym part of this backup is damaged.");
    ink = ink.filter(function (d) { return d && typeof d.id === "string" && Array.isArray(d.pages); });
    // bring older states up to the current shape (additively) without touching this device's data
    var device = o.device || state.deviceId || null; // read before migrating (migration would invent an id)
    if (state.settings && (+state.v || 1) < F.S.v) state = F.store.migrateCopy(state);
    return {state: state, ink: ink, kind: kind, device: device, created: o.created || o.exported || null};
  };

  /* -------------------------------------------------------- merge helpers */
  function J(x) { return JSON.stringify(x); }
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function keyOf(x) {
    if (x && typeof x === "object" && !Array.isArray(x)) {
      // Gym log events carry the EXERCISE id in "id" → identify them by event + time + exercise
      if (x.ev != null && x.ts != null) return "e:" + x.ev + "|" + x.ts + "|" + (x.id || "");
      if (x.id != null) return "id:" + x.id;
      if (x.qid != null && x.ts != null) return "q:" + x.qid + "|" + x.ts + "|" + (x.mode || "");
    }
    return "j:" + J(x);
  }
  function unionArr(a, b, rep, path) {
    a = Array.isArray(a) ? a : []; b = Array.isArray(b) ? b : [];
    var seen = {}, out = a.slice(), added = 0;
    a.forEach(function (x) { seen[keyOf(x)] = x; });
    b.forEach(function (x) {
      var k = keyOf(x);
      if (!(k in seen)) { out.push(clone(x)); seen[k] = x; added++; }
      else if (k.indexOf("id:") === 0 && J(seen[k]) !== J(x)) mergeSameId(out, seen[k], x, rep, path);
    });
    if (added) rep.added.push({path: path, n: added});
    return out;
  }
  // same ID on both sides with different content: merge field by field (recorded as auto-resolved)
  function mergeSameId(out, loc, rem, rep, path) {
    var i = out.indexOf(loc); if (i < 0) return;
    var m = clone(loc);
    Object.keys(rem).forEach(function (k) {
      var lv = m[k], rv = rem[k];
      if (lv === undefined) m[k] = clone(rv);
      else if (Array.isArray(lv) && Array.isArray(rv)) m[k] = unionArr(lv, rv, {added: [], conflicts: [], auto: []}, path);
      else if (typeof lv === "boolean" && typeof rv === "boolean") m[k] = lv || rv; // e.g. done / locked
      else if (typeof lv === "number" && typeof rv === "number" && /^(end|ts|updated|rubTs|lastTs)$/.test(k)) m[k] = Math.max(lv, rv);
      else if (lv && typeof lv === "object" && rv && typeof rv === "object" && !Array.isArray(lv)) { Object.keys(rv).forEach(function (kk) { if (lv[kk] === undefined || lv[kk] === null) lv[kk] = clone(rv[kk]); }); }
      else if (lv === null && rv != null) m[k] = clone(rv);
    });
    if (J(m) !== J(loc)) { out[i] = m; rep.auto.push(path + " " + (loc.id || "") + ": combined both versions"); }
  }
  function conflict(rep, path, lv, rv, apply) { rep.conflicts.push({path: path, local: lv, remote: rv, apply: apply}); }

  /* Coding Gym */
  function mergeGym(L, R, rep) {
    if (!R) return L; if (!L) { rep.added.push({path: "Coding Gym (all)", n: 1}); return clone(R); }
    var g = L;
    // per-exercise records: counters max, flags OR (never summed → no double counting)
    var ex = g.ex || (g.ex = {}), n = 0;
    var bumped = Object.keys(R.ex || {}).filter(function (id) { return ex[id] && J(ex[id]) !== J(R.ex[id]); }).length;
    if (bumped) rep.auto.push("Coding Gym exercise records combined (larger counters; solved if solved on either device): " + bumped);
    Object.keys(R.ex || {}).forEach(function (id) {
      var r = R.ex[id], l = ex[id];
      if (!l) { ex[id] = clone(r); n++; return; }
      ["tries", "fails", "runs", "lastTs", "lastIndepN"].forEach(function (k) { if (r[k] != null && (l[k] == null || r[k] > l[k])) l[k] = r[k]; });
      ["solved", "indep", "everSol", "assistedSolve"].forEach(function (k) { l[k] = !!(l[k] || r[k]); });
      if (r.firstTs && (!l.firstTs || r.firstTs < l.firstTs)) l.firstTs = r.firstTs;
      if (r.att && (!l.att || (r.att.start || 0) > (l.att.start || 0))) l.att = clone(r.att);
    });
    if (n) rep.added.push({path: "Coding Gym exercises", n: n});
    g.log = unionArr(g.log, R.log, rep, "Coding Gym activity log").sort(function (a, b) { return a.ts - b.ts; });
    if (g.log.length > 4000) g.log = g.log.slice(-4000);
    g.n = Math.max(g.n || 0, R.n || 0);
    ["fa", "trace", "paper", "pexams", "sessHist"].forEach(function (k) { g[k] = unionArr(g[k], R[k], rep, "Coding Gym " + k); });
    // exam simulations: "id" is the exam's name (pf1 …), not the attempt — identify an attempt by name + time, so two attempts at the same exam both stay
    var have = {}, nx = 0; g.exams = g.exams || []; g.exams.forEach(function (e) { have[F.Rec.gymExamKey(e)] = 1; });
    (R.exams || []).forEach(function (e) { var k = F.Rec.gymExamKey(e); if (!have[k]) { have[k] = 1; g.exams.push(clone(e)); nx++; } });
    if (nx) rep.added.push({path: "Coding Gym exam simulations", n: nx});
    // study time: per device, per day → max (the same device's time is never counted twice)
    var td = g.timeDev || (g.timeDev = {}), tdBefore = J(td);
    if (R.timeDev) Object.keys(R.timeDev).forEach(function (dev) { var m = td[dev] || (td[dev] = {}); Object.keys(R.timeDev[dev]).forEach(function (d) { m[d] = Math.max(m[d] || 0, R.timeDev[dev][d]); }); });
    else if (R.time) {
      // older backup without per-device time: we can't tell which device it came from, so per day we only add
      // what exceeds the time already recorded here (total = the larger of the two) — never double counted
      var od = "imported-older-backup", mm = td[od] || (td[od] = {});
      Object.keys(R.time).forEach(function (d) {
        var here = 0; Object.keys(td).forEach(function (dev) { if (dev !== od) here += td[dev][d] || 0; });
        mm[d] = Math.max(mm[d] || 0, Math.max(0, R.time[d] - here));
      });
    }
    if (J(td) !== tdBefore) rep.auto.push("Coding Gym study time: the other device's time added once per device and day (never double counted)");
    if (g.diag && !g.diag.done && R.diag && R.diag.done) { g.diag = clone(R.diag); rep.auto.push("Coding Gym diagnostic: taken from the import (not done here)"); }
    // drafts: keep local; add missing; differing → conflict
    g.drafts = g.drafts || {};
    Object.keys(R.drafts || {}).forEach(function (k) {
      if (g.drafts[k] == null) g.drafts[k] = R.drafts[k];
      else if (g.drafts[k] !== R.drafts[k]) conflict(rep, "Unfinished code: " + k, g.drafts[k], R.drafts[k], function (v) { g.drafts[k] = v; });
    });
    if (J(g.levels) !== J(R.levels)) conflict(rep, "Coding Gym levels", g.levels, R.levels, function (v) { g.levels = v; });
    if (!g.activePaper && R.activePaper && !R.activePaper.done) rep.auto.push("A paper final in progress on the other device was NOT imported as active (finish it there).");
    return g;
  }
  /* Statistics workbook */
  function mergeWB(L, R, rep) {
    if (!R) return L; if (!L) { rep.added.push({path: "Statistics workbook (all)", n: 1}); return clone(R); }
    ["att", "exams", "sessHist"].forEach(function (k) { L[k] = unionArr(L[k], R[k], rep, "Statistics " + k); });
    L.seen = L.seen || {}; Object.keys(R.seen || {}).forEach(function (q) { L.seen[q] = Math.max(L.seen[q] || 0, R.seen[q]); });
    L.drafts = L.drafts || {}; Object.keys(R.drafts || {}).forEach(function (k) { var l = L.drafts[k], r = R.drafts[k], empty = function (x) { return x == null || x === "" || (typeof x === "object" && !Object.keys(x).some(function (z) { return !empty(x[z]); })); };
      if (!l || empty(l.vals)) L.drafts[k] = clone(r); else if (r && !empty(r.vals) && J(l.vals) !== J(r.vals)) conflict(rep, "Unfinished answer: " + k, l.vals, r.vals, function (v) { L.drafts[k] = {vals: v, ts: r.ts}; }); });
    return L;
  }
  /* generic: everything else (planner tasks, older Statistics attempts, flashcards, notes, settings…) */
  var SKIP = {v: 1, deviceId: 1, gym: 1, wb: 1, migratedV3: 1, created: 1, activeExam: 1, timer: 1, ai: 1};
  function mergeGeneric(L, R, rep, path) {
    Object.keys(R).forEach(function (k) {
      if (!path && SKIP[k]) return;
      var p = (path ? path + "." : "") + k, lv = L[k], rv = R[k];
      if (lv === undefined) { L[k] = clone(rv); rep.added.push({path: p, n: 1}); return; }
      if (Array.isArray(lv) && Array.isArray(rv)) { L[k] = unionArr(lv, rv, rep, p); return; }
      if (lv && rv && typeof lv === "object" && typeof rv === "object" && !Array.isArray(lv) && !Array.isArray(rv)) { mergeGeneric(lv, rv, rep, p); return; }
      if (J(lv) !== J(rv)) {
        if (p === "mistakes" || /^mistakes\./.test(p)) return;
        conflict(rep, p, lv, rv, function (v) { L[k] = v; });
      }
    });
  }
  /* AI gradings: the newest import of a test wins as a whole (parts of two gradings are never mixed); the other one is kept in its history */
  function mergeAI(L, R, rep) {
    if (!R || typeof R !== "object") return L; if (!L || typeof L !== "object") { rep.added.push({path: "ai", n: 1}); return clone(R); }
    L.exports = L.exports || {}; L.grades = L.grades || {};
    Object.keys(R.exports || {}).forEach(function (k) { var l = L.exports[k], r = R.exports[k]; if (!l || (r.ts || 0) > (l.ts || 0)) L.exports[k] = clone(r); });
    Object.keys(R.grades || {}).forEach(function (k) {
      var l = L.grades[k], r = R.grades[k]; if (!l) { L.grades[k] = clone(r); rep.added.push({path: "ai.grades." + k, n: 1}); return; }
      if (J(l) === J(r)) return; var win = (r.ts || 0) > (l.ts || 0) ? clone(r) : l, lose = win === l ? r : l, seen = {}, prev = [];
      (l.prev || []).concat(r.prev || [], lose.ts !== win.ts ? [{ts: lose.ts, by: lose.by, q: lose.q, summary: lose.summary, topics: lose.topics}] : []).sort(function (a, b) { return a.ts - b.ts; }).forEach(function (x) { if (seen[x.ts] || x.ts === win.ts) return; seen[x.ts] = 1; prev.push(clone(x)); });
      win.prev = prev.slice(-5); L.grades[k] = win;
    });
    return L;
  }
  function mergeMistakes(L, R, rep) {
    if (!R || !L) return;
    Object.keys(R).forEach(function (q) { var l = L[q], r = R[q]; if (!l) { L[q] = clone(r); return; } if ((r.last || 0) > (l.last || 0)) L[q] = clone(r); });
  }

  /* -------------------------------------------------------- preview + apply */
  S.plan = function (parsed) {
    var local = JSON.parse(F.store.raw()), R = parsed.state, rep = {added: [], conflicts: [], auto: []};
    var M = local;
    mergeMistakes(M.mistakes, R.mistakes, rep);
    mergeGeneric(M, R, rep, "");
    M.gym = mergeGym(M.gym, R.gym, rep);
    M.wb = mergeWB(M.wb, R.wb, rep);
    if (M.ai || R.ai) M.ai = mergeAI(M.ai, R.ai, rep);
    if (M.gym && M.gym.timeDev) { var t = {}; Object.keys(M.gym.timeDev).forEach(function (d) { var m = M.gym.timeDev[d]; Object.keys(m).forEach(function (day) { t[day] = (t[day] || 0) + m[day]; }); }); M.gym.time = t; }
    return {merged: M, rep: rep, inkPlan: null};
  };
  S.inkPlan = function (parsed) {
    return F.DB.all("ink").catch(function () { return []; }).then(function (local) {
      var byId = {}; local.forEach(function (d) { byId[d.id] = d; });
      var add = [], same = 0, keep = 0, copies = [];
      parsed.ink.forEach(function (d) {
        var l = byId[d.id];
        if (!l) { add.push(d); return; }
        if (J(l.pages) === J(d.pages)) { same++; return; }
        if (l.locked) { keep++; if (!d.locked) return; copies.push(Object.assign(clone(d), {id: d.id + ":conflict-" + (parsed.device || "import") , conflictOf: d.id})); return; }
        // unlocked page edited on both devices: newer stays, the other is kept as a conflict copy
        var newer = (d.updated || 0) > (l.updated || 0) ? d : l, older = newer === d ? l : d;
        if (newer === d) add.push(d);
        copies.push(Object.assign(clone(older), {id: older.id + ":conflict-" + (older === d ? (parsed.device || "import") : (F.S.deviceId || "this")), conflictOf: older.id, locked: false}));
      });
      return {add: add, same: same, keptLocked: keep, copies: copies};
    });
  };
  S.apply = function (parsed, plan, inkPlan, choices) {
    var why = "Before importing a backup" + (parsed.device ? " from device " + parsed.device : "") + " (" + new Date().toLocaleString() + ")";
    return F.DB.snapshot(why, F.store.raw(), true).then(function () {
      (choices || []).forEach(function (i) { var c = plan.rep.conflicts[i]; if (c) c.apply(clone(c.remote)); });
      var docs = inkPlan.add.concat(inkPlan.copies);
      return (docs.length ? F.DB.putMany("ink", docs) : Promise.resolve()).then(function () {
        F.store.replace(plan.merged);
        return {inkAdded: inkPlan.add.length, copies: inkPlan.copies.length};
      });
    });
  };
  /* restore a snapshot (a snapshot of the current state is taken first, so this is reversible too) */
  S.restore = function (snapId) {
    return F.DB.get("snap", snapId).then(function (s) {
      if (!s) throw new Error("Snapshot not found.");
      return F.DB.snapshot("Before restoring the snapshot from " + new Date(s.ts).toLocaleString(), F.store.raw(), true).then(function () {
        var st = JSON.parse(s.state);
        if ((+st.v || 1) < F.S.v) st = F.store.migrateCopy(st);
        return (s.ink && s.ink.length ? F.DB.putMany("ink", s.ink) : Promise.resolve()).then(function () { F.store.replace(st); });
      });
    });
  };
})();

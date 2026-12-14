/* F.Rec — splits the saved state (F.S) into small records with stable keys, and merges two versions of a record.
   Used by cloud sync (js/cloud.js). Pure data code: no network, no page access, so every rule can be tested in Node.

   Why records: devices exchange single records, never a whole snapshot, so an empty device can't overwrite a full one.

   A merge always looks at three versions: B = the version both sides last agreed on (may be missing),
   L = this device, R = the cloud.
   - only one side changed      → that side
   - attempts, logs, results    → union by stable ID, never deleted by a merge, counters = the larger value (never a sum)
   - the same typed text / code changed on both sides → the newer stays, the other is kept in S.conflicts
   - edit against delete        → the edit wins
   Totals (study time, number of tries, mistake counts) are recomputed from the merged history in R.finish(). */
(function () {
  var F = FHQ, R = F.Rec = {};
  function own(o, k) { return o != null && Object.prototype.hasOwnProperty.call(o, k); }
  function isObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
  function clone(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
  /* JSON with sorted keys: the same content always gives the same string. "" = missing */
  function canon(v) {
    if (v === undefined) return ""; if (v === null || typeof v !== "object") { var s = JSON.stringify(v); return s === undefined ? "null" : s; }
    if (Array.isArray(v)) return "[" + v.map(function (x) { return x === undefined ? "null" : canon(x); }).join(",") + "]";
    return "{" + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined && typeof v[k] !== "function"; }).map(function (k) { return JSON.stringify(k) + ":" + canon(v[k]); }).join(",") + "}";
  }
  function eq(a, b) { return a === b || canon(a) === canon(b); }
  function hash(str) { // cyrb53
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (var i = 0, c; i < str.length; i++) { c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  R.canon = canon; R.eq = eq; R.hash = hash; R.clone = clone;

  /* replace the content of an object / array without replacing the object itself: open pages keep working on live data */
  function patch(t, v) {
    if (Array.isArray(t)) {
      var old = {}; t.forEach(function (x) { if (isObj(x) && x.id != null) old[x.id] = x; });
      var next = v.map(function (x) { return isObj(x) && x.id != null && old[x.id] ? patch(old[x.id], x) : clone(x); });
      t.length = 0; next.forEach(function (x) { t.push(x); }); return t;
    }
    Object.keys(t).forEach(function (k) { if (!own(v, k)) delete t[k]; });
    Object.keys(v).forEach(function (k) {
      var a = t[k], b = v[k];
      if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) patch(a, b); else t[k] = clone(b);
    });
    return t;
  }
  R.patch = patch;

  /* ---------------------------------------------------------------- merge helpers */
  function blank(x) { return x === undefined || x === null || x === "" || (Array.isArray(x) ? !x.length : isObj(x) && !Object.keys(x).some(function (k) { return !blank(x[k]); })); }
  function tsOf(x) { return isObj(x) ? +(x.ts || x.updated || x.lastTs || x.last || 0) : 0; }
  var MAXNUM = /^(end|ts|updated|rubTs|lastTs|doneAt|lockedAt|actual|tries|fails|runs|count|lapses|extended|selfTs)$/;
  function hasIds(a) { return a.length && a.every(function (x) { return isObj(x) && x.id != null; }); }
  /* field-by-field three-way merge. conf collects places where both sides typed something different */
  function deep3(b, l, r, pr, conf, path) {
    if (eq(l, r) || eq(b, r) && l !== undefined) return l; if (eq(b, l) && r !== undefined) return r;
    if (l === undefined || r === undefined) { // removed on one side: an unchanged value may go, a changed one stays
      var s = l === undefined ? r : l; return b !== undefined && eq(b, s) ? undefined : s;
    }
    if (isObj(l) && isObj(r)) {
      var out = {}, bb = isObj(b) ? b : {};
      Object.keys(l).concat(Object.keys(r).filter(function (k) { return !own(l, k); })).forEach(function (k) {
        var v = deep3(bb[k], l[k], r[k], pr, conf, (path ? path + "." : "") + k); if (v !== undefined) out[k] = v;
      });
      return out;
    }
    if (Array.isArray(l) && Array.isArray(r) && (hasIds(l) || hasIds(r)) && (hasIds(l) || !l.length) && (hasIds(r) || !r.length)) return union(b, l, r, function (x) { return x.id; }, pr, conf, path);
    var key = (path || "").split(".").pop();
    if (typeof l === "number" && typeof r === "number" && MAXNUM.test(key)) return Math.max(l, r);
    if (typeof l === "boolean" && typeof r === "boolean") return true; // both changed or no common version: progress wins (done, locked, mastered)
    if (blank(l)) return r; if (blank(r)) return l;
    conf.push({path: path || "", l: l, r: r}); return pr ? r : l;
  }
  R.deep3 = deep3;
  function index(a, kf) { var m = {}; (Array.isArray(a) ? a : []).forEach(function (x) { m[kf(x)] = x; }); return m; }
  /* union by key; nothing is dropped */
  function union(b, l, r, kf, pr, conf, path) {
    l = Array.isArray(l) ? l : []; r = Array.isArray(r) ? r : []; var bi = index(b, kf), ri = index(r, kf), seen = {}, out = [];
    l.forEach(function (x) { var k = kf(x); if (seen[k]) return; seen[k] = 1; out.push(own(ri, k) ? deep3(bi[k], x, ri[k], pr, conf || [], path) : x); });
    r.forEach(function (x) { var k = kf(x); if (!seen[k]) { seen[k] = 1; out.push(x); } });
    return out;
  }
  /* set merge with deletions (lists whose items have no ID: the content is the identity) */
  function set3(b, l, r, kf) {
    var bi = index(b, kf), li = index(l, kf), ri = index(r, kf), out = [];
    (l || []).forEach(function (x) { var k = kf(x); if (own(ri, k) || !own(bi, k)) out.push(x); });
    (r || []).forEach(function (x) { var k = kf(x); if (!own(li, k) && !own(bi, k)) out.push(x); });
    return out;
  }
  function maxMap(l, r) { var o = {}; [l, r].forEach(function (m) { Object.keys(m || {}).forEach(function (k) { o[k] = Math.max(o[k] || 0, m[k] || 0); }); }); return o; }
  function minDef(a, b) { return a == null ? b : b == null ? a : Math.min(a, b); }

  /* ---------------------------------------------------------------- record kinds */
  var KINDS = {}, ORDER = [];
  /* o: each(S, emit(rest, value)), put(S, rest, value|undefined), merge(b,l,r,c) (default: deep3), keep (never deleted by a merge), label(rest, S) */
  function kind(p, o) { o.p = p; KINDS[p] = o; ORDER.push(o); }
  function gy(S) { return isObj(S.gym) ? S.gym : null; }
  function wb(S) { return isObj(S.wb) ? S.wb : null; }
  function root(S) { return S; }
  function listKind(p, box, name, kf, o) {
    o = o || {};
    kind(p, Object.assign({
      each: function (S, emit) { var b = box(S); ((b && b[name]) || []).forEach(function (x) { if (x) emit(kf(x), x); }); },
      put: function (S, rest, v) {
        var b = box(S); if (!b) return; var a = Array.isArray(b[name]) ? b[name] : (b[name] = []), i = -1;
        a.some(function (x, k) { if (x && String(kf(x)) === rest) { i = k; return true; } });
        if (v === undefined) { if (i >= 0) a.splice(i, 1); } else if (i >= 0) patch(a[i], v); else a.push(clone(v));
      }
    }, o));
  }
  /* long append-only lists: one record per (UTC) day */
  function bucketKind(p, box, name, kf, o) {
    function day(x) { return new Date(+x.ts || 0).toISOString().slice(0, 10); }
    kind(p, Object.assign({keep: true, grow: true,
      each: function (S, emit) { var b = box(S), m = {}; ((b && b[name]) || []).forEach(function (x) { if (!x) return; var d = day(x); (m[d] = m[d] || []).push(x); }); Object.keys(m).forEach(function (d) { emit(d, m[d]); }); },
      put: function (S, rest, v) { var b = box(S); if (!b || !v) return; var a = Array.isArray(b[name]) ? b[name] : (b[name] = []), have = {}; a.forEach(function (x, i) { have[kf(x)] = i; }); v.forEach(function (x) { var k = kf(x); if (!own(have, k)) { have[k] = a.length; a.push(clone(x)); } else if (!eq(a[have[k]], x)) patch(a[have[k]], x); }); },
      merge: function (b, l, r, c) { return union(b, l, r, kf, c.pr, []); }
    }, o || {}));
  }
  function mapKind(p, box, name, o) {
    o = o || {};
    kind(p, Object.assign({
      each: function (S, emit) { var b = box(S), m = (b && b[name]) || {}; Object.keys(m).forEach(function (k) { if (m[k] !== undefined && !(o.skip && o.skip[k])) emit(k, m[k]); }); },
      put: function (S, rest, v) { var b = box(S); if (!b) return; var m = isObj(b[name]) ? b[name] : (b[name] = {}); if (v === undefined) delete m[rest]; else if (isObj(m[rest]) && isObj(v)) patch(m[rest], v); else m[rest] = clone(v); }
    }, o));
  }
  function single(k, get, set, o) { kind(k, Object.assign({one: true, each: function (S, emit) { var v = get(S); if (v !== undefined) emit("", v); }, put: function (S, rest, v) { set(S, v === undefined ? null : v); }}, o || {})); }
  function idOf(x) { return x.id; }
  R.attemptKey = function (a) { return a.qid + "|" + (a.ses ? "s:" + a.ses : a.ts + "|" + (a.mode || "")); };
  R.logKey = function (e) { return (e.ev || "") + "|" + (e.x || e.ts) + "|" + (e.id || ""); };
  R.gymExamKey = function (e) { return (e.id || "exam") + "|" + (e.start ? "s" + e.start : "t" + e.ts); };

  /* a test that was submitted on one device wins over the still-open copy; answers typed later on the other are kept as a conflict copy */
  function mergeTest(b, l, r, c) {
    var dl = !!(l.done || l.submitted), dr = !!(r.done || r.submitted), f = own(l, "resp") || own(r, "resp") ? "resp" : "answers";
    if (dl !== dr) {
      var D = dl ? l : r, O = dl ? r : l, od = O[f] || {}, dd = D[f] || {}, bd = (b && b[f]) || {}, lost = {};
      Object.keys(od).forEach(function (q) { if (!blank(od[q]) && !eq(od[q], dd[q]) && !eq(od[q], bd[q])) lost[q] = od[q]; });
      if (Object.keys(lost).length) c.conflict({after: "submitted"}, lost);
      return Object.assign({}, D, {touched: D.touched || O.touched ? maxMap(D.touched, O.touched) : undefined});
    }
    var out = deep3(b, l, r, c.pr, [], ""), la = l[f] || {}, ra = r[f] || {}, ba = (b && b[f]) || {}, A = {};
    Object.keys(la).concat(Object.keys(ra).filter(function (q) { return !own(la, q); })).forEach(function (q) {
      var conf = [], pr = (r.touched || {})[q] && (l.touched || {})[q] ? r.touched[q] > l.touched[q] : c.pr, v = deep3(ba[q], la[q], ra[q], pr, conf, "");
      if (v !== undefined) A[q] = v; if (conf.length) c.conflict({q: q, v: v}, pr ? la[q] : ra[q]);
    });
    if (l[f] || r[f]) out[f] = A; if (l.touched || r.touched) out.touched = maxMap(l.touched, r.touched); return out;
  }
  /* finite practice sessions: same session → questions done on either device; two different ones → the newer stays open, the older goes to the history */
  function mergeSess(b, l, r, c, hist) {
    if (!l || !r) return l || r;
    if (l.id !== r.id) { var w = (r.start || 0) > (l.start || 0) ? r : l, o = w === r ? l : r; if (!o.end || hist) c.extra(hist, Object.assign({}, clone(o), {end: o.end || o.start})); return w; }
    var m = deep3(b, l, r, c.pr, [], "");
    ["done", "skipped"].forEach(function (k) { if (Array.isArray(l[k]) || Array.isArray(r[k])) { m[k] = (l[k] || []).slice(); (r[k] || []).forEach(function (x) { if (m[k].indexOf(x) < 0) m[k].push(x); }); } });
    if (Array.isArray(m.done) && m.cur && m.done.indexOf(m.cur) >= 0) m.cur = null; return m;
  }
  function typed(label) { // typed text: newer stays, the other is kept
    return {label: label, merge: function (b, l, r, c) { var conf = [], v = deep3(b, l, r, c.pr, conf, ""); if (conf.length) c.conflict(v, c.pr ? l : r); return v; }};
  }
  function newer(b, l, r, c) { return c.pr ? r : l; }

  /* ---- planner, quizzes, flashcards ---- */
  bucketKind("at", root, "attempts", R.attemptKey);
  listKind("eh", root, "examHistory", idOf, {keep: true, merge: mergeTest, label: function () { return "Quiz result"; }});
  listKind("se", root, "sessions", idOf, {keep: true});
  listKind("tk", root, "tasks", idOf);
  listKind("dl", root, "deadlines", idOf);
  listKind("cc", root, "customCards", idOf);
  ["commitments", "protected"].forEach(function (n) { single("ls-" + n, function (S) { return S[n]; }, function (S, v) { if (Array.isArray(v)) patch(S[n] || (S[n] = []), v); }, {merge: function (b, l, r) { return set3(b, l, r, canon); }}); });
  mapKind("mi", root, "mistakes", {keep: true, merge: function (b, l, r) {
    var w = (r.last || 0) > (l.last || 0) ? r : l, o = w === r ? l : r, m = clone(w), same = l.last === r.last, d = m.last ? new Date(m.last) : null, day = d ? d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) : "";
    m.count = Math.max(l.count || 0, r.count || 0); m.first = minDef(l.first, r.first);
    m.okDays = (m.okDays || []).slice(); (o.okDays || []).forEach(function (x) { if ((same || x > day) && m.okDays.indexOf(x) < 0) m.okDays.push(x); }); m.okDays.sort();
    if (same) { (o.reviews || []).forEach(function (x, i) { if (x.done && m.reviews && m.reviews[i]) { m.reviews[i].done = true; m.reviews[i].ok = x.ok; } }); if (l.mastered || r.mastered) { m.mastered = true; m.masteredAt = minDef(l.masteredAt, r.masteredAt); } }
    return m;
  }});
  mapKind("ca", root, "cards", {keep: true, merge: function (b, l, r) { var m = clone((r.last || 0) > (l.last || 0) ? r : l); m.firstSeen = minDef(l.firstSeen, r.firstSeen); m.lapses = Math.max(l.lapses || 0, r.lapses || 0); return m; }});
  mapKind("st", root, "starred", {merge: newer});
  mapKind("no", root, "notes", typed(function (k) { return "Note: " + k; }));
  var DEV = R.DEVICE_SETTINGS = {theme: 1, themeV2: 1, sidebar: 1, sound: 1, ink: 1}, GDEV = R.DEVICE_GYM_SETTINGS = {font: 1, refW: 1, refOpen: 1, refTab: 1};
  mapKind("pf", root, "settings", {skip: DEV, merge: newer});
  single("now-last", function (S) { return S.last; }, function (S, v) { S.last = v; }, {merge: function (b, l, r) { return (tsOf(r) > tsOf(l) ? r : l) || null; }});
  single("now-timer", function (S) { return S.timer; }, function (S, v) { if (S.timer && v) patch(S.timer, v); else S.timer = clone(v); }, {merge: function (b, l, r, c) { if (!l || !r) return b && (l || r) && eq((l || r).startedAt, b.startedAt) ? null : l || r; return l.startedAt === r.startedAt ? (l.done ? l : r.done ? r : newer(b, l, r, c)) : (r.startedAt || 0) > (l.startedAt || 0) ? r : l; }});
  function testSlot(k, get, set, start, label) {
    single(k, get, set, {label: label, merge: function (b, l, r, c) {
      if (!l || !r) { var x = l || r; return b && x && b.id === x.id && start(b) === start(x) ? null : x; } // finished / discarded on one side
      if (l.id === r.id && start(l) === start(r)) return mergeTest(b, l, r, c);
      var w = start(r) > start(l) ? r : l; c.conflict(w, w === r ? l : r); return w;
    }});
  }
  function slotSet(o, k, v) { if (isObj(o[k]) && isObj(v) && o[k].id === v.id) patch(o[k], v); else o[k] = clone(v); }
  testSlot("now-quiz", function (S) { return S.activeExam; }, function (S, v) { slotSet(S, "activeExam", v); }, function (e) { return e.startedAt || 0; }, function () { return "Unfinished quiz"; });

  /* ---- AI exports and gradings: the newest grading of a test wins as a whole; the other goes to its history ---- */
  function aiBox(S) { return isObj(S.ai) ? S.ai : (S.ai = {v: 1, exports: {}, grades: {}}); }
  mapKind("ax", function (S) { return S.ai; }, "exports", {merge: function (b, l, r) { return tsOf(r) > tsOf(l) ? r : l; }});
  mapKind("ag", function (S) { return S.ai; }, "grades", {merge: function (b, l, r) {
    var win = clone(tsOf(r) > tsOf(l) ? r : l), o = tsOf(r) > tsOf(l) ? l : r, seen = {}, prev = [];
    (l.prev || []).concat(r.prev || [], o.ts !== win.ts ? [{ts: o.ts, by: o.by, q: o.q, summary: o.summary, topics: o.topics}] : []).sort(function (a, c) { return a.ts - c.ts; }).forEach(function (x) { if (seen[x.ts] || x.ts === win.ts) return; seen[x.ts] = 1; prev.push(x); });
    if (prev.length) win.prev = prev.slice(-5); return win;
  }});
  ["ax", "ag"].forEach(function (p) { var put = KINDS[p].put; KINDS[p].put = function (S, k, v) { var a = aiBox(S); if (!a.exports) a.exports = {}; if (!a.grades) a.grades = {}; put(S, k, v); }; });

  /* ---- Statistics workbook ---- */
  function mergeAtt(b, l, r, c) {
    var conf = [], m = deep3(b, l, r, c.pr, conf, ""); if (!isObj(l.parts) || !isObj(r.parts)) return m;
    Object.keys(m.parts || {}).forEach(function (p) { var x = l.parts[p], y = r.parts[p]; if (!x || !y) return; var w = (y.rubTs || 0) > (x.rubTs || 0) ? y : x; m.parts[p].rub = clone(w.rub || x.rub || y.rub || null); });
    return m;
  }
  listKind("wa", wb, "att", idOf, {keep: true, merge: mergeAtt});
  listKind("wx", wb, "exams", idOf, {keep: true, merge: mergeTest, label: function () { return "Mock final answers"; }});
  listKind("wh", wb, "sessHist", idOf, {keep: true, merge: function (b, l, r, c) { return mergeSess(b, l, r, c, null); }});
  mapKind("wd", wb, "drafts", {label: function (k) { return "Unfinished answer: " + k.replace(/^\w+:/, ""); }, merge: function (b, l, r, c) {
    var pr = tsOf(l) && tsOf(r) ? tsOf(r) > tsOf(l) : c.pr, conf = [], v = {ts: Math.max(tsOf(l), tsOf(r)) || undefined, vals: deep3((b || {}).vals, l.vals || {}, r.vals || {}, pr, conf, "")};
    if (conf.length) c.conflict(v, pr ? l : r); return v;
  }});
  single("wv", function (S) { var w = wb(S); return w ? w.seen || {} : undefined; }, function (S, v) { var w = wb(S); if (w) w.seen = v || {}; }, {keep: true, merge: function (b, l, r) { return maxMap(l, r); }});
  mapKind("ws", wb, "settings", {merge: newer});
  single("now-wbs", function (S) { var w = wb(S); return w ? w.sess || null : undefined; }, function (S, v) { var w = wb(S); if (w) slotSet(w, "sess", v); }, {merge: function (b, l, r, c) { if (b && (!l || !r) && (l || r).id === b.id) return null; return mergeSess(b, l, r, c, "wh"); }});
  single("now-wbx", function (S) { var w = wb(S); return w ? (w.active && !w.active.done ? {id: w.active.id} : null) : undefined; }, function (S, v) { var w = wb(S); if (w) w.activeId = v ? v.id : null; }, {merge: function (b, l, r, c) { if (!l || !r) { var x = l || r; return b && x && b.id === x.id ? null : x; } return c.pr ? r : l; }});

  /* ---- Coding Gym ---- */
  bucketKind("gl", gy, "log", R.logKey, {trimmed: true});
  mapKind("ge", gy, "ex", {keep: true, merge: function (b, l, r) {
    var m = Object.assign({}, clone(r), clone(l));
    ["tries", "fails", "runs", "lastTs"].forEach(function (k) { m[k] = Math.max(l[k] || 0, r[k] || 0); });
    ["solved", "indep", "everSol", "assistedSolve"].forEach(function (k) { m[k] = !!(l[k] || r[k]); });
    m.lastIndepN = l.lastIndepN == null ? (r.lastIndepN == null ? null : r.lastIndepN) : Math.max(l.lastIndepN, r.lastIndepN == null ? 0 : r.lastIndepN); m.firstTs = minDef(l.firstTs, r.firstTs);
    var x = l.att, y = r.att; // the running attempt: the one started last; the same one → most help used (a hint seen anywhere counts as help)
    m.att = !x || !y ? clone(x || y || null) : x.start !== y.start ? clone(y.start > x.start ? y : x) : {hints: Math.max(x.hints || 0, y.hints || 0), sol: !!(x.sol || y.sol), fails: Math.max(x.fails || 0, y.fails || 0), start: x.start, done: !!(x.done || y.done)};
    return m;
  }});
  kind("gv", {
    each: function (S, emit) { var g = gy(S); if (g) Object.keys(g.levels || {}).forEach(function (t) { emit(t, {lv: g.levels[t], man: !!(g.manual || {})[t], sl: (g.sinceLevel || {})[t] || {indep: [], struggles: 0}}); }); },
    put: function (S, t, v) { var g = gy(S); if (!g || !v) return; g.levels[t] = v.lv; if (v.man) g.manual[t] = true; else delete g.manual[t]; g.sinceLevel[t] = clone(v.sl); }, keep: true,
    merge: function (b, l, r, c) {
      if (l.man !== r.man) return l.man ? l : r; if (l.man && l.lv !== r.lv) return c.pr ? r : l; if (l.lv !== r.lv) return r.lv > l.lv ? r : l;
      var ind = ((l.sl || {}).indep || []).slice(); ((r.sl || {}).indep || []).forEach(function (x) { if (ind.indexOf(x) < 0) ind.push(x); }); return {lv: l.lv, man: l.man, sl: {indep: ind, struggles: Math.max((l.sl || {}).struggles || 0, (r.sl || {}).struggles || 0)}};
    }
  });
  single("gq", function (S) { var g = gy(S); return g ? g.queue || [] : undefined; }, function (S, v) { var g = gy(S); if (g) g.queue = v || []; }, {merge: function (b, l, r) { return set3(b, l, r, function (q) { return q.id + "|" + q.why; }); }});
  single("gn", function (S) { var g = gy(S); return g ? {n: g.n || 0, served: g.served || []} : undefined; }, function (S, v) { var g = gy(S); if (g && v) { g.n = v.n; g.served = v.served; } }, {keep: true, merge: function (b, l, r) { return r.n > l.n ? r : l; }});
  single("gd", function (S) { var g = gy(S); return g ? g.diag || {done: false, res: {}} : undefined; }, function (S, v) { var g = gy(S); if (g && v) g.diag = v; }, {keep: true, merge: function (b, l, r, c) { return {done: !!(l.done || r.done), res: Object.assign({}, c.pr ? l.res : r.res, c.pr ? r.res : l.res)}; }});
  mapKind("gw", gy, "drafts", typed(function (k) { return "Unfinished code: " + k; }));
  mapKind("gt", gy, "timeDev", {keep: true, merge: function (b, l, r) { return maxMap(l, r); }});
  mapKind("gs", gy, "settings", {skip: GDEV, merge: newer});
  listKind("gf", gy, "fa", idOf, {keep: true});
  listKind("gr", gy, "trace", idOf, {keep: true});
  listKind("gp", gy, "paper", idOf, {keep: true, merge: function (b, l, r, c) {
    var m = deep3(b, l, r, c.pr, [], ""); if (l.tr || r.tr) m.tr = union((b || {}).tr, l.tr, r.tr, function (t) { return t.ts; }, c.pr, []).sort(function (a, z) { return a.ts - z.ts; });
    m.rub = clone(((r.rubTs || 0) > (l.rubTs || 0) ? r.rub : l.rub) || l.rub || r.rub || null); return m;
  }});
  listKind("gx", gy, "pexams", idOf, {keep: true, merge: mergeTest});
  listKind("gh", gy, "sessHist", idOf, {keep: true, merge: function (b, l, r, c) { return mergeSess(b, l, r, c, null); }});
  listKind("gz", gy, "exams", R.gymExamKey, {keep: true});
  kind("now-gs", {
    each: function (S, emit) { var g = gy(S), m = g && isObj(g.sess) ? g.sess : {}; Object.keys(m).forEach(function (k) { if (m[k]) emit(k, m[k]); }); },
    put: function (S, k, v) { var g = gy(S); if (!g) return; if (!isObj(g.sess)) g.sess = {}; if (v === undefined) delete g.sess[k]; else slotSet(g.sess, k, v); },
    merge: function (b, l, r, c) { return mergeSess(b, l, r, c, "gh"); }
  });
  testSlot("now-gx", function (S) { var g = gy(S); return g ? g.activeExam || null : undefined; }, function (S, v) { var g = gy(S); if (g) slotSet(g, "activeExam", v); }, function (e) { return e.start || 0; }, function () { return "Exam simulation answers"; });
  single("now-gp", function (S) { var g = gy(S); return g ? (g.activePaper && !g.activePaper.done ? {id: g.activePaper.id} : null) : undefined; }, function (S, v) { var g = gy(S); if (g) g.activePaperId = v ? v.id : null; }, {merge: KINDS["now-wbx"].merge});
  single("now-gc", function (S) { var g = gy(S); return g ? {cur: g.cur || null, mode: g.curMode || null, topic: g.curTopic || null, focus: g.focus || null} : undefined; }, function (S, v) { var g = gy(S); if (g && v) { g.cur = v.cur; g.curMode = v.mode || undefined; g.curTopic = v.topic || undefined; g.focus = v.focus; } }, {keep: true, merge: newer});

  /* ---- kept conflict copies ---- */
  mapKind("cf", root, "conflicts", {keep: true, merge: function (b, l, r) { return l.done ? l : r; }});

  /* ---- everything else: nothing is left out silently ---- */
  var LOCAL = R.LOCAL = {v: 1, deviceId: 1, created: 1, migratedV3: 1};
  var TOP = {settings: 1, deadlines: 1, commitments: 1, protected: 1, tasks: 1, attempts: 1, examHistory: 1, activeExam: 1, mistakes: 1, cards: 1, customCards: 1, sessions: 1, timer: 1, gym: 1, wb: 1, starred: 1, notes: 1, ai: 1, last: 1, conflicts: 1};
  var GTOP = {v: 1, created: 1, time: 1, n: 1, levels: 1, manual: 1, sinceLevel: 1, ex: 1, log: 1, queue: 1, served: 1, drafts: 1, diag: 1, exams: 1, activeExam: 1, focus: 1, cur: 1, curMode: 1, curTopic: 1, nextWhy: 1, settings: 1, timeDev: 1, fa: 1, trace: 1, paper: 1, pexams: 1, activePaper: 1, activePaperId: 1, sess: 1, sessHist: 1};
  var WTOP = {v: 1, att: 1, drafts: 1, seen: 1, sess: 1, sessHist: 1, exams: 1, active: 1, activeId: 1, settings: 1};
  function rest(p, box, skip) { kind(p, {each: function (S, emit) { var b = box(S); if (b) Object.keys(b).forEach(function (k) { if (!skip[k] && b[k] !== undefined) emit(k, b[k]); }); }, put: function (S, k, v) { var b = box(S); if (!b || skip[k]) return; if (v === undefined) delete b[k]; else if (b[k] && v && typeof b[k] === "object" && typeof v === "object" && Array.isArray(b[k]) === Array.isArray(v)) patch(b[k], v); else b[k] = clone(v); }}); }
  rest("x", root, Object.assign({}, LOCAL, TOP)); rest("xg", gy, GTOP); rest("xw", wb, WTOP);

  /* ---------------------------------------------------------------- public API */
  function parse(k) { if (KINDS[k] && KINDS[k].one) return {o: KINDS[k], rest: ""}; var i = k.indexOf("/"); return i < 0 ? null : {o: KINDS[k.slice(0, i)], rest: k.slice(i + 1)}; }
  R.known = function (k) { var p = parse(k); return !!(p && p.o); };
  R.split = function (S) {
    var out = {}; ORDER.forEach(function (o) { o.each(S, function (rest, v) { out[o.one ? o.p : o.p + "/" + rest] = v; }); }); return out;
  };
  R.get = function (S, k) { var p = parse(k), v; if (!p || !p.o) return undefined; p.o.each(S, function (rest, x) { if (p.o.one || String(rest) === p.rest) v = x; }); return v; };
  R.put = function (S, k, v) { var p = parse(k); if (p && p.o) p.o.put(S, p.rest, v); };
  R.label = function (k) { var p = parse(k); return p && p.o && p.o.label ? p.o.label(p.rest) : "Saved data (" + k + ")"; };
  R.keeps = function (k) { var p = parse(k); return !!(p && p.o && p.o.keep); };
  /* one record. c = {pr: true if the cloud version is newer, conflict(k, kept, other), extra(key, value)} → merged value, undefined = deleted */
  R.merge = function (k, b, l, r, c) {
    var p = parse(k); if (!p || !p.o) return l === undefined ? r : l; var o = p.o;
    if (eq(l, r)) return l;
    if (l === undefined) return b !== undefined && eq(b, r) && !o.keep ? undefined : r;                          // deleted here, unchanged there → deleted
    if (r === undefined) return b !== undefined && eq(b, l) && !o.keep ? undefined : l;                          // deleted there, unchanged here → deleted
    if (!o.grow) { if (eq(b, r)) return l; if (eq(b, l)) return r; }
    var cc = {pr: !!c.pr, conflict: function (kept, other) { if (c.conflict) c.conflict(k, kept, other); }, extra: function (hist, v) { if (hist && c.extra) c.extra(hist + "/" + v.id, v); }};
    var m = (o.merge || function (b, l, r, c2) { return deep3(b, l, r, c2.pr, [], ""); })(b, l, r, cc);
    return clone(m);
  };
  /* what this device has to send: undefined result = nothing to send. A record that must never disappear is restored instead of deleted */
  R.outgoing = function (k, b, l) {
    var p = parse(k); if (eq(b, l)) return {same: true};
    if (p && p.o && p.o.keep && l === undefined) return {same: true, heal: !p.o.trimmed};
    if (p && p.o && p.o.grow && b !== undefined) { var m = R.merge(k, b, l, b, {pr: false}); return eq(m, b) ? {same: true, heal: !p.o.trimmed} : {v: m}; }
    return l === undefined ? {del: true} : {v: l};
  };
  /* untouched default content (study plan, deadlines, settings) is not "progress": it is the common version when a device syncs for the first time */
  R.defaults = function () { var S = F.store.fresh(); if (F.G && F.G.ensure) F.G.ensure(S); if (F.WB && F.WB.ensure) F.WB.ensure(S); var m = R.split(S), o = {}; Object.keys(m).forEach(function (k) { if (!/^gt\//.test(k)) o[k] = clone(m[k]); }); return o; };

  /* after records were put: order, links between objects, and totals recomputed from the merged history */
  R.finish = function (S) {
    function by(a, f) { if (Array.isArray(a)) a.sort(function (x, y) { return (f(x) || 0) - (f(y) || 0); }); }
    var g = gy(S), w = wb(S);
    by(S.attempts, function (x) { return x.ts; }); by(S.examHistory, function (x) { return x.end || x.start; }); by(S.sessions, function (x) { return x.end; });
    (S.attempts || []).forEach(function (a) { var m = (S.mistakes || {})[a.qid]; if (m) m._n = (m._n || 0) + ((a.self ? a.score < 0.6 : a.score < 0.999) ? 1 : 0); });
    Object.keys(S.mistakes || {}).forEach(function (q) { var m = S.mistakes[q]; if (m._n > (m.count || 0)) m.count = m._n; delete m._n; });
    if (S.activeExam && (S.examHistory || []).some(function (h) { return h.id === S.activeExam.id; })) S.activeExam = null;
    if (w) {
      by(w.att, function (x) { return x.ts; }); by(w.sessHist, function (x) { return x.start; }); by(w.exams, function (x) { return x.start; });
      if (w.sess && w.sessHist.some(function (s) { return s.id === w.sess.id; })) w.sess = null;
      if (w.activeId !== undefined) { w.active = w.activeId ? w.exams.filter(function (e) { return e.id === w.activeId; })[0] || null : null; delete w.activeId; }
      if (w.active) { var ae = w.exams.filter(function (e) { return e.id === w.active.id; })[0]; if (ae) w.active = ae.done ? null : ae; }
    }
    if (g) {
      by(g.log, function (x) { return x.ts; }); ["fa", "trace", "paper", "exams"].forEach(function (k) { by(g[k], function (x) { return x.ts; }); }); ["pexams", "sessHist"].forEach(function (k) { by(g[k], function (x) { return x.start; }); });
      if (g.log && g.log.length > 4000) g.log.splice(0, g.log.length - 4000);
      if (g.activePaperId !== undefined) { g.activePaper = g.activePaperId ? (g.pexams || []).filter(function (e) { return e.id === g.activePaperId; })[0] || null : null; delete g.activePaperId; }
      if (g.activePaper) { var ap = (g.pexams || []).filter(function (e) { return e.id === g.activePaper.id; })[0]; if (ap) g.activePaper = ap.done ? null : ap; }
      if (g.activeExam && (g.exams || []).some(function (e) { return e.start && e.start === g.activeExam.start && e.id === g.activeExam.id; })) g.activeExam = null;
      var n = {}, f = {}; (g.log || []).forEach(function (e) { if (e.ev === "submit") { n[e.id] = (n[e.id] || 0) + 1; if (!e.pass) f[e.id] = (f[e.id] || 0) + 1; } });
      Object.keys(n).forEach(function (id) { var r = g.ex[id]; if (r) { r.tries = Math.max(r.tries || 0, n[id]); r.fails = Math.max(r.fails || 0, f[id] || 0); } });
      var t = {}; Object.keys(g.timeDev || {}).forEach(function (d) { Object.keys(g.timeDev[d]).forEach(function (day) { t[day] = (t[day] || 0) + g.timeDev[d][day]; }); }); g.time = t;
    }
    if (F.AS && F.AS.bump) F.AS.bump();
    return S;
  };

  /* real progress in a state, for the preview and the migration report */
  R.count = function (S) {
    var w = wb(S) || {}, g = gy(S) || {}, n = function (x) { return (x || []).length; }, ks = function (x) { return Object.keys(x || {}).length; }, ex = g.ex || {};
    return {statAnswers: n(w.att), statDrafts: Object.keys(w.drafts || {}).filter(function (k) { return !blank((w.drafts[k] || {}).vals); }).length, mocks: n(w.exams), quizAnswers: n(S.attempts), quizzes: n(S.examHistory), mistakes: ks(S.mistakes),
      aiGradings: ks((S.ai || {}).grades), cards: ks(S.cards), codeSolved: Object.keys(ex).filter(function (k) { return ex[k].solved; }).length, codeTried: Object.keys(ex).filter(function (k) { return ex[k].tries > 0; }).length, codeSubmits: (g.log || []).filter(function (e) { return e.ev === "submit"; }).length,
      codeDrafts: ks(g.drafts), codeExams: n(g.exams) + n(g.pexams), paperAnswers: n(g.paper), traces: n(g.trace), focusSessions: n(S.sessions), tasksDone: (S.tasks || []).filter(function (t) { return t.done; }).length, codeMinutes: Math.round(Object.keys(g.timeDev || {}).reduce(function (a, d) { return a + Object.keys(g.timeDev[d]).reduce(function (b, k) { return b + g.timeDev[d][k]; }, 0); }, 0) / 60)};
  };
  R.hasProgress = function (S) { var c = R.count(S); return Object.keys(c).some(function (k) { return c[k] > 0; }); };
})();

/* Philosophy Exam III — exam-specific preparation system (F.X3).
   All progress lives in S.phil.x3 (finalsHQ.v1), so it is in backups and survives refresh.
   Grading of written answers is SELF-assessment against a rubric: keyword matches are shown only as hints. */
(function () {
  var F = FHQ, U = F.u, X = F.x3, P = F.X3 = {};
  var DAY = 864e5, MIN = 6e4;
  var T = {}; X.topics.forEach(function (t) { T[t.id] = t; });
  var DEF = {}; X.defs.forEach(function (d) { DEF[d.id] = d; });
  var ARG = {}; X.args.forEach(function (a) { ARG[a.id] = a; });
  var ESS = {}; X.essays.forEach(function (e) { ESS[e.id] = e; });
  var MAIN = {}; X.essays.forEach(function (e) { if (!e.combo && !MAIN[e.topic]) MAIN[e.topic] = e; });
  var ORDER = X.topics.map(function (t) { return t.id; });
  var LISTS = ["util-3", "kant-test", "gov-forms", "gov-problems", "mill-clar", "law-s1", "law-s2", "law-s3", "law-a1", "law-a2", "law-a3", "law-a4", "gov-ignorant", "gov-inexp", "gov-guarded", "gov-unwilling", "kant-against1", "kant-against2"];
  var ST = {none: ["⚪", "Not assessed", "st-none"], work: ["🟠", "Needs work", "st-practice"], near: ["🔵", "Nearly ready", "st-ready"], ready: ["🟢", "Exam ready", "st-exam"]};

  /* ======================= state ======================= */
  P.defaults = function () { return {d: {}, a: {}, ap: {}, o: {}, e: {}, drafts: {}, exams: [], cur: null, plan: null, card: null, cfg: {defsN: 8, timer: 0, cardAllowed: true}, diag: null, sugg: [], seen: {}}; };
  P.migrate = function (p) { if (!p.x3 || typeof p.x3 !== "object") p.x3 = P.defaults(); var d = P.defaults(); Object.keys(d).forEach(function (k) { if (p.x3[k] === undefined) p.x3[k] = d[k]; }); };
  function S() { var p = F.S.phil; if (!p.x3) P.migrate(p); return p.x3; }
  function save() { F.store.saveSoon(); }
  function now() { return Date.now(); }
  function esc(s) { return U.esc(s == null ? "" : String(s)); }
  function md(s) { return U.md(s || ""); }
  function chip(k, extra) { var s = ST[k]; return '<span class="stchip ' + s[2] + '">' + s[0] + " " + s[1] + (extra ? " · " + esc(extra) : "") + "</span>"; }
  function shuffle(a, seed) { var r = seed || 1, b = a.slice(); for (var i = b.length - 1; i > 0; i--) { r = (r * 9301 + 49297) % 233280; var j = Math.floor(r / 233280 * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
  function words(s) { return String(s || "").toLowerCase(); }
  function hits(text, keys) { var t = words(text).replace(/[’']/g, "'"); return (keys || []).map(function (k) { var kk = words(k).replace(/[’']/g, "'"); var w = kk.split(/\s+/).filter(function (x) { return x.length > 2; }); return [k, w.length ? w.every(function (x) { return t.indexOf(x.slice(0, Math.max(4, x.length - 2))) >= 0; }) : t.indexOf(kk) >= 0]; }); }
  function hintHtml(text, keys) {
    if (!text || !text.trim() || !keys || !keys.length) return "";
    var h = hits(text, keys);
    return '<div class="x-hint"><span class="tiny muted">Keyword hint (not a grade — different wording can be fully correct):</span> ' + h.map(function (x) { return '<span class="kwh ' + (x[1] ? "y" : "n") + '">' + (x[1] ? "✓ " : "· ") + esc(x[0]) + "</span>"; }).join(" ") + "</div>";
  }
  function copy(text) {
    function ok() { F.ui.toast("Copied to clipboard", "good"); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
    function fallback() { var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (e) { F.ui.toast("Copy failed — select the text manually", "bad"); } t.remove(); }
  }

  /* ======================= mastery ======================= */
  // records: {s: "m"|"p"|"u", n, ts, miss, due, hist: [s...]}
  function rate(map, id, s) {
    var r = map[id] || (map[id] = {n: 0, miss: 0, hist: []});
    r.s = s; r.n++; r.ts = now(); r.hist = (r.hist || []).concat(s).slice(-6);
    if (s !== "m") { r.miss++; r.due = now() + (s === "u" ? 5 : 15) * MIN; } else r.due = now() + (r.hist.slice(-2).join("") === "mm" ? 6 * 60 * MIN : 60 * MIN);
    save(); if (s !== "m") suggestFromMiss(map === S().d ? "d" : "a", id);
  }
  P.defsOf = function (tp, all) { return X.defs.filter(function (d) { return d.topic === tp && (all || d.req); }); };
  P.argsOf = function (tp) { return X.args.filter(function (a) { return a.topic === tp; }); };
  function levelOf(list, map) {
    var rated = list.filter(function (x) { return map[x.id]; });
    if (!rated.length) return "none";
    var m = list.filter(function (x) { return map[x.id] && map[x.id].s === "m"; }).length;
    var u = list.filter(function (x) { return map[x.id] && map[x.id].s === "u"; }).length;
    if (m === list.length) return "ready";
    if (m / list.length >= 0.7 && !u) return "near";
    return "work";
  }
  function appsOf(tp) {
    var out = X.apps.filter(function (q) { return q.topic === tp; }).map(function (q) { return "q:" + q.id; });
    if (tp === "mill") out = out.concat((X.millCases || []).map(function (c) { return "m:" + c.id; }));
    if (tp === "kant") out = out.concat((X.ace || []).map(function (c) { return "k:" + c.id; }));
    return out;
  }
  function appLevel(tp) {
    var ap = S().ap, ids = appsOf(tp), done = ids.filter(function (i) { return ap[i]; });
    if (!done.length) return "none";
    var ok = done.filter(function (i) { return ap[i].ok; }).length, r = ok / done.length;
    if (done.length >= Math.min(4, ids.length) && r >= 0.8) return "ready";
    if (r >= 0.6) return "near"; return "work";
  }
  function scoreLevel(rec) { if (!rec) return "none"; var r = rec.score / rec.of; return r >= 0.85 ? "ready" : r >= 0.6 ? "near" : "work"; }
  function bestOf(map, tp) { var best = null; X.essays.forEach(function (e) { if (e.topic !== tp && (!e.combo || e.combo.indexOf(tp) < 0)) return; var r = map[e.id]; if (r && (!best || r.ts > best.ts)) best = r; }); return best; }
  P.mastery = function (tp) {
    var s = S(), essay = bestOf(s.e, tp), outline = bestOf(s.o, tp);
    var ex = s.exams.filter(function (x) { return x.done; }).map(function (x) { return (x.grades || {})[tp]; }).filter(Boolean).sort(function (a, b) { return b.ts - a.ts; })[0];
    if (ex && (!essay || ex.ts > essay.ts)) essay = ex;
    var m = {defs: levelOf(P.defsOf(tp), s.d), args: levelOf(P.argsOf(tp), s.a), app: appLevel(tp), outline: scoreLevel(outline), essay: essay ? (essay.score / essay.of >= 0.8 ? "ready" : essay.score / essay.of >= 0.6 ? "near" : "work") : "none"};
    m.canWrite = m.essay === "ready" || (m.outline === "ready" && m.args === "ready");
    m.overall = m.canWrite && m.defs !== "work" ? "ready" : (["defs", "args", "outline", "essay"].every(function (k) { return m[k] === "none"; }) ? "none" : (m.canWrite || (m.outline !== "work" && m.outline !== "none" && m.args !== "work") ? "near" : "work"));
    return m;
  };
  P.writable = function () { return ORDER.filter(function (tp) { return P.mastery(tp).canWrite; }); };

  /* ======================= index-card suggestions ======================= */
  function suggestFromMiss(kind, id) {
    var s = S(), it = kind === "d" ? DEF[id] : ARG[id]; if (!it) return;
    var rec = (kind === "d" ? s.d : s.a)[id]; if (!rec || rec.miss < 1) return;
    var text = kind === "d" ? it.t + ": " + it.d : it.name + ": " + it.steps.map(function (x) { return x.replace(/^(P\d|C\d?|\d)\s+/, ""); }).join(" → ");
    text = text.length > 170 ? text.slice(0, 167) + "…" : text;
    var key = kind + ":" + id;
    if (s.sugg.some(function (x) { return x.key === key; })) return;
    if (s.card && s.card.items.some(function (x) { return x.ref === key; })) return;
    s.sugg.push({key: key, topic: it.topic, t: text, why: (rec.s === "u" ? "You didn’t know this" : "You only partly knew this") + " (missed " + rec.miss + "×)", ts: now()});
  }
  function addSugg(topic, t, why, key) { var s = S(); if (s.sugg.some(function (x) { return x.key === key; })) return; s.sugg.push({key: key, topic: topic, t: t, why: why, ts: now()}); }

  /* ======================= shared shell ======================= */
  P.TABS = [["x-dash", "🎯 Exam Tomorrow"], ["x-req", "📋 Required"], ["x-defs", "🏷️ Definitions"], ["x-args", "🧩 Arguments"], ["x-essay", "✍️ Essays"], ["x-sim", "📝 Simulated exam"], ["x-card", "🗂️ Index card"], ["x-ready", "✅ Am I ready?"]];
  P.render = function (b, q) {
    var tab = q.tab || "x-dash";
    var fn = {"x-dash": dash, "x-req": req, "x-defs": defs, "x-args": args, "x-essay": essays, "x-sim": sim, "x-card": card, "x-ready": ready}[tab] || dash;
    fn(b, q);
  };
  function topicChips(active, base, all) {
    return '<div class="x-chips">' + (all ? '<a class="pill' + (!active ? " on" : "") + '" href="' + base + '">All</a>' : "") + X.topics.map(function (t) { return '<a class="pill' + (active === t.id ? " on" : "") + '" href="' + base + "&t=" + t.id + '">' + t.ico + " " + esc(t.short) + "</a>"; }).join("") + "</div>";
  }

  /* ======================= 1. EXAM TOMORROW DASHBOARD ======================= */
  var PLANS = {
    30: [["diag", 5], ["fix", 12], ["essay", 8], ["card", 5]],
    60: [["diag", 10], ["fix", 20], ["essay", 15], ["corr", 5], ["card", 10]],
    120: [["diag", 12], ["fix", 28], ["essay", 30], ["sim", 30], ["corr", 10], ["card", 10]],
    180: [["diag", 15], ["fix", 40], ["essay", 40], ["sim", 45], ["corr", 20], ["card", 20]],
    240: [["diag", 15], ["fix", 55], ["essay", 55], ["sim", 60], ["corr", 30], ["card", 25]]
  };
  var PH = {
    diag: ["🔎", "Diagnostic", "Quick check of definitions, arguments and outlines from all 8 topics. Rate yourself honestly.", "#/phil?tab=x-dash&run=diag"],
    fix: ["🛠️", "Fix weaknesses", "Only the things the diagnostic (and your history) show as weak. Read the lesson section, then retest.", "#/phil?tab=x-dash&run=weak"],
    essay: ["✍️", "Essay mastery", "Rebuild essay outlines and arguments without looking, starting with high-priority topics.", "#/phil?tab=x-essay"],
    sim: ["📝", "Simulated exam", "Definitions + choose 3 of 5 essays. No hints. Then grade with the rubric.", "#/phil?tab=x-sim"],
    corr: ["🔁", "Corrections", "Retest everything you missed in the diagnostic and the simulated exam.", "#/phil?tab=x-dash&run=weak"],
    card: ["🗂️", "Index card", "Accept suggestions from your mistakes, check it fits, final review.", "#/phil?tab=x-card"]
  };
  function planFor(mins) {
    var keys = [30, 60, 120, 180, 240], base = keys[0];
    keys.forEach(function (k) { if (mins >= k) base = k; });
    var f = mins / base, s = S();
    var p = PLANS[base].map(function (x) { return [x[0], Math.max(4, Math.round(x[1] * f))]; });
    // adapt: diagnostic already done in the last 12 h → give its time to fixing weaknesses
    if (s.diag && now() - s.diag.ts < 12 * 60 * MIN) { var d = p.filter(function (x) { return x[0] === "diag"; })[0]; var fx = p.filter(function (x) { return x[0] === "fix"; })[0]; if (d && fx) { fx[1] += d[1]; p = p.filter(function (x) { return x[0] !== "diag"; }); } }
    return p;
  }
  function dash(b, q) {
    var s = S();
    if (q.run) return runner(b, q);
    var d = (F.S.deadlines || []).filter(function (x) { return x.id === "phil-exam"; })[0];
    var h = '<div class="x-top"><div><div class="tiny lbl">EXAM III</div><div class="x-cd">' + (d ? esc(U.countdown(U.deadlineDate(d))) : "") + '</div><div class="tiny muted">' + (d ? esc(U.dayName(d.date, true)) + " · " + esc(U.fmt12(d.time)) : "") + '</div></div><div class="x-fmt small">Format (confirmed by you): <strong>definitions</strong> + <strong>5 essay choices, answer 3</strong> · one index card. Number of definitions and exam length: <em>not confirmed</em>.</div></div>';
    if (!s.plan) {
      h += '<div class="card"><h2>How much time do you have left?</h2><p class="small muted">You get a step-by-step plan. It adapts to what you already know.</p><div class="row wrap x-times">' + [30, 60, 120, 180, 240].map(function (m) { return '<button class="btn' + (m === 180 ? " primary" : "") + '" data-pm="' + m + '">' + (m < 60 ? m + " min" : m / 60 + " h") + "</button>"; }).join("") + '<span class="row"><input id="pmC" type="number" min="15" max="600" placeholder="min" style="width:5.5rem"><button class="btn" id="pmGo">Custom</button></span></div></div>';
    } else {
      var pl = s.plan, i = pl.i || 0, cur = pl.steps[i];
      h += '<div class="card x-plan"><div class="row between"><h2>Your ' + (pl.mins >= 60 ? (pl.mins / 60).toFixed(pl.mins % 60 ? 1 : 0) + "-hour" : pl.mins + "-minute") + ' plan</h2><button class="btn sm ghost" id="plReset">Change time</button></div><ol class="x-steps">' +
        pl.steps.map(function (st, k) { var ph = PH[st[0]]; return '<li class="' + (k < i ? "done" : k === i ? "now" : "") + '"><span class="e">' + ph[0] + '</span><div><strong>' + ph[1] + "</strong> · " + st[1] + ' min<div class="tiny muted">' + ph[2] + "</div></div></li>"; }).join("") + "</ol>" +
        (cur ? '<div class="row wrap"><a class="btn primary" id="plGo" href="' + PH[cur[0]][3] + '">▶ Start: ' + PH[cur[0]][1] + " (" + cur[1] + ' min)</a><button class="btn" id="plDone">✓ Done → next step</button></div>' : '<div class="notice good">🎉 Plan finished. Do the <a href="#/phil?tab=x-ready">readiness check</a>, then rest.</div>') + "</div>";
    }
    // topic overview
    var wr = P.writable();
    h += '<div class="card"><div class="row between"><h2>The 8 topic groups</h2><span class="small">You can confidently write about <strong>' + wr.length + " / 8</strong></span></div>" +
      '<div class="x-thr small">' + [3, 5, 6, 8].map(function (n) { return '<span class="pill' + (wr.length >= n ? " on" : "") + '">' + (wr.length >= n ? "✓ " : "") + n + " essay topics</span>"; }).join("") + '</div><p class="tiny muted">With 5 essay choices and 3 to answer: if the 5 come from 5 different groups, being ready for 6 groups guarantees at least 3 of yours appear. The professor may not follow that pattern, so all 8 are covered.</p>' +
      '<div class="tbl-wrap"><table class="tbl x-mt"><thead><tr><th>Topic</th><th>Defs</th><th>Args</th><th>Apply</th><th>Outline</th><th>Essay</th></tr></thead><tbody>' +
      X.topics.map(function (t) { var m = P.mastery(t.id); return '<tr><td><a href="#/phil?tab=x-req&t=' + t.id + '">' + t.ico + " " + esc(t.short) + "</a>" + (m.canWrite ? " ✍️" : "") + "</td>" + ["defs", "args", "app", "outline", "essay"].map(function (k) { return '<td title="' + ST[m[k]][1] + '">' + ST[m[k]][0] + "</td>"; }).join("") + "</tr>"; }).join("") +
      '</tbody></table></div><p class="tiny muted">⚪ not assessed · 🟠 needs work · 🔵 nearly ready · 🟢 exam ready. Based only on what you recalled without looking — opening a page never counts. No grade prediction.</p></div>';
    h += '<div class="card"><h3>☀️ Morning review (10–15 min)</h3><p class="small">Tomorrow morning: 10 recall checks on the numbered lists and anything you still miss, then read your index card once.</p><div class="row wrap"><a class="btn" href="#/phil?tab=x-dash&run=morning">Start morning review</a><a class="btn ghost" href="#/phil?tab=x-card&view=final">Final card review</a></div></div>';
    h += '<div class="card"><h3>📌 Study priorities</h3><p class="tiny muted">Subjective planning estimates from the topic document — not probabilities and not the real exam.</p><ol class="small">' + X.priority.map(function (p) { return "<li><strong>" + T[p[0]].ico + " " + esc(T[p[0]].short) + "</strong> — " + esc(p[1]) + ": " + esc(p[2]) + "</li>"; }).join("") + "</ol></div>";
    b.innerHTML = h;
    b.querySelectorAll("[data-pm]").forEach(function (x) { x.onclick = function () { startPlan(+x.getAttribute("data-pm")); }; });
    var c = b.querySelector("#pmGo"); if (c) c.onclick = function () { var v = +b.querySelector("#pmC").value; if (v >= 15) startPlan(v); else F.ui.toast("Enter at least 15 minutes", "bad"); };
    var r = b.querySelector("#plReset"); if (r) r.onclick = function () { s.plan = null; save(); dash(b, q); };
    var dn = b.querySelector("#plDone"); if (dn) dn.onclick = function () { s.plan.i = (s.plan.i || 0) + 1; save(); dash(b, q); };
    var go = b.querySelector("#plGo"); if (go) go.addEventListener("click", function () { var st = s.plan.steps[s.plan.i || 0]; var tm = F.S.timer; if (F.T && !(tm && tm.running)) F.T.start(st[1], "phil", "", "focus"); });
    function startPlan(m) { s.plan = {mins: m, steps: planFor(m), i: 0, ts: now()}; save(); dash(b, q); }
  }

  /* ======================= RECALL RUNNER (diagnostic, weak spots, definitions, arguments, outlines) ======================= */
  var RUN = null;
  function itemsFor(kind, q) {
    var s = S(), out = [];
    function weakScore(r) { return !r ? 1 : r.s === "u" ? 0 : r.s === "p" ? 0.5 : r.due && r.due < now() ? 0.8 : 2; }
    if (kind === "diag") {
      ORDER.forEach(function (tp) {
        var ds = P.defsOf(tp).sort(function (a, b) { return weakScore(s.d[a.id]) - weakScore(s.d[b.id]); });
        var as = P.argsOf(tp).filter(function (a) { return a.kind !== "reply" || tp === "virtue"; }).sort(function (a, b) { return weakScore(s.a[a.id]) - weakScore(s.a[b.id]); });
        if (ds[0]) out.push({k: "d", id: ds[0].id}); if (as[0]) out.push({k: "a", id: as[0].id}); if (MAIN[tp]) out.push({k: "o", id: MAIN[tp].id, quick: true});
      });
      return out;
    }
    if (kind === "weak" || kind === "morning") {
      var items = [];
      X.defs.forEach(function (d) { if (!d.req && !s.d[d.id]) return; var r = s.d[d.id]; items.push({k: "d", id: d.id, w: weakScore(r) + (r ? 0 : 0.2)}); });
      X.args.forEach(function (a) { var r = s.a[a.id]; items.push({k: "a", id: a.id, w: weakScore(r) + (LISTS.indexOf(a.id) >= 0 && kind === "morning" ? -0.6 : 0)}); });
      items = items.filter(function (x) { return x.w < 2 || kind === "morning"; }).sort(function (a, b) { return a.w - b.w || ORDER.indexOf((DEF[a.id] || ARG[a.id]).topic) - ORDER.indexOf((DEF[b.id] || ARG[b.id]).topic); });
      return items.slice(0, kind === "morning" ? 10 : +q.n || 15);
    }
    if (kind === "defs") {
      var pool = X.defs.filter(function (d) { return (!q.t || d.topic === q.t) && (d.req || q.all); });
      if (q.only === "weak") pool = pool.filter(function (d) { var r = s.d[d.id]; return r && r.s !== "m"; });
      pool.sort(function (a, b) { return weakScore(s.d[a.id]) - weakScore(s.d[b.id]) || ORDER.indexOf(a.topic) - ORDER.indexOf(b.topic); });
      return pool.slice(0, +q.n || 10).map(function (d) { return {k: "d", id: d.id}; });
    }
    if (kind === "args") {
      var pa = X.args.filter(function (a) { return (!q.t || a.topic === q.t) && (!q.lists || LISTS.indexOf(a.id) >= 0); });
      if (q.only === "weak") pa = pa.filter(function (a) { var r = s.a[a.id]; return r && r.s !== "m"; });
      pa.sort(function (a, b) { return weakScore(s.a[a.id]) - weakScore(s.a[b.id]); });
      return pa.slice(0, +q.n || 8).map(function (a) { return {k: q.mode === "fill" ? "f" : "a", id: a.id}; });
    }
    if (kind === "outline") return X.essays.filter(function (e) { return !q.t || e.topic === q.t; }).slice(0, +q.n || 8).map(function (e) { return {k: "o", id: e.id}; });
    return out;
  }
  function runner(b, q) {
    var key = location.hash;
    if (!RUN || RUN.key !== key) RUN = {key: key, items: itemsFor(q.run, q), i: 0, tally: {m: 0, p: 0, u: 0}};
    var back = q.tab === "x-defs" ? "#/phil?tab=x-defs" : q.tab === "x-args" ? "#/phil?tab=x-args" : q.tab === "x-essay" ? "#/phil?tab=x-essay" : "#/phil?tab=x-dash";
    var title = {diag: "🔎 Diagnostic", weak: "🛠️ Fix weak spots", morning: "☀️ Morning review", defs: "🏷️ Definition recall", args: q.mode === "fill" ? "🧩 Supply the reasoning" : "🧩 Rebuild the argument", outline: "✍️ Outline from memory"}[q.run] || "Recall";
    if (!RUN.items.length) { b.innerHTML = '<div class="card"><h2>' + title + '</h2><p>Nothing to practise here right now. 🎉</p><a class="btn" href="' + back + '">‹ Back</a></div>'; return; }
    if (RUN.i >= RUN.items.length) return runnerEnd(b, q, title, back);
    var it = RUN.items[RUN.i], h = '<div class="row between"><a class="btn sm ghost" href="' + back + '">‹ Back</a><span class="small muted">' + title + " · " + (RUN.i + 1) + " / " + RUN.items.length + "</span></div>" + F.ui.bar(RUN.i / RUN.items.length) + '<div class="card x-rc">';
    var promptHtml, answerHtml, keys, topic;
    if (it.k === "d") { var d = DEF[it.id]; topic = d.topic; keys = d.key;
      promptHtml = '<div class="tiny lbl">' + T[topic].ico + " DEFINE" + (d.req ? "" : " (supporting)") + '</div><div class="x-term">' + esc(d.t) + "</div>";
      answerHtml = '<div class="x-ans"><strong>' + esc(d.d) + "</strong></div>" + (d.ex ? '<div class="small">💡 ' + esc(d.ex) + "</div>" : "") + (d.conf ? '<div class="small">⚠️ Don’t confuse with: ' + esc(d.conf) + "</div>" : "") + (d.more ? F.ui.more("More", '<p class="small">' + esc(d.more) + "</p>") : "");
    } else if (it.k === "a" || it.k === "f") { var a = ARG[it.id]; topic = a.topic; keys = a.key;
      promptHtml = '<div class="tiny lbl">' + T[topic].ico + (it.k === "f" ? " YOU KNOW THE CONCLUSION — GIVE THE REASONING" : " REBUILD WITHOUT LOOKING") + '</div><div class="x-term small-q">' + esc(a.name) + "</div>" + (it.k === "f" ? '<p><strong>Conclusion:</strong> ' + esc(a.goal) + "</p>" : '<p class="small muted">Write the steps (premises → conclusion), or say them out loud.</p>');
      answerHtml = '<ol class="x-steps2">' + a.steps.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" + (a.ex ? '<div class="small">💡 ' + esc(a.ex) + "</div>" : "") + (a.mistake ? '<div class="small">⚠️ ' + esc(a.mistake) + "</div>" : "");
    } else { var e = ESS[it.id]; topic = e.topic; keys = null;
      promptHtml = '<div class="tiny lbl">' + T[topic].ico + " ESSAY OUTLINE" + '</div><div class="x-term small-q">' + esc(e.q) + '</div><p class="small muted">' + (it.quick ? "Could you list the main points? Jot them quickly." : "Write the outline: the points you would cover, in order.") + "</p>";
      answerHtml = '<div class="tiny lbl">FULL-CREDIT CHECKLIST — tick what your outline included</div>' + e.check.map(function (c, k) { return '<label class="x-ck"><input type="checkbox" data-ck="' + k + '"> ' + esc(c[0]) + "</label>"; }).join("") + '<div class="small" style="margin-top:.4rem"><strong>Memory aid:</strong> ' + esc(e.memory) + "</div>";
    }
    h += promptHtml + '<textarea id="rcT" rows="' + (it.k === "d" ? 3 : 5) + '" placeholder="Type your answer (or say it out loud), then reveal."></textarea><div class="row wrap"><button class="btn primary" id="rcShow">Reveal answer</button><button class="btn ghost" id="rcSkip">Skip</button></div><div id="rcA" hidden>' + '<div id="rcH"></div>' + answerHtml +
      (it.k === "o" ? '<div class="row wrap" style="margin-top:.5rem"><button class="btn primary" id="rcO">Save score</button></div>' : '<div class="row wrap x-rate" style="margin-top:.6rem"><button class="btn good" data-r="m">✓ Mastered</button><button class="btn" data-r="p">≈ Partly</button><button class="btn bad" data-r="u">✗ Didn’t know</button></div>') +
      '<a class="small" href="#/phil?tab=x-req&t=' + topic + '">📖 Review this in the lesson</a></div></div>';
    b.innerHTML = h;
    var ta = b.querySelector("#rcT"); ta.focus();
    b.querySelector("#rcShow").onclick = function () { b.querySelector("#rcA").hidden = false; this.hidden = true; if (keys) b.querySelector("#rcH").innerHTML = hintHtml(ta.value, keys); };
    b.querySelector("#rcSkip").onclick = function () { RUN.i++; runner(b, q); };
    b.querySelectorAll("[data-r]").forEach(function (x) { x.onclick = function () {
      var r = x.getAttribute("data-r"); rate(it.k === "d" ? S().d : S().a, it.id, r); RUN.tally[r]++;
      if (r !== "m" && q.run !== "diag" && RUN.items.filter(function (y) { return y.id === it.id; }).length < 2) RUN.items.push({k: it.k, id: it.id, again: true}); // reintroduce later in this session
      RUN.i++; runner(b, q); }; });
    var so = b.querySelector("#rcO"); if (so) so.onclick = function () { var e = ESS[it.id], n = b.querySelectorAll("[data-ck]:checked").length; S().o[it.id] = {score: n, of: e.check.length, ts: now(), quick: !!it.quick}; save();
      var r = n / e.check.length; RUN.tally[r >= 0.85 ? "m" : r >= 0.5 ? "p" : "u"]++;
      if (!it.quick) e.check.forEach(function (c, k) { if (!b.querySelector('[data-ck="' + k + '"]').checked) addSugg(e.topic, c[0], "Missing from your outline", "o:" + e.id + ":" + k); });
      RUN.i++; runner(b, q); };
  }
  function runnerEnd(b, q, title, back) {
    var t = RUN.tally;
    if (q.run === "diag") { S().diag = {ts: now(), tally: t}; save(); }
    var weak = ORDER.filter(function (tp) { var m = P.mastery(tp); return m.defs === "work" || m.args === "work" || m.outline === "work"; });
    b.innerHTML = '<div class="card"><h2>' + title + ' — done</h2><p>✓ ' + t.m + " · ≈ " + t.p + " · ✗ " + t.u + "</p>" + (weak.length ? '<p class="small">Weakest topics now: ' + weak.map(function (tp) { return '<a href="#/phil?tab=x-req&t=' + tp + '">' + T[tp].ico + " " + esc(T[tp].short) + "</a>"; }).join(" · ") + "</p>" : "") +
      '<div class="row wrap"><a class="btn primary" href="#/phil?tab=x-dash">Back to the plan</a><a class="btn" href="#/phil?tab=x-dash&run=weak&r=' + now() + '">Practise weak spots</a></div></div>';
    RUN = null;
  }

  /* ======================= 2. REQUIRED MATERIAL (coverage checklist + lessons) ======================= */
  function refLabel(r) {
    var p = r.split(":"); if (p[0] === "d") return "🏷️ " + (DEF[p[1]] ? DEF[p[1]].t : p[1]); if (p[0] === "a") return "🧩 " + (ARG[p[1]] ? ARG[p[1]].name : p[1]); return r;
  }
  function req(b, q) {
    var tp = q.t;
    if (!tp) {
      var h = '<div class="card"><h2>📋 Required material — coverage checklist</h2><p class="small">Every bullet from <strong>“Potential Topics for Exam 3”</strong>, matched to where it is taught and tested here. Older material that is not on this list (e.g. Epicurus/death, extra reading terms) is left out of this workflow — you can still find it under “Older study tools” at the bottom.</p></div>';
      X.topics.forEach(function (t) { var m = P.mastery(t.id);
        h += '<div class="card x-cov"><div class="row between"><h3><a href="#/phil?tab=x-req&t=' + t.id + '">' + t.ico + " " + t.n + ". " + esc(t.title) + "</a></h3>" + chip(m.overall) + '</div><div class="tiny muted">' + esc(t.src) + "</div><ul>" +
          t.bullets.map(function (bl) { return "<li>" + esc(bl[0]) + ' <span class="tiny muted">→ ' + bl[1].map(refLabel).map(esc).join(" · ") + "</span></li>"; }).join("") + "</ul></div>"; });
      b.innerHTML = h; return;
    }
    var t = T[tp], m = P.mastery(tp), essay = MAIN[tp];
    var h2 = topicChips(tp, "#/phil?tab=x-req") + '<div class="card"><div class="row between"><h2>' + t.ico + " " + t.n + ". " + esc(t.title) + "</h2>" + chip(m.overall) + '</div><div class="tiny muted">Sources: ' + esc(t.src) + '</div><details class="more"><summary>Professor’s bullets for this topic (' + t.bullets.length + ")</summary><ul class=\"small\">" + t.bullets.map(function (bl) { return "<li>" + esc(bl[0]) + "</li>"; }).join("") + "</ul></details></div>";
    t.learn.forEach(function (L, i) {
      var srcTag = /reading|teach|verify/.test(L.src || "") ? '<span class="srcl notes">' + esc(L.src) + "</span>" : '<span class="srcl read">' + esc(L.src || "") + "</span>";
      h2 += '<details class="card x-learn" id="l' + i + '"' + (i < 3 || /⚠️|⭐/.test(L.h) ? " open" : "") + '><summary><strong>' + esc(L.h) + "</strong></summary>" + md(L.b) + '<div class="tiny">' + srcTag + "</div></details>";
    });
    h2 += '<div class="card"><h3>Test this topic (without looking)</h3><div class="row wrap"><a class="btn primary" href="#/phil?tab=x-defs&run=defs&t=' + tp + '">🏷️ Definitions (' + P.defsOf(tp).length + ')</a><a class="btn primary" href="#/phil?tab=x-args&run=args&t=' + tp + '">🧩 Arguments (' + P.argsOf(tp).length + ')</a><a class="btn" href="#/phil?tab=x-args&view=apply&t=' + tp + '">🎯 Apply</a>' + (essay ? '<a class="btn" href="#/phil?tab=x-essay&e=' + essay.id + '">✍️ Essay</a>' : "") + "</div></div>";
    b.innerHTML = h2;
    if (q.l) { var el = b.querySelector("#l" + q.l); if (el) { el.open = true; el.scrollIntoView(); } }
  }

  /* ======================= 3. DEFINITIONS ======================= */
  function defs(b, q) {
    if (q.run) return runner(b, q);
    var s = S(), tp = q.t, list = X.defs.filter(function (d) { return !tp || d.topic === tp; });
    var req0 = X.defs.filter(function (d) { return d.req; }), mast = req0.filter(function (d) { return s.d[d.id] && s.d[d.id].s === "m"; }).length;
    var weakN = X.defs.filter(function (d) { var r = s.d[d.id]; return r && r.s !== "m"; }).length;
    var h = '<div class="card"><h2>🏷️ Definitions</h2><p class="small"><strong>' + req0.length + "</strong> required definitions (+ " + (X.defs.length - req0.length) + ' supporting). Mastered: <strong>' + mast + " / " + req0.length + "</strong>. Recall works like this: see the term → type or say it → reveal → rate yourself. Unknown and partly-known terms come first and come back later.</p>" +
      '<div class="row wrap"><a class="btn primary" href="#/phil?tab=x-defs&run=defs&n=10' + (tp ? "&t=" + tp : "") + '">▶ Recall 10' + (tp ? " (" + esc(T[tp].short) + ")" : "") + '</a>' + (weakN ? '<a class="btn" href="#/phil?tab=x-defs&run=defs&only=weak&n=20">🔁 Only my ' + weakN + " weak terms</a>" : "") + "</div></div>" + topicChips(tp, "#/phil?tab=x-defs", true);
    h += '<div class="x-defs">' + list.map(function (d) { var r = s.d[d.id], st = !r ? "none" : r.s === "m" ? "ready" : r.s === "p" ? "near" : "work";
      return '<details class="card x-def"><summary><span>' + T[d.topic].ico + " <strong>" + esc(d.t) + "</strong>" + (d.req ? "" : ' <span class="pri pri-x">supporting</span>') + "</span>" + chip(st, r ? (r.s === "m" ? "mastered" : r.s === "p" ? "partly" : "unknown") : "") + '</summary><div class="x-ans">' + esc(d.d) + "</div>" + (d.ex ? '<div class="small">💡 ' + esc(d.ex) + "</div>" : "") + (d.conf ? '<div class="small">⚠️ Commonly confused with: ' + esc(d.conf) + "</div>" : "") + (d.more ? F.ui.more("Expanded explanation", '<p class="small">' + esc(d.more) + "</p>") : "") + '<div class="tiny muted">' + esc(d.src) + "</div></details>"; }).join("") + "</div>";
    b.innerHTML = h;
  }

  /* ======================= 4. ARGUMENTS ======================= */
  function args(b, q) {
    if (q.run) return runner(b, q);
    if (q.view === "apply") return apply(b, q);
    var s = S(), tp = q.t, list = X.args.filter(function (a) { return !tp || a.topic === tp; });
    var h = '<div class="card"><h2>🧩 Argument mastery</h2><p class="small">Every argument, objection, reply and numbered list from the professor’s topics. Read one, then test yourself without looking.</p><div class="row wrap">' +
      '<a class="btn primary" href="#/phil?tab=x-args&run=args' + (tp ? "&t=" + tp : "") + '">▶ Rebuild arguments</a><a class="btn" href="#/phil?tab=x-args&run=args&mode=fill' + (tp ? "&t=" + tp : "") + '">🧠 Know the conclusion → give the reasoning</a><a class="btn" href="#/phil?tab=x-args&run=args&lists=1&n=18">🔢 Numbered lists only</a><a class="btn" href="#/phil?tab=x-args&view=apply' + (tp ? "&t=" + tp : "") + '">🎯 Apply to examples</a></div></div>' + topicChips(tp, "#/phil?tab=x-args", true);
    h += list.map(function (a) { var r = s.a[a.id], st = !r ? "none" : r.s === "m" ? "ready" : r.s === "p" ? "near" : "work";
      return '<details class="card x-arg"><summary><span>' + T[a.topic].ico + " <strong>" + esc(a.name) + "</strong></span>" + chip(st) + "</summary>" +
        '<div class="x-ar"><b>What is it trying to prove?</b> ' + esc(a.goal) + '</div><div class="x-ar"><b>Why believe it?</b> ' + esc(a.why) + '</div><div class="x-ar"><b>Step by step</b><ol class="x-steps2">' + a.steps.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></div>" +
        (a.ex ? '<div class="x-ar"><b>Simple example</b> ' + esc(a.ex) + "</div>" : "") + (a.concl ? '<div class="x-ar"><b>Conclusion</b> ' + esc(a.concl) + "</div>" : "") + (a.mistake ? '<div class="x-ar"><b>Common mistake</b> ' + esc(a.mistake) + "</div>" : "") +
        '<div class="row wrap"><span class="tiny muted">' + esc(a.src) + '</span><a class="btn sm" href="#/phil?tab=x-args&run=args&n=1&id=' + a.id + '" data-one="' + a.id + '">Test me on this</a></div></details>'; }).join("");
    b.innerHTML = h;
    b.querySelectorAll("[data-one]").forEach(function (x) { x.onclick = function (e) { e.preventDefault(); RUN = {key: "#/phil?tab=x-args&run=args&one=" + x.getAttribute("data-one"), items: [{k: "a", id: x.getAttribute("data-one")}], i: 0, tally: {m: 0, p: 0, u: 0}}; location.hash = RUN.key; }; });
  }
  function apply(b, q) {
    var s = S(), tp = q.t;
    var h = '<a class="btn sm ghost" href="#/phil?tab=x-args">‹ Arguments</a>' + topicChips(tp, "#/phil?tab=x-args&view=apply", true);
    h += '<div class="card"><h2>🎯 Apply the theories</h2><p class="small">Which argument does an example show? Would Mill allow this law? Does this maxim pass Kant’s test? These build application mastery.</p></div>';
    if (!tp || tp === "mill") h += '<div class="card"><h3>🛡️ Mill: is government intervention justified?</h3>' + X.millCases.map(function (c) { var r = s.ap["m:" + c.id];
      return '<div class="x-case" data-mc="' + c.id + '"><div>' + esc(c.s) + '</div><div class="row"><button class="btn sm" data-v="1">Justified</button><button class="btn sm" data-v="0">Not justified</button></div><div class="x-fb small" ' + (r ? "" : "hidden") + ">" + (r ? (r.ok ? "✓ " : "✗ ") + (c.ok ? "<strong>Justified.</strong> " : "<strong>Not justified.</strong> ") + esc(c.why) : "") + "</div></div>"; }).join("") + "</div>";
    if (!tp || tp === "kant") h += '<div class="card"><h3>📜 Kant: A.C.E. workshop</h3><p class="small">1 identify Action, Context, End → 2 write the maxim → 3 universalize → 4 permissible? why?</p>' + X.ace.map(function (k) { var r = s.ap["k:" + k.id];
      return '<details class="x-ace" data-ak="' + k.id + '"' + (r ? "" : "") + '><summary>' + (r ? (r.ok ? "✓ " : "↺ ") : "") + "I " + esc(k.action) + " " + esc(k.context) + " to " + esc(k.end) + '.</summary><div class="grid g2"><label>Action<input data-f="a"></label><label>Context<input data-f="c"></label><label>End<input data-f="e"></label><label>Maxim<input data-f="m" placeholder="In C, I will A in order to E"></label></div><label>Imagine it as a universal law — what happens?<textarea data-f="u" rows="2"></textarea></label><div class="row"><select data-f="v"><option value="">Permissible?</option><option value="1">Permissible</option><option value="0">Impermissible</option></select><button class="btn sm primary" data-chk>Check</button></div><div class="x-fb small" hidden></div></details>'; }).join("") + "</div>";
    var qs = X.apps.filter(function (x) { return !tp || x.topic === tp; });
    h += '<div class="card"><h3>❓ Examples & distinctions (' + qs.length + ')</h3><div id="apQ"></div></div>';
    b.innerHTML = h;
    b.querySelectorAll("[data-mc]").forEach(function (el) { var c = X.millCases.filter(function (x) { return x.id === el.getAttribute("data-mc"); })[0];
      el.querySelectorAll("[data-v]").forEach(function (btn) { btn.onclick = function () { var ok = (btn.getAttribute("data-v") === "1") === c.ok; s.ap["m:" + c.id] = {ok: ok, ts: now()}; save(); var fb = el.querySelector(".x-fb"); fb.hidden = false; fb.innerHTML = (ok ? "✓ " : "✗ ") + (c.ok ? "<strong>Justified.</strong> " : "<strong>Not justified.</strong> ") + esc(c.why); if (!ok) addSugg("mill", "Mill case: " + c.s + " → " + (c.ok ? "justified" : "not justified") + " (" + c.why + ")", "You got this Mill case wrong", "m:" + c.id); }; }); });
    b.querySelectorAll("[data-ak]").forEach(function (el) { var k = X.ace.filter(function (x) { return x.id === el.getAttribute("data-ak"); })[0];
      el.querySelector("[data-chk]").onclick = function () { var v = el.querySelector('[data-f="v"]').value; if (v === "") { F.ui.toast("Choose permissible or impermissible", "bad"); return; }
        var ok = (v === "1") === k.ok, fb = el.querySelector(".x-fb"); fb.hidden = false;
        fb.innerHTML = (ok ? "✓ Right verdict. " : "✗ Not quite. ") + "<br><strong>A:</strong> " + esc(k.action) + " · <strong>C:</strong> " + esc(k.context) + " · <strong>E:</strong> " + esc(k.end) + "<br><strong>Maxim:</strong> " + esc(k.context.replace(/^when/i, "When")) + ", I will " + esc(k.action) + " in order to " + esc(k.end) + ".<br><strong>Universalized:</strong> " + esc(k.universal) + "<br><strong>Verdict:</strong> " + (k.ok ? "permissible" : "impermissible") + " — " + esc(k.why) + '<div class="tiny muted">Also check your own reasoning: did you ask whether the END could still be achieved?</div>';
        s.ap["k:" + k.id] = {ok: ok, ts: now()}; save(); }; });
    var host = b.querySelector("#apQ"), list = shuffle(qs, 7);
    list.forEach(function (x) { var d = document.createElement("div"); d.className = "x-q"; host.appendChild(d); mcq(d, x); });
  }
  function mcq(host, x, opt) {
    opt = opt || {}; var order = shuffle(x.o.map(function (_, i) { return i; }), x.id.length * 31 + x.q.length), picked = null;
    function draw() {
      host.innerHTML = '<div class="mq-q">' + T[x.topic].ico + " " + esc(x.q) + '</div><div class="mq-o">' + order.map(function (i, d) { var cls = picked == null ? "" : i === x.a ? " right" : i === picked ? " wrong" : " dim"; return '<button class="mq-b' + cls + '" data-i="' + i + '"' + (picked != null ? " disabled" : "") + '><span class="mq-l">' + "ABCD"[d] + "</span><span>" + esc(x.o[i]) + "</span></button>"; }).join("") + "</div>" +
        (picked != null ? '<div class="fb ' + (picked === x.a ? "ok" : "no") + '">' + (picked === x.a ? "✓ " + esc(x.why) : "✗ " + esc((x.no && x.no[picked]) || "") + "<br><strong>Right:</strong> " + esc(x.o[x.a]) + " — " + esc(x.why)) + "</div>" : "");
      host.querySelectorAll(".mq-b").forEach(function (bt) { bt.onclick = function () { if (picked != null) return; picked = +bt.getAttribute("data-i"); var ok = picked === x.a; S().ap["q:" + x.id] = {ok: ok, ts: now()}; save(); if (!ok) addSugg(x.topic, x.o[x.a] + " ← " + x.q.slice(0, 90), "You missed this distinction", "q:" + x.id); draw(); }; });
    }
    draw();
  }

  /* ======================= 5. ESSAY MASTERY ======================= */
  function essays(b, q) {
    if (q.run) return runner(b, q);
    var s = S();
    if (!q.e) {
      var h = '<div class="card"><h2>✍️ Essay mastery</h2><p class="small">One main practice question per topic (+ alternatives and combined questions). These are <strong>practice questions written from the topic list — not the real exam questions</strong>. Don’t memorize essays: rebuild them with <strong>Definition → Explanation → Argument → Example → Objection/Comparison → Conclusion</strong>, adapted to the question.</p><div class="row wrap"><a class="btn primary" href="#/phil?tab=x-essay&run=outline&n=8">▶ Outline all 8 from memory</a></div></div>';
      h += X.topics.map(function (t) { var e = MAIN[t.id], m = P.mastery(t.id); return '<a class="card x-erow" href="#/phil?tab=x-essay&e=' + e.id + '"><span class="e">' + t.ico + "</span><div><strong>" + esc(t.short) + '</strong><div class="small muted">' + esc(e.q.slice(0, 140)) + "…</div></div><div>" + chip(m.outline, "outline") + " " + chip(m.essay, "essay") + "</div></a>"; }).join("");
      h += '<h3 class="section-t">Combined questions</h3>' + X.essays.filter(function (e) { return e.combo; }).map(function (e) { return '<a class="card x-erow" href="#/phil?tab=x-essay&e=' + e.id + '"><span class="e">🔗</span><div><strong>' + e.combo.map(function (c) { return T[c].short; }).join(" + ") + '</strong><div class="small muted">' + esc(e.q.slice(0, 140)) + "…</div></div></a>"; }).join("");
      b.innerHTML = h; return;
    }
    var e = ESS[q.e]; if (!e) { b.innerHTML = '<div class="card">Not found. <a href="#/phil?tab=x-essay">Back</a></div>'; return; }
    var qi = +q.v || 0, qtext = qi ? e.alts[qi - 1] : e.q, last = s.e[e.id], lastO = s.o[e.id];
    var h2 = '<a class="btn sm ghost" href="#/phil?tab=x-essay">‹ All essays</a><div class="card"><div class="tiny lbl">' + T[e.topic].ico + " " + esc(T[e.topic].title) + " · PRACTICE QUESTION</div><h2 class=\"x-eq\">" + esc(qtext) + "</h2>" +
      (e.alts.length ? '<div class="row wrap small">Versions: ' + [e.q].concat(e.alts).map(function (_, i) { return '<a class="pill' + (i === qi ? " on" : "") + '" href="#/phil?tab=x-essay&e=' + e.id + "&v=" + i + '">' + (i ? "Alt " + i : "Main") + "</a>"; }).join("") + "</div>" : "") +
      '<div class="row wrap" style="margin-top:.5rem"><button class="btn primary" id="esOut">🧠 Outline from memory</button><button class="btn primary" id="esWrite">✍️ Write the full answer</button></div>' + (last ? '<div class="small muted">Last full essay: ' + last.score + "/" + last.of + "</div>" : "") + (lastO ? '<div class="small muted">Last outline: ' + lastO.score + "/" + lastO.of + "</div>" : "") + "</div>";
    h2 += '<div class="card"><h3>✅ Full-credit checklist</h3><ol class="small">' + e.check.map(function (c) { return "<li>" + esc(c[0]) + ' <span class="tiny muted">(taught in: ' + c[2].map(function (r) { return r[0] === "l" ? "lesson" : refLabel(r); }).map(esc).join(", ") + ")</span></li>"; }).join("") + "</ol></div>";
    h2 += '<div class="card"><h3>🗺️ Short outline</h3><ol>' + e.outline.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + '</ol><div class="x-mem">🧠 <strong>Memory aid:</strong> ' + esc(e.memory) + "</div></div>";
    h2 += '<details class="card"><summary><strong>📖 Model answer</strong> <span class="small muted">(' + e.model.split(/\s+/).length + " words — try first!)</span></summary>" + e.model.split("\n\n").map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</details>";
    h2 += '<div class="card"><h3>🏷️ Definitions to use</h3><ul class="small">' + e.defs.map(function (id) { var d = DEF[id]; return d ? "<li><strong>" + esc(d.t) + ":</strong> " + esc(d.d) + "</li>" : ""; }).join("") + '</ul><h3>💡 Reusable examples</h3><ul class="small">' + e.examples.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul><h3>🚫 Common mistakes</h3><ul class="small">' + e.mistakes.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul><h3>🪞 Self-assessment</h3><p class="small">' + esc(e.self) + "</p></div>";
    b.innerHTML = h2;
    b.querySelector("#esOut").onclick = function () { RUN = {key: "#/phil?tab=x-essay&run=outline&e1=" + e.id, items: [{k: "o", id: e.id}], i: 0, tally: {m: 0, p: 0, u: 0}}; location.hash = RUN.key; };
    b.querySelector("#esWrite").onclick = function () { writeEssay(b, e, qtext); };
  }
  function writeEssay(b, e, qtext) {
    var s = S(), key = e.id;
    b.innerHTML = '<a class="btn sm ghost" href="#/phil?tab=x-essay&e=' + e.id + '">‹ Back</a><div class="card"><div class="tiny lbl">WRITE WITHOUT LOOKING · saved automatically</div><h3>' + esc(qtext) + '</h3><p class="tiny muted">Aim: Definition → Explanation → Argument → Example → Objection/Comparison → Conclusion (adapt to the question). ~150–250 words is usually enough.</p><textarea id="esT" rows="14"></textarea><div class="row between"><span class="tiny muted" id="esW">0 words</span><button class="btn primary" id="esDone">Finished → grade with rubric</button></div></div>';
    var ta = b.querySelector("#esT"); ta.value = s.drafts[key] || "";
    function wc() { b.querySelector("#esW").textContent = (ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0) + " words"; }
    wc(); ta.oninput = function () { s.drafts[key] = ta.value; save(); wc(); };
    b.querySelector("#esDone").onclick = function () { gradeView(b, [{e: e, text: ta.value, q: qtext}], function (res) { s.e[e.id] = {score: res[0].score, of: res[0].of, ts: now()}; save(); }); };
  }
  /* rubric self-grading view (used by essay practice and simulated exams) */
  function gradeView(b, list, onSave, extraTop) {
    var h = (extraTop || "") + list.map(function (x, n) { var e = x.e;
      return '<div class="card x-grade" data-g="' + n + '"><div class="tiny lbl">' + T[e.topic].ico + ' GRADE YOURSELF — content and reasoning only (simple English is fine)</div><h3>' + esc(x.q) + '</h3><details class="more"><summary>Your answer (' + (x.text.trim() ? x.text.trim().split(/\s+/).length : 0) + ' words)</summary><div class="x-yours">' + esc(x.text).replace(/\n/g, "<br>") + "</div></details>" +
        '<div class="tiny lbl" style="margin-top:.5rem">RUBRIC — tick each point you really made</div>' + e.check.map(function (c, k) { var hit = hits(x.text, c[1]).some(function (z) { return z[1]; }); return '<label class="x-ck"><input type="checkbox" data-c="' + k + '"> ' + esc(c[0]) + (hit ? ' <span class="kwh y">keyword found</span>' : ' <span class="kwh n">no keyword match</span>') + "</label>"; }).join("") +
        '<div class="tiny lbl" style="margin-top:.5rem">INCORRECT CLAIMS — tick any mistake you made</div>' + e.mistakes.map(function (mm, k) { return '<label class="x-ck bad"><input type="checkbox" data-m="' + k + '"> ' + esc(mm) + "</label>"; }).join("") +
        F.ui.more("📖 Model answer to compare", e.model.split("\n\n").map(function (p) { return '<p class="small">' + esc(p) + "</p>"; }).join("")) + "</div>"; }).join("") +
      '<div class="card"><div class="row wrap"><button class="btn primary" id="grSave">Save my grades</button><button class="btn" id="grAI">📋 Copy answers + grading instructions for ChatGPT/Claude</button></div><p class="tiny muted">No AI is built into this site. The keyword labels only show whether a key word appears — your wording may differ and still be correct.</p><div id="grOut"></div></div>';
    b.innerHTML = h;
    b.querySelector("#grAI").onclick = function () { copy(aiPrompt(list)); };
    b.querySelector("#grSave").onclick = function () {
      var res = list.map(function (x, n) { var card = b.querySelector('[data-g="' + n + '"]'), e = x.e;
        var got = e.check.map(function (_, k) { return card.querySelector('[data-c="' + k + '"]').checked; });
        var wrongs = e.mistakes.filter(function (_, k) { return card.querySelector('[data-m="' + k + '"]').checked; });
        var score = Math.max(0, got.filter(Boolean).length - wrongs.length * 0.5);
        got.forEach(function (g, k) { if (!g) addSugg(e.topic, e.check[k][0], "Missing from your essay", "e:" + e.id + ":" + k); });
        return {e: e, got: got, wrongs: wrongs, score: score, of: e.check.length}; });
      onSave(res); save();
      b.querySelector("#grOut").innerHTML = res.map(function (r) { var miss = r.e.check.filter(function (_, k) { return !r.got[k]; });
        return '<div class="x-res"><strong>' + T[r.e.topic].ico + " " + esc(T[r.e.topic].short) + ": " + r.score + " / " + r.of + "</strong>" + (miss.length ? '<div class="small">Missing: ' + miss.map(function (c) { return esc(c[0]) + ' <a href="#/phil?tab=x-req&t=' + r.e.topic + '">(review)</a>'; }).join("; ") + "</div>" : '<div class="small">✓ Everything on the rubric.</div>') + (r.wrongs.length ? '<div class="small">Fix: ' + r.wrongs.map(esc).join("; ") + "</div>" : "") + "</div>"; }).join("") +
        '<p class="small">Missing points were added as <a href="#/phil?tab=x-card">index-card suggestions</a> (nothing is added without your OK).</p>';
      F.ui.toast("Grades saved", "good");
    };
  }
  function aiPrompt(list) {
    return "Please grade my philosophy exam answers (intro philosophy, Exam III). English is my second language: grade the philosophical content and reasoning, not style. For each answer: list what is correct, what is missing (use the rubric), any incorrect philosophical claims, and one concrete improvement. Do not rewrite the essay for me.\n\n" +
      list.map(function (x, n) { var e = x.e; return "=== ANSWER " + (n + 1) + " ===\nQUESTION: " + x.q + "\nRUBRIC (course content):\n" + e.check.map(function (c, k) { return (k + 1) + ". " + c[0]; }).join("\n") + "\nCOMMON MISTAKES TO CHECK:\n" + e.mistakes.map(function (m) { return "- " + m; }).join("\n") + "\nMY ANSWER:\n" + (x.text || "(blank)") + "\n"; }).join("\n") +
      (list.defs ? "\n=== DEFINITIONS ===\n" + list.defs.map(function (d) { return d.t + " — my answer: " + (d.ans || "(blank)") + "\n   course definition: " + d.d; }).join("\n") : "");
  }

  /* ======================= 6. SIMULATED EXAMS ======================= */
  function sim(b, q) {
    var s = S();
    if (s.cur && !s.cur.done) return takeExam(b);
    if (q.res) { var ex = s.exams.filter(function (x) { return x.id === q.res; })[0]; if (ex) return results(b, ex); }
    var c = s.cfg;
    var h = '<div class="card"><h2>📝 Simulated exam</h2><p class="small">Confirmed format: <strong>definitions</strong> + <strong>5 essay choices — you answer exactly 3</strong>. The number of definitions and the time limit are <strong>not confirmed</strong>, so you choose them. During the exam there are no hints, answers or rubrics. Answers save automatically.</p>' +
      '<div class="grid g2"><label>Number of definitions<input id="smN" type="number" min="0" max="20" value="' + c.defsN + '"></label><label>Timer<select id="smT">' + [[0, "No timer"], [45, "45 min"], [60, "60 min"], [75, "75 min (class length)"], [30, "30 min (short)"]].map(function (o) { return '<option value="' + o[0] + '"' + (+c.timer === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + '</select></label></div><label class="x-ck"><input type="checkbox" id="smC"' + (c.cardAllowed ? " checked" : "") + "> Allow my index card during the exam</label>" +
      '<div class="x-kinds">' + [["standard", "📘 Standard", "Representative: 5 essays from 5 different topic groups, random definitions."], ["weak", "🎯 Weakness", "Focuses on your weakest definitions and topic groups."], ["hard", "🔥 Hard", "Alternative wordings, combined questions and commonly-confused terms (still only exam topics)."]].map(function (k) { return '<button class="card x-kind" data-k="' + k[0] + '"><strong>' + k[1] + '</strong><span class="small muted">' + k[2] + "</span></button>"; }).join("") + "</div></div>";
    var done = s.exams.filter(function (x) { return x.done; });
    if (done.length) h += '<div class="card"><h3>Past simulations</h3><ul class="small">' + done.slice().reverse().map(function (x) { return '<li><a href="#/phil?tab=x-sim&res=' + x.id + '">' + esc(new Date(x.ts).toLocaleString()) + " · " + x.kind + "</a>" + (x.graded ? " · graded" : " · not graded yet") + "</li>"; }).join("") + "</ul></div>";
    b.innerHTML = h;
    b.querySelectorAll("[data-k]").forEach(function (x) { x.onclick = function () {
      c.defsN = Math.max(0, Math.min(20, +b.querySelector("#smN").value || 0)); c.timer = +b.querySelector("#smT").value; c.cardAllowed = b.querySelector("#smC").checked;
      s.cur = makeExam(x.getAttribute("data-k")); save(); takeExam(b); }; });
  }
  function makeExam(kind) {
    var s = S(), seed = now() % 100000;
    var weakT = ORDER.slice().sort(function (a, b) { var r = {none: 1, work: 0, near: 2, ready: 3}; var ma = P.mastery(a), mb = P.mastery(b); return (r[ma.overall] - r[mb.overall]) || (r[ma.essay] - r[mb.essay]); });
    var topics = kind === "weak" ? weakT.slice(0, 5) : shuffle(ORDER, seed).slice(0, 5);
    var essays = topics.map(function (tp, i) {
      var opts = X.essays.filter(function (e) { return e.topic === tp || (e.combo && e.combo.indexOf(tp) >= 0); });
      var e = kind === "hard" ? (opts.filter(function (x) { return x.combo; })[0] && i % 2 ? opts.filter(function (x) { return x.combo; })[0] : MAIN[tp]) : MAIN[tp];
      var v = kind === "hard" && e.alts.length ? 1 + (seed + i) % e.alts.length : kind === "standard" && e.alts.length && (seed + i) % 3 === 0 ? 1 + (seed + i) % e.alts.length : 0;
      return {eid: e.id, q: v ? e.alts[v - 1] : e.q, topic: tp};
    });
    var pool = X.defs.filter(function (d) { return d.req; });
    var defs;
    if (kind === "weak") defs = pool.slice().sort(function (a, b) { var r = function (d) { var x = s.d[d.id]; return !x ? 1 : x.s === "u" ? 0 : x.s === "p" ? 0.5 : 2; }; return r(a) - r(b); });
    else defs = shuffle(pool, seed + 3);
    defs = defs.slice(0, s.cfg.defsN).map(function (d) { return {id: d.id, hard: kind === "hard" && !!d.conf}; });
    return {id: "x" + now().toString(36), kind: kind, ts: now(), timer: s.cfg.timer, card: s.cfg.cardAllowed, defs: defs, essays: essays, chosen: [], ans: {d: {}, e: {}}, done: false};
  }
  function takeExam(b) {
    var s = S(), ex = s.cur;
    var h = '<div class="card x-exhead"><div><strong>📝 Simulated exam · ' + ex.kind + '</strong><div class="tiny muted">No hints. Saved automatically — you can refresh safely.</div></div><div class="row">' + (ex.timer ? '<span class="x-clock" id="exClock"></span>' : "") + (ex.card ? '<button class="btn sm" id="exCard">🗂️ My index card</button>' : "") + "</div></div>";
    if (ex.defs.length) h += '<div class="card"><h3>Part 1 — Definitions</h3>' + ex.defs.map(function (d, i) { var D0 = DEF[d.id]; return '<label class="x-dq"><span>' + (i + 1) + ". <strong>" + esc(D0.t) + "</strong>" + (d.hard ? " — define it and say how it differs from <em>" + esc(D0.conf) + "</em>" : "") + '</span><textarea rows="2" data-d="' + d.id + '"></textarea></label>'; }).join("") + "</div>";
    h += '<div class="card"><h3>Part 2 — Essays: choose exactly 3 of 5</h3><p class="small muted" id="exN"></p>' + ex.essays.map(function (e, i) { return '<div class="x-eopt"><label class="x-ck"><input type="checkbox" data-pick="' + i + '"' + (ex.chosen.indexOf(i) >= 0 ? " checked" : "") + "> <strong>Question " + (i + 1) + ".</strong> " + esc(e.q) + '</label><textarea rows="10" data-e="' + i + '"' + (ex.chosen.indexOf(i) >= 0 ? "" : " hidden") + ' placeholder="Your answer"></textarea></div>'; }).join("") + "</div>";
    h += '<div class="card row wrap"><button class="btn primary" id="exSubmit">Submit exam</button><button class="btn ghost" id="exQuit">Abandon</button></div>';
    b.innerHTML = h;
    b.querySelectorAll("[data-d]").forEach(function (t) { t.value = ex.ans.d[t.getAttribute("data-d")] || ""; t.oninput = function () { ex.ans.d[t.getAttribute("data-d")] = t.value; save(); }; });
    b.querySelectorAll("[data-e]").forEach(function (t) { t.value = ex.ans.e[t.getAttribute("data-e")] || ""; t.oninput = function () { ex.ans.e[t.getAttribute("data-e")] = t.value; save(); }; });
    function upd() { var n = ex.chosen.length; b.querySelector("#exN").textContent = n === 3 ? "✓ 3 questions chosen." : "Chosen: " + n + " / 3"; }
    upd();
    b.querySelectorAll("[data-pick]").forEach(function (c) { c.onchange = function () { var i = +c.getAttribute("data-pick");
      if (c.checked) { if (ex.chosen.length >= 3) { c.checked = false; F.ui.toast("You can only choose 3. Untick one first.", "bad"); return; } ex.chosen.push(i); } else ex.chosen = ex.chosen.filter(function (x) { return x !== i; });
      b.querySelector('[data-e="' + i + '"]').hidden = !c.checked; save(); upd(); }; });
    var cb = b.querySelector("#exCard"); if (cb) cb.onclick = function () { F.ui.modal("My index card", cardHtml(true), {wide: true}); };
    if (ex.timer) { var clk = b.querySelector("#exClock"), end = ex.ts + ex.timer * MIN; var tick = function () { var left = end - now(); if (!document.body.contains(clk)) { clearInterval(iv); return; } clk.textContent = left > 0 ? "⏱ " + Math.floor(left / MIN) + ":" + U.pad(Math.floor(left % MIN / 1000)) : "⏱ Time is up — finish your sentence and submit"; clk.classList.toggle("bad", left < 5 * MIN); }; var iv = setInterval(tick, 1000); tick(); F.cleanup = function () { clearInterval(iv); }; }
    b.querySelector("#exSubmit").onclick = function () { if (ex.chosen.length !== 3) { F.ui.toast("Choose exactly 3 essays before submitting", "bad"); return; } ex.done = true; ex.end = now(); s.exams.push(ex); s.cur = null; save(); location.hash = "#/phil?tab=x-sim&res=" + ex.id; };
    b.querySelector("#exQuit").onclick = function () { F.ui.confirm("Abandon this exam? Your answers in it will be deleted.", function () { s.cur = null; save(); sim(b, {}); }); };
  }
  function results(b, ex) {
    var s = S();
    var top = '<a class="btn sm ghost" href="#/phil?tab=x-sim">‹ Simulated exams</a><div class="card"><h2>Results — ' + ex.kind + " exam</h2><p class=\"small\">Time used: " + Math.round(((ex.end || ex.ts) - ex.ts) / MIN) + " min" + (ex.timer ? " of " + ex.timer : "") + '. Grade yourself honestly with the rubric: content and reasoning count, not fancy English.</p></div>';
    if (ex.defs.length) top += '<div class="card"><h3>Part 1 — Definitions</h3>' + ex.defs.map(function (d) { var D0 = DEF[d.id], a = ex.ans.d[d.id] || "", g = (ex.dg || {})[d.id];
      return '<div class="x-dr" data-dr="' + d.id + '"><div><strong>' + esc(D0.t) + '</strong></div><div class="small">Yours: ' + (a ? esc(a) : "<em>blank</em>") + '</div><div class="small x-ans">Course: ' + esc(D0.d) + "</div>" + hintHtml(a, D0.key) + '<div class="row"><button class="btn sm' + (g === "m" ? " on" : "") + '" data-dg="m">✓ Right</button><button class="btn sm' + (g === "p" ? " on" : "") + '" data-dg="p">≈ Partly</button><button class="btn sm' + (g === "u" ? " on" : "") + '" data-dg="u">✗ Wrong</button></div></div>'; }).join("") + "</div>";
    var list = ex.chosen.map(function (i) { var it = ex.essays[i]; return {e: ESS[it.eid], q: it.q, text: ex.ans.e[i] || "", topic: it.topic}; });
    list.defs = ex.defs.map(function (d) { return {t: DEF[d.id].t, d: DEF[d.id].d, ans: ex.ans.d[d.id]}; });
    gradeView(b, list, function (res) { ex.graded = true; ex.grades = ex.grades || {}; res.forEach(function (r, k) { ex.grades[list[k].topic] = {score: r.score, of: r.of, ts: now()}; }); }, top);
    b.querySelectorAll("[data-dr]").forEach(function (el) { el.querySelectorAll("[data-dg]").forEach(function (bt) { bt.onclick = function () { var id = el.getAttribute("data-dr"), g = bt.getAttribute("data-dg"); ex.dg = ex.dg || {}; ex.dg[id] = g; rate(S().d, id, g); el.querySelectorAll("[data-dg]").forEach(function (y) { y.classList.toggle("on", y === bt); }); }; }); });
    var unchosen = ex.essays.filter(function (_, i) { return ex.chosen.indexOf(i) < 0; });
    var extra = document.createElement("div"); extra.className = "card";
    extra.innerHTML = '<h3>The 2 questions you skipped</h3><ul class="small">' + unchosen.map(function (e) { return "<li>" + esc(e.q) + ' — <a href="#/phil?tab=x-essay&e=' + e.eid + '">outline & model</a></li>'; }).join("") + '</ul><p class="small">Next: <a href="#/phil?tab=x-dash&run=weak&r=' + now() + '">retest what you missed</a> · <a href="#/phil?tab=x-card">review card suggestions</a></p>';
    b.appendChild(extra);
  }

  /* ======================= 7. INDEX CARD ======================= */
  var SIZES = {"3x5": [5, 3], "4x6": [6, 4]};
  function cardState() {
    var s = S();
    if (!s.card) s.card = {preset: "3x5", w: 5, h: 3, sides: 2, font: 7.5, line: 1.15, expanded: false, hand: false, items: X.card.map(function (c, i) { return {id: "c" + i, topic: c.topic, side: c.side, t: c.t, on: true}; })};
    return s.card;
  }
  function sideItems(c, side) {
    var it = c.items.filter(function (x) { return x.on && (c.sides === 1 ? true : x.side === side); });
    return ORDER.map(function (tp) { return [tp, it.filter(function (x) { return x.topic === tp; })]; }).filter(function (g) { return g[1].length; });
  }
  function cardFace(c, side, scale) {
    var groups = sideItems(c, side), sc = scale || 1;
    return '<div class="xc-face" style="width:' + c.w * sc + "in;height:" + c.h * sc + "in;font-size:" + c.font * sc + "pt;line-height:" + c.line + (c.hand ? ";font-family:'Comic Sans MS','Bradley Hand',cursive" : "") + '" data-side="' + side + '">' +
      groups.map(function (g) { return '<div class="xc-g"><b>' + esc(T[g[0]].short.toUpperCase()) + "</b> " + g[1].map(function (x) { return esc(x.t); }).join(" ¦ ") + (c.expanded && MAIN[g[0]] ? ' <i>[' + esc(MAIN[g[0]].memory) + "]</i>" : "") + "</div>"; }).join("") + "</div>";
  }
  function cardHtml(readonly) {
    var c = cardState();
    return '<div class="xc-wrap">' + '<div><div class="tiny lbl">FRONT</div>' + cardFace(c, "F") + "</div>" + (c.sides === 2 ? '<div><div class="tiny lbl">BACK</div>' + cardFace(c, "B") + "</div>" : "") + "</div>";
  }
  function card(b, q) {
    var s = S(), c = cardState();
    if (q.view === "final") {
      b.innerHTML = '<a class="btn sm ghost" href="#/phil?tab=x-card">‹ Edit card</a><div class="card"><h2>🔍 Final review — exactly what is on your card</h2><p class="small">Shown at real size (' + c.w + "×" + c.h + ' in). Read every line once: can you expand each abbreviation into a full sentence?</p>' + cardHtml(true) + '<p class="small" id="ovf"></p></div>';
      s.seen.cardFinal = now(); save(); checkOverflow(b); return;
    }
    if (q.view === "hand") {
      b.innerHTML = '<a class="btn sm ghost" href="#/phil?tab=x-card">‹ Edit card</a><div class="card x-hand"><h2>✍️ Handwriting reference</h2><p class="small">Copy this by hand. Grouped by side and topic, one line per item.</p>' + ["F", "B"].filter(function (sd) { return c.sides === 2 || sd === "F"; }).map(function (sd) { return "<h3>" + (sd === "F" ? "FRONT" : "BACK") + "</h3>" + sideItems(c, sd).map(function (g) { return "<h4>" + T[g[0]].ico + " " + esc(T[g[0]].short) + "</h4><ol>" + g[1].map(function (x) { return "<li>" + esc(x.t) + "</li>"; }).join("") + "</ol>"; }).join(""); }).join("") + "</div>";
      return;
    }
    var sugg = s.sugg.filter(function (x) { return !x.done; });
    var h = '<div class="card"><h2>🗂️ Index card</h2><p class="small">Check your professor’s rules (size, one or both sides, printed or handwritten). Default layout: <strong>front</strong> = Relativism · Utilitarianism · Kant · Virtue ethics; <strong>back</strong> = Plato & Du Bois · Mill · Socrates & MLK · Wolf.</p>' +
      '<div class="xc-opts"><label>Size<select id="cS"><option value="3x5">3×5 in</option><option value="4x6">4×6 in</option><option value="custom">Custom</option></select></label><label class="xc-cus"' + (c.preset === "custom" ? "" : " hidden") + '>W (in)<input id="cW" type="number" step="0.1" min="2" max="9" value="' + c.w + '"></label><label class="xc-cus"' + (c.preset === "custom" ? "" : " hidden") + '>H (in)<input id="cH" type="number" step="0.1" min="2" max="9" value="' + c.h + '"></label>' +
      '<label>Sides<select id="cSd"><option value="2">Both sides</option><option value="1">One side only</option></select></label><label>Font (pt)<input id="cF" type="number" step="0.5" min="4" max="14" value="' + c.font + '"></label><label>Spacing<input id="cL" type="number" step="0.05" min="1" max="2" value="' + c.line + '"></label>' +
      '<label class="x-ck"><input type="checkbox" id="cE"' + (c.expanded ? " checked" : "") + '> Expanded (adds essay memory aids)</label><label class="x-ck"><input type="checkbox" id="cHw"' + (c.hand ? " checked" : "") + "> Handwritten-style preview</label></div>" +
      '<div class="row wrap"><a class="btn" href="#/phil?tab=x-card&view=final">🔍 Final review</a><button class="btn" id="cPrint">🖨️ Print (real size)</button><button class="btn" id="cCopy">📋 Copy all text</button><a class="btn" href="#/phil?tab=x-card&view=hand">✍️ Handwriting reference</a><button class="btn ghost" id="cReset">↺ Reset to comprehensive default</button></div></div>';
    if (sugg.length) h += '<div class="card x-sugg"><h3>💡 Suggested additions from your mistakes (' + sugg.length + ')</h3><p class="tiny muted">Nothing is added until you click Add.</p>' + sugg.slice(-12).reverse().map(function (x) { return '<div class="sug"><span class="small">' + T[x.topic].ico + " " + esc(x.t) + ' <span class="tiny muted">— ' + esc(x.why) + '</span></span><button class="btn sm" data-sa="' + esc(x.key) + '">+ Add</button><button class="btn sm ghost" data-sx="' + esc(x.key) + '">✕</button></div>'; }).join("") + "</div>";
    var known = c.items.filter(function (x) { return x.ref && x.on && ((x.ref[0] === "d" && s.d[x.ref.slice(2)] && s.d[x.ref.slice(2)].hist && s.d[x.ref.slice(2)].hist.slice(-2).join("") === "mm") || (x.ref[0] === "a" && s.a[x.ref.slice(2)] && s.a[x.ref.slice(2)].hist && s.a[x.ref.slice(2)].hist.slice(-2).join("") === "mm")); });
    if (known.length) h += '<div class="card"><h3>✂️ You now know these well — remove to save space?</h3>' + known.map(function (x) { return '<div class="sug"><span class="small">' + esc(x.t) + '</span><button class="btn sm" data-off="' + x.id + '">Remove</button></div>'; }).join("") + "</div>";
    h += '<div class="card"><h3>Preview (real size on paper)</h3>' + cardHtml() + '<p class="small" id="ovf"></p></div>';
    h += '<div class="card"><h3>Edit items</h3><p class="tiny muted">Abbreviations are fine — but make sure you can expand every one.</p>' + X.topics.map(function (t) { var its = c.items.filter(function (x) { return x.topic === t.id; });
      return '<h4>' + t.ico + " " + esc(t.short) + '</h4>' + its.map(function (x) { return '<div class="ci"><input type="checkbox" data-on="' + x.id + '"' + (x.on ? " checked" : "") + ' title="Show on card"><textarea data-it="' + x.id + '" rows="2">' + esc(x.t) + '</textarea><div class="ci-b"><select data-sd="' + x.id + '"><option value="F"' + (x.side === "F" ? " selected" : "") + '>Front</option><option value="B"' + (x.side === "B" ? " selected" : "") + '>Back</option></select><button class="btn sm ghost" data-del="' + x.id + '" title="Delete">✕</button></div></div>'; }).join("") + '<button class="btn sm" data-add="' + t.id + '">+ Add item</button>'; }).join("") + "</div>";
    b.innerHTML = h;
    b.querySelector("#cS").value = c.preset; b.querySelector("#cSd").value = String(c.sides);
    function redraw() { save(); card(b, q); }
    b.querySelector("#cS").onchange = function () { c.preset = this.value; if (SIZES[c.preset]) { c.w = SIZES[c.preset][0]; c.h = SIZES[c.preset][1]; } redraw(); };
    ["cW", "cH", "cF", "cL"].forEach(function (id) { b.querySelector("#" + id).onchange = function () { var v = +this.value; if (!(v > 0)) return; if (id === "cW") c.w = v; if (id === "cH") c.h = v; if (id === "cF") c.font = v; if (id === "cL") c.line = v; redraw(); }; });
    b.querySelector("#cSd").onchange = function () { c.sides = +this.value; redraw(); };
    b.querySelector("#cE").onchange = function () { c.expanded = this.checked; redraw(); };
    b.querySelector("#cHw").onchange = function () { c.hand = this.checked; redraw(); };
    b.querySelector("#cReset").onclick = function () { F.ui.confirm("Replace your card with the comprehensive default? Your edits and added items will be removed.", function () { var keep = {preset: c.preset, w: c.w, h: c.h, sides: c.sides, font: c.font, line: c.line}; s.card = null; var n = cardState(); Object.keys(keep).forEach(function (k) { n[k] = keep[k]; }); redraw(); }); };
    b.querySelector("#cCopy").onclick = function () { copy(["F", "B"].filter(function (sd) { return c.sides === 2 || sd === "F"; }).map(function (sd) { return (sd === "F" ? "FRONT" : "BACK") + "\n" + sideItems(c, sd).map(function (g) { return T[g[0]].short.toUpperCase() + "\n" + g[1].map(function (x) { return "- " + x.t; }).join("\n"); }).join("\n"); }).join("\n\n")); };
    b.querySelector("#cPrint").onclick = function () {
      var pc = document.getElementById("printCard"); if (!pc) { pc = document.createElement("div"); pc.id = "printCard"; document.body.appendChild(pc); }
      pc.innerHTML = ["F", "B"].filter(function (sd) { return c.sides === 2 || sd === "F"; }).map(function (sd) { return '<div class="xc-print">' + cardFace(c, sd) + '<div class="xc-cut">' + (sd === "F" ? "FRONT" : "BACK") + " · " + c.w + "×" + c.h + " in · cut along the border</div></div>"; }).join("");
      document.body.classList.add("print-card"); window.print(); setTimeout(function () { document.body.classList.remove("print-card"); }, 800);
    };
    b.querySelectorAll("[data-it]").forEach(function (t) { t.onchange = function () { var x = c.items.filter(function (y) { return y.id === t.getAttribute("data-it"); })[0]; x.t = t.value; redraw(); }; });
    b.querySelectorAll("[data-on]").forEach(function (t) { t.onchange = function () { c.items.filter(function (y) { return y.id === t.getAttribute("data-on"); })[0].on = t.checked; redraw(); }; });
    b.querySelectorAll("[data-sd]").forEach(function (t) { t.onchange = function () { c.items.filter(function (y) { return y.id === t.getAttribute("data-sd"); })[0].side = t.value; redraw(); }; });
    b.querySelectorAll("[data-del]").forEach(function (t) { t.onclick = function () { var id = t.getAttribute("data-del"); F.ui.confirm("Delete this item from your card?", function () { c.items = c.items.filter(function (y) { return y.id !== id; }); redraw(); }); }; });
    b.querySelectorAll("[data-add]").forEach(function (t) { t.onclick = function () { var tp = t.getAttribute("data-add"); c.items.push({id: "u" + now().toString(36), topic: tp, side: T[tp].side, t: "New item", on: true}); redraw(); }; });
    b.querySelectorAll("[data-off]").forEach(function (t) { t.onclick = function () { c.items.filter(function (y) { return y.id === t.getAttribute("data-off"); })[0].on = false; redraw(); }; });
    b.querySelectorAll("[data-sa]").forEach(function (t) { t.onclick = function () { var x = s.sugg.filter(function (y) { return y.key === t.getAttribute("data-sa"); })[0]; c.items.push({id: "s" + now().toString(36), topic: x.topic, side: T[x.topic].side, t: x.t, on: true, ref: x.key}); x.done = true; redraw(); }; });
    b.querySelectorAll("[data-sx]").forEach(function (t) { t.onclick = function () { var x = s.sugg.filter(function (y) { return y.key === t.getAttribute("data-sx"); })[0]; x.done = true; redraw(); }; });
    checkOverflow(b);
  }
  function checkOverflow(b) {
    var out = b.querySelector("#ovf"); if (!out) return;
    var faces = b.querySelectorAll(".xc-face"), msgs = [];
    faces.forEach(function (f) { var over = f.scrollHeight > f.clientHeight + 1; f.classList.toggle("over", over); if (over) msgs.push((f.getAttribute("data-side") === "F" ? "Front" : "Back") + " overflows by about " + Math.round((f.scrollHeight - f.clientHeight) / f.clientHeight * 100) + "%"); });
    out.innerHTML = msgs.length ? "⚠️ " + msgs.join(" · ") + " — shorten items, turn some off, or reduce the font." : "✓ Everything fits.";
    S().seen.cardFits = !msgs.length; save();
  }

  /* ======================= 8. AM I READY FOR TOMORROW? ======================= */
  function ready(b) {
    var s = S();
    var reqD = X.defs.filter(function (d) { return d.req; }), missD = reqD.filter(function (d) { return !(s.d[d.id] && s.d[d.id].s === "m"); });
    var argL = X.args.filter(function (a) { return LISTS.indexOf(a.id) < 0; }), missA = argL.filter(function (a) { return !(s.a[a.id] && s.a[a.id].s === "m"); });
    var lists = X.args.filter(function (a) { return LISTS.indexOf(a.id) >= 0; }), missL = lists.filter(function (a) { return !(s.a[a.id] && s.a[a.id].s === "m"); });
    var qa = X.apps.map(function (x) { return s.ap["q:" + x.id]; }).filter(Boolean), qok = qa.filter(function (x) { return x.ok; }).length;
    var mc = X.millCases.map(function (x) { return s.ap["m:" + x.id]; }).filter(Boolean), aceOk = X.ace.filter(function (x) { return s.ap["k:" + x.id] && s.ap["k:" + x.id].ok; }).length;
    var essReady = ORDER.filter(function (tp) { return P.mastery(tp).essay === "ready"; });
    var simOk = s.exams.filter(function (x) { return x.done && x.graded && Object.keys(x.grades || {}).length === 3 && Object.keys(x.grades).every(function (k) { return x.grades[k].score / x.grades[k].of >= 0.7; }); }).length;
    var rows = [
      ["Define every required term", !missD.length, missD.length + " of " + reqD.length + " not yet mastered", missD.slice(0, 8).map(function (d) { return d.t; }), "#/phil?tab=x-defs&run=defs&n=" + Math.min(15, missD.length || 1) + "&r=" + now(), "Recall these terms"],
      ["Explain every required argument", !missA.length, missA.length + " of " + argL.length + " not yet rebuilt correctly", missA.slice(0, 6).map(function (a) { return a.name; }), "#/phil?tab=x-args&run=args&only=" + (missA.some(function (a) { return s.a[a.id]; }) ? "weak" : "") + "&n=8&r=" + now(), "Rebuild weak arguments"],
      ["Reproduce the numbered lists", !missL.length, missL.length + " of " + lists.length + " lists not yet mastered", missL.slice(0, 6).map(function (a) { return a.name; }), "#/phil?tab=x-args&run=args&lists=1&n=18&r=" + now(), "Drill the lists"],
      ["Distinguish commonly confused concepts", qa.length >= 12 && qok / qa.length >= 0.8, qa.length ? qok + " / " + qa.length + " correct (need ≥12 answered, ≥80%)" : "not tried yet", [], "#/phil?tab=x-args&view=apply", "Do the distinction questions"],
      ["Apply theories to new examples", mc.length >= 8 && mc.filter(function (x) { return x.ok; }).length / mc.length >= 0.8 && aceOk >= 3, "Mill cases " + mc.filter(function (x) { return x.ok; }).length + "/" + mc.length + " · Kant A.C.E. correct: " + aceOk, [], "#/phil?tab=x-args&view=apply&t=mill", "Mill + Kant trainers"],
      ["Construct complete essay answers", essReady.length >= 3, essReady.length + " topic groups graded ≥80% on the rubric" + (essReady.length ? " (" + essReady.map(function (tp) { return T[tp].short; }).join(", ") + ")" : ""), ORDER.filter(function (tp) { return essReady.indexOf(tp) < 0; }).map(function (tp) { return T[tp].short; }), "#/phil?tab=x-essay", "Write one essay now"],
      ["Answer 3 essays from a varied 5-question simulation", simOk > 0, simOk ? simOk + " simulation(s) with all 3 essays ≥70%" : "no graded simulation with 3 strong essays yet", [], "#/phil?tab=x-sim", "Take a simulated exam"],
      ["Use my index card efficiently", !!s.seen.cardFinal && s.seen.cardFits !== false, (s.seen.cardFits === false ? "card overflows · " : "") + (s.seen.cardFinal ? "final review done" : "final review not done yet"), [], "#/phil?tab=x-card&view=final", "Check the card"]
    ];
    var pass = rows.filter(function (r) { return r[1]; }).length;
    var h = '<div class="card"><h2>✅ Am I ready for tomorrow?</h2><p class="small">Passed <strong>' + pass + " / " + rows.length + '</strong> requirements. Each one is checked from what you recalled or wrote without looking. This is not a grade prediction.</p></div>' +
      rows.map(function (r) { return '<div class="card x-req ' + (r[1] ? "ok" : "no") + '"><div class="row between"><strong>' + (r[1] ? "✅ " : "❌ ") + esc(r[0]) + '</strong>' + (r[1] ? "" : '<a class="btn sm primary" href="' + r[4] + '">' + esc(r[5]) + " →</a>") + '</div><div class="small muted">' + esc(r[2]) + "</div>" + (!r[1] && r[3].length ? '<div class="small">Still weak: ' + r[3].map(esc).join(" · ") + "</div>" : "") + "</div>"; }).join("");
    b.innerHTML = h;
  }

  /* ======================= view hook ======================= */
  P.isTab = function (tab) { return !tab || /^x-/.test(tab); };
})();

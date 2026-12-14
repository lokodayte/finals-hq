// Merge rules of js/records.js: nothing lost, nothing counted twice. Run: npm test (see docs/CLOUD-SYNC.md)
const {device, ok, done} = require("./device.js"), J = x => JSON.parse(JSON.stringify(x));
const d = device(), F = d.F, R = F.Rec, S = F.S;
const C = pr => { const o = {pr, conf: [], ex: [], conflict: (k, kept, other) => o.conf.push({k, kept, other}), extra: (k, v) => o.ex.push({k, v})}; return o; };
/* two-way sync of complete states through records, like the real client does, with an in-memory "cloud" */
function syncStates(base, cloud, st, pr) {
  const now = R.split(st), conf = [], keys = new Set([...Object.keys(now), ...Object.keys(cloud)]);
  keys.forEach(k => { const m = R.merge(k, base[k], now[k], cloud[k], {pr: !!pr, conflict: (kk, a, b) => conf.push({k: kk, kept: a, other: b}), extra: (kk, v) => { cloud[kk] = J(v); R.put(st, kk, v); }}); if (m === undefined) { delete cloud[k]; delete base[k]; } else { cloud[k] = J(m); base[k] = J(m); } if (!R.eq(m, now[k])) R.put(st, k, m); });
  R.finish(st); return conf;
}
// ---------------- a state with something of every kind
function full(st, tag, t0) {
  const g = st.gym, w = st.wb;
  st.attempts.push({qid: "q1", subject: "stats", topic: "normal", score: 0, ts: t0, mode: "practice"}, {qid: "q2", subject: "stats", topic: "normal", score: 1, ts: t0 + 5, mode: "practice"});
  st.mistakes.q1 = {qid: "q1", subject: "stats", count: 1, first: t0, last: t0, reviews: [{date: "2026-12-10", done: false}], okDays: [], mastered: false};
  st.cards["sc-1"] = {last: t0, due: "2026-12-12", firstSeen: "2026-12-01", lapses: 1, iv: 2};
  st.sessions.push({id: "ses-" + tag, subject: "stats", start: t0, end: t0 + 6e5, minutes: 10});
  st.examHistory.push({id: "ex-" + tag, subject: "stats", end: t0, resp: {q1: {a: 1}}});
  st.notes["n-" + tag] = "note " + tag; st.starred["s-" + tag] = true; st.ai = st.ai || {v: 1, exports: {}, grades: {}}; st.ai.grades["official"] = {ts: t0, by: "AI " + tag, q: {}};
  w.att.push({id: "wa-" + tag, qid: "o1", set: "official", ts: t0, vals: {a: {x: "0.5"}}, parts: {a: {st: "ok", rub: null}}});
  w.drafts["practice:p-" + tag] = {vals: {a: {x: "1.2"}}, ts: t0}; w.exams.push({id: "wx-" + tag, set: "A", start: t0, done: true, answers: {a: {a: {x: "1"}}}, res: {}});
  g.ex["e-" + tag] = {tries: 2, fails: 1, runs: 4, solved: true, indep: true, everSol: false, assistedSolve: false, att: null, firstTs: t0, lastTs: t0, lastIndepN: 3};
  g.log.push({id: "e-" + tag, ts: t0, ev: "submit", pass: false}, {id: "e-" + tag, ts: t0 + 9, ev: "submit", pass: true}); g.drafts["w-" + tag] = "print('" + tag + "')";
  g.timeDev[tag] = {"2026-12-10": 600}; g.fa.push({id: "fa-" + tag, ts: t0}); g.trace.push({id: "tr-" + tag, ts: t0}); g.paper.push({id: "pa-" + tag, ts: t0, ex: "x"}); g.pexams.push({id: "px-" + tag, start: t0, done: true}); g.exams.push({id: "pf1", ts: t0, score: 1}); g.sessHist.push({id: "gs-" + tag, start: t0, done: ["a"]});
  R.finish(st); return st;
}
// 1. split → put into an empty state gives the same data
const a = full(J(S), "mac", 1e12), recs = R.split(a), e = J(F.store.fresh()); F.G.ensure(e); F.WB.ensure(e); Object.keys(recs).forEach(k => R.put(e, k, recs[k])); R.finish(e);
const strip = s => { s = J(s); delete s.deviceId; delete s.created; if (s.gym) { delete s.gym.created; Object.keys(s.gym.timeDev).forEach(k => Object.keys(s.gym.timeDev[k]).length || delete s.gym.timeDev[k]); } Object.keys(R.DEVICE_SETTINGS).forEach(k => delete s.settings[k]); return s; };
Object.keys(strip(a)).forEach(k => ok(R.eq(strip(a)[k], strip(e)[k]), "round trip of " + k + "\n   " + R.canon(strip(a)[k]).slice(0, 300) + "\n   " + R.canon(strip(e)[k]).slice(0, 300)));
Object.keys(recs).forEach(k => ok(R.known(k), "known key " + k)); ok(Object.keys(recs).every(k => k.length < 300), "key length");
ok(!Object.keys(recs).some(k => /^pf\/(theme|sidebar|sound|ink)$|^gs\/(font|ref)/.test(k)), "device preferences stay on the device");
// 2. Mac with progress, empty iPad: nothing lost on the cloud side, iPad gets everything
const mac = full(J(S), "mac", 1e12), cloud = {}, bm = {}, ipad = J(F.store.fresh()); F.G.ensure(ipad); F.WB.ensure(ipad);
syncStates(bm, cloud, mac); const before = R.canon(cloud), bi = {}; let cf = syncStates(bi, cloud, ipad);
ok(cf.length === 0, "empty device: no conflicts " + J(cf.map(x => x.k))); ok(R.eq(R.count(mac), R.count(ipad)), "empty iPad has everything: " + J(R.count(ipad))); ok(R.hasProgress(ipad), "progress");
Object.keys(JSON.parse(before)).forEach(k => ok(cloud[k] !== undefined, "cloud still has " + k));
// 3. both devices work offline, then sync in turns — repeated syncs change nothing
full(mac, "mac2", 1e12 + 1e7); full(ipad, "pad", 1e12 + 2e7); mac.wb.drafts["practice:same"] = {vals: {a: {x: "1"}, b: {x: "left"}}, ts: 1}; ipad.wb.drafts["practice:same"] = {vals: {a: {x: "2"}}, ts: 2};
syncStates(bm, cloud, mac); cf = syncStates(bi, cloud, ipad, true); syncStates(bm, cloud, mac, true);
ok(cf.filter(c => c.k === "wd/practice:same").length === 1 && J(cf).some(c => c.other.vals.a.x === "1"), "conflicting answer: other version is reported"); ok(mac.wb.drafts["practice:same"].vals.b.x === "left" && mac.wb.drafts["practice:same"].vals.a.x === "2", "answer parts typed on different devices are joined");
["att", "exams"].forEach(k => ok(mac.wb[k].length === 3 && ipad.wb[k].length === 3, "three " + k)); ok(mac.sessions.length === 3, "sessions"); ok(mac.gym.log.length === 6 && ipad.gym.log.length === 6, "log"); ok(mac.gym.exams.length === 3, "three attempts at the same exam all kept");
ok(Object.values(mac.gym.time).reduce((x, y) => x + y, 0) === 1800, "study time is the sum over devices"); const snap = R.canon(R.split(mac));
for (let i = 0; i < 5; i++) { syncStates(bm, cloud, mac, i % 2); syncStates(bi, cloud, ipad, i % 2); }
ok(R.canon(R.split(mac)) === snap, "repeated sync does not change or inflate anything"); ok(R.eq(strip(mac), strip(ipad)), "both devices are equal");
// 4. same exercise on both: counters not summed, time-log decides; help is remembered
{ const l = {tries: 3, fails: 2, runs: 9, solved: false, indep: false, att: {start: 5, hints: 2, sol: false, fails: 2, done: false}, firstTs: 1, lastTs: 9, lastIndepN: null}, r = {tries: 2, fails: 0, runs: 3, solved: true, indep: true, att: {start: 5, hints: 0, sol: false, fails: 0, done: true}, firstTs: 2, lastTs: 8, lastIndepN: 4}, m = R.merge("ge/x", undefined, l, r, C(true)); ok(m.tries === 3 && m.solved && m.indep && m.att.hints === 2 && m.att.done && m.lastIndepN === 4 && m.firstTs === 1, "exercise record"); }
// 5. deletion travels, but never removes results; an edit beats a deletion
ok(R.merge("tk/a", {id: "a"}, undefined, {id: "a"}, C()) === undefined, "deleted task is deleted"); ok(R.merge("tk/a", {id: "a"}, undefined, {id: "a", title: "new"}, C()).title === "new", "edit beats deletion");
ok(R.merge("wa/a", {id: "a"}, undefined, {id: "a"}, C()).id === "a", "an answer is never deleted by a merge"); ok(R.outgoing("wa/a", {id: "a"}, undefined).heal && !R.outgoing("wa/a", {id: "a"}, undefined).del, "a missing result is restored, not deleted in the cloud"); ok(R.outgoing("tk/a", {id: "a"}, undefined).del, "a deleted task is sent");
ok(R.merge("wd/a", {vals: {a: "1"}, ts: 1}, {vals: {a: "1"}, ts: 1}, undefined, C()) === undefined, "cleared draft is cleared"); ok(R.merge("tk/a", {id: "a", done: true}, {id: "a", done: false}, {id: "a", done: true}, C()).done === false, "un-ticking a task travels");
// 6. code changed on both sides: newer wins, other kept
{ const c = C(true); ok(R.merge("gw/x", "a", "b", "c", c) === "c" && c.conf[0].other === "b", "code conflict, cloud newer"); const c2 = C(false); ok(R.merge("gw/x", "a", "b", "c", c2) === "b" && c2.conf[0].other === "c", "code conflict, device newer"); const c3 = C(true); ok(R.merge("gw/x", "a", "a", "c", c3) === "c" && !c3.conf.length, "only one side changed: no conflict"); }
// 7. exam submitted on one device, typed on the other
{ const c = C(true), b = {id: "e", start: 1, answers: {q: {a: "1"}}}, l = {id: "e", start: 1, answers: {q: {a: "1"}, z: {a: "7"}}, touched: {z: 5}}, r = {id: "e", start: 1, answers: {q: {a: "2"}}, done: true, end: 9}, m = R.merge("wx/e", b, l, r, c); ok(m.done && m.answers.q.a === "2" && !m.answers.z, "submitted exam stays as submitted"); ok(c.conf.length === 1 && c.conf[0].other.z.a === "7", "later answers are kept as a copy");
  const c2 = C(false), m2 = R.merge("wx/e", b, {...l, answers: {q: {a: "3"}, z: {a: "7"}}, touched: {q: 10, z: 5}}, {...r, done: false, end: null, touched: {q: 20}}, c2); ok(m2.answers.q.a === "2" && m2.answers.z.a === "7" && c2.conf[0].other.a === "3", "open exam: newest answer per question"); }
// 8. sessions, timer, flashcards, AI grades, mistakes
{ const c = C(true), m = R.merge("now-wbs", undefined, {id: "s1", start: 1, done: ["a"], left: 1}, {id: "s2", start: 5, done: []}, c); ok(m.id === "s2" && c.ex[0].k === "wh/s1", "older open session goes to the history"); ok(J(R.merge("now-wbs", {id: "s", done: []}, {id: "s", done: ["a"], cur: "b"}, {id: "s", done: ["b"], cur: "c"}, C(false)).done).length === 2, "session progress is joined"); ok(R.merge("now-wbs", {id: "s", done: []}, null, {id: "s", done: ["a"]}, C()) === null, "a finished session stays finished");
  ok(R.merge("ca/x", undefined, {last: 5, iv: 9, lapses: 0, firstSeen: 2}, {last: 7, iv: 1, lapses: 2, firstSeen: 3}, C()).iv === 1, "flashcard: last review wins");
  const g = R.merge("ag/official", undefined, {ts: 5, by: "A", q: {}}, {ts: 9, by: "B", q: {}}, C()); ok(g.by === "B" && g.prev.length === 1 && g.prev[0].by === "A", "older AI grading goes to the history"); const g2 = R.merge("ag/official", undefined, g, {ts: 5, by: "A", q: {}}, C()); ok(R.eq(g, g2), "AI grading merge is stable");
  const mi = R.merge("mi/q", undefined, {count: 2, first: 1, last: 100, reviews: [{date: "a", done: true, ok: true}], okDays: ["2026-12-13"], mastered: true, masteredAt: 7}, {count: 1, first: 2, last: 100, reviews: [{date: "a", done: false}], okDays: [], mastered: false}, C(true)); ok(mi.mastered && mi.reviews[0].done && mi.okDays.length === 1 && mi.count === 2, "mistake review progress is kept"); }
// 9. in-place updates keep references used by open pages
{ const st = J(mac), ex = st.wb.exams[0], dr = st.gym.drafts; R.put(st, "wx/" + ex.id, {...J(ex), note: "x"}); ok(st.wb.exams[0] === ex && ex.note === "x", "object identity"); R.put(st, "gw/new", "1"); ok(st.gym.drafts === dr && dr.new === "1", "map identity"); }
{ const st = J(mac); st.wb.exams.push({id: "wx-open", start: 5, done: false, answers: {}}); st.wb.active = st.wb.exams[st.wb.exams.length - 1]; const r = R.split(st); ok(R.eq(r["now-wbx"], {id: "wx-open"}), "open exam is a pointer"); const t = J(F.store.fresh()); F.G.ensure(t); F.WB.ensure(t); Object.keys(r).forEach(k => R.put(t, k, r[k])); R.finish(t); ok(t.wb.active && t.wb.active === t.wb.exams.find(e => e.id === "wx-open"), "open exam is linked again"); }
// 10. random: any order of syncs gives the same result on all devices and loses no result
let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
for (let round = 0; round < 25; round++) {
  const cl = {}, dev = [0, 1, 2].map(i => { const s = J(F.store.fresh()); F.G.ensure(s); F.WB.ensure(s); return {s, b: R.defaults(), i}; }); let made = 0, t = 1e12;
  for (let k = 0; k < 30; k++) { const x = dev[rnd(3)]; if (rnd(3)) { t += 1000 * (1 + rnd(9)); made++; const id = "r" + round + "-" + k; x.s.wb.att.push({id, qid: "o" + rnd(5), set: "official", ts: t, vals: {}, parts: {}}); x.s.gym.log.push({id: "e" + rnd(4), ts: t, ev: "submit", pass: !!rnd(2)}); x.s.gym.drafts["d" + rnd(3)] = id; x.s.gym.timeDev["d" + x.i] = {"2026-12-14": ((x.s.gym.timeDev["d" + x.i] || {})["2026-12-14"] || 0) + 10}; } else syncStates(x.b, cl, x.s, rnd(2)); }
  for (let p = 0; p < 3; p++) dev.forEach(x => syncStates(x.b, cl, x.s, 1));
  ok(dev.every(x => x.s.wb.att.length === made && x.s.gym.log.length === made && Object.values(x.s.gym.time).reduce((a, b) => a + b, 0) === made * 10), "random round " + round + ": every answer exactly once"); ok(dev.every(x => R.eq(R.split(x.s), R.split(dev[0].s))), "random round " + round + ": devices equal");
}
done("records");

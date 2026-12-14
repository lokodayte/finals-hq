// Worksheets: handwriting on two different printed pages is never joined; same page is joined as before
const { device, ok, done } = require("./device.js"), { F } = device(), M = F.Cloud.mergeInk, pr = F.Cloud.inkPrint;
const st = x => ({t: "pen", c: "#000", w: 2, p: [x, x, 0.5, x + 9, x + 9, 0.5]}), doc = (ws, up, ...p) => ({id: "a", v: 1, created: 1, updated: up, meta: ws ? {ws} : {}, ...(ws ? {ws: {id: ws, pages: ["", ""]}} : {}), paper: {type: "code"}, pages: p.map(s => ({s})), locked: false});
const b = doc("w1", 1, [st(10)], []), l = doc("w1", 2, [st(10), st(100)], []), r = doc("w1", 3, [st(10), st(500)], [st(50)]);
let m = M(pr(b), l, r); ok(!m.copy && m.doc.pages[0].s.length === 3 && m.doc.pages[1].s.length === 1 && m.doc.ws.id === "w1", "same worksheet: both devices' writing is joined and the page is kept");
m = M(pr(b), l, doc("w2", 3, [st(500)], [])); ok(m.copy && m.doc.ws.id === "w2" && m.copy.ws.id === "w1" && m.copy.pages[0].s.length === 2, "different worksheets: both versions are kept, nothing is joined");
m = M(pr(b), doc("w2", 9, [], []), r); ok(!m.copy && m.doc === r, "an empty new sheet never replaces writing");
m = M(null, doc("", 1, [st(1)]), doc("w1", 2, [st(3)])); ok(m.copy, "blank-page answer and worksheet stay two separate drawings");
ok(F.G.related("R2.1").every(x => !x.extra) && F.G.diagList().every(i => !F.G.byId(i).extra) && F.G.FOCUS.length === 12, "optional exercises do not change mastery or the diagnostic");
const g = F.G.st(), t0 = F.G.topicInfo("file").total; ok(t0 === 20, "optional exercises are not counted as open work (" + t0 + ")"); g.ex["xf-01"] = {tries: 1, solved: true, indep: true}; ok(F.G.topicInfo("file").total === 21 && F.G.topicInfo("file").indepDistinct === 1, "a solved one counts");
done("worksheets");

// Quick Review — Final Exam: every question is well formed and every number is recomputed here from scratch.
const path = require("path"), vm = require("vm"), fs = require("fs");
const ctx = {window: {}}; ctx.FHQ = ctx.window.FHQ = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js/content/stats_quick.js"), "utf8"), ctx);
const Q = ctx.FHQ.quickQuestions, T = ctx.FHQ.quickTopics; let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log("FAIL", m); } else if (process.env.V) console.log("ok  ", m); };
// exact normal and t distributions
const erf = x => { let s = 0, t = x, k = 0; while (Math.abs(t) > 1e-17 && k < 200) { s += t / (2 * k + 1); k++; t *= -x * x / k; } return 2 / Math.sqrt(Math.PI) * s; };
const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
const lgam = x => { const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61503916999185, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; x -= 1; let a = 0.99999999999980993; g.forEach((c, i) => a += c / (x + i + 1)); const t = x + 7.5; return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); };
const tpdf = (x, d) => Math.exp(lgam((d + 1) / 2) - lgam(d / 2) - 0.5 * Math.log(d * Math.PI) - (d + 1) / 2 * Math.log(1 + x * x / d));
const tUpper = (t, d) => { const N = 20000, b = t + 60; let h = (b - t) / N, s = tpdf(t, d) + tpdf(b, d); for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * tpdf(t + i * h, d); return s * h / 3; }; // P(T > t)
const tCrit = (a, d) => { let lo = 0, hi = 50; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; tUpper(m, d) > a ? lo = m : hi = m; } return lo; };
const r4 = x => Math.round(x * 1e4) / 1e4, f4 = x => r4(x).toFixed(4);

// structure
const ids = new Set(); Q.forEach(q => { ok(!ids.has(q.id), q.id + " unique"); ids.add(q.id); ok(T[q.t], q.id + " topic"); ok(q.c && q.e && q.q, q.id + " text");
  if (q.k === "tf") ok(typeof q.a === "boolean" && q.alt && typeof q.alt.a === "boolean" && q.alt.q && q.alt.e, q.id + " true/false with a reworded version");
  else ok(q.o.length === 4 && q.a >= 0 && q.a < 4 && new Set(q.o).size === 4, q.id + " four different options");
  ok(q.e.split(/[.!?](\s|$)/).filter(s => s.trim()).length <= 3 && q.e.length <= 160, q.id + " short explanation (" + q.e.length + ")"); });
const cnt = p => Q.filter(q => q.id.startsWith(p)).length;
ok(cnt("tf") === 28 && cnt("nd") === 8 && cnt("tt") === 6 && cnt("cd") === 6 && cnt("hn") === 4 && cnt("fr") === 4 && cnt("hd") === 4 && Q.length === 60, "28 true/false + 32 multiple choice (8/6/6/4/4/4)");
const TFA = [0,1,0,1,0,1,0,0,1,0,1,0,1,0,1,0,1,0,1,1,0,1,1,0,0,1,1,1];
ok(Q.filter(q => q.k === "tf").every((q, i) => q.a === !!TFA[i]), "the 28 required answers are as given");
const get = id => Q.find(q => q.id === id), right = id => get(id).o[get(id).a];

// printed normal table values = exact Φ rounded to 4 decimals
Q.forEach(q => (q.tb || []).forEach(l => { const m = /^Φ\(([−\-\d.]+)\) = ([\d.]+)$/.exec(l); if (m) ok(f4(Phi(+m[1].replace("−", "-"))) === m[2], q.id + " table " + l); }));
// normal answers from the printed values; the wrong options are not the answer
const nd = {nd1: 0.8849 - 0.2119, nd2: 1 - Phi((182 - 170) / 8), nd3: Phi((54 - 60) / 5), nd4: 1 - Phi((54 - 60) / 5), nd5: Phi((130 - 100) / 15) - Phi((85 - 100) / 15), nd6: 1 - Phi((53 - 50) / (12 / Math.sqrt(36))), nd7: 2 * Phi(-1.5)};
Object.keys(nd).forEach(id => { ok(Math.abs(+right(id) - nd[id]) <= 0.0001, id + " answer " + right(id) + " = " + nd[id].toFixed(5)); ok(get(id).o.filter((o, i) => i !== get(id).a).every(o => isNaN(+o.replace("−", "-")) || Math.abs(+o.replace("−", "-") - nd[id]) > 0.01), id + " no other option is right"); });
ok(Math.abs((1 - Phi(-0.7)) - (1 - Phi(-0.7))) < 1e-12 && right("nd8") === "1 − Φ(−0.7)", "nd8 expression");
// shaded areas match what is asked
const area = q => q.zz ? 2 * Phi(-q.zz) : Phi(q.z[1] == null ? 8 : q.z[1]) - Phi(q.z[0] == null ? -8 : q.z[0]);
Q.filter(q => q.z || q.zz).forEach(q => { const v = q.id === "nd8" ? 1 - Phi(-0.7) : nd[q.id]; ok(Math.abs(area(q) - v) < 0.0006, q.id + " shaded area " + area(q).toFixed(4) + " is the probability asked"); });
// t-table rows: printed critical values = exact (3 decimals)
const row = (d, heads, vals, two) => heads.forEach((a, i) => ok(Math.abs(tCrit(two ? a / 2 : a, d) - vals[i]) < 0.0011, "t-table df " + d + (two ? " two" : " one") + "-tail " + a + " → " + vals[i] + " (exact " + tCrit(two ? a / 2 : a, d).toFixed(4) + ")"));
row(15, [0.10, 0.05, 0.025, 0.01, 0.005], [1.341, 1.753, 2.131, 2.602, 2.947]); row(24, [0.20, 0.10, 0.05, 0.02, 0.01], [1.318, 1.711, 2.064, 2.492, 2.797], true);
row(24, [0.05, 0.025], [1.711, 2.064]); row(25, [0.05, 0.025], [1.708, 2.060]); row(10, [0.10, 0.05, 0.025], [1.372, 1.812, 2.228]);
// p-value ranges: the exact p is inside the right range and outside every wrong one
const inR = (s, p) => { let m; if ((m = /^([\d.]+) < p < ([\d.]+)$/.exec(s))) return p > +m[1] && p < +m[2]; if ((m = /^p < ([\d.]+)$/.exec(s))) return p < +m[1]; if ((m = /^p > ([\d.]+)$/.exec(s))) return p > +m[1]; return false; };
const pv = {tt1: tUpper(2.30, 15), tt2: 2 * tUpper(2.30, 15), tt3: 2 * tUpper(2.20, 24), tt5: tUpper(1.50, 10), tt6: tUpper(3.20, 15)};
Object.keys(pv).forEach(id => { const q = get(id); ok(inR(q.o[q.a], pv[id]), id + " exact p = " + pv[id].toFixed(4) + " is in " + q.o[q.a]); ok(q.o.every((o, i) => i === q.a || !inR(o, pv[id])), id + " no wrong range contains it"); });
ok(right("tt4") === "2.064" && Math.abs(tCrit(0.025, 24) - 2.064) < 0.001, "tt4 t* for 95%, df 24");
// conditions, formulas, decisions
ok(12 >= 10 && 80 - 12 >= 10 && right("cd1").includes("68"), "cd1 counts 12 and 68");
ok(150 * 0.05 === 7.5 && right("cd2").includes("7.5"), "cd2 n·p0 = 7.5");
ok(250 > 0.1 * 2000 && 120 < 0.1 * 5000 && right("cd3").startsWith("No"), "cd3 10% of 2,000 is 200");
ok(18 / Math.sqrt(36) === 3 && right("fr1") === "3", "fr1 18/√36 = 3");
ok(0.031 <= 0.05 && right("hd1").startsWith("Reject"), "hd1"); ok(0.074 > 0.05 && right("hd2").startsWith("Fail"), "hd2");
ok(0.01 < 0.025 && right("hd3").startsWith("Fail"), "hd3"); ok(0.036 <= 0.05 && 0.036 > 0.01 && right("hd4").startsWith("Reject H₀ at α = 0.05, but"), "hd4");
// a missed question can come back as something different
Q.forEach(q => ok(q.alt || Q.some(x => x !== q && x.c === q.c), q.id + " has another question of its concept"));
console.log("quick review: " + (bad ? bad + " FAILED of " : "ALL PASSED — ") + n + " checks");
process.exitCode = bad ? 1 : 0;

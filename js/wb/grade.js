/* F.WBG — grading for the Statistics handwritten workbook.
   Only short final results are typed; the full work is handwritten and self-assessed with a rubric.
   - num: accepts 0.58 · .58 · 58% · 29/50 · −0.75 (unicode minus) · 1,000. Correct if within the field's
     tolerance (which already covers printed-table vs exact values). Correct value with too few decimals →
     "partly correct: round to N decimals". A wrong value gets a specific explanation ONLY when it matches a
     known mistake computed for that question (n instead of n − 1, wrong tail, p̂ instead of p₀, …);
     otherwise we say honestly that the cause can't be identified.
   - choice / hyp (structured hypotheses) are graded automatically.
   - written answers are never auto-graded: they are self-assessed against the rubric. */
(function () {
  var F = FHQ;
  var G = F.WBG = {};

  G.parseNum = function (raw) {
    if (raw == null) return null;
    var s = String(raw).trim().replace(/[−–—]/g, "-").replace(/\s+/g, "").replace(/^[≈~=]+/, "").replace(/(minutes|hours|ounces|seconds|inches|grams|dollars|mm|cm|kg|ml|°f)$/i, "");
    if (!s) return null;
    var pct = false;
    if (/%$/.test(s)) { pct = true; s = s.slice(0, -1); }
    if (/^\$/.test(s)) s = s.slice(1);
    var fr = s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
    if (fr) { var d = +fr[2]; if (!d) return null; var v = +fr[1] / d; return {v: pct ? v / 100 : v, dec: 99, frac: true}; }
    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
    else if (/^-?\d+,\d+$/.test(s)) s = s.replace(",", "."); // decimal comma
    if (!/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(s)) return null;
    var dec = (s.split(/e/i)[0].split(".")[1] || "").length;
    var val = +s; if (!isFinite(val)) return null;
    if (pct) { val = val / 100; dec += 2; }
    return {v: val, dec: dec, pct: pct};
  };
  function near(a, b, t) { return Math.abs(a - b) <= t + 1e-12; }
  function fmtN(v) { return String(Math.round(v * 1e6) / 1e6); }

  /* → {st: ok | part | no | blank | skip, msg, why, matters, check, tag} */
  G.num = function (f, raw) {
    var p = G.parseNum(raw);
    if (raw == null || String(raw).trim() === "") return {st: f.optional ? "skip" : "blank", msg: f.optional ? "" : "No answer."};
    if (!p) return {st: "no", msg: "“" + raw + "” is not a number I can read. Type something like 0.2266, .58, 58% or 29/50."};
    var v = p.v;
    if (f.prob && (v < 0 || v > 1)) return {st: "no", msg: "A probability must be between 0 and 1.", why: "Every probability satisfies 0 ≤ P ≤ 1.", check: "If you got " + fmtN(v) + ", re-check the rule or the table lookup.", tag: "valid-prob"};
    var dpNeed = f.dp || 0, tooFew = dpNeed && !p.frac && p.dec < dpNeed && Math.abs(Math.round(f.ans * Math.pow(10, p.dec)) / Math.pow(10, p.dec) - f.ans) > 1e-9;
    if (near(v, f.ans, f.tol)) {
      if (tooFew) return {st: "part", msg: "Correct value — but round to " + dpNeed + " decimal places, as the instructions say.", tag: "rounding"};
      return {st: "ok", msg: "Correct" + (f.accepted ? " (accepted: " + f.accepted + ")" : "") + "."};
    }
    var alts = f.alts || [];
    for (var i = 0; i < alts.length; i++) if (near(v, alts[i].v, alts[i].tol || 0)) return {st: "ok", msg: alts[i].note || "Correct (accepted alternative)."};
    var w = (f.wrong || []);
    for (var j = 0; j < w.length; j++) if (near(v, w[j].v, w[j].tol != null ? w[j].tol : Math.max(f.tol, 0.0006))) return {st: "no", msg: w[j].why, why: w[j].why, matters: w[j].matters, check: w[j].check, tag: w[j].tag};
    // the right answer rounded to fewer decimals than required (e.g. 0.23 for 0.2266): partly correct
    if (tooFew && p.dec >= Math.max(1, dpNeed - 2)) {
      var m = Math.pow(10, p.dec), lo = Math.round((f.ans - f.tol) * m) / m, hi = Math.round((f.ans + f.tol) * m) / m;
      if (v >= lo - 1e-9 && v <= hi + 1e-9) return {st: "part", msg: "Your value is the right answer rounded too much. Give " + dpNeed + " decimal places.", tag: "rounding"};
    }
    if (f.ans !== 0 && near(Math.abs(v), Math.abs(f.ans), f.tol) && v * f.ans < 0) return {st: "no", msg: "The size is right but the sign is wrong.", check: "Keep the sign of (observed − hypothesized).", tag: "sign"};
    return {st: "no", msg: "Not correct. I can't tell exactly which step went wrong — compare your work with the verified steps below.", unknown: true};
  };

  G.choice = function (f, val) {
    if (val == null || val === "") return {st: "blank", msg: "No answer chosen."};
    var ok = Array.isArray(f.ans) ? f.ans.indexOf(val) >= 0 : f.ans === val;
    if (ok) return {st: "ok", msg: "Correct."};
    if (f.partial && f.partial[val]) return {st: "part", msg: f.partial[val]};
    var fb = f.fb && f.fb[val];
    if (fb) return {st: "no", msg: fb.why, why: fb.why, matters: fb.matters, check: fb.check, tag: fb.tag};
    return {st: "no", msg: "Not correct."};
  };

  var PNAME = {p: "p", mu: "μ", phat: "p̂", xbar: "x̄"};
  G.PARAMS = [["p", "p"], ["mu", "μ"], ["phat", "p̂"], ["xbar", "x̄"]];
  G.OPS = [[">", ">"], ["<", "<"], ["!=", "≠"], ["=", "="]];
  var DIR = {">": "“increased / more / higher / greater than” → Hₐ uses >", "<": "“decreased / less / lower / underfilled” → Hₐ uses <", "!=": "“changed / different / differs” → Hₐ uses ≠"};
  /* val = {p0, v0, pa, op, va} */
  G.hyp = function (f, val) {
    val = val || {};
    if (!val.p0 && !val.v0 && !val.pa && !val.op && !val.va) return {st: "blank", msg: "No hypotheses entered."};
    var probs = [], tag = null;
    var param = f.param, sym = PNAME[param];
    [["p0", "H₀"], ["pa", "Hₐ"]].forEach(function (x) {
      var p = val[x[0]];
      if (!p) probs.push(x[1] + ": choose the parameter.");
      else if (p === "phat" || p === "xbar") { probs.push(x[1] + " uses " + PNAME[p] + ", a sample statistic. Hypotheses are about the population parameter (" + sym + "), never p̂ or x̄."); tag = "hyp-param"; }
      else if (p !== param) { probs.push(x[1] + ": this question is about a " + (param === "p" ? "proportion (p)" : "mean (μ)") + "."); tag = tag || "hyp-param"; }
    });
    var v0 = G.parseNum(val.v0), va = G.parseNum(val.va), h = f.h0;
    function sameV(pv) { return pv && near(pv.v, h, Math.abs(h) * 1e-6 + 1e-9); }
    if (!sameV(v0)) probs.push("H₀ must use the claimed / historical value " + sym + "₀ = " + fmtN(h) + " — not the sample result.");
    if (!sameV(va)) probs.push("Hₐ compares " + sym + " with the same value as H₀ (" + fmtN(h) + ").");
    if (val.op !== f.ha) { probs.push(val.op === "=" ? "Hₐ never uses “=”: it states what you suspect (<, > or ≠)." : "Wrong direction for Hₐ: " + DIR[f.ha] + "."); tag = tag || (val.op === "=" ? "hyp-op" : "hyp-dir"); }
    if (!probs.length) return {st: "ok", msg: "Correct: H₀: " + sym + " = " + fmtN(h) + "  vs  Hₐ: " + sym + " " + (f.ha === "!=" ? "≠" : f.ha) + " " + fmtN(h) + "."};
    return {st: "no", msg: probs.join(" "), why: probs[0], check: "H₀: " + sym + " = value from the claim. Hₐ: " + sym + " <, > or ≠ that value, matching the question's wording.", tag: tag || "hyp"};
  };

  /* grade one field */
  G.field = function (f, val) {
    if (f.type === "num") return G.num(f, val);
    if (f.type === "choice") return G.choice(f, val);
    if (f.type === "hyp") return G.hyp(f, val);
    return {st: "self", msg: ""};
  };
  /* auto part score: ok 1, part 0.5, else 0; optional/learn-only fields that are blank don't count */
  G.part = function (p, vals, learn) {
    var res = {}, auto = [], tags = [];
    p.fields.forEach(function (f) {
      if (f.learnOnly && !learn) return;
      var r = G.field(f, vals ? vals[f.k] : null); res[f.k] = r;
      if (f.type === "written" || r.st === "skip") return;
      auto.push(r.st === "ok" ? 1 : r.st === "part" ? 0.5 : 0);
      if (r.tag && r.st !== "ok") tags.push(r.tag);
    });
    var score = auto.length ? auto.reduce(function (a, b) { return a + b; }, 0) / auto.length : null;
    var st = score == null ? "self" : score === 1 ? "ok" : score > 0 ? "part" : "no";
    return {fields: res, auto: score, st: st, tags: tags, hasWritten: p.fields.some(function (f) { return f.type === "written"; }), rubric: (p.rubric || []).length};
  };
  /* a part is mastered when every auto-graded field is right AND every rubric line was self-checked */
  G.partMastered = function (pr) { return pr && (pr.auto == null || pr.auto === 1) && (!pr.rubN || (pr.rub && pr.rub.filter(Boolean).length === pr.rubN)); };
})();

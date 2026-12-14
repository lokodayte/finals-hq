/* F.WBG — grading for the Statistics handwritten workbook.
   Only short final results are typed; the full work is handwritten and self-assessed with a rubric.
   - num: read and compared by F.GR (js/grading.js). Correct if within the field's tolerance (which already covers
     printed-table vs exact values) or if it is the key correctly rounded with at most one decimal fewer than asked
     (then a rounding note is shown, without losing the point). A wrong value gets a specific explanation ONLY when
     it matches a known mistake computed for that question (n instead of n − 1, wrong tail, p̂ instead of p₀, …);
     otherwise we say honestly that the cause can't be identified. Unreadable input → "needs AI review", never wrong.
   - choice / hyp (structured hypotheses) are graded automatically.
   - written answers are never auto-graded: they are self-assessed against the rubric. */
(function () {
  var F = FHQ;
  var G = F.WBG = {};

  var GR = F.GR, near = function (a, b, t) { return Math.abs(a - b) <= t + 1e-12; }, fmtN = function (v) { return String(Math.round(v * 1e6) / 1e6); };
  /* number typed by the student → {v, …} or null when it is empty / unreadable / a range */
  G.parseNum = function (raw) { var p = GR.read(raw); return p && p.v !== undefined ? p : null; };
  /* interval bounds know each other: needed to read “(0.519, 0.641)” typed in one box and to judge rounding slips */
  G.prep = function (p) {
    if (p._prep) return p;
    var lo = p.fields.filter(function (f) { return f.k === "lo" && f.type === "num"; })[0], hi = p.fields.filter(function (f) { return f.k === "hi" && f.type === "num"; })[0];
    if (lo && hi) { lo.bound = "lo"; hi.bound = "hi"; lo.half = hi.half = (hi.ans - lo.ans) / 2; }
    Object.defineProperty(p, "_prep", {value: true, enumerable: false}); return p;
  };
  /* → {st: ok | part | no | review | blank | skip, score, msg, why, matters, check, tag} */
  G.num = function (f, raw) { return GR.num(f, raw); };

  G.choice = function (f, val) {
    if (val == null || val === "") return {st: "blank", score: 0, msg: "No answer chosen."};
    var ok = Array.isArray(f.ans) ? f.ans.indexOf(val) >= 0 : f.ans === val;
    if (ok) return {st: "ok", score: 1, msg: "Correct" + (f.note && f.note[val] ? " — " + f.note[val] : ".")};
    if (f.partial && f.partial[val]) return {st: "part", score: 0.5, msg: f.partial[val]};
    var fb = f.fb && f.fb[val];
    if (fb) return {st: "no", score: 0, msg: fb.why, why: fb.why, matters: fb.matters, check: fb.check, tag: fb.tag};
    var opt = function (v) { var o = (f.opts || []).filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : v; };
    return {st: "no", score: 0, msg: "Not correct: you chose “" + opt(val) + "”; the key is “" + opt(Array.isArray(f.ans) ? f.ans[0] : f.ans) + "”."};
  };

  var PNAME = {p: "p", mu: "μ", phat: "p̂", xbar: "x̄"};
  G.PARAMS = [["p", "p"], ["mu", "μ"], ["phat", "p̂"], ["xbar", "x̄"]];
  G.OPS = [[">", ">"], ["<", "<"], ["!=", "≠"], ["=", "="]];
  var DIR = {">": "“increased / more / higher / greater than” → Hₐ uses >", "<": "“decreased / less / lower / underfilled” → Hₐ uses <", "!=": "“changed / different / differs” → Hₐ uses ≠"};
  /* val = {p0, v0, pa, op, va}. H₀ and Hₐ are judged separately (half each). */
  G.hyp = function (f, val) {
    val = val || {};
    if (!val.p0 && !val.v0 && !val.pa && !val.op && !val.va) return {st: "blank", score: 0, msg: "No hypotheses entered."};
    var bad = {h0: [], ha: []}, review = [], tag = null, param = f.param, sym = PNAME[param], h = f.h0;
    [["p0", "H₀", "h0"], ["pa", "Hₐ", "ha"]].forEach(function (x) {
      var p = val[x[0]];
      if (!p) bad[x[2]].push(x[1] + ": no parameter chosen.");
      else if (p === "phat" || p === "xbar") { bad[x[2]].push(x[1] + " uses " + PNAME[p] + ", a sample statistic. Hypotheses are about the population parameter (" + sym + "), never p̂ or x̄."); tag = "hyp-param"; }
      else if (p !== param) { bad[x[2]].push(x[1] + ": this question is about a " + (param === "p" ? "proportion (p)" : "mean (μ)") + "."); tag = tag || "hyp-param"; }
    });
    [["v0", "h0", "H₀ must use the claimed / historical value " + sym + "₀ = " + fmtN(h) + " — not the sample result."], ["va", "ha", "Hₐ compares " + sym + " with the same value as H₀ (" + fmtN(h) + ")."]].forEach(function (x) {
      var raw = val[x[0]], r = GR.read(raw);
      if (r && r.v === undefined) { review.push("“" + raw + "” in " + (x[1] === "h0" ? "H₀" : "Hₐ") + " is not readable as one number."); return; }
      var t = Math.abs(h) * 1e-6 + 1e-9;
      if (!r || !(near(r.v, h, t) || (r.alt !== undefined && near(r.alt, h, t)))) bad[x[1]].push(r && param === "p" && near(r.v / 100, h, t) ? (x[1] === "h0" ? "H₀" : "Hₐ") + ": write " + fmtN(h) + " or " + fmtN(h * 100) + "%, not " + fmtN(h * 100) + "." : x[2]);
    });
    if (val.op !== f.ha) { bad.ha.push(!val.op ? "Hₐ: no sign (<, > or ≠) chosen." : val.op === "=" ? "Hₐ never uses “=”: it states what you suspect (<, > or ≠)." : "Wrong direction for Hₐ: " + DIR[f.ha] + "."); tag = tag || (val.op === "=" ? "hyp-op" : "hyp-dir"); }
    var probs = bad.h0.concat(bad.ha), score = (bad.h0.length ? 0 : 0.5) + (bad.ha.length ? 0 : 0.5), full = "H₀: " + sym + " = " + fmtN(h) + "  vs  Hₐ: " + sym + " " + (f.ha === "!=" ? "≠" : f.ha) + " " + fmtN(h) + ".";
    if (review.length && !probs.length) return {st: "review", score: null, msg: review.join(" ") + " Needs AI review."};
    if (!probs.length) return {st: "ok", score: 1, msg: "Correct: " + full};
    return {st: score ? "part" : "no", score: score, msg: (score ? (bad.h0.length ? "Hₐ is correct, H₀ is not. " : "H₀ is correct, Hₐ is not. ") : "") + probs.join(" ") + " Key: " + full, why: score ? undefined : probs.join(" "), check: "H₀: " + sym + " = value from the claim. Hₐ: " + sym + " <, > or ≠ that value, matching the question's wording.", tag: tag || "hyp"};
  };

  /* grade one field */
  G.field = function (f, val) {
    if (f.type === "num") return G.num(f, val);
    if (f.type === "choice") return G.choice(f, val);
    if (f.type === "hyp") return G.hyp(f, val);
    return {st: "self", msg: ""};
  };
  /* Auto part score = average of its auto-graded fields (each judged on its own: 1, 0.5 or 0).
     Optional/learn-only fields that are blank don't count. Fields that could not be read are counted in `rev`
     and left out of the average: they are pending, not wrong. */
  G.part = function (p, vals, learn) {
    G.prep(p);
    var res = {}, auto = [], tags = [], rev = 0, blank = 0, nAuto = 0, lo = p.fields.filter(function (f) { return f.bound === "lo"; })[0], hi = p.fields.filter(function (f) { return f.bound === "hi"; })[0];
    p.fields.forEach(function (f) { if (f.learnOnly && !learn) return; res[f.k] = G.field(f, vals ? vals[f.k] : null); });
    if (lo && hi && res.lo && res.hi && res.lo.st !== "ok" && res.hi.st !== "ok") {
      var a = G.parseNum(vals && vals.lo), b = G.parseNum(vals && vals.hi);
      if (a && b && near(a.v, hi.ans, hi.tol) && near(b.v, lo.ans, lo.tol)) ["lo", "hi"].forEach(function (k) { res[k] = {st: "part", score: 0.5, msg: "Right number, wrong box: the lower bound is the smaller value (" + GR.fmt(lo.ans) + "), the upper bound the larger one (" + GR.fmt(hi.ans) + ").", tag: "bounds"}; });
    }
    p.fields.forEach(function (f) {
      var r = res[f.k]; if (!r || f.type === "written" || r.st === "skip") return;
      // optional working (sum of squares, standard error, z-score) helps to find mistakes but never changes the score
      if (f.learnOnly) { if (r.tag && r.st === "no") tags.push(r.tag); return; }
      nAuto++;
      if (r.st === "review") { rev++; return; }
      if (r.st === "blank") blank++;
      auto.push(r.score);
      if (r.tag && r.st !== "ok") tags.push(r.tag);
    });
    var score = auto.length ? auto.reduce(function (x, y) { return x + y; }, 0) / auto.length : null;
    var st = rev ? "review" : score == null ? "self" : score > 0.9999 ? "ok" : blank === nAuto ? "blank" : score > 0 ? "part" : "no";
    if (st === "ok") score = 1;
    return {fields: res, auto: score, st: st, rev: rev, nAuto: nAuto, blank: blank, tags: tags, hasWritten: p.fields.some(function (f) { return f.type === "written"; }), rubric: (p.rubric || []).length};
  };
  /* a part is mastered when every auto-graded field is right AND every rubric line was self-checked
     (or when an imported AI review confirmed the whole part) */
  G.partMastered = function (pr) {
    if (!pr) return false;
    if (pr.ai) return pr.ai.full === true;
    return !pr.rev && (pr.auto == null || pr.auto === 1) && (!pr.rubN || !!(pr.rub && pr.rub.filter(Boolean).length === pr.rubN));
  };
})();

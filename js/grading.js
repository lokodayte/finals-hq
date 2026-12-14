/* F.GR — how Finals HQ reads and compares answers. Shared by the handwritten workbook (F.WBG) and the quick quizzes (F.E).
   Principles
   - Values are compared, never strings: 0.58 · .58 · 58% · 29/50 · 0,58 · p̂ = 0.58 · 145/250 = 0.58 · 17 minutes are all understood.
   - Right value, different form or rounding → correct. Rounding is judged with the question's own rule (f.dp, f.tol).
   - Something that cannot be read with certainty is "review" (needs AI review), never "wrong".
   - Every result carries a message that explains the decision.
   Result: {st: ok | part | no | review | blank | skip, score: 0..1 | null (review), msg, note?, why, matters, check, tag} */
(function () {
  var F = window.FHQ = window.FHQ || {}, GR = F.GR = {VERSION: 2};

  /* ---------------------------------------------------------------- reading numbers */
  var UNIT = /^(?:%|percent|pct|minutes?|mins?|hours?|hrs?|seconds?|secs?|days?|weeks?|years?|yrs?|ounces?|oz|inches|inch|in|grams?|kilograms?|kgs?|g|mg|ml|milliliters?|liters?|litres?|l|mm|cm|m|meters?|metres?|miles?|feet|foot|ft|dollars?|usd|bucks|points?|pts?|bpm|beats|beatsperminute|calories|cal|messages?|deliveries|visits?|pages?|students?|people|persons?|adults?|voters?|customers?|residents?|households?|patients?|orders?|seeds?|members?|employees?|°f|°c|°|degrees?|degreesf|f|units?|scores?|texts?|df|degreesoffreedom)$/i;
  var LABEL = /^(?:x̄|x̅|xbar|x-bar|mean|average|avg|p̂|p̂|phat|p-hat|p|z|t|z\*|t\*|s|s²|s2|s\^2|sd|se|me|df|n|ss|var|variance|standarddeviation|stdev|standarderror|marginoferror|p-?value|pval|μ|mu|σ|sigma|σ²|np̂|np₀|np0|np|n\(1[-−]p̂\)|n\(1[-−]p₀\)|n\(1[-−]p0\)|lower|upper|lowerbound|upperbound|lb|ub|answer|ans|result|a|is|about|approx\.?|approximately|~|the|[a-z][₀₁₂0-9]?)$/i;
  function clean(raw) {
    return String(raw).normalize("NFC").replace(/[−–—‐‑﹣－]/g, "-").replace(/[    ]/g, " ").replace(/[×∙·⋅]/g, "*").replace(/÷/g, "/").replace(/⁄/g, "/")
      .replace(/≃|≅|∼/g, "≈").replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();
  }
  /* a plain number in any usual notation → {v, dec (decimals written), alt (other reading of an ambiguous comma)} */
  function plain(s) {
    s = s.replace(/^\+/, "");
    if (/^-?\d{1,3}( \d{3})+(\.\d+)?$/.test(s)) s = s.replace(/ /g, "");
    if (/ /.test(s)) return null;
    var alt, m;
    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
      if (/^-?0,\d{3}$/.test(s)) s = s.replace(",", ".");            // 0,585 can only be a decimal comma
      else { if (/^-?\d{1,3},\d{3}$/.test(s)) alt = +s.replace(",", "."); s = s.replace(/,/g, ""); }
    } else if (/^-?\d*,\d+$/.test(s)) s = s.replace(",", ".");
    if (!/^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
    m = s.split(/e/i); var dec = (m[0].split(".")[1] || "").length; if (m[1]) dec = Math.max(0, dec - +m[1]);
    var v = +s; if (!isFinite(v)) return null;
    var o = {v: v, dec: dec}; if (alt !== undefined) o.alt = alt; return o;
  }
  /* small, safe arithmetic reader: + − * / ^ √ sqrt ( ) and numbers. No eval. */
  GR.calc = function (s) {
    if (/[\d.)%]\s+[\d.(√]/.test(s)) return null; // “5 7” or “0.23 (23%)” is not a calculation
    s = s.replace(/\s+/g, "").replace(/²/g, "^2").replace(/sqrt/gi, "√").replace(/\[/g, "(").replace(/\]/g, ")").replace(/,(?=\d{3}(\D|$))/g, "");
    if (!/^[\d.+\-*/^√()%]+$/.test(s) || !/\d/.test(s)) return null;
    var i = 0, bad = false;
    function num() {
      var m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (s[i] === "√") { i++; return Math.sqrt(num()); }
      if (s[i] === "(") { i++; var v = add(); if (s[i] !== ")") bad = true; i++; return pow(v); }
      if (!m) { bad = true; return NaN; }
      i += m[0].length; var x = +m[0]; if (s[i] === "%") { i++; x /= 100; } return pow(x);
    }
    function pow(v) { if (s[i] === "^") { i++; return Math.pow(v, un()); } return v; }
    function un() { if (s[i] === "-") { i++; return -un(); } if (s[i] === "+") { i++; return un(); } return num(); }
    function mul() { var v = un(); while (!bad && i < s.length) { if (s[i] === "*") { i++; v *= un(); } else if (s[i] === "/") { i++; v /= un(); } else if (s[i] === "(" || s[i] === "√") v *= num(); else break; } return v; }
    function add() { var v = mul(); while (!bad && (s[i] === "+" || s[i] === "-")) { var o = s[i++]; var r = mul(); v = o === "+" ? v + r : v - r; } return v; }
    var out = add(); return bad || i < s.length || !isFinite(out) ? null : out;
  };
  /* one value: number, fraction, mixed number, percentage, money, calculation, with an optional unit */
  function value(s) {
    s = s.trim(); if (!s) return null;
    var pct = false, unit = null, m;
    s = s.replace(/^\$\s*/, "").replace(/^-\s*\$\s*/, "-").replace(/[.;]$/, function (x) { return x; });
    if ((m = /^(.*?\d[\d.,)]*)\s*(%|[a-zA-Z°$][a-zA-Z°./ ]*(?:²|\^2)?)\.?$/.exec(s)) && !/^e[-+]?\d/i.test(m[2])) {
      var u = m[2].replace(/[\s.]+/g, "").replace(/²|\^2/, "");
      var squared = u.replace(/^(square|sq)/i, "").replace(/squared$/i, ""); // “square minutes”, “minutes squared”
      if (u === "$" || UNIT.test(u) || UNIT.test(squared)) { unit = m[2].trim(); s = m[1].trim(); if (/^(%|percent|pct)$/i.test(u)) { pct = true; unit = null; } }
      else return null;
    }
    s = s.replace(/^-\s+/, "-").replace(/[.]$/, "");
    if (/^-?\d+ \d+\/\d+$/.test(s)) { m = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(s); if (!+m[4]) return null; return {v: (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]), dec: 99, frac: true, unit: unit}; }
    var p = plain(s);
    if (p) { if (pct) { p.v /= 100; p.dec += 2; p.pct = true; if (p.alt !== undefined) p.alt /= 100; } p.unit = unit; return p; }
    if ((m = /^(-?\d[\d.,]*)\s*\/\s*(-?\d[\d.,]*)$/.exec(s))) { var a = plain(m[1]), b = plain(m[2]); if (!a || !b || !b.v) return null; return {v: a.v / b.v / (pct ? 100 : 1), dec: 99, frac: true, unit: unit}; }
    var c = GR.calc(s); if (c == null) return null;
    return {v: pct ? c / 100 : c, dec: 99, calc: true, unit: unit};
  }
  /* GR.read(raw) → {v, dec, frac, pct, calc, unit, alt} | {range: {op, v}} | {interval: {lo, hi}} | {err} | null (empty) */
  GR.read = function (raw) {
    if (raw == null) return null;
    var s = clean(raw); if (!s) return null;
    var direct = value(s.replace(/^[≈=~]+\s*/, "")); if (direct) return direct;
    var both = /^(.+?)\s*(?:\((.+)\)|,?\s+or\s+(.+))$/.exec(s), b1 = both && value(both[1]), b2 = b1 && value(both[2] || both[3]); // “0.2266 (22.66%)”: two forms of one value
    if (b2) return Math.abs(b1.v - b2.v) <= 0.005 * Math.abs(b1.v) + 1e-9 ? (b1.dec >= b2.dec ? b1 : b2) : {err: "two-values"};
    var iv = GR.interval(raw); if (iv) return {interval: iv};
    var m;
    // notation that itself contains < or > : P(X < 68) = 0.2266
    var body = s.replace(/^P\s*\([^()]*(?:\([^()]*\)[^()]*)*\)\s*/i, "P ");
    if (/[<>≤≥]/.test(body)) {
      m = /^(?:[^<>≤≥\d]*)\s*(<=|>=|[<>≤≥])\s*(.+)$/.exec(body); var rv = m && value(m[2]);
      return rv ? {range: {op: m[1], v: rv.v}} : {err: "range"};
    }
    // “p̂ = 145/250 = 0.58”, “z: −0.75”, “df 35”: take the final value; everything before it must agree with it or be a label
    var seg = body.split(/\s*(?:≈|=|:|→|⇒)\s*/).filter(function (x) { return x !== ""; });
    var last = value(seg[seg.length - 1]);
    if (!last) { // label in front without “=”
      var w = seg[seg.length - 1].split(" "), k = 0; while (k < w.length - 1 && LABEL.test(w[k])) k++;
      last = k ? value(w.slice(k).join(" ")) : null;
      if (!last) { m = /^(x̄|x̅|p̂|p̂|np̂|np₀|z|t|s²|s|μ|σ|df)(-?[\d.].*)$/i.exec(seg[seg.length - 1]); if (m) last = value(m[2]); }
    }
    if (!last) return {err: "unreadable"};
    for (var i = 0; i < seg.length - 1; i++) {
      var v = value(seg[i]);
      if (v && Math.abs(v.v - last.v) > 0.005 * Math.max(Math.abs(v.v), Math.abs(last.v)) + 0.5 * Math.pow(10, -Math.min(last.dec, 6)) + 1e-9) return {err: "two-values"};
      if (!v && !labelish(seg[i])) return {err: "unreadable"};
    }
    return last;
  };
  function labelish(s) {
    s = s.trim(); if (LABEL.test(s.replace(/\s+/g, "")) || s.split(" ").every(function (w) { return LABEL.test(w); })) return true;
    if (/^P\b/.test(s)) return true;
    return !/\b(not|no|never|isn|wrong|or)\b/i.test(s) && /[=√Σ()\/*+²₀̄̂μσ-]/.test(s) && s.length < 60 && !/[a-z]{4,}/i.test(s.replace(/sqrt/gi, "")); // a formula such as Σx/n
  }
  /* (0.519, 0.641) · [0.519; 0.641] · 0.519 to 0.641 · between … and … · 0.519 < p < 0.641 · 0.58 ± 0.061 → {lo, hi, dec} */
  GR.interval = function (raw) {
    if (raw == null) return null;
    var s = clean(raw).replace(/^(?:\d+% )?(?:ci|confidence interval|interval)\s*[:=]?\s*/i, "").replace(/^(?:p|μ|mu|p̂)\s*(?:=|∈|is)\s*/i, ""), m, a, b;
    function ok(x, y, pm) { x = x && value(x); y = y && value(y); if (!x || !y) return null; if (x.pct === undefined && y.pct) { if (Math.abs(x.v) > 1) x = {v: x.v / 100, dec: x.dec + 2}; } var lo = pm ? x.v - y.v : x.v, hi = pm ? x.v + y.v : y.v; return {lo: lo, hi: hi, dec: Math.min(x.dec, y.dec), loDec: x.dec, hiDec: y.dec, pm: !!pm}; }
    if ((m = /^[(\[]?\s*(.+?)\s*(?:±|\+\/-|\+-)\s*(.+?)\s*[)\]]?$/.exec(s))) return ok(m[1], m[2], true);
    if ((m = /^(.+?)\s*(?:<=|≤|<)\s*(?:p̂|p|μ|mu|x)\s*(?:<=|≤|<)\s*(.+)$/i.exec(s))) return ok(m[1], m[2]);
    if ((m = /^(?:from|between)\s+(.+?)\s+(?:to|and)\s+(.+)$/i.exec(s))) return ok(m[1], m[2]);
    if ((m = /^[(\[]\s*(.+)\s*[)\]]$/.exec(s))) {
      var inner = m[1], parts = inner.split(/\s*;\s*/);
      if (parts.length === 2) return ok(parts[0], parts[1]);
      parts = inner.split(/,\s+/); if (parts.length === 2) return ok(parts[0], parts[1]);
      parts = inner.split(","); if (parts.length === 2) return ok(parts[0], parts[1]);
      if (parts.length === 4) return ok(parts[0] + "." + parts[1], parts[2] + "." + parts[3]); // decimal commas
    }
    if ((m = /^(-?[$\d.,]+%?)\s+(?:to|and|-)\s+(-?[$\d.,]+%?)$/i.exec(s))) return ok(m[1], m[2]);
    if ((m = /^(-?\$?\d*\.\d+%?)\s*,\s*(-?\$?\d*\.\d+%?)$/.exec(s))) return ok(m[1], m[2]);
    if ((m = /^(\d*\.?\d+%?)-(\d*\.\d+%?)$/.exec(s)) && value(m[1]).v < value(m[2]).v) return ok(m[1], m[2]);
    return null;
  };

  /* ---------------------------------------------------------------- comparing a number with the key */
  function near(a, b, t) { return Math.abs(a - b) <= t + 1e-12; }
  function fmt(v) { return String(Math.round(v * 1e6) / 1e6).replace("-", "−"); }
  function at(v, d) { return v.toFixed(d).replace("-", "−"); }
  function roundTo(v, d) { var m = Math.pow(10, d); return Math.round(Math.abs(v) * m + 1e-9) / m * (v < 0 ? -1 : 1); }
  function sig(v, dec) { v = Math.abs(v); return v >= 1 ? String(Math.floor(v)).length + dec : Math.max(0, dec - Math.max(0, -Math.floor(Math.log(v) / Math.LN10 + 1e-12) - 1)); }
  GR.fmt = fmt;
  var RES = {ok: 1, part: 0.5, no: 0, blank: 0};
  function R(st, o) { o = o || {}; o.st = st; if (o.score === undefined) o.score = st === "review" || st === "skip" ? null : RES[st]; return o; }
  GR.result = R;

  /* f: {ans, tol, dp?, prob?, alts?, wrong?, accepted?, optional?, unit?, bound?: "lo"|"hi", half? (half width of the interval)} */
  GR.num = function (f, raw) {
    if (raw == null || String(raw).trim() === "") return f.optional ? R("skip", {msg: ""}) : R("blank", {msg: "No answer."});
    var p = GR.read(raw), note = "";
    if (!p || p.err) {
      if (p && p.err === "two-values") return R("review", {msg: "“" + raw + "” contains two different values, so I can't tell which one is your answer. Needs AI review (or type only the final value)."});
      return R("review", {msg: "I can't read “" + raw + "” as one number, so I can't grade it reliably. It is not counted as wrong. Tip: type just the value, e.g. 0.2266, 58% or 29/50."});
    }
    if (p.range) return R("review", {msg: "You gave a range (" + p.range.op + " " + fmt(p.range.v) + "), but the question asks for one value" + (inRange(p.range, f.ans) ? "; the exact value does lie in your range" : "; the exact value is not in your range") + ". Needs AI review."});
    if (p.interval) {
      if (!f.bound) return R("review", {msg: "You typed an interval where one number is expected. Needs AI review (or type only the value)."});
      var iv = p.interval; p = {v: f.bound === "lo" ? iv.lo : iv.hi, dec: iv.pm ? Math.max(iv.loDec, iv.hiDec) : f.bound === "lo" ? iv.loDec : iv.hiDec}; note = " (read from the interval you typed)";
    }
    if (p.alt !== undefined && Math.abs(p.alt - f.ans) < Math.abs(p.v - f.ans)) p = {v: p.alt, dec: 3}; // 1,677 meant 1.677
    var v = p.v, dp = f.dp || 0, tol = Math.max(f.tol || 0, Math.abs(f.ans) * 1e-9), exact = p.dec === 99;
    if (f.prob && (v < 0 || v > 1)) {
      if (v > 1 && v <= 100 && near(v / 100, f.ans, tol)) return R("part", {msg: "Right idea, wrong form: " + fmt(v) + " is not a probability. Write " + fmt(v) + "% or " + fmt(v / 100) + ".", check: "Probabilities are between 0 and 1.", tag: "valid-prob"});
      return R("no", {msg: "A probability must be between 0 and 1.", why: "Every probability satisfies 0 ≤ P ≤ 1.", check: "If you got " + fmt(v) + ", re-check the rule or the table lookup.", tag: "valid-prob"});
    }
    var form = p.frac ? " Your fraction equals " + fmt(roundTo(v, 4)) + "." : p.calc ? " Your calculation equals " + fmt(roundTo(v, 4)) + " — on the exam, also write the final number." : p.pct ? " " + fmt(v * 100) + "% = " + fmt(v) + "." : "";
    var short = dp && !exact && p.dec < dp && !near(roundTo(f.ans, p.dec), roundTo(f.ans, dp), 1e-9); // dropping trailing zeros (4.69 for 4.690) is not “short”
    var full = dp ? at(roundTo(f.ans, dp), dp) : null;
    function ok(msg) { return R("ok", {msg: "Correct" + note + (msg || ".") + form, tag: undefined}); }
    if (near(v, f.ans, tol)) {
      if (short) { var r = ok(". Rounding note: the instructions ask for " + dp + " decimal places, so write " + full + " on the exam."); r.rounding = true; return r; }
      return ok(f.accepted ? " (accepted range: " + f.accepted + ")." : ".");
    }
    var i, alts = f.alts || [], wrong = f.wrong || [], hit = null;
    for (i = 0; i < alts.length; i++) if (near(v, alts[i].v, alts[i].tol || 0)) return R("ok", {msg: alts[i].note || "Correct (accepted alternative)."});
    for (i = 0; i < wrong.length; i++) if (near(v, wrong[i].v, wrong[i].tol != null ? wrong[i].tol : Math.max(tol, 0.0006)) && Math.abs(v - wrong[i].v) < Math.abs(v - f.ans)) { hit = wrong[i]; break; }
    if (hit) return R("no", {msg: hit.why, why: hit.why, matters: hit.matters, check: hit.check, tag: hit.tag});
    // the key rounded to the number of decimals the student wrote (tolerance covers table vs exact values)
    var m = Math.pow(10, p.dec), rounded = !exact && v !== 0 && p.dec <= 8 && v >= roundTo(f.ans - tol, p.dec) - 1e-9 / m && v <= roundTo(f.ans + tol, p.dec) + 1e-9 / m;
    var terminating = !dp && near(f.ans, roundTo(f.ans, 2), 1e-9), count = f.count || (terminating && near(f.ans, Math.round(f.ans), 1e-9));
    if (rounded && !count) {
      if (dp ? p.dec >= dp - 1 : !terminating && (Math.abs(f.ans) >= 1 ? p.dec >= 2 : sig(v, p.dec) >= 3)) {
        var r2 = ok(dp ? ". Rounding note: the instructions ask for " + dp + " decimal places, so write " + full + " on the exam." : ": " + fmt(v) + " is the exact value rounded to " + p.dec + " decimals."); r2.rounding = !!dp; return r2;
      }
      if ((p.dec >= 1 && dp && p.dec >= dp - 2) || Math.abs(v - f.ans) <= 0.025 * Math.abs(f.ans)) return R("part", {msg: "Your value is the right answer rounded too much: " + (p.dec ? "only " + p.dec + " decimal" + (p.dec > 1 ? "s" : "") : "no decimals") + ". " + (dp ? "The question asks for " + dp + " (" + full + ")." : "The value is " + fmt(f.ans) + "."), tag: "rounding"});
    }
    if (f.ans !== 0 && near(Math.abs(v), Math.abs(f.ans), tol) && v * f.ans < 0) return R("no", {msg: "The size is right but the sign is wrong: the answer is " + fmt(roundTo(f.ans, dp || 4)) + ".", why: "The size is right but the sign is wrong.", check: "Keep the sign of (observed − hypothesized).", tag: "sign"});
    if (f.ans > 0 && f.ans < 1 && v > 1 && near(v / 100, f.ans, tol)) return R("part", {msg: "Right value, but write it as " + fmt(v / 100) + " or " + fmt(v) + "% — not " + fmt(v) + ".", tag: "valid-prob"});
    // a small slip that comes from rounding in the middle of the calculation (0.5% of the value, or of the margin for interval bounds)
    var scale = f.half || Math.abs(f.ans);
    if (!count && !terminating && !f.prob && Math.abs(v - f.ans) <= 0.005 * scale) return R("part", {msg: "Very close: you have " + fmt(v) + ", the value is " + (full || fmt(f.ans)) + ". This size of difference usually comes from rounding a step too early — keep 4+ decimals until the end.", tag: "rounding"});
    return R("no", {msg: "Not correct: you typed " + fmt(v) + ". I can't tell exactly which step went wrong — compare your work with the verified steps.", unknown: true});
  };
  function inRange(r, a) { return r.op[0] === "<" || r.op === "≤" ? a <= r.v : a >= r.v; }

  /* ---------------------------------------------------------------- one interval typed in one box */
  GR.ci = function (f, raw) { // f: {lo, hi, tol, dp}
    var iv = GR.interval(raw);
    if (raw == null || String(raw).trim() === "") return R("blank", {msg: "No answer."});
    if (!iv) return R("review", {msg: "I can't read “" + raw + "” as an interval. Needs AI review."});
    var half = (f.hi - f.lo) / 2, a = GR.num({ans: f.lo, tol: f.tol, dp: f.dp, half: half}, at(iv.lo, Math.min(iv.pm ? 6 : iv.loDec, 8))), b = GR.num({ans: f.hi, tol: f.tol, dp: f.dp, half: half}, at(iv.hi, Math.min(iv.pm ? 6 : iv.hiDec, 8)));
    if (a.st === "ok" && b.st === "ok") return R("ok", {msg: "Correct interval."});
    if (near(iv.lo, f.hi, f.tol) && near(iv.hi, f.lo, f.tol)) return R("part", {msg: "Right numbers, wrong order: the smaller bound comes first."});
    var s = (a.score + b.score) / 2; return R(s > 0 ? "part" : "no", {score: s, msg: "Lower bound: " + a.msg + " Upper bound: " + b.msg});
  };

  /* ---------------------------------------------------------------- written conclusions of a test
     Reads the DECISION in a sentence, with negation, and checks that it does not contradict itself.
     It never awards points: wording and context need a person or an AI. It only tells you what it could read.
     exp: {reject: true|false} → {decision: reject|fail|accept|null, evidence: yes|no|null, verdict: agrees|contradicts|unclear, msg} */
  GR.conclusion = function (text, exp) {
    var t = " " + clean(String(text || "").replace(/n[’'ʼ]t\b/gi, " not").replace(/\b(do|does|did|is|was|could|should|would)nt\b/gi, "$1 not").replace(/\bcant\b|\bca not\b/gi, "can not")).toLowerCase().replace(/h₀|h_0|h0|ho\b|the null( hypothesis)?|null hypothesis/g, "H0").replace(/hₐ|h_a|ha\b|h1\b|the alternative( hypothesis)?|alternative hypothesis/g, "HA").replace(/cannot|can not/g, "can not").replace(/[.,;!]/g, " ") + " ";
    var NEG = "(?:not|never|no|fail(?:s|ed)?|failing|unable|insufficient|can not|without)";
    var neg = new RegExp("(?:" + NEG + ")(?:\\s+\\w+){0,3}\\s+reject|H0\\s+(?:is|was|should|can|could)\\s+(?:be\\s+)?not\\s+(?:be\\s+)?rejected|not\\s+(?:be\\s+)?rejected").test(t) || /\b(retain|keep|do not reject)\b[^.]{0,15}H0/.test(t);
    var dbl = new RegExp("(?:not|never)\\s+(?:\\w+\\s+)?fail(?:s|ed)?\\s+to\\s+reject").test(t);
    var pos = /reject/.test(t.replace(new RegExp("(?:" + NEG + ")(?:\\s+\\w+){0,3}\\s+reject\\w*", "g"), " ").replace(/H0\s+(?:is|was|should|can|could)\s+(?:be\s+)?not\s+(?:be\s+)?rejected|not\s+(?:be\s+)?rejected/g, " ").replace(/reject\w*\s+HA/g, " "));
    var acc = /\baccept\w*\s+(?:that\s+)?H0/.test(t) && !/(not|never)\s+(\w+\s+)?accept\w*\s+(?:that\s+)?H0/.test(t), proves = /\bprove[sdn]?\b/.test(t) && !/not\s+(?:\w+\s+)?prove/.test(t);
    var evNeg = /(?:not|no|insufficient|lack of|lacks?|without|little)\s+(?:\w+\s+){0,4}evidence|evidence\s+(?:is|was)\s+(?:not|insufficient)|not\s+(?:\w+\s+){0,2}significant/.test(t), evPos = !evNeg && /\bevidence\b|\bsignificant/.test(t);
    var d = dbl ? "reject" : pos && neg ? "both" : neg ? "fail" : pos ? "reject" : acc ? "accept" : null, ev = evNeg ? "no" : evPos ? "yes" : null;
    var o = {decision: d, evidence: ev};
    if (d === "both" || (d === "reject" && ev === "no") || ((d === "fail" || d === "accept") && ev === "yes")) { o.verdict = "unclear"; o.contradiction = true; o.msg = "Your sentence seems to contradict itself (the decision and the evidence statement do not match)."; return o; }
    var says = d === "reject" || (!d && ev === "yes") ? true : d === "fail" || d === "accept" || (!d && ev === "no") ? false : null;
    if (says == null || !exp) { o.verdict = "unclear"; o.msg = "I could not find a clear decision (reject / fail to reject) in your sentence."; return o; }
    o.verdict = says === exp.reject ? "agrees" : "contradicts";
    o.msg = o.verdict === "agrees" ? "Your decision agrees with the key (" + (exp.reject ? "reject H₀" : "fail to reject H₀") + ")." : "Your decision is the opposite of the key (" + (exp.reject ? "reject H₀" : "fail to reject H₀") + ").";
    if (acc || d === "accept") o.msg += " But never write “accept H₀” — write “fail to reject H₀”.";
    if (proves) o.msg += " A test never proves a hypothesis; talk about evidence.";
    return o;
  };
})();

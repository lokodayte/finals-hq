/* Math typesetting without any library: turns the plain "calculator" notation used in the
   content (e.g.  z = (p̂ − p₀) / √(p₀(1 − p₀)/n)) into native MathML, so fractions are stacked
   and square roots get a real radical bar — the way you write them on paper.
   - F.math(src, display)  → MathML string (falls back to plain text if it can't parse)
   - F.findMath(text)       → splits prose into text / math pieces (used by U.md for statistics)
   - {…} is an invisible group:  t*·{s/√n}  shows  t* · s over √n                                 */
(function () {
  var F = window.FHQ = window.FHQ || {};
  var SUB = {"₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "ₐ": "a", "ₑ": "e", "ₒ": "o", "ₓ": "x", "ᵢ": "i", "ⱼ": "j", "ₖ": "k", "ₙ": "n", "ₚ": "p"};
  var SUP = {"²": "2", "³": "3", "¹": "1", "⁰": "0", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "ᶜ": "c", "⁻": "−", "ⁿ": "n"};
  var LET = "A-Za-zα-ωΑ-ΡΤ-Ωμσ", MARK = "̀-ͯ", SUBS = "₀-₉ₐₑₒₓᵢⱼₖₙₚ", SUPS = "²³¹⁰⁴-⁹ᶜ⁻ⁿ";
  var WORDS = {SE: 1, ME: 1, df: 1, IQR: 1, SD: 1, width: 1, estimate: 1, Var: 1};
  var reTok = new RegExp("\\*\\*|\\d*\\.?\\d+|(?:[" + LET + "][" + MARK + "]*)+[" + SUBS + "]*|[" + SUPS + "]+|\\s+|[\\s\\S]", "g");
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function tokenize(src) {
    var out = [], bold = false, m; reTok.lastIndex = 0;
    while ((m = reTok.exec(src))) {
      var v = m[0];
      if (/^\s+$/.test(v)) continue;
      if (v === "**") { bold = !bold; continue; }
      var t = {v: v, b: bold};
      if (/^\d*\.?\d+$/.test(v)) t.k = "num";
      else if (new RegExp("^[" + LET + "]").test(v)) t.k = "id";
      else if (new RegExp("^[" + SUPS + "]+$").test(v)) t.k = "sup";
      else if (v === "Σ") t.k = "big";
      else if (v === "√") t.k = "sqrt";
      else if (v === "*") t.k = "star";
      else if ("([{".indexOf(v) >= 0) t.k = "open";
      else if (")]}".indexOf(v) >= 0) t.k = "close";
      else if (v === "|") t.k = "bar";
      else t.k = "op";
      out.push(t);
    }
    return out;
  }
  function st(t) { return t && t.b ? ' style="font-weight:700"' : ""; }
  function mo(v, t, extra) { return "<mo" + (extra || "") + st(t) + ">" + esc(v) + "</mo>"; }
  function node(h, kind, inner) { return {h: h, kind: kind, inner: inner}; }
  function row(list) { return list.length === 1 ? list[0].h : "<mrow>" + list.map(function (n) { return n.h; }).join("") + "</mrow>"; }
  function strip(n) { return n.kind === "group" ? "<mrow>" + n.inner + "</mrow>" : n.h; }

  function ident(t) {
    var v = t.v, sub = "", base = v;
    var mm = v.match(new RegExp("[" + SUBS + "]+$")); if (mm) { sub = mm[0].split("").map(function (c) { return SUB[c]; }).join(""); base = v.slice(0, -mm[0].length); }
    var letters = base.match(new RegExp("[" + LET + "][" + MARK + "]*", "g")) || [], plain = base.replace(new RegExp("[" + MARK + "]", "g"), "");
    var h;
    if (letters.length > 1 && WORDS[plain]) h = '<mi mathvariant="normal"' + st(t) + ">" + esc(plain) + "</mi>";
    else h = letters.map(function (L) {
      var c = L.charAt(0), mk = L.slice(1), mi = "<mi" + st(t) + ">" + esc(c) + "</mi>";
      if (mk.indexOf("̂") >= 0) return '<mover accent="true">' + mi + '<mo stretchy="false">ˆ</mo></mover>';
      if (mk.indexOf("̄") >= 0) return '<mover accent="true">' + mi + '<mo stretchy="false">¯</mo></mover>';
      return mi;
    }).join("");
    if (letters.length > 1 && !WORDS[plain]) h = "<mrow>" + h + "</mrow>";
    if (sub) h = "<msub>" + h + (/^\d+$/.test(sub) ? "<mn>" + sub + "</mn>" : "<mi>" + esc(sub) + "</mi>") + "</msub>";
    return h;
  }

  function Parser(toks) { this.t = toks; this.i = 0; }
  Parser.prototype.peek = function () { return this.t[this.i]; };
  Parser.prototype.next = function () { return this.t[this.i++]; };
  Parser.prototype.atomStart = function (closers) {
    var t = this.peek(); if (!t) return false;
    if (t.k === "bar") return closers.indexOf("|") < 0;
    return t.k === "num" || t.k === "id" || t.k === "sqrt" || t.k === "big" || t.k === "open";
  };
  Parser.prototype.seq = function (closers) {
    var out = [], t;
    while ((t = this.peek()) && closers.indexOf(t.v) < 0) {
      if (this.atomStart(closers)) out.push(this.prod(closers));
      else { this.next(); out.push(node(t.k === "star" ? mo("*", t) : t.v === "," ? mo(",", t) + '<mspace width="0.9em"/>' : mo(t.v === "-" ? "−" : t.v, t), "op")); }
    }
    return out;
  };
  Parser.prototype.prod = function (closers) {
    var left = this.jux(closers), t;
    while ((t = this.peek()) && (t.v === "·" || t.v === "×" || t.v === "/")) {
      var save = this.i; this.next();
      var right = this.jux(closers);
      if (!right) { this.i = save; break; }
      if (t.v === "/") left = node("<mfrac>" + strip(left) + strip(right) + "</mfrac>", "frac");
      else left = node("<mrow>" + left.h + mo(t.v, t) + right.h + "</mrow>", "prod");
    }
    return left;
  };
  Parser.prototype.jux = function (closers) {
    var items = [];
    while (this.atomStart(closers)) items.push(this.atom(closers));
    if (!items.length) return null;
    return items.length === 1 ? items[0] : node(row(items), "jux");
  };
  Parser.prototype.atom = function (closers) {
    var t = this.next(), n;
    if (t.k === "num") n = node("<mn" + st(t) + ">" + esc(t.v) + "</mn>", "num");
    else if (t.k === "id") n = node(ident(t), "id");
    else if (t.k === "big") n = node('<mo largeop="false"' + st(t) + ">Σ</mo>", "big");
    else if (t.k === "sqrt") { var a = this.atomStart(closers) ? this.atom(closers) : node("", "num"); n = node("<msqrt>" + strip(a) + "</msqrt>", "sqrt"); }
    else if (t.k === "bar") { var inA = this.seq(["|"]); this.next(); n = node("<mrow>" + mo("|", t) + row(inA.length ? inA : [node("", "x")]) + mo("|", t) + "</mrow>", "abs"); }
    else { // open
      var close = {"(": ")", "[": "]", "{": "}"}[t.v], inner = this.seq([close]), c = this.next(), ih = inner.map(function (x) { return x.h; }).join("");
      n = t.v === "{" ? node("<mrow>" + ih + "</mrow>", "group", ih) : node("<mrow>" + mo(t.v, t) + ih + mo(close, c || t) + "</mrow>", "group", ih);
      if (t.v === "{") n.kind = "brace";
    }
    for (var p; (p = this.peek()) && (p.k === "sup" || p.k === "star");) {
      this.next();
      var sup = p.k === "star" ? mo("*", p) : (/^[\d−]+$/.test(p.v.split("").map(function (c) { return SUP[c]; }).join("")) ? "<mn>" : "<mi>") + p.v.split("").map(function (c) { return SUP[c]; }).join("") + "</m" + (/^[\d−]+$/.test(p.v.split("").map(function (c) { return SUP[c]; }).join("")) ? "n>" : "i>");
      n = node("<msup>" + n.h + sup + "</msup>", "sup");
    }
    return n;
  };

  F.math = function (src, display) {
    try {
      var p = new Parser(tokenize(src)), list = p.seq([]);
      if (p.i < p.t.length) throw new Error("leftover");
      return '<math class="m"' + (display ? ' display="block"' : "") + "><mrow>" + list.map(function (n) { return n.h; }).join("") + "</mrow></math>";
    } catch (e) { return esc(src); }
  };

  /* ---------- find formulas inside prose (statistics only) ---------- */
  var OPS = ["=", "≈", "+", "−", "-", "×", "·", "/", "±", "<", ">", "≤", "≥", "≠", "∝"];
  var reLetter = new RegExp("^[" + LET + "]"), reWord = new RegExp("^(?:[" + LET + "][" + MARK + "]*)+[" + SUBS + "]*");
  function term(s, i, inParen) {
    var start = i, n = 0;
    if (s.substr(i, 2) === "**") { var e = term(s, i + 2, inParen); if (e > 0 && s.substr(e, 2) === "**") return e + 2; return -1; }
    for (;;) {
      var c = s.charAt(i), j = -1;
      if (c === "√") { var k = i + 1; j = atomEnd(s, k, inParen); }
      else j = atomEnd(s, i, inParen);
      if (j < 0) break;
      i = j; n++;
      while (/[²³¹⁰⁴-⁹ᶜⁿ]/.test(s.charAt(i)) || (s.charAt(i) === "*" && s.charAt(i + 1) !== "*")) i++;
    }
    return n ? i : -1;
  }
  function atomEnd(s, i, inParen) {
    var c = s.charAt(i), m;
    if (/\d/.test(c) || (c === "." && /\d/.test(s.charAt(i + 1)))) { m = s.slice(i).match(/^\d*\.?\d+/); return i + m[0].length; }
    if (c === "Σ") return i + 1;
    if (reLetter.test(c)) {
      m = s.slice(i).match(reWord); var w = m[0].replace(new RegExp("[" + MARK + SUBS + "]", "g"), "");
      if (w.length > 2 && !WORDS[w]) return -1;
      if (reLetter.test(s.charAt(i + m[0].length))) return -1;
      return i + m[0].length;
    }
    if (c === "√") { var r = atomEnd(s, i + 1, inParen); return r; }
    if (c === "(" || c === "[" || c === "{" || c === "|") {
      var close = c === "(" ? ")" : c === "[" ? "]" : c === "{" ? "}" : "|", depth = 0, k;
      if (c === "|") k = s.indexOf("|", i + 1);
      else for (k = i; k < s.length; k++) { if (s.charAt(k) === c) depth++; else if (s.charAt(k) === close) { depth--; if (!depth) break; } }
      if (k < 0 || k >= s.length) return -1;
      var inner = s.slice(i + 1, k).trim();
      if (!inner || span(inner, 0, true) !== inner.length) return -1;
      return k + 1;
    }
    return -1;
  }
  function span(s, i, inParen) {
    var j = i; if (s.charAt(j) === "−" || s.charAt(j) === "-") j++;
    var e = term(s, j, inParen); if (e < 0) return -1;
    for (;;) {
      var k = e; while (s.charAt(k) === " ") k++;
      var op = null; for (var o = 0; o < OPS.length; o++) if (s.charAt(k) === OPS[o]) { op = OPS[o]; break; }
      if (!op && inParen && s.charAt(k) === ",") op = ",";
      if (!op) break;
      k++; while (s.charAt(k) === " ") k++;
      if (s.charAt(k) === "−" || s.charAt(k) === "-") k++;
      var e2 = term(s, k, inParen); if (e2 < 0) break;
      e = e2;
    }
    return e;
  }
  F.findMath = function (text) {
    var out = [], buf = "", i = 0;
    while (i < text.length) {
      var prev = text.charAt(i - 1), c = text.charAt(i);
      if ((i === 0 || !/[\ẁ-ͯ.]/.test(prev)) && (reLetter.test(c) || /[\d(√Σ|[{*−]/.test(c))) {
        var bold = text.substr(i, 2) === "**" && !/\*\*/.test(text.slice(i + 2, i + 3));
        if (bold) { var eb = span(text, i + 2, false); if (eb > i + 2 && text.substr(eb, 2) === "**" && /[\/√]/.test(text.slice(i + 2, eb))) { if (buf) out.push({t: "text", s: buf}); buf = ""; out.push({t: "math", s: text.slice(i, eb + 2)}); i = eb + 2; continue; } }
        var e = span(text, i, false);
        if (e > i) {
          var seg = text.slice(i, e);
          if (/[\/√]/.test(seg) && !/^\*\*[^*]*$/.test(seg)) { if (buf) out.push({t: "text", s: buf}); buf = ""; out.push({t: "math", s: seg}); i = e; continue; }
        }
      }
      buf += c; i++;
    }
    if (buf) out.push({t: "text", s: buf});
    return out;
  };
})();

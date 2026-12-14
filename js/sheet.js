/* F.Sheet — PDF worksheets for handwritten programming.
   - build(x): lays one exercise out on US-Letter pages (question, given code, data, files, space to write) as real PDF
     page content: text in standard fonts and lines, no pictures.
   - A worksheet is stored INSIDE the drawing that is written on it (doc.ws). If the layout ever changes in an update, old
     handwriting keeps the exact page it was written on. Drawings without doc.ws are blank-page answers and stay as they were.
   - bg(): shows a page with PDF.js (js/vendor/pdfjs-…), as the background under the handwriting.
   - exportPDF(): joins any number of answers into one PDF; the pen strokes are added as vector lines at the same coordinates.
   Units: a page is 612 × 792 pt = 1000 × 1294 drawing units, so 1 unit = 0.612 pt on every screen and at every zoom. */
(function () {
  var F = FHQ, S = F.Sheet = {V: 1};
  var W = 612, H = 792, K = 0.612, M = 40, TOP = 46, BOT = 752, R = W - M;
  S.K = K; S.PAGE_U = H / K;

  /* ---------------------------------------------------------------- fonts (the PDF standard fonts; widths in 1/1000 em, Windows-1252, from 32) */
  var HV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,365,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,552,400,549,333,333,333,576,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,549,611,556,556,556,556,500,556,500];
  var HB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,365,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,552,400,549,333,333,333,576,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,549,611,611,611,611,611,556,611,556];
  var FONTS = {F1: "Helvetica", F2: "Helvetica-Bold", F3: "Courier", F4: "Courier-Bold", F5: "Symbol"};
  var W1252 = {8364: 128, 8218: 130, 402: 131, 8222: 132, 8230: 133, 8224: 134, 8225: 135, 710: 136, 8240: 137, 352: 138, 8249: 139, 338: 140, 381: 142, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 732: 152, 8482: 153, 353: 154, 8250: 155, 339: 156, 382: 158, 376: 159};
  var SYM = {"→": [174, 987], "≤": [163, 549], "≥": [179, 549], "≠": [185, 549], "−": [45, 549], "≈": [187, 549], "∈": [206, 713]};
  var MONO = {"→": "->", "≤": "<=", "≥": ">=", "≠": "!=", "−": "-", "⏎": " / ", "\t": "    "};
  S.unknown = {}; // characters no font has (checked by the tests; must stay empty)
  function code(ch) { var c = ch.charCodeAt(0); if (c >= 32 && c < 127 || c >= 160 && c < 256) return c; return W1252[c] || 0; }
  function runs(font, s) { // split into pieces that one font can draw
    var out = [], cur = null, mono = font === "F3" || font === "F4"; s = String(s); if (mono) s = s.replace(/[→≤≥≠−⏎\t]/g, function (c) { return MONO[c]; }); else s = s.replace(/⏎/g, "/");
    for (var i = 0; i < s.length; i++) {
      var ch = s[i], y = !mono && SYM[ch], f = y ? "F5" : font, c = y ? y[0] : code(ch); if (!c) { S.unknown[ch] = 1; c = 63; }
      if (!cur || cur.f !== f) out.push(cur = {f: f, b: [], w: 0}); cur.b.push(c); cur.w += y ? y[1] : mono ? 600 : (font === "F2" ? HB : HV)[c - 32];
    }
    return out;
  }
  function width(font, size, s) { return runs(font, s).reduce(function (a, r) { return a + r.w; }, 0) * size / 1000; }
  function lit(b) { return "(" + b.map(function (c) { return c === 40 || c === 41 || c === 92 ? "\\" + String.fromCharCode(c) : c > 126 ? "\\" + c.toString(8) : String.fromCharCode(c); }).join("") + ")"; }
  function n2(v) { return String(Math.round(v * 100) / 100); }

  /* ---------------------------------------------------------------- pen: writes page content, y grows downwards */
  function Pen() { this.pages = []; this.add(); }
  Pen.prototype = {
    add: function () { this.o = []; this.pages.push(this.o); this.y = TOP; },
    text: function (x, y, f, size, s, g) { var o = this.o, t = []; runs(f, s).forEach(function (r) { t.push("/" + r.f + " " + n2(size) + " Tf " + lit(r.b) + " Tj"); }); o.push((g || 0) + " g BT " + n2(x) + " " + n2(H - y) + " Td " + t.join(" ") + " ET"); return x + width(f, size, s); },
    line: function (x1, y1, x2, y2, c, w, dash) { this.o.push("q " + (c || "0.7 0.7 0.7") + " RG " + (w || 0.6) + " w " + (dash ? "[" + dash + "] 0 d " : "") + n2(x1) + " " + n2(H - y1) + " m " + n2(x2) + " " + n2(H - y2) + " l S Q"); },
    box: function (x, y, w, h, fill, stroke) { this.o.push("q " + (fill ? fill + " rg " : "") + (stroke ? stroke + " RG 0.7 w " : "") + n2(x) + " " + n2(H - y - h) + " " + n2(w) + " " + n2(h) + " re " + (fill && stroke ? "B" : fill ? "f" : "S") + " Q"); },
    need: function (h) { if (this.y + h > BOT) { this.add(); return true; } return false; },
    room: function () { return BOT - this.y; }
  };
  /* text with **bold** and `code`, wrapped; o: {size, x, gray, lead} */
  function tokens(s) {
    var out = [], bold = false, mono = false; String(s).split(/(\*\*|`)/).forEach(function (p) {
      if (p === "**" && !mono) { bold = !bold; return; } if (p === "`") { mono = !mono; return; } if (!p) return;
      p.split(/(\s+)/).forEach(function (w) { if (w) out.push({f: mono ? (bold ? "F4" : "F3") : bold ? "F2" : "F1", s: /^\s+$/.test(w) ? " " : w}); });
    });
    return out;
  }
  function para(p, s, o) {
    o = o || {}; var size = o.size || 10.5, x0 = o.x || M, lead = o.lead || size * 1.36, line = [], w = 0, max = R - x0, first = true;
    function tw(t) { return width(t.f, t.f === "F3" || t.f === "F4" ? size * 0.96 : size, t.s); }
    function out() { while (line.length && line[line.length - 1].s === " ") line.pop(); if (!line.length) return; p.need(lead); p.y += lead; var x = x0; if (first && o.mark) p.text(x0 - (o.hang || 14), p.y - size * 0.3, "F1", size, o.mark, o.gray); first = false; line.forEach(function (t) { p.text(x, p.y - size * 0.3, t.f, t.f === "F3" || t.f === "F4" ? size * 0.96 : size, t.s, o.gray); x += tw(t); }); line = []; w = 0; }
    var T = tokens(s); // pieces without a space between them stay together on one line
    for (var i = 0; i < T.length;) { var g = [T[i++]]; if (g[0].s !== " ") while (i < T.length && T[i].s !== " ") g.push(T[i++]); var gw = g.reduce(function (a, t) { return a + tw(t); }, 0); if (w + gw > max && line.length) { out(); if (g[0].s === " ") continue; } if (g[0].s === " " && !line.length) continue;
      if (gw > max) { g.forEach(function (t) { var b = t.s; while (b) { var k = b.length; while (k > 1 && w + tw({f: t.f, s: b.slice(0, k)}) > max) k--; var q = {f: t.f, s: b.slice(0, k)}; line.push(q); w += tw(q); b = b.slice(k); if (b) out(); } }); continue; } // longer than a whole line
      g.forEach(function (t) { line.push(t); }); w += gw; }
    out();
  }
  function rich(p, s, o) { // paragraphs, "1." and "-" lists
    o = o || {}; String(s || "").split("\n").forEach(function (l) {
      if (!l.trim()) { p.y += 5; return; } var m = l.match(/^\s*(\d+\.|[-•])\s+(.*)$/);
      if (m) para(p, m[2], Object.assign({}, o, {x: (o.x || M) + 16, mark: /\d/.test(m[1]) ? m[1] : "•", hang: 15})); else para(p, l, o);
    });
  }
  function head(p, s, keep) { p.need(18 + (keep || 30)); p.y += 18; p.text(M, p.y - 4, "F2", 10, s, 0.25); }
  function fold(l, n) { var out = []; while (l.length > n) { var k = l.lastIndexOf(" ", n); if (k < n * 0.5) k = n; out.push(l.slice(0, k)); l = "      " + l.slice(k).replace(/^ /, ""); } out.push(l); return out; }
  function listing(p, s, o) { // printed code or data, not meant to be changed
    o = o || {}; var L = String(s).replace(/\n+$/, "").split("\n"), long = L.reduce(function (a, l) { return Math.max(a, l.length); }, 0), size = Math.max(7.6, Math.min(o.size || 10, (R - M - 14) / Math.max(1, long) / 0.6)), n = Math.floor((R - M - 14) / size / 0.6), lead = size * 1.36, i = 0;
    L = L.reduce(function (a, l) { return a.concat(fold(l, n)); }, []);
    while (i < L.length) {
      p.need(Math.min(L.length - i, 3) * lead + 10); var k = Math.min(L.length - i, Math.floor((p.room() - 8) / lead)), y0 = p.y + 2; p.box(M, y0, R - M, k * lead + 7, "0.965 0.965 0.95"); p.line(M, y0, M, y0 + k * lead + 7, "0.65 0.65 0.6", 1.6);
      for (var j = 0; j < k; j++) p.text(M + 8, y0 + (j + 1) * lead - size * 0.15, "F3", size, L[i + j]); p.y = y0 + k * lead + 9; i += k;
    }
  }
  /* ---- space to write */
  var ROW = 25, IND = 33;
  function guides(p, x, y0, y1, step) { for (var k = 1; k <= 5; k++) if (x + k * step < R - 60) p.line(x + k * step, y0, x + k * step, y1, "0.82 0.84 0.88", 0.5, "1.5 3"); }
  function rows(p, n, x, step) { for (var left = n; left > 0;) { if (p.room() < ROW * Math.min(left, 2) + 2) p.add(); var k = Math.min(left, Math.floor(p.room() / ROW)), y0 = p.y; for (var j = 1; j <= k; j++) p.line(x, y0 + j * ROW, R, y0 + j * ROW, "0.72 0.79 0.9", 0.6); guides(p, x, y0 + 3, y0 + k * ROW, step || IND); p.y = y0 + k * ROW; left -= k; } }
  function area(p, title, min) { // lined area with indentation guides: at least min rows, then to the end of the page
    var fit = Math.floor((p.room() - 26) / ROW); if (fit < Math.min(min, 9)) { p.add(); fit = Math.floor((p.room() - 26) / ROW); }
    head(p, title); p.y += 4; rows(p, Math.max(min, fit), M); while (p.room() >= ROW) rows(p, Math.floor(p.room() / ROW), M);
  }

  /* ---------------------------------------------------------------- what the student must be able to see */
  var HASH = /\b([0-9a-f]{8})[0-9a-f]{56}\b/g;
  function bare(l) { return l.replace(/'[^']*'|"[^"]*"/g, "''"); }
  function cut(s) { return String(s).replace(HASH, "$1..."); } // a full 64-character hash is no use on paper
  S.prompt = function (x) { return String(x.prompt || "").replace("Run it, find the mistake", "Find the mistake").replace("Run it — it never finishes", "It never finishes"); }; // on paper nothing can be run
  function refLines(x) { // signatures from the official reference sheet that this question needs
    if (!F.gymRef || !(x.env === "baseline" || x.module)) return "";
    var L = F.gymRef.original.split("\n"), cls = "", by = []; L.forEach(function (l, i) { var c = l.match(/^class (\w+)/), d = l.match(/^(\s*)def (\w+)/); if (c) cls = c[1]; if (d) by.push({c: d[1] ? cls : "", n: d[2], l: l, s: L[i - 1] && /@staticmethod/.test(L[i - 1]) ? L[i - 1] : ""}); });
    var want = x.kind === "script" ? ["CreateAccount", "Member.change_password", "Member.search_items", "Buyer", "Buyer.buy_item", "Seller", "Seller.add_item", "Seller.remove_item", "Administrator", "Administrator.approve_account", "Administrator.remove_account", "Administrator.approve_item", "SuperAdmin", "SuperAdmin.create_admin"] : (x.given || []).map(function (g) { return (g.match(/^[\w.]+/) || [""])[0]; });
    var pick = by.filter(function (d) { return want.some(function (w) { var a = w.split("."), n = a.pop(), c = a.pop(); return d.n === n && (c ? c === d.c || c === "self" : true) || d.n === "__init__" && d.c === n; }); }), out = [], last = "";
    pick.forEach(function (d) { if (d.c && d.c !== last) out.push(L.filter(function (l) { return l.indexOf("class " + d.c) === 0; })[0]); last = d.c; if (d.s) out.push(d.s); out.push(d.l); });
    return out.join("\n");
  }
  /* → [{t: title, c: code/data, k: "code"|"file"|"sig"}] everything the question relies on, except the code to write on */
  S.context = function (x) {
    var out = [], s = x.setup || "", txt = [x.title, x.prompt, x.starter, x.template, x.func].join(" ");
    if (x.env === "baseline") {
      var tabs = s.split(/\n(?=Items\[:\])/), it = /item|price|seller/i.test(txt), me = /member|role|admin|password|email|account|log in/i.test(txt) && !/Member\.find_item|member\.search_items|search_items/.test(txt) || /Member\.find_member/.test(txt); if (!it && !me) it = me = true;
      var sig = refLines(x); if (sig) out.push({t: "Functions that already exist (from the official reference sheet)", c: sig, k: "sig"});
      if (me) out.push({t: "The global list Members: [0] memberID, [1] name, [2] email, [3] hashed password, [4] role, [5] status", c: tabs[0].replace("[:]", "").trim(), k: "code"});
      if (it && tabs[1]) out.push({t: "The global list Items: [0] itemID, [1] name, [2] description, [3] price, [4] imageName, [5] sellerID, [6] status", c: tabs[1].replace("[:]", "").trim(), k: "code"});
    } else {
      if (x.module) out.push({t: "Existing classes and functions (from the official reference sheet)", c: refLines(x), k: "sig"});
      if (s.trim()) out.push({t: "Already in the program: use it, do not write it again", c: s.trim(), k: "code"});
    }
    Object.keys(x.files || {}).forEach(function (f) { var c = x.files[f]; out.push({t: "Contents of the file " + f + (/[0-9a-f]{64}/.test(c) ? " (long password hashes are shortened here)" : ""), c: c.trim() ? c.replace(HASH, "$1...").replace(/\n$/, "") : "(the file is empty)", k: "file"}); });
    return out;
  };
  /* the code printed on the sheet, with its gaps. → [{l: text}|{gap: rows, ind, note}|{box: ind}|{inline: [before, after], ind}] ; end = a complete function / class is to be written below */
  S.template = function (x) {
    var out = [], end = false, sol = String(x.sol || "").split("\n"), def = "", src = String(x.kind === "line" ? x.template : x.starter || "").replace(/\n+$/, "").split("\n");
    function ind(l) { return l.match(/^\s*/)[0].length; }
    function body(name) { if (!name) return Math.max(3, sol.length - src.length + 2); var i = sol.findIndex(function (l) { return new RegExp("^\\s*(def|class) " + name + "\\b").test(l); }); if (i < 0) return 4; var n = 0, b = ind(sol[i]); for (i++; i < sol.length; i++) { if (sol[i].trim() && ind(sol[i]) <= b) break; if (sol[i].trim()) n++; } return n; }
    src.forEach(function (l, i) {
      var nx = src[i + 1], d = l.match(/^\s*(?:def|class)\s+(\w+)/); if (d) def = d[1];
      if (x.kind === "line") { if (l.trim() === "____") out.push({box: ind(l)}); else out.push({l: l}); return; }
      if (x.kind === "debug") { out.push({l: l}); return; }
      var p = l.match(/^(\s*)pass\s*(#.*)?$/), c = /^\s*#/.test(l);
      if (p) { if (p[2]) out.push({l: p[1] + p[2], note: 1}); out.push({gap: Math.max(3, Math.ceil(body(def) * 1.4) + 1), ind: ind(l)}); return; }
      if (c) { var more = nx !== undefined && (/^\s*pass\b/.test(nx) || /^\s*#/.test(nx)); if (!ind(l) && !more && src.slice(i + 1).every(function (z) { return !z.trim(); })) { end = true; return; } out.push({l: l, note: 1}); if (!more) out.push({gap: 3, ind: ind(l)}); return; }
      if (/\.\.\./.test(bare(l))) { var k = l.indexOf("..."); out.push({inline: [l.slice(0, k), l.slice(k + 3)]}); return; }
      out.push({l: l});
    });
    while (out.length && out[out.length - 1].l === "") out.pop();
    return {rows: out, end: end || x.kind === "script"};
  };
  var DO = {line: "Write the missing line in the box.", debug: "Correct the code directly on the printed lines: cross out, write above or beside them.", script: "Write the statements in the correct order.", code: "Write your code in the free space."};
  function work(p, x) {
    var t = S.template(x), CW = 6.6, SZ = 11, long = 0; t.rows.forEach(function (r) { if (r.l != null) long = Math.max(long, r.l.length); }); if (long * CW > R - M - 6) { CW = (R - M - 6) / long; SZ = CW / 0.6; }
    var dbg = x.kind === "debug", X = M + 4, lead = dbg ? 29 : 17, need = t.rows.reduce(function (a, r) { return a + (r.gap ? r.gap * ROW : r.box != null ? 40 : r.inline ? 34 : lead); }, 0);
    if (t.rows.length) {
      if (need + 24 > p.room() && (need + 24 < BOT - TOP || p.room() < 150)) p.add(); // printed code stays on one page when it fits
      head(p, dbg ? "Code to correct" : x.kind === "line" ? "Complete this code" : t.end ? "Given code" : "Complete this code", 60); p.y += 3;
      t.rows.forEach(function (r, i) {
        if (r.gap) { rows(p, r.gap, X + r.ind * CW, 4 * CW); p.y += 5; return; }
        if (r.box != null) { p.need(40); p.box(X + r.box * CW, p.y + 5, R - X - r.box * CW, 32, null, "0.45 0.58 0.8"); p.y += 40; return; }
        if (r.inline) { p.need(34); p.y += 30; var x1 = p.text(X, p.y - 5, "F3", SZ, r.inline[0]), x2 = Math.min(x1 + 230, R - 10 - r.inline[1].length * CW); p.line(x1 + 2, p.y - 2, x2, p.y - 2, "0.45 0.58 0.8", 0.9); p.text(x2 + 3, p.y - 5, "F3", SZ, r.inline[1]); p.y += 4; return; }
        var nx = t.rows[i + 1]; p.need(lead + (nx && nx.gap ? ROW * 2 : 0)); p.y += lead; p.text(X, p.y - 4.5, "F3", SZ, r.l, r.note ? 0.45 : 0);
      });
      p.y += 4;
    }
    var n = String(x.sol || "").split("\n").length;
    if (t.end) area(p, x.kind === "script" ? "Your statements" : "Your code", Math.max(12, Math.ceil(n * 1.35)));
    else if (dbg) area(p, "Optional: rewrite the corrected code here", 5);
    else if (p.room() > ROW * 2 + 30) area(p, "More space, if you need it", 2);
  }
  /* the whole question without the space to write; also used in front of old blank-page answers in an export */
  function question(p, x, o) {
    var b = F.gymBrief ? F.gymBrief(x) : null, KIND = {line: "Write one line", code: "Write code", debug: "Correct the code", script: "IDLE statements"}, top = (F.gymMeta || {}).topics || {};
    p.y = 40; p.text(M, p.y, "F1", 8.5, o.head || "Finals HQ · Programming, handwritten", 0.45); var r = "Exercise " + x.id; p.text(R - width("F1", 8.5, r), p.y, "F1", 8.5, r, 0.45); p.line(M, p.y + 5, R, p.y + 5, "0.75 0.75 0.75"); p.y += 9;
    para(p, "**" + (o.n ? "Question " + o.n + (o.of ? " of " + o.of : "") + ". " : x.rq ? "Review " + x.rq.replace("R", "") + ". " : "") + x.title.replace(/\*\*/g, "") + "**", {size: 15}); para(p, KIND[x.kind] + " · " + (top[x.t] || x.t), {size: 8.5, gray: 0.45}); p.y += 2;
    rich(p, S.prompt(x));
    if (x.orig) { head(p, "Professor's original wording"); rich(p, x.orig, {size: 9.5, gray: 0.2}); }
    if (x.example) rich(p, "Example: " + x.example, {size: 10}); if (x.note) rich(p, "Note: " + x.note, {size: 9, gray: 0.25}); if (x.data && x.env !== "baseline") rich(p, x.data, {size: 9.5});
    if (b) {
      var L = []; b.inputs.forEach(function (i) { L.push("- `" + i.name + "`: " + cut(i.meaning) + (i.ex ? " (for example `" + cut(i.ex) + "`)" : "")); }); if (L.length) { head(p, "What you get"); rich(p, L.join("\n"), {size: 9.5}); }
      if (b.produce.length || b.edges.length) { head(p, "What you must do"); rich(p, b.produce.concat(b.edges).map(function (s) { return "- " + cut(s).replace(/empty text ''/g, "empty text `''`").replace("(the tests use the returned value — printing it is not enough)", "(printing is not enough)").replace(/ ?\(the tests read the file afterwards\)/, ""); }).join("\n"), {size: 9.5}); }
      if (b.example && x.kind !== "script") { head(p, "Example"); listing(p, cut(b.example), {size: 9}); }
    }
    S.context(x).forEach(function (c) { head(p, c.t, 34); listing(p, c.c, {size: 9}); });
  }
  function feet(p, id) { p.pages.forEach(function (o, i) { p.o = o; p.text(M, 768, "F1", 7.5, id, 0.5); var s = "Page " + (i + 1) + " of " + p.pages.length; p.text(R - width("F1", 7.5, s), 768, "F1", 7.5, s, 0.5); }); }
  function hash(s) { var a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { a = (a * 33 ^ s.charCodeAt(i)) >>> 0; b = (b * 31 + s.charCodeAt(i)) >>> 0; } return a.toString(36) + b.toString(36); }
  /* o: {n, of, head} → {v, id, ex, pages: [page content]} */
  S.build = function (x, o) {
    o = o || {}; var p = new Pen(); question(p, x, o); p.y += 6; p.need(40); para(p, "**" + DO[x.kind] + "** The official reference sheet is allowed.", {size: 10}); work(p, x);
    var id = x.id + "@" + S.V + "-" + hash(p.pages.map(function (o) { return o.join("\n"); }).join("\f")); feet(p, id);
    return {v: S.V, id: id, ex: x.id, pages: p.pages.map(function (o) { return o.join("\n"); })};
  };

  /* ---------------------------------------------------------------- PDF file writer: fixed resources, so every stored page fits into every file */
  function latin(s) { var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
  function deflate(b) { if (typeof CompressionStream === "undefined") return Promise.resolve(null); try { return new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer().then(function (a) { return new Uint8Array(a); }, function () { return null; }); } catch (e) { return Promise.resolve(null); } }
  S.pdf = function (pages, info, plain) {
    return Promise.all(pages.map(function (c) { var b = latin(c); return plain ? {b: b} : deflate(b).then(function (z) { return z ? {b: z, z: 1} : {b: b}; }); })).then(function (st) {
      var out = [], len = 0, off = [], fk = Object.keys(FONTS), base = 5 + fk.length, n = pages.length; function add(x) { var b = typeof x === "string" ? latin(x) : x; out.push(b); len += b.length; } function obj(i, s, data) { off[i] = len; add(i + " 0 obj\n" + s); if (data) { add("\nstream\n"); add(data); add("\nendstream"); } add("\nendobj\n"); }
      function str(s) { return lit(String(s).split("").map(function (c) { return code(c) || 63; })); }
      add("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"); obj(1, "<< /Type /Catalog /Pages 2 0 R >>"); obj(2, "<< /Type /Pages /Count " + n + " /Kids [" + pages.map(function (_, i) { return base + 2 * i + " 0 R"; }).join(" ") + "] >>");
      obj(3, "<< /Title " + str((info || {}).title || "Finals HQ worksheet") + " /Subject " + str((info || {}).subject || "") + " /Creator (Finals HQ) >>"); obj(4, "<< /Type /ExtGState /ca 0.3 /CA 0.3 >>");
      fk.forEach(function (k, i) { obj(5 + i, "<< /Type /Font /Subtype /Type1 /BaseFont /" + FONTS[k] + (k === "F5" ? "" : " /Encoding /WinAnsiEncoding") + " >>"); });
      st.forEach(function (s, i) { obj(base + 2 * i, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << " + fk.map(function (k, j) { return "/" + k + " " + (5 + j) + " 0 R"; }).join(" ") + " >> /ExtGState << /GH 4 0 R >> >> /Contents " + (base + 2 * i + 1) + " 0 R >>"); obj(base + 2 * i + 1, "<< /Length " + s.b.length + (s.z ? " /Filter /FlateDecode" : "") + " >>", s.b); });
      var x = len, size = base + 2 * n; add("xref\n0 " + size + "\n0000000000 65535 f \n"); for (var i = 1; i < size; i++) add(("0000000000" + off[i]).slice(-10) + " 00000 n \n"); add("trailer\n<< /Size " + size + " /Root 1 0 R /Info 3 0 R >>\nstartxref\n" + x + "\n%%EOF\n");
      var all = new Uint8Array(len), k = 0; out.forEach(function (b) { all.set(b, k); k += b.length; }); return all;
    });
  };

  /* ---------------------------------------------------------------- handwriting as PDF lines: same geometry as drawStroke() in js/ink.js */
  function rgb(h) { var v = parseInt(String(h).replace("#", ""), 16) || 0; return [v >> 16 & 255, v >> 8 & 255, v & 255].map(function (c) { return n2(c / 255); }).join(" "); }
  function u(v) { return String(Math.round(v * 100) / 100); }
  function stroke(st) {
    var p = st.p, n = p.length / 3, o = [], lw = -1, i, j; if (!n) return "";
    function at(k) { return u(p[k * 3]) + " " + u(p[k * 3 + 1]); } function w(pr) { return st.w * (0.35 + 0.65 * pr); }
    o.push("q " + rgb(st.c) + " RG 1 J 1 j"); if (st.t === "hl") { o.push("/GH gs " + u(st.w) + " w " + at(0) + " m"); for (i = 1; i < n; i++) o.push(at(i) + " l"); if (n === 1) o.push(u(p[0] + 0.1) + " " + u(p[1]) + " l"); o.push("S Q"); return o.join("\n"); }
    if (n === 1) { o.push(u(w(p[2])) + " w " + at(0) + " m " + u(p[0] + 0.01) + " " + u(p[1]) + " l S Q"); return o.join("\n"); }
    for (j = 1; j < n; j++) {
      var q = u(w((p[j * 3 - 1] + p[j * 3 + 2]) / 2)), bx = p[j * 3 - 3], by = p[j * 3 - 2], cx = (bx + p[j * 3]) / 2, cy = (by + p[j * 3 + 1]) / 2; if (q !== lw) { o.push(q + " w"); lw = q; }
      if (j >= 2) { var ax = (p[j * 3 - 6] + bx) / 2, ay = (p[j * 3 - 5] + by) / 2; o.push(u(ax) + " " + u(ay) + " m " + u(ax + 2 / 3 * (bx - ax)) + " " + u(ay + 2 / 3 * (by - ay)) + " " + u(cx + 2 / 3 * (bx - cx)) + " " + u(cy + 2 / 3 * (by - cy)) + " " + u(cx) + " " + u(cy) + " c" + (j === n - 1 ? " " + at(j) + " l" : "") + " S"); }
      else o.push(at(0) + " m " + u(cx) + " " + u(cy) + " l" + (n === 2 ? " " + at(1) + " l" : "") + " S");
    }
    o.push("Q"); return o.join("\n");
  }
  function paper(pp) { // blank-page papers: same lines as paperDraw() in js/ink.js
    var o = ["q 1 w"], t = pp.type, PH = 1294, y, x; function l(a, b, c, d) { o.push(a + " " + b + " m " + c + " " + d + " l S"); }
    if (t === "lined" || t === "code") { var st = t === "code" ? 40 : 38, y0 = t === "code" ? 96 : 110; o.push(rgb("#c8d6ec") + " RG"); for (y = y0; y < PH - 40; y += st) l(20, y, 980, y); if (pp.margin || t === "lined") { o.push(rgb("#f0b4b4") + " RG"); l(78, 30, 78, PH - 30); } if (t === "code" && pp.guides) { o.push(rgb("#d4d4d8") + " RG [4 6] 0 d"); for (x = 1; x <= 6; x++) l(90 + x * 56, y0 - st, 90 + x * 56, PH - 50); } }
    else if (t === "grid") { o.push(rgb("#dfe5ee") + " RG"); for (x = 25; x < 1000; x += 25) l(x, 10, x, PH - 10); for (y = 25; y < PH; y += 25) l(10, y, 990, y); }
    o.push("Q"); return o.join("\n");
  }
  /* one written page as PDF content */
  S.inkPage = function (doc, i, stamp) {
    var ws = doc.ws && doc.ws.pages[i], s = doc.pages[i] ? doc.pages[i].s : [], cm = "q " + K + " 0 0 -" + K + " 0 792 cm\n", o = ws ? ["q\n" + ws + "\nQ"] : [cm + paper(doc.paper || {type: "lined"}) + "\nQ"], p;
    o.push(cm + s.filter(function (x) { return x.t === "hl"; }).concat(s.filter(function (x) { return x.t !== "hl"; })).map(stroke).join("\n") + "\nQ"); if (stamp) { p = new Pen(); p.text(M, 783, "F1", 7, stamp, 0.35); o.push(p.o.join("\n")); } return o.join("\n");
  };
  S.text = function (title, body, o) { var p = new Pen(); para(p, "**" + title + "**", {size: 16}); p.y += 6; body.forEach(function (b) { if (b.h) head(p, b.h, 40); if (b.t) rich(p, b.t, {size: b.size || 10}); if (b.c) listing(p, b.c, {size: b.size || 8.6}); p.y += 3; }); if (o && o.foot) feet(p, o.foot); return p.pages.map(function (x) { return x.join("\n"); }); };
  /* items: [{x: exercise, doc: drawing or null, n, of, stamp}] ; front: page contents that come first → Promise of PDF bytes */
  S.exportPDF = function (items, front, info) {
    var pages = (front || []).slice();
    items.forEach(function (it) {
      var d = it.doc, has = d && d.pages;
      if (has && d.ws) { for (var i = 0; i < Math.max(d.pages.length, d.ws.pages.length); i++) if (i < d.ws.pages.length || d.pages[i].s.length) pages.push(S.inkPage(d, i, it.stamp)); return; }
      var none = it.lost ? "THE HANDWRITING OF THIS ANSWER IS NOT IN THIS FILE (it was not on the device that made the PDF). Status: needs_review." : "(This question was left blank.)";
      if (it.sheet && !has) { S.build(it.x, {n: it.n, of: it.of}).pages.forEach(function (c, i) { pages.push(c + "\n" + stampOnly(it.stamp + (i ? "" : "   " + (it.lost ? "HANDWRITING MISSING" : "LEFT BLANK")))); }); if (it.lost) pages = pages.concat(S.text(none, [])); return; }
      var p = new Pen(); question(p, it.x, it); var t = S.template(it.x).rows; if (t.length) { head(p, "Code given with the question", 60); listing(p, it.x.kind === "line" ? it.x.template : it.x.starter, {size: 10}); } feet(p, "Question " + (it.n || it.x.id)); p.pages.forEach(function (o, i) { pages.push(o.join("\n") + (it.stamp ? "\n" + stampOnly(it.stamp) : "")); });
      if (has) { d.pages.forEach(function (g, i) { if (g.s.length || !i) pages.push(S.inkPage(d, i, it.stamp)); }); } else pages = pages.concat(S.text(none, []));
    });
    return S.pdf(pages, info);
  };
  function stampOnly(s) { var p = new Pen(); p.text(M, 783, "F1", 7, s, 0.35); return p.o.join("\n"); }
  S.blankPDF = function (xs, title, o) { var pages = []; xs.forEach(function (x, i) { pages = pages.concat(S.build(x, Object.assign({n: i + 1, of: xs.length, head: title}, o)).pages); }); return S.pdf(pages, {title: title}); };

  /* ---------------------------------------------------------------- showing a page: PDF.js draws it into a picture under the handwriting */
  var DIR = "js/vendor/pdfjs-4.10.38/", libP = null, worker = null, docs = {}, order = [], STEP = [1100, 1700, 2400], chain = Promise.resolve();
  function url(f) { return new URL(DIR + f, document.baseURI).href; }
  S.lib = function () { if (!libP) { libP = import(url("pdf.js")).then(function (m) { m.GlobalWorkerOptions.workerSrc = url("pdf.worker.js"); worker = new m.PDFWorker({name: "sheet"}); return m; }); libP.catch(function () { libP = null; }); } return libP; };
  function openPDF(ws) { return Promise.all([S.lib(), S.pdf(ws.pages, null, true)]).then(function (r) { return r[0].getDocument({data: r[1], worker: worker, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, standardFontDataUrl: url("fonts/")}).promise; }); }
  function draw(p, i, vpOf, w, h) { return p.then(function (d) { return d.getPage(i + 1); }).then(function (pg) { var c = document.createElement("canvas"); c.width = w; c.height = h; return pg.render({canvasContext: c.getContext("2d"), viewport: vpOf(pg), intent: "print"}).promise.then(function () { return c; }); }); }
  function whole(p, i, w) { return draw(p, i, function (pg) { return pg.getViewport({scale: w / W}); }, w, Math.round(w * H / W)); }
  /* if PDF.js cannot run in a browser, the same page content is drawn directly, so a question is never missing */
  S.plain = function (ws, i, w) {
    var c = document.createElement("canvas"), x = c.getContext("2d"), k = w / W, f = {F1: "Helvetica,Arial,sans-serif", F2: "Helvetica,Arial,sans-serif", F3: "Courier,'Courier New',monospace", F4: "Courier,'Courier New',monospace", F5: "Helvetica,Arial,sans-serif"}, back = {}; c.width = Math.round(w); c.height = Math.round(H * k);
    Object.keys(W1252).forEach(function (u) { back[W1252[u]] = String.fromCharCode(u); }); Object.keys(SYM).forEach(function (u) { back["s" + SYM[u][0]] = u; }); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
    function col(m) { return "rgb(" + m.trim().split(" ").map(function (v) { return Math.round(v * 255); }).join(",") + ")"; }
    ws.pages[i].split("\n").forEach(function (l) {
      var m = l.match(/^(\S+) g BT (\S+) (\S+) Td (.*) ET$/), g; if (m) { var tx = +m[2], ty = H - m[3], v = Math.round(m[1] * 255), re = /\/(F\d) (\S+) Tf \(((?:\\.|[^\\)])*)\) Tj/g; x.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; while ((g = re.exec(m[4]))) { var n = 0, s = g[3].replace(/\\(\d{3})|\\(.)|([\s\S])/g, function (_, o, e, r) { var cc = o ? parseInt(o, 8) : (e || r).charCodeAt(0); n += g[1] === "F5" ? 549 : g[1] > "F2" ? 600 : (g[1] === "F2" ? HB : HV)[cc - 32]; return (g[1] === "F5" ? back["s" + cc] : back[cc]) || String.fromCharCode(cc); }), wd = n * g[2] / 1000; x.font = (g[1] === "F2" || g[1] === "F4" ? "bold " : "") + g[2] + "px " + f[g[1]]; x.fillText(s, tx, ty, wd + 0.5); tx += wd; } return; }
      if ((m = l.match(/^q (\S+ \S+ \S+) RG (\S+) w (?:\[(.*?)\] 0 d )?(\S+) (\S+) m (\S+) (\S+) l S Q$/))) { x.strokeStyle = col(m[1]); x.lineWidth = +m[2]; x.setLineDash(m[3] ? m[3].split(" ").map(Number) : []); x.beginPath(); x.moveTo(+m[4], H - m[5]); x.lineTo(+m[6], H - m[7]); x.stroke(); x.setLineDash([]); return; }
      if ((m = l.match(/^q (?:(\S+ \S+ \S+) rg )?(?:(\S+ \S+ \S+) RG \S+ w )?(\S+) (\S+) (\S+) (\S+) re \w Q$/))) { var y = H - m[4] - m[6]; if (m[1]) { x.fillStyle = col(m[1]); x.fillRect(+m[3], y, +m[5], +m[6]); } if (m[2]) { x.strokeStyle = col(m[2]); x.lineWidth = 0.7; x.strokeRect(+m[3], y, +m[5], +m[6]); } }
    });
    return c;
  };
  function gone(c) { if (c) c.width = c.height = 0; } // gives the picture's memory back at once (important on iPad)
  function open(ws) {
    var e = docs[ws.id]; if (e) return e; e = docs[ws.id] = {im: {}, use: {}, busy: {}}; order.push(ws.id);
    while (order.length > 2) { var z = docs[order[0]]; delete docs[order.shift()]; Object.keys(z.im).forEach(function (i) { gone(z.im[i]); }); gone(z.det && z.det.c); z.p.then(function (d) { d.destroy(); }, function () {}); }
    e.p = openPDF(ws); e.p.catch(function (x) { console.error("Worksheet:", x); e.err = x; }); return e;
  }
  /* a picture of one page for previews and PNG export (one at a time; does not disturb the page that is open) */
  S.bitmap = function (ws, i, w) { var r = chain.then(function () { var p = openPDF(ws); return whole(p, i, Math.round(w)).then(function (c) { p.then(function (d) { d.destroy(); }); return c; }, function () { return S.plain(ws, i, w); }); }); chain = r.catch(function () {}); return r; };
  /* best picture that is ready now (or null); asks for a sharper one when needed and calls back when it is there */
  S.bg = function (ws, i, w, cb) {
    var e = open(ws), want = STEP.filter(function (s) { return s >= w; })[0] || STEP[STEP.length - 1], c = e.im[i]; e.use[i] = Date.now(); if (c && c.width >= want * 0.99) return c;
    if (!e.busy[i]) {
      e.busy[i] = 1; if (!c) setTimeout(function () { if (docs[ws.id] === e && !e.im[i]) { e.im[i] = S.plain(ws, i, want - 1); cb(); } }, 2500); // PDF.js is slow (first start, weak connection): show the question now, the real page replaces it
      (e.err ? Promise.resolve(S.plain(ws, i, want)) : whole(e.p, i, want).catch(function (x) { if (!e.err) console.error("Worksheet page:", x); return S.plain(ws, i, want); })).then(function (n) {
        delete e.busy[i]; if (docs[ws.id] !== e) { gone(n); return; } gone(e.im[i]); e.im[i] = n; var ks = Object.keys(e.im), now = Date.now();
        ks.sort(function (a, b) { return e.use[a] - e.use[b]; }).forEach(function (k) { if (Object.keys(e.im).length > 3 && now - e.use[k] > 1500) { gone(e.im[k]); delete e.im[k]; } }); cb();
      });
    }
    return c || null;
  };
  /* zoomed in further than the page picture is sharp: the visible part alone, at full screen resolution. r = {x, y, w, h} in drawing units, s = pixels per unit */
  S.detail = function (ws, i, r, s, cb) {
    var e = open(ws), d = e.det; if (d && d.i === i && Math.abs(d.s / s - 1) < 0.001 && d.r.x <= r.x + 0.5 && d.r.y <= r.y + 0.5 && d.r.x + d.r.w >= r.x + r.w - 0.5 && d.r.y + d.r.h >= r.y + r.h - 0.5) return d;
    clearTimeout(e.dT); if (e.err) return null;
    e.dT = setTimeout(function () { if (docs[ws.id] !== e) return; var k = e.dN = (e.dN || 0) + 1, w = Math.round(r.w * s), h = Math.round(r.h * s); if (w < 2 || h < 2 || w * h > 14e6) return; draw(e.p, i, function (pg) { return pg.getViewport({scale: s / K, offsetX: -r.x * s, offsetY: -r.y * s}); }, w, h).then(function (c) { if (docs[ws.id] !== e || e.dN !== k) { gone(c); return; } gone(e.det && e.det.c); e.det = {c: c, i: i, r: r, s: s}; cb(); }, function () {}); }, 180); return null;
  };
})();

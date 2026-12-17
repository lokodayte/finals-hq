/* Quick Review — Final Exam (Statistics → Quick review): one short question at a time, instant feedback,
   a short explanation every time, missed concepts come back a few questions later in other words.
   Saved in F.S.qr (synced like the rest of the state):
     q:  {id: {n, ok, s (correct in a row), w (last answer wrong), last}}
     tp: {topic: {n, ok}}
     s:  the open session {mode, size, list: [{id, v (1 = reworded version), p (option order), re}], i, n, r, ans, done}  */
(function () {
  var F = FHQ, U = F.u, QR = F.QR = {}, KEYS = "ABCD";
  function Qs() { return F.quickQuestions || []; }
  function byId(id) { for (var i = 0, L = Qs(); i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function st() {
    var S = F.S, r = S.qr && typeof S.qr === "object" ? S.qr : (S.qr = {});
    if (!r.q || typeof r.q !== "object") r.q = {}; if (!r.tp || typeof r.tp !== "object") r.tp = {};
    return r;
  }
  function save() { F.store.saveSoon(); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* what is shown for one list entry: the question or its reworded version */
  function view(e) {
    var q = byId(e.id); if (!q) return null;
    var b = e.v && q.alt ? q.alt : q, k = q.k;
    return {q: q, k: k, text: b.q, a: b.a, o: b.o || q.o, e: b.e, z: e.v ? null : q.z, zz: e.v ? null : q.zz, tb: e.v && q.alt.o ? null : q.tb};
  }
  function entry(id, v) { var q = byId(id), e = {id: id, v: v ? 1 : 0}; if (q.k === "mc") e.p = shuffle([0, 1, 2, 3]); return e; }
  function misses() { var r = st(); return Qs().filter(function (q) { return r.q[q.id] && r.q[q.id].w; }); }

  /* a new session: weak topics, missed questions and new questions first; well-known ones less often */
  QR.start = function (mode, size) {
    var r = st(), pool = mode === "miss" ? misses() : Qs().slice();
    if (!pool.length) return false;
    var w = pool.map(function (q) {
      var s = r.q[q.id] || {}, t = r.tp[q.t] || {}, miss = t.n ? (t.n - t.ok) / t.n : 0.5;
      var wt = mode === "read" ? 1 : (1 + 2 * miss + (s.w ? 2 : 0) + (s.n ? 0 : 0.5)) / (1 + Math.min(s.s || 0, 4) * 0.6);
      return {q: q, k: Math.pow(Math.random(), 1 / wt)};
    }).sort(function (a, b) { return b.k - a.k; });
    var n = size === "all" ? w.length : Math.min(+size || 10, w.length);
    r.s = {mode: mode, size: size, list: w.slice(0, n).map(function (x) { var s = r.q[x.q.id]; return entry(x.q.id, x.q.alt && s && s.n && Math.random() < 0.5); }), i: 0, n: 0, r: 0, ans: null, done: false, ts: Date.now()};
    save(); return true;
  };
  /* a missed question comes back after 4 other questions: its reworded version, or another question of the same concept */
  function retry(s, e) {
    var q = byId(e.id), base = e.id, used = s.list.filter(function (x) { return x.re && x.re === base; }).length;
    if (used >= 2) return;
    var near = s.list.slice(s.i + 1, s.i + 6).map(function (x) { return x.id; }), cand = null;
    if (q.alt) cand = entry(q.id, !e.v);
    else {
      var sib = Qs().filter(function (x) { return x.c === q.c && x.id !== q.id && near.indexOf(x.id) < 0; });
      cand = sib.length ? entry(sib[Math.floor(Math.random() * sib.length)].id, false) : entry(q.id, false);
    }
    cand.re = base; s.list.splice(Math.min(s.i + 5, s.list.length), 0, cand);
  }
  QR.answer = function (pick) {
    var r = st(), s = r.s; if (!s || s.done || s.ans) return;
    var e = s.list[s.i], v = view(e); if (!v) return;
    if (s.mode === "read") { s.ans = {shown: true}; save(); return; }
    var good = v.k === "tf" ? pick === v.a : pick === v.a;
    s.ans = {pick: pick, ok: good}; s.n++; if (good) s.r++;
    var qs = r.q[e.id] || (r.q[e.id] = {n: 0, ok: 0, s: 0}), tp = r.tp[v.q.t] || (r.tp[v.q.t] = {n: 0, ok: 0});
    qs.n++; tp.n++; qs.last = Date.now();
    if (good) { qs.ok++; tp.ok++; qs.s = (qs.s || 0) + 1; qs.w = false; } else { qs.s = 0; qs.w = true; retry(s, e); }
    save();
  };
  QR.next = function () { var s = st().s; if (!s || !s.ans) return; s.ans = null; s.i++; if (s.i >= s.list.length) s.done = true; save(); };
  QR.quit = function () { st().s = null; save(); };

  /* ---------------------------------------------------------------- normal curve with the asked area shaded */
  function curve(v) {
    var W = 320, H = 110, X = function (z) { return 10 + (z + 3.5) / 7 * (W - 20); }, Y = function (z) { return H - 22 - 78 * Math.exp(-z * z / 2); };
    function path(a, b) { var d = "", z; for (z = a; z <= b + 1e-9; z += 0.05) d += (d ? "L" : "M") + X(z).toFixed(1) + " " + Y(z).toFixed(1); return d; }
    function shade(a, b) { a = a == null ? -3.5 : a; b = b == null ? 3.5 : b; return '<path d="' + path(a, b) + "L" + X(b).toFixed(1) + " " + (H - 22) + "L" + X(a).toFixed(1) + " " + (H - 22) + 'Z" class="qr-sh"/>'; }
    var parts = v.zz ? [[null, -v.zz], [v.zz, null]] : [v.z], marks = [0];
    parts.forEach(function (p) { [p[0], p[1]].forEach(function (z) { if (z != null && marks.indexOf(z) < 0) marks.push(z); }); });
    var lab = function (z) { return String(z).replace("-", "−"); };
    return '<svg class="qr-curve" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Normal curve, shaded area is the probability asked">' + parts.map(function (p) { return shade(p[0], p[1]); }).join("") +
      '<path d="' + path(-3.5, 3.5) + '" class="qr-ln"/><line x1="10" x2="' + (W - 10) + '" y1="' + (H - 22) + '" y2="' + (H - 22) + '" class="qr-ax"/>' +
      marks.map(function (z) { return '<line x1="' + X(z) + '" x2="' + X(z) + '" y1="' + (H - 22) + '" y2="' + (H - 17) + '" class="qr-ax"/><text x="' + X(z) + '" y="' + (H - 5) + '" text-anchor="middle">' + lab(z) + "</text>"; }).join("") + "</svg>";
  }

  /* ---------------------------------------------------------------- screens */
  QR.view = function (el) {
    var r = st(), s = r.s;
    if (s && !s.done && s.list[s.i] && byId(s.list[s.i].id)) return card(el, r, s);
    if (s && s.done) return summary(el, r, s);
    lobby(el, r);
  };
  function lobby(el, r) {
    var m = misses().length, size = r.size || 10, topics = F.quickTopics, tps = Object.keys(topics).map(function (t) { var x = r.tp[t] || {n: 0, ok: 0}; return {t: t, n: x.n, ok: x.ok}; });
    var seen = tps.filter(function (x) { return x.n; }).sort(function (a, b) { return a.ok / a.n - b.ok / b.n; });
    el.innerHTML = '<div class="card qr"><h2>Quick Review — Final Exam</h2><p class="muted small">Short True/False and multiple-choice questions. Tap an answer, read one or two lines, go on. ' + Qs().length + " questions.</p>" +
      '<div class="qr-lbl">How many?</div><div class="seg" id="qrSize">' + [5, 10, 20, "all"].map(function (n) { return '<button class="btn sm' + (String(size) === String(n) ? " on" : "") + '" data-n="' + n + '">' + (n === "all" ? "All" : n) + "</button>"; }).join("") + "</div>" +
      '<div class="qr-modes"><button class="btn primary qr-big" data-m="all">All questions</button>' +
      '<button class="btn qr-big" data-m="miss"' + (m ? "" : " disabled") + ">Review mistakes only" + (m ? " (" + m + ")" : " — none yet") + "</button>" +
      '<button class="btn qr-big" data-m="read">Reading mode <span class="muted small">(no score)</span></button></div>' +
      (seen.length ? '<div class="qr-lbl">Your topics (weakest first)</div><div class="qr-tps">' + seen.map(function (x) { var p = Math.round(100 * x.ok / x.n); return '<div class="qr-tp"><span>' + U.esc(topics[x.t]) + '</span><span class="' + (p < 70 ? "bad" : p < 90 ? "warn" : "good") + '">' + x.ok + "/" + x.n + " · " + p + "%</span></div>"; }).join("") + "</div>" : "") +
      "</div>";
    el.querySelectorAll("#qrSize [data-n]").forEach(function (b) { b.onclick = function () { r.size = b.getAttribute("data-n") === "all" ? "all" : +b.getAttribute("data-n"); save(); lobby(el, r); }; });
    el.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { if (QR.start(b.getAttribute("data-m"), r.size || 10)) QR.view(el); }; });
  }
  function card(el, r, s) {
    var e = s.list[s.i], v = view(e), A = s.ans, read = s.mode === "read", total = s.list.length;
    var head = '<div class="qr-top"><span>' + (read ? "Reading" : s.mode === "miss" ? "Mistakes" : "Question") + " " + (s.i + 1) + " of " + total + "</span>" +
      (read ? "" : "<span>" + s.r + " right of " + s.n + (s.n ? " (" + Math.round(100 * s.r / s.n) + "%)" : "") + "</span>") +
      '<button class="btn sm" id="qrQuit">End</button></div><div class="qr-bar"><i style="width:' + Math.round(100 * s.i / total) + '%"></i></div>';
    var opts, right = v.k === "tf" ? v.a : v.a;
    if (v.k === "tf") opts = [[true, "1", "True"], [false, "2", "False"]];
    else opts = e.p.map(function (oi, j) { return [oi, KEYS[j], v.o[oi]]; });
    var btns = '<div class="qr-opts ' + v.k + '">' + opts.map(function (o) {
      var cls = "";
      if (A) { if (o[0] === right) cls = " ok"; else if (!read && o[0] === A.pick) cls = " no"; }
      return '<button class="qr-o' + cls + '" data-v="' + o[1] + '"' + (A || read ? " disabled" : "") + '><b>' + o[1] + "</b><span>" + U.esc(o[2]) + "</span></button>";
    }).join("") + "</div>";
    var rightTxt = v.k === "tf" ? (v.a ? "True" : "False") : KEYS[e.p.indexOf(v.a)] + ". " + v.o[v.a];
    var fb = A ? '<div class="qr-fb ' + (read ? "" : A.ok ? "good" : "bad") + '"><div class="qr-res">' + (read ? "Answer: " : A.ok ? "✓ Correct — " : "✗ Not quite. Answer: ") + "<b>" + U.esc(rightTxt) + "</b></div><p>" + U.esc(v.e) + "</p>" +
      (!read && !A.ok ? '<p class="tiny muted">This idea comes back in a few questions.</p>' : "") + "</div>" : "";
    var act = A ? '<button class="btn primary qr-next" id="qrNext">' + (s.i + 1 < total ? "Next" : "Finish") + ' <span class="kbd">Enter</span></button>' :
      read ? '<button class="btn primary qr-next" id="qrShow">Show answer <span class="kbd">Enter</span></button>' : "";
    el.innerHTML = '<div class="card qr" id="qrCard">' + head + '<div class="qr-topic">' + U.esc(F.quickTopics[v.q.t] || "") + (e.re ? " · again, in other words" : "") + "</div>" +
      (v.z || v.zz ? curve(v) : "") + (v.tb ? '<div class="qr-tb">' + v.tb.map(U.esc).join("<br>") + "</div>" : "") +
      '<div class="qr-q">' + U.esc(v.text) + "</div>" + btns + fb + '<div class="qr-act">' + act + "</div>" +
      '<div class="tiny muted qr-keys">' + (v.k === "tf" ? "Keys: 1 = True, 2 = False" : "Keys: A–D") + ", Enter = next</div></div>";
    el.querySelectorAll(".qr-o").forEach(function (b, j) { b.onclick = function () { pick(el, opts[j][0]); }; });
    var nx = el.querySelector("#qrNext"); if (nx) { nx.onclick = function () { QR.next(); QR.view(el); }; }
    var sh = el.querySelector("#qrShow"); if (sh) sh.onclick = function () { QR.answer(null); QR.view(el); };
    el.querySelector("#qrQuit").onclick = function () { if (!s.n || read) { QR.quit(); QR.view(el); } else F.ui.confirm("End this round? Your answers so far are kept in your topic scores.", function () { QR.quit(); QR.view(el); }); };
    var focus = el.querySelector("#qrNext") || el.querySelector("#qrShow"); if (focus && A) try { focus.focus({preventScroll: true}); } catch (x) {}
  }
  function pick(el, val) { QR.answer(val); QR.view(el); }
  function summary(el, r, s) {
    var read = s.mode === "read", m = misses().length, p = s.n ? Math.round(100 * s.r / s.n) : 0;
    el.innerHTML = '<div class="card qr"><h2>' + (read ? "Done reading" : "Round finished") + "</h2>" +
      (read ? '<p class="muted">' + s.list.length + " questions read.</p>" : '<p class="qr-score">' + s.r + " of " + s.n + " right · " + p + "%</p>") +
      '<div class="qr-modes"><button class="btn primary qr-big" id="qrAgain">Another round</button>' + (m ? '<button class="btn qr-big" id="qrMiss">Review mistakes only (' + m + ")</button>" : "") + '<button class="btn qr-big" id="qrHome">Back</button></div></div>';
    el.querySelector("#qrAgain").onclick = function () { QR.start(s.mode === "miss" && !m ? "all" : s.mode, s.size); QR.view(el); };
    var mb = el.querySelector("#qrMiss"); if (mb) mb.onclick = function () { QR.start("miss", s.size); QR.view(el); };
    el.querySelector("#qrHome").onclick = function () { QR.quit(); QR.view(el); };
  }

  /* keyboard: 1/2 True/False, A–D options, Enter next (only while the card is on screen) */
  document.addEventListener("keydown", function (ev) {
    var c = document.getElementById("qrCard"); if (!c || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") || document.querySelector(".modal-bg")) return;
    var k = ev.key.length === 1 ? ev.key.toUpperCase() : ev.key, b = null;
    if (k === "Enter") b = c.querySelector("#qrNext") || c.querySelector("#qrShow");
    else if (/^[12ABCD]$/.test(k)) b = c.querySelector('.qr-o[data-v="' + k + '"]:not([disabled])');
    if (b) { ev.preventDefault(); b.click(); }
  });
})();

/* Tap-to-explain for Philosophy: hard words and key terms get a dotted underline;
   tapping one shows a plain-English meaning (and the exam definition for key terms).
   F.gloss(root, {wordsOnly}) — wordsOnly skips key terms (used before a question is answered,
   so a definition can never give away the answer). */
(function () {
  var F = FHQ, U = F.u, IDX = null, RX_ALL = null, RX_WORDS = null;
  var SKIP = {A: 1, BUTTON: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, H1: 1, H2: 1, H3: 1, H4: 1, SUMMARY: 1, svg: 1, SVG: 1};

  function forms(g) {
    var out = [];
    g.t.split(" / ").forEach(function (part) {
      var base = part.replace(/\s*\([^)]*\)\s*/g, " ").trim();
      if (base) out.push(base);
      var par = part.match(/\(([^)]+)\)/); if (par && !/plato|king|wolf/i.test(par[1])) out.push(par[1]);
    });
    return out.concat(g.m || []);
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]"); }
  function build() {
    IDX = {};
    var all = [], words = [];
    (F.philGlossary || []).forEach(function (g, i) { forms(g).forEach(function (f) { var k = f.toLowerCase().replace(/’/g, "'"); if (!IDX[k]) { IDX[k] = {g: i}; all.push(f); } }); });
    Object.keys(F.philHardWords || {}).forEach(function (w) { var k = w.toLowerCase(); if (!IDX[k]) { IDX[k] = {w: w}; all.push(w); words.push(w); } });
    function rx(list) { list = list.slice().sort(function (a, b) { return b.length - a.length; }); return new RegExp("(^|[^A-Za-z’'-])((?:" + list.map(esc).join("|") + ")(?:e?s)?)(?=$|[^A-Za-z’'-])", "gi"); }
    RX_ALL = rx(all); RX_WORDS = rx(words);
  }
  function lookup(s) {
    var k = s.toLowerCase().replace(/’/g, "'"), e = IDX[k];
    if (!e && /s$/.test(k)) e = IDX[k.replace(/e?s$/, "")];
    return e;
  }

  F.gloss = function (root, opts) {
    if (!root || !F.philGlossary) return;
    if (!IDX) build();
    var rx = opts && opts.wordsOnly ? RX_WORDS : RX_ALL, seen = new WeakMap(), nodes = [];
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: function (n) {
      for (var p = n.parentNode; p && p !== root; p = p.parentNode) { if (SKIP[p.nodeName] || (p.classList && (p.classList.contains("gl") || p.classList.contains("gl-pop") || p.classList.contains("section-t"))) || (p.hasAttribute && p.hasAttribute("data-nogloss"))) return NodeFilter.FILTER_REJECT; }
      return /[A-Za-z]{3}/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    }});
    while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(function (n) {
      var block = n.parentNode.closest("p,li,td,dd,dt,label,.tx,.say,.r,.f,.bk,div") || root, used = seen.get(block);
      if (!used) { used = {}; seen.set(block, used); }
      var txt = n.nodeValue, frag = null, last = 0, m;
      rx.lastIndex = 0;
      while ((m = rx.exec(txt))) {
        var word = m[2], e = lookup(word); if (!e) continue;
        var key = e.g != null ? "g" + e.g : "w" + e.w; if (used[key]) continue; used[key] = 1;
        var start = m.index + m[1].length;
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(txt.slice(last, start)));
        var sp = document.createElement("span"); sp.className = "gl" + (e.g != null ? " key" : ""); sp.setAttribute("data-gk", key); sp.setAttribute("tabindex", "0"); sp.setAttribute("role", "button"); sp.textContent = word;
        frag.appendChild(sp); last = start + word.length;
      }
      if (frag) {
        frag.appendChild(document.createTextNode(txt.slice(last)));
        // inside a flex/grid box each piece would become its own item, so keep the sentence together in one span
        var d = getComputedStyle(n.parentNode).display;
        if (/flex|grid/.test(d)) { var wrap = document.createElement("span"); wrap.appendChild(frag); frag = wrap; }
        n.parentNode.replaceChild(frag, n);
      }
    });
  };

  /* ---------- popover ---------- */
  var pop = null;
  function close() { if (pop) { pop.remove(); pop = null; } }
  function show(el) {
    close();
    var k = el.getAttribute("data-gk"), h, PG = F.PG, ruOn = F.S.settings.philRu !== false, wkey, topic = null;
    if (k[0] === "g") {
      var g = F.philGlossary[+k.slice(1)], v = (F.philVisual || {})[g.who], ru = ruOn ? (F.philRu || {})[g.t] : null;
      wkey = g.t; topic = g.who === "general" ? null : g.who;
      // order: simplest meaning → Russian → example → academic definition (optional)
      h = '<div class="gp-t">' + (v ? v.icon + " " : "📌 ") + U.esc(g.t) + (PG ? " " + PG.priBadge(PG.pri(g.t)) : "") + '</div><div class="gp-plain">' + U.esc(g.plain) + "</div>" +
        (ru ? '<div class="gp-ru" lang="ru">🇷🇺 ' + U.esc(ru[0]) + (ru[1] ? ' <span class="muted">— ' + U.esc(ru[1]) + "</span>" : "") + "</div>" : "") +
        (g.ex ? '<div class="gp-ex">💡 ' + U.esc(g.ex) + "</div>" : "") +
        '<details class="gp-exam"><summary>📝 Academic / exam definition</summary>' + U.esc(g.exam) + "</details>" + '<a class="gp-more" href="#/phil?tab=defs&q=' + encodeURIComponent(g.t) + '">All definitions →</a>';
    } else {
      var word = k.slice(1), hr = ruOn ? (F.philHardRu || {})[word] : null; wkey = "w:" + word;
      h = '<div class="gp-t">💬 ' + U.esc(word) + '</div><div class="gp-plain">= ' + U.esc(F.philHardWords[word]) + "</div>" + (hr ? '<div class="gp-ru" lang="ru">🇷🇺 ' + U.esc(hr) + "</div>" : "");
    }
    var st = PG && F.S.phil.g.words[wkey];
    if (PG) h += '<div class="gp-mark"><button class="btn sm' + (st && st.s === "know" ? " on" : "") + '" data-gm="know">✓ I know this</button><button class="btn sm' + (st && st.s === "forget" ? " on" : "") + '" data-gm="forget">🔁 I keep forgetting</button></div>';
    pop = document.createElement("div"); pop.className = "gl-pop"; pop.setAttribute("role", "dialog"); pop.innerHTML = h + '<button class="gp-x" aria-label="Close">×</button>';
    document.body.appendChild(pop);
    var r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2));
    var top = r.bottom + 8; if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 8);
    pop.style.left = left + "px"; pop.style.top = top + "px";
    pop.querySelector(".gp-x").onclick = close;
    var a = pop.querySelector(".gp-more"); if (a) a.onclick = close;
    pop.querySelectorAll("[data-gm]").forEach(function (b) { b.onclick = function () { PG.markWord(wkey, b.getAttribute("data-gm"), topic || (F.route.q && F.route.q.t) || null); pop.querySelectorAll("[data-gm]").forEach(function (y) { y.classList.toggle("on", y === b); }); F.ui.toast(b.getAttribute("data-gm") === "know" ? "Marked as known ✓" : "Added to your vocabulary review 🔁"); }; });
  }
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest(".gl");
    if (el && el.closest(".am.quiz .am-box:not(.shown)")) el = null;
    if (el) { e.preventDefault(); e.stopPropagation(); show(el); return; }
    if (pop && !pop.contains(e.target)) close();
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); else if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("gl")) { e.preventDefault(); show(e.target); } });
  window.addEventListener("hashchange", close);
  document.addEventListener("scroll", close, true);
})();

(function () {
  var F = FHQ, U = F.u, E = F.E, sm = F.sm;
  var TABS = [["home", "Workbook"], ["test", "Practice test"], ["work", "Practice"], ["mock", "Mock finals"], ["guide", "Study guide"], ["results", "Results"], ["ready", "Readiness"], ["notebook", "Notebook"], ["start", "Quick quizzes"], ["formulas", "Formulas"], ["viz", "Visualizer"], ["tables", "Tables"], ["calc", "Calculators"], ["overview", "Exam details"]];
  /* workbook pages that are not tabs of their own, and which tab they highlight */
  var SUB = {solve: "work", sessdone: "work", review: "notebook", mreview: "mock", print: "mock"};
  F.views.stats = function (el, q) {
    var tab = q.tab || "home", WV = F.wbViews;
    if (WV && (WV[tab] && tab !== "workspace")) {
      var w = F.WB.ensure(), act = w.active && !w.active.done;
      el.innerHTML = (tab === "solve" || tab === "review" || tab === "mreview" || (tab === "mock" && act) ? "" : '<div class="page-h no-print"><div><h1>' + F.ui.badge("stats") + ' Statistics — MATH 130</h1><div class="muted small">Handwritten workbook · the professor\'s practice test · mock finals</div></div></div>' + F.ui.tabs(TABS, SUB[tab] || tab, "#/stats")) +
        (act && tab !== "mock" && tab !== "print" ? '<div class="notice warn no-print">A mock final is in progress. <a class="btn sm primary" href="#/stats?tab=mock">Return to the exam</a></div>' : "") + '<div id="stBody"></div>';
      if (act && tab !== "mock" && tab !== "print") return;
      WV[tab](el.querySelector("#stBody"), q);
      return;
    }
    el.innerHTML = '<div class="page-h"><div><h1>' + F.ui.badge("stats") + " Statistics — MATH 130</h1><div class=\"muted small\">Final: Thu Dec 17, 8:00 AM (calendar). Hypothesis testing gets extra focus.</div></div><div class=\"row\"><a class=\"btn primary\" href=\"#/exams?subject=stats\">Practice exams</a></div></div>" + F.ui.tabs(TABS, tab, "#/stats") + '<div id="stBody"></div>';
    var b = el.querySelector("#stBody");
    ({start: function (b) { F.startPage(b, "stats"); }, overview: overview, viz: viz, formulas: formulas, tables: tables, calc: calc})[tab](b, q);
  };

  function overview(b) {
    var sc = F.statsScope, ts = E.topicStats("stats");
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Confirmed exam topics <span class="src prof">study guide + practice test</span></h2><ul>' + sc.confirmed.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + "</ul><h3>Question style</h3><ul>" + sc.style.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + '</ul><h3>Where points are lost</h3><p class="small">' + U.esc(sc.difficulty) + '</p></div><div class="stack"><div class="card"><h2>Not confirmed — ask your professor</h2><ul>' + sc.unknown.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + '</ul></div><div class="card"><h2>Your topics</h2><table class="tbl"><thead><tr><th>Topic</th><th>Answers</th><th>Recent</th><th>Status</th></tr></thead><tbody>' +
      Object.keys(ts).map(function (k) { var o = ts[k], l = F.statsLessons.filter(function (x) { return x.topics.indexOf(k) >= 0; })[0]; return "<tr><td>" + (l ? '<a href="#/library?lesson=' + l.id + '">' : "") + U.esc(E.topicName("stats", k)) + (l ? "</a>" : "") + (F.statsWeakFocus.indexOf(k) >= 0 ? ' <span class="pill">focus</span>' : "") + "</td><td>" + o.n + "</td><td>" + U.pct(o.acc) + '</td><td class="lv-' + o.level + '">' + E.levelLabel[o.level] + "</td></tr>"; }).join("") +
      '</tbody></table></div></div></div><div class="card" style="margin-top:.9rem"><h2>Lessons</h2><div class="grid g3">' + F.statsLessons.map(function (l) { return '<a class="sr-item card flat" href="#/library?lesson=' + l.id + '"><strong>' + U.esc(l.title) + '</strong><div class="tiny muted">' + U.esc(l.chapter) + "</div></a>"; }).join("") + "</div></div>";
  }

  /* ---------- interactive distribution visualizer ---------- */
  function viz(b) {
    var st = {dist: "z", df: 15, tail: "two", alpha: 0.05, stat: 1.8, mode: "test", conf: 0.95, mu: 74, sigma: 8, a: 70, bnd: 82, area: "between"};
    b.innerHTML = '<div class="grid g3"><div class="card span2 viz"><canvas id="vz" width="900" height="320" aria-label="Distribution plot"></canvas><div id="vzOut" style="margin-top:.6rem"></div></div><div class="card"><h3>Controls</h3>' +
      '<label class="f">Mode</label><select id="vMode"><option value="test">Hypothesis test (p-value & rejection region)</option><option value="ci">Confidence interval (critical values)</option><option value="prob">Normal probability (μ, σ)</option></select>' +
      '<div id="vTest"><label class="f">Distribution</label><select id="vDist"><option value="z">Standard Normal (z)</option><option value="t">t-distribution</option></select>' +
      '<div id="vDfW"><label class="f">Degrees of freedom (n − 1): <strong id="vDfL"></strong></label><input type="range" id="vDf" min="1" max="100" style="width:100%"></div>' +
      '<div id="vTailW"><label class="f">Alternative hypothesis</label><select id="vTail"><option value="left">Hₐ: &lt; (left-tailed)</option><option value="right">Hₐ: &gt; (right-tailed)</option><option value="two">Hₐ: ≠ (two-tailed)</option></select>' +
      '<label class="f">Significance level α</label><select id="vAlpha"><option>0.10</option><option selected>0.05</option><option>0.025</option><option>0.01</option></select>' +
      '<label class="f">Test statistic: <strong id="vStatL"></strong></label><input type="range" id="vStat" min="-4" max="4" step="0.01" style="width:100%"><input type="number" id="vStatN" step="0.001" style="width:7rem"></div>' +
      '<div id="vConfW"><label class="f">Confidence level</label><select id="vConf"><option value="0.8">80%</option><option value="0.9">90%</option><option value="0.95" selected>95%</option><option value="0.98">98%</option><option value="0.99">99%</option></select></div></div>' +
      '<div id="vProb"><div class="grid g2"><div><label class="f">μ</label><input type="number" id="pMu" value="74"></div><div><label class="f">σ</label><input type="number" id="pSig" value="8"></div></div><label class="f">Area</label><select id="pArea"><option value="lt">P(X &lt; a)</option><option value="gt">P(X &gt; a)</option><option value="between" selected>P(a &lt; X &lt; b)</option></select><div class="grid g2"><div><label class="f">a</label><input type="number" id="pA" value="70"></div><div><label class="f">b</label><input type="number" id="pB" value="82"></div></div></div>' +
      '<p class="tiny muted" style="margin-top:.6rem">Red = rejection region (area α). Blue = p-value (area beyond your statistic in the direction of Hₐ). If the blue area is smaller than the red, the statistic is inside the rejection region → reject H₀.</p></div></div>';
    var cv = b.querySelector("#vz"), $ = function (id) { return b.querySelector("#" + id); };
    $("vDf").value = st.df; $("vStat").value = st.stat; $("vStatN").value = st.stat; $("vTail").value = st.tail;
    function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888"; }
    function draw() {
      var isT = st.dist === "t" && st.mode !== "prob", df = st.df;
      var pdf = function (x) { return isT ? sm.tPdf(x, df) : sm.normPdf(x); };
      var cdf = function (x) { return isT ? sm.tCdf(x, df) : sm.phi(x); };
      var inv = function (p) { return isT ? sm.tInv(p, df) : sm.invPhi(p); };
      $("vDfW").style.display = st.dist === "t" ? "" : "none"; $("vDfL").textContent = df;
      $("vTest").style.display = st.mode === "prob" ? "none" : ""; $("vProb").style.display = st.mode === "prob" ? "" : "none";
      $("vTailW").style.display = st.mode === "test" ? "" : "none"; $("vConfW").style.display = st.mode === "ci" ? "" : "none";
      $("vStatL").textContent = (+st.stat).toFixed(3);
      var dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 800, H = 300; cv.width = W * dpr; cv.height = H * dpr;
      var g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var lo = -4, hi = 4, pad = 30, base = H - 36, top = 18, ymax = 0.42;
      var X = function (x) { return pad + (x - lo) / (hi - lo) * (W - 2 * pad); }, Y = function (y) { return base - y / ymax * (base - top); };
      function shade(a, c, color) { a = Math.max(a, lo); c = Math.min(c, hi); if (c <= a) return; g.beginPath(); g.moveTo(X(a), base); for (var x = a; x <= c; x += 0.01) g.lineTo(X(x), Y(pdf(x))); g.lineTo(X(c), Y(pdf(c))); g.lineTo(X(c), base); g.closePath(); g.fillStyle = color; g.fill(); }
      var text = css("--text"), muted = css("--muted"), red = "rgba(220,38,38,.35)", blue = "rgba(47,111,237,.45)", out = "";
      if (st.mode === "test") {
        var a = st.alpha, crit, t = +st.stat, pv;
        if (st.tail === "left") { crit = [inv(a)]; shade(lo, crit[0], red); pv = cdf(t); shade(lo, t, blue); }
        else if (st.tail === "right") { crit = [inv(1 - a)]; shade(crit[0], hi, red); pv = 1 - cdf(t); shade(t, hi, blue); }
        else { var c2 = inv(1 - a / 2); crit = [-c2, c2]; shade(lo, -c2, red); shade(c2, hi, red); pv = 2 * (1 - cdf(Math.abs(t))); shade(lo, -Math.abs(t), blue); shade(Math.abs(t), hi, blue); }
        crit.forEach(function (c) { g.strokeStyle = "#dc2626"; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(X(c), base); g.lineTo(X(c), top); g.stroke(); g.setLineDash([]); g.fillStyle = "#dc2626"; g.font = "12px sans-serif"; g.fillText((isT ? "t*" : "z*") + "=" + c.toFixed(3), X(c) - 30, top + 10); });
        g.strokeStyle = css("--accent"); g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(t), base); g.lineTo(X(t), Y(pdf(t)) - 12); g.stroke(); g.lineWidth = 1; g.fillStyle = css("--accent"); g.fillText((isT ? "t" : "z") + "=" + t.toFixed(3), X(t) + 4, Y(pdf(t)) - 14);
        var reject = pv <= a;
        out = '<div class="grid g3"><div><div class="small muted">Critical value' + (crit.length > 1 ? "s" : "") + "</div><strong>" + crit.map(function (c) { return c.toFixed(3); }).join(" and ") + '</strong></div><div><div class="small muted">p-value</div><strong>' + pv.toFixed(4) + '</strong></div><div><div class="small muted">Decision at α = ' + a + '</div><strong class="' + (reject ? "good" : "bad") + '">' + (reject ? "Reject H₀" : "Fail to reject H₀") + "</strong></div></div>" +
          '<p class="small" style="margin-top:.4rem">' + (st.tail === "two" ? "Two-tailed: α/2 = " + (a / 2) + " in each tail; the p-value doubles the area beyond |" + (isT ? "t" : "z") + "|." : st.tail === "left" ? "Left-tailed: the p-value is the area to the LEFT of the statistic." : "Right-tailed: the p-value is the area to the RIGHT of the statistic.") +
          " Check: the statistic is " + (reject ? "inside" : "outside") + " the rejection region, which agrees with p " + (reject ? "≤" : ">") + " α." + (isT ? " (df = " + df + ")" : "") + "</p>";
      } else if (st.mode === "ci") {
        var cs = inv(1 - (1 - st.conf) / 2); shade(-cs, cs, "rgba(22,163,74,.3)"); shade(lo, -cs, red); shade(cs, hi, red);
        [-cs, cs].forEach(function (c) { g.strokeStyle = "#16a34a"; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(X(c), base); g.lineTo(X(c), top); g.stroke(); g.setLineDash([]); g.fillStyle = "#16a34a"; g.font = "12px sans-serif"; g.fillText(c.toFixed(3), X(c) - 18, top + 10); });
        out = "<p><strong>" + Math.round(st.conf * 100) + "%</strong> of the area lies between <strong>" + (-cs).toFixed(3) + "</strong> and <strong>" + cs.toFixed(3) + "</strong>. Critical value " + (isT ? "t* (df " + df + ")" : "z*") + " = <strong>" + cs.toFixed(3) + "</strong>; each tail holds " + ((1 - st.conf) / 2).toFixed(3) + ".</p>" + (isT ? '<p class="small muted">Compare with z* = ' + sm.invPhi(1 - (1 - st.conf) / 2).toFixed(3) + ": t* is larger for small df (heavier tails).</p>" : "");
      } else {
        var mu = +st.mu, sg = +st.sigma || 1, za = (st.a - mu) / sg, zb = (st.bnd - mu) / sg, res;
        if (st.area === "lt") { shade(lo, za, blue); res = sm.tablePhi(za); out = "z = (" + st.a + " − " + mu + ")/" + sg + " = <strong>" + za.toFixed(2) + "</strong> → table: P(Z &lt; " + za.toFixed(2) + ") = <strong>" + res.toFixed(4) + "</strong>"; }
        else if (st.area === "gt") { shade(za, hi, blue); res = 1 - sm.tablePhi(za); out = "z = <strong>" + za.toFixed(2) + "</strong> → P(Z &gt; z) = 1 − " + sm.tablePhi(za).toFixed(4) + " = <strong>" + res.toFixed(4) + "</strong>"; }
        else { shade(za, zb, blue); res = sm.tablePhi(zb) - sm.tablePhi(za); out = "z₁ = <strong>" + za.toFixed(2) + "</strong>, z₂ = <strong>" + zb.toFixed(2) + "</strong> → " + sm.tablePhi(zb).toFixed(4) + " − " + sm.tablePhi(za).toFixed(4) + " = <strong>" + res.toFixed(4) + "</strong>"; }
        out = "<p>" + out + '</p><p class="small muted">Uses the printed-table method (z rounded to 2 decimals, areas to 4). x-axis shows z; x = μ + zσ.</p>';
      }
      // curve + axis
      g.strokeStyle = text; g.lineWidth = 2; g.beginPath(); for (var x = lo; x <= hi; x += 0.02) { if (x === lo) g.moveTo(X(x), Y(pdf(x))); else g.lineTo(X(x), Y(pdf(x))); } g.stroke(); g.lineWidth = 1;
      g.strokeStyle = muted; g.beginPath(); g.moveTo(pad, base); g.lineTo(W - pad, base); g.stroke(); g.fillStyle = muted; g.font = "11px sans-serif";
      for (var k = -4; k <= 4; k++) { g.fillText(String(k), X(k) - 3, base + 14); if (st.mode === "prob") g.fillText(String(Math.round((+st.mu + k * st.sigma) * 100) / 100), X(k) - 8, base + 28); }
      $("vzOut").innerHTML = out;
    }
    function bind(id, key, num, ev) { var x = $(id); x.addEventListener(ev || "input", function () { st[key] = num ? +x.value : x.value; if (id === "vStat") $("vStatN").value = x.value; if (id === "vStatN") $("vStat").value = x.value; draw(); }); }
    bind("vMode", "mode", false, "change"); bind("vDist", "dist", false, "change"); bind("vDf", "df", true); bind("vTail", "tail", false, "change"); bind("vAlpha", "alpha", true, "change"); bind("vStat", "stat", true); bind("vStatN", "stat", true); bind("vConf", "conf", true, "change");
    bind("pMu", "mu", true); bind("pSig", "sigma", true); bind("pA", "a", true); bind("pB", "bnd", true); bind("pArea", "area", false, "change");
    window.addEventListener("resize", draw); F.cleanup = function () { window.removeEventListener("resize", draw); };
    draw();
  }

  /* ---------- formula sheet ---------- */
  F.statsFormulas = function () {
    var L = [];
    F.statsLessons.forEach(function (l) { (l.formulas || []).forEach(function (f) { L.push({name: f.name, f: f.f, when: f.when, why: f.why, lesson: l.id, topic: l.title, src: l.source}); }); });
    L.push({name: "Critical values z*", f: "| Confidence | 80% | 90% | 95% | 98% | 99% |\n|---|---|---|---|---|---|\n| ⟪z*⟫ | 1.282 | 1.645 | 1.96 | 2.326 | 2.576 |", when: "z-intervals; two-tailed z critical values at α = 1 − C.", why: "Middle C% of N(0,1).", lesson: "ci-prop", topic: "Confidence intervals", src: "prof"});
    L.push({name: "Large-counts condition (interval)", f: "⟪np̂ ≥ 10⟫  and  ⟪n(1 − p̂) ≥ 10⟫", when: "Before a one-proportion z-interval.", why: "Makes the sampling distribution of p̂ approximately Normal.", lesson: "ci-prop", topic: "Confidence intervals", src: "prof"});
    L.push({name: "Large-counts condition (test)", f: "⟪np₀ ≥ 10⟫  and  ⟪n(1 − p₀) ≥ 10⟫", when: "Before a one-proportion z-test.", why: "Under H₀ the true proportion is p₀.", lesson: "ht-prop", topic: "Hypothesis tests", src: "prof"});
    L.push({name: "Decision rule", f: "p-value ⟪≤ α⟫ → **reject** ⟪H₀⟫\n\np-value ⟪> α⟫ → **fail to reject** ⟪H₀⟫", when: "Every hypothesis test.", why: "α is the largest risk of a false rejection you accept.", lesson: "ht-decision", topic: "Hypothesis tests", src: "prof"});
    L.push({name: "Sample size effect", f: "⟪ME ∝ 1/√n⟫ — 4 times the sample size gives half the margin of error", when: "Questions about width / precision.", why: "√n is in the denominator of the SE.", lesson: "ci-interp", topic: "Interpreting CIs", src: "prof"});
    return L;
  };
  function formulas(b, q) {
    var L = F.statsFormulas();
    b.innerHTML = '<div class="card"><div class="row between"><input id="fq" type="search" placeholder="🔎 Find a formula (e.g. proportion, t, p-value)" style="flex:1;max-width:420px" value="' + U.esc(q.q || "") + '"><label class="chk small"><input type="checkbox" id="fStar"> starred only</label></div><div id="fl" style="margin-top:.6rem"></div></div>';
    function draw() {
      var f = b.querySelector("#fq").value.toLowerCase(), only = b.querySelector("#fStar").checked;
      b.querySelector("#fl").innerHTML = L.filter(function (x) { return (!f || (x.name + x.f + x.when + x.topic).toLowerCase().indexOf(f) >= 0) && (!only || F.S.starred["f:" + x.name]); }).map(function (x) {
        return '<div class="fx-wrap"><button class="icon-btn fx-star" data-star="' + U.esc(x.name) + '" aria-label="Star this formula">' + (F.S.starred["f:" + x.name] ? "★" : "☆") + "</button>" + F.formulaHtml(x) + "</div>";
      }).join("") || '<p class="muted">No formulas match.</p>';
      b.querySelectorAll("[data-star]").forEach(function (s) { s.onclick = function () { var k = "f:" + s.getAttribute("data-star"); F.S.starred[k] = !F.S.starred[k]; F.store.saveSoon(); draw(); }; });
    }
    b.querySelector("#fq").oninput = draw; b.querySelector("#fStar").onchange = draw; draw();
  }

  /* ---------- tables ---------- */
  F.zTableHtml = function (hz) {
    var h = '<div class="tbl-wrap"><table class="ztable"><thead><tr><th>z</th>' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (c) { return "<th>.0" + c + "</th>"; }).join("") + "</tr></thead><tbody>";
    var rows = []; for (var r = 34; r >= 0; r--) rows.push([-1, r]); for (r = 0; r <= 34; r++) rows.push([1, r]);
    rows.forEach(function (rw) {
      h += "<tr><th>" + (rw[0] < 0 ? "−" : "") + (rw[1] / 10).toFixed(1) + "</th>";
      for (var c = 0; c <= 9; c++) { var z = Math.round(rw[0] * (rw[1] * 10 + c)) / 100; var hit = hz != null && Math.abs(z - hz) < 1e-9 && (z !== 0 || (rw[0] > 0) === !(1 / hz < 0)); h += "<td" + (hit ? ' class="hl"' : "") + ">" + sm.tablePhi(z).toFixed(4) + "</td>"; }
      h += "</tr>";
    });
    return h + "</tbody></table></div>";
  };
  var TAILS = [0.10, 0.05, 0.025, 0.01, 0.005];
  F.tTableHtml = function (hdf, htail) {
    var dfs = []; for (var d = 1; d <= 100; d++) dfs.push(d); dfs.push(120); dfs.push(Infinity);
    var h = '<div class="tbl-wrap" style="max-height:460px;overflow:auto"><table class="ztable"><thead><tr><th>df</th>' + TAILS.map(function (t) { return "<th>" + t + "<br><span class=\"tiny\">" + Math.round((1 - 2 * t) * 100) + "% conf</span></th>"; }).join("") + "</tr></thead><tbody>";
    dfs.forEach(function (df) {
      h += "<tr><th>" + (df === Infinity ? "∞ (z)" : df) + "</th>" + TAILS.map(function (t) { var v = df === Infinity ? sm.invPhi(1 - t) : sm.tInv(1 - t, df); return "<td" + (df === hdf && t === htail ? ' class="hl"' : "") + ">" + v.toFixed(3) + "</td>"; }).join("") + "</tr>";
    });
    return h + "</tbody></table></div>";
  };
  function tables(b) {
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Standard Normal table — area to the LEFT of z</h2><div class="row"><label class="small">Look up z <input id="zl" type="number" step="0.01" style="width:6rem"></label><span id="zlo" class="small"></span></div><div id="zt" style="margin-top:.5rem"></div></div>' +
      '<div class="card"><h2>t table — upper-tail area</h2><div class="row"><label class="small">df <input id="tdf" type="number" min="1" style="width:5rem"></label><label class="small">tail area <select id="tta">' + TAILS.map(function (t) { return "<option>" + t + "</option>"; }).join("") + '</select></label><span id="tlo" class="small"></span></div><p class="tiny muted">C% interval → column with tail (1 − C)/2. One-tailed test at α → column α. Two-tailed test at α → column α/2. Values computed exactly (3 decimals, like a printed table).</p><div id="tt"></div></div></div>';
    var zt = b.querySelector("#zt"), tt = b.querySelector("#tt"); zt.innerHTML = F.zTableHtml(null); tt.innerHTML = F.tTableHtml(null, null);
    b.querySelector("#zl").oninput = function () { var z = Math.round(+this.value * 100) / 100; if (this.value === "" || isNaN(z) || Math.abs(z) > 3.49) { b.querySelector("#zlo").textContent = ""; return; } zt.innerHTML = F.zTableHtml(z); b.querySelector("#zlo").innerHTML = "P(Z &lt; " + z.toFixed(2) + ") = <strong>" + sm.tablePhi(z).toFixed(4) + "</strong> · P(Z &gt; " + z.toFixed(2) + ") = <strong>" + (1 - sm.tablePhi(z)).toFixed(4) + "</strong>"; var cell = zt.querySelector(".hl"); if (cell) cell.scrollIntoView({block: "center", inline: "center"}); };
    function tl() { var df = Math.round(+b.querySelector("#tdf").value), ta = +b.querySelector("#tta").value; if (!(df >= 1)) return; var useDf = df > 100 && df !== 120 ? (df < 120 ? 100 : 120) : df; tt.innerHTML = F.tTableHtml(useDf, ta); b.querySelector("#tlo").innerHTML = "t* = <strong>" + sm.tInv(1 - ta, df).toFixed(3) + "</strong>" + (useDf !== df ? " (exact for df " + df + "; table row " + useDf + ")" : ""); var cell = tt.querySelector(".hl"); if (cell) cell.scrollIntoView({block: "center"}); }
    b.querySelector("#tdf").oninput = tl; b.querySelector("#tta").onchange = tl;
  }

  /* ---------- calculators (with steps) ---------- */
  function calc(b) {
    var C = [
      {id: "desc", name: "Mean, variance, SD (data list)", fields: [["data", "Data (commas or spaces)", "12, 18, 15, 27, 13"]]},
      {id: "ciprop", name: "CI for a proportion", fields: [["x", "Successes x", "145"], ["n", "n", "250"], ["c", "Confidence (0.90/0.95/0.99)", "0.95"]]},
      {id: "cimean", name: "t-interval for a mean", fields: [["xbar", "x̄", "42.5"], ["s", "s", "4.8"], ["n", "n", "36"], ["c", "Confidence", "0.90"]]},
      {id: "zprop", name: "One-proportion z-test", fields: [["p0", "p₀", "0.40"], ["x", "x", "57"], ["n", "n", "120"], ["tail", "Hₐ: left / right / two", "right"]]},
      {id: "tmean", name: "One-sample t-test", fields: [["mu0", "μ₀", "16.0"], ["xbar", "x̄", "15.65"], ["s", "s", "0.85"], ["n", "n", "32"], ["tail", "Hₐ: left / right / two", "left"]]}
    ];
    b.innerHTML = '<div class="notice info small">Use these to <strong>check</strong> your hand work. During exam simulation they are hidden unless you mark calculators/tables as allowed in Settings.</div><div class="grid g2">' + C.map(function (c) {
      return '<div class="card"><h3>' + c.name + '</h3><div class="grid g2">' + c.fields.map(function (f) { return '<div><label class="f">' + f[1] + '</label><input data-c="' + c.id + '" data-k="' + f[0] + '" value="' + f[2] + '"></div>'; }).join("") + '</div><button class="btn sm primary" data-run="' + c.id + '" style="margin-top:.5rem">Calculate</button><div class="small" id="o-' + c.id + '" style="margin-top:.5rem"></div></div>';
    }).join("") + "</div>";
    function v(id) { var o = {}; b.querySelectorAll('[data-c="' + id + '"]').forEach(function (i) { o[i.getAttribute("data-k")] = i.value.trim(); }); return o; }
    var R = sm.round;
    var run = {
      desc: function (o) { var xs = o.data.split(/[\s,;]+/).filter(Boolean).map(Number).filter(function (x) { return !isNaN(x); }); if (xs.length < 2) return "Enter at least two numbers."; var n = xs.length, m = xs.reduce(function (a, x) { return a + x; }, 0) / n, dev = xs.map(function (x) { return x - m; }), sq = dev.map(function (d) { return d * d; }), ss = sq.reduce(function (a, x) { return a + x; }, 0); return "n = " + n + "<br>x̄ = " + R(m * n, 4) + " / " + n + " = <strong>" + R(m, 4) + "</strong><br>deviations: " + dev.map(function (d) { return R(d, 3); }).join(", ") + " (sum ≈ 0)<br>squared: " + sq.map(function (d) { return R(d, 3); }).join(", ") + " → Σ = " + R(ss, 4) + "<br>s² = " + R(ss, 4) + " / " + (n - 1) + " = <strong>" + R(ss / (n - 1), 4) + "</strong><br>s = <strong>" + R(Math.sqrt(ss / (n - 1)), 3) + "</strong>"; },
      ciprop: function (o) { var x = +o.x, n = +o.n, c = +o.c, p = x / n, zs = F.sm.Z_STAR[String(c)] || sm.invPhi(1 - (1 - c) / 2), se = Math.sqrt(p * (1 - p) / n), me = zs * se; return "p̂ = " + x + "/" + n + " = " + R(p, 4) + "<br>Conditions: np̂ = " + R(n * p, 2) + ", n(1−p̂) = " + R(n * (1 - p), 2) + (n * p >= 10 && n * (1 - p) >= 10 ? " ✓" : " ✗ (not met)") + "<br>SE = √(" + R(p, 4) + "·" + R(1 - p, 4) + "/" + n + ") = " + R(se, 4) + "<br>ME = " + zs + " × " + R(se, 4) + " = " + R(me, 4) + "<br>CI: <strong>(" + R(p - me, 3) + ", " + R(p + me, 3) + ")</strong>"; },
      cimean: function (o) { var xb = +o.xbar, s = +o.s, n = +o.n, c = +o.c, df = n - 1, ts = sm.tStar(c, df), se = s / Math.sqrt(n), me = ts * se; return "df = " + df + ", t* = " + ts + "<br>SE = " + s + "/√" + n + " = " + R(se, 4) + "<br>ME = " + ts + " × " + R(se, 4) + " = " + R(me, 3) + "<br>CI: <strong>(" + R(xb - me, 3) + ", " + R(xb + me, 3) + ")</strong>"; },
      zprop: function (o) { var p0 = +o.p0, x = +o.x, n = +o.n, p = x / n, se = Math.sqrt(p0 * (1 - p0) / n), z = (p - p0) / se, pv = o.tail === "left" ? sm.phi(z) : o.tail === "right" ? 1 - sm.phi(z) : 2 * (1 - sm.phi(Math.abs(z))), pvt = o.tail === "left" ? sm.tablePhi(z) : o.tail === "right" ? 1 - sm.tablePhi(z) : 2 * (1 - sm.tablePhi(Math.abs(z))); return "p̂ = " + R(p, 4) + "<br>Conditions (with p₀): np₀ = " + R(n * p0, 2) + ", n(1−p₀) = " + R(n * (1 - p0), 2) + "<br>SE = √(p₀(1−p₀)/n) = " + R(se, 5) + "<br>z = (" + R(p, 4) + " − " + p0 + ")/" + R(se, 5) + " = <strong>" + R(z, 3) + "</strong><br>p-value (" + o.tail + "): table method <strong>" + R(pvt, 4) + "</strong> · exact " + R(pv, 4); },
      tmean: function (o) { var m0 = +o.mu0, xb = +o.xbar, s = +o.s, n = +o.n, df = n - 1, se = s / Math.sqrt(n), t = (xb - m0) / se, pv = o.tail === "left" ? sm.tCdf(t, df) : o.tail === "right" ? 1 - sm.tCdf(t, df) : 2 * (1 - sm.tCdf(Math.abs(t), df)); var row = TAILS.map(function (a) { return [a, sm.tInv(1 - a, df)]; }), at = Math.abs(t), lo = null, hi = null; row.forEach(function (r) { if (at >= r[1]) hi = r; else if (!lo) lo = r; }); var mult = o.tail === "two" ? 2 : 1, br = hi && lo ? R(lo[0] * mult, 3) + " < p < " + R(hi[0] * mult, 3) : hi ? "p < " + R(hi[0] * mult, 4) : "p > " + R(0.1 * mult, 2); return "SE = " + s + "/√" + n + " = " + R(se, 5) + "<br>t = (" + xb + " − " + m0 + ")/" + R(se, 5) + " = <strong>" + R(t, 3) + "</strong>, df = " + df + "<br>p-value (" + o.tail + ") = <strong>" + R(pv, 4) + "</strong><br>From a t-table you would bracket: " + br + ((o.tail === "left" && t > 0) || (o.tail === "right" && t < 0) ? '<br><span class="warn">Statistic is on the opposite side of Hₐ → p-value &gt; 0.5.</span>' : ""); }
    };
    b.querySelectorAll("[data-run]").forEach(function (btn) { btn.onclick = function () { var id = btn.getAttribute("data-run"); try { b.querySelector("#o-" + id).innerHTML = run[id](v(id)); } catch (e) { b.querySelector("#o-" + id).textContent = "Check the inputs."; } }; });
  }
})();

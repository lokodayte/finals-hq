(function () {
  var F = FHQ, U = F.u, E = F.E;
  F.allLessons = function () { return F.statsLessons; };
  F.lessonById = function (id) { return F.allLessons().filter(function (l) { return l.id === id; })[0]; };

  F.renderLesson = function (l) {
    var md = function (x) { return U.md(x, {math: l.subject === "stats"}); }, strip = function (x) { return md(x).replace(/^<p>|<\/p>$/g, ""); };
    var sub = l.subject, qs = E.subjQ[sub].filter(function (q) { return l.topics.indexOf(q.topic) >= 0; });
    var ts = E.topicStats(sub), st = ts[l.topics[0]];
    var practice = "#/exams?start=learn&subject=" + sub + "&topic=" + l.topics.join(",");
    var h = '<div class="lesson s-' + sub + '"><div class="row between"><div class="row"><span class="pill">' + U.esc(l.chapter) + "</span>" + F.ui.src(l.source) + "</div>" +
      (st && st.n ? '<span class="small lv-' + st.level + '">' + E.levelLabel[st.level] + " · " + st.n + " answers</span>" : "") + '</div><h1 style="margin:.5rem 0 0">' + U.esc(l.title) + "</h1>";
    h += '<div class="lesson-simple"><strong>In simple words</strong>' + strip(l.simple) + "</div>";
    if (l.formulas && l.formulas.length) h += '<div class="section-t">🧮 The formula' + (l.formulas.length > 1 ? "s" : "") + "</div>" + l.formulas.map(F.formulaHtml).join("");
    h += '<div class="row" style="margin:1rem 0"><a class="btn primary" href="' + practice + '">✏️ Practise this (' + qs.length + " questions)</a>" + '<a class="btn" href="#/exams?start=quick&subject=' + sub + "&min=5&topic=" + l.topics.join(",") + '">⚡ 5-min quiz</a></div>';
    h += '<div class="section-t">Go deeper (open what you need)</div>';
    if (l.examples && l.examples.length) h += F.ui.more("✅ Worked example" + (l.examples.length > 1 ? "s" : ""), l.examples.map(function (x) { return "<h4>" + U.esc(x.title) + "</h4>" + md(x.body); }).join('<div class="sep"></div>'));
    h += F.ui.more("📖 Full explanation", md(l.detailed));
    if (l.definitions && l.definitions.length) h += F.ui.more("🔤 Key words", '<dl class="def">' + l.definitions.map(function (d) { return "<dt>" + U.esc(d[0]) + "</dt><dd>" + strip(d[1]) + "</dd>"; }).join("") + "</dl>");
    if (l.mistakes && l.mistakes.length) h += F.ui.more("⚠️ Common mistakes", "<ul>" + l.mistakes.map(function (m) { return "<li>" + strip(m) + "</li>"; }).join("") + "</ul>");
    if (l.strategy && l.strategy.length) h += F.ui.more("🎯 Exam tips", "<ul>" + l.strategy.map(function (m) { return "<li>" + strip(m) + "</li>"; }).join("") + "</ul>");
    if (l.summary && l.summary.length) h += F.ui.more("⏱️ 1-minute summary", "<ul>" + l.summary.map(function (m) { return "<li>" + strip(m) + "</li>"; }).join("") + "</ul>");
    h += "</div>";
    return h;
  };

  F.views.library = function (el, q) {
    if (q.lesson) {
      var l = F.lessonById(q.lesson);
      if (!l) { el.innerHTML = '<p>Lesson not found. <a href="#/library">Back</a></p>'; return; }
      el.innerHTML = '<div class="row" style="margin-bottom:.6rem"><a class="btn sm" href="#/library">← Library</a>' + (q.then ? '<span class="notice info small" style="margin:0">Recommended: read this lesson, then practise new questions on it.</span>' : "") + "</div>" + F.renderLesson(l);
      return;
    }
    var sub = q.subject || "all";
    var h = '<div class="page-h"><div><h1>Knowledge library</h1><div class="muted small">Every topic: simple → detailed → definitions → formulas → worked examples → mistakes → strategy → summary. <span class="src prof">Course material</span> = from your professor’s files; <span class="src supp">Supplementary</span> = extra explanation, not confirmed as required.</div></div>' +
      '<div class="row">' + [["all", "All"], ["stats", "Statistics"]].map(function (x) { return '<a class="btn sm ' + (sub === x[0] ? "on" : "") + '" href="#/library?subject=' + x[0] + '">' + x[1] + "</a>"; }).join("") + "</div></div>";
    function lessonList(list, title, s) {
      var ch = {}; list.forEach(function (l) { (ch[l.chapter] = ch[l.chapter] || []).push(l); });
      var ts = E.topicStats(s);
      return '<div class="card s-' + s + '"><h2>' + F.ui.badge(s) + " " + title + "</h2>" + Object.keys(ch).map(function (c) {
        return "<h4>" + U.esc(c) + "</h4>" + ch[c].map(function (l) { var t = ts[l.topics[0]]; return '<a class="sr-item" style="border-radius:8px" href="#/library?lesson=' + l.id + '"><div class="row between"><strong>' + U.esc(l.title) + "</strong>" + F.ui.src(l.source) + '</div><div class="small muted">' + U.esc(l.summary.slice(0, 2).join(" · ")) + (t ? ' · <span class="lv-' + t.level + '">' + E.levelLabel[t.level] + "</span>" : "") + "</div></a>"; }).join("");
      }).join("") + "</div>";
    }
    h += '<div class="grid g2">';
    if (sub === "all" || sub === "stats") h += lessonList(F.statsLessons, "Statistics — MATH 130", "stats");
    if (sub === "all") h += '<div class="card"><h2>Also in the app</h2><ul><li><a href="#/stats?tab=formulas">Searchable formula sheet</a> · <a href="#/stats?tab=tables">z & t tables</a> · <a href="#/stats?tab=viz">distribution visualizer</a></li><li>Programming is practised by writing code: <a href="#/prog">Coding Gym</a> · <a href="#/prog?v=data">official reference sheet & data tables</a></li></ul></div>';
    el.innerHTML = h + "</div>";
  };

  /* ---------- global search ---------- */
  var IDX = null;
  function build() {
    IDX = [];
    function add(kind, title, text, link, sub) { IDX.push({kind: kind, title: title, text: (title + " " + text).toLowerCase(), link: link, sub: sub, snip: text}); }
    F.allLessons().forEach(function (l) {
      add("Lesson", l.title, l.simple + " " + l.detailed + " " + l.summary.join(" "), "#/library?lesson=" + l.id, l.subject);
      (l.definitions || []).forEach(function (d) { add("Definition", d[0], d[1], "#/library?lesson=" + l.id, l.subject); });
      (l.formulas || []).forEach(function (f) { add("Formula", f.name, f.f.replace(/[⟪⟫{}]/g, "") + " — " + f.when, "#/stats?tab=formulas&q=" + encodeURIComponent(f.name), l.subject); });
    });
    [F.statsQuestions].forEach(function (L) { L.forEach(function (q) { add("Question", q.title, (q.stem || "") + " " + q.parts.map(function (p) { return (p.prompt || "") + " " + (p.code || ""); }).join(" "), "#/exams?start=one&q=" + q.id, q.subject); }); });
    (F.gymBank || []).forEach(function (x) { add(x.t === "review" ? "Review question" : "Coding exercise", (x.rq ? x.rq + " " : "") + x.title, x.prompt.replace(/[*`]/g, ""), "#/prog?v=code&ex=" + encodeURIComponent(x.id), "prog"); });
    if (F.gymRef) F.gymRef.sigs.forEach(function (g) { g.items.forEach(function (it) { add("Reference sheet", it.sig, it.what || g.cat, "#/prog?v=data", "prog"); }); });
  }
  F.search = function (query) {
    if (!IDX) build();
    var terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean); if (!terms.length) return [];
    var res = [];
    IDX.forEach(function (it) {
      if (!terms.every(function (t) { return it.text.indexOf(t) >= 0; })) return;
      var score = terms.reduce(function (s, t) { return s + (it.title.toLowerCase().indexOf(t) >= 0 ? 5 : 1); }, 0) + ({Lesson: 3, Formula: 3, Definition: 2, "Review question": 3}[it.kind] || 0);
      res.push({it: it, score: score});
    });
    res.sort(function (a, b) { return b.score - a.score; });
    return res.slice(0, 30).map(function (r) {
      var s = r.it.snip, i = s.toLowerCase().indexOf(terms[0]); var snip = s.slice(Math.max(0, i - 40), i + 90).replace(/[*`#|]/g, "");
      return {kind: r.it.kind, title: r.it.title, link: r.it.link, sub: r.it.sub, snip: (i > 40 ? "…" : "") + snip + "…"};
    });
  };
})();

(function () {
  var F = FHQ, U = F.u, E = F.E;
  F.allLessons = function () { return F.statsLessons.concat(F.progLessons); };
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
      '<div class="row">' + [["all", "All"], ["stats", "Statistics"], ["prog", "Programming"], ["phil", "Philosophy"]].map(function (x) { return '<a class="btn sm ' + (sub === x[0] ? "on" : "") + '" href="#/library?subject=' + x[0] + '">' + x[1] + "</a>"; }).join("") + "</div></div>";
    function lessonList(list, title, s) {
      var ch = {}; list.forEach(function (l) { (ch[l.chapter] = ch[l.chapter] || []).push(l); });
      var ts = E.topicStats(s);
      return '<div class="card s-' + s + '"><h2>' + F.ui.badge(s) + " " + title + "</h2>" + Object.keys(ch).map(function (c) {
        return "<h4>" + U.esc(c) + "</h4>" + ch[c].map(function (l) { var t = ts[l.topics[0]]; return '<a class="sr-item" style="border-radius:8px" href="#/library?lesson=' + l.id + '"><div class="row between"><strong>' + U.esc(l.title) + "</strong>" + F.ui.src(l.source) + '</div><div class="small muted">' + U.esc(l.summary.slice(0, 2).join(" · ")) + (t ? ' · <span class="lv-' + t.level + '">' + E.levelLabel[t.level] + "</span>" : "") + "</div></a>"; }).join("");
      }).join("") + "</div>";
    }
    h += '<div class="grid g2">';
    if (sub === "all" || sub === "stats") h += lessonList(F.statsLessons, "Statistics — MATH 130", "stats");
    if (sub === "all" || sub === "prog") h += lessonList(F.progLessons, "Programming — Python", "prog");
    if (sub === "all" || sub === "phil") h += '<div class="card s-phil"><h2>' + F.ui.badge("phil") + " Philosophy — Exam III</h2>" + F.philThinkers.map(function (t) { return '<a class="sr-item" style="border-radius:8px" href="#/phil?tab=learn&t=' + t.id + '"><div class="row between"><strong>' + U.esc(t.name) + "</strong>" + F.ui.src(t.source) + '</div><div class="small muted">' + U.esc(t.oneLine) + "</div></a>"; }).join("") + "</div>";
    if (sub === "all") h += '<div class="card"><h2>Also in the app</h2><ul><li><a href="#/stats?tab=formulas">Searchable formula sheet</a> · <a href="#/stats?tab=tables">z & t tables</a> · <a href="#/stats?tab=viz">distribution visualizer</a></li><li><a href="#/prog?tab=syntax">Python syntax sheet</a> · <a href="#/project?tab=code">Marist Exchange code walkthrough</a></li><li><a href="#/phil?tab=compare">Philosophy comparison tables</a></li><li><a href="#/business">Business slides & script</a></li></ul></div>';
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
    F.philThinkers.forEach(function (t) {
      add("Philosophy", t.name, t.oneLine + " " + t.simple + " " + t.detailed, "#/phil?tab=learn&t=" + t.id, "phil");
      t.terms.forEach(function (d) { add("Term", d[0], d[1] + " (" + t.name + ")", "#/phil?tab=learn&t=" + t.id, "phil"); });
    });
    [F.statsQuestions, F.progQuestions, F.philQuestions].forEach(function (L) { L.forEach(function (q) { add("Question", q.title, (q.stem || "") + " " + q.parts.map(function (p) { return (p.prompt || "") + " " + (p.code || ""); }).join(" "), "#/exams?start=one&q=" + q.id, q.subject); }); });
    F.pySyntax.forEach(function (g) { g.items.forEach(function (it) { add("Syntax", it[0], it[1], "#/prog?tab=syntax", "prog"); }); });
    F.project.explain.forEach(function (x) { add("Project", x.q, x.a, "#/project?tab=explain", "project"); });
    F.project.knownIssues.forEach(function (x) { add("Project", x.title, x.detail, "#/project?tab=bugs", "project"); });
    F.business.slides.forEach(function (s) { add("Business", "Slide " + s.n + ": " + s.title, s.bullets.join(" ") + " " + s.script, "#/business?tab=slides", "bus"); });
  }
  F.search = function (query) {
    if (!IDX) build();
    var terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean); if (!terms.length) return [];
    var res = [];
    IDX.forEach(function (it) {
      if (!terms.every(function (t) { return it.text.indexOf(t) >= 0; })) return;
      var score = terms.reduce(function (s, t) { return s + (it.title.toLowerCase().indexOf(t) >= 0 ? 5 : 1); }, 0) + ({Lesson: 3, Formula: 3, Definition: 2, Philosophy: 3, Term: 2}[it.kind] || 0);
      res.push({it: it, score: score});
    });
    res.sort(function (a, b) { return b.score - a.score; });
    return res.slice(0, 30).map(function (r) {
      var s = r.it.snip, i = s.toLowerCase().indexOf(terms[0]); var snip = s.slice(Math.max(0, i - 40), i + 90).replace(/[*`#|]/g, "");
      return {kind: r.it.kind, title: r.it.title, link: r.it.link, sub: r.it.sub, snip: (i > 40 ? "…" : "") + snip + "…"};
    });
  };
})();

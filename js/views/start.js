/* "Start here" page for every subject: one next step, a few big choices, the topic path.
   Everything detailed lives one click away so a page never opens as a wall of text. */
(function () {
  var F = FHQ, U = F.u, E = F.E;
  var STATUS = {insufficient: ["⚪", "not started"], relearn: ["🔴", "needs work"], targeted: ["🟠", "getting there"], review: ["🟢", "good"], maintain: ["🟢", "strong"]};

  function nextTask(subs) {
    var P = F.P, today = U.today();
    var list = F.S.tasks.filter(function (t) { return subs.indexOf(t.subject) >= 0 && !t.done && !t.dismissed && P.isStudy(t) && !P.obsolete(t); });
    list.sort(function (a, b) { var da = a.date || "9999", db = b.date || "9999"; var fa = da < today ? "0" + da : "1" + da, fb = db < today ? "0" + db : "1" + db; return (fa < fb ? -1 : fa > fb ? 1 : 0) || a.priority - b.priority; });
    // prefer today/future work; overdue tasks are handled by Re-plan on the dashboard
    var up = list.filter(function (t) { return t.date && t.date >= today; });
    return up[0] || list[0];
  }
  function topicRow(i, title, href, level) {
    var s = STATUS[level] || STATUS.insufficient;
    return '<a class="topic" href="' + href + '"><span class="n">' + (i + 1) + "</span><span>" + U.esc(title) + '</span><span class="st" title="' + s[1] + '" aria-label="' + s[1] + '">' + s[0] + "</span></a>";
  }

  var CFG = {
    stats: function () {
      var ts = E.topicStats("stats");
      return {subs: ["stats"], tiles: [
        {ico: "📖", title: "Learn a topic", sub: "Short lessons with the formulas written out", href: "#stTopics", main: true},
        {ico: "✏️", title: "Practise with hints", sub: "Instant feedback and full solutions", href: "#/exams?start=learn&subject=stats", main: true},
        {ico: "🎯", title: "Practice exam", sub: "Timed, like the real final", href: "#/exams?subject=stats", main: true},
        {ico: "🧮", title: "Formula sheet", sub: "Every formula + when to use it", href: "#/stats?tab=formulas"},
        {ico: "📈", title: "See it visually", sub: "Curves, p-values, rejection regions", href: "#/stats?tab=viz"},
        {ico: "📋", title: "z & t tables", sub: "Look up values", href: "#/stats?tab=tables"}],
        topicsTitle: "📖 Topics, in order", topics: F.statsLessons.map(function (l) { var lv = l.topics.map(function (k) { return (ts[k] || {}).level; }).filter(Boolean)[0]; return {title: l.title, href: "#/library?lesson=" + l.id, level: lv}; })};
    }
  };

  F.startPage = function (b, sub, detailsHtml) {
    var c = CFG[sub](), t = nextTask(c.subs), h = "";
    if (t) h += F.ui.next(t.title, t.objective || "", t.link || "#/planner", t.link ? "Start →" : "Open plan →");
    else h += '<div class="notice good">Nothing planned for this subject right now 🎉 Pick anything below.</div>';
    h += F.ui.tiles(c.tiles, "big");
    if (c.topics && c.topics.length) h += '<div class="section-t" id="stTopicsA">' + c.topicsTitle + ' <span class="tiny muted" style="font-weight:500">⚪ not started · 🔴 needs work · 🟠 getting there · 🟢 good</span></div><div class="topic-list">' + c.topics.map(function (x, i) { return topicRow(i, x.title, x.href, x.level); }).join("") + "</div>";
    if (detailsHtml) h += '<div style="margin-top:1.2rem">' + F.ui.more("📌 Exam details & what’s confirmed", detailsHtml) + "</div>";
    b.innerHTML = h;
    b.querySelectorAll('a[href="#stTopics"]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); var tgt = b.querySelector("#stTopicsA"); if (tgt) tgt.scrollIntoView({behavior: "smooth", block: "start"}); }; });
  };
})();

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
    },
    prog: function () {
      var ts = E.topicStats("prog");
      return {subs: ["prog"], tiles: [
        {ico: "📖", title: "Learn a topic", sub: "Short lessons with examples", href: "#stTopics", main: true},
        {ico: "✏️", title: "Practise with hints", sub: "Trace code, fix bugs, write functions", href: "#/exams?start=learn&subject=prog", main: true},
        {ico: "🎯", title: "Practice exam", sub: "Timed, like the real final", href: "#/exams?subject=prog", main: true},
        {ico: "💻", title: "Code editor", sub: "Run real Python here", href: "#/prog?tab=editor"},
        {ico: "📝", title: "Syntax cheat sheet", sub: "The patterns you need", href: "#/prog?tab=syntax"},
        {ico: "🧠", title: "Visual explanations", sub: "Classes, files and loops as pictures", href: "#/prog?tab=visual"}],
        topicsTitle: "📖 Topics, in order", topics: F.progLessons.map(function (l) { var lv = l.topics.map(function (k) { return (ts[k] || {}).level; }).filter(Boolean)[0]; return {title: l.title, href: "#/library?lesson=" + l.id, level: lv}; })};
    },
    phil: function () {
      var ts = E.topicStats("phil");
      return {subs: ["phil"], tiles: [
        {ico: "🦉", title: "Learn the thinkers", sub: "Map, pictures & argument diagrams", href: "#stTopics", main: true},
        {ico: "✏️", title: "Practise questions", sub: "Multiple choice, short answers, essays", href: "#/phil?tab=practice", main: true},
        {ico: "🃏", title: "Flashcards", sub: "Key terms in a few minutes", href: "#/flashcards?subject=phil", main: true},
        {ico: "📖", title: "All definitions", sub: "Exam wording + plain words", href: "#/phil?tab=defs", main: true},
        {ico: "⚖️", title: "Big questions", sub: "Who says what, side by side", href: "#/phil?tab=compare"},
        {ico: "📝", title: "Plan an essay", sub: "Structure an exam essay", href: "#/phil?tab=essay"},
        {ico: "🗂️", title: "Index card", sub: "Build your one allowed card", href: "#/phil?tab=card"}],
        topicsTitle: "🦉 Thinkers, in order", topics: F.philThinkers.filter(function (t) { return !(F.S.phil.scopeOut || {})[t.id]; }).map(function (t) { return {title: t.name || t.title, href: "#/phil?tab=learn&t=" + t.id, level: (ts[t.topic || t.id] || {}).level}; })};
    },
    project: function () {
      return {subs: ["project"], tiles: [
        {ico: "✅", title: "What’s left to do", sub: "Your task list for the project", href: "#/project?tab=tasks", main: true},
        {ico: "🔧", title: "Build it step by step", sub: "Hints for each missing function", href: "#/project?tab=build", main: true},
        {ico: "🗣️", title: "Practise explaining", sub: "Be ready to explain any line", href: "#/project?tab=explain", main: true},
        {ico: "🔍", title: "How the code works", sub: "Walkthrough of every function", href: "#/project?tab=code"},
        {ico: "🧪", title: "Test it", sub: "Checklist + compare your output", href: "#/project?tab=testing"},
        {ico: "📦", title: "Submit", sub: "Final checklist", href: "#/project?tab=submit"}]};
    },
    paper: function () {
      var P = F.S.paper, wc = U.words(P.draft);
      return {subs: ["paper"], tiles: [
        {ico: "💡", title: "Thesis & argument", sub: "Say your point in one sentence", href: "#/paper?tab=argument", main: true},
        {ico: "🧱", title: "Outline", sub: "Order your paragraphs", href: "#/paper?tab=outline", main: true},
        {ico: "✍️", title: "Write the draft", sub: wc ? wc + " words so far" : "Start writing", href: "#/paper?tab=draft", main: true},
        {ico: "📌", title: "Requirements", sub: "Paste the prompt here", href: "#/paper?tab=reqs"},
        {ico: "📚", title: "Sources", sub: "Track quotes and pages", href: "#/paper?tab=sources"},
        {ico: "🔎", title: "Revise & proofread", sub: "Checklists before submitting", href: "#/paper?tab=revise"}]};
    },
    bus: function () {
      var n = F.S.business.rehearsals.length;
      return {subs: ["bus"], tiles: [
        {ico: "🎤", title: "Rehearse", sub: n + " of 4 rehearsals done", href: "#/business?tab=rehearse", main: true},
        {ico: "🖼️", title: "Slides & script", sub: "Read through each slide", href: "#/business?tab=slides", main: true},
        {ico: "❓", title: "Q&A practice", sub: "Questions they might ask", href: "#/business?tab=qa"},
        {ico: "☑️", title: "Final checklist", sub: "Before you present", href: "#/business?tab=check"}]};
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

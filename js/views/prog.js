(function () {
  var F = FHQ, U = F.u, E = F.E;
  var TABS = [["start", "Start here"], ["editor", "Code editor"], ["syntax", "Cheat sheet"], ["visual", "Visual"], ["review", "Your files"], ["overview", "Exam details"]];
  F.views.prog = function (el, q) {
    var tab = q.tab || "start";
    el.innerHTML = '<div class="page-h"><div><h1>' + F.ui.badge("prog") + ' Programming — CMPT 120L</h1><div class="muted small">Exam: Tue Dec 15, 1:00–2:00 PM (calendar) · Final exam 25% · Project 10%</div></div><div class="row"><a class="btn primary" href="#/exams?subject=prog">Practice exams</a><a class="btn" href="#/project">Exchange project</a></div></div>' +
      '<div class="notice"><strong>Language:</strong> ' + U.esc(F.progScope.languageNote) + "</div>" + F.ui.tabs(TABS, tab, "#/prog") + '<div id="pgBody"></div>';
    var b = el.querySelector("#pgBody");
    ({start: function (b) { F.startPage(b, "prog"); }, overview: overview, syntax: syntax, editor: editor, visual: visual, review: review})[tab](b, q);
  };
  function overview(b) {
    var s = F.progScope, ts = E.topicStats("prog");
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Confirmed topics <span class="src prof">Final Examination Review</span></h2><ul>' + s.confirmed.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + "</ul><h3>Question style</h3><ul>" + s.style.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + '</ul></div><div class="stack"><div class="card"><h2>Not confirmed</h2><ul>' + s.unknown.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + '</ul></div><div class="card"><h2>Your topics</h2><table class="tbl"><thead><tr><th>Topic</th><th>Answers</th><th>Recent</th><th>Status</th></tr></thead><tbody>' +
      Object.keys(ts).map(function (k) { var o = ts[k]; return '<tr><td><a href="#/exams?start=learn&subject=prog&topic=' + k + '">' + U.esc(E.topicName("prog", k)) + "</a></td><td>" + o.n + "</td><td>" + U.pct(o.acc) + '</td><td class="lv-' + o.level + '">' + E.levelLabel[o.level] + "</td></tr>"; }).join("") + '</tbody></table></div></div></div>' +
      '<div class="card" style="margin-top:.9rem"><h2>Lessons</h2><div class="grid g3">' + F.progLessons.map(function (l) { return '<a class="sr-item card flat" href="#/library?lesson=' + l.id + '"><strong>' + U.esc(l.title) + '</strong><div class="tiny muted">' + U.esc(l.chapter) + " · " + (l.source === "prof" ? "course material" : "supplementary") + "</div></a>"; }).join("") + "</div></div>";
  }
  function syntax(b) {
    b.innerHTML = '<div class="row" style="margin-bottom:.6rem"><input id="syq" type="search" placeholder="Filter (e.g. file, class, split)…" style="max-width:360px;flex:1"></div><div class="grid g2" id="syl"></div>';
    function draw() {
      var f = b.querySelector("#syq").value.toLowerCase();
      b.querySelector("#syl").innerHTML = F.pySyntax.map(function (g) {
        var items = g.items.filter(function (it) { return !f || (g.group + it[0] + it[1]).toLowerCase().indexOf(f) >= 0; });
        return items.length ? '<div class="card"><h3>' + U.esc(g.group) + "</h3>" + items.map(function (it) { return '<div class="small"><strong>' + U.esc(it[0]) + '</strong></div><pre class="code"><code>' + F.hl(it[1]) + "</code></pre>"; }).join("") + "</div>" : "";
      }).join("");
    }
    b.querySelector("#syq").oninput = draw; draw();
  }
  function editor(b) {
    var saved = F.S.notes.pyScratch || "# Practice here. Press ▶ Run (real Python in your browser, needs internet the first time).\n\nclass Book:\n    def __init__(self, title, author, pages):\n        self.title = title\n        self.author = author\n        self.pages = pages\n\n    def is_long(self):\n        return self.pages > 300\n\nb = Book(\"Dune\", \"Herbert\", 412)\nprint(b.title, b.is_long())\n";
    b.innerHTML = '<div class="grid g3"><div class="card span2"><div class="row between"><h2 style="margin:0">Python editor</h2><div class="row"><label class="chk small"><input type="checkbox" id="edEx"> load Marist Exchange baseline (SA100 / secret)</label><button class="btn primary sm" id="edRun">▶ Run</button></div></div><div id="edHost" style="margin-top:.5rem"></div><div id="edOut"></div></div>' +
      '<div class="card"><h3>Honest limits</h3><ul class="small"><li>“Run” uses <strong>Pyodide</strong> — real CPython compiled for the browser — downloaded from a CDN the first time (internet needed once per session; cached after).</li><li>If it can’t load (offline), nothing is simulated: use the verified expected outputs and reference solutions in the exam center instead.</li><li><code>input()</code> isn’t interactive here; IDLE-only behaviour (e.g. <code>sys.exit()</code> closing the shell) differs slightly.</li><li>Runs stop after 10 seconds (infinite-loop guard).</li></ul><h3>Shortcuts</h3><p class="small">Tab = 4 spaces · Shift+Tab = unindent · Enter keeps indentation (adds one after “:”).</p></div></div>';
    var ed = F.C.editor(b.querySelector("#edHost"), saved, function (v) { F.S.notes.pyScratch = v; F.store.saveSoon(); }, {rows: 18});
    b.querySelector("#edRun").onclick = function () {
      var out = b.querySelector("#edOut"), btn = this; btn.disabled = true; out.innerHTML = '<div class="console">Running… (first run loads Python)</div>';
      F.C.py.run(ed.get(), {exchange: b.querySelector("#edEx").checked}).then(function (r) { out.innerHTML = '<div class="console">' + U.esc((r.out || "") + (r.err ? (r.out ? "\n" : "") + r.err : "") || "(no output)") + "</div>"; btn.disabled = false; })
        .catch(function (e) { out.innerHTML = '<div class="notice">Python could not load: ' + U.esc(e.message) + ". You’re probably offline — nothing was executed.</div>"; btn.disabled = false; });
    };
  }
  function visual(b) {
    b.innerHTML = '<div class="grid g2">' +
      '<div class="card"><h2>Class hierarchy (Marist Exchange)</h2><svg viewBox="0 0 420 230" class="chart" role="img" aria-label="Member is the parent of Buyer, Seller and Administrator; SuperAdmin inherits from Administrator">' +
      box(160, 10, "Member", "login · view_items · search_items · change_password · find_member/find_item") + box(10, 100, "Buyer", "buy_item ★") + box(150, 100, "Seller", "add_item · remove_item") + box(290, 100, "Administrator", "approve_account · approve_item · remove_account ★") + box(290, 180, "SuperAdmin", "create_admin (+ all Administrator methods)") +
      line(210, 50, 60, 100) + line(210, 50, 200, 100) + line(210, 50, 340, 100) + line(340, 140, 340, 180) + '</svg><p class="small">Arrows point from parent to child. A child gets every parent method. ★ = features you add for the full test.</p></div>' +
      '<div class="card"><h2>What a row looks like in memory</h2><pre class="code"><code>' + F.hl("Members = [\n  ['SA100', 'Super Admin', 'super.admin@marist.edu', '2bb8…a25b', 'SuperAdmin', 'approved'],\n  ['M200',  'John Smith',  'john.smith@marist.edu',  '2bb8…a25b', 'Seller',     'pending'],\n]\n#   index:   0          1              2                  3            4             5\n\nr = Member.find_member('M200')   # r IS the inner list (same object)\nr[5] = 'approved'                # changes Members[1][5] too\nSaveMembers()                    # writes it to Members.csv") + "</code></pre></div>" +
      '<div class="card"><h2>Tracing a loop with an accumulator</h2><pre class="code"><code>' + F.hl("total = 0\nfor it in Items:\n    if it[6] == 'approved':\n        total += float(it[3])") + '</code></pre><table class="tbl"><thead><tr><th>iteration</th><th>it[0]</th><th>it[6]</th><th>float(it[3])</th><th>total after</th></tr></thead><tbody><tr><td>1</td><td>I300</td><td>approved</td><td>25.0</td><td>25.0</td></tr><tr><td>2</td><td>I301</td><td>pending</td><td>—</td><td>25.0</td></tr><tr><td>3</td><td>I302</td><td>approved</td><td>12.5</td><td>37.5</td></tr></tbody></table><p class="small muted">Example rows for illustration. Write this table on paper for any tracing question.</p></div>' +
      '<div class="card"><h2>File modes</h2><table class="tbl"><thead><tr><th>Mode</th><th>File missing</th><th>File exists</th><th>Use for</th></tr></thead><tbody><tr><td><code>"r"</code></td><td>FileNotFoundError</td><td>read from start</td><td>loading data</td></tr><tr><td><code>"w"</code></td><td>creates it</td><td><strong>erases</strong>, then writes</td><td>SaveMembers / SaveItems (rewrite everything)</td></tr><tr><td><code>"a"</code></td><td>creates it</td><td>adds to the end</td><td>logs, timestamps, add_student</td></tr></tbody></table></div></div>';
    function box(x, y, t, s) { return '<g><rect x="' + x + '" y="' + y + '" width="120" height="40" rx="8" fill="var(--panel2)" stroke="var(--prog)"/><text x="' + (x + 60) + '" y="' + (y + 17) + '" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">' + t + '</text><text x="' + (x + 60) + '" y="' + (y + 31) + '" text-anchor="middle" font-size="6.5" fill="var(--muted)">' + U.esc(s.length > 44 ? s.slice(0, 43) + "…" : s) + "</text></g>"; }
    function line(x1, y1, x2, y2) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="var(--muted)" stroke-width="1.5"/>'; }
  }
  function review(b) {
    b.innerHTML = '<div class="card"><h2>Feedback on your own review files</h2><p class="small muted">From <code>finals_review.py</code> and your labs in the Intro_to_Programming folder. Fix these patterns before the exam — they are exactly what graders look for.</p><table class="tbl"><thead><tr><th>Where</th><th>Issue</th><th>Fix</th><th>Impact</th></tr></thead><tbody>' +
      F.reviewFeedback.map(function (r) { return "<tr><td>" + U.esc(r.area) + "</td><td>" + U.esc(r.issue) + "</td><td>" + U.md(r.fix).replace(/^<p>|<\/p>$/g, "") + '</td><td class="' + (r.severity === "high" ? "bad" : r.severity === "medium" ? "warn" : "muted") + '">' + r.severity + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }
})();

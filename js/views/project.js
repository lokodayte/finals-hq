(function () {
  var F = FHQ, U = F.u, PJ = F.project, A = F.projectAssets;
  var TABS = [["start", "Start here"], ["tasks", "Tasks"], ["build", "Build"], ["code", "Walkthrough"], ["testing", "Testing"], ["explain", "Explain it"], ["bugs", "Bugs"], ["submit", "Submit"], ["overview", "Requirements"], ["notes", "Notes"]];
  F.views.project = function (el, q) {
    var tab = q.tab || "start", S = F.S.project, d = F.P.deadline("project");
    var done = S.tasks.filter(function (t) { return t.done; }).length;
    el.innerHTML = '<div class="page-h"><div><h1>' + F.ui.badge("project") + ' Marist Exchange project</h1><div class="muted small">' + (d && d.date ? "Due " + U.dayName(d.date) + (d.time ? " " + U.fmt12(d.time) : "") + " · " + U.countdown(U.deadlineDate(d)) + " left" : '<span class="warn">Due date not set</span> — <a href="#/settings?tab=deadlines">set it</a>') + ' · ' + done + "/" + S.tasks.length + ' tasks done</div></div><div style="min-width:200px">' + F.ui.bar(done / S.tasks.length, "good") + "</div></div>" + F.ui.tabs(TABS, tab, "#/project") + '<div id="pjBody"></div>';
    var b = el.querySelector("#pjBody");
    ({start: function (b) { F.startPage(b, "project"); }, overview: overview, tasks: tasks, build: build, code: code, testing: testing, bugs: bugs, explain: explain, submit: submit, notes: notes})[tab](b, q);
  };
  function chk(key, label, extra) { var c = F.S.project.checks; return '<label class="chk"><input type="checkbox" data-pck="' + U.esc(key) + '"' + (c[key] ? " checked" : "") + "><span>" + label + "</span></label>" + (extra || ""); }
  function wireChecks(b) { b.querySelectorAll("[data-pck]").forEach(function (c) { c.onchange = function () { F.S.project.checks[c.getAttribute("data-pck")] = c.checked; F.store.saveSoon(); }; }); }

  function overview(b) {
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Requirements</h2>' + PJ.requirements.map(function (r) { return chk("req:" + r.id, U.md(r.text).replace(/^<p>|<\/p>$/g, "") + ' <span class="pill">' + r.src + "</span>"); }).join("") + '<p class="tiny muted">Sources: test = marist_exchange_full_test.py · baseline = marist_exchange_baseline_code.py · syllabus.</p></div>' +
      '<div class="stack"><div class="card"><h2>Unknown — please confirm</h2><ul>' + PJ.unknowns.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + '</ul></div><div class="card"><h2>What’s missing from the baseline</h2><p>The full test calls three things the baseline doesn’t define. Without them the test crashes with <code>NameError</code> / <code>AttributeError</code>:</p><ol><li><code>ShowLandingPage()</code> — module-level function</li><li><code>Buyer.buy_item(itemID)</code></li><li><code>Administrator.remove_account(memberID)</code></li></ol><a class="btn primary" href="#/project?tab=build">Open the build guide</a></div></div></div>';
    wireChecks(b);
  }
  function tasks(b) {
    var S = F.S.project;
    function draw() {
      b.innerHTML = '<div class="card"><div class="row between"><h2 style="margin:0">Implementation tasks</h2><div class="row"><input id="ptNew" placeholder="New task…" style="width:260px"><input id="ptEst" type="number" placeholder="min" style="width:5rem"><button class="btn sm primary" id="ptAdd">Add</button></div></div><div class="task-list" style="margin-top:.6rem">' +
        S.tasks.map(function (t, i) { return '<div class="task s-project' + (t.done ? " done" : "") + '"><input type="checkbox" data-i="' + i + '"' + (t.done ? " checked" : "") + '><div style="flex:1"><div class="t-title">' + U.esc(t.t) + '</div><div class="t-meta">≈ ' + U.dur(t.est || 0) + '</div></div><button class="btn sm" data-up="' + i + '" aria-label="Move up">↑</button><button class="btn sm" data-del="' + i + '" aria-label="Delete">✕</button></div>'; }).join("") + "</div></div>";
      b.querySelectorAll("[data-i]").forEach(function (c) { c.onchange = function () { S.tasks[+c.getAttribute("data-i")].done = c.checked; F.store.save(); draw(); }; });
      b.querySelectorAll("[data-up]").forEach(function (c) { c.onclick = function () { var i = +c.getAttribute("data-up"); if (i > 0) { var t = S.tasks[i]; S.tasks[i] = S.tasks[i - 1]; S.tasks[i - 1] = t; F.store.save(); draw(); } }; });
      b.querySelectorAll("[data-del]").forEach(function (c) { c.onclick = function () { S.tasks.splice(+c.getAttribute("data-del"), 1); F.store.save(); draw(); }; });
      b.querySelector("#ptAdd").onclick = function () { var v = b.querySelector("#ptNew").value.trim(); if (!v) return; S.tasks.push({id: U.uid("pt"), t: v, est: +b.querySelector("#ptEst").value || 0, done: false}); F.store.save(); draw(); };
    }
    draw();
  }
  function build(b) {
    var feats = [["buy", "Buyer.buy_item(itemID)", "Inside class Buyer. Test expects: buy I300 (approved → sold), buy I300 again (now sold → refuse), buy I302 (removed → refuse), buy I999 (missing)."],
      ["remove", "Administrator.remove_account(memberID)", "Inside class Administrator so SuperAdmin inherits it. Test: disable M205, disable it again (already disabled), M999 (missing)."],
      ["landing", "ShowLandingPage()", "Module-level function (no self). Called once after items are approved. Shows the public catalog of approved items."]];
    b.innerHTML = '<div class="notice info"><strong>Learn by building.</strong> Use the hints, write it yourself in IDLE, run the test, and only then compare with the reference. The exact printed messages are not specified anywhere in your files — consistent “method_name: problem.” messages match the baseline style. Academic integrity: you must be able to explain every line.</div>' +
      feats.map(function (f) { return '<div class="card" style="margin-bottom:.8rem"><div class="row between"><h2 style="margin:0">' + U.esc(f[1]) + "</h2>" + chk("built:" + f[0], "I wrote it myself") + '</div><p class="small">' + U.esc(f[2]) + "</p><h4>Hints</h4><ol>" + PJ.hints[f[0]].map(function (h) { return "<li>" + U.esc(h) + "</li>"; }).join("") + "</ol>" + '<details><summary class="btn sm">Show the step-by-step plan</summary><div class="small" style="margin-top:.4rem">' + plan(f[0]) + "</div></details></div>"; }).join("") +
      '<div class="card"><h2>Reference implementation</h2><p class="small">Verified: baseline + this code runs the full test to completion (exit 0) on fresh data files. Hidden until you ask.</p><button class="btn" id="refShow">Reveal reference code</button><div id="refBox" class="hide"><pre class="code"><code>' + F.hl(A.reference) + "</code></pre></div></div>";
    function plan(k) {
      return {buy: "1. <code>it = Member.find_item(itemID)</code><br>2. <code>if it is None:</code> print a not-found message and <code>return</code><br>3. <code>if it[6] != 'approved':</code> print not-available and <code>return</code> (covers pending, sold, removed)<br>4. <code>it[6] = 'sold'</code><br>5. <code>SaveItems()</code><br>6. print a confirmation with the itemID",
        remove: "1. <code>r = Member.find_member(memberID)</code><br>2. None → message, return<br>3. <code>r[5] == 'disabled'</code> → already disabled, return<br>4. (sensible extra) refuse to disable a SuperAdmin<br>5. <code>r[5] = 'disabled'</code>, <code>SaveMembers()</code>, confirmation",
        landing: "1. print a banner<br>2. loop <code>for it in Items:</code> keep <code>it[6] == 'approved'</code><br>3. convert <code>float(it[3])</code> in try/except like <code>view_items</code><br>4. print <code>f\"{it[0]} | {it[1]} | ${price_val:.2f}\"</code> and count<br>5. if count is 0 print a friendly message; print the count"}[k];
    }
    b.querySelector("#refShow").onclick = function () { F.ui.confirm("Reveal the reference solution? Try writing it yourself first.", function () { b.querySelector("#refBox").classList.remove("hide"); b.querySelector("#refShow").remove(); }); };
    wireChecks(b);
  }
  function code(b) {
    var src = A.baseline, lines = src.split("\n");
    var sections = [["hash_password", "Hashing: SHA-256 hex digest of str(pw). Same input → same 64-char hash."], ["is_valid_marist_email", "Regex fullmatch: first.last[digits]@marist.edu."], ["is_valid_image_name", "Regex with IGNORECASE: letters/digits/_/- then .jpg/.jpeg/.png/.gif."], ["def LoadSystem", "Loads both files then prints 'System loaded.'"], ["def CreateAccount", "Only Buyer/Seller; unique ID; valid email; hash; append 'pending'; save."], ["def SaveMembers", "Rewrites the whole file ('w') with comma-joined rows."], ["def LoadMembers", "Reads lines, strip, split(','), keeps rows with 6 fields; clear()+extend() keeps the same list object."], ["class Member", "Login happens in __init__: hash, find row with ID+hash, require approved, else sys.exit()."], ["def change_password", "Updates self.password AND the global row r[3], then saves."], ["def view_items", "Approved items only, price formatted to 2 decimals."], ["def search_items", "Case-insensitive search in name/description of approved items; returns matches."], ["def find_member", "@staticmethod: returns the actual row or None."], ["class Buyer", "Login + role check. ★ buy_item goes here."], ["def add_item", "Unique ID, valid image, numeric price (negative → 0.0), status 'pending', sellerID = self.memberID."], ["def remove_item", "Own items only; not sold; not already removed → 'removed'."], ["class Administrator", "Allows Administrator OR SuperAdmin role. ★ remove_account goes here."], ["def approve_account", "pending → approved."], ["def approve_item", "pending → approved."], ["class SuperAdmin", "Inherits Administrator; create_admin makes approved admins."]];
    var marks = {}; sections.forEach(function (s) { for (var i = 0; i < lines.length; i++) if (lines[i].indexOf(s[0]) >= 0) { marks[i] = s[1]; break; } });
    var out = "", buf = [];
    lines.forEach(function (l, i) { if (marks[i]) { if (buf.length) out += '<pre class="code"><code>' + F.hl(buf.join("\n")) + "</code></pre>"; buf = []; out += '<div class="notice info small"><strong>Line ' + (i + 1) + ":</strong> " + U.esc(marks[i]) + "</div>"; } buf.push(l); });
    out += '<pre class="code"><code>' + F.hl(buf.join("\n")) + "</code></pre>";
    b.innerHTML = '<div class="grid g3"><div class="card span2"><h2>Baseline code, annotated</h2>' + out + '</div><div class="stack"><div class="card"><h3>Data model</h3>' + U.md(F.progLessons.filter(function (l) { return l.id === "py-exchange-data"; })[0].detailed.split("**Key facts**")[0]) + '</div><div class="card"><h3>Flow</h3><ol class="small"><li>LoadSystem()</li><li>CreateAccount → pending</li><li>Admin approves</li><li>Login by constructing Buyer/Seller/…</li><li>Seller adds item → pending</li><li>Admin approves item</li><li>Buyer views / searches / buys</li></ol><a href="#/library?lesson=py-exchange-flow" class="small">Full lesson →</a></div></div></div>';
  }
  function testing(b) {
    b.innerHTML = '<div class="notice bad"><strong>Before every full run:</strong> reset <code>Members.csv</code> to only the SA100 SuperAdmin (password secret) and empty <code>Items.csv</code>. If you run the test twice on the same files, accounts already exist, M201’s password is already secret2, and <code>Buyer("M201","secret")</code> prints “Login failed” and exits — I reproduced this.</div>' +
      '<div class="grid g2"><div class="card"><h2>Section-by-section checklist</h2>' + PJ.testSections.map(function (s, i) { return chk("test:" + i, "<strong>" + U.esc(s.s) + '</strong><div class="small muted">' + U.esc(s.check) + "</div>"); }).join("") + "</div>" +
      '<div class="card"><h2>Expected output (verified run)</h2><p class="small muted">Produced by running the test against baseline + reference additions. Lines from your three new features use the reference wording — yours may differ in wording but must behave the same.</p><div class="row"><button class="btn sm" id="cpOut">Copy</button><label class="small">Paste your output to compare: </label></div><textarea id="myOut" rows="4" placeholder="Paste your IDLE output here…" class="mono"></textarea><button class="btn sm primary" id="cmp">Compare line by line</button><div id="cmpRes"></div><pre class="code" style="max-height:420px"><code>' + U.esc(A.expectedOutput) + "</code></pre></div></div>";
    wireChecks(b);
    b.querySelector("#cpOut").onclick = function () { navigator.clipboard && navigator.clipboard.writeText(A.expectedOutput).then(function () { F.ui.toast("Copied"); }); };
    b.querySelector("#cmp").onclick = function () {
      var mine = b.querySelector("#myOut").value.replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/\s+$/, ""); }), exp = A.expectedOutput.split("\n").map(function (l) { return l.replace(/\s+$/, ""); });
      var diffs = [], n = Math.max(mine.length, exp.length);
      for (var i = 0; i < n && diffs.length < 25; i++) if ((mine[i] || "") !== (exp[i] || "")) diffs.push("<tr><td>" + (i + 1) + "</td><td class=\"mono\">" + U.esc(exp[i] || "∅") + '</td><td class="mono">' + U.esc(mine[i] || "∅") + "</td></tr>");
      b.querySelector("#cmpRes").innerHTML = diffs.length ? '<p class="small warn">' + diffs.length + (diffs.length === 25 ? "+" : "") + ' differing lines (wording differences in your new features are OK if the behaviour matches):</p><div class="tbl-wrap"><table class="tbl small"><thead><tr><th>#</th><th>Expected</th><th>Yours</th></tr></thead><tbody>' + diffs.join("") + "</tbody></table></div>" : '<div class="fb ok">Identical to the verified expected output.</div>';
    };
  }
  function bugs(b) {
    var S = F.S.project;
    function draw() {
      b.innerHTML = '<div class="grid g2"><div class="card"><h2>Your bugs</h2><div class="row"><input id="bgT" placeholder="What goes wrong?" style="flex:1"><select id="bgS"><option>high</option><option selected>medium</option><option>low</option></select><button class="btn sm primary" id="bgAdd">Add</button></div><div class="task-list" style="margin-top:.6rem">' +
        (S.bugs.length ? S.bugs.map(function (g, i) { return '<div class="task s-project' + (g.fixed ? " done" : "") + '"><input type="checkbox" data-fx="' + i + '"' + (g.fixed ? " checked" : "") + ' aria-label="Fixed"><div style="flex:1"><div class="t-title">' + U.esc(g.t) + '</div><div class="t-meta">' + g.sev + " · " + new Date(g.at).toLocaleDateString() + (g.fixed ? " · fixed" : " · open") + '</div><input data-note="' + i + '" placeholder="Cause / fix notes" value="' + U.esc(g.note || "") + '" style="width:100%;margin-top:.3rem"></div><button class="btn sm" data-rm="' + i + '">✕</button></div>'; }).join("") : '<p class="muted small">No bugs recorded.</p>') + "</div></div>" +
        '<div class="card"><h2>Known issues in the baseline / your files</h2>' + PJ.knownIssues.map(function (k) { return '<div style="margin-bottom:.6rem"><strong class="' + (k.severity === "high" ? "bad" : k.severity === "medium" ? "warn" : "") + '">' + U.esc(k.title) + '</strong><div class="small">' + U.esc(k.detail) + "</div></div>"; }).join("") + "</div></div>";
      b.querySelector("#bgAdd").onclick = function () { var t = b.querySelector("#bgT").value.trim(); if (!t) return; S.bugs.push({t: t, sev: b.querySelector("#bgS").value, at: Date.now(), fixed: false}); F.store.save(); draw(); };
      b.querySelectorAll("[data-fx]").forEach(function (c) { c.onchange = function () { S.bugs[+c.getAttribute("data-fx")].fixed = c.checked; F.store.save(); draw(); }; });
      b.querySelectorAll("[data-note]").forEach(function (c) { c.oninput = function () { S.bugs[+c.getAttribute("data-note")].note = c.value; F.store.saveSoon(); }; });
      b.querySelectorAll("[data-rm]").forEach(function (c) { c.onclick = function () { S.bugs.splice(+c.getAttribute("data-rm"), 1); F.store.save(); draw(); }; });
    }
    draw();
  }
  function explain(b) {
    var S = F.S.project;
    b.innerHTML = '<div class="notice info small">Answer out loud or in writing first, then reveal the model answer and rate yourself honestly. Nothing here is auto-graded.</div>' + PJ.explain.map(function (x, i) {
      var r = S.explainSelf[i] || "";
      return '<div class="card" style="margin-bottom:.6rem"><strong>' + (i + 1) + ". " + U.esc(x.q) + '</strong><textarea data-ex="' + i + '" rows="3" placeholder="Your explanation…" style="margin-top:.4rem">' + U.esc(S["ex" + i] || "") + '</textarea><details><summary class="small">Model answer</summary><p class="small">' + U.esc(x.a) + '</p></details><div class="row small">Confidence: ' + ["shaky", "ok", "solid"].map(function (lv) { return '<button class="btn sm ' + (r === lv ? "on" : "") + '" data-rate="' + i + '" data-v="' + lv + '">' + lv + "</button>"; }).join("") + "</div></div>";
    }).join("");
    b.querySelectorAll("[data-ex]").forEach(function (t) { t.oninput = function () { S["ex" + t.getAttribute("data-ex")] = t.value; F.store.saveSoon(); }; });
    b.querySelectorAll("[data-rate]").forEach(function (btn) { btn.onclick = function () { S.explainSelf[btn.getAttribute("data-rate")] = btn.getAttribute("data-v"); F.store.save(); explain(b); }; });
  }
  function submit(b) {
    b.innerHTML = '<div class="card"><h2>Final submission checklist</h2>' + PJ.submission.map(function (s, i) { return chk("sub:" + i, U.esc(s)); }).join("") + '<div class="sep"></div><a class="btn" href="#/settings?tab=deadlines">Set / confirm the due date</a></div>';
    wireChecks(b);
  }
  function notes(b) {
    b.innerHTML = '<div class="card"><h2>Project notes</h2><textarea id="pjN" rows="18" placeholder="Decisions, questions for the professor, test results…">' + U.esc(F.S.project.notes) + '</textarea><div class="tiny muted">Saved automatically.</div></div>';
    b.querySelector("#pjN").oninput = function () { F.S.project.notes = this.value; F.store.saveSoon(); };
  }
})();

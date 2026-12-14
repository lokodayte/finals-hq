(function () {
  var F = FHQ, U = F.u;
  var TABS = [["general", "General"], ["deadlines", "Deadlines"], ["calendar", "Classes & commitments"], ["data", "Backup & reset"]];
  F.views.settings = function (el, q) {
    var tab = q.tab || "general";
    el.innerHTML = '<div class="page-h"><div><h1>Settings & data</h1><div class="muted small">Saved on this device first. To use the same progress on all devices, turn on <a href="#/sync">Sync</a>.</div></div></div>' + F.ui.tabs(TABS, tab, "#/settings") + '<div id="stB"></div>';
    var b = el.querySelector("#stB");
    ({general: general, deadlines: deadlines, calendar: calendar, data: data})[tab](b);
  };
  function general(b) {
    var s = F.S.settings;
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Appearance</h2><label class="f">Theme</label><select id="sTh"><option value="auto">Match system</option><option value="light">Light</option><option value="dark">Dark</option></select><label class="chk"><input type="checkbox" id="sSnd"' + (s.sound ? " checked" : "") + '><span>Timer completion sound</span></label></div>' +
      '<div class="card"><h2>Study limits</h2><label class="f">Max focused study per day (minutes)</label><input type="number" id="sCap" min="60" max="600" step="15" value="' + s.dailyCap + '"><div class="grid g2"><div><label class="f">Day starts</label><input type="time" id="sDs" value="' + s.dayStart + '"></div><div><label class="f">Day ends (protects sleep)</label><input type="time" id="sDe" value="' + s.dayEnd + '"></div></div><label class="f">New flashcards per day</label><input type="number" id="sNc" min="5" max="100" value="' + s.newCardsPerDay + '"></div>' +
      '<div class="card"><h2>Exam simulation resources (Statistics)</h2><p class="small muted">Professor’s rules for tables/calculator are unknown. Set this once you know.</p><select id="sTb"><option value="ask">Ask each time</option><option value="yes">Tables allowed</option><option value="no">Not allowed</option></select></div>' +
      '<div class="card"><h2>Protected personal time</h2><p class="small muted">Applied every day; meals marked “flex” slide after a class that overlaps them.</p><div id="prot"></div><button class="btn sm" id="pAdd">+ Add block</button></div>' +
      '</div>';
    b.querySelector("#sTh").value = s.theme; b.querySelector("#sTb").value = s.statsTablesInSim;
    function on(id, fn) { b.querySelector("#" + id).onchange = function () { fn(this); F.store.save(); F.applyTheme(); }; }
    on("sTh", function (x) { s.theme = x.value; }); on("sSnd", function (x) { s.sound = x.checked; }); on("sCap", function (x) { s.dailyCap = Math.max(60, +x.value || 300); }); on("sDs", function (x) { s.dayStart = x.value; }); on("sDe", function (x) { s.dayEnd = x.value; }); on("sNc", function (x) { s.newCardsPerDay = +x.value || 25; }); on("sTb", function (x) { s.statsTablesInSim = x.value; });
    function prot() {
      var P = F.S.protected;
      b.querySelector("#prot").innerHTML = P.map(function (p, i) { return '<div class="row" style="margin:.25rem 0"><input data-pt="' + i + '" value="' + U.esc(p.title) + '" style="width:9rem"><input type="time" data-ps="' + i + '" value="' + p.start + '"><input type="time" data-pe="' + i + '" value="' + p.end + '"><label class="chk small"><input type="checkbox" data-pf="' + i + '"' + (p.flex ? " checked" : "") + '>flex</label><button class="btn sm" data-pd="' + i + '">✕</button></div>'; }).join("");
      b.querySelectorAll("[data-pt]").forEach(function (x) { x.onchange = function () { P[+x.getAttribute("data-pt")].title = x.value; F.store.save(); }; });
      b.querySelectorAll("[data-ps]").forEach(function (x) { x.onchange = function () { P[+x.getAttribute("data-ps")].start = x.value; F.store.save(); }; });
      b.querySelectorAll("[data-pe]").forEach(function (x) { x.onchange = function () { P[+x.getAttribute("data-pe")].end = x.value; F.store.save(); }; });
      b.querySelectorAll("[data-pf]").forEach(function (x) { x.onchange = function () { P[+x.getAttribute("data-pf")].flex = x.checked; F.store.save(); }; });
      b.querySelectorAll("[data-pd]").forEach(function (x) { x.onclick = function () { P.splice(+x.getAttribute("data-pd"), 1); F.store.save(); prot(); }; });
    }
    b.querySelector("#pAdd").onclick = function () { F.S.protected.push({start: "17:00", end: "17:30", title: "Walk", flex: true}); F.store.save(); prot(); };
    prot();
  }
  function deadlines(b) {
    var D = F.S.deadlines;
    function draw() {
      b.innerHTML = '<div class="card"><h2>Exams & deadlines</h2><p class="small muted">Edit anything that changes. “Confirmed” = backed by your syllabus or calendar. Marking one done removes its remaining prep tasks.</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Title</th><th>Subject</th><th>Type</th><th>Date</th><th>Time</th><th>Place</th><th>Confirmed</th><th>Done</th><th></th></tr></thead><tbody>' +
        D.map(function (d, i) { return '<tr><td><input data-f="title" data-i="' + i + '" value="' + U.esc(d.title) + '" style="width:15rem"><div class="tiny muted" style="max-width:20rem">' + U.esc(d.note || "") + '</div></td><td><select data-f="subject" data-i="' + i + '">' + Object.keys(F.subjects).map(function (k) { return '<option value="' + k + '"' + (d.subject === k ? " selected" : "") + ">" + F.subjects[k].short + "</option>"; }).join("") + '</select></td><td><select data-f="kind" data-i="' + i + '"><option' + (d.kind === "exam" ? " selected" : "") + '>exam</option><option' + (d.kind === "deadline" ? " selected" : "") + ">deadline</option></select></td><td><input type=\"date\" data-f=\"date\" data-i=\"" + i + '" value="' + (d.date || "") + '"></td><td><input type="time" data-f="time" data-i="' + i + '" value="' + (d.time || "") + '"></td><td><input data-f="place" data-i="' + i + '" value="' + U.esc(d.place || "") + '" style="width:8rem"></td><td><input type="checkbox" data-c="confirmed" data-i="' + i + '"' + (d.confirmed ? " checked" : "") + '></td><td><input type="checkbox" data-c="done" data-i="' + i + '"' + (d.done ? " checked" : "") + '></td><td><button class="btn sm" data-del="' + i + '">✕</button></td></tr>'; }).join("") +
        '</tbody></table></div><button class="btn sm" id="dAdd">+ Add deadline</button></div>';
      b.querySelectorAll("[data-f]").forEach(function (x) { x.onchange = function () { D[+x.getAttribute("data-i")][x.getAttribute("data-f")] = x.value; F.store.save(); F.ui.toast("Saved"); }; });
      b.querySelectorAll("[data-c]").forEach(function (x) { x.onchange = function () { D[+x.getAttribute("data-i")][x.getAttribute("data-c")] = x.checked; F.store.save(); }; });
      b.querySelectorAll("[data-del]").forEach(function (x) { x.onclick = function () { var d = D[+x.getAttribute("data-del")]; F.ui.confirm("Delete “" + d.title + "”?", function () { D.splice(D.indexOf(d), 1); F.store.save(); draw(); }); }; });
      b.querySelector("#dAdd").onclick = function () { D.push({id: U.uid("dl"), subject: "general", kind: "deadline", title: "New deadline", date: "", time: "", place: "", confirmed: false, note: ""}); F.store.save(); draw(); };
    }
    draw();
  }
  function calendar(b) {
    var C = F.S.commitments;
    function draw() {
      C.sort(function (a, c) { return (a.date + a.start) < (c.date + c.start) ? -1 : 1; });
      b.innerHTML = '<div class="card"><h2>Classes, work & meetings</h2><p class="small muted">From your calendar screenshots (Dec 6–19, MITRE excluded). The planner never schedules study over these and adds 15 min travel buffer around classes/work/exams.</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Start</th><th>End</th><th>Title</th><th>Type</th><th></th></tr></thead><tbody>' +
        C.map(function (c, i) { return '<tr><td><input type="date" data-f="date" data-i="' + i + '" value="' + c.date + '"></td><td><input type="time" data-f="start" data-i="' + i + '" value="' + c.start + '"></td><td><input type="time" data-f="end" data-i="' + i + '" value="' + c.end + '"></td><td><input data-f="title" data-i="' + i + '" value="' + U.esc(c.title) + '" style="width:18rem"></td><td><select data-f="type" data-i="' + i + '">' + ["class", "work", "exam", "meeting", "other"].map(function (t) { return "<option" + (c.type === t ? " selected" : "") + ">" + t + "</option>"; }).join("") + '</select></td><td><button class="btn sm" data-del="' + i + '">✕</button></td></tr>'; }).join("") + '</tbody></table></div><button class="btn sm" id="cAdd">+ Add</button></div>';
      b.querySelectorAll("[data-f]").forEach(function (x) { x.onchange = function () { C[+x.getAttribute("data-i")][x.getAttribute("data-f")] = x.value; F.store.save(); }; });
      b.querySelectorAll("[data-del]").forEach(function (x) { x.onclick = function () { C.splice(+x.getAttribute("data-del"), 1); F.store.save(); draw(); }; });
      b.querySelector("#cAdd").onclick = function () { C.push({date: U.today(), start: "09:00", end: "10:00", title: "New commitment", type: "other"}); F.store.save(); draw(); };
    }
    draw();
  }
  function data(b) {
    var size = (localStorage.getItem("finalsHQ.v1") || "").length;
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Backup files</h2><p class="small">A second safety net that works without sync. Your progress on this device (' + Math.round(size / 1024) + ' KB of progress, plus handwriting in this browser\'s database). Laptop ⇄ iPad: <strong>Export a full backup</strong> on one → AirDrop / Files / email it → on the other, <strong>Import & merge</strong>. Merging never erases anything on this device: you see a preview first and a recovery snapshot is saved automatically.</p>' +
      '<div class="row"><button class="btn primary" id="fullExp">⬇ Export full backup (progress + handwriting)</button><label class="btn">⬆ Import & merge a backup<input type="file" id="mergeImp" accept="application/json,.json" hidden></label></div>' +
      '<p class="tiny muted" id="stInfo"></p><div class="notice small">iPad / Safari can delete website data after about 7 days without a visit unless Finals HQ is added to the Home Screen. Export a full backup regularly — it is a copy that nothing can delete for you.</div><button class="btn sm" id="persistBtn">Ask the browser to keep my data (persistent storage)</button></div>' +
      '<div class="card"><h2>Recovery snapshots</h2><p class="small">Saved automatically before data updates, imports, restores and resets. Restoring one also saves a snapshot of the current state first, so it can be undone.</p><div id="snapList" class="small muted">Loading…</div></div>' +
      '<div class="card"><h2>Reset one area</h2><p class="small muted">Everything else stays. A recovery snapshot is saved first.</p><div class="row">' + [["stats", "Statistics practice"], ["prog", "Programming (Coding Gym) progress"], ["timer", "Timer history"], ["plan", "Plan, deadlines & calendar"]].map(function (x) { return '<button class="btn sm danger" data-rs="' + x[0] + '">' + x[1] + "</button>"; }).join("") + '</div><div class="sep"></div><button class="btn danger" data-rs="all">Reset everything</button></div>' +
      '<div class="card"><h2>Semester</h2><label class="chk"><input type="checkbox" id="semDone"' + (F.S.semesterDone ? " checked" : "") + "><span>Mark the semester complete 🎓</span></label></div></div>";
    b.querySelector("#fullExp").onclick = function () { var btn = this; btn.disabled = true; F.Sync.download().then(function (r) { F.ui.toast("Backup ready: " + Math.round(r.size / 1024) + " KB, " + r.ink + " handwritten pages.", "good"); }, function (e) { F.ui.toast("Export failed: " + e.message, "bad"); }).then(function () { btn.disabled = false; }); };
    b.querySelector("#mergeImp").onchange = function () {
      var f = this.files[0]; this.value = ""; if (!f) return; var rd = new FileReader();
      rd.onload = function () { var p; try { p = F.Sync.parse(rd.result); } catch (e) { F.ui.toast(e.message, "bad"); return; } preview(f.name, p); };
      rd.readAsText(f);
    };
    F.DB.estimate().then(function (e) { if (e && e.usage != null) b.querySelector("#stInfo").textContent = "Browser storage used by this site: " + Math.round(e.usage / 1024) + " KB" + (e.quota ? " of about " + Math.round(e.quota / 1048576) + " MB available." : "."); });
    b.querySelector("#persistBtn").onclick = function () { F.DB.persist().then(function (ok) { F.ui.toast(ok ? "The browser will keep this site's data." : "The browser did not grant persistent storage (common in Safari). Keep exporting backups — or add Finals HQ to the Home Screen.", ok ? "good" : ""); }); };
    function snaps() {
      F.DB.all("snap").then(function (list) {
        list.sort(function (a, c) { return c.ts - a.ts; });
        var el = b.querySelector("#snapList");
        el.innerHTML = list.length ? '<table class="tbl"><tbody>' + list.map(function (s) { return "<tr><td>" + U.esc(new Date(s.ts).toLocaleString()) + "</td><td>" + U.esc(s.why) + "</td><td>" + Math.round(s.size / 1024) + " KB" + (s.inkCount ? " + " + s.inkCount + " pages" : "") + '</td><td><button class="btn sm" data-snr="' + s.id + '">Restore</button></td></tr>'; }).join("") + "</tbody></table>" : "No snapshots yet.";
        el.querySelectorAll("[data-snr]").forEach(function (x) { x.onclick = function () { F.ui.confirm("Restore this snapshot? Your current data is saved as a new snapshot first, so you can undo this.", function () { F.Sync.restore(x.getAttribute("data-snr")).then(function () { F.applyTheme(); F.ui.toast("Snapshot restored.", "good"); F.render(); }, function (e) { F.ui.toast(e.message, "bad"); }); }); }; });
      }, function (e) { b.querySelector("#snapList").textContent = "Snapshots unavailable: " + e.message; });
    }
    snaps();
    function preview(name, p) {
      var plan = F.Sync.plan(p);
      F.Sync.inkPlan(p).then(function (ip) {
        var r = plan.rep, h = '<p class="small"><strong>' + U.esc(name) + "</strong> — " + U.esc(p.kind) + (p.created ? " · made " + U.esc(new Date(p.created).toLocaleString()) : "") + (p.device ? (p.device === F.S.deviceId ? " · <strong>from this same device</strong>" : " · from another device") : "") + "</p>";
        h += "<h4>Will be added</h4>" + (r.added.length ? "<ul class=\"small\">" + r.added.map(function (a) { return "<li>" + U.esc(a.path) + ": " + a.n + " new</li>"; }).join("") + "</ul>" : '<p class="small muted">Nothing new (everything in the file is already here).</p>');
        h += '<p class="small">Handwritten pages: ' + ip.add.length + " new · " + ip.same + " already here" + (ip.copies.length ? " · " + ip.copies.length + " kept as conflict copies (both versions saved)" : "") + (ip.keptLocked ? " · " + ip.keptLocked + " submitted pages kept unchanged" : "") + "</p>";
        if (r.auto.length) h += "<h4>Combined automatically</h4><ul class=\"small\">" + r.auto.slice(0, 12).map(function (a) { return "<li>" + U.esc(a) + "</li>"; }).join("") + "</ul>";
        if (r.conflicts.length) h += "<h4>Different on the two devices</h4><p class=\"tiny muted\">This device's value is kept unless you tick “use imported”.</p><div class=\"small\" style=\"max-height:220px;overflow:auto\">" + r.conflicts.map(function (c, i) { return '<label style="display:block;padding:.2rem 0"><input type="checkbox" data-cf="' + i + '"> use imported — <code>' + U.esc(c.path) + "</code>: here <code>" + U.esc(JSON.stringify(c.local)).slice(0, 60) + "</code> · imported <code>" + U.esc(JSON.stringify(c.remote)).slice(0, 60) + "</code></label>"; }).join("") + "</div>";
        h += '<p class="tiny muted">Nothing on this device is deleted. Progress counters are combined without double counting. A recovery snapshot (including handwriting) is saved before anything changes.</p><div class="row end"><button class="btn" data-close>Cancel</button><button class="btn primary" id="doMerge">Merge into this device</button></div>';
        var m = F.ui.modal("Import preview", h, {wide: true});
        m.el.querySelector("#doMerge").onclick = function () {
          var ch = []; m.el.querySelectorAll("[data-cf]").forEach(function (c) { if (c.checked) ch.push(+c.getAttribute("data-cf")); });
          this.disabled = true;
          F.Sync.apply(p, plan, ip, ch).then(function (res) { m.close(); F.applyTheme(); F.ui.toast("Merged ✓ — " + res.inkAdded + " handwritten pages added" + (res.copies ? ", " + res.copies + " conflict copies kept" : "") + ". A recovery snapshot was saved first.", "good"); F.render(); }, function (e) { m.close(); F.ui.toast("Import failed, nothing was changed: " + e.message, "bad"); });
        };
      });
    }
    b.querySelectorAll("[data-rs]").forEach(function (x) { x.onclick = function () { var k = x.getAttribute("data-rs"); if (F.Cloud.state.on) { F.ui.toast("Cloud sync is on. Turn it off on the Sync page before you reset anything.", "bad"); return; } F.ui.confirm(k === "all" ? "Delete ALL Finals HQ data in this browser? This cannot be undone (export a backup first)." : "Reset “" + x.textContent + "”? This cannot be undone.", function () { F.store.resetSubject(k); F.applyTheme(); F.ui.toast("Reset done"); F.render(); }); }; });
    b.querySelector("#semDone").onchange = function () { F.S.semesterDone = this.checked; F.store.save(); if (this.checked) F.ui.toast("Congratulations on finishing the semester! 🎉", "good"); };
  }
})();

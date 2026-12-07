(function () {
  var F = FHQ, U = F.u;
  var TABS = [["general", "General"], ["deadlines", "Deadlines"], ["calendar", "Classes & commitments"], ["data", "Backup & reset"]];
  F.views.settings = function (el, q) {
    var tab = q.tab || "general";
    el.innerHTML = '<div class="page-h"><div><h1>Settings & data</h1><div class="muted small">Everything is stored only in this browser (localStorage). It does <strong>not</strong> sync between your MacBook and iPad — use Export / Import.</div></div></div>' + F.ui.tabs(TABS, tab, "#/settings") + '<div id="stB"></div>';
    var b = el.querySelector("#stB");
    ({general: general, deadlines: deadlines, calendar: calendar, data: data})[tab](b);
  };
  function general(b) {
    var s = F.S.settings;
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Appearance</h2><label class="f">Theme</label><select id="sTh"><option value="auto">Match system</option><option value="light">Light</option><option value="dark">Dark</option></select><label class="chk"><input type="checkbox" id="sSnd"' + (s.sound ? " checked" : "") + '><span>Timer completion sound</span></label></div>' +
      '<div class="card"><h2>Study limits</h2><label class="f">Max focused study per day (minutes)</label><input type="number" id="sCap" min="60" max="600" step="15" value="' + s.dailyCap + '"><div class="grid g2"><div><label class="f">Day starts</label><input type="time" id="sDs" value="' + s.dayStart + '"></div><div><label class="f">Day ends (protects sleep)</label><input type="time" id="sDe" value="' + s.dayEnd + '"></div></div><label class="f">New flashcards per day</label><input type="number" id="sNc" min="5" max="100" value="' + s.newCardsPerDay + '"></div>' +
      '<div class="card"><h2>Exam simulation resources (Statistics)</h2><p class="small muted">Professor’s rules for tables/calculator are unknown. Set this once you know.</p><select id="sTb"><option value="ask">Ask each time</option><option value="yes">Tables allowed</option><option value="no">Not allowed</option></select></div>' +
      '<div class="card"><h2>Protected personal time</h2><p class="small muted">Applied every day; meals marked “flex” slide after a class that overlaps them.</p><div id="prot"></div><button class="btn sm" id="pAdd">+ Add block</button></div>' +
      '<div class="card"><h2>Philosophy language help</h2><label class="chk"><input type="checkbox" id="sRu"' + (s.philRu !== false ? " checked" : "") + '><span>Show Russian translations for difficult words (the rest of the site stays in English)</span></label></div>' + '<div class="card"><h2>Presentation speaking rate</h2><label class="f">Words per minute</label><input type="number" id="sWpm" min="100" max="200" value="' + s.wpm + '"></div></div>';
    b.querySelector("#sTh").value = s.theme; b.querySelector("#sTb").value = s.statsTablesInSim;
    function on(id, fn) { b.querySelector("#" + id).onchange = function () { fn(this); F.store.save(); F.applyTheme(); }; }
    on("sTh", function (x) { s.theme = x.value; }); on("sSnd", function (x) { s.sound = x.checked; }); on("sCap", function (x) { s.dailyCap = Math.max(60, +x.value || 300); }); on("sDs", function (x) { s.dayStart = x.value; }); on("sDe", function (x) { s.dayEnd = x.value; }); on("sNc", function (x) { s.newCardsPerDay = +x.value || 25; }); on("sTb", function (x) { s.statsTablesInSim = x.value; }); on("sWpm", function (x) { s.wpm = +x.value || 150; }); on("sRu", function (x) { s.philRu = x.checked; });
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
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Backup & transfer</h2><p class="small">Your data lives only in this browser on this device (' + Math.round(size / 1024) + ' KB). To move to your iPad: Export here → AirDrop/email the file → open Finals HQ on the iPad → Import.</p><div class="row"><button class="btn primary" id="exp">Export backup (.json)</button><label class="btn">Import backup<input type="file" id="imp" accept="application/json,.json" hidden></label></div><p class="tiny muted">Import replaces all data in this browser with the file’s contents.</p></div>' +
      '<div class="card"><h2>Reset one area</h2><p class="small muted">Everything else stays.</p><div class="row">' + [["stats", "Statistics practice"], ["prog", "Programming practice"], ["phil", "Philosophy practice"], ["project", "Project workspace"], ["paper", "Paper workspace"], ["bus", "Business workspace"], ["timer", "Timer history"], ["plan", "Plan, deadlines & calendar"]].map(function (x) { return '<button class="btn sm danger" data-rs="' + x[0] + '">' + x[1] + "</button>"; }).join("") + '</div><div class="sep"></div><button class="btn danger" data-rs="all">Reset everything</button></div>' +
      '<div class="card"><h2>Semester</h2><label class="chk"><input type="checkbox" id="semDone"' + (F.S.semesterDone ? " checked" : "") + "><span>Mark the semester complete 🎓</span></label></div></div>";
    b.querySelector("#exp").onclick = function () {
      var blob = new Blob([F.store.exportJSON()], {type: "application/json"}), a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "finals-hq-backup-" + U.today() + ".json"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    };
    b.querySelector("#imp").onchange = function () {
      var f = this.files[0]; if (!f) return; var rd = new FileReader();
      rd.onload = function () { F.ui.confirm("Replace ALL data in this browser with “" + f.name + "”?", function () { try { F.store.importJSON(rd.result); F.applyTheme(); F.ui.toast("Backup imported", "good"); F.go("#/dashboard"); } catch (e) { F.ui.toast(e.message, "bad"); } }); };
      rd.readAsText(f);
    };
    b.querySelectorAll("[data-rs]").forEach(function (x) { x.onclick = function () { var k = x.getAttribute("data-rs"); F.ui.confirm(k === "all" ? "Delete ALL Finals HQ data in this browser? This cannot be undone (export a backup first)." : "Reset “" + x.textContent + "”? This cannot be undone.", function () { F.store.resetSubject(k); F.applyTheme(); F.ui.toast("Reset done"); F.render(); }); }; });
    b.querySelector("#semDone").onchange = function () { F.S.semesterDone = this.checked; F.store.save(); if (this.checked) F.ui.toast("Congratulations on finishing the semester! 🎉", "good"); };
  }
})();

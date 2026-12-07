(function () {
  var F = FHQ, U = F.u, P = F.P;
  var state = {view: "day", date: null};
  F.views.planner = function (el, q) {
    if (q.view) state.view = q.view;
    if (q.date) state.date = q.date;
    if (!state.date) state.date = U.today() < F.planWindow.start ? F.planWindow.start : U.today();
    if (q.redistribute) { history.replaceState(null, "", "#/planner"); return redistribute(el); }
    draw(el);
  };
  function redistribute(el) {
    var missed = P.missed();
    if (!missed.length) { F.ui.toast("No missed tasks to re-plan"); draw(el); return; }
    var r = P.redistribute();
    var h = "<p>Missed work was spread over the remaining days with the most free capacity before each deadline (cap " + U.dur(F.S.settings.dailyCap) + "/day).</p>";
    function list(title, arr, fn) { return arr.length ? "<h4>" + title + " (" + arr.length + ")</h4><ul>" + arr.map(function (t) { return "<li>" + U.esc(t.title) + (fn ? " — " + fn(t) : "") + "</li>"; }).join("") + "</ul>" : ""; }
    h += list("Moved", r.moved, function (t) { return U.dayName(t.date); });
    h += list("Condensed to fit", r.condensed, function (t) { return U.dur(t.dur) + " on " + U.dayName(t.date) + " (was " + U.dur(t.origDur) + ")"; });
    h += list("Dropped — its exam/deadline already passed", r.dropped);
    h += list("No room before the deadline → Backlog (decide manually)", r.backlog);
    F.ui.modal("Plan updated", h); draw(el);
  }
  function header() {
    var v = state.view;
    return '<div class="page-h"><div><h1>Planner</h1><div class="muted small">Specific tasks · 50-min sessions with 10-min breaks · max ' + U.dur(F.S.settings.dailyCap) + " focused study/day · classes, travel, meals & family time protected</div></div>" +
      '<div class="row"><div class="row" role="group" aria-label="View">' + [["day", "Day"], ["week", "Week"], ["month", "Calendar"], ["backlog", "Backlog"]].map(function (x) { return '<button class="btn sm ' + (v === x[0] ? "on" : "") + '" data-view="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>" +
      '<button class="btn sm" id="plRe">Re-plan missed</button><button class="btn sm primary" id="plAdd">+ Add task</button></div></div>';
  }
  function draw(el) {
    var h = header(), v = state.view;
    if (v === "day") h += dayView(); else if (v === "week") h += weekView(); else if (v === "month") h += monthView(); else h += backlogView();
    el.innerHTML = h;
    el.querySelectorAll("[data-view]").forEach(function (b) { b.onclick = function () { state.view = b.getAttribute("data-view"); draw(el); }; });
    el.querySelector("#plAdd").onclick = function () { F.C.taskEditor(null, function () { draw(el); }); };
    el.querySelector("#plRe").onclick = function () { redistribute(el); };
    el.querySelectorAll("[data-nav]").forEach(function (b) { b.onclick = function () { var n = +b.getAttribute("data-nav"); state.date = n === 0 ? U.today() : U.addDays(state.date, n * (v === "week" ? 7 : v === "month" ? 30 : 1)); draw(el); }; });
    el.querySelectorAll("[data-day]").forEach(function (b) { b.onclick = function () { state.date = b.getAttribute("data-day"); state.view = "day"; draw(el); }; });
    F.C.wireTasks(el, function () { draw(el); });
    // week drag & drop + keyboard move buttons
    el.querySelectorAll(".wtask").forEach(function (w) {
      w.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", w.getAttribute("data-id")); });
      w.addEventListener("click", function (e) { if (e.target.closest("button")) return; var t = find(w.getAttribute("data-id")); F.C.taskModal(t, function () { draw(el); }); });
    });
    el.querySelectorAll(".wcol").forEach(function (c) {
      c.addEventListener("dragover", function (e) { e.preventDefault(); c.classList.add("drop"); });
      c.addEventListener("dragleave", function () { c.classList.remove("drop"); });
      c.addEventListener("drop", function (e) { e.preventDefault(); c.classList.remove("drop"); move(find(e.dataTransfer.getData("text/plain")), c.getAttribute("data-date"), el); });
    });
    el.querySelectorAll("[data-mv]").forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var t = find(b.getAttribute("data-id")); move(t, U.addDays(t.date || U.today(), +b.getAttribute("data-mv")), el); }; });
    el.querySelectorAll("[data-dismiss]").forEach(function (b) { b.onclick = function () { var t = find(b.getAttribute("data-dismiss")); t.dismissed = true; F.store.save(); draw(el); }; });
  }
  function find(id) { return F.S.tasks.filter(function (x) { return x.id === id; })[0]; }
  function move(t, date, el) {
    if (!t || !date) return; t.movedFrom = t.date; t.date = date; t.start = ""; F.store.save();
    if (P.load(date) > F.S.settings.dailyCap) F.ui.toast(U.dayName(date) + " is now over your daily cap (" + U.dur(P.load(date)) + ")", "bad");
    if (P.obsolete(t)) F.ui.toast("That day is after this task's exam — it will be hidden as obsolete.", "bad");
    draw(el);
  }
  function dayView() {
    var d = state.date, tl = P.timeline(d), load = tl.load, cap = F.S.settings.dailyCap;
    var obs = P.tasksOn(d, true).filter(function (t) { return P.obsolete(t); });
    var h = '<div class="card"><div class="row between"><div class="row"><button class="btn sm" data-nav="-1" aria-label="Previous day">‹</button><h2 style="margin:0">' + U.dayName(d, true) + '</h2><button class="btn sm" data-nav="1" aria-label="Next day">›</button><button class="btn sm" data-nav="0">Today</button></div>' +
      '<div class="small" style="min-width:220px">' + U.dur(load) + " / " + U.dur(cap) + " focused study" + F.ui.bar(load / cap, load > cap ? "bad" : load > cap * 0.85 ? "warn" : "good") + "</div></div>";
    var dls = F.S.deadlines.filter(function (x) { return x.date === d; });
    if (dls.length) h += dls.map(function (x) { return '<div class="notice ' + (x.kind === "exam" ? "bad" : "info") + ' small"><strong>' + (x.kind === "exam" ? "EXAM" : "DEADLINE") + ":</strong> " + U.esc(x.title) + (x.time ? " at " + U.fmt12(x.time) : "") + (x.confirmed ? "" : " (unconfirmed)") + "</div>"; }).join("");
    h += '<div class="tl" style="margin-top:.8rem">' + (tl.blocks.length ? tl.blocks.map(function (b) {
      if (b.type !== "task") return '<div class="tl-row"><span class="tl-time">' + U.fmt12(U.fromMin(b.s)) + '</span><div class="tl-b ' + b.type + '"><strong>' + U.esc(b.title) + '</strong> <span class="tiny muted">' + U.fromMin(b.s) + "–" + U.fromMin(b.e) + (b.type === "commit" ? " · fixed" : " · protected") + "</span></div></div>";
      var t = b.task, sessions = !t.timed && t.dur > 50 ? Math.ceil(t.dur / 50) + " × ≤50-min sessions with 10-min breaks" : t.timed ? "timed, uninterrupted" : "";
      return '<div class="tl-row"><span class="tl-time">' + U.fmt12(U.fromMin(b.s)) + "</span>" + F.C.taskRow(t, {time: U.fromMin(b.s) + "–" + U.fromMin(b.e) + (sessions ? " · " + sessions : "")}) + "</div>";
    }).join("") : '<p class="muted" style="padding:.5rem 1rem">Nothing planned. Add a task or enjoy the rest.</p>') + "</div>";
    if (tl.unplaced.length) h += '<div class="notice bad"><strong>Doesn’t fit today:</strong> ' + tl.unplaced.map(function (t) { return U.esc(t.title); }).join(", ") + " — move it to another day (Week view) or shorten it.</div>";
    if (obs.length) h += '<div class="notice small">Hidden as obsolete (its exam already happened): ' + obs.map(function (t) { return U.esc(t.title); }).join(", ") + "</div>";
    return h + "</div>";
  }
  function weekStart(d) { var x = U.parseYmd(d), wd = (x.getDay() + 6) % 7; return U.addDays(d, -wd); }
  function weekView() {
    var s = weekStart(state.date), today = U.today(), h = '<div class="row" style="margin-bottom:.6rem"><button class="btn sm" data-nav="-1">‹ Prev week</button><button class="btn sm" data-nav="0">This week</button><button class="btn sm" data-nav="1">Next week ›</button><span class="small muted">Drag tasks between days, or use ‹ › on a task. Click a day title for its timeline.</span></div><div class="week">';
    for (var i = 0; i < 7; i++) {
      var d = U.addDays(s, i), load = P.load(d), ex = F.S.deadlines.filter(function (x) { return x.date === d; });
      h += '<div class="wcol' + (d === today ? " today" : "") + '" data-date="' + d + '"><h4><a href="javascript:void 0" data-day="' + d + '">' + U.dayName(d) + '</a><span class="' + (load > F.S.settings.dailyCap ? "bad" : "muted") + '">' + U.dur(load) + "</span></h4>" +
        ex.map(function (x) { return '<div class="wtask s-' + x.subject + '" style="background:var(--c);color:#fff;cursor:default"><strong>' + (x.kind === "exam" ? "EXAM " : "DUE ") + "</strong>" + U.esc(x.title) + (x.time ? " " + U.fmt12(x.time) : "") + "</div>"; }).join("") +
        P.tasksOn(d).map(function (t) { return '<div class="wtask s-' + t.subject + (t.done ? " done" : "") + '" draggable="true" data-id="' + t.id + '" tabindex="0">' + U.esc(t.title) + '<div class="row between tiny muted"><span>' + U.dur(t.dur) + '</span><span><button class="btn sm" data-mv="-1" data-id="' + t.id + '" aria-label="Move to previous day">‹</button><button class="btn sm" data-mv="1" data-id="' + t.id + '" aria-label="Move to next day">›</button></span></div></div>'; }).join("") + "</div>";
    }
    return h + "</div>";
  }
  function monthView() {
    var base = U.parseYmd(state.date), first = new Date(base.getFullYear(), base.getMonth(), 1), start = weekStart(U.ymd(first)), today = U.today();
    var h = '<div class="card"><div class="row" style="margin-bottom:.6rem"><button class="btn sm" data-nav="-1">‹</button><h2 style="margin:0">' + first.toLocaleDateString(undefined, {month: "long", year: "numeric"}) + '</h2><button class="btn sm" data-nav="1">›</button></div><div class="cal">' +
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(function (d) { return '<div class="dh">' + d + "</div>"; }).join("");
    for (var i = 0; i < 42; i++) {
      var d = U.addDays(start, i), dd = U.parseYmd(d), tasks = P.tasksOn(d).filter(P.isStudy), done = tasks.filter(function (t) { return t.done; }).length;
      var ex = F.S.deadlines.filter(function (x) { return x.date === d; });
      h += '<div class="cday' + (dd.getMonth() !== first.getMonth() ? " out" : "") + (d === today ? " today" : "") + '" data-day="' + d + '" role="button" tabindex="0"><span class="n">' + dd.getDate() + "</span>" +
        (tasks.length ? ' <span class="tiny muted">' + done + "/" + tasks.length + " · " + U.dur(P.load(d)) + "</span>" : "") +
        ex.map(function (x) { return '<span class="ex s-' + x.subject + '">' + U.esc(x.title) + "</span>"; }).join("") + "</div>";
    }
    return h + "</div></div>";
  }
  function backlogView() {
    var b = P.backlog(), missed = P.missed(), dis = F.S.tasks.filter(function (t) { return t.dismissed && !t.done; });
    var h = '<div class="grid g2"><div class="card"><h2>Backlog (no date)</h2>' + (b.length ? '<div class="task-list">' + b.map(function (t) { return F.C.taskRow(t); }).join("") + "</div>" : '<p class="muted">Empty. Tasks that couldn’t fit before their deadline land here.</p>') + "</div>";
    h += '<div class="card"><h2>Missed (past days, not done)</h2>' + (missed.length ? '<div class="task-list">' + missed.map(function (t) { return F.C.taskRow(t, {time: U.dayName(t.date)}) + '<div class="row end"><button class="btn sm" data-dismiss="' + t.id + '">Skip this task</button></div>'; }).join("") + "</div>" : '<p class="muted">Nothing missed.</p>') + "</div></div>";
    if (dis.length) h += '<div class="card" style="margin-top:.9rem"><h3>Skipped / dropped</h3><ul class="small">' + dis.map(function (t) { return "<li>" + U.esc(t.title) + " " + U.esc(t.followup || "") + "</li>"; }).join("") + "</ul></div>";
    return h;
  }
})();

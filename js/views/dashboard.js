(function () {
  var F = FHQ, U = F.u, E = F.E, P = F.P;
  F.views.dashboard = function (el) {
    var S = F.S, today = U.today(), now = new Date();
    var dls = S.deadlines.slice().sort(function (a, b) { return (U.deadlineDate(a) || 9e15) - (U.deadlineDate(b) || 9e15); });
    var upcoming = dls.filter(function (d) { var dt = U.deadlineDate(d); return !d.done && (!dt || dt > now); });
    var top = P.topTasks(today, 3), todays = P.tasksOn(today).filter(P.isStudy);
    var all = S.tasks.filter(function (t) { return !P.obsolete(t) && P.isStudy(t) && !t.dismissed; }), doneN = all.filter(function (t) { return t.done; }).length;
    var recs = E.recommend(), next = top[0];
    var bySub = P.studiedBySubject(), todayMin = P.studiedOn(today), missed = P.missed();
    var inWindow = today >= F.planWindow.start && today <= F.planWindow.end;

    var hr = now.getHours(), greet = hr < 5 ? "Still up? Rest matters too 🌙" : hr < 12 ? "Good morning! ☀️" : hr < 17 ? "Good afternoon! 🌤️" : hr < 22 ? "Good evening! 🌆" : "Late night? Go easy on yourself 🌙";
    var tDone = todays.filter(function (t) { return t.done; }).length, tAll = todays.length, frac = tAll ? tDone / tAll : 0;
    var streak = 0; for (var sd = today, k = 0; k < 30; k++, sd = U.addDays(sd, -1)) { if (P.studiedOn(sd) >= 25) streak++; else if (sd !== today) break; }
    var cheer = tAll && tDone === tAll ? "Everything planned for today is done — amazing work! 🎉" :
      todayMin >= 180 ? "You’ve put in serious work today. Be proud of that. 💪" :
      todayMin > 0 ? "Great start — " + U.dur(todayMin) + " studied already. Keep the momentum going!" :
      tAll ? "Small steps win finals. Start with one 25-minute session." : "A light day — perfect for a quick flashcard review.";
    var R = 30, C = 2 * Math.PI * R;
    var ring = '<svg class="today-ring" width="84" height="84" viewBox="0 0 84 84" role="img" aria-label="' + tDone + " of " + tAll + ' tasks done today"><circle cx="42" cy="42" r="' + R + '" fill="none" stroke="color-mix(in srgb,var(--accent) 18%,var(--panel))" stroke-width="10"/><circle cx="42" cy="42" r="' + R + '" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (C * frac).toFixed(1) + " " + C.toFixed(1) + '" transform="rotate(-90 42 42)"/><text x="42" y="47" text-anchor="middle" font-size="16" fill="var(--text)">' + tDone + "/" + tAll + "</text></svg>";
    var h = '<div class="page-h"><div class="hello">' + ring + '<div><h1 id="dashClock">' + greet + '</h1><div class="tagline">' + U.esc(cheer) + '</div><div class="cheer"><span class="chip">📅 ' + now.toLocaleDateString(undefined, {weekday: "long", month: "short", day: "numeric"}) + ' · <span class="mono">' + now.toLocaleTimeString([], {hour: "numeric", minute: "2-digit"}) + '</span></span>' + (streak ? '<span class="chip">🔥 ' + streak + "-day streak</span>" : "") + '<span class="chip">⏱️ ' + U.dur(todayMin) + ' today</span><span class="chip">✅ ' + doneN + " / " + all.length + " tasks overall</span></div></div></div>" +
      '<div class="row">' + (next ? '<button class="btn primary" id="startNow">▶ Start: ' + U.esc(next.title.slice(0, 34)) + (next.title.length > 34 ? "…" : "") + "</button>" : '<a class="btn primary" href="#/timer">▶ Start a focus session</a>') + "</div></div>";

    if (missed.length) h += '<div class="notice info"><strong>🧩 ' + missed.length + " task" + (missed.length > 1 ? "s" : "") + " from earlier days still waiting.</strong> No stress — one click spreads them over the coming days (under your 5-hour cap, before each deadline). <a class=\"btn sm primary\" href=\"#/planner?redistribute=1\">Re-plan for me</a></div>";
    var unconf = S.deadlines.filter(function (d) { return !d.confirmed || !d.date; });
    if (unconf.length) h += '<div class="small" style="margin:-.3rem 0 .8rem"><a class="chip" href="#/settings?tab=deadlines">📝 ' + unconf.length + " date" + (unconf.length > 1 ? "s" : "") + " to confirm</a></div>";

    // countdowns
    h += '<div class="grid g4" style="margin-bottom:.9rem">' + upcoming.slice(0, 4).map(function (d) {
      var dt = U.deadlineDate(d);
      return '<div class="card count-card s-' + d.subject + '"><div class="row between"><span class="small muted">' + U.esc(F.subjects[d.subject].short) + (d.confirmed ? "" : ' <span class="warn">· unconfirmed</span>') + '</span><span class="tiny muted">' + (d.date ? U.dayName(d.date) + (d.time ? " " + U.fmt12(d.time) : "") : "") + '</span></div><div style="font-weight:600;margin:.2rem 0">' + U.esc(d.title) + '</div><div class="big" data-cd="' + d.id + '">' + U.countdown(dt) + "</div></div>";
    }).join("") + "</div>";

    var mainH = h; h = '';
    // today's top 3 + schedule
    h += '<div>' + '<div class="row between"><span></span><span class="small muted">' + U.dur(P.load(today)) + " planned · " + U.dur(todayMin) + " studied</span></div>";
    var tl = P.timeline(today);
    h += tl.blocks.length ? '<div class="tl" style="margin-top:.5rem">' + tl.blocks.map(function (b) {
      var label = b.type === "task" ? F.ui.badge(b.task.subject) + " " + U.esc(b.task.title) + (b.task.done ? " ✓" : "") : U.esc(b.title);
      return '<div class="tl-row"><span class="tl-time">' + U.fmt12(U.fromMin(b.s)) + '</span><div class="tl-b ' + b.type + (b.task ? " s-" + b.task.subject : "") + '" style="padding:.3rem .55rem;font-size:.88rem">' + label + ' <span class="tiny muted">' + U.fromMin(b.s) + "–" + U.fromMin(b.e) + "</span></div></div>";
    }).join("") + "</div>" : '<p class="muted small">Nothing scheduled.</p>';
    h += "</div>";

    var schedH = h; h = '';
    // recommendation
    h += '<div class="card"><div class="card-h"><h2>Recommended next</h2></div>' + (recs.length ? recs.slice(0, 5).map(function (r, i) {
      return '<a class="sr-item" style="border-radius:8px;' + (i ? "" : "background:var(--panel2)") + '" href="' + r.link + '"><div class="row">' + F.ui.badge(r.subject) + "<strong>" + U.esc(r.title) + '</strong></div><div class="small muted">' + U.esc(r.why) + "</div></a>";
    }).join("") : '<p class="muted">No recommendations yet.</p>') + "</div>";
    var recH = h; h = '';

    // readiness + progress
    h += '<div class="grid g3"><div class="card span2"><div class="card-h"><h2>Preparation level</h2><a class="small" href="#/analytics">How it’s calculated →</a></div><div class="grid g3">';
    ["stats", "prog", "phil"].forEach(function (sub) {
      var r = E.readiness(sub), ts = E.topicStats(sub), attn = Object.keys(ts).map(function (k) { return ts[k]; }).filter(function (o) { return o.level === "relearn" || o.level === "targeted"; });
      h += '<div class="card flat s-' + sub + '"><div class="row between"><strong>' + F.subjects[sub].name + "</strong>" + F.ui.badge(sub) + '</div><div class="kpi" style="font-size:1.25rem">' + (r.score == null ? '<span class="muted">Not assessed yet</span>' : Math.round(r.score * 100) + "%") + "</div>" +
        (r.score == null ? '<div class="small muted">' + r.n + "/" + r.need + " answers needed</div>" + F.ui.bar(r.n / r.need) : F.ui.bar(r.score, r.score >= 0.85 ? "good" : r.score >= 0.65 ? "warn" : "bad") + (r.provisional ? '<div class="tiny muted">provisional: no full simulation yet</div>' : "")) +
        (attn.length ? '<div class="small" style="margin-top:.35rem"><strong>Needs attention:</strong> ' + attn.slice(0, 3).map(function (o) { return '<span class="lv-' + o.level + '">' + U.esc(E.topicName(sub, o.topic)) + "</span>"; }).join(", ") + "</div>" : "") + "</div>";
    });
    var pj = S.project.tasks, pjDone = pj.filter(function (t) { return t.done; }).length;
    var pChecks = Object.keys(S.paper.checks).filter(function (k) { return S.paper.checks[k]; }).length;
    h += '<div class="card flat s-project"><strong>Project</strong><div class="small muted">' + pjDone + "/" + pj.length + " tasks · " + (S.project.bugs.filter(function (b) { return !b.fixed; }).length) + " open bugs</div>" + F.ui.bar(pjDone / pj.length) + '<div class="tiny muted">Progress, not readiness</div></div>';
    h += '<div class="card flat s-paper"><strong>Paper</strong><div class="small muted">' + U.words(S.paper.draft) + " words drafted" + (S.paper.submitted ? " · submitted ✓" : "") + "</div>" + F.ui.bar(S.paper.submitted ? 1 : Math.min(1, pChecks / 20)) + "</div>";
    h += '<div class="card flat s-bus"><strong>Business</strong><div class="small muted">' + S.business.rehearsals.length + " rehearsal" + (S.business.rehearsals.length === 1 ? "" : "s") + " logged (target 4)</div>" + F.ui.bar(S.business.rehearsals.length / 4) + "</div>";
    h += '</div><p class="tiny muted">Readiness uses practice accuracy, topic coverage, latest full simulation and unresolved mistakes — never study time.</p></div>';

    h += '<div class="card"><h2>Overall progress</h2><div class="kpi">' + doneN + " / " + all.length + '</div><div class="small muted">plan tasks completed</div>' + F.ui.bar(all.length ? doneN / all.length : 0, "good") +
      '<div class="sep"></div><h3>Study time</h3><div class="small">Today: <strong>' + U.dur(todayMin) + "</strong></div>" +
      Object.keys(F.subjects).filter(function (k) { return bySub[k]; }).map(function (k) { return '<div class="row between small"><span>' + F.ui.badge(k) + " " + F.subjects[k].name + "</span><span>" + U.dur(bySub[k]) + "</span></div>"; }).join("") +
      (Object.keys(bySub).length ? "" : '<div class="small muted">No sessions logged yet. Start the timer from any task.</div>') +
      '<div class="sep"></div><h3>Upcoming</h3>' + upcoming.map(function (d) { return '<div class="row between small"><span>' + F.ui.badge(d.subject) + " " + U.esc(d.title) + '</span><span class="muted" data-cd="' + d.id + '">' + U.countdown(U.deadlineDate(d)) + "</span></div>"; }).join("") + "</div>";
    h += "</div>";

    var readyH = h; h = mainH;
    h += '<div class="card"><div class="card-h"><h2>✨ Today’s focus</h2><a href="#/planner?view=day" class="small">Full plan →</a></div>' +
      (top.length ? '<div class="task-list">' + top.map(function (t) { return F.C.taskRow(t); }).join("") + "</div>" : '<p class="muted">' + (todays.length ? "All of today’s study tasks are done. 🎉" : "Nothing planned today — a quick flashcard round is a great idea.") + "</p>") + "</div>";
    h += '<div class="section-t">Quick start</div>' + F.ui.tiles([
      {ico: "🎯", title: "Practice exam", sub: "Stats, Programming or Philosophy", href: "#/exams"},
      {ico: "🃏", title: "Flashcards", sub: "A few minutes of review", href: "#/flashcards"},
      {ico: "🔁", title: "Fix my mistakes", sub: (E.unresolved("stats").length + E.unresolved("prog").length + E.unresolved("phil").length) + " waiting", href: "#/mistakes"},
      {ico: "⏳", title: "Focus timer", sub: "25 minutes, then a break", href: "#/timer"}]);
    h += F.ui.more("🗓️ Today’s full schedule", schedH) + F.ui.more("💡 More suggestions", recH) + F.ui.more("📈 How ready am I? (progress & study time)", readyH);
    el.innerHTML = h;
    F.C.wireTasks(el);
    var sn = el.querySelector("#startNow"); if (sn) sn.onclick = function () { F.C.taskModal(next); };
    var iv = setInterval(function () {
      var n = new Date(), c = el.querySelector(".cheer .mono"); if (c) c.textContent = n.toLocaleTimeString([], {hour: "numeric", minute: "2-digit"});
      el.querySelectorAll("[data-cd]").forEach(function (x) { var d = F.P.deadline(x.getAttribute("data-cd")); if (d) x.textContent = U.countdown(U.deadlineDate(d)); });
    }, 15000);
    F.cleanup = function () { clearInterval(iv); };
  };
})();

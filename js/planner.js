/* Planner engine (timeline packing, obsolete prep, realistic redistribution) and the timestamp-based timer. */
(function () {
  var F = FHQ, U = F.u;
  var P = F.P = {};
  var BUFFER = 15; // walking/transport buffer around classes, work and exams

  P.deadline = function (id) { return F.S.deadlines.filter(function (d) { return d.id === id; })[0] || null; };
  P.isStudy = function (t) { return t.kind !== "event"; };
  // Prep for an exam/deadline that already happened (or is marked done) is obsolete.
  P.obsolete = function (t) {
    if (t.done || !t.exam) return false;
    var d = P.deadline(t.exam); if (!d) return false;
    if (d.done) return true;
    var when = U.deadlineDate(d); if (!when) return false;
    return t.date > d.date || (t.date === d.date && t.start && U.toMin(t.start) >= U.toMin(d.time || "23:59"));
  };
  P.tasksOn = function (date, includeObsolete) {
    return F.S.tasks.filter(function (t) { return t.date === date && (includeObsolete || !P.obsolete(t)); })
      .sort(function (a, b) { return (a.start ? U.toMin(a.start) : 9999) - (b.start ? U.toMin(b.start) : 9999) || a.priority - b.priority; });
  };
  P.load = function (date) { return P.tasksOn(date).filter(P.isStudy).reduce(function (s, t) { return s + (+t.dur || 0); }, 0); };
  P.capacity = function (date) { return Math.max(0, (F.S.settings.dailyCap || 300) - P.load(date)); };
  P.missed = function () { var t = U.today(); return F.S.tasks.filter(function (x) { return x.date && x.date < t && !x.done && !x.dismissed && !P.obsolete(x); }); };
  P.backlog = function () { return F.S.tasks.filter(function (x) { return !x.date && !x.done && !x.dismissed; }); };
  P.blockLen = function (t) { var d = +t.dur || 0; return t.timed || !P.isStudy(t) ? d : d + Math.max(0, Math.ceil(d / 50) - 1) * 10; };

  /* Build a day timeline: fixed commitments (+ travel buffers), protected time, then pack tasks into gaps. */
  P.timeline = function (date) {
    var S = F.S, blocks = [], busy = [];
    S.commitments.filter(function (c) { return c.date === date; }).forEach(function (c) {
      var s = U.toMin(c.start), e = U.toMin(c.end);
      blocks.push({type: "commit", sub: c.type, title: c.title, s: s, e: e});
      busy.push([s - (c.type === "meeting" || c.type === "other" ? 5 : BUFFER), e + (c.type === "meeting" || c.type === "other" ? 5 : BUFFER)]);
    });
    S.protected.forEach(function (p) {
      var s = U.toMin(p.start), e = U.toMin(p.end), len = e - s;
      if (p.flex) { // slide a meal after any overlapping commitment
        for (var k = 0; k < 6; k++) { var hit = busy.filter(function (b) { return b[0] < s + len && b[1] > s; })[0]; if (!hit) break; s = hit[1]; }
        e = s + len;
      }
      blocks.push({type: "protected", title: p.title, s: s, e: e}); busy.push([s, e]);
    });
    var tasks = P.tasksOn(date), dayS = U.toMin(S.settings.dayStart || "08:00"), dayE = U.toMin(S.settings.dayEnd || "22:00");
    tasks.filter(function (t) { return t.start; }).forEach(function (t) {
      var s = U.toMin(t.start), e = s + P.blockLen(t);
      if (t.kind === "event" && busy.some(function (b) { return b[0] <= s && b[1] >= e - 5; })) { /* already a commitment */ }
      blocks.push({type: "task", task: t, s: s, e: e}); busy.push([s, e + (t.timed ? 15 : 10)]); dayS = Math.min(dayS, s);
    });
    busy.sort(function (a, b) { return a[0] - b[0]; });
    var unplaced = [];
    tasks.filter(function (t) { return !t.start; }).sort(function (a, b) { return a.priority - b.priority || b.dur - a.dur; }).forEach(function (t) {
      var len = P.blockLen(t), s = dayS, placed = false;
      while (s + len <= dayE) {
        var clash = busy.filter(function (b) { return b[0] < s + len && b[1] > s; });
        if (!clash.length) { placed = true; break; }
        s = Math.max.apply(null, clash.map(function (b) { return b[1]; }));
      }
      if (placed) { blocks.push({type: "task", task: t, s: s, e: s + len, auto: true}); busy.push([s, s + len + 10]); busy.sort(function (a, b) { return a[0] - b[0]; }); }
      else unplaced.push(t);
    });
    blocks.sort(function (a, b) { return a.s - b.s; });
    return {blocks: blocks, unplaced: unplaced, load: P.load(date), cap: S.settings.dailyCap};
  };

  /* Redistribute missed work across remaining days with the most spare capacity before its deadline. */
  P.redistribute = function () {
    var S = F.S, today = U.today(), moved = [], dropped = [], condensed = [], backlog = [];
    var end = F.planWindow.end > today ? F.planWindow.end : U.addDays(today, 7);
    P.missed().sort(function (a, b) { return a.priority - b.priority; }).forEach(function (t) {
      var d = t.exam ? P.deadline(t.exam) : null, last = end;
      if (d && d.date) last = d.kind === "exam" ? U.addDays(d.date, -1) : d.date;
      if (/exam day/i.test(t.title)) last = d && d.date ? d.date : last;
      if (last < today) { t.dismissed = true; t.followup = (t.followup ? t.followup + " " : "") + "[Dropped: its exam/deadline has passed]"; dropped.push(t); return; }
      var days = []; for (var x = today; x <= last; x = U.addDays(x, 1)) if (!(d && d.kind === "exam" && x === d.date && !/exam day/i.test(t.title))) days.push(x);
      var nowMin = new Date().getHours() * 60 + new Date().getMinutes();
      if (days[0] === today && U.toMin(S.settings.dayEnd || "22:00") - nowMin < (+t.dur || 0) + 10) days.shift(); // not enough of today left
      days.sort(function (a, b) { return P.capacity(b) - P.capacity(a) || (a < b ? -1 : 1); });
      // earliest day that fits the whole task; otherwise the day with the most room (may condense)
      var best = days.slice().sort(function (a, b) { return a < b ? -1 : 1; }).filter(function (x) { return P.capacity(x) >= t.dur; })[0] || days[0];
      var from = t.date;
      if (best && P.capacity(best) >= t.dur) { t.movedFrom = from; t.date = best; t.start = ""; moved.push(t); }
      else if (best && P.capacity(best) >= 25) { t.movedFrom = from; t.origDur = t.origDur || t.dur; t.dur = P.capacity(best); t.date = best; t.start = ""; t.title = t.title.replace(/^\(condensed\) /, ""); t.title = "(condensed) " + t.title; condensed.push(t); }
      else { t.movedFrom = from; t.date = ""; backlog.push(t); }
    });
    F.store.save();
    return {moved: moved, dropped: dropped, condensed: condensed, backlog: backlog};
  };

  P.topTasks = function (date, n) {
    return P.tasksOn(date).filter(function (t) { return !t.done && P.isStudy(t); }).sort(function (a, b) {
      var da = a.exam && P.deadline(a.exam) && P.deadline(a.exam).date ? U.daysBetween(date, P.deadline(a.exam).date) : 99;
      var db = b.exam && P.deadline(b.exam) && P.deadline(b.exam).date ? U.daysBetween(date, P.deadline(b.exam).date) : 99;
      return a.priority - b.priority || da - db;
    }).slice(0, n || 3);
  };
  P.studiedOn = function (date, sub) { return F.S.sessions.filter(function (s) { return U.ymd(new Date(s.end)) === date && (!sub || s.subject === sub); }).reduce(function (a, s) { return a + s.minutes; }, 0); };
  P.studiedBySubject = function () { var o = {}; F.S.sessions.forEach(function (s) { o[s.subject] = (o[s.subject] || 0) + s.minutes; }); return o; };

  /* ---------- Timer (timestamps, survives tab switches & refresh) ---------- */
  var T = F.T = {};
  T.state = function () { return F.S.timer; };
  T.remaining = function () { var t = F.S.timer; if (!t) return 0; return t.running ? Math.max(0, t.endAt - Date.now()) : t.remainingMs; };
  T.start = function (min, subject, taskId, phase) {
    var ms = Math.round(min * 60000);
    F.S.timer = {phase: phase || "focus", plannedMs: ms, remainingMs: ms, endAt: Date.now() + ms, running: true, subject: subject || "general", taskId: taskId || "", startedAt: Date.now(), focusCount: (F.S.timer && F.S.timer.focusCount) || 0};
    F.store.save(); T.emit();
  };
  T.pause = function () { var t = F.S.timer; if (!t || !t.running) return; t.remainingMs = Math.max(0, t.endAt - Date.now()); t.running = false; F.store.save(); T.emit(); };
  T.resume = function () { var t = F.S.timer; if (!t || t.running) return; t.endAt = Date.now() + t.remainingMs; t.running = true; F.store.save(); T.emit(); };
  T.reset = function () { F.S.timer = null; F.store.save(); T.emit(); };
  T.log = function (minutes, t) {
    if (minutes < 1) return;
    var sid = "ses-" + (t.startedAt || Date.now()).toString(36); // the same timer finishing on two devices is one session
    if (F.S.sessions.some(function (s) { return s.id === sid; })) return;
    F.S.sessions.push({id: sid, subject: t.subject, taskId: t.taskId, start: t.startedAt, end: Date.now(), minutes: Math.round(minutes)});
    if (t.taskId) { var task = F.S.tasks.filter(function (x) { return x.id === t.taskId; })[0]; if (task) task.actual = (task.actual || 0) + Math.round(minutes); }
  };
  T.stopAndLog = function () { var t = F.S.timer; if (!t) return; if (t.phase === "focus") T.log((t.plannedMs - T.remaining()) / 60000, t); F.S.timer = null; F.store.save(); T.emit(); F.ui.toast("Session saved"); };
  T.beep = function () {
    if (!F.S.settings.sound) return;
    try { var A = window.AudioContext || window.webkitAudioContext, ctx = new A(); [0, 0.25, 0.5].forEach(function (d) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(0.15, ctx.currentTime + d); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d + 0.2); o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.22); }); } catch (e) {}
  };
  T.tick = function () {
    var t = F.S.timer; if (!t || !t.running) return;
    if (Date.now() >= t.endAt) {
      t.running = false; t.remainingMs = 0;
      if (t.phase === "focus") { T.log(t.plannedMs / 60000, t); t.focusCount = (t.focusCount || 0) + 1; F.celebrate("Focus session complete! " + Math.round(t.plannedMs / 60000) + " min of " + F.subjects[t.subject].name + " logged. Enjoy your break ☕"); }
      else F.ui.toast("Break over — ready for the next session?", "good");
      t.done = true; F.store.save(); T.beep();
      try { if (window.Notification && Notification.permission === "granted") new Notification("Finals HQ", {body: t.phase === "focus" ? "Focus session complete." : "Break is over."}); } catch (e) {}
      T.emit();
    }
  };
  T.listeners = [];
  T.emit = function () { T.listeners.forEach(function (f) { try { f(); } catch (e) {} }); };
  T.fmt = function (ms) { var s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ":" + U.pad(m) : m) + ":" + U.pad(ss); };
})();

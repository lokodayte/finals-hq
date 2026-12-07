/* Mistake notebook, flashcards, focus timer. */
(function () {
  var F = FHQ, U = F.u, E = F.E;

  /* ---------- mistakes ---------- */
  F.views.mistakes = function (el, q) {
    var sub = q.subject || "", onlyDue = !!q.due, status = q.status || "open";
    var all = Object.keys(F.S.mistakes).map(function (k) { return F.S.mistakes[k]; }).filter(function (m) { return E.Q[m.qid]; });
    var list = all.filter(function (m) { return (!sub || m.subject === sub) && (status === "all" || (status === "open" ? !m.mastered : m.mastered)); });
    var dueIds = E.mistakesDue(sub).map(function (m) { return m.qid; });
    if (onlyDue) list = list.filter(function (m) { return dueIds.indexOf(m.qid) >= 0; });
    list.sort(function (a, b) { return (dueIds.indexOf(b.qid) >= 0) - (dueIds.indexOf(a.qid) >= 0) || b.count - a.count || b.last - a.last; });
    var h = '<div class="page-h"><div><h1>Mistake notebook</h1><div class="muted small">Every incorrect answer lands here automatically. Reviews are scheduled ≈1, 3 and 7 days later (compressed when the exam is sooner). A mistake is “mastered” after correct answers on two later days.</div></div>' +
      '<div class="row"><select id="mSub"><option value="">All subjects</option>' + [["stats", "Statistics"], ["prog", "Programming"], ["phil", "Philosophy"]].map(function (x) { return '<option value="' + x[0] + '"' + (sub === x[0] ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + '</select><select id="mSt"><option value="open"' + (status === "open" ? " selected" : "") + '>Open</option><option value="mastered"' + (status === "mastered" ? " selected" : "") + '>Mastered</option><option value="all"' + (status === "all" ? " selected" : "") + '>All</option></select><label class="chk small"><input type="checkbox" id="mDue"' + (onlyDue ? " checked" : "") + "> due today (" + dueIds.length + ')</label><a class="btn primary" href="#/exams?start=weak&subject=' + (sub || "stats") + '">Retry as a set</a></div></div>';
    if (!list.length) h += '<div class="card"><p class="muted">' + (all.length ? "Nothing matches this filter." : "No mistakes yet. They appear here as you practise.") + "</p></div>";
    h += list.map(function (m) {
      var q = E.Q[m.qid], due = dueIds.indexOf(m.qid) >= 0, next = (m.reviews || []).filter(function (r) { return !r.done; })[0];
      var corr = q.parts.map(function (p) { return p.type === "written" || p.type === "code" ? "(see model answer)" : E.correctText(p); }).join(" | ");
      return '<div class="card" style="margin-bottom:.6rem"><div class="row between"><div class="row">' + F.ui.badge(m.subject) + '<span class="pill">' + U.esc(E.topicName(m.subject, m.topic)) + "</span>" + (due ? '<span class="pill" style="color:var(--bad)">review due</span>' : "") + (m.mastered ? '<span class="pill good">mastered</span>' : "") + (m.count > 1 ? '<span class="pill warn">×' + m.count + "</span>" : "") + '</div><span class="tiny muted">first ' + new Date(m.first).toLocaleDateString() + " · last " + new Date(m.last).toLocaleDateString() + (next ? " · next review " + U.dayName(next.due) : "") + "</span></div>" +
        "<h3 style=\"margin:.4rem 0\">" + U.esc(q.title) + "</h3>" + (q.stem ? '<div class="small">' + U.md(q.stem.length > 400 ? q.stem.slice(0, 400) + "…" : q.stem, {math: q.subject === "stats"}) + "</div>" : "") +
        '<div class="grid g2 small"><div><strong>Your answer:</strong><pre class="code" style="white-space:pre-wrap">' + U.esc(m.myAnswer || "") + '</pre></div><div><strong>Correct:</strong><pre class="code" style="white-space:pre-wrap">' + U.esc(corr) + "</pre></div></div>" +
        '<details><summary class="small">Full explanation</summary>' + U.md(q.solution, {math: q.subject === "stats"}) + "</details>" +
        '<div class="row" style="margin-top:.5rem"><a class="btn sm primary" href="#/exams?start=one&q=' + q.id + '">Retry (no solution shown first)</a><a class="btn sm" href="#/exams?start=learn&subject=' + m.subject + "&topic=" + m.topic + '">Related questions</a>' + (m.mastered ? "" : '<button class="btn sm" data-mm="' + m.qid + '">Mark mastered</button>') + "</div></div>";
    }).join("");
    el.innerHTML = h;
    function nav() { var p = []; var s = el.querySelector("#mSub").value; if (s) p.push("subject=" + s); var st = el.querySelector("#mSt").value; if (st !== "open") p.push("status=" + st); if (el.querySelector("#mDue").checked) p.push("due=1"); F.go("#/mistakes" + (p.length ? "?" + p.join("&") : "")); }
    el.querySelector("#mSub").onchange = nav; el.querySelector("#mSt").onchange = nav; el.querySelector("#mDue").onchange = nav;
    el.querySelectorAll("[data-mm]").forEach(function (b) { b.onclick = function () { var m = F.S.mistakes[b.getAttribute("data-mm")]; m.mastered = true; m.masteredAt = Date.now(); m.manual = true; F.store.save(); F.render(); }; });
  };

  /* ---------- flashcards ---------- */
  var fcState = {queue: [], i: 0, flipped: false};
  F.views.flashcards = function (el, q) {
    var sub = q.subject || "", topic = q.topic || "", mode = q.mode || "due";
    var info = E.dueCards(sub), all = info.all.filter(function (c) { return !topic || c.topic === topic; });
    var due = info.due.filter(function (c) { return !topic || c.topic === topic; }), fresh = info.fresh.filter(function (c) { return !topic || c.topic === topic; });
    var mastered = all.filter(function (c) { return E.cardMastered(c.id); }).length;
    var queue = mode === "due" ? due.concat(fresh) : mode === "random" ? U.shuffle(all) : all;
    if (mode === "random" || q.shuffle) queue = U.shuffle(queue);
    fcState = {queue: queue, i: 0, flipped: false};
    var h = '<div class="page-h"><div><h1>Flashcards</h1><div class="muted small">' + all.length + " cards · " + due.length + " due · " + fresh.length + " new today · " + mastered + ' mastered (interval ≥ 3 days)</div></div><div class="row"><select id="fSub"><option value="">All subjects</option>' + [["stats", "Statistics"], ["prog", "Programming"], ["phil", "Philosophy"], ["bus", "Business"]].map(function (x) { return '<option value="' + x[0] + '"' + (sub === x[0] ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + '</select><select id="fMode"><option value="due"' + (mode === "due" ? " selected" : "") + '>Daily review queue</option><option value="random"' + (mode === "random" ? " selected" : "") + '>All cards, random</option><option value="all"' + (mode === "all" ? " selected" : "") + '>All cards, in order</option></select><button class="btn" id="fAdd">+ Custom card</button></div></div>';
    h += '<div style="max-width:640px;margin:0 auto">' + F.ui.bar(all.length ? mastered / all.length : 0, "good") + '<div class="row between tiny muted" style="margin:.3rem 0 .8rem"><span id="fPos"></span><span>Space = flip · 1 Again · 2 Hard · 3 Good · 4 Easy</span></div></div><div id="fcHost"></div>';
    el.innerHTML = h;
    function nav() { var p = []; var s = el.querySelector("#fSub").value; if (s) p.push("subject=" + s); var m = el.querySelector("#fMode").value; if (m !== "due") p.push("mode=" + m); F.go("#/flashcards" + (p.length ? "?" + p.join("&") : "")); }
    el.querySelector("#fSub").onchange = nav; el.querySelector("#fMode").onchange = nav;
    el.querySelector("#fAdd").onclick = function () {
      var m = F.ui.modal("Custom flashcard", '<label class="f">Subject</label><select id="cS"><option value="stats">Statistics</option><option value="prog">Programming</option><option value="phil">Philosophy</option><option value="bus">Business</option></select><label class="f">Front</label><textarea id="cF" rows="3"></textarea><label class="f">Back</label><textarea id="cB" rows="4"></textarea><div class="row end"><button class="btn primary" id="cSave">Save</button></div>');
      m.el.querySelector("#cSave").onclick = function () { var f = m.el.querySelector("#cF").value.trim(), b = m.el.querySelector("#cB").value.trim(); if (!f || !b) return; F.S.customCards.push({id: U.uid("cc"), subject: m.el.querySelector("#cS").value, front: f, back: b}); F.store.save(); m.close(); F.render(); };
    };
    var host = el.querySelector("#fcHost");
    function show() {
      var c = fcState.queue[fcState.i];
      el.querySelector("#fPos").textContent = fcState.queue.length ? "Card " + Math.min(fcState.i + 1, fcState.queue.length) + " of " + fcState.queue.length : "";
      if (!c) { if (fcState.queue.length && !fcState.cheered) { fcState.cheered = true; setTimeout(function () { F.celebrate("Flashcard session complete! 🃏"); }, 200); } host.innerHTML = '<div class="card" style="max-width:640px;margin:0 auto;text-align:center"><h2>' + (fcState.queue.length ? "Session complete 🎉" : "Nothing due right now") + '</h2><p class="muted">Come back later, or study all cards in random order.</p><a class="btn" href="#/flashcards?mode=random' + (sub ? "&subject=" + sub : "") + '">Random practice</a></div>'; return; }
      var st = E.cardState(c.id);
      host.innerHTML = '<div class="fc-wrap"><div class="fc' + (fcState.flipped ? " flip" : "") + '" id="fc" tabindex="0" role="button" aria-label="Flip card"><div class="fc-face front">' + F.ui.badge(c.subject) + '<div style="margin-top:.6rem">' + U.esc(c.front) + '</div><div class="tiny muted" style="margin-top:.8rem">' + (st ? "seen " + st.reps + "× · interval " + (st.ivl < 1 ? "<1" : Math.round(st.ivl)) + " d" : "new") + '</div></div><div class="fc-face back' + (c.code ? " code" : "") + '">' + U.esc(c.back) + '</div></div></div><div class="rate">' + [["again", "Again", "<10 min"], ["hard", "Hard", ""], ["good", "Good", ""], ["easy", "Easy", ""]].map(function (r, k) { return '<button class="btn" data-r="' + r[0] + '" ' + (fcState.flipped ? "" : "disabled") + ">" + (k + 1) + " · " + r[1] + "</button>"; }).join("") + '</div><p class="tiny muted" style="text-align:center">' + F.ui.src(c.src === "custom" ? "supp" : c.src) + "</p>";
      host.querySelector("#fc").onclick = flip;
      host.querySelectorAll("[data-r]").forEach(function (b) { b.onclick = function () { rate(b.getAttribute("data-r")); }; });
    }
    function flip() { fcState.flipped = !fcState.flipped; show(); }
    function rate(r) { var c = fcState.queue[fcState.i]; if (!c || !fcState.flipped) return; E.rateCard(c, r); if (r === "again" && mode === "due") fcState.queue.push(c); fcState.i++; fcState.flipped = false; show(); }
    function key(e) { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; if (e.key === " ") { e.preventDefault(); flip(); } var m = {"1": "again", "2": "hard", "3": "good", "4": "easy"}[e.key]; if (m) rate(m); }
    document.addEventListener("keydown", key); F.cleanup = function () { document.removeEventListener("keydown", key); };
    show();
  };

  /* ---------- focus timer ---------- */
  F.views.timer = function (el, q) {
    var S = F.S;
    function draw() {
      var t = S.timer, rem = F.T.remaining(), today = U.today();
      var task = t && t.taskId ? S.tasks.filter(function (x) { return x.id === t.taskId; })[0] : null;
      var sessions = S.sessions.slice().reverse().slice(0, 12);
      var todaysTasks = F.P.tasksOn(today).filter(function (x) { return !x.done && F.P.isStudy(x); });
      var h = '<div class="page-h"><div><h1>Focus timer</h1><div class="muted small">Timestamp-based: stays accurate if you switch tabs, sleep the laptop or refresh. Completed focus time is logged to the chosen subject (and task).</div></div></div>';
      h += '<div class="grid g3"><div class="card span2" style="text-align:center">' +
        (t ? '<div class="pill">' + (t.phase === "focus" ? "Focus" : t.phase === "short" ? "Short break" : "Long break") + " · " + U.esc(F.subjects[t.subject].name) + "</div>" + (task ? '<div style="margin-top:.4rem"><strong>' + U.esc(task.title) + "</strong></div>" : "") : '<div class="pill">Ready</div>') +
        '<div class="big-timer" id="bigT">' + F.T.fmt(t ? rem : 50 * 60000) + "</div>" + (t ? F.ui.bar(1 - rem / t.plannedMs) : "") +
        '<div class="row" style="justify-content:center;margin-top:.8rem">' + (t ? (t.running ? '<button class="btn primary" id="tPause">Pause</button>' : t.done ? "" : '<button class="btn primary" id="tResume">Resume</button>') + (t.phase === "focus" && !t.done ? '<button class="btn" id="tStop">Stop & log time</button>' : "") + '<button class="btn" id="tReset">Reset</button>' + (t.done && t.phase === "focus" ? '<button class="btn primary" id="tBreak">Start ' + ((t.focusCount || 0) % 4 === 0 ? "long (15)" : "short (10)") + " break</button>" : "") + (t.done && t.phase !== "focus" ? '<button class="btn primary" id="tAgain">Next focus session</button>' : "") : "") + '<button class="btn" id="tFull">⛶ Focus mode</button></div>' +
        (t && task && task.link ? '<p style="margin-top:.6rem"><a href="' + U.esc(task.link) + '">Open this task’s material →</a></p>' : "") + "</div>" +
        '<div class="card"><h3>Start a session</h3><label class="f">Subject</label><select id="tSub">' + Object.keys(F.subjects).map(function (k) { return '<option value="' + k + '"' + (t && t.subject === k ? " selected" : "") + ">" + F.subjects[k].name + "</option>"; }).join("") + '</select><label class="f">Task (optional)</label><select id="tTask"><option value="">—</option>' + todaysTasks.map(function (x) { return '<option value="' + x.id + '">' + U.esc(x.title.slice(0, 60)) + "</option>"; }).join("") + '</select><div class="row" style="margin-top:.6rem">' + [[25, "Pomodoro 25"], [50, "Study 50"], [90, "Deep work 90"]].map(function (p) { return '<button class="btn" data-min="' + p[0] + '">' + p[1] + "</button>"; }).join("") + '</div><div class="row" style="margin-top:.4rem"><input type="number" id="tCustom" min="1" max="240" placeholder="min" style="width:5rem"><button class="btn" id="tCus">Custom</button></div><div class="row" style="margin-top:.4rem"><button class="btn sm" data-brk="5">Break 5</button><button class="btn sm" data-brk="10">Break 10</button><button class="btn sm" data-brk="15">Long break 15</button></div><label class="chk small" style="margin-top:.5rem"><input type="checkbox" id="tSound"' + (S.settings.sound ? " checked" : "") + "> completion sound</label>" + (window.Notification && Notification.permission === "default" ? '<button class="btn sm" id="tNotif">Enable notifications</button>' : "") + "</div></div>";
      h += '<div class="grid g2" style="margin-top:.9rem"><div class="card"><h3>Session history</h3>' + (sessions.length ? '<table class="tbl"><thead><tr><th>When</th><th>Subject</th><th>Minutes</th></tr></thead><tbody>' + sessions.map(function (x) { return "<tr><td>" + new Date(x.end).toLocaleString([], {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}) + "</td><td>" + F.ui.badge(x.subject) + "</td><td>" + x.minutes + "</td></tr>"; }).join("") + "</tbody></table>" : '<p class="muted small">No sessions yet.</p>') + '</div><div class="card"><h3>Log time manually</h3><p class="small muted">Studied away from the app? Add it here.</p><div class="row"><select id="mlSub">' + Object.keys(F.subjects).map(function (k) { return '<option value="' + k + '">' + F.subjects[k].name + "</option>"; }).join("") + '</select><input type="number" id="mlMin" placeholder="minutes" style="width:6rem"><button class="btn" id="mlAdd">Add</button></div></div></div>';
      el.innerHTML = h; wire();
    }
    function wire() {
      var $ = function (id) { return el.querySelector("#" + id); };
      el.querySelectorAll("[data-min]").forEach(function (b) { b.onclick = function () { F.T.start(+b.getAttribute("data-min"), $("tSub").value, $("tTask").value, "focus"); draw(); }; });
      el.querySelectorAll("[data-brk]").forEach(function (b) { b.onclick = function () { F.T.start(+b.getAttribute("data-brk"), $("tSub").value, "", +b.getAttribute("data-brk") >= 15 ? "long" : "short"); draw(); }; });
      $("tCus").onclick = function () { var m = +$("tCustom").value; if (m > 0) { F.T.start(m, $("tSub").value, $("tTask").value, "focus"); draw(); } };
      $("tTask").onchange = function () { var t = F.S.tasks.filter(function (x) { return x.id === $("tTask").value; })[0]; if (t) $("tSub").value = t.subject; };
      $("tSound").onchange = function () { F.S.settings.sound = this.checked; F.store.save(); };
      var nb = $("tNotif"); if (nb) nb.onclick = function () { Notification.requestPermission().then(draw); };
      var m = {tPause: F.T.pause, tResume: F.T.resume, tReset: function () { F.ui.confirm("Reset without logging this session?", function () { F.T.reset(); draw(); }); }, tStop: F.T.stopAndLog,
        tBreak: function () { var t = F.S.timer; F.T.start((t.focusCount || 0) % 4 === 0 ? 15 : 10, t.subject, "", (t.focusCount || 0) % 4 === 0 ? "long" : "short"); }, tAgain: function () { var t = F.S.timer; F.T.start(50, t.subject, t.taskId, "focus"); }};
      Object.keys(m).forEach(function (k) { var b = $(k); if (b) b.onclick = function () { m[k](); if (k !== "tReset") draw(); }; });
      $("tFull").onclick = focusMode;
      $("mlAdd").onclick = function () { var mm = +$("mlMin").value; if (!(mm > 0)) return; F.S.sessions.push({id: U.uid("ses"), subject: $("mlSub").value, start: Date.now() - mm * 60000, end: Date.now(), minutes: Math.round(mm), manual: true}); F.store.save(); F.ui.toast("Logged " + mm + " min"); draw(); };
    }
    function focusMode() {
      var t = F.S.timer, task = t && t.taskId ? F.S.tasks.filter(function (x) { return x.id === t.taskId; })[0] : null;
      var ov = document.createElement("div"); ov.className = "focus-overlay";
      ov.innerHTML = '<div class="pill">' + (t ? U.esc(F.subjects[t.subject].name) : "Focus") + '</div><div style="font-size:1.2rem;font-weight:600">' + U.esc(task ? task.title : "Stay on one thing.") + '</div>' + (task && task.objective ? '<div class="muted">' + U.esc(task.objective) + "</div>" : "") + '<div class="big-timer" id="ovT"></div>' + (task && task.steps && task.steps.length ? '<ol style="text-align:left;max-width:520px">' + task.steps.map(function (s) { return "<li>" + U.esc(s) + "</li>"; }).join("") + "</ol>" : "") + '<div class="row">' + (task && task.link ? '<button class="btn primary" id="ovGo">Open material</button>' : "") + '<button class="btn" id="ovP">Pause / resume</button><button class="btn" id="ovX">Exit focus mode (Esc)</button></div>';
      document.body.appendChild(ov);
      try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); } catch (e) {}
      function upd() { var x = ov.querySelector("#ovT"); if (x) x.textContent = F.T.fmt(F.S.timer ? F.T.remaining() : 0); }
      var iv = setInterval(upd, 250); upd();
      function close() { clearInterval(iv); ov.remove(); document.removeEventListener("keydown", esc); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} draw(); }
      function esc(e) { if (e.key === "Escape") close(); }
      document.addEventListener("keydown", esc);
      ov.querySelector("#ovX").onclick = close;
      ov.querySelector("#ovP").onclick = function () { var tt = F.S.timer; if (!tt) return; if (tt.running) F.T.pause(); else F.T.resume(); };
      var g = ov.querySelector("#ovGo"); if (g) g.onclick = function () { close(); F.go(task.link); };
    }
    var iv = setInterval(function () { var b = el.querySelector("#bigT"); if (b && F.S.timer) b.textContent = F.T.fmt(F.T.remaining()); }, 250);
    var lis = function () { if (F.route.name === "timer") draw(); };
    F.T.listeners.push(lis);
    F.cleanup = function () { clearInterval(iv); F.T.listeners = F.T.listeners.filter(function (f) { return f !== lis; }); };
    draw();
  };
})();

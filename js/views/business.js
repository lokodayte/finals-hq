(function () {
  var F = FHQ, U = F.u, B = F.business;
  var TABS = [["start", "Start here"], ["rehearse", "Rehearse"], ["slides", "Slides & script"], ["qa", "Q&A"], ["check", "Checklist"], ["notes", "Notes"]];
  F.views.business = function (el, q) {
    var S = F.S.business, d = F.P.deadline("bus-pres"), tab = q.tab || "start";
    var words = B.slides.reduce(function (s, x) { return s + U.words(x.script.replace(/\[[^\]]*\]/g, "")); }, 0), wpm = F.S.settings.wpm || B.wpm;
    el.innerHTML = '<div class="page-h"><div><h1>' + F.ui.badge("bus") + ' Business presentation</h1><div class="muted small">' + U.esc(B.title) + "<br>" + (d && d.date ? U.dayName(d.date) + " " + U.fmt12(d.time) + (d.confirmed ? "" : ' <span class="warn">(unconfirmed)</span>') : "date not set") + " · script " + words + " words ≈ " + (words / wpm).toFixed(1) + " min at " + wpm + " wpm · " + S.rehearsals.length + ' rehearsals</div></div><div class="small muted">Low priority: review + a few timed rehearsals.</div></div>' + F.ui.tabs(TABS, tab, "#/business") + '<div id="bsBody"></div>';
    var b = el.querySelector("#bsBody");
    ({start: function (b) { F.startPage(b, "bus"); }, slides: slides, rehearse: rehearse, qa: qa, check: check, notes: notes})[tab](b);
  };
  function slides(b) {
    var wpm = F.S.settings.wpm || B.wpm;
    b.innerHTML = B.slides.map(function (s) {
      var w = U.words(s.script.replace(/\[[^\]]*\]/g, ""));
      return '<div class="card s-bus" style="margin-bottom:.8rem;border-left:4px solid var(--c)"><div class="row between"><h2 style="margin:0">Slide ' + s.n + " · " + U.esc(s.title) + '</h2><span class="small muted">' + w + " words ≈ " + Math.round(w / wpm * 60) + ' s</span></div><div class="grid g2" style="margin-top:.5rem"><div><h4>On the slide</h4><ul>' + s.bullets.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + '</ul><h4>Remember</h4><ul class="small">' + s.remember.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + '</ul></div><div><h4>Script</h4><p class="small" style="line-height:1.7">' + U.esc(s.script).replace(/\[(pause)\]/g, '<span class="pill">pause</span>') + "</p></div></div></div>";
    }).join("");
  }
  function rehearse(b) {
    var S = F.S.business, i = 0, mode = "full", t0 = null, slideT0 = null, splits = [], iv = null;
    function draw() {
      var s = B.slides[i], wpm = F.S.settings.wpm || B.wpm, w = U.words(s.script.replace(/\[[^\]]*\]/g, ""));
      b.innerHTML = '<div class="grid g3"><div class="card span2"><div class="row between"><div class="row"><button class="btn sm" id="rPrev" ' + (i ? "" : "disabled") + '>‹</button><strong>Slide ' + s.n + " / " + B.slides.length + ": " + U.esc(s.title) + '</strong><button class="btn sm" id="rNext">' + (i < B.slides.length - 1 ? "›" : "Finish") + '</button></div><label class="chk small"><input type="checkbox" id="rHide"' + (mode === "memory" ? " checked" : "") + '> hide script (memory mode)</label></div>' +
        '<ul style="margin-top:.6rem">' + s.bullets.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + "</ul>" + (mode === "memory" ? '<details><summary class="small">Peek at the script</summary><p class="small">' + U.esc(s.script) + "</p></details>" : '<p style="line-height:1.75">' + U.esc(s.script) + "</p>") + '<p class="tiny muted">Target ≈ ' + Math.round(w / wpm * 60) + " s for this slide.</p></div>" +
        '<div class="card"><div class="big-timer" id="rClock" style="font-size:3rem">0:00</div><div class="small muted" id="rSlideClock"></div><div class="row" style="justify-content:center;margin-top:.5rem"><button class="btn primary" id="rGo">' + (t0 ? "Restart" : "Start run") + '</button><button class="btn" id="rLog" ' + (t0 ? "" : "disabled") + '>Stop & log</button></div><div class="sep"></div><h4>Splits</h4><div class="small">' + (splits.length ? splits.map(function (x, k) { return "Slide " + (k + 1) + ": " + Math.round(x / 1000) + " s"; }).join("<br>") : "—") + '</div><div class="sep"></div><h4>History</h4><div class="small">' + (S.rehearsals.length ? S.rehearsals.slice(-6).reverse().map(function (r) { return new Date(r.at).toLocaleString([], {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}) + " — " + Math.floor(r.sec / 60) + ":" + U.pad(r.sec % 60); }).join("<br>") : "No rehearsals yet.") + "</div></div></div>";
      b.querySelector("#rPrev").onclick = function () { if (i) { i--; draw(); } };
      b.querySelector("#rNext").onclick = function () { if (t0) { splits[i] = Date.now() - slideT0; slideT0 = Date.now(); } if (i < B.slides.length - 1) { i++; draw(); } else if (t0) log(); };
      b.querySelector("#rHide").onchange = function () { mode = this.checked ? "memory" : "full"; draw(); };
      b.querySelector("#rGo").onclick = function () { t0 = slideT0 = Date.now(); splits = []; i = 0; draw(); };
      b.querySelector("#rLog").onclick = log;
      tick();
    }
    function log() { if (!t0) return; var sec = Math.round((Date.now() - t0) / 1000); S.rehearsals.push({at: Date.now(), sec: sec, mode: mode, splits: splits.map(function (x) { return Math.round(x / 1000); })}); F.S.sessions.push({id: U.uid("ses"), subject: "bus", start: t0, end: Date.now(), minutes: Math.max(1, Math.round(sec / 60))}); t0 = null; F.store.save(); F.ui.toast("Rehearsal logged: " + Math.floor(sec / 60) + ":" + U.pad(sec % 60), "good"); draw(); }
    function tick() { var c = b.querySelector("#rClock"); if (!c) return; if (t0) { var s = Math.floor((Date.now() - t0) / 1000); c.textContent = Math.floor(s / 60) + ":" + U.pad(s % 60); b.querySelector("#rSlideClock").textContent = "this slide: " + Math.floor((Date.now() - slideT0) / 1000) + " s"; } }
    iv = setInterval(tick, 250); F.cleanup = function () { clearInterval(iv); };
    draw();
  }
  function qa(b) {
    b.innerHTML = '<div class="notice info small">Likely questions with answers built only from numbers already on your slides. Cover the answer, say yours out loud, then check.</div>' + B.qa.map(function (x, i) { return '<div class="card" style="margin-bottom:.5rem"><strong>' + (i + 1) + ". " + U.esc(x.q) + '</strong><details><summary class="small">Suggested answer</summary><p class="small">' + U.esc(x.a) + "</p></details></div>"; }).join("");
  }
  function check(b) {
    var S = F.S.business;
    b.innerHTML = '<div class="card"><h2>Final presentation checklist</h2>' + B.checklist.map(function (c, i) { return '<label class="chk"><input type="checkbox" data-bc="' + i + '"' + (S.checks[i] ? " checked" : "") + "><span>" + U.esc(c) + "</span></label>"; }).join("") + '<div class="sep"></div><label class="chk"><input type="checkbox" id="bDone"' + (F.P.deadline("bus-pres") && F.P.deadline("bus-pres").done ? " checked" : "") + "><span><strong>Presentation done</strong> (removes remaining rehearsal tasks)</span></label></div>";
    b.querySelectorAll("[data-bc]").forEach(function (x) { x.onchange = function () { S.checks[x.getAttribute("data-bc")] = x.checked; F.store.save(); }; });
    b.querySelector("#bDone").onchange = function () { var d = F.P.deadline("bus-pres"); if (d) d.done = this.checked; F.store.save(); };
  }
  function notes(b) {
    b.innerHTML = '<div class="card"><h2>Meeting notes (Sun Dec 6, 2–3 PM) & reminders</h2><textarea id="bN" rows="14" placeholder="Presentation date/time, time limit, team order, Q&A format, anything the team decided…">' + U.esc(F.S.business.notes) + "</textarea></div>";
    b.querySelector("#bN").oninput = function () { F.S.business.notes = this.value; F.store.saveSoon(); };
  }
})();

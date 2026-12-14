/* Boot: theme, sidebar, global search, shortcuts, timer ticking, service worker. */
(function () {
  var F = FHQ, U = F.u;
  F.store.load();
  /* once, before the first use of the worksheet version: a copy of everything (answers, progress, all handwriting). It is kept for good:
     Settings → Data → Snapshots. Nothing is converted; this is only a safety net. */
  (function () {
    var K = "finalsHQ.copy-v15", raw; try { raw = localStorage.getItem("finalsHQ.v1"); if (localStorage.getItem(K) || !raw) { if (!raw) localStorage.setItem(K, "new"); return; } } catch (e) { return; }
    F.DB.snapshot("Before the worksheet update (version 15)", raw, true, true).then(function () { localStorage.setItem(K, new Date().toISOString()); }).catch(function (e) { console.warn("Safety copy", e); });
  })();
  if (!F.S.settings.themeV2) { if (F.S.settings.theme === "auto") F.S.settings.theme = "light"; F.S.settings.themeV2 = true; F.store.save(); }
  F.applyTheme = function () {
    var t = F.S.settings.theme, dark = t === "dark" || (t === "auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    document.body.classList.toggle("nav-collapsed", !F.S.settings.sidebar && window.innerWidth >= 900);
  };
  F.applyTheme();
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", F.applyTheme);

  document.getElementById("navToggle").onclick = function () {
    if (window.innerWidth < 900) document.body.classList.toggle("nav-open");
    else { F.S.settings.sidebar = !F.S.settings.sidebar; F.store.save(); F.applyTheme(); }
  };
  document.getElementById("themeBtn").onclick = function () { var dark = document.documentElement.getAttribute("data-theme") === "dark"; F.S.settings.theme = dark ? "light" : "dark"; F.store.save(); F.applyTheme(); if (F.route.name === "stats") F.render(); };
  document.getElementById("helpBtn").onclick = help;
  document.addEventListener("click", function (e) { if (window.innerWidth < 900 && document.body.classList.contains("nav-open") && !e.target.closest(".sidebar") && !e.target.closest("#navToggle")) document.body.classList.remove("nav-open"); });

  // global search
  var gs = document.getElementById("gsearch"), gr = document.getElementById("gresults"), sel = -1;
  function showResults() {
    var res = F.search(gs.value); sel = -1;
    if (!gs.value.trim()) { gr.hidden = true; return; }
    gr.innerHTML = res.length ? res.map(function (r) { return '<a class="sr-item" href="' + r.link + '"><div class="sr-k">' + U.esc(r.kind) + " · " + U.esc((F.subjects[r.sub] || {}).short || "") + '</div><div><strong>' + U.esc(r.title) + '</strong></div><div class="tiny muted">' + U.esc(r.snip) + "</div></a>"; }).join("") : '<div class="sr-item muted">No results for “' + U.esc(gs.value) + "”</div>";
    gr.hidden = false;
  }
  gs.addEventListener("input", U.debounce(showResults, 120));
  gs.addEventListener("focus", function () { if (gs.value.trim()) showResults(); });
  gs.addEventListener("keydown", function (e) {
    var items = gr.querySelectorAll("a.sr-item");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, Math.min(items.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1))); items.forEach(function (x, i) { x.classList.toggle("on", i === sel); }); if (items[sel]) items[sel].scrollIntoView({block: "nearest"}); }
    else if (e.key === "Enter" && items.length) { e.preventDefault(); location.hash = items[Math.max(0, sel)].getAttribute("href"); gr.hidden = true; gs.blur(); }
    else if (e.key === "Escape") { gr.hidden = true; gs.blur(); }
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".search")) gr.hidden = true; else if (e.target.closest("a.sr-item")) gr.hidden = true; });

  // keyboard shortcuts
  var pendingG = false;
  var GO = {d: "dashboard", p: "planner", l: "library", s: "stats", c: "prog", e: "exams", m: "mistakes", f: "flashcards", t: "timer", a: "analytics", x: "settings"};
  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector(".modal-bg")) return;
    if (pendingG) { pendingG = false; if (GO[e.key]) { e.preventDefault(); F.go("#/" + GO[e.key]); } return; }
    if (e.key === "/") { e.preventDefault(); gs.focus(); }
    else if (e.key === "g") pendingG = true;
    else if (e.key === "?") help();
    else if (e.key === "[") document.getElementById("navToggle").click();
    else if (e.key === "n" && F.route.name === "planner") F.C.taskEditor(null);
  });
  function help() {
    F.ui.modal("Keyboard shortcuts", '<table class="tbl"><tbody>' + [["/", "Search everything"], ["?", "This help"], ["[", "Collapse / expand sidebar"], ["g then d / p / t", "Dashboard / Planner / Timer"], ["g then s / c", "Statistics / Programming (Coding Gym)"], ["Ctrl/⌘ + Enter (Coding Gym)", "Run code"], ["Ctrl/⌘ + Shift + Enter", "Submit (run all tests)"], ["Ctrl/⌘ + / (Coding Gym)", "Show / hide the reference panel"], ["g then l / e / m / f", "Library / Exams / Mistakes / Flashcards"], ["g then a / x", "Analytics / Settings"], ["n (planner)", "New task"], ["← → / F (exams)", "Previous / next question, flag"], ["Space, 1–4 (flashcards)", "Flip; Again / Hard / Good / Easy"], ["Esc", "Close dialog / exit focus mode"]].map(function (r) { return "<tr><td><code>" + U.esc(r[0]) + "</code></td><td>" + U.esc(r[1]) + "</td></tr>"; }).join("") + "</tbody></table>");
  }

  // timer: tick + top-bar mini timer
  var mini = document.getElementById("miniTimer");
  function miniUpd() { var t = F.S.timer; if (!t || (t.done && !t.running)) { mini.hidden = true; document.title = "Finals HQ"; return; } mini.hidden = false; var txt = F.T.fmt(F.T.remaining()); mini.textContent = (t.running ? "◷ " : "⏸ ") + txt; mini.style.color = F.subjects[t.subject] ? F.subjects[t.subject].color : ""; document.title = (t.running ? txt + " · " : "") + "Finals HQ"; }
  setInterval(function () { F.T.tick(); miniUpd(); }, 500);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { F.T.tick(); miniUpd(); } });
  F.T.tick(); miniUpd();

  window.addEventListener("hashchange", function () { if (F.pendingSync) { F.pendingSync = false; F.store.refresh(); } F.render(); var w = document.querySelector(".wrap"); if (w) w.scrollTop = 0; });
  /* another tab saved: take its changes over + redraw, except in the middle of coding / an exam / the shell (that would wipe the
     editor and results) — there the reload waits until you move to another page */
  window.addEventListener("storage", function (e) {
    if (e.key !== "finalsHQ.v1") return;
    if (F.Cloud.busy() || F.route.name === "prog" && /^(code|exam|shell)$/.test(F.route.q.v || "")) { F.pendingSync = true; return; }
    F.store.refresh(); F.redraw();
  });
  window.addEventListener("beforeunload", function () { F.store.save(); });
  if (/^#?(access_token|error|error_description)=/.test(location.hash.replace(/^#\/?/, ""))) history.replaceState(null, "", location.pathname + "#/sync"); // link from a confirmation e-mail
  F.render();
  F.Cloud.boot();

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !/localhost|127\.0\.0\.1/.test(location.hostname)) navigator.serviceWorker.register("sw.js").catch(function () {});
})();

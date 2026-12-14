/* The guided pages: one clear next step (F.Coach), the steps of each subject, and the sync page + status (F.Cloud). */
(function () {
  var F = FHQ, U = F.u, esc = U.esc, C = F.Coach, V = F.pathUI = {};
  var NAME = {stats: "Statistics", prog: "Programming"}, ICO = {stats: "📊", prog: "🐍"};

  /* the big card: what, why, where, how much is left, what comes next. Exactly one primary button */
  V.now = function (o, btn) {
    if (!o) return "";
    return '<section class="now s-' + o.sub + '" aria-label="What to do now"><div class="now-k">' + ICO[o.sub] + " " + (o.resume ? "Continue where you stopped" : "Do this now") + "</div><h2>" + esc(o.title) + '</h2><dl class="now-d">' +
      [["Why", o.why], ["Where", o.where], ["Left", o.left]].filter(function (x) { return x[1]; }).map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + esc(x[1]) + "</dd></div>"; }).join("") + "</dl>" +
      '<a class="btn primary now-go" href="' + esc(o.link) + '">' + esc(btn || "Continue Studying") + "</a>" + (o.after ? '<p class="now-n"><span>Then</span> ' + (o.after.link ? '<a href="' + esc(o.after.link) + '">' + esc(o.after.title) + "</a>" : esc(o.after.title)) + "</p>" : "") + "</section>";
  };
  /* other started work, so nothing is forgotten */
  V.open = function (L) { return L.length ? F.ui.more("📌 Also unfinished (" + L.length + ")", '<ul class="wait">' + L.map(function (u) { return '<li><div><strong>' + esc(u.title) + '</strong><div class="small muted">' + NAME[u.sub] + " · " + esc(u.where) + '</div></div><a class="btn sm" href="' + esc(u.link) + '">Continue</a></li>'; }).join("") + "</ul>") : ""; };
  V.steps = function (p) {
    var cur = p.cur && p.cur.n;
    return '<ol class="steps">' + p.steps.map(function (s) {
      var none = s.ok && !s.total, c = s.ok && !(none && cur && s.n > cur) ? "done" : s.n === cur ? "cur" : "todo", cnt = s.total ? s.done + " of " + s.total + " done" + (s.total - s.done && !s.ok ? " · " + (s.total - s.done) + " left" : "") : none ? (c === "todo" ? "nothing here yet" : "nothing to do") : "";
      return '<li class="' + c + '"' + (c === "cur" ? ' aria-current="step"' : "") + '><span class="st-n" aria-hidden="true">' + (c === "done" ? "✓" : s.n) + '</span><div><a href="' + esc(s.link) + '"><strong>' + esc(s.title) + "</strong></a>" + (c === "cur" ? ' <span class="pill">you are here</span>' : "") + '<div class="small muted">' + esc(s.skip ? "skipped, you can still do it · " + cnt : cnt) + "</div>" + (s.total && !s.ok ? F.ui.bar(s.done / s.total) : "") + "</div></li>";
    }).join("") + "</ol>";
  };
  V.words = function (c) {
    var W = [["Attempted", c.attempted + " of " + c.total + " questions", "You gave at least one answer."], ["Completed", c.completed + " of " + c.total + " questions", "Every part has an answer."], ["Correct", c.correct + " parts", "Confirmed right, by the app or by the AI."], ["Partially correct", c.partial + " parts", "Some of it is right."], ["Incorrect", c.incorrect + " parts", "Confirmed wrong. Solve these again."], ["Needs AI review", c.review + " parts", "The app can't judge it. This is not a mistake."], ["Mastered", c.mastered + " of " + c.total + " questions", "Right on your own, without seeing the solution that day, and checked."]];
    return '<table class="tbl words"><tbody>' + W.map(function (x) { return "<tr><th>" + x[0] + "</th><td><strong>" + x[1] + '</strong></td><td class="small muted">' + x[2] + "</td></tr>"; }).join("") + '</tbody></table><p class="tiny muted">Professor\'s practice test, your latest answers (' + c.parts + " parts in " + c.total + " questions).</p>";
  };
  V.waiting = function () {
    var L = C.waiting(); if (!L.length) return "";
    return '<div class="card"><h2>🔎 Waiting for AI review</h2><p class="small muted">The app could not judge these written answers. They are not counted as mistakes.</p><ul class="wait">' + L.map(function (x) { return '<li><div><strong>' + esc(x.title) + '</strong><div class="small muted">' + x.n + " part" + (x.n === 1 ? "" : "s") + " · " + (x.exported ? "exported " + new Date(x.exported).toLocaleDateString([], {month: "short", day: "numeric"}) + ", grading not imported yet" : "not exported yet") + '</div></div><a class="btn sm" href="#/stats?tab=results&a=' + encodeURIComponent(x.ref) + '">' + (x.exported ? "Import grading" : "Export to AI") + "</a></li>"; }).join("") + "</ul></div>";
  };
  /* Finish → Export → Import → Review → Continue, with the current step marked */
  V.flow = function (at) {
    var ex = at && ((F.S.ai || {}).exports || {})[at.id], s = at && at.sum, bad = s && s.counts.incorrect + s.counts.partial, cur = !at ? 0 : !at.finished ? 1 : !s.aiAny && !ex ? 2 : !s.aiAny ? 3 : bad ? 4 : 5;
    return '<ol class="flow" aria-label="AI review in five steps">' + ["Finish the test", "Export to AI", "Import the grading", "Review mistakes", "Continue studying"].map(function (t, i) { return '<li class="' + (cur > i + 1 ? "done" : cur === i + 1 ? "cur" : "") + '"' + (cur === i + 1 ? ' aria-current="step"' : "") + "><i>" + (cur > i + 1 ? "✓" : i + 1) + "</i>" + (cur >= 4 && i === 3 && at.ref === "official" ? '<a href="#/stats">' + t + "</a>" : i === 4 ? '<a href="#/dashboard">' + t + "</a>" : t) + "</li>"; }).join("") + "</ol>";
  };

  /* ---------------------------------------------------------------- sync: status in the top bar */
  var CL = F.Cloud, DOT = {synced: "ok", saving: "wait", offline: "wait", failed: "bad", signin: "bad", setup: "wait", off: "wait"};
  function ago(t) { if (!t) return "not yet"; var m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : new Date(t).toLocaleString([], {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}); }
  V.chip = function () {
    var el = document.getElementById("syncChip"); if (!el) return; var c = "sync-chip " + DOT[CL.state.phase];
    if (el.className !== c) { el.className = c; el.setAttribute("aria-label", "Cloud sync: " + CL.label() + ". Show details"); } // only the colour of the dot ever changes
    if (!pop.hidden) details();
  };
  /* details: only on request (pointer on the dot, tap or Enter). They float above the page and take no room. */
  var dot = document.getElementById("syncChip"), pop = document.getElementById("syncPop"), box = dot.parentNode, pinned = false, outT = 0;
  pop.innerHTML = '<strong data-s="l"></strong><div class="small" data-s="d"></div><dl><dt>Connection</dt><dd data-s="c"></dd><dt>Last successful sync</dt><dd data-s="t"></dd><dt>Waiting to be sent</dt><dd data-s="p"></dd></dl><div class="row"><button type="button" class="btn sm" data-s="n">Sync now</button><a class="btn sm" href="#/sync">Open Sync</a></div>';
  function details() {
    var s = CL.state, v = {l: CL.label(), d: s.phase === "failed" && s.error ? s.error + " " + CL.detail() : CL.detail(), c: CL.online() ? "Online" : "Offline", t: ago(s.last), p: s.on ? s.pending ? s.pending + (s.pending === 1 ? " change" : " changes") : s.phase === "saving" ? "Your last changes" : "Nothing" : "Sync is off"};
    Object.keys(v).forEach(function (k) { var e = pop.querySelector('[data-s="' + k + '"]'); if (e.textContent !== v[k]) e.textContent = v[k]; }); pop.querySelector('[data-s="n"]').hidden = !s.on;
  }
  function openPop(on) { clearTimeout(outT); if (on) details(); else pinned = false; pop.hidden = !on; dot.setAttribute("aria-expanded", on ? "true" : "false"); }
  dot.onclick = function () { if (pinned) openPop(false); else { pinned = true; openPop(true); } };
  pop.querySelector('[data-s="n"]').onclick = function () { CL.sync("button"); };
  box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") openPop(true); });
  box.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && !pinned) outT = setTimeout(function () { openPop(false); }, 250); });
  document.addEventListener("pointerdown", function (e) { if (!pop.hidden && !box.contains(e.target)) openPop(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) openPop(false); });
  window.addEventListener("hashchange", function () { openPop(false); });
  CL.onStatus(function () { V.chip(); var b = document.getElementById("syncBox"); if (b && b._up) b._up(); });

  /* ---------------------------------------------------------------- sync page */
  var LAB = [["statAnswers", "Statistics answers"], ["statDrafts", "Unfinished Statistics answers"], ["mocks", "Mock finals"], ["aiGradings", "AI gradings"], ["quizAnswers", "Quick quiz answers"], ["mistakes", "Saved mistakes"], ["codeSolved", "Coding exercises solved"], ["codeTried", "Coding exercises tried"], ["codeDrafts", "Unfinished code"], ["codeExams", "Coding exams"], ["paperAnswers", "Handwritten code answers"], ["drawings", "Pages with handwriting"], ["cards", "Flashcards reviewed"], ["focusSessions", "Focus sessions"], ["tasksDone", "Plan tasks done"]];
  function table(cols, data) { return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th>' + cols.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead><tbody>" + LAB.filter(function (l) { return data.some(function (d) { return d && d[l[0]]; }); }).map(function (l) { return "<tr><td>" + l[1] + "</td>" + data.map(function (d) { return "<td>" + (d ? d[l[0]] || 0 : "—") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>"; }
  V.table = table;
  F.views.sync = function (el) {
    el.innerHTML = '<div class="page-h"><div><h1>Sync</h1><div class="muted small">The same progress on your MacBook, iPad and iPhone.</div></div></div><div id="syncBox"></div>';
    var box = el.querySelector("#syncBox"), busy = false, shown = "";
    box._up = function () { if (busy) return; var k = CL.state.phase; if (/^(synced|saving|offline|failed)$/.test(k)) k = "on"; if (k !== shown) { shown = k; draw(k); } if (k === "on") live(); };
    function draw(k) { (!CL.configured() ? noProject : k === "on" ? on : k === "setup" ? setup : signin)(); }
    function say(t, cls) { var m = box.querySelector(".msg"); if (m) { m.className = "msg notice " + (cls || "info"); m.textContent = t; m.hidden = !t; } }
    function noProject() {
      box.innerHTML = '<div class="card"><h2>Cloud sync is not set up yet</h2><p>Your progress is saved on this device only. To sync, you need your own free Supabase project. The steps are in <code>docs/CLOUD-SYNC.md</code>.</p><p class="msg" hidden></p><form id="cfg"><label class="f" for="cUrl">Project URL</label><input id="cUrl" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://abcdefgh.supabase.co" style="width:100%"><label class="f" for="cKey">Publishable key (public)</label><input id="cKey" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="sb_publishable_…" style="width:100%"><p class="tiny muted">Only the public key. Never a secret or service_role key, and never your database password.</p><button class="btn primary">Connect this device</button></form></div>' + manual();
      box.querySelector("#cfg").onsubmit = function (e) { e.preventDefault(); try { CL.setConfig(box.querySelector("#cUrl").value, box.querySelector("#cKey").value); shown = ""; box._up(); draw(CL.state.phase); } catch (x) { say(x.message, "bad"); } };
    }
    function manual() { return F.ui.more("Backup files (works without sync)", '<p class="small">Export or import a full backup by hand at any time. It stays available as a second safety net.</p><a class="btn" href="#/settings?tab=data">Open backups</a>'); }
    function signin() {
      box.innerHTML = '<div class="card"><h2>' + (CL.state.on ? "Sign in again" : "Sign in to sync") + '</h2><p class="small">Use the e-mail and password of the account you made in your Supabase project. Use the same account on every device.' + (CL.state.on ? " Your work is safe on this device." : "") + '</p><p class="msg" hidden></p><form id="si"><label class="f" for="sMail">E-mail</label><input id="sMail" type="email" autocomplete="username" required style="width:100%"><label class="f" for="sPw">Password</label><input id="sPw" type="password" autocomplete="current-password" required style="width:100%"><div style="margin-top:.8rem"><button class="btn primary">Sign in</button></div></form></div>' + manual();
      box.querySelector("#si").onsubmit = function (e) { e.preventDefault(); var b = e.target.querySelector("button"); b.disabled = true; say("Signing in…"); CL.signIn(box.querySelector("#sMail").value.trim(), box.querySelector("#sPw").value).then(function () { shown = ""; box._up(); }, function (x) { b.disabled = false; say(x.net ? "No connection. Try again when you are online." : /invalid login/i.test(x.message) ? "E-mail or password is wrong." : x.message, "bad"); }); };
    }
    function setup() {
      box.innerHTML = '<div class="card"><h2>Turn on sync for this device</h2><p>First look at what will happen. Nothing is sent until you press the button.</p><p class="msg notice info">Comparing this device with your account…</p><div id="pv"></div></div>' + manual();
      CL.preview().then(function (p) {
        say("", "info"); var pv = box.querySelector("#pv"); if (!pv) return;
        pv.innerHTML = (p.other ? '<div class="notice warn"><strong>This browser was connected to another account before.</strong> If you continue, the progress on this device is added to the account you are signed in with now.</div>' : "") + table(["This device", "In your account", "After joining"], [p.here, p.cloud, p.joined]) +
          (p.conflicts.length ? '<p class="small"><strong>' + p.conflicts.length + " item" + (p.conflicts.length === 1 ? " is" : "s are") + " different on both sides.</strong> Both versions are kept; you can compare them after the sync.</p>" : "") + '<ul class="small"><li>A full backup is saved on this device and in your private storage first.</li><li>Both sides are joined. Nothing is deleted.</li></ul><button class="btn primary" id="go">Back up and turn on sync</button>';
        pv.querySelector("#go").onclick = function () { var b = this; b.disabled = true; busy = true; CL.enable({progress: function (t) { say(t); }}).then(function () { busy = false; shown = ""; box._up(); }, function (x) { busy = false; if (CL.state.on) { shown = ""; box._up(); } else { b.disabled = false; } say(CL.niceError(x), "bad"); }); };
      }, function (x) { say(x.net ? "No connection. Try again when you are online." : CL.niceError(x), "bad"); });
    }
    function on() {
      box.innerHTML = '<div class="card"><div class="row between"><div><h2 id="syL"></h2><div class="small muted" id="syD"></div></div><button class="btn primary" id="syN">Sync now</button></div><p class="msg notice bad" hidden></p></div><div id="syC"></div>' + F.ui.more("Account and this device", '<p class="small">Signed in as <strong id="syU"></strong>. Theme, sound and pen settings stay separate on each device.</p><div class="row"><button class="btn" id="syO">Sign out</button><button class="btn" id="syX">Turn off sync on this device</button></div><p class="tiny muted">Both keep your progress on this device and in your account.</p>') + '<div id="syR"></div>' + manual();
      box.querySelector("#syN").onclick = function () { CL.sync("button"); }; box.querySelector("#syO").onclick = function () { CL.signOut().then(function () { shown = ""; box._up(); }); }; box.querySelector("#syX").onclick = function () { F.ui.confirm("Turn off sync on this device? Nothing is deleted. New work will then stay on this device only.", function () { CL.turnOff().then(function () { shown = ""; box._up(); }); }); };
      CL.report().then(function (r) { var x = box.querySelector("#syR"); if (!r || !r.after || !x) return; x.innerHTML = F.ui.more("Migration report (" + new Date(r.done).toLocaleString([], {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}) + ")", (r.missing.length ? '<div class="notice bad">Check these: ' + r.missing.map(function (k) { return (LAB.filter(function (l) { return l[0] === k; })[0] || [k, k])[1]; }).join(", ") + " are fewer than before. The full backup is safe under Settings → Data.</div>" : '<div class="notice good">Checked: nothing is fewer than before.</div>') + table(["This device before", "Account before", "After"], [r.before, r.cloudBefore, r.after]) + '<p class="tiny muted">Backup on this device: yes, verified. Backup in private storage: ' + (r.cloudBackup ? "yes" + (r.backupNoInk ? " (handwriting is stored separately)" : "") : "no") + ".</p>"); });
    }
    function live() {
      var s = CL.state, l = box.querySelector("#syL"); if (!l) return on(), live(); l.textContent = CL.label(); box.querySelector("#syD").textContent = "Last successful sync: " + ago(s.last) + (s.pending ? " · " + s.pending + " change" + (s.pending === 1 ? "" : "s") + " waiting" : ""); box.querySelector("#syN").disabled = s.phase === "saving"; var u = box.querySelector("#syU"); if (u) u.textContent = s.user ? s.user.email : "—"; say(s.phase === "failed" ? s.error + " Your work is safe on this device. It tries again by itself." : "", "bad");
      var L = CL.conflicts(), h = box.querySelector("#syC"), sig = L.map(function (c) { return c.id; }).join(); if (h._sig === sig) return; h._sig = sig;
      h.innerHTML = L.length ? '<div class="card"><h2>Two versions were kept (' + L.length + ')</h2><p class="small muted">You changed the same thing on two devices. The newer version is in use.</p>' + L.map(function (c) { return '<details class="cf"><summary><strong>' + esc(c.label) + '</strong> <span class="tiny muted">' + esc(ago(c.ts)) + '</span></summary><div class="small muted">The other version:</div><pre class="code">' + esc(c.k.indexOf("ink/") === 0 ? "A drawing. Use the button to swap the two drawings." : typeof c.other === "string" ? c.other : JSON.stringify(c.other.vals || c.other, null, 1).replace(/[{}"]/g, "")) + '</pre><div class="row">' + (CL.canUse(c) ? '<button class="btn sm" data-use="' + c.id + '">Use this one instead</button>' : "") + '<button class="btn sm" data-ok="' + c.id + '">Keep the current one</button></div></details>'; }).join("") + "</div>" : "";
      h.querySelectorAll("[data-use],[data-ok]").forEach(function (b) { b.onclick = function () { var use = b.hasAttribute("data-use"); CL.resolve(b.getAttribute(use ? "data-use" : "data-ok"), use).then(function () { h._sig = null; live(); }, function (x) { F.ui.toast(x.message, "bad"); }); }; });
    }
    box._up(); if (!shown) draw(CL.state.phase);
    var iv = setInterval(function () { if (shown === "on") live(); }, 20000); F.cleanup = function () { clearInterval(iv); };
  };
})();

/* Core: utilities, safe markdown, persistent store, router, small UI helpers. */
window.FHQ = window.FHQ || {};
(function () {
  var F = FHQ;

  /* ---------- utilities ---------- */
  var U = F.u = {};
  U.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); };
  U.uid = function (p) { return (p || "id") + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  U.pad = function (n) { return (n < 10 ? "0" : "") + n; };
  U.ymd = function (d) { d = d || new Date(); return d.getFullYear() + "-" + U.pad(d.getMonth() + 1) + "-" + U.pad(d.getDate()); };
  U.today = function () { return U.ymd(new Date()); };
  U.parseYmd = function (s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); };
  U.addDays = function (s, n) { var d = U.parseYmd(s); d.setDate(d.getDate() + n); return U.ymd(d); };
  U.daysBetween = function (a, b) { return Math.round((U.parseYmd(b) - U.parseYmd(a)) / 864e5); };
  U.toMin = function (hm) { if (!hm) return null; var p = hm.split(":"); return +p[0] * 60 + +p[1]; };
  U.fromMin = function (m) { m = Math.round(m); return U.pad(Math.floor(m / 60)) + ":" + U.pad(m % 60); };
  U.fmt12 = function (hm) { if (!hm) return ""; var m = U.toMin(hm), h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return h + ":" + U.pad(mm) + " " + ap; };
  U.dayName = function (s, long) { return U.parseYmd(s).toLocaleDateString(undefined, long ? {weekday:"long", month:"short", day:"numeric"} : {weekday:"short", month:"short", day:"numeric"}); };
  U.dur = function (min) { min = Math.round(min || 0); var h = Math.floor(min / 60), m = min % 60; return h ? h + "h" + (m ? " " + m + "m" : "") : m + "m"; };
  U.pct = function (x) { return x == null || isNaN(x) ? "—" : Math.round(x * 100) + "%"; };
  U.deadlineDate = function (d) { if (!d || !d.date) return null; var p = d.date.split("-"), t = (d.time || "23:59").split(":"); return new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1]); };
  U.countdown = function (date) {
    if (!date) return "date not set";
    var ms = date - Date.now(); if (ms <= 0) return "passed";
    var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
    return d ? d + "d " + h + "h" : h ? h + "h " + m + "m" : m + "m";
  };
  U.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  U.qs = function (hash) { var o = {}, i = (hash || "").indexOf("?"); if (i < 0) return o; hash.slice(i + 1).split("&").forEach(function (kv) { var p = kv.split("="); if (p[0]) o[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ""); }); return o; };
  U.words = function (s) { s = (s || "").trim(); return s ? s.split(/\s+/).length : 0; };
  U.debounce = function (fn, ms) { var t; return function () { var a = arguments, me = this; clearTimeout(t); t = setTimeout(function () { fn.apply(me, a); }, ms); }; };

  /* ---------- safe mini-markdown (escape first, then format) ---------- */
  U.md = function (src, opts) {
    if (!src) return "";
    var auto = opts && opts.math;
    var blocks = [], out = [];
    src = String(src).replace(/```(\w*)\n?([\s\S]*?)```/g, function (_, lang, code) { blocks.push(code.replace(/\n$/, "")); return "\u0000" + (blocks.length - 1) + "\u0000"; });
    var lines = src.split("\n"), i = 0;
    function inline(s) {
      // formulas: explicit ⟪…⟫ always; in statistics text also detected automatically
      var parts = [], re = /⟪([^⟫]+)⟫/g, m, last = 0;
      while ((m = re.exec(s))) { if (m.index > last) parts.push({t: "text", s: s.slice(last, m.index)}); parts.push({t: "math", s: m[1]}); last = re.lastIndex; }
      if (last < s.length) parts.push({t: "text", s: s.slice(last)});
      if (auto && F.findMath) parts = [].concat.apply([], parts.map(function (p) { return p.t === "text" && !/`/.test(p.s) ? F.findMath(p.s) : [p]; }));
      if (parts.some(function (p) { return p.t === "math"; })) {
        var solo = parts.filter(function (p) { return p.t === "math" || /\S/.test(p.s.replace(/^[\s.,;:]+|[\s.,;:]+$/g, "")); }).length === 1 && parts.filter(function (p) { return p.t === "math"; }).length === 1;
        return parts.map(function (p) { return p.t === "math" ? F.math(p.s, solo) : fmt(p.s); }).join("");
      }
      return fmt(s);
    }
    function fmt(s) {
      s = U.esc(s);
      s = s.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])\*(\S(?:[^*\n]*?\S)?)\*(?=[\s.,;:!?)]|$)/g, "$1<em>$2</em>");
      return s;
    }
    while (i < lines.length) {
      var l = lines[i];
      var cb = l.match(/^\u0000(\d+)\u0000$/);
      if (cb) { out.push('<pre class="code"><code>' + F.hl(blocks[+cb[1]]) + "</code></pre>"); i++; continue; }
      if (/^\s*\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        var head = l.trim().slice(1, -1).split("|"), rows = []; i += 2;
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(lines[i].trim().slice(1, -1).split("|")); i++; }
        out.push('<div class="tbl-wrap"><table class="tbl"><thead><tr>' + head.map(function (c) { return "<th>" + inline(c.trim()) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + inline(c.trim()) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>");
        continue;
      }
      if (/^#{1,4} /.test(l)) { var lv = l.match(/^#+/)[0].length + 2; out.push("<h" + Math.min(lv, 5) + ">" + inline(l.replace(/^#+ /, "")) + "</h" + Math.min(lv, 5) + ">"); i++; continue; }
      if (/^\s*([-*]|\d+\.) /.test(l)) {
        var ordered = /^\s*\d+\./.test(l), items = [];
        while (i < lines.length && /^\s*([-*]|\d+\.) /.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*]|\d+\.) /, "")); i++; }
        out.push((ordered ? "<ol>" : "<ul>") + items.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + (ordered ? "</ol>" : "</ul>"));
        continue;
      }
      if (!l.trim()) { i++; continue; }
      var para = [];
      while (i < lines.length && lines[i].trim() && !/^\s*([-*]|\d+\.) /.test(lines[i]) && !/^#{1,4} /.test(lines[i]) && !/^\u0000/.test(lines[i]) && !/^\s*\|.*\|\s*$/.test(lines[i])) { para.push(inline(lines[i])); i++; }
      out.push("<p>" + para.join("<br>") + "</p>");
    }
    return out.join("");
  };

  /* ---------- Python syntax highlighter (safe: escapes every token) ---------- */
  var KW = /^(False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)$/;
  var BI = /^(print|len|range|float|int|str|list|dict|open|input|sum|min|max|abs|round|sorted|enumerate|isinstance|super|type|set|tuple|bool)$/;
  F.hl = function (code) {
    var re = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|f?"(?:\\.|[^"\\\n])*"|f?'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(@\w+)|([A-Za-z_]\w*)|([\s\S])/g, m, out = "";
    code = String(code || "");
    while ((m = re.exec(code))) {
      if (m[1]) out += '<span class="tk-c">' + U.esc(m[1]) + "</span>";
      else if (m[2]) out += '<span class="tk-s">' + U.esc(m[2]) + "</span>";
      else if (m[3]) out += '<span class="tk-n">' + m[3] + "</span>";
      else if (m[4]) out += '<span class="tk-d">' + U.esc(m[4]) + "</span>";
      else if (m[5]) out += KW.test(m[5]) ? '<span class="tk-k">' + m[5] + "</span>" : BI.test(m[5]) ? '<span class="tk-b">' + m[5] + "</span>" : (m[5] === "self" ? '<span class="tk-self">self</span>' : m[5]);
      else out += U.esc(m[6]);
    }
    return out;
  };

  /* ---------- store ---------- */
  var KEY = "finalsHQ.v1";
  function fresh() {
    return {
      v: DATA_VERSION, created: Date.now(),
      settings: {theme: "light", sidebar: true, sound: true, dailyCap: 300, dayStart: "08:00", dayEnd: "22:00", statsTablesInSim: "ask", newCardsPerDay: 25},
      deadlines: JSON.parse(JSON.stringify(F.defaultDeadlines)),
      commitments: JSON.parse(JSON.stringify(F.defaultCommitments)),
      protected: JSON.parse(JSON.stringify(F.defaultProtected)),
      tasks: JSON.parse(JSON.stringify(F.defaultTasks)),
      attempts: [], examHistory: [], activeExam: null,
      mistakes: {}, cards: {}, customCards: [], sessions: [], timer: null,
      gym: null, archived: null, wb: null, deviceId: null,
      starred: {}, notes: {}, log: [], semesterDone: false
    };
  }
  /* ---------- versioned migration (never deletes data) ----------
     v1 → v2: Philosophy, the philosophy paper, the business presentation and the Exchange project were removed.
     Their saved workspaces (S.phil, S.paper, S.business, S.project) stay in storage untouched; their tasks and
     deadlines are moved to S.archived so the planner no longer schedules them. Old Programming plan tasks that
     pointed to the removed MCQ pages are re-pointed to the Coding Gym. Statistics data is not touched. */
  /* v2 → v3 (handwriting workbook update): additive only. Adds a device id (for merging backups from your
     laptop and iPad), the Statistics workbook store S.wb and new Coding Gym fields (added by F.G.ensure).
     Nothing is removed, renamed or reset. A full copy of the old data is saved first (see F.store.load). */
  var DATA_VERSION = 3;
  function migrate(S) {
    var v = +S.v || 1;
    if (v < 2) {
      var gone = F.removedSubjects || ["project", "phil", "paper", "bus"];
      S.archived = S.archived || {at: new Date().toISOString(), fromVersion: v, tasks: [], deadlines: []};
      S.tasks = (S.tasks || []).filter(function (t) { if (gone.indexOf(t.subject) >= 0) { S.archived.tasks.push(t); return false; } return true; });
      S.deadlines = (S.deadlines || []).filter(function (d) { if (gone.indexOf(d.subject) >= 0) { S.archived.deadlines.push(d); return false; } return true; });
      var today = U.today(), have = {};
      S.tasks.forEach(function (t) { have[t.id] = true; });
      S.tasks = S.tasks.filter(function (t) {
        if (t.subject !== "prog" || t.origin !== "plan") return true;
        if (t.done) { if (/^#\/(exams|prog|project)/.test(t.link || "")) t.link = "#/prog"; return true; }
        S.archived.tasks.push(t); return false; // unfinished old MCQ-based programming tasks are replaced below
      });
      (F.defaultTasks || []).forEach(function (t) {
        if (t.subject === "prog" && /^Coding Gym|^Programming exam day/.test(t.title) && !have[t.id + "-gym"] && (!t.date || t.date >= today)) {
          var c = JSON.parse(JSON.stringify(t)); c.id = t.id + "-gym"; S.tasks.push(c);
        }
      });
      if (S.activeExam && gone.concat(["prog"]).indexOf(S.activeExam.subject) >= 0) { S.archived.activeExam = S.activeExam; S.activeExam = null; }
      if (S.timer && gone.indexOf(S.timer.subject) >= 0) S.timer.subject = "general";
      S.v = 2;
    }
    if (v < 3) {
      if (!S.deviceId) S.deviceId = U.uid("dev");
      if (!S.wb || typeof S.wb !== "object") S.wb = null; // created by F.WB.ensure
      S.migratedV3 = {at: new Date().toISOString(), from: v};
      S.v = 3;
    }
    if (!S.deviceId) S.deviceId = U.uid("dev");
  }

  var S = null, seen = null /* the saved text this tab knows */, holds = [], pendingSave = false;
  function hold(why) { holds.push(why); }
  function release(why) { holds = holds.filter(function (h) { return h !== why; }); if (!holds.length && pendingSave) { pendingSave = false; F.store.save(); } }
  /* Snapshot (IndexedDB) first; if IndexedDB is unavailable, a copy under a separate localStorage key. */
  function backupBeforeMigration(raw, fromV) {
    hold("migration"); pendingSave = true; // write the migrated data once the copy is safe
    var label = "Automatic backup before the data update (version " + fromV + " → " + DATA_VERSION + ")";
    function fallback(err) {
      try { localStorage.setItem(KEY + ".backup-v" + fromV, raw); F.store.migrationBackup = "localStorage"; }
      catch (e) { F.store.migrationBackup = "failed: " + (err && err.message || e.message); }
      release("migration");
    }
    try {
      F.DB.snapshot(label, raw, false).then(function () { F.store.migrationBackup = "snapshot"; release("migration"); }, fallback);
    } catch (e) { fallback(e); }
  }
  F.store = {
    fresh: function () { return fresh(); },
    load: function () {
      var raw = null;
      try { raw = localStorage.getItem(KEY); S = raw ? JSON.parse(raw) : fresh(); }
      catch (e) { console.warn("Load failed", e); S = fresh(); if (raw) { F.store.unreadable = true; backupBeforeMigration(raw, 0); } }
      // before any migration: keep a recoverable copy of the old data, and don't overwrite it until that copy is safe
      if (raw && S && (+S.v || 1) < DATA_VERSION) backupBeforeMigration(raw, +S.v || 1);
      var base = fresh(); // add missing keys from newer versions
      Object.keys(base).forEach(function (k) { if (S[k] === undefined) S[k] = base[k]; });
      Object.keys(base.settings).forEach(function (k) { if (S.settings[k] === undefined) S.settings[k] = base.settings[k]; });
      migrate(S);
      seen = raw; F.store.lastSave = +localStorage.getItem(KEY + ".at") || 0;
      F.S = S; if (F.G && F.G.ensure) F.G.ensure(S); return S;
    },
    /* take over what another tab saved meanwhile — record by record, so neither tab's work is lost. true = something changed here */
    refresh: function () {
      var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) {}
      if (raw === null || raw === seen || seen === null || !F.Rec) return false;
      var R = F.Rec, o; try { o = JSON.parse(raw); } catch (e) { return false; }
      var b = R.split(JSON.parse(seen)), r = R.split(o), l = R.split(S), hit = false;
      function conflict(k, kept, other) { if (F.Cloud) F.Cloud.addConflict(k, kept, other); }
      Object.keys(Object.assign({}, l, r)).forEach(function (k) { if (b[k] !== undefined && R.eq(b[k], r[k])) return;
        if (F.Cloud && F.Cloud.held && F.Cloud.held(k) && l[k] !== undefined) { if (!R.eq(l[k], r[k])) { conflict(k, l[k], r[k]); hit = true; } return; } // being written here right now: this one stays, the other one is kept beside it
        var m = R.merge(k, b[k], l[k], r[k], {pr: false, conflict: conflict, extra: function (kk, v) { R.put(S, kk, v); }}); if (!R.eq(m, l[k])) { R.put(S, k, m); hit = true; } });
      seen = raw; if (hit) R.finish(S); return hit;
    },
    save: function () {
      if (holds.length) { pendingSave = true; return; }
      try {
        F.store.refresh(); var raw = JSON.stringify(S); F.store.saveError = null;
        if (raw !== seen) { localStorage.setItem(KEY, raw); seen = raw; F.store.lastSave = Date.now(); try { localStorage.setItem(KEY + ".at", String(F.store.lastSave)); } catch (e) {} if (F.store.onSave) F.store.onSave(); }
      }
      catch (e) { F.store.saveError = e.message; F.ui.toast("Could not save (storage full?) — export a backup.", "bad"); }
    },
    /* the data was replaced as a whole (restore, import): cloud sync must compare from the start instead of reading it as "deleted here" */
    rebase: function () { try { localStorage.setItem("finalsHQ.rebase", "1"); } catch (e) {} },
    raw: function () { return JSON.stringify(S); },
    /* used by F.Sync: bring an imported (older) state to the current shape without touching this device's data */
    migrateCopy: function (state) { var c = JSON.parse(JSON.stringify(state)); migrate(c); return c; },
    /* used by F.Sync after a merge / restore (a snapshot is always taken before this is called) */
    replace: function (state) { F.store.rebase(); seen = null; S = state; F.S = S; migrate(S); if (!S.deviceId) S.deviceId = U.uid("dev"); if (F.G && F.G.ensure) F.G.ensure(S); if (F.WB && F.WB.ensure) F.WB.ensure(); F.store.save(); },
    exportJSON: function () { return JSON.stringify({app: "Finals HQ", exported: new Date().toISOString(), data: S}, null, 1); },
    importJSON: function (text) {
      var o = JSON.parse(text); var d = o && o.data ? o.data : o;
      if (!d || !d.settings || !d.tasks) throw new Error("This file is not a Finals HQ backup.");
      F.store.rebase(); localStorage.setItem(KEY, JSON.stringify(d)); F.store.load(); F.store.save(); if (F.store.onSave) F.store.onSave();
    },
    /* Programming (Coding Gym) progress only: export / import / reset without touching anything else. */
    exportGym: function () { return JSON.stringify({app: "Finals HQ", kind: "coding-gym-progress", version: (F.S.gym && F.S.gym.v) || 1, exported: new Date().toISOString(), gym: F.S.gym}, null, 1); },
    importGym: function (text) {
      var o; try { o = JSON.parse(text); } catch (e) { throw new Error("This file is not valid JSON."); }
      var g = o && o.kind === "coding-gym-progress" ? o.gym : (o && o.data && o.data.gym) || null;
      if (!g || typeof g !== "object" || !g.ex || typeof g.ex !== "object" || !Array.isArray(g.log)) throw new Error("This file has no Coding Gym progress (expected a Finals HQ “coding-gym-progress” export or a full backup).");
      F.store.rebase(); F.S.gym = g; if (F.G && F.G.ensure) F.G.ensure(F.S); F.store.save();
    },
    resetSubject: function (sub) {
      if (F.Cloud && F.Cloud.state.on) throw new Error("Cloud sync is on, so the data would come back from your account. Turn off sync on the Sync page first.");
      try { F.DB.snapshot("Before reset: " + sub, JSON.stringify(S), false); } catch (e) {} // recoverable
      var b = fresh();
      if (sub === "all") { S = b; F.S = S; if (F.G && F.G.ensure) F.G.ensure(S); F.store.save(); return; }
      if (sub === "prog") { S.gym = null; if (F.G && F.G.ensure) F.G.ensure(S); F.store.save(); return; }
      var qsub = {stats: "stats"}[sub];
      if (qsub) {
        S.attempts = S.attempts.filter(function (a) { return a.subject !== qsub; });
        S.examHistory = S.examHistory.filter(function (e) { return e.subject !== qsub; });
        Object.keys(S.mistakes).forEach(function (k) { if (S.mistakes[k].subject === qsub) delete S.mistakes[k]; });
        Object.keys(S.cards).forEach(function (k) { if (k.indexOf(qsub === "stats" ? "sc-" : qsub === "prog" ? "pc-" : "pf-") === 0) delete S.cards[k]; });
        if (S.activeExam && S.activeExam.subject === qsub) S.activeExam = null;
      }
      if (sub === "timer") { S.sessions = []; S.timer = null; }
      if (sub === "plan") { S.tasks = b.tasks; S.deadlines = b.deadlines; S.commitments = b.commitments; S.protected = b.protected; }
      F.store.save();
    }
  };
  /* while typing: saved on this device about four times a second, also when you never pause (a debounce would wait for the pause) */
  var soonT = 0; F.store.saveSoon = function () { if (!soonT) soonT = setTimeout(F.store.flush, 250); };
  F.store.flush = function () { if (!soonT) return; clearTimeout(soonT); soonT = 0; F.store.save(); };
  window.addEventListener("pagehide", F.store.flush); document.addEventListener("visibilitychange", function () { if (document.hidden) F.store.flush(); });

  /* ---------- UI helpers ---------- */
  var ui = F.ui = {};
  ui.toast = function (msg, kind) {
    var w = document.getElementById("toasts"), d = document.createElement("div");
    d.className = "toast " + (kind || ""); d.textContent = msg; d.setAttribute("role", "status"); w.appendChild(d);
    setTimeout(function () { d.classList.add("out"); setTimeout(function () { d.remove(); }, 300); }, 3200);
  };
  ui.modal = function (title, bodyHtml, opts) {
    opts = opts || {};
    var bg = document.createElement("div"); bg.className = "modal-bg";
    bg.innerHTML = '<div class="modal ' + (opts.wide ? "wide" : "") + '" role="dialog" aria-modal="true" aria-label="' + U.esc(title) + '"><div class="modal-h"><h3>' + U.esc(title) + '</h3><button class="icon-btn" data-close aria-label="Close">✕</button></div><div class="modal-b">' + bodyHtml + "</div></div>";
    document.body.appendChild(bg);
    function close() { bg.remove(); document.removeEventListener("keydown", esc); if (opts.onClose) opts.onClose(); }
    function esc(e) { if (e.key === "Escape") close(); }
    bg.addEventListener("click", function (e) { if (e.target === bg || e.target.hasAttribute("data-close")) close(); });
    document.addEventListener("keydown", esc);
    var f = bg.querySelector("input,textarea,select,button:not([data-close])"); if (f) setTimeout(function () { f.focus(); }, 30);
    return {el: bg.querySelector(".modal"), close: close};
  };
  ui.confirm = function (msg, yes) {
    var m = ui.modal("Please confirm", "<p>" + U.esc(msg) + '</p><div class="row end"><button class="btn" data-close>Cancel</button><button class="btn danger" id="cfYes">Yes</button></div>');
    m.el.querySelector("#cfYes").onclick = function () { m.close(); yes(); };
  };
  ui.badge = function (sub) { var s = F.subjects[sub] || F.subjects.general; return '<span class="sbadge s-' + sub + '">' + U.esc(s.short) + "</span>"; };
  ui.src = function (src) { return src === "prof" ? '<span class="src prof" title="From your professor\'s materials or assigned reading">Course material</span>' : src === "mixed" ? '<span class="src mixed" title="Course topic with supplementary explanation">Course + supplementary</span>' : '<span class="src supp" title="Supplementary explanation — not confirmed as exam-required">Supplementary</span>'; };
  ui.bar = function (frac, cls) { frac = Math.max(0, Math.min(1, frac || 0)); return '<div class="bar ' + (cls || "") + '"><i style="width:' + (frac * 100).toFixed(1) + '%"></i></div>'; };
  /* big friendly choices: [{ico, title, sub, href}] */
  ui.tiles = function (list, cls) {
    return '<div class="tiles ' + (cls || "") + '">' + list.map(function (t) {
      return '<a class="tile' + (t.main ? " main" : "") + '" href="' + t.href + '"><span class="tile-ico" aria-hidden="true">' + t.ico + '</span><span class="tile-t">' + U.esc(t.title) + "</span>" + (t.sub ? '<span class="tile-s">' + U.esc(t.sub) + "</span>" : "") + "</a>";
    }).join("") + "</div>";
  };
  /* fold secondary information away */
  ui.more = function (title, html, open) { return '<details class="more"' + (open ? " open" : "") + "><summary>" + title + '</summary><div class="more-b">' + html + "</div></details>"; };
  /* one clear next step */
  ui.next = function (title, why, href, btn) {
    return '<a class="next-step" href="' + href + '"><span class="ns-l">Your next step</span><span class="ns-t">' + U.esc(title) + "</span>" + (why ? '<span class="ns-w">' + U.esc(why) + "</span>" : "") + '<span class="btn primary">' + (btn || "Let’s go →") + "</span></a>";
  };
  /* formula card: real stacked math; "why" hidden until asked */
  F.formulaHtml = function (f) {
    var m = f.f.indexOf("⟪") >= 0 ? U.md(f.f) : F.math(f.f, true);
    return '<div class="formula"><div class="fx-name">' + U.esc(f.name) + '</div><div class="fx">' + m + "</div>" + (f.when ? '<div class="small"><strong>Use it when:</strong> ' + U.esc(f.when) + "</div>" : "") + (f.why ? '<details class="why"><summary>Why does it work?</summary><div class="small">' + U.esc(f.why) + "</div></details>" : "") + "</div>";
  };
  ui.tabs = function (tabs, active, base) {
    return '<div class="tabs" role="tablist">' + tabs.map(function (t) { return '<a role="tab" aria-selected="' + (t[0] === active) + '" class="tab ' + (t[0] === active ? "on" : "") + '" href="' + base + "?tab=" + t[0] + '">' + U.esc(t[1]) + "</a>"; }).join("") + "</div>";
  };

  /* ---------- router ---------- */
  F.views = F.views || {};
  F.route = {name: "dashboard", q: {}};
  F.go = function (hash) { if (location.hash === hash) F.render(); else location.hash = hash; };
  F.render = function () {
    var h = location.hash || "#/dashboard", name = h.replace(/^#\//, "").split("?")[0] || "dashboard";
    if (!F.views[name]) name = "dashboard";
    F.route = {name: name, q: U.qs(h)};
    var main = document.getElementById("main");
    main.classList.remove("quiet");
    if (F.cleanup) { try { F.cleanup(); } catch (e) {} F.cleanup = null; }
    document.querySelectorAll(".nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-r") === name); a.setAttribute("aria-current", a.getAttribute("data-r") === name ? "page" : "false"); });
    var nm = document.querySelector(".nav-more"); if (nm && nm.querySelector("a.on")) nm.open = true;
    document.body.setAttribute("data-page", name === "exams" && F.route.q.subject ? "exams" : name);
    try { F.views[name](main, F.route.q); F.decorate(main, name); }
    catch (e) { console.error(e); main.innerHTML = '<div class="card bad"><h2>Something went wrong</h2><p>' + U.esc(e.message) + '</p><p class="muted">Your data is safe. Try another page or export a backup from Settings.</p></div>'; }
    main.focus({preventScroll: true});
    if (window.innerWidth < 900) document.body.classList.remove("nav-open");
  };

  /* Draw the open page again with newer data so that nobody notices: same scroll positions, same open sections, same field with the
     same cursor, no entry animation. Used when data arrives from another device or tab. */
  F.redraw = function () {
    var main = document.getElementById("main"), wrap = document.querySelector(".wrap"), FIELDS = "input,textarea,select", a = document.activeElement, pos = [];
    F.store.flush(); if (!main) return F.render();
    function path(e) { var p = []; while (e && e !== main) { p.unshift([].indexOf.call(e.parentNode.children, e)); e = e.parentNode; } return p; }
    function at(p) { return p.reduce(function (e, i) { return e && e.children[i]; }, main); }
    function list(q) { return [].slice.call(main.querySelectorAll(q)); }
    var y = wrap ? wrap.scrollTop : 0, wy = window.scrollY || 0; list("*").forEach(function (e) { if (e.scrollTop || e.scrollLeft) pos.push([path(e), e.scrollTop, e.scrollLeft]); });
    var det = list("details").map(function (d) { return d.open; }), f = null;
    if (a && a !== main && main.contains(a) && !a.closest(".CodeMirror")) { f = {id: a.id, i: list(FIELDS).indexOf(a), n: list(FIELDS).length, p: path(a)}; try { f.s = a.selectionStart; f.e = a.selectionEnd; } catch (x) {} }
    var cm = a && a.closest && a.closest(".CodeMirror"), cur = cm && cm.CodeMirror && cm.CodeMirror.getCursor();
    main.style.minHeight = main.offsetHeight + "px"; F.render(); main.classList.add("quiet");
    var d2 = list("details"); if (d2.length === det.length) d2.forEach(function (d, i) { d.open = det[i]; });
    var n = f && (f.id && document.getElementById(f.id) || (f.i >= 0 && f.n === list(FIELDS).length ? list(FIELDS)[f.i] : at(f.p)));
    if (n && n.focus) { n.focus({preventScroll: true}); if (f.s != null) try { n.setSelectionRange(f.s, f.e); } catch (x) {} }
    if (cur) { var c2 = main.querySelector(".CodeMirror"); if (c2 && c2.CodeMirror) { c2.CodeMirror.focus(); c2.CodeMirror.setCursor(cur); } }
    function scroll() { if (wrap) wrap.scrollTop = y; if (window.scrollTo) window.scrollTo(0, wy); pos.forEach(function (p) { var e = at(p[0]); if (e) { e.scrollTop = p[1]; e.scrollLeft = p[2]; } }); }
    scroll(); requestAnimationFrame(function () { main.style.minHeight = ""; scroll(); });
  };

  /* ---------- friendly page heroes ---------- */
  var HERO = {
    planner: ["🗓️", "One block at a time — the plan does the worrying for you."],
    timer: ["⏳", "Just start 25 minutes. Momentum does the rest."],
    stats: ["📊", "Every test is the same four steps. You can learn this."],
    prog: ["🐍", "Write it, run it, fix it. Every passing test is real progress."],
    library: ["📚", "Everything you need to learn, in one place."],
    exams: ["🎯", "Practise under pressure now so the real one feels familiar."],
    mistakes: ["🔁", "Every mistake here is a point you’ll win back."],
    flashcards: ["🃏", "A few minutes a day beats one long night of cramming."],
    analytics: ["🌱", "See how far you’ve come — and what’s next."],
    sync: ["☁️", "Start on one device, continue on another."],
    settings: ["🎨", "Make Finals HQ yours."]
  };
  F.decorate = function (main, name) {
    var ph = main.querySelector(".page-h"), hx = HERO[name];
    if (!ph || !hx || ph.querySelector(".hero-ico")) return;
    var first = ph.firstElementChild, h1 = first && first.querySelector("h1");
    if (!h1) return;
    var top = document.createElement("div"); top.className = "hero-top";
    var ico = document.createElement("span"); ico.className = "hero-ico"; ico.setAttribute("aria-hidden", "true"); ico.textContent = hx[0];
    var box = document.createElement("div"); h1.parentNode.insertBefore(top, h1); box.appendChild(h1);
    var tg = document.createElement("div"); tg.className = "tagline"; tg.textContent = hx[1]; box.appendChild(tg);
    top.appendChild(ico); top.appendChild(box);
    var dl = {stats: "stats-exam", prog: "prog-exam"}[name], d = dl && F.P.deadline(dl);
    if (d) { var chip = document.createElement("div"); chip.className = "cheer"; chip.innerHTML = '<span class="chip">⏰ ' + (d.done ? "Done ✓" : d.date ? U.esc(U.dayName(d.date)) + (d.time ? " · " + U.fmt12(d.time) : "") + " · in " + U.countdown(U.deadlineDate(d)) : "Date not set yet") + "</span>"; box.appendChild(chip); }
  };

  /* ---------- celebrations ---------- */
  F.celebrate = function (msg) {
    if (msg) F.ui.toast(msg, "good");
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var c = document.createElement("canvas"); c.className = "confetti"; document.body.appendChild(c);
    var W = c.width = innerWidth, H = c.height = innerHeight, ctx = c.getContext("2d");
    var cols = ["#ff7a59", "#ffd166", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8c4"], ps = [];
    for (var i = 0; i < 140; i++) ps.push({x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 13 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[i % cols.length]});
    var t0 = performance.now();
    (function fr(t) {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(function (p) { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (t - t0 < 2600) requestAnimationFrame(fr); else c.remove();
    })(t0);
  };
})();

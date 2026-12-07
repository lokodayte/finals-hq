/* Shared components: question renderer, code editor, optional Python runner (Pyodide), task modal. */
(function () {
  var F = FHQ, U = F.u, E = F.E;
  var C = F.C = {};

  /* ---------- code editor (textarea over highlighted <pre>) ---------- */
  C.editor = function (host, value, onInput, opts) {
    opts = opts || {};
    host.innerHTML = '<div class="editor"><pre aria-hidden="true"><code></code></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="' + U.esc(opts.label || "Code editor") + '"></textarea></div>';
    var ta = host.querySelector("textarea"), code = host.querySelector("code"), pre = host.querySelector("pre");
    ta.value = value || "";
    if (opts.rows) ta.rows = opts.rows; else ta.rows = Math.max(8, (value || "").split("\n").length + 2);
    function paint() { code.innerHTML = F.hl(ta.value) + "\n"; pre.style.height = ta.offsetHeight + "px"; pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; }
    ta.addEventListener("input", function () { paint(); if (onInput) onInput(ta.value); });
    ta.addEventListener("scroll", function () { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; });
    ta.addEventListener("keydown", function (e) {
      if (e.key === "Tab") {
        e.preventDefault(); var s = ta.selectionStart, en = ta.selectionEnd;
        if (e.shiftKey) { var ls = ta.value.lastIndexOf("\n", s - 1) + 1; if (ta.value.substr(ls, 4) === "    ") { ta.value = ta.value.slice(0, ls) + ta.value.slice(ls + 4); ta.selectionStart = ta.selectionEnd = Math.max(ls, s - 4); } }
        else { ta.value = ta.value.slice(0, s) + "    " + ta.value.slice(en); ta.selectionStart = ta.selectionEnd = s + 4; }
        paint(); if (onInput) onInput(ta.value);
      } else if (e.key === "Enter") {
        var st = ta.selectionStart, lineStart = ta.value.lastIndexOf("\n", st - 1) + 1, line = ta.value.slice(lineStart, st);
        var ind = line.match(/^\s*/)[0] + (/:\s*$/.test(line) ? "    " : "");
        e.preventDefault(); ta.value = ta.value.slice(0, st) + "\n" + ind + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = st + 1 + ind.length; paint(); if (onInput) onInput(ta.value);
      }
    });
    if (window.ResizeObserver) new ResizeObserver(paint).observe(ta);
    setTimeout(paint, 0); paint();
    return {get: function () { return ta.value; }, set: function (v) { ta.value = v; paint(); }, ta: ta};
  };

  /* ---------- optional Python runner (Pyodide from CDN, in a Worker so infinite loops can be killed) ---------- */
  var PY_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
  var worker = null, ready = false, loading = null, reqId = 0, pending = {};
  var WORKER_SRC = [
    "var URL_ = '" + PY_URL + "';",
    "self.onmessage = async function (e) {",
    "  var m = e.data;",
    "  try {",
    "    if (!self.py) { importScripts(URL_ + 'pyodide.js'); self.py = await loadPyodide({indexURL: URL_}); }",
    "    if (m.init) { postMessage({id: m.id, ok: true}); return; }",
    "    var out = []; self.py.setStdout({batched: function (s) { out.push(s); }}); self.py.setStderr({batched: function (s) { out.push(s); }});",
    "    self.py.FS.mkdirTree('/work'); self.py.runPython(\"import os, sys; os.chdir('/work'); sys.path.insert(0, '/work') if '/work' not in sys.path else None\");",
    "    self.py.FS.readdir('/work').forEach(function (n) { if (n !== '.' && n !== '..') { try { self.py.FS.unlink('/work/' + n); } catch (e) {} } });",
    "    if (m.files) for (var k in m.files) self.py.FS.writeFile('/work/' + k, m.files[k]);",
    "    self.py.runPython(\"import sys; import importlib; importlib.invalidate_caches(); [sys.modules.pop(n) for n in list(sys.modules) if n.startswith('marist_exchange')]\");",
    "    var err = null; try { self.py.runPython(m.code); } catch (ex) { var lines = String(ex.message || ex).trim().split('\\n'); err = lines[lines.length - 1]; }",
    "    postMessage({id: m.id, ok: true, out: out.join('\\n'), err: err});",
    "  } catch (ex) { postMessage({id: m.id, ok: false, fatal: String(ex && ex.message || ex)}); }",
    "};"].join("\n");
  C.py = {
    ready: function () { return ready; },
    load: function () {
      if (ready) return Promise.resolve();
      if (loading) return loading;
      loading = new Promise(function (res, rej) {
        try { worker = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], {type: "text/javascript"}))); }
        catch (e) { loading = null; rej(new Error("This browser blocked the code runner.")); return; }
        worker.onmessage = function (e) { var p = pending[e.data.id]; if (p) { delete pending[e.data.id]; p(e.data); } };
        var id = ++reqId; pending[id] = function (d) { if (d.ok) { ready = true; res(); } else { loading = null; worker.terminate(); worker = null; rej(new Error(d.fatal || "Could not load Python")); } };
        worker.postMessage({id: id, init: true});
      });
      return loading;
    },
    run: function (code, opts) {
      opts = opts || {};
      return C.py.load().then(function () {
        return new Promise(function (res) {
          var id = ++reqId, files = {};
          if (opts.exchange) {
            files["marist_exchange_baseline_code.py"] = F.projectAssets.baseline;
            files["Members.csv"] = "SA100,Super Admin,super.admin@marist.edu,2bb80d537b1da3e38bd30361aa855686bde0eacd7162fef6a25fe97bf527a25b,SuperAdmin,approved\n";
            files["Items.csv"] = opts.items || "";
            code = "from marist_exchange_baseline_code import *\nLoadMembers()\nLoadItems()\n" + code;
          }
          var timer = setTimeout(function () { delete pending[id]; worker.terminate(); worker = null; ready = false; loading = null; res({out: "", err: "Stopped after 10 s (infinite loop?). The runner will reload next time."}); }, opts.timeout || 10000);
          pending[id] = function (d) { clearTimeout(timer); res(d.ok ? {out: d.out || "", err: d.err} : {out: "", err: d.fatal}); };
          worker.postMessage({id: id, code: code, files: files});
        });
      });
    }
  };

  /* ---------- question renderer ----------
     opts: mode 'learn' | 'sim' | 'review'; resp (object, mutated); onChange(); onRecord(grade); recorded (bool) */
  C.question = function (host, q, opts) {
    var md = function (x) { return U.md(x, {math: q.subject === "stats"}); };
    opts = opts || {}; var resp = opts.resp || {}, mode = opts.mode || "learn", checked = mode === "review" || !!opts.checked;
    var sub = q.subject;
    function changed() { if (opts.onChange) opts.onChange(resp); }
    function render() {
      var h = '<div class="q fade-in"><div class="row between"><div class="row">' + F.ui.badge(sub) + '<span class="pill">' + U.esc(E.topicName(sub, q.topic)) + '</span><span class="pill">' + ["", "Basic", "Standard", "Challenging"][q.diff || 2] + "</span>" + F.ui.src(q.source) + "</div>" +
        '<span class="tiny muted">' + U.esc(q.id) + "</span></div><h3 style=\"margin-top:.5rem\">" + U.esc(q.title) + "</h3>" +
        (q.stem ? '<div class="q-stem">' + md(q.stem) + "</div>" : "");
      q.parts.forEach(function (p, i) { h += '<div class="part" data-i="' + i + '">' + partHtml(p, i) + "</div>"; });
      if (mode === "learn" && !checked) h += '<div class="row" style="margin-top:.6rem"><button class="btn primary" data-act="check">Check answer</button><span class="tiny muted">Enter to check in short answers</span></div>';
      if (checked && mode !== "sim") h += '<details class="sol" ' + (mode === "learn" ? "open" : "") + "><summary><strong>Full solution</strong></summary>" + md(q.solution) + "</details>";
      if (checked && mode === "learn" && needsSelf()) h += '<div class="notice info small">Rate your written/code answer with the rubric above, then press <strong>Save self-assessment</strong>.</div><button class="btn primary" data-act="saveself">Save self-assessment</button>';
      h += "</div>";
      host.innerHTML = h; wire();
      if (sub === "phil" && F.gloss) F.gloss(host, {wordsOnly: !checked});
    }
    function needsSelf() { return q.parts.some(function (p, i) { return (p.type === "written" || (p.type === "code" && !(resp[i] && resp[i].tests === true))) && !(resp[i] && resp[i].checks && resp[i].selfSaved); }); }
    function fb(p, i) {
      if (!checked || p.type === "written" || p.type === "code") return "";
      var g = E.gradePart(p, resp[i]);
      var ok = g.score === 1;
      var t = ok ? "✓ Correct" : (g.blank ? "Not answered. " : "✗ Not quite. ") + "Correct answer: " + (p.type === "output" || p.type === "order" ? "" : "<strong>" + U.esc(E.correctText(p)) + "</strong>");
      if (!ok && (p.type === "output" || p.type === "order")) t += '<pre class="code">' + U.esc(E.correctText(p)) + "</pre>";
      if (p.type === "tf" && p.why) t += '<div class="small" style="margin-top:.25rem">' + md(p.why) + "</div>";
      return '<div class="fb ' + (ok ? "ok" : "no") + '">' + t + "</div>";
    }
    function partHtml(p, i) {
      var r = resp[i], dis = checked ? " disabled" : "", h = p.prompt ? '<div class="p-prompt">' + md(p.prompt) + "</div>" : "";
      if (p.code) h += '<pre class="code"><code>' + F.hl(p.code) + "</code></pre>";
      if (p.type === "mcq") {
        h += '<div class="choices" role="radiogroup">' + p.choices.map(function (c, k) {
          var cls = r === k ? " sel" : ""; if (checked) { if (k === p.answer) cls += " right"; else if (r === k) cls += " wrong"; }
          var isCode = /\n/.test(c) || /^[\w.]+\(|^\s*(def|print|for|if|class)\b/.test(c);
          return '<label class="choice' + cls + '"><input type="radio" name="q' + q.id + "-" + i + '" value="' + k + '"' + (r === k ? " checked" : "") + dis + "><span>" + (isCode ? '<code style="white-space:pre-wrap">' + U.esc(c) + "</code>" : md(c).replace(/^<p>|<\/p>$/g, "")) + "</span></label>";
        }).join("") + "</div>";
      } else if (p.type === "tf") {
        h += '<div class="choices" role="radiogroup">' + [true, false].map(function (v) {
          var cls = r === v ? " sel" : ""; if (checked) { if (v === p.answer) cls += " right"; else if (r === v) cls += " wrong"; }
          return '<label class="choice' + cls + '"><input type="radio" name="q' + q.id + "-" + i + '" value="' + v + '"' + (r === v ? " checked" : "") + dis + "><span>" + (v ? "True" : "False") + "</span></label>";
        }).join("") + "</div>";
      } else if (p.type === "num") {
        h += '<div class="row"><input type="text" inputmode="decimal" class="num-in" value="' + U.esc(r == null ? "" : r) + '" placeholder="Your answer"' + dis + ' aria-label="Numeric answer" style="width:11rem">' + (p.unit ? '<span class="muted small">' + U.esc(p.unit) + "</span>" : "") +
          (mode === "learn" && p.hint && !checked ? ' <button class="btn sm" data-act="hint" data-i="' + i + '">Hint</button>' : "") + "</div><div class=\"hint-box small muted\"></div>";
      } else if (p.type === "output") {
        h += '<textarea class="out-in mono" rows="' + Math.max(2, String(p.answer).split("\n").length + 1) + '" placeholder="Type the exact output (one line per print)"' + dis + ' aria-label="Predicted output">' + U.esc(r || "") + "</textarea>" +
          (mode === "learn" && p.hint && !checked ? '<button class="btn sm" data-act="hint" data-i="' + i + '">Hint</button><div class="hint-box small muted"></div>' : "");
      } else if (p.type === "order") {
        var cur = Array.isArray(r) ? r : (resp["o" + i] || (resp["o" + i] = U.shuffle(p.lines.map(function (_, k) { return k; }))));
        h += '<ol class="order-list">' + cur.map(function (li, pos) {
          return '<li><span>' + U.esc(p.lines[li]) + "</span>" + (checked ? "" : '<button class="btn sm" data-act="up" data-i="' + i + '" data-p="' + pos + '" aria-label="Move up">↑</button><button class="btn sm" data-act="down" data-i="' + i + '" data-p="' + pos + '" aria-label="Move down">↓</button>') + "</li>";
        }).join("") + "</ol>" + (checked ? "" : '<div class="tiny muted">Use ↑ ↓ to order the statements. ' + (Array.isArray(r) ? "<strong>Order saved.</strong>" : '<button class="btn sm" data-act="keep" data-i="' + i + '">This order is my answer</button>') + "</div>");
      } else if (p.type === "written") {
        var txt = r && r.text || "";
        h += '<textarea class="wr-in" rows="' + (q.kind === "essay" ? 12 : 5) + '" placeholder="Write your answer in your own words…"' + (checked && mode === "review" ? " disabled" : "") + ' aria-label="Written answer">' + U.esc(txt) + '</textarea><div class="tiny muted">' + U.words(txt) + " words</div>";
        if (checked) h += selfBlock(p, i, "Model answer", p.model);
      } else if (p.type === "code") {
        h += '<div class="ed-host"></div><div class="row" style="margin-top:.4rem">' +
          '<button class="btn sm" data-act="runtests" data-i="' + i + '">▶ Run tests (real Python)</button>' +
          '<span class="tiny muted">' + (C.py.ready() ? "Python ready." : "First run downloads Python (~10 MB, needs internet once).") + " Your code is never auto-judged by keywords.</span></div><div class=\"run-out\"></div>";
        if (checked) h += selfBlock(p, i, "Reference solution", "```python\n" + p.reference + "\n```" + "\n\nTests used:\n```python\n" + p.tests + "\n```");
      }
      return h + fb(p, i);
    }
    function selfBlock(p, i, label, model) {
      var r = resp[i] || {}, checks = r.checks || p.rubric.map(function () { return false; });
      return '<div class="fb self"><strong>' + label + "</strong>" + md(model) + '<div class="sep"></div><strong>Self-assessment rubric</strong> <span class="tiny muted">(tick what your answer really does)</span>' +
        p.rubric.map(function (c, k) { return '<label class="chk"><input type="checkbox" data-rub="' + i + '" data-k="' + k + '"' + (checks[k] ? " checked" : "") + (mode === "review" && r.selfSaved && !opts.allowSelf ? " disabled" : "") + "><span>" + U.esc(c) + "</span></label>"; }).join("") + "</div>";
    }
    function wire() {
      host.querySelectorAll(".part").forEach(function (el) {
        var i = +el.getAttribute("data-i"), p = q.parts[i];
        el.querySelectorAll("input[type=radio]").forEach(function (inp) { inp.addEventListener("change", function () { resp[i] = p.type === "tf" ? inp.value === "true" : +inp.value; changed(); if (mode !== "review") render(); }); });
        var ni = el.querySelector(".num-in"); if (ni) { ni.addEventListener("input", function () { resp[i] = ni.value; changed(); }); ni.addEventListener("keydown", function (e) { if (e.key === "Enter" && mode === "learn") check(); }); }
        var oi = el.querySelector(".out-in"); if (oi) oi.addEventListener("input", function () { resp[i] = oi.value; changed(); });
        var wi = el.querySelector(".wr-in"); if (wi) wi.addEventListener("input", function () { resp[i] = resp[i] || {}; resp[i].text = wi.value; wi.nextElementSibling.textContent = U.words(wi.value) + " words"; changed(); });
        var eh = el.querySelector(".ed-host");
        if (eh) { var r0 = resp[i] || (resp[i] = {code: p.starter}); if (r0.code == null) r0.code = p.starter; C.editor(eh, r0.code, function (v) { resp[i].code = v; resp[i].tests = undefined; changed(); }, {label: "Your solution"}); }
        el.querySelectorAll("[data-rub]").forEach(function (cb) { cb.addEventListener("change", function () { resp[i] = resp[i] || {}; var arr = resp[i].checks || p.rubric.map(function () { return false; }); arr[+cb.getAttribute("data-k")] = cb.checked; resp[i].checks = arr; changed(); if (opts.onSelf) opts.onSelf(); }); });
      });
      host.querySelectorAll("[data-act]").forEach(function (b) {
        b.addEventListener("click", function () {
          var act = b.getAttribute("data-act"), i = +b.getAttribute("data-i"), p = q.parts[i];
          if (act === "check") check();
          if (act === "saveself") { q.parts.forEach(function (pp, k) { if (pp.type === "written" || pp.type === "code") { resp[k] = resp[k] || {}; if (!resp[k].checks) resp[k].checks = pp.rubric.map(function () { return false; }); resp[k].selfSaved = true; } }); recordNow(); render(); }
          if (act === "hint") { var hb = b.parentNode.parentNode.querySelector(".hint-box") || b.nextElementSibling; if (hb) hb.innerHTML = "<strong>Hint:</strong> " + md(p.hint).replace(/^<p>|<\/p>$/g, ""); }
          if (act === "up" || act === "down") { var arr = (Array.isArray(resp[i]) ? resp[i] : resp["o" + i]).slice(), pos = +b.getAttribute("data-p"), np = act === "up" ? pos - 1 : pos + 1; if (np < 0 || np >= arr.length) return; var t = arr[pos]; arr[pos] = arr[np]; arr[np] = t; resp["o" + i] = arr; resp[i] = arr; changed(); render(); }
          if (act === "keep") { resp[i] = resp["o" + i].slice(); changed(); render(); }
          if (act === "runtests") runTests(i, b);
        });
      });
    }
    function runTests(i, btn) {
      var p = q.parts[i], out = host.querySelector('.part[data-i="' + i + '"] .run-out'); resp[i] = resp[i] || {code: p.starter};
      btn.disabled = true; out.innerHTML = '<div class="console">Loading Python… (first time only)</div>';
      C.py.run(resp[i].code + "\n\n" + p.tests + "\nprint('ALL TESTS PASSED')", {exchange: p.exchange}).then(function (r) {
        var pass = !r.err && /ALL TESTS PASSED\s*$/.test(r.out);
        resp[i].tests = pass; changed();
        out.innerHTML = '<div class="console">' + U.esc((r.out || "") + (r.err ? "\n" + r.err : "")) + "</div>" + '<div class="fb ' + (pass ? "ok" : "no") + '">' + (pass ? "✓ All tests passed (run with real Python in your browser)." : "✗ Tests did not pass. " + (r.err && /AssertionError/.test(r.err) ? "An assert failed — your function returns the wrong value for one of the test cases." : "Read the error above.")) + "</div>";
        btn.disabled = false;
      }).catch(function (e) {
        out.innerHTML = '<div class="notice">Python could not load (' + U.esc(e.message) + "). You're probably offline. Use the rubric to self-check against the reference instead — this app never pretends code ran.</div>"; btn.disabled = false;
      });
    }
    var recorded = !!opts.recorded;
    function recordNow() {
      if (recorded || mode !== "learn") return;
      var g = E.gradeQ(q, resp); if (g.score == null || g.pending && needsSelf()) return;
      E.record(q, resp, opts.recMode || "learn"); recorded = true; if (opts.onRecord) opts.onRecord(g);
    }
    function check() { checked = true; render(); if (!needsSelf()) recordNow(); if (opts.onCheck) opts.onCheck(); }
    render();
    return {check: check, isChecked: function () { return checked; }, rerender: render};
  };

  /* ---------- task detail / start-task modal ---------- */
  C.taskModal = function (t, onDone) {
    var S = F.S, sub = F.subjects[t.subject] || F.subjects.general, d = t.exam ? F.P.deadline(t.exam) : null;
    var h = '<div class="row">' + F.ui.badge(t.subject) + '<span class="pill">' + U.dayName(t.date || U.today()) + "</span><span class=\"pill\">" + U.dur(t.dur) + "</span>" + (t.timed ? '<span class="pill">timed</span>' : "") + (t.movedFrom ? '<span class="pill">moved from ' + U.dayName(t.movedFrom) + "</span>" : "") + "</div>" +
      "<h2 style=\"margin-top:.6rem\">" + U.esc(t.title) + "</h2>" + (t.objective ? "<p><strong>Objective:</strong> " + U.esc(t.objective) + "</p>" : "") +
      (t.steps && t.steps.length ? "<ol>" + t.steps.map(function (s) { return "<li>" + U.esc(s) + "</li>"; }).join("") + "</ol>" : "") +
      (t.practice ? '<p class="small"><strong>Practice:</strong> ' + U.esc(t.practice) + "</p>" : "") +
      (d ? '<p class="small muted">For: ' + U.esc(d.title) + (d.date ? " · " + U.countdown(U.deadlineDate(d)) + " left" : " · date not set") + "</p>" : "") +
      '<div class="row" style="margin:.6rem 0">' + (t.link ? '<button class="btn primary" id="tmGo">▶ Start task (open material + ' + Math.min(50, t.dur) + "-min timer)</button>" : '<button class="btn primary" id="tmGo">▶ Start timer</button>') + '<button class="btn" id="tmOpen">Open material only</button></div>' +
      '<div class="sep"></div><div class="grid g2"><div><label class="f">Actual time (min)</label><input type="number" min="0" id="tmAct" value="' + (t.actual || 0) + '"></div><div><label class="f">Status</label><label class="chk"><input type="checkbox" id="tmDone"' + (t.done ? " checked" : "") + "><span>Completed</span></label></div></div>" +
      '<label class="f">Result (score, what you finished)</label><input id="tmRes" style="width:100%" value="' + U.esc(t.result || "") + '">' +
      '<label class="f">Follow-up (what to do next)</label><input id="tmFol" style="width:100%" value="' + U.esc(t.followup || "") + '">' +
      '<div class="row end" style="margin-top:.8rem"><button class="btn" id="tmEdit">Edit task</button><button class="btn primary" id="tmSave">Save</button></div>';
    var m = F.ui.modal("Task", h);
    function save() { t.actual = +m.el.querySelector("#tmAct").value || 0; var wasDone = t.done; t.done = m.el.querySelector("#tmDone").checked; t.result = m.el.querySelector("#tmRes").value; t.followup = m.el.querySelector("#tmFol").value; if (t.done && !wasDone) t.doneAt = Date.now(); F.store.save(); }
    m.el.querySelector("#tmSave").onclick = function () { save(); m.close(); if (t.done) { var next = F.P.topTasks(U.today(), 1)[0]; F.ui.toast(next ? "Nice. Next: " + next.title : "Task saved", "good"); } if (onDone) onDone(); else F.render(); };
    m.el.querySelector("#tmGo").onclick = function () { save(); F.T.start(Math.min(50, t.dur), t.subject, t.id, "focus"); m.close(); if (t.link) F.go(t.link); else F.go("#/timer"); };
    m.el.querySelector("#tmOpen").onclick = function () { save(); m.close(); if (t.link) F.go(t.link); };
    m.el.querySelector("#tmEdit").onclick = function () { m.close(); C.taskEditor(t, onDone); };
  };
  C.taskEditor = function (t, onDone) {
    var isNew = !t; t = t || {id: U.uid("t"), date: U.today(), subject: "stats", dur: 50, title: "", objective: "", steps: [], link: "", priority: 2, kind: "study", exam: "", start: "", done: false, actual: 0, result: "", followup: "", origin: "user"};
    var subs = Object.keys(F.subjects).map(function (k) { return '<option value="' + k + '"' + (t.subject === k ? " selected" : "") + ">" + F.subjects[k].name + "</option>"; }).join("");
    var exs = '<option value="">—</option>' + F.S.deadlines.map(function (d) { return '<option value="' + d.id + '"' + (t.exam === d.id ? " selected" : "") + ">" + U.esc(d.title) + "</option>"; }).join("");
    var h = '<label class="f">Title (be specific)</label><input id="teTitle" style="width:100%" value="' + U.esc(t.title) + '" placeholder="e.g. Complete 8 two-tailed t-test problems">' +
      '<div class="grid g3"><div><label class="f">Subject</label><select id="teSub">' + subs + '</select></div><div><label class="f">Date (empty = backlog)</label><input type="date" id="teDate" value="' + (t.date || "") + '"></div><div><label class="f">Start (optional)</label><input type="time" id="teStart" value="' + (t.start || "") + '"></div>' +
      '<div><label class="f">Minutes</label><input type="number" id="teDur" min="5" step="5" value="' + t.dur + '"></div><div><label class="f">Priority</label><select id="tePri"><option value="1"' + (t.priority == 1 ? " selected" : "") + '>High</option><option value="2"' + (t.priority == 2 ? " selected" : "") + '>Medium</option><option value="3"' + (t.priority == 3 ? " selected" : "") + '>Low</option></select></div><div><label class="f">For exam/deadline</label><select id="teEx">' + exs + "</select></div></div>" +
      '<label class="f">Objective</label><input id="teObj" style="width:100%" value="' + U.esc(t.objective) + '">' +
      '<label class="f">Steps (one per line)</label><textarea id="teSteps" rows="4">' + U.esc((t.steps || []).join("\n")) + "</textarea>" +
      '<label class="f">Linked material (app link, e.g. #/exams?start=weak&subject=stats)</label><input id="teLink" style="width:100%" value="' + U.esc(t.link) + '">' +
      '<label class="chk"><input type="checkbox" id="teTimed"' + (t.timed ? " checked" : "") + "><span>Timed exam block (no breaks inserted)</span></label>" +
      '<div class="row between" style="margin-top:.8rem">' + (isNew ? "<span></span>" : '<button class="btn danger" id="teDel">Delete</button>') + '<div class="row"><button class="btn" data-close>Cancel</button><button class="btn primary" id="teSave">Save</button></div></div>';
    var m = F.ui.modal(isNew ? "Add task" : "Edit task", h);
    m.el.querySelector("#teSave").onclick = function () {
      var title = m.el.querySelector("#teTitle").value.trim(); if (!title) { F.ui.toast("Give the task a specific title", "bad"); return; }
      t.title = title; t.subject = m.el.querySelector("#teSub").value; t.date = m.el.querySelector("#teDate").value; t.start = m.el.querySelector("#teStart").value;
      t.dur = Math.max(5, +m.el.querySelector("#teDur").value || 30); t.priority = +m.el.querySelector("#tePri").value; t.exam = m.el.querySelector("#teEx").value;
      t.objective = m.el.querySelector("#teObj").value; t.steps = m.el.querySelector("#teSteps").value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
      t.link = m.el.querySelector("#teLink").value.trim(); t.timed = m.el.querySelector("#teTimed").checked;
      if (isNew) F.S.tasks.push(t); F.store.save(); m.close();
      if (t.date && F.P.load(t.date) > F.S.settings.dailyCap) F.ui.toast("Heads-up: " + U.dayName(t.date) + " is now over your " + U.dur(F.S.settings.dailyCap) + " daily study cap.", "bad");
      if (onDone) onDone(); else F.render();
    };
    var del = m.el.querySelector("#teDel");
    if (del) del.onclick = function () { F.ui.confirm("Delete “" + t.title + "”?", function () { F.S.tasks = F.S.tasks.filter(function (x) { return x !== t; }); F.store.save(); m.close(); if (onDone) onDone(); else F.render(); }); };
  };

  C.taskRow = function (t, opts) {
    opts = opts || {};
    return '<div class="task s-' + t.subject + (t.done ? " done" : "") + '" data-task="' + t.id + '"><input type="checkbox" data-tdone="' + t.id + '"' + (t.done ? " checked" : "") + ' aria-label="Mark done"><div style="flex:1;min-width:0"><div class="t-title">' + U.esc(t.title) + '</div><div class="t-meta">' + F.ui.badge(t.subject) + " " + (opts.time ? U.esc(opts.time) + " · " : "") + U.dur(t.dur) + (t.actual ? " · done " + U.dur(t.actual) : "") + (t.movedFrom ? " · moved" : "") + "</div></div>" +
      (t.done ? "" : '<button class="btn sm primary" data-tstart="' + t.id + '">Start</button>') + '<button class="btn sm" data-topen="' + t.id + '" aria-label="Open task">⋯</button></div>';
  };
  C.wireTasks = function (root, rerender) {
    function find(id) { return F.S.tasks.filter(function (x) { return x.id === id; })[0]; }
    root.querySelectorAll("[data-tdone]").forEach(function (cb) { cb.addEventListener("change", function () { var t = find(cb.getAttribute("data-tdone")); t.done = cb.checked; if (t.done) t.doneAt = Date.now(); F.store.save(); if (t.done) { var nx = F.P.topTasks(U.today(), 1)[0]; var left = F.P.topTasks(U.today(), 1).length; if (!left) F.celebrate("All of today’s tasks are done — fantastic! 🎉"); else F.ui.toast("Nice work! ✓ Next: " + nx.title, "good"); } (rerender || F.render)(); }); });
    root.querySelectorAll("[data-topen]").forEach(function (b) { b.addEventListener("click", function () { C.taskModal(find(b.getAttribute("data-topen")), rerender); }); });
    root.querySelectorAll("[data-tstart]").forEach(function (b) { b.addEventListener("click", function () { var t = find(b.getAttribute("data-tstart")); F.T.start(Math.min(50, t.dur), t.subject, t.id, "focus"); F.ui.toast("Timer started: " + Math.min(50, t.dur) + " min"); if (t.link) F.go(t.link); else F.go("#/timer"); }); });
  };
})();

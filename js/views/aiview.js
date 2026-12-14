/* Results dashboard + whole-test AI export + AI grading import (all assessments). Logic lives in js/assess.js. */
(function () {
  var F = FHQ, U = F.u, esc = U.esc, A = F.AS, P = F.ASview = {};
  function pc(x) { return x == null ? "—" : Math.round(x * 100) + "%"; }
  function when(t) { return new Date(t).toLocaleString([], {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}); }
  P.chip = function (st) { var s = A.STATUS[st] || A.STATUS.review; return '<span class="as-chip ' + (A.STATUS[st] ? st : "review") + '">' + s[0] + " " + s[1] + "</span>"; };
  function inProgress(at) { return !at.finished && (at.kind === "mock" || at.kind === "quiz"); }

  /* one part: the AI's verdict (if any) and the automatic one, side by side */
  P.partAI = function (p) {
    if (!p.ai) return ""; var x = p.ai;
    return '<div class="as-ai"><span class="gtag ai">AI review</span> ' + P.chip(x.st === "needs_review" ? "review" : x.st) + " " + A.pts(x.pts) + " of " + A.pts(x.max) + " points" + (x.why ? '<div class="as-why">' + esc(x.why) + "</div>" : "") +
      (x.keyOk === false ? '<div class="small"><strong>The AI disagrees with the answer key.</strong>' + (x.fix ? " Its answer: " + esc(x.fix) : "") + " Check this one yourself or ask your professor.</div>" : "") + "</div>";
  };
  function partRow(q, p) {
    var h = '<div class="as-part"><div class="row between"><div><strong>' + esc(p.label) + "</strong> " + esc(p.prompt) + '</div><div class="as-pt">' + P.chip(p.status) + ' <span class="small muted">' + A.pts(p.earned) + (p.pending ? " to " + A.pts(p.earned + p.pending) : "") + " / " + p.points + "</span></div></div>";
    if (p.reason && !p.ai) h += '<div class="small">' + esc(p.reason) + "</div>";
    h += P.partAI(p);
    h += p.items.map(function (it) {
      return '<div class="as-item small"><div>' + (p.items.length > 1 || it.type === "written" ? "<strong>" + esc(it.label) + ":</strong> " : "") + (it.answer ? "<code>" + esc(it.answer) + "</code>" : '<span class="muted">' + (it.type === "written" && it.status === "review" ? "handwritten" : "no answer") + "</span>") + (it.optional ? ' <span class="tiny muted">(extra step, not scored)</span>' : "") + "</div>" +
        '<div class="muted">' + (it.status !== p.status || p.items.length > 1 ? (A.STATUS[it.status] || ["", it.status])[0] + " " : "") + '<span class="gtag ' + (it.self ? "self" : "auto") + '">' + (it.self ? "self-checked" : "automatic") + "</span> " + esc(it.msg) + (it.why ? " " + esc(it.why) : "") + (it.check ? " <strong>Check:</strong> " + esc(it.check) : "") + "</div></div>";
    }).join("");
    return h + "</div>";
  }
  P.breakdown = function (at) {
    return at.questions.map(function (q) {
      return '<details class="as-q"><summary><span class="as-qt"><strong>' + q.n + ".</strong> " + esc(q.title) + '</span> <span class="as-dots">' + q.parts.map(function (p) { return '<span class="as-dot ' + p.status + '" title="' + esc((p.label || "answer") + " " + A.STATUS[p.status][1]) + '">' + A.STATUS[p.status][0] + "</span>"; }).join("") + '</span> <span class="small muted">' + A.pts(q.earned) + (q.pending ? "–" + A.pts(q.earned + q.pending) : "") + " / " + q.points + "</span></summary>" + q.parts.map(function (p) { return partRow(q, p); }).join("") + "</details>";
    }).join("");
  };

  function topicHref(at, t) { return at.kind === "quiz" ? "#/exams?start=learn&subject=stats&topic=" + t : "#/stats?tab=work&start=topic&topic=" + t; }
  function dashboard(at) {
    var s = at.sum, c = s.counts, w = function (x) { return (s.total ? x / s.total * 100 : 0).toFixed(2) + "%"; }, lost = Math.max(0, s.total - s.earned - s.pending - s.open), g = at.grade;
    var rng = s.pending > 1e-6 ? pc(s.low) + " – " + pc(s.high) : pc(s.low);
    var open = s.open < s.total ? s.open : 0; // parts not tried yet in a test that is still being worked on
    var final = s.verified ? pc(s.low) : s.aiAny && !s.pending ? pc(s.low) : "not yet";
    var h = '<div class="gym-kpis as-kpis">' + [[A.pts(s.earned) + " / " + s.total, "points confirmed (" + pc(s.low) + ")"], open ? [pc(s.earned / (s.total - open)) + (s.pending ? " – " + pc((s.earned + s.pending) / (s.total - open)) : ""), "on the parts you tried so far"] : [rng, s.pending ? "possible final score" : "final score, nothing pending"], [final, s.verified ? "final score, verified by AI review" : s.aiAny ? "AI checked " + s.ai + " of " + s.parts + " parts" : "final verified score (after AI review)"]].map(function (k) { return '<div class="gk"><div class="kpi">' + esc(k[0]) + '</div><div class="tiny muted">' + esc(k[1]) + "</div></div>"; }).join("") + "</div>";
    h += '<div class="as-bar" role="img" aria-label="' + esc(A.pts(s.earned) + " points confirmed, " + A.pts(s.pending) + " pending, " + A.pts(lost) + " lost" + (s.open ? ", " + A.pts(s.open) + " not tried yet" : "")) + '"><i class="correct" style="width:' + w(s.earned) + '"></i><i class="review" style="width:' + w(s.pending) + '"></i><i class="lost" style="width:' + w(lost) + '"></i><i class="open" style="width:' + w(s.open) + '"></i></div><div class="tiny muted as-leg"><span><i class="correct"></i>confirmed ' + A.pts(s.earned) + '</span><span><i class="review"></i>pending ' + A.pts(s.pending) + '</span><span><i class="lost"></i>not earned ' + A.pts(lost) + "</span>" + (s.open ? '<span><i class="open"></i>not tried yet ' + A.pts(s.open) + "</span>" : "") + "</div>";
    h += '<div class="as-counts">' + ["correct", "partial", "incorrect", "review", "unanswered"].map(function (k) { return '<div class="as-count ' + k + '"><b>' + c[k] + "</b><span>" + A.STATUS[k][0] + " " + A.STATUS[k][1] + "</span></div>"; }).join("") + "</div>";
    h += '<p class="tiny muted">Counts are answer parts (' + s.parts + " in total, 1 point each; this weighting is Finals HQ's, your professor may weight differently). Pending parts are not counted as wrong." + (s.self ? " " + s.self + " written part" + (s.self > 1 ? "s use" : " uses") + " your own self-check." : "") + (at.oldScore != null && Math.abs(at.oldScore - s.low) > 0.005 ? " Score stored when you submitted: " + pc(at.oldScore) + "." : "") + "</p>";
    if (s.weakest.length) h += "<h3>Weakest topics</h3><ul class=\"as-weak\">" + s.weakest.slice(0, 4).map(function (t) { return "<li><strong>" + esc(t.name) + "</strong>: " + pc(t.acc) + " of the graded points (" + A.pts(t.lost) + " lost)" + (t.pending ? ", " + A.pts(t.pending) + " pending" : "") + ' <a href="' + topicHref(at, t.topic) + '">Practise →</a></li>'; }).join("") + "</ul>";
    else if (s.earned > 0) h += '<p class="small">No points lost so far' + (s.pending ? " — " + A.pts(s.pending) + " still pending." : ".") + "</p>";
    if (g) {
      h += '<div class="as-sum"><div><span class="gtag ai">AI review</span> imported ' + esc(when(g.ts)) + (g.by ? " · " + esc(g.by) : "") + "</div>" + (g.summary ? '<p class="small">' + esc(g.summary) + "</p>" : "");
      if ((g.topics || []).length) h += '<div class="small"><strong>Recommended to review:</strong><ul class="as-weak">' + g.topics.map(function (t) { var wb = F.WB.topicKnown(t.topic); return "<li><strong>" + esc(wb ? F.WB.topicName(t.topic) : F.E.topicName("stats", t.topic)) + "</strong>" + (t.reason ? ": " + esc(t.reason) : "") + ' <a href="' + topicHref({kind: wb ? "mock" : "quiz"}, t.topic) + '">Practise →</a></li>'; }).join("") + "</ul></div>";
      var n = 0; at.questions.forEach(function (q) { q.parts.forEach(function (p) { if (p.ai && p.auto.status !== p.status) n++; }); });
      h += '<div class="tiny muted">' + n + " part" + (n === 1 ? "" : "s") + " changed compared with the automatic result (score before: " + A.pts(autoSum(at, "earned")) + " confirmed, " + A.pts(autoSum(at, "pending")) + ' pending). Your answers and the automatic results are kept. <button type="button" class="btn sm" data-as="undo">Undo this import</button></div></div>';
    }
    return h;
  }
  function autoSum(at, k) { var n = 0; at.questions.forEach(function (q) { q.parts.forEach(function (p) { n += p.auto[k]; }); }); return n; }

  /* o: {breakdown: bool, onChange: fn, title: bool} */
  P.panel = function (host, ref, o) {
    o = o || {}; host.innerHTML = '<p class="small muted">Loading results…</p>';
    function draw() {
      return A.load(ref).then(function (at) {
        if (!at) { host.innerHTML = '<div class="card">This test was not found in this browser.</div>'; return; }
        var live = inProgress(at), ink = at.questions.some(function (q) { return q.ink > 0; }), empty = !at.questions.length;
        var sent = !!((F.S.ai || {}).exports || {})[at.id] && !at.sum.aiAny; // exported, grading not back yet: importing is the next step
        var go = ref === "official" && !at.finished && !empty && F.Coach.stats().cur; // not finished: finishing comes before exporting
        host.innerHTML = '<div class="card as-panel">' + (empty ? "" : F.pathUI.flow(at)) + '<div class="card-h"><h2>' + (o.title ? esc(at.title) : "Results") + '</h2><span class="tiny muted">attempt ' + esc(at.id) + "</span></div>" +
          (empty ? '<p class="small muted">Nothing has been answered yet.</p>' : live ? '<p class="small">This test is still in progress, so no results are shown. You can export it as it is now.</p>' : (at.finished ? "" : '<p class="small muted">Not finished yet. Questions you have not tried are shown as open, not as lost points.</p>') + dashboard(at)) +
          (empty ? "" : '<div class="row as-acts">' + (go ? '<a class="btn primary" href="' + esc(go.link) + '">Continue the test</a>' : "") + '<button type="button" class="btn' + (sent || go ? "" : " primary") + '" data-as="export">Export entire test to AI</button>' + (live ? "" : '<button type="button" class="btn' + (sent ? " primary" : "") + '" data-as="import">Import AI grading</button>') + (ink ? '<button type="button" class="btn" data-as="ink">Handwriting PDF for the AI</button>' : "") + "</div>" +
          '<p class="tiny muted">The export is one Markdown file with every question, your exact answers, the answer key and a grading prompt. Give it to any AI assistant' + (ink ? " <strong>together with the handwriting PDF</strong>" : "") + ", then import the JSON it returns.</p>") +
          (o.breakdown && !live && !empty ? "<h3>Every part, with the reason</h3>" + P.breakdown(at) : "") + "</div>";
        var x = function (k, fn) { var b = host.querySelector('[data-as="' + k + '"]'); if (b) b.onclick = fn; };
        x("export", function () { P.exportTest(ref); }); x("ink", function () { P.inkPDF(ref); });
        x("import", function () { P.importDialog({ref: ref, done: function () { draw().then(function () { if (o.onChange) o.onChange(); }); }}); });
        x("undo", function () { F.ui.confirm("Remove this AI grading and go back to the previous result? Your answers and the automatic results are not affected.", function () { A.undo(at.grade.id); draw().then(function () { if (o.onChange) o.onChange(); }); }); });
        if (o.onLoad) o.onLoad(at);
      }).catch(function (e) { console.error(e); host.innerHTML = '<div class="notice bad">The results could not be shown: ' + esc(e.message) + "</div>"; });
    }
    draw(); return {redraw: draw};
  };

  P.exportTest = function (ref) {
    var go = function () {
      return A.exportTest(ref).then(function (x) {
        return F.Ink.deliver(new Blob([x.text], {type: "text/markdown"}), x.name).then(function () { F.ui.toast("Exported " + x.at.questions.length + " questions: " + x.name + (x.at.questions.some(function (q) { return q.ink > 0; }) ? ". Also give the AI your handwriting PDF." : ""), "good"); });
      }).catch(function (e) { console.error(e); F.ui.toast("Export failed: " + e.message, "bad"); });
    };
    var at = A.build(ref); if (at && inProgress(at)) F.ui.confirm("This test is not finished. The exported file contains the answer key, so opening it spoils the rest of the test. Your test stays open and nothing is submitted. Export anyway?", go); else go();
  };
  P.inkPDF = function (ref) {
    A.load(ref, {all: true}).then(function (at) {
      var L = at.questions.filter(function (q) { return q.ink > 0; }); if (!L.length) { F.ui.toast("No handwriting is saved for this test."); return; }
      return F.Ink.packagePDF(L.map(function (q) { return {title: "Question " + q.n + ". " + q.title + "  [" + q.id + "]", text: "Attempt " + at.id, docId: q.inkDoc}; })).then(function (b) { return F.Ink.deliver(b, "handwriting-" + at.id + ".pdf"); });
    }).catch(function (e) { F.ui.toast("The PDF could not be made: " + e.message, "bad"); });
  };

  /* choose / paste → validate → preview → apply */
  P.importDialog = function (o) {
    o = o || {};
    var m = F.ui.modal("Import AI grading", '<p class="small">Choose the JSON file the AI returned, or paste its answer. Nothing is saved until you have seen the preview.</p><div class="row"><input type="file" id="asFile" accept=".json,.txt,.md,application/json,text/plain,text/markdown" aria-label="Grading file"></div><label class="f" for="asTxt">…or paste it here</label><textarea id="asTxt" rows="6" style="width:100%" spellcheck="false" placeholder=\'{"schema": "finals-hq-ai-grading", …}\'></textarea><div class="row end"><button class="btn primary" id="asChk">Check the grading</button></div><div id="asOut" aria-live="polite"></div>', {wide: true});
    var out = m.el.querySelector("#asOut"), txt = m.el.querySelector("#asTxt");
    m.el.querySelector("#asFile").onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { txt.value = String(r.result); check(); }; r.onerror = function () { fail(["The file could not be read."]); }; r.readAsText(f); };
    m.el.querySelector("#asChk").onclick = check;
    function list(L) { return "<ul>" + L.slice(0, 15).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + (L.length > 15 ? "<li>… and " + (L.length - 15) + " more</li>" : "") + "</ul>"; }
    function fail(L) { out.innerHTML = '<div class="notice bad small"><strong>Not imported. Nothing was changed.</strong>' + list(L) + "</div>"; }
    function check() {
      var d; try { d = A.parse(txt.value); } catch (e) { fail([e.message]); return; }
      if (F.PG && F.PG.isMine(d)) { var t = txt.value; m.close(); F.PG.dialog({text: t}); return; } // handwritten programming answers
      A.validate(d, {ref: o.ref}).then(function (v) {
        if (v.errors.length) { fail(v.errors); return; }
        var sum = 0, n = 0; v.at.questions.forEach(function (q) { q.parts.forEach(function (p) { var r = v.rows.filter(function (x) { return x.p === p; })[0]; sum += r ? r.pts : p.earned; n += r && r.st === "needs_review" && p.status !== "unanswered" ? p.points : r ? 0 : p.pending; }); });
        out.innerHTML = '<div class="notice good small"><strong>The file is valid for “' + esc(v.at.title) + "”.</strong> " + v.rows.length + " of " + v.at.sum.parts + " parts will be updated. New score: <strong>" + A.pts(sum) + " / " + v.at.sum.total + (n ? " (+ " + A.pts(n) + " still pending)" : "") + "</strong>.</div>" +
          (v.warnings.length || v.skipped.length ? '<div class="notice small"><strong>Please note</strong>' + list(v.skipped.concat(v.warnings)) + "</div>" : "") +
          '<div class="tbl-wrap as-prev"><table class="tbl small"><thead><tr><th>Part</th><th>Now</th><th>AI</th><th>Points</th><th>Explanation</th></tr></thead><tbody>' + v.rows.map(function (r) { return "<tr><td>" + r.q.n + esc(r.p.label) + "</td><td>" + P.chip(r.p.status) + "</td><td>" + P.chip(r.st === "needs_review" ? "review" : r.st) + "</td><td>" + A.pts(r.pts) + " / " + r.p.points + "</td><td>" + esc(r.why.slice(0, 220)) + (r.keyOk ? "" : " <strong>Key questioned.</strong>") + "</td></tr>"; }).join("") + '</tbody></table></div><div class="row end"><button class="btn" id="asNo">Cancel</button><button class="btn primary" id="asYes">Import this grading</button></div>';
        out.querySelector("#asNo").onclick = function () { m.close(); };
        out.querySelector("#asYes").onclick = function () {
          this.disabled = true;
          A.apply(v).then(function (r) { m.close(); F.ui.toast(r.n + " parts updated from the AI review." + (r.snapshot ? "" : " (No safety copy could be made: browser storage is unavailable.)"), "good"); if (o.done) o.done(v.at.ref); }, function (e) { fail([e.message]); });
        };
      }).catch(function (e) { console.error(e); fail(["The file could not be checked: " + e.message]); });
    }
    return m;
  };

  /* ---------------------------------------------------------------- page: Results (#/stats?tab=results) */
  F.wbViews.results = function (b, q) {
    if (q.a) { b.innerHTML = '<p class="small"><a href="#/stats?tab=results">← All results</a></p><div id="asP"></div>'; P.panel(b.querySelector("#asP"), q.a, {title: true, breakdown: true}); return; }
    var L = A.list();
    b.innerHTML = F.pathUI.waiting() + '<div class="card"><div class="card-h"><h2>Results and AI review</h2><button type="button" class="btn" id="asImp">Import AI grading</button></div><p class="small">All your statistics tests. Open one to see each part with the reason for its grade, to export the whole test to an AI, or to import the AI\'s grading.</p>' +
      (L.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Test</th><th>Date</th><th>Confirmed</th><th>Possible</th><th>Pending</th><th></th></tr></thead><tbody>' + L.slice(0, 60).map(function (x, i) { return '<tr data-r="' + i + '"><td colspan="6" class="small muted">…</td></tr>'; }).join("") + "</tbody></table></div>" : '<p class="small muted">No tests yet. Start with the <a href="#/stats?tab=test">professor\'s practice test</a>.</p>') + "</div>";
    b.querySelector("#asImp").onclick = function () { P.importDialog({done: function (ref) { F.go("#/stats?tab=results&a=" + encodeURIComponent(ref)); }}); };
    L.slice(0, 60).forEach(function (x, i) {
      A.load(x.ref).then(function (at) {
        var tr = b.querySelector('[data-r="' + i + '"]'); if (!tr) return; if (!at || !at.questions.length) { tr.remove(); return; } var s = at.sum, live = inProgress(at);
        tr.innerHTML = "<td><strong>" + esc(at.title) + "</strong>" + (at.finished ? "" : ' <span class="pill">unfinished</span>') + (s.aiAny && !live ? ' <span class="gtag ai">AI ' + (s.verified ? "verified" : "partly") + "</span>" : "") + "</td><td>" + (at.start ? esc(new Date(at.end || at.start).toLocaleDateString()) : "—") + "</td><td>" + (live ? "—" : at.finished ? pc(s.low) : A.pts(s.earned) + " of " + s.total + " pts") + "</td><td>" + (live || !at.finished ? "—" : s.pending ? pc(s.low) + "–" + pc(s.high) : pc(s.low)) + "</td><td>" + (live ? "—" : s.counts.review) + '</td><td><a class="btn sm" href="#/stats?tab=results&a=' + encodeURIComponent(x.ref) + '">Open</a></td>';
      }, function () {});
    });
  };
})();

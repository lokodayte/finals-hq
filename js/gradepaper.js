/* F.PG — handwritten programming: one PDF for AI grading, and the import of the AI's grading.
   Nothing is recognised or graded here. The PDF holds the printed questions with your handwriting and a grading request; you
   give it to an AI assistant yourself. Its answer (same JSON family as the Statistics grading, js/assess.js) is checked,
   shown as a preview and then saved next to the answer it belongs to. The handwriting is never changed. */
(function () {
  var F = FHQ, U = F.u, PG = F.PG = {POINTS: 10}, A = function () { return F.AS; }, MAXT = 2000;
  var STS = {correct: 1, partial: 1, incorrect: 1, unanswered: 1, needs_review: 1};
  function esc(s) { return U.esc(s == null ? "" : String(s)); }
  function g() { return F.G.st(); }
  function byId(id) { return g().paper.filter(function (a) { return a.id === id; })[0] || null; }
  function plain(s) { return String(s || "").replace(/\*\*|`/g, ""); }
  PG.isMine = function (d) { return !!d && d.subject === "programming"; };
  /* answers that still wait for a grade: written, no AI grading, no exact transcription */
  PG.open = function () { return g().paper.filter(function (a) { return a.strokes && a.ink && F.G.byId(a.ex) && !(a.aig && a.aig.st !== "needs_review") && !(a.tr || []).some(function (t) { return t.exact; }); }); };
  PG.packId = function (atts) { return atts.length === 1 ? atts[0].id : "pk-" + F.Rec.hash(atts.map(function (a) { return a.id; }).join("|")); };

  function front(id, title, atts) {
    var L = atts.map(function (a, k) { var x = F.G.byId(a.ex); return (k + 1) + ". question_id " + a.ex + "   part_id " + a.id + "\n   " + plain(x.title) + (a.strokes ? "" : "   (left blank)"); });
    var ex = atts[0], sample = JSON.stringify({schema: "finals-hq-ai-grading", version: 1, subject: "programming", attempt_id: id, graded_by: "name of the AI", parts: [{question_id: ex.ex, part_id: ex.id, status: "partial", points_awarded: 7, points_possible: 10, explanation: "Line 4: the return is inside the loop, so only the first row is checked.", corrected_answer: "move return count under the for loop"}], summary: "Two or three sentences about what to practise next."}, null, 1);
    return F.Sheet.text("Request: grade my handwritten Python answers", [
      {t: "**" + plain(title) + "** · attempt `" + id + "` · " + atts.length + " question" + (atts.length > 1 ? "s" : "") + " · made " + new Date().toLocaleDateString("en-US")},
      {h: "What this is", t: "Practice for a first-year Python final exam that is **written by hand**. Each question is printed on the following pages, and my own handwriting is on top of it (pen strokes and yellow highlighter). Text I crossed out does not count. The official reference sheet was allowed, so I could look up the names of functions. This file does not contain the solutions."},
      {h: "How to grade", t: "1. Read the handwriting of every question as it is written. Do not guess: if you cannot read an important part, use the status `needs_review` with 0 points and say what you could not read.\n2. Each question is worth 10 points. Check: the logic and the edge cases, return or print as asked, correct names, parameters, `self` and row indexes, indentation, and syntax (colons, brackets, quotes, `==` or `=`).\n3. A small slip of the pen that does not change the meaning costs at most 1 point. Any solution that does what the task asks is fine, it does not have to look like a model answer.\n4. In `explanation`, say in simple English which line is wrong and why. In `corrected_answer`, give only the smallest correction, not a full solution.\n5. Status: `correct` (10 points), `partial` (more than 0, less than 10), `incorrect` (0), `unanswered` (0, the answer area is empty), `needs_review` (0, not readable)."},
      {h: "Questions in this file", c: L.join("\n"), size: 8.6},
      {h: "Return exactly this JSON (one entry in “parts” for every question, IDs copied unchanged)", c: sample, size: 8.2},
      {t: "Return the JSON in one code block. I import it into my study app, which checks the IDs and points.", size: 9.5}
    ], {foot: "attempt " + id});
  }
  /* atts: entries of gym.paper, in order → Promise {blob, name, missing, pages} */
  PG.make = function (atts, o) {
    o = o || {}; atts = atts.filter(function (a) { return a && F.G.byId(a.ex); }); if (!atts.length) return Promise.reject(new Error("There is no handwritten answer to export."));
    var id = o.id || PG.packId(atts), missing = [];
    return Promise.all(atts.map(function (a) { return a.ink ? F.Ink.load(a.ink).catch(function () { return null; }) : null; })).then(function (docs) {
      var items = atts.map(function (a, k) {
        if (a.strokes && !(docs[k] && F.Ink.strokeCount(docs[k]))) missing.push(F.G.byId(a.ex).title);
        return {x: F.G.byId(a.ex), doc: docs[k], n: k + 1, of: atts.length, sheet: !!o.sheet || !!a.ws, stamp: "Question " + (k + 1) + " of " + atts.length + "   question_id " + a.ex + "   part_id " + a.id + "   attempt " + id, lost: a.strokes && !docs[k]};
      });
      return F.Sheet.exportPDF(items, front(id, o.title || "Handwritten answers", atts), {title: (o.title || "Handwritten Python answers") + " (" + id + ")", subject: "Finals HQ, attempt " + id});
    }).then(function (u8) { return {blob: new Blob([u8], {type: "application/pdf"}), bytes: u8, id: id, missing: missing, name: "python-handwritten-" + id + ".pdf"}; });
  };
  PG.export = function (atts, o) {
    return PG.make(atts, o).then(function (r) {
      if (r.missing.length) F.ui.toast("The handwriting of " + r.missing.length + " answer" + (r.missing.length > 1 ? "s is" : " is") + " not on this device yet (" + r.missing.slice(0, 2).join(", ") + "). Wait for the sync, then export again.", "bad");
      return F.Ink.deliver(r.blob, r.name).then(function () { if (!r.missing.length) F.ui.toast("One PDF with " + atts.length + " answer" + (atts.length > 1 ? "s" : "") + " is ready. Give it to an AI, then import its JSON.", "good"); return r; });
    }).catch(function (e) { console.error(e); F.ui.toast("The PDF could not be made: " + e.message, "bad"); });
  };

  /* ---------------------------------------------------------------- import */
  PG.validate = function (d) {
    var E = [], W = [], rows = [], seen = {}; function bad(m) { E.push(m); }
    function out() { return {errors: E, warnings: W, rows: E.length ? [] : rows, data: d}; }
    if (!d || typeof d !== "object" || Array.isArray(d)) { bad("The file must contain one JSON object."); return out(); }
    if (d.schema !== A().SCHEMA) bad("Wrong file type: “schema” must be “" + A().SCHEMA + "”."); if (d.version !== A().SCHEMA_V) bad("Unsupported version " + JSON.stringify(d.version) + ".");
    if (!PG.isMine(d)) bad("This is not a grading of handwritten programming answers (“subject” must be “programming”)."); if (!Array.isArray(d.parts) || !d.parts.length) bad("“parts” must be a non-empty list."); if (E.length) return out();
    d.parts.forEach(function (x, i) {
      var n = "Entry " + (i + 1); if (!x || typeof x !== "object" || Array.isArray(x)) return bad(n + " is not an object.");
      var a = typeof x.part_id === "string" ? byId(x.part_id) : null, q = a && F.G.byId(a.ex); if (!q) return bad(n + ": no answer with the ID " + JSON.stringify(x.part_id) + " is saved in this browser."); if (x.question_id !== a.ex) return bad(n + ": the answer " + a.id + " belongs to question " + a.ex + ", not " + JSON.stringify(x.question_id) + ".");
      n = "“" + plain(q.title) + "”"; if (seen[a.id]) return bad(n + " appears twice."); seen[a.id] = 1; if (typeof x.status !== "string" || !Object.prototype.hasOwnProperty.call(STS, x.status)) return bad(n + ": status " + JSON.stringify(x.status) + " is not allowed.");
      var p = x.points_awarded, M = PG.POINTS; if (typeof p !== "number" || !isFinite(p) || p < 0 || p > M) return bad(n + ": “points_awarded” must be a number from 0 to " + M + "."); if (x.points_possible != null && x.points_possible !== M) return bad(n + ": “points_possible” must be " + M + ".");
      if (x.status === "correct" && p !== M || x.status === "partial" && (p <= 0 || p >= M) || /^(incorrect|unanswered|needs_review)$/.test(x.status) && p !== 0) return bad(n + ": “" + x.status + "” does not fit " + p + " of " + M + " points.");
      if (x.explanation != null && typeof x.explanation !== "string" || x.corrected_answer != null && typeof x.corrected_answer !== "string") return bad(n + ": the explanation and the correction must be text.");
      if (x.status !== "correct" && !(x.explanation || "").trim()) W.push(n + " has no explanation."); if (x.status === "unanswered" && a.strokes) W.push(n + ": the AI saw an empty page, but you wrote something. Check this one.");
      rows.push({a: a, x: q, st: x.status, pts: Math.round(p * 100) / 100, max: M, why: String(x.explanation || "").slice(0, MAXT), fix: x.corrected_answer ? String(x.corrected_answer).slice(0, MAXT) : null});
    });
    if (d.summary != null && typeof d.summary !== "string") bad("“summary” must be text."); return out();
  };
  PG.apply = function (v) {
    if (v.errors.length || !v.rows.length) return Promise.reject(new Error("Nothing to import."));
    return F.DB.snapshot("Before importing AI grading (handwritten programming)", F.store.raw ? F.store.raw() : JSON.stringify(F.S), false).then(function () { return true; }, function () { return false; }).then(function (snap) {
      var old = v.rows.map(function (r) { return r.a.aig; }), ts = Date.now();
      v.rows.forEach(function (r) { var p = r.a.aig, prev = p ? (p.prev || []).concat([{ts: p.ts, by: p.by, st: p.st, pts: p.pts, max: p.max, why: p.why, fix: p.fix}]).slice(-5) : []; r.a.aig = {ts: ts, by: String(v.data.graded_by || "").slice(0, 120), pk: String(v.data.attempt_id || "").slice(0, 60), st: r.st, pts: r.pts, max: r.max, why: r.why, fix: r.fix, note: String(v.data.summary || "").slice(0, MAXT), prev: prev}; });
      F.store.save(); if (F.store.saveError) { v.rows.forEach(function (r, i) { if (old[i]) r.a.aig = old[i]; else delete r.a.aig; }); throw new Error("The browser could not save the data (" + F.store.saveError + "). Nothing was changed."); }
      return {n: v.rows.length, snapshot: snap};
    });
  };
  PG.undo = function (a) { if (!a.aig) return; var p = (a.aig.prev || []).slice(), l = p.pop(); if (l) a.aig = Object.assign({note: "", pk: ""}, l, {prev: p}); else delete a.aig; F.store.save(); };
  function chip(st) { return F.ASview.chip(st === "needs_review" ? "review" : st); }
  PG.box = function (a) {
    var r = a.aig; if (!r) return ""; return '<div class="as-ai" style="margin-top:.5rem"><span class="gtag ai">AI review</span> ' + chip(r.st) + " " + r.pts + " of " + r.max + " points" + (r.why ? '<div class="as-why">' + esc(r.why) + "</div>" : "") + (r.fix ? '<div class="small"><strong>Correction:</strong> <span style="white-space:pre-wrap;font-family:var(--mono)">' + esc(r.fix) + "</span></div>" : "") + '<div class="tiny muted">Imported ' + new Date(r.ts).toLocaleString() + (r.by ? " · " + esc(r.by) : "") + '. An AI can be wrong; your handwriting is unchanged. <button type="button" class="btn sm" data-aiundo="' + esc(a.id) + '">Remove this grading</button></div></div>';
  };
  PG.dialog = function (o) {
    o = o || {};
    var m = F.ui.modal("Import AI grading — handwritten programming", '<p class="small">Choose the JSON file the AI returned, or paste its answer. You see a preview first.</p><div class="row"><input type="file" id="pgFile" accept=".json,.txt,.md,application/json,text/plain" aria-label="Grading file"></div><label class="f" for="pgTxt">…or paste it here</label><textarea id="pgTxt" rows="6" style="width:100%" spellcheck="false"></textarea><div class="row end"><button class="btn primary" id="pgChk">Check the grading</button></div><div id="pgOut" aria-live="polite"></div>', {wide: true});
    var out = m.el.querySelector("#pgOut"), txt = m.el.querySelector("#pgTxt"); function list(L) { return "<ul>" + L.slice(0, 15).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; }
    function fail(L) { out.innerHTML = '<div class="notice bad small"><strong>Not imported. Nothing was changed.</strong>' + list(L) + "</div>"; }
    function check() {
      var d; try { d = A().parse(txt.value); } catch (e) { fail([e.message]); return; } var v = PG.validate(d); if (v.errors.length) { fail(v.errors); return; } var s = v.rows.reduce(function (n, r) { return n + r.pts; }, 0);
      out.innerHTML = '<div class="notice good small"><strong>' + v.rows.length + " answer" + (v.rows.length > 1 ? "s" : "") + " graded:</strong> " + Math.round(s * 100) / 100 + " of " + v.rows.length * PG.POINTS + " points.</div>" + (v.warnings.length ? '<div class="notice small"><strong>Please note</strong>' + list(v.warnings) + "</div>" : "") + '<div class="tbl-wrap as-prev"><table class="tbl small"><thead><tr><th>Question</th><th>AI</th><th>Points</th><th>Explanation</th></tr></thead><tbody>' + v.rows.map(function (r) { return "<tr><td>" + esc(plain(r.x.title)) + "</td><td>" + chip(r.st) + "</td><td>" + r.pts + " / " + r.max + "</td><td>" + esc(r.why.slice(0, 220)) + "</td></tr>"; }).join("") + '</tbody></table></div><div class="row end"><button class="btn" id="pgNo">Cancel</button><button class="btn primary" id="pgYes">Import this grading</button></div>';
      out.querySelector("#pgNo").onclick = function () { m.close(); };
      out.querySelector("#pgYes").onclick = function () { this.disabled = true; PG.apply(v).then(function (r) { m.close(); F.ui.toast(r.n + " answer" + (r.n > 1 ? "s" : "") + " updated from the AI review." + (r.snapshot ? "" : " (No safety copy could be made.)"), "good"); if (o.done) o.done(); else F.render(); }, function (e) { fail([e.message]); }); };
    }
    m.el.querySelector("#pgFile").onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { txt.value = String(r.result); check(); }; r.readAsText(f); }; m.el.querySelector("#pgChk").onclick = check; if (o.text) { txt.value = o.text; check(); } return m;
  };
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-aiundo]"); if (!b) return; var a = byId(b.getAttribute("data-aiundo")); if (a) F.ui.confirm("Remove this AI grading? Your handwriting, transcription and self-check stay.", function () { PG.undo(a); F.render(); }); });
})();

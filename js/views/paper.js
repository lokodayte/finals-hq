(function () {
  var F = FHQ, U = F.u;
  var TABS = [["start", "Start here"], ["argument", "Thesis"], ["outline", "Outline"], ["draft", "Draft"], ["sources", "Sources"], ["revise", "Revise"], ["submit", "Submit"], ["reqs", "Requirements"]];
  var REVISE = ["Thesis is one clear, arguable sentence in the introduction", "Every paragraph has a topic sentence tied to the thesis", "Each thinker's view is explained accurately before you criticize it", "Argument is laid out as premises → conclusion somewhere in the paper", "You consider the strongest objection, not a weak one", "Your response actually answers the objection", "Examples support the argument (not just illustrate)", "Conclusion answers the prompt; no new arguments", "Meets every requirement in the prompt (length, sources, format)"];
  var PROOF = ["Read the paper aloud once", "Spelling & grammar check", "Consistent tense and terminology", "Every quotation is exact and from a source you actually read", "Every citation has a matching source entry", "Page numbers are real (no invented page numbers)", "Title, name, course, date / required header", "File format and name as required", "Word count within limits"];
  var CITE = ["Citation style confirmed (ask if not stated)", "In-text citation for every quotation and paraphrase", "Works Cited / bibliography entries complete", "Course readings cited the way the professor wants"];
  F.views.paper = function (el, q) {
    var P = F.S.paper, d = F.P.deadline("paper"), tab = q.tab || "start", wc = U.words(P.draft);
    el.innerHTML = '<div class="page-h"><div><h1>' + F.ui.badge("paper") + ' Philosophy final paper</h1><div class="muted small">Due ' + (d && d.date ? U.dayName(d.date, true) + " " + U.fmt12(d.time) + ' · <strong data-cdp>' + U.countdown(U.deadlineDate(d)) + "</strong> left" : "date not set") + " · " + wc + " words" + (P.wordMin ? " / " + P.wordMin + (P.wordMax ? "–" + P.wordMax : "") + " required" : "") + (P.submitted ? ' · <span class="good">submitted ✓</span>' : "") + '</div></div><div style="min-width:220px">' + progress() + "</div></div>" +
      '<div class="notice small">This workspace never writes quotations, sources or page numbers for you. Add only sources you have actually read.</div>' + F.ui.tabs(TABS, tab, "#/paper") + '<div id="ppBody"></div>';
    var b = el.querySelector("#ppBody");
    ({start: function (b) { F.startPage(b, "paper"); }, reqs: reqs, argument: argument, outline: outline, sources: sources, draft: draft, revise: revise, submit: submit})[tab](b);
  };
  function progress() {
    var P = F.S.paper, steps = [!!P.prompt.trim(), !!P.thesis.claim.trim(), P.premises.filter(function (x) { return x.trim(); }).length >= 2 && !!P.conclusion.trim(), P.objections.length > 0, !!P.outline.trim(), U.words(P.draft) > 200, U.words(P.draft) >= (+P.wordMin || 1000), REVISE.every(function (_, i) { return P.checks["r" + i]; }), PROOF.every(function (_, i) { return P.checks["p" + i]; }), !!P.submitted];
    var n = steps.filter(Boolean).length;
    return '<div class="small">Writing progress: ' + n + "/10 milestones</div>" + F.ui.bar(n / 10, "good");
  }
  function save() { F.store.saveSoon(); }
  function bindAll(b, map) { Object.keys(map).forEach(function (id) { var x = b.querySelector("#" + id); if (x) x.oninput = function () { map[id](x.value); save(); }; }); }
  function reqs(b) {
    var P = F.S.paper;
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Assignment prompt</h2>' + (P.prompt.trim() ? "" : '<div class="notice bad small">The prompt (released late October) wasn’t in your files. Paste it here so everything else can be checked against it.</div>') + '<textarea id="pPr" rows="10" placeholder="Paste the official prompt…">' + U.esc(P.prompt) + '</textarea><label class="f">Specific requirements (format, sources, length…)</label><textarea id="pRq" rows="5">' + U.esc(P.reqs) + "</textarea></div>" +
      '<div class="card"><h2>Settings</h2><div class="grid g2"><div><label class="f">Minimum words</label><input id="pMin" type="number" value="' + U.esc(P.wordMin) + '"></div><div><label class="f">Maximum words</label><input id="pMax" type="number" value="' + U.esc(P.wordMax) + '"></div></div><label class="f">Citation style</label><input id="pCit" value="' + U.esc(P.citation) + '" placeholder="e.g. MLA, Chicago — confirm with professor"><div class="sep"></div><h3>Known</h3><ul class="small"><li>Due Wed Dec 16, 11:59 PM (syllabus) — change in Settings if needed.</li><li>Your calendar blocks “Philo Final Paper” Wed Dec 16, 3:30–4:30.</li><li>Plan: draft by Dec 11 (≥3 days early), revise Dec 13, proofread Dec 15, submit Dec 16 (earlier if possible).</li></ul></div></div>';
    bindAll(b, {pPr: function (v) { P.prompt = v; }, pRq: function (v) { P.reqs = v; }, pMin: function (v) { P.wordMin = v; }, pMax: function (v) { P.wordMax = v; }, pCit: function (v) { P.citation = v; }});
  }
  function argument(b) {
    var P = F.S.paper;
    function draw() {
      b.innerHTML = '<div class="grid g2"><div class="card"><h2>Thesis builder</h2><label class="f">I will argue that… (claim)</label><textarea id="tC" rows="2">' + U.esc(P.thesis.claim) + '</textarea><label class="f">because… (main reason)</label><textarea id="tB" rows="2">' + U.esc(P.thesis.because) + '</textarea><label class="f">although… (strongest opposing point)</label><textarea id="tA" rows="2">' + U.esc(P.thesis.although) + '</textarea><div class="formula small" id="tPrev"></div><h3>Thesis check</h3><ul class="small"><li>Could a reasonable person disagree? (If not, it’s a fact, not a thesis.)</li><li>Is it specific to the thinkers/prompt?</li><li>Can you defend it in the word limit?</li></ul></div>' +
        '<div class="card"><h2>Premises → conclusion</h2>' + P.premises.map(function (p, i) { return '<div class="row"><strong>P' + (i + 1) + '</strong><input data-pr="' + i + '" value="' + U.esc(p) + '" style="flex:1"><button class="btn sm" data-prd="' + i + '" aria-label="Remove">✕</button></div>'; }).join("") + '<button class="btn sm" id="prAdd" style="margin-top:.3rem">+ premise</button><label class="f">Conclusion (C)</label><input id="prC" value="' + U.esc(P.conclusion) + '" style="width:100%">' +
        '<h3 style="margin-top:.8rem">Evaluate your own argument</h3><ul class="small"><li><strong>Validity:</strong> if every premise were true, would C have to be true? If not, what premise is missing?</li><li><strong>Soundness:</strong> which premise would a critic attack first? That’s your objection.</li><li><strong>Equivocation:</strong> is a key term (e.g. “harm”, “consent”, “meaning”) used the same way throughout?</li></ul></div></div>' +
        '<div class="card" style="margin-top:.9rem"><div class="row between"><h2 style="margin:0">Objections & responses</h2><button class="btn sm" id="obAdd">+ objection</button></div>' + (P.objections.length ? P.objections.map(function (o, i) { return '<div class="grid g2" style="margin-top:.5rem"><div><label class="f">Objection ' + (i + 1) + ' (target premise?)</label><textarea data-ob="' + i + '" rows="3">' + U.esc(o.o) + '</textarea></div><div><label class="f">Your response</label><textarea data-rs="' + i + '" rows="3">' + U.esc(o.r) + '</textarea><button class="btn sm danger" data-obd="' + i + '">Remove</button></div></div>'; }).join("") : '<p class="muted small">Add at least one serious objection — graders look for it.</p>') + "</div>";
      function prev() { b.querySelector("#tPrev").textContent = (P.thesis.claim ? "I will argue that " + P.thesis.claim.replace(/\.$/, "") : "…") + (P.thesis.because ? ", because " + P.thesis.because.replace(/\.$/, "") : "") + (P.thesis.although ? ", although " + P.thesis.although.replace(/\.$/, "") : "") + "."; }
      bindAll(b, {tC: function (v) { P.thesis.claim = v; prev(); }, tB: function (v) { P.thesis.because = v; prev(); }, tA: function (v) { P.thesis.although = v; prev(); }, prC: function (v) { P.conclusion = v; }}); prev();
      b.querySelectorAll("[data-pr]").forEach(function (x) { x.oninput = function () { P.premises[+x.getAttribute("data-pr")] = x.value; save(); }; });
      b.querySelectorAll("[data-prd]").forEach(function (x) { x.onclick = function () { P.premises.splice(+x.getAttribute("data-prd"), 1); F.store.save(); draw(); }; });
      b.querySelector("#prAdd").onclick = function () { P.premises.push(""); F.store.save(); draw(); };
      b.querySelector("#obAdd").onclick = function () { P.objections.push({o: "", r: ""}); F.store.save(); draw(); };
      b.querySelectorAll("[data-ob]").forEach(function (x) { x.oninput = function () { P.objections[+x.getAttribute("data-ob")].o = x.value; save(); }; });
      b.querySelectorAll("[data-rs]").forEach(function (x) { x.oninput = function () { P.objections[+x.getAttribute("data-rs")].r = x.value; save(); }; });
      b.querySelectorAll("[data-obd]").forEach(function (x) { x.onclick = function () { P.objections.splice(+x.getAttribute("data-obd"), 1); F.store.save(); draw(); }; });
    }
    draw();
  }
  function outline(b) {
    var P = F.S.paper;
    b.innerHTML = '<div class="card"><div class="row between"><h2 style="margin:0">Paper outline</h2><button class="btn sm" id="olSeed">Insert a standard skeleton (only if empty)</button></div><textarea id="ol" rows="20" style="margin-top:.5rem">' + U.esc(P.outline) + "</textarea></div>";
    b.querySelector("#ol").oninput = function () { P.outline = this.value; save(); };
    b.querySelector("#olSeed").onclick = function () { if (P.outline.trim()) { F.ui.toast("Outline isn’t empty"); return; } P.outline = "I. Introduction\n   - Hook / context\n   - Thesis: " + (P.thesis.claim || "…") + "\n   - Roadmap\nII. Explanation of the view(s) (accurate reconstruction)\nIII. Argument for the thesis\n   - " + P.premises.filter(Boolean).map(function (p, i) { return "P" + (i + 1) + ": " + p; }).join("\n   - ") + "\nIV. Strongest objection\nV. Response\nVI. Conclusion\n"; b.querySelector("#ol").value = P.outline; save(); };
  }
  function sources(b) {
    var P = F.S.paper;
    function draw() {
      b.innerHTML = '<div class="card"><h2>Sources you have actually read</h2><p class="small muted">Course readings available to you: Crito; Plato Republic VIII; Du Bois “Of the Ruling of Men”; Mill On Liberty ch. 1; Carritt; Annas “Virtue Ethics”; Wolf “The Meanings of Lives”; King “Letter from Birmingham Jail”. Record details from the actual document — this app doesn’t fill in page numbers.</p><div class="grid g4"><input id="sA" placeholder="Author"><input id="sT" placeholder="Title"><input id="sD" placeholder="Publication details / year"><input id="sP" placeholder="Pages you used"></div><textarea id="sN" rows="2" placeholder="What you use it for / exact quotes (copied from the source)" style="margin-top:.4rem"></textarea><button class="btn sm primary" id="sAdd">Add source</button>' +
        '<div class="sep"></div>' + (P.sources.length ? '<table class="tbl"><thead><tr><th>Author</th><th>Title</th><th>Details</th><th>Pages</th><th>Use / quotes</th><th>Cited?</th><th></th></tr></thead><tbody>' + P.sources.map(function (s, i) { return "<tr><td>" + U.esc(s.a) + "</td><td>" + U.esc(s.t) + "</td><td>" + U.esc(s.d) + "</td><td>" + U.esc(s.p) + '</td><td class="small">' + U.esc(s.n) + '</td><td><input type="checkbox" data-sc="' + i + '"' + (s.cited ? " checked" : "") + '></td><td><button class="btn sm" data-sd="' + i + '">✕</button></td></tr>'; }).join("") + "</tbody></table>" : '<p class="muted small">No sources yet.</p>') + '</div><div class="card" style="margin-top:.9rem"><h2>Citation checklist</h2>' + CITE.map(function (c, i) { return cb("c" + i, c); }).join("") + "</div>";
      b.querySelector("#sAdd").onclick = function () { var s = {a: val("sA"), t: val("sT"), d: val("sD"), p: val("sP"), n: val("sN"), cited: false}; if (!s.a && !s.t) return; P.sources.push(s); F.store.save(); draw(); };
      b.querySelectorAll("[data-sd]").forEach(function (x) { x.onclick = function () { P.sources.splice(+x.getAttribute("data-sd"), 1); F.store.save(); draw(); }; });
      b.querySelectorAll("[data-sc]").forEach(function (x) { x.onchange = function () { P.sources[+x.getAttribute("data-sc")].cited = x.checked; F.store.save(); }; });
      wireCb(b);
    }
    function val(id) { return b.querySelector("#" + id).value.trim(); }
    draw();
  }
  function cb(k, label) { return '<label class="chk"><input type="checkbox" data-pc="' + k + '"' + (F.S.paper.checks[k] ? " checked" : "") + "><span>" + U.esc(label) + "</span></label>"; }
  function wireCb(b) { b.querySelectorAll("[data-pc]").forEach(function (x) { x.onchange = function () { F.S.paper.checks[x.getAttribute("data-pc")] = x.checked; F.store.save(); }; }); }
  function draft(b) {
    var P = F.S.paper;
    b.innerHTML = '<div class="grid g3"><div class="card span2"><div class="row between"><h2 style="margin:0">Draft</h2><span class="small" id="dWc"></span></div><textarea id="dr" rows="28" style="margin-top:.5rem;font-size:15px;line-height:1.65" placeholder="Write here. Saved automatically in this browser — export a backup in Settings, and keep a copy in your own document too.">' + U.esc(P.draft) + '</textarea><div class="row"><button class="btn sm" id="dCopy">Copy draft</button><span class="tiny muted" id="dSaved"></span></div></div><div class="stack"><div class="card"><h3>Thesis</h3><p class="small">' + U.esc(P.thesis.claim || "—") + '</p><h3>Outline</h3><pre class="small" style="white-space:pre-wrap;font-family:inherit">' + U.esc(P.outline || "—") + '</pre></div><div class="card"><h3>Notes</h3><textarea id="dN" rows="8">' + U.esc(P.notes) + "</textarea></div></div></div>";
    function wc() { var w = U.words(P.draft), min = +P.wordMin, max = +P.wordMax; b.querySelector("#dWc").innerHTML = w + " words" + (min ? " · " + (w < min ? '<span class="warn">' + (min - w) + " below minimum</span>" : max && w > max ? '<span class="bad">' + (w - max) + " over maximum</span>" : '<span class="good">within range</span>') : ""); }
    b.querySelector("#dr").oninput = function () { P.draft = this.value; wc(); save(); b.querySelector("#dSaved").textContent = "Saved " + new Date().toLocaleTimeString(); };
    b.querySelector("#dN").oninput = function () { P.notes = this.value; save(); };
    b.querySelector("#dCopy").onclick = function () { navigator.clipboard && navigator.clipboard.writeText(P.draft).then(function () { F.ui.toast("Draft copied"); }); };
    wc();
  }
  function revise(b) {
    b.innerHTML = '<div class="grid g2"><div class="card"><h2>Revision checklist</h2>' + REVISE.map(function (c, i) { return cb("r" + i, c); }).join("") + '</div><div class="card"><h2>Final proofreading</h2>' + PROOF.map(function (c, i) { return cb("p" + i, c); }).join("") + "</div></div>";
    wireCb(b);
  }
  function submit(b) {
    var P = F.S.paper, d = F.P.deadline("paper");
    b.innerHTML = '<div class="card"><h2>Submission</h2><ul><li>Due: ' + (d && d.date ? U.dayName(d.date, true) + " " + U.fmt12(d.time) : "not set") + "</li><li>Words: " + U.words(P.draft) + '</li><li>Proofreading items done: ' + PROOF.filter(function (_, i) { return P.checks["p" + i]; }).length + "/" + PROOF.length + '</li></ul><label class="chk"><input type="checkbox" id="sub"' + (P.submitted ? " checked" : "") + '><span><strong>I submitted the paper</strong> (marks the deadline done and removes remaining paper tasks)</span></label></div>';
    b.querySelector("#sub").onchange = function () { P.submitted = this.checked; var dl = F.P.deadline("paper"); if (dl) dl.done = this.checked; F.store.save(); F.ui.toast(this.checked ? "Paper marked submitted 🎉" : "Marked not submitted"); };
  }
})();

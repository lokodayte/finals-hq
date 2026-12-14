/* Statistics workbook pages (inside #/stats): home, practice test, solve workspace, sessions, mock finals,
   study guide, readiness, mistake notebook. Uses F.WB (data), F.WBG (grading), F.PW + F.Ink (handwriting). */
(function () {
  var F = FHQ, U = F.u, esc = U.esc, WB = F.WB, G = F.WBG;
  var V = F.wbViews = {};
  var OFF = F.statsOfficial, BANK = F.statsWB || {practice: [], adv: [], mock: [], exams: []};
  function st() { return WB.ensure(); }
  function save() { F.store.saveSoon(); }
  function md(s) { return U.md(String(s || "")); }
  function pct(x) { return x == null ? "—" : Math.round(x * 100) + "%"; }
  function cleanupAdd(fn) { var prev = F.cleanup; F.cleanup = function () { try { fn(); } catch (e) {} if (prev) try { prev(); } catch (e) {} }; }

  /* ---------------------------------------------------------------- reference materials (permitted resources) */
  var FORMULAS = "**Descriptive:** x̄ = Σxᵢ / n   ·   s² = Σ(xᵢ − x̄)² / (n − 1)   ·   s = √s²\n\n" +
    "**Probability:** 0 ≤ P(A) ≤ 1   ·   P(Aᶜ) = 1 − P(A)   ·   P(A ∪ B) = P(A) + P(B) − P(A ∩ B)   ·   disjoint: P(A ∩ B) = 0\n\n" +
    "**Normal:** z = (x − μ) / σ   ·   left: table   ·   right: 1 − table   ·   between: larger − smaller\n\n" +
    "**CI (general):** point estimate ± (critical value) × (standard error)\n\n" +
    "**CI for p:** p̂ ± z* √(p̂(1 − p̂)/n)   — random sample; np̂ ≥ 10 and n(1 − p̂) ≥ 10\n\n" +
    "**CI for μ (σ unknown):** x̄ ± t* · s/√n, df = n − 1   — random sample; n ≥ 30 or Normal population\n\n" +
    "**CI for μ (σ known):** x̄ ± z* · σ/√n\n\n" +
    "**Test for p:** z = (p̂ − p₀) / √(p₀(1 − p₀)/n)   — random sample; np₀ ≥ 10 and n(1 − p₀) ≥ 10 (use p₀)\n\n" +
    "**Test for μ:** t = (x̄ − μ₀) / (s/√n), df = n − 1   — random sample; n ≥ 30 or Normal population\n\n" +
    "**p-value:** left (<): area left · right (>): area right · two-sided (≠): 2 × one tail   ·   p ≤ α → reject H₀; p > α → fail to reject H₀";
  function refPanel(allowed) {
    var tabs = [];
    if (allowed.formula) tabs.push(["formula", "Formula sheet"]);
    if (allowed.z) tabs.push(["z", "z-table"]);
    if (allowed.t) tabs.push(["t", "t-table"]);
    if (!tabs.length) return "";
    return '<details class="pw-card wb-ref"><summary><strong>Reference</strong> <span class="tiny muted">' + tabs.map(function (t) { return t[1]; }).join(" · ") + "</span></summary>" +
      '<div class="row" style="margin:.4rem 0">' + tabs.map(function (t, i) { return '<button type="button" class="btn sm' + (i ? "" : " primary") + '" data-reft="' + t[0] + '">' + t[1] + "</button>"; }).join("") + '</div><div class="wb-refb"></div></details>';
  }
  function wireRef(root) {
    var b = root.querySelector(".wb-refb"); if (!b) return;
    function show(k) {
      root.querySelectorAll("[data-reft]").forEach(function (x) { x.classList.toggle("primary", x.getAttribute("data-reft") === k); });
      b.innerHTML = k === "formula" ? '<div class="small">' + md(FORMULAS) + "</div>" : k === "z" ? F.zTableHtml() : F.tTableHtml();
    }
    root.querySelectorAll("[data-reft]").forEach(function (x) { x.onclick = function () { show(x.getAttribute("data-reft")); }; });
    var first = root.querySelector("[data-reft]"); if (first) show(first.getAttribute("data-reft"));
  }

  /* ---------------------------------------------------------------- field UI */
  var SYMS = ["μ", "σ", "p̂", "x̄", "p₀", "μ₀", "≤", "≥", "≠", "√", "±", "α", "²", "H₀", "Hₐ", "∪", "∩"];
  function fid(pid, k, x) { return "f-" + pid + "-" + k + (x ? "-" + x : ""); }
  function fieldHtml(p, f, val, o) {
    if (f.learnOnly && o.exam) return "";
    var lab = f.label ? '<label for="' + fid(p.id, f.k) + '">' + esc(f.label) + (f.optional ? ' <span class="tiny muted">(optional — helps find mistakes)</span>' : "") + "</label>" : "";
    var dis = o.locked ? " disabled" : "", h = '<div class="af-row" data-row="' + p.id + ":" + f.k + '">' + lab;
    if (f.type === "num") {
      h += '<div class="af-in"><input type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" id="' + fid(p.id, f.k) + '" data-p="' + p.id + '" data-k="' + f.k + '" value="' + esc(val == null ? "" : val) + '"' + dis + ' aria-label="' + esc(f.label || "answer") + '">' + (f.unit ? '<span class="tiny muted">' + esc(f.unit) + "</span>" : "") +
        (f.dp && !o.exam ? '<span class="tiny muted">' + f.dp + " decimals</span>" : "") + "</div>";
    } else if (f.type === "choice") {
      h += '<div class="af-in" role="radiogroup" aria-label="' + esc(f.label || p.text) + '">' + f.opts.map(function (op) { var on = val === op[0]; return '<button type="button" class="btn' + (on ? " primary" : "") + '" role="radio" aria-checked="' + on + '" data-p="' + p.id + '" data-k="' + f.k + '" data-v="' + esc(op[0]) + '"' + dis + ">" + esc(op[1]) + "</button>"; }).join("") + "</div>";
    } else if (f.type === "hyp") {
      var v = val || {};
      function sel(x, list, cur) { return '<select data-p="' + p.id + '" data-k="' + f.k + '" data-h="' + x + '" aria-label="' + x + '"' + dis + '><option value=""></option>' + list.map(function (o2) { return "<option value=\"" + o2[0] + "\"" + (cur === o2[0] ? " selected" : "") + ">" + esc(o2[1]) + "</option>"; }).join("") + "</select>"; }
      function inp(x, cur) { return '<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" style="width:6rem" data-p="' + p.id + '" data-k="' + f.k + '" data-h="' + x + '" value="' + esc(cur || "") + '" aria-label="value"' + dis + ">"; }
      h += '<div class="af-in"><strong>H₀:</strong> ' + sel("p0", G.PARAMS, v.p0) + " = " + inp("v0", v.v0) + "</div>" +
        '<div class="af-in"><strong>Hₐ:</strong> ' + sel("pa", G.PARAMS, v.pa) + " " + sel("op", G.OPS.filter(function (x) { return true; }), v.op) + " " + inp("va", v.va) + "</div>";
    } else if (f.type === "written") {
      h += '<div class="tiny muted">✍️ Write this in your handwriting area. After checking you compare it with the rubric.</div>' +
        (o.exam ? "" : '<textarea class="af-in" data-p="' + p.id + '" data-k="' + f.k + '" rows="2" placeholder="Optional: type a short version here (Scribble works). Only used for your notes and AI-review exports — never auto-graded."' + dis + ">" + esc(val || "") + "</textarea>");
    }
    return h + '<div class="af-res" data-res="' + p.id + ":" + f.k + '" hidden></div></div>';
  }
  function collect(root) {
    var vals = {};
    root.querySelectorAll("[data-p][data-k]").forEach(function (el) {
      var p = el.getAttribute("data-p"), k = el.getAttribute("data-k"); vals[p] = vals[p] || {};
      if (el.hasAttribute("data-h")) { vals[p][k] = vals[p][k] || {}; vals[p][k][el.getAttribute("data-h")] = el.value; return; }
      if (el.hasAttribute("data-v")) { if (el.getAttribute("aria-checked") === "true") vals[p][k] = el.getAttribute("data-v"); else if (vals[p][k] === undefined) vals[p][k] = null; return; }
      vals[p][k] = el.value;
    });
    return vals;
  }
  function wireFields(root, onChange) {
    var lastInput = null;
    root.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-v]");
      if (b && !b.disabled) {
        var grp = b.parentNode.querySelectorAll("button[data-v]");
        grp.forEach(function (x) { var on = x === b; x.classList.toggle("primary", on); x.setAttribute("aria-checked", on); });
        onChange(); return;
      }
      var s = e.target.closest("[data-sym]");
      if (s && lastInput) { var t = s.getAttribute("data-sym"), i = lastInput.selectionStart || lastInput.value.length; lastInput.value = lastInput.value.slice(0, i) + t + lastInput.value.slice(lastInput.selectionEnd || i); lastInput.focus(); lastInput.setSelectionRange(i + t.length, i + t.length); onChange(); }
    });
    root.addEventListener("input", function () { onChange(); });
    root.addEventListener("change", function () { onChange(); });
    root.addEventListener("focusin", function (e) { if (e.target.matches("textarea[data-k], input[data-k]")) lastInput = e.target; });
  }
  function symPad() { return '<details class="small"><summary>Symbol keys (μ σ p̂ x̄ ≤ ≥ ≠ …)</summary><div class="vk">' + SYMS.map(function (s) { return '<button type="button" data-sym="' + s + '" aria-label="Insert ' + s + '">' + s + "</button>"; }).join("") + "</div></details>"; }

  function resHtml(r) {
    if (!r || r.st === "skip" || r.st === "self") return "";
    var cls = r.st === "ok" ? "ok" : r.st === "part" ? "part" : r.st === "review" ? "review" : r.st === "blank" ? "self" : "no", ico = r.st === "ok" ? "✓" : r.st === "part" ? "◐" : r.st === "review" ? "🔎 Needs AI review." : r.st === "blank" ? "○" : "✗";
    var h = '<span class="gtag auto">auto-checked</span> <strong>' + ico + "</strong> ";
    if (r.st === "no" && r.why) {
      h += "<strong>What went wrong:</strong> " + esc(r.why) + (r.matters ? " <strong>Why it matters:</strong> " + esc(r.matters) : "") + (r.check ? " <strong>Check:</strong> " + esc(r.check) : "");
    } else h += esc(r.msg || "") + (r.st === "part" && r.why ? " " + esc(r.why) : "") + (r.st === "part" && r.check ? " <strong>Check:</strong> " + esc(r.check) : "");
    return '<div class="af-res ' + cls + '">' + h + "</div>";
  }

  /* text used for exports (question + requirements, never the answer) */
  function qExportText(q, withReq) {
    var t = (q.set === "official" ? "From: MATH 130 Practice Test (professor's original wording)\n\n" : "") + q.text + "\n\n";
    q.parts.forEach(function (p) { t += (p.label ? p.label + " " : "") + p.text + "\n"; });
    if (withReq) t += "\nGrading requirements (MATH 130):\n- Show all work clearly.\n- State and verify the required conditions for statistical inference.\n- Round final probabilities to 4 decimal places; test statistics and confidence interval bounds to 3 decimal places unless noted.\n- Hypotheses must be about population parameters (p or μ); conclusions must be in context; never “accept H₀”.\n\nPlease review my handwritten solution on the next pages: check each step, the conditions, rounding and the wording of conclusions. Point out mistakes and explain briefly; do not just give me the final answer.\n";
    return t;
  }

  /* ---------------------------------------------------------------- the solve workspace */
  /* o: {ctx: "learn"|"exam", sess, exam (active exam), top (html), onNext, examAllowed} */
  V.workspace = function (host, q, o) {
    var w = st(), exam = o.ctx === "exam", t0 = Date.now();
    var dKey = exam ? null : q.set + ":" + q.id;
    var vals = exam ? (o.exam.answers[q.id] || (o.exam.answers[q.id] = {})) : ((w.drafts[dKey] || {}).vals || {});
    var docId = exam ? "st:" + o.exam.id + ":" + q.id : "st:" + q.id + ":draft";
    var allowed = exam ? o.exam.res : {formula: true, z: true, t: true};
    var qh = '<div class="pw-card"><div class="pw-head"><div class="row" style="gap:.3rem">' +
      '<span class="pill">' + esc(q.set === "official" ? "Professor's practice test" : q.set === "adv" ? "Advanced" : q.set === "mock" ? "Mock final" : "Practice") + "</span>" +
      (q.adv || exam ? "" : '<span class="pill">' + esc(WB.topicName(q.topic)) + "</span>") + "</div>" +
      (exam ? "" : '<button type="button" class="btn sm" data-a="ai" title="Export the question, requirements and your handwriting as a PDF (no answer included)">Export for AI review</button>') + "</div>" +
      "<h2 style=\"margin:.2rem 0\">" + (q.n ? q.n + ". " : "") + esc(q.title) + "</h2>" +
      '<div class="orig-q">' + esc(q.text) + "</div>" +
      (q.clarify && !exam ? '<div class="clarify"><strong>Plain English (Finals HQ note):</strong> ' + esc(q.clarify) + "</div>" : "") +
      (q.set === "official" ? '<div class="tiny muted" style="margin-top:.4rem"><strong>Instructions:</strong> ' + esc(OFF.instructions) + "</div>" : "") + "</div>";
    qh += refPanel(allowed);
    q.parts.forEach(function (p) {
      qh += '<div class="pw-card wb-part" data-part="' + p.id + '"><div><strong>' + esc(p.label) + "</strong> " + esc(p.text) + '</div><div class="af">' +
        p.fields.map(function (f) { return fieldHtml(p, f, (vals[p.id] || {})[f.k], {exam: exam}); }).join("") + '</div><div class="wb-after" data-after="' + p.id + '"></div></div>';
    });
    qh += (exam ? "" : symPad()) + '<div class="row wb-actions" style="margin-bottom:1rem"></div>';
    var shell = F.PW.mount(host, {top: o.top || "", qHtml: qh, docId: docId, meta: {subject: "stats", qid: q.id, set: q.set, exam: exam ? o.exam.id : null}, paper: {type: "grid"},
      fileName: "math130-" + q.id, exportTitle: (q.n ? q.n + ". " : "") + q.title, exportText: qExportText(q, true), label: q.title});
    cleanupAdd(function () { shell.destroy(); });
    var root = shell.q;
    wireRef(root);
    function persist() {
      var v = collect(root);
      if (exam) { o.exam.answers[q.id] = v; o.exam.touched = o.exam.touched || {}; o.exam.touched[q.id] = Date.now(); save(); if (o.onChange) o.onChange(); }
      else { w.drafts[dKey] = {vals: v, ts: Date.now()}; save(); }
    }
    wireFields(root, persist);
    var acts = root.querySelector(".wb-actions");
    if (exam) { acts.innerHTML = o.navHtml || ""; return shell; }
    acts.innerHTML = '<button class="btn primary big" data-a="check">Check my answers</button>' + (o.nextHtml || "");
    root.querySelector('[data-a="ai"]').onclick = function () {
      shell.ink.flush().catch(function () {}).then(function () {
        return F.Ink.packagePDF([{title: (q.n ? q.n + ". " : "") + q.title, text: qExportText(q, true), docId: docId}]);
      }).then(function (blob) { F.Ink.deliver(blob, "ai-review-" + q.id + ".pdf"); F.ui.toast("PDF ready — upload it to an AI assistant. The answer is NOT included.", "good"); });
    };
    acts.querySelector('[data-a="check"]').onclick = function () { check(); };

    function check() {
      persist();
      var v = collect(root), blanks = 0;
      q.parts.forEach(function (p) { p.fields.forEach(function (f) { if (f.type === "written" || f.optional || f.learnOnly) return; var x = (v[p.id] || {})[f.k]; if (x == null || x === "" || (typeof x === "object" && !Object.keys(x).some(function (k) { return x[k]; }))) blanks++; }); });
      var go = function () {
        var graded = {};
        q.parts.forEach(function (p) { graded[p.id] = G.part(p, v[p.id], true); });
        var attInk = "st:" + q.id + ":" + U.uid("a");
        shell.ink.flush().catch(function () {}).then(function () {
          var d = shell.ink.doc();
          return F.Ink.strokeCount(d) ? F.Ink.copy(docId, attInk, {locked: true, lockedAt: Date.now(), meta: {subject: "stats", qid: q.id, kind: "submitted"}}).then(function () { return attInk; }, function (e) { F.ui.toast("Your handwriting could not be frozen: " + e.message, "bad"); return null; }) : null;
        }).then(function (inkId) {
          var a = WB.record(q, v, graded, {mode: "learn", ink: inkId, sess: o.sess ? o.sess.id : null, dur: Math.round((Date.now() - t0) / 1000)});
          WB.markSeen(q.id);
          showResults(a, graded, v);
          if (o.onChecked) o.onChecked(a);
        });
      };
      if (blanks) F.ui.confirm(blanks + " answer field" + (blanks > 1 ? "s are" : " is") + " empty. Check anyway? (Empty fields are marked as unanswered and earn no points.)", go); else go();
    }
    function showResults(a, graded, v) {
      root.querySelectorAll("input,select,textarea,button[data-v]").forEach(function (x) { if (!x.closest(".wb-ref")) x.disabled = true; });
      q.parts.forEach(function (p) {
        var g = graded[p.id];
        p.fields.forEach(function (f) { var el = root.querySelector('[data-res="' + p.id + ":" + f.k + '"]'); if (el) { var hh = resHtml(g.fields[f.k]); el.outerHTML = hh || '<div hidden></div>'; } });
        var aft = root.querySelector('[data-after="' + p.id + '"]'), h = "";
        h += '<details class="clarify" open><summary><strong>Verified steps</strong> <span class="tiny muted">(' + (q.set === "official" ? "professor's answer key" : "computed and checked by Finals HQ") + ")</span></summary><div class=\"orig-q small\">" + esc(p.key) + "</div></details>";
        if ((p.rubric || []).length) h += '<div class="rubric clarify"><div><strong>Self-check your handwritten answer</strong> <span class="gtag self">self-assessed</span></div>' + p.rubric.map(function (r, i) { return '<label><input type="checkbox" data-rub="' + p.id + '" data-i="' + i + '"> ' + esc(r) + "</label>"; }).join("") + '<button type="button" class="btn sm" data-rubsave="' + p.id + '">Save self-check</button> <span class="tiny muted" data-rubst="' + p.id + '"></span></div>';
        if (g.st !== "ok" && g.auto != null) { var alt = WB.sameSkill(q, p.id); if (alt) h += '<div class="tiny" style="margin-top:.3rem">Practise this skill on a different question: <a href="#/stats?tab=solve&q=' + alt.id + '">' + esc(alt.title) + " (" + esc(alt.id) + ") →</a></div>"; }
        aft.innerHTML = h;
      });
      root.querySelectorAll("[data-rubsave]").forEach(function (b) {
        b.onclick = function () {
          var pid = b.getAttribute("data-rubsave"), arr = [];
          root.querySelectorAll('[data-rub="' + pid + '"]').forEach(function (c) { arr[+c.getAttribute("data-i")] = c.checked; });
          WB.setRubric(a.id, pid, arr);
          var pr = a.parts[pid]; root.querySelector('[data-rubst="' + pid + '"]').textContent = G.partMastered(pr) ? "Saved — this part counts as mastered." : "Saved.";
        };
      });
      var auto = 0, n = 0, rv = 0; q.parts.forEach(function (p) { rv += graded[p.id].rev || 0; if (graded[p.id].auto != null) { auto += graded[p.id].auto; n++; } });
      acts.innerHTML = '<div class="notice ' + (n && auto === n ? "good" : "info") + ' small" style="width:100%">Auto-checked parts: <strong>' + (n ? Math.round(auto / n * 100) + "%" : "none") + "</strong>" + (rv ? " · " + rv + " answer" + (rv > 1 ? "s need" : " needs") + " AI review (not counted as wrong)" : "") +
        (q.parts.some(function (p) { return (p.rubric || []).length; }) ? " · Written parts: tick the self-check boxes above. They decide mastery only; they do not change whether your answer is correct." : "") +
        (a.indep ? "" : ' · <span class="gtag self">practice attempt</span> you saw the solution earlier today, so this does not count toward mastery.') +
        (a.ink ? " · Your handwriting was saved as a separate, locked copy." : " · No handwriting was written for this attempt.") + "</div>" +
        '<button class="btn" data-a="retry">Try again from scratch</button><button class="btn" data-a="fix">Correct my work</button>' + (o.nextHtml || "");
      acts.querySelector('[data-a="retry"]').onclick = function () {
        F.ui.confirm("Start this question again from a blank page? Your checked attempt (answers + handwriting) stays saved in your history.", function () {
          w.drafts[dKey] = {vals: {}, ts: Date.now()}; save();
          F.DB.put("ink", F.Ink.blank(docId, {subject: "stats", qid: q.id}, {type: "grid"})).then(function () { F.render(); }, function (e) { F.ui.toast("Could not reset the page: " + e.message, "bad"); });
        });
      };
      acts.querySelector('[data-a="fix"]').onclick = function () { F.render(); };
      if (o.onResultsShown) o.onResultsShown(acts);
    }
    return shell;
  };

  /* ---------------------------------------------------------------- pages */
  function tile(ico, title, sub, href, main) { return {ico: ico, title: title, sub: sub, href: href, main: main}; }
  V.home = function (b) {
    var w = st(), o = WB.official(), r = WB.readiness(), s = w.sess;
    var h = '<div class="grid g2"><div class="card"><h2>Professor\'s practice test</h2><div class="row" style="gap:1.2rem"><div><div class="kpi">' + o.qMastered + "/" + o.qTotal + '</div><div class="tiny muted">questions mastered</div></div><div><div class="kpi">' + o.pMastered + "/" + o.pTotal + '</div><div class="tiny muted">answer parts mastered</div></div><div><div class="kpi">' + o.tried + '</div><div class="tiny muted">questions tried</div></div></div>' +
      F.ui.bar(o.pMastered / o.pTotal) + '<p class="tiny muted">Mastered = auto-checked results right AND every self-check box ticked, on an attempt made without seeing the solution that day.</p><a class="btn primary" href="#/stats?tab=test">Open the practice test →</a></div>' +
      '<div class="card"><h2>Your next step</h2>' + nextStep(o, r, s) + "</div></div>";
    h += '<h2 class="section-t">Practice</h2>' + F.ui.tiles([
      tile("✍️", "Daily practice", w.settings.sessLen + " handwritten questions, adaptive", "#/stats?tab=work&start=daily", true),
      tile("🎯", "Weakness training", "Built from your real mistakes", "#/stats?tab=work&start=weak", true),
      tile("📚", "Topic practice", "One exam topic", "#/stats?tab=work"),
      tile("🧠", "Advanced practice", "No method named — you decide", "#/stats?tab=work&start=adv"),
      tile("⏱️", "Mock finals", "3 full exams, like the practice test", "#/stats?tab=mock", true),
      tile("📖", "Study guide", "The professor's guide, condensed", "#/stats?tab=guide"),
      tile("📈", "Readiness", "What the data says", "#/stats?tab=ready"),
      tile("📋", "Results & AI review", "Scores, whole-test export, import", "#/stats?tab=results"),
      tile("🗂️", "Mistake notebook", "Past handwritten attempts", "#/stats?tab=notebook")], "sm");
    h += '<div class="card"><h2>Older tools</h2><p class="small">Quick multiple-choice quizzes (133 verified questions), the five older practice exams, formulas, tables, calculators and the visualizer are still here: <a href="#/stats?tab=start">Quick quizzes</a> · <a href="#/exams?subject=stats">Older practice exams</a> · <a href="#/stats?tab=tables">z & t tables</a> · <a href="#/stats?tab=calc">Calculators</a> · <a href="#/stats?tab=viz">Visualizer</a>.</p></div>';
    b.innerHTML = h;
  };
  function nextStep(o, r, s) {
    if (s && !s.end) return '<p class="small">You have an unfinished session (' + s.done.length + " of " + (s.size || "∞") + ' done).</p><a class="btn primary" href="#/stats?tab=solve&sess=1">Continue session →</a>';
    if (o.tried < o.qTotal) return '<p class="small">Work through the professor\'s practice test first — it defines the exam\'s scope. ' + (o.qTotal - o.tried) + " questions not tried yet.</p>" + '<a class="btn primary" href="#/stats?tab=solve&q=' + OFF.qs.filter(function (q) { return !WB.qState(q).tried; })[0].id + '">Start the next official question →</a>';
    var wl = WB.weakList();
    if (wl.length) return '<p class="small">Most frequent recent mistake: <strong>' + esc(wl[0].name) + "</strong> (" + wl[0].n + "×).</p><a class=\"btn primary\" href=\"#/stats?tab=work&start=weak\">Weakness training (" + st().settings.sessLen + " questions) →</a>";
    if (o.pMastered < o.pTotal) return '<p class="small">' + (o.pTotal - o.pMastered) + " official answer parts are not mastered yet.</p><a class=\"btn primary\" href=\"#/stats?tab=test\">Review the practice test →</a>";
    return '<p class="small">Official test mastered. Now prove it on unfamiliar problems.</p><a class="btn primary" href="#/stats?tab=mock">Take a mock final →</a>';
  }

  V.test = function (b) {
    var o = WB.official(), h = '<div class="card"><div class="card-h"><h2>' + esc(OFF.title) + '</h2><span class="tiny muted">12 questions · 29 answer parts · original wording</span></div><p class="small"><strong>Instructions:</strong> ' + esc(OFF.instructions) + "</p>" +
      '<div class="row"><a class="btn" href="#/stats?tab=mock&setup=official">Take it as a timed exam</a><a class="btn" href="#/stats?tab=print&set=official">Printable version</a></div></div><div id="asPanel"></div>' +
      '<p class="small as-legend">Last attempt, per part: ' + ["correct", "partial", "incorrect", "review"].map(F.ASview.chip).join(" ") + ' <span class="as-chip unanswered">○ Not tried</span> · ★ = mastered (right on your own, and every self-check box ticked)</p>';
    OFF.sections.forEach(function (sec) {
      h += '<h3 class="section-t">' + esc(sec[0]) + '</h3><div class="card"><table class="tbl"><thead><tr><th>#</th><th>Question</th><th>Last attempt</th><th>Status</th><th></th></tr></thead><tbody>' +
        sec[1].map(function (n) {
          var q = OFF.qs[n - 1], s = o.list[n - 1];
          var stt = s.mastered ? '<span class="good">mastered</span>' : s.tried ? "practising" : "not tried";
          return "<tr><td>" + n + "</td><td>" + esc(q.title) + "</td><td>" + s.parts.map(function (p, i) { var k = p.tried ? p.status : "unanswered", S = F.AS.STATUS[k]; return '<span class="as-dot ' + k + '" title="' + esc((q.parts[i].label || "answer") + " " + (p.tried ? S[1] : "Not tried") + (p.mastered ? ", mastered" : "")) + '">' + S[0] + (p.mastered ? "★" : "") + "</span>"; }).join(" ") + "</td><td>" + stt + '</td><td><a class="btn sm' + (s.tried ? "" : " primary") + '" href="#/stats?tab=solve&q=' + q.id + '">' + (s.tried ? "Again" : "Solve") + "</a></td></tr>";
        }).join("") + "</tbody></table></div>";
    });
    b.innerHTML = h;
    if (F.AS.list().some(function (x) { return x.ref === "official"; })) F.ASview.panel(b.querySelector("#asPanel"), "official", {onChange: F.render, onLoad: function (at) {
      var a = b.querySelector("#asPanel .as-acts"); if (a) a.insertAdjacentHTML("beforeend", '<a class="btn" href="#/stats?tab=results&a=official">See every part with the reason</a>');
    }});
  };

  /* solve: a single question (?q=) or the current session (?sess=1) */
  V.solve = function (b, qs) {
    var w = st(), q, sess = null, top = "";
    if (qs.sess) {
      sess = w.sess;
      if (!sess || sess.end) { F.go("#/stats?tab=work"); return; }
      if (!sess.cur || sess.done.indexOf(sess.cur) >= 0) {
        if (sess.size && sess.done.length >= sess.size) { endSession(); return; }
        var nx = WB.pick(sess.mode, sess.topic, sess.done.concat(sess.skipped || []));
        if (!nx) { endSession(); return; }
        sess.cur = nx.id; save();
      }
      q = WB.byId(sess.cur);
      var k = sess.done.length + 1, n = sess.size, sAtt = w.att.filter(function (a) { return a.sess === sess.id; });
      var indepOk = sAtt.filter(function (a) { return a.indep && (function () { var lv = WB.live(a); return Object.keys(lv).every(function (pid) { return !lv[pid].rev && (lv[pid].auto == null || lv[pid].auto === 1); }); })(); }).length;
      top = '<div class="sess-bar no-print"><strong>' + esc(sessName(sess)) + "</strong> · Question " + k + (n ? " of " + n : "") + " · " + sess.done.length + " done" + (n ? " · " + (n - sess.done.length) + " left" : "") + " · " + indepOk + " fully right on your own · official parts mastered " + WB.official().pMastered + "/29" + F.ui.bar(n ? sess.done.length / n : 0) +
        '<button class="btn sm" data-a="skipq">Skip</button><button class="btn sm" data-a="endsess">End session</button></div>';
    } else {
      q = WB.byId(qs.q);
      if (!q || q.set === "mock") { b.innerHTML = '<div class="card">Question not found. <a href="#/stats?tab=home">Back</a></div>'; return; }
      if (q.set === "official") {
        var i = OFF.qs.indexOf(q), prev = OFF.qs[i - 1], next = OFF.qs[i + 1];
        top = '<div class="sess-bar no-print"><a href="#/stats?tab=test">← Practice test</a> · Question ' + q.n + " of 12" + F.ui.bar(WB.official().pMastered / 29) + (prev ? '<a class="btn sm" href="#/stats?tab=solve&q=' + prev.id + '">◀ ' + prev.n + "</a>" : "") + (next ? '<a class="btn sm" href="#/stats?tab=solve&q=' + next.id + '">' + next.n + " ▶</a>" : "") + "</div>";
      } else top = '<div class="sess-bar no-print"><a href="#/stats?tab=home">← Statistics</a> · ' + esc(q.title) + "</div>";
    }
    var nextHtml = sess ? "" : (q.set === "official" && OFF.qs[OFF.qs.indexOf(q) + 1] ? '<a class="btn" href="#/stats?tab=solve&q=' + OFF.qs[OFF.qs.indexOf(q) + 1].id + '">Next question →</a>' : "");
    V.workspace(b, q, {ctx: "learn", sess: sess, top: top, nextHtml: nextHtml,
      onChecked: function () { if (sess && sess.done.indexOf(q.id) < 0) { sess.done.push(q.id); save(); } },
      onResultsShown: function (acts) {
        if (!sess) return;
        var nb = document.createElement("a"); nb.className = "btn primary"; nb.href = "#/stats?tab=solve&sess=1&n=" + sess.done.length;
        nb.textContent = sess.size && sess.done.length >= sess.size ? "Finish session →" : "Next question →"; acts.appendChild(nb);
        nb.onclick = function (e) { e.preventDefault(); if (sess.size && sess.done.length >= sess.size) endSession(); else F.render(); };
      }});
    var sk = b.querySelector('[data-a="skipq"]'); if (sk) sk.onclick = function () { sess.skipped = sess.skipped || []; sess.skipped.push(sess.cur); sess.cur = null; save(); F.render(); };
    var es = b.querySelector('[data-a="endsess"]'); if (es) es.onclick = function () { F.ui.confirm("End this session now? Your checked questions are saved.", endSession); };
  };
  function sessName(s) { return {daily: "Daily practice", weak: "Weakness training", topic: "Topic: " + WB.topicName(s.topic), adv: "Advanced practice"}[s.mode] || "Session"; }
  function endSession() {
    var w = st(), s = w.sess; if (!s) { F.go("#/stats?tab=work"); return; }
    s.end = Date.now(); w.sessHist.push(s); w.sess = null; save();
    F.go("#/stats?tab=sessdone&id=" + s.id);
  }
  V.work = function (b, qs) {
    var w = st();
    if (qs.start && !(w.sess && !w.sess.end)) {
      var mode = qs.start === "daily" ? "daily" : qs.start;
      if (mode !== "topic" || qs.topic) { w.sess = {id: U.uid("ws"), mode: mode, topic: qs.topic || null, size: qs.size != null ? +qs.size : w.settings.sessLen, start: Date.now(), done: [], cur: null}; save(); F.go("#/stats?tab=solve&sess=1"); return; }
    }
    var a = w.sess && !w.sess.end ? w.sess : null;
    var h = (a ? '<div class="notice info">Unfinished: <strong>' + esc(sessName(a)) + "</strong> — " + a.done.length + " of " + (a.size || "∞") + ' done. <a class="btn sm primary" href="#/stats?tab=solve&sess=1">Continue</a> <button class="btn sm" data-a="drop">End it</button> <button class="btn sm" data-a="expsess">Export entire session to AI</button></div>' : "") +
      '<div class="card"><h2>Start a practice session</h2><p class="small">Every session has a finish line. Questions are handwritten — default is ' + w.settings.sessLen + " substantial questions.</p>" +
      '<div class="af"><div class="af-row"><label>Length</label><div class="af-in" id="lenSel">' + [5, 10, 15, 0].map(function (n) { return '<button type="button" class="btn' + (w.settings.sessLen === n ? " primary" : "") + '" data-len="' + n + '">' + (n || "Unlimited") + "</button>"; }).join("") + "</div></div>" +
      '<div class="af-row"><label>Type</label><div class="af-in"><a class="btn primary" data-go="daily">Daily practice</a><a class="btn" data-go="weak">Weakness training</a><a class="btn" data-go="adv">Advanced (method not named)</a></div></div>' +
      '<div class="af-row"><label for="topSel">Topic practice</label><div class="af-in"><select id="topSel">' + WB.TOPICS.map(function (t) { var n = BANK.practice.filter(function (q) { return q.topic === t[0]; }).length; return n ? '<option value="' + t[0] + '">' + esc(t[1]) + " (" + n + ")</option>" : ""; }).join("") + '</select><a class="btn" data-go="topic">Start topic session</a></div></div></div></div>' +
      '<div class="card"><h2>Recent sessions</h2>' + (w.sessHist.length ? '<table class="tbl"><tbody>' + w.sessHist.slice(-8).reverse().map(function (s) { return "<tr><td>" + esc(sessName(s)) + "</td><td>" + new Date(s.start).toLocaleString() + "</td><td>" + s.done.length + " questions</td><td><a href=\"#/stats?tab=sessdone&id=" + s.id + "\">Summary</a></td></tr>"; }).join("") + "</tbody></table>" : '<p class="small muted">None yet.</p>') + "</div>";
    b.innerHTML = h;
    b.querySelectorAll("[data-len]").forEach(function (x) { x.onclick = function () { w.settings.sessLen = +x.getAttribute("data-len"); save(); V.work(b, {}); }; });
    b.querySelectorAll("[data-go]").forEach(function (x) {
      x.onclick = function () {
        if (a) { F.ui.toast("Finish or end the current session first."); return; }
        var m = x.getAttribute("data-go"); F.go("#/stats?tab=work&start=" + m + (m === "topic" ? "&topic=" + b.querySelector("#topSel").value : "") + "&size=" + w.settings.sessLen);
      };
    });
    var dr = b.querySelector('[data-a="drop"]'); if (dr) dr.onclick = endSession;
    var xs = b.querySelector('[data-a="expsess"]'); if (xs) xs.onclick = function () { F.ASview.exportTest("sess:" + a.id); };
  };
  V.sessdone = function (b, qs) {
    var w = st(), s = w.sessHist.filter(function (x) { return x.id === qs.id; })[0];
    if (!s) { b.innerHTML = '<div class="card">Session not found. <a href="#/stats?tab=work">Back</a></div>'; return; }
    var atts = w.att.filter(function (a) { return a.sess === s.id; }), parts = 0, full = 0, tags = {}, skills = {}, indep = 0;
    atts.forEach(function (a) { var lv = WB.live(a); Object.keys(lv).forEach(function (pid) { var pr = lv[pid]; parts++; if (pr.status === "correct" || (pr.auto === 1 && !pr.rev && !pr.ai)) full++; (pr.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); }); if (a.indep) indep++; var q = WB.byId(a.qid); if (q) skills[WB.topicName(q.topic)] = 1; });
    var mins = Math.round(((s.end || Date.now()) - s.start) / 6e4), wl = WB.weakList().slice(0, 3);
    b.innerHTML = '<div class="card"><h2>Session complete 🎉 — ' + esc(sessName(s)) + '</h2><div class="gym-kpis">' +
      [[atts.length, "questions checked"], [full + "/" + parts, "parts with all checked answers right"], [indep + "/" + atts.length, "without seeing a solution"], [mins + " min", "time"]].map(function (k) { return '<div class="gk"><div class="kpi">' + esc(k[0]) + '</div><div class="tiny muted">' + esc(k[1]) + "</div></div>"; }).join("") + "</div>" +
      "<p class=\"small\"><strong>Skills practised:</strong> " + (Object.keys(skills).map(esc).join(", ") || "—") + "</p>" +
      "<p class=\"small\"><strong>Mistakes in this session:</strong> " + (Object.keys(tags).map(function (t) { return esc(WB.TAGS[t] || t) + " ×" + tags[t]; }).join(", ") || "none detected by the auto-checker (written parts are self-assessed)") + "</p>" +
      "<p class=\"small\"><strong>Remaining weaknesses (last 3 weeks):</strong> " + (wl.map(function (x) { return esc(x.name); }).join(", ") || "none recorded") + "</p>" +
      '<div class="row"><a class="btn primary" href="#/stats?tab=work&start=' + (wl.length ? "weak" : "daily") + '">Recommended: ' + (wl.length ? "Weakness training" : "Another daily session") + ' →</a><a class="btn" href="#/stats?tab=home">Finish</a></div></div><div id="asPanel"></div>';
    if (atts.length) F.ASview.panel(b.querySelector("#asPanel"), "sess:" + s.id, {breakdown: true});
  };

  /* ---------------------------------------------------------------- mistake notebook */
  V.notebook = function (b) {
    var w = st(), list = w.att.slice().reverse().slice(0, 60);
    b.innerHTML = '<div class="card"><h2>Mistake notebook</h2><p class="small">Every checked attempt keeps its own locked copy of your handwriting. Tap one to review it next to the verified steps.</p><div class="thumbs" id="nbList">' +
      (list.length ? list.map(function (a) { var q = WB.byId(a.qid); if (!q) return ""; var lv = WB.live(a), ks = Object.keys(lv), full = ks.every(function (p) { return lv[p].status === "correct"; }), rv = !full && ks.every(function (p) { return lv[p].status === "correct" || lv[p].status === "review"; }); return '<a class="thumb" href="#/stats?tab=review&att=' + a.id + '" style="color:inherit;text-decoration:none"><div data-th="' + esc(a.ink || "") + '" style="height:120px;display:flex;align-items:center;justify-content:center" class="tiny muted">' + (a.ink ? "…" : "no handwriting") + '</div><div class="tiny"><strong>' + esc(q.n ? "Q" + q.n : q.id) + "</strong> " + esc(q.title).slice(0, 40) + '</div><div class="tiny ' + (full ? "good" : rv ? "muted" : "bad") + '">' + (full ? "all parts right" : rv ? "written part to review" : "needs work") + " · " + new Date(a.ts).toLocaleDateString() + "</div></a>"; }).join("") : '<p class="small muted">No attempts yet.</p>') + "</div></div>";
    b.querySelectorAll("[data-th]").forEach(function (el) { var id = el.getAttribute("data-th"); if (!id) return; F.Ink.thumb(id, 170).then(function (t) { if (t) el.innerHTML = '<img alt="handwriting preview" src="' + t.url + '">'; else el.textContent = "no handwriting saved"; }, function () { el.textContent = "(storage unavailable)"; }); });
  };
  V.review = function (b, qs) {
    var w = st(), a = w.att.filter(function (x) { return x.id === qs.att; })[0], q = a && WB.byId(a.qid);
    if (!q) { b.innerHTML = '<div class="card">Attempt not found.</div>'; return; }
    var qh = '<div class="pw-card"><a href="#/stats?tab=notebook">← Notebook</a><h2>' + esc(q.title) + '</h2><div class="tiny muted">Attempt from ' + new Date(a.ts).toLocaleString() + (a.indep ? "" : " · practice (solution seen that day)") + '</div><div class="orig-q">' + esc(q.text) + "</div></div>";
    var ai = F.AS.forAttempt(a);
    q.parts.forEach(function (p) {
      G.prep(p); var pr = a.parts[p.id] || {}, vals = (a.vals || {})[p.id] || {};
      qh += '<div class="pw-card"><strong>' + esc(p.label) + "</strong> " + esc(p.text) + p.fields.map(function (f) { if (f.type === "written") return ""; var r = G.field(f, vals[f.k]); if (r.st === "skip") return ""; var shown = f.type === "hyp" ? JSON.stringify(vals[f.k] || {}) : (vals[f.k] == null ? "" : vals[f.k]); return '<div class="small">' + esc(f.label || "Answer") + ": <code>" + esc(shown) + "</code></div>" + resHtml(r); }).join("") + (ai && ai.g.parts[p.id] ? F.ASview.partAI({ai: ai.g.parts[p.id]}) : "") +
        (pr.rubN ? '<div class="small">Self-check: ' + (pr.rub ? pr.rub.filter(Boolean).length + "/" + pr.rubN : "not done") + "</div>" : "") + '<details class="clarify"><summary>Verified steps</summary><div class="orig-q small">' + esc(p.key) + "</div></details></div>";
    });
    qh += '<div class="row"><a class="btn primary" href="#/stats?tab=solve&q=' + q.id + '">Try it again</a></div>';
    if (!a.ink) { b.innerHTML = '<div class="grid g2">' + qh + '<div class="card muted">No handwriting was saved with this attempt.</div></div>'; return; }
    var sh = F.PW.mount(b, {qHtml: qh, docId: a.ink, readOnly: true, fileName: "attempt-" + q.id});
    cleanupAdd(function () { sh.destroy(); });
  };

  /* ---------------------------------------------------------------- mock finals */
  function examQs(id) { if (id === "official") return OFF.qs; var e = BANK.exams.filter(function (x) { return x.id === id; })[0]; return e ? e.qs.map(WB.byId) : []; }
  function examTitle(id) { return id === "official" ? "Professor's practice test (as an exam)" : (BANK.exams.filter(function (x) { return x.id === id; })[0] || {}).title || id; }
  V.mock = function (b, qs) {
    var w = st(), act = w.active;
    if (act && !act.done) return runExam(b, act, qs);
    if (qs.report) return report(b, qs.report);
    var setup = qs.setup;
    var h = '<div class="card"><h2>Mock finals</h2><p class="small">Each mock has the same structure as the professor\'s practice test (12 questions, 29 answer parts) with new situations, numbers and twists. During the exam: no hints, no solutions, no feedback, no method suggestions. Results appear after you submit.</p>' +
      '<div class="notice warn small">Not confirmed by your professor: the exam length and which materials (formula sheet, tables, calculator) are allowed. Set them below to match the real rules.</div>' +
      '<div class="af"><div class="af-row"><label>Exam</label><div class="af-in" id="exSel">' + ["m1", "m2", "m3", "official"].map(function (id) { return '<button type="button" class="btn' + ((setup || "m1") === id ? " primary" : "") + '" data-ex="' + id + '">' + esc(examTitle(id)) + "</button>"; }).join("") + "</div></div>" +
      '<div class="af-row"><label for="exMin">Timer (minutes, 0 = no timer)</label><div class="af-in"><input type="text" inputmode="numeric" id="exMin" value="' + (w.settings.examMin || 0) + '" style="width:6rem"></div></div>' +
      '<div class="af-row"><label>Allowed during the exam</label><div class="af-in">' + [["formula", "Formula sheet"], ["z", "z-table"], ["t", "t-table"]].map(function (r) { return '<label class="small"><input type="checkbox" data-res="' + r[0] + '"' + (w.settings.res[r[0]] ? " checked" : "") + "> " + r[1] + "</label>"; }).join("") + '</div><div class="tiny muted">Use your own physical calculator, as in the real exam.</div></div></div>' +
      '<div class="row" style="margin-top:.6rem"><button class="btn primary big" data-a="start">Start exam</button><a class="btn" id="prLink" href="#/stats?tab=print&set=' + (setup || "m1") + '">Printable version</a></div></div>';
    var past = w.exams.filter(function (e) { return e.done; }).slice().reverse();
    h += '<div class="card"><h2>Past results</h2>' + (past.length ? '<table class="tbl"><thead><tr><th>Exam</th><th>Date</th><th>Confirmed</th><th>Possible</th><th>Needs review</th><th></th></tr></thead><tbody>' + past.map(function (e) { return '<tr data-past="' + e.id + '"><td>' + esc(examTitle(e.set)) + "</td><td>" + new Date(e.end).toLocaleDateString() + '</td><td data-c="lo">…</td><td data-c="hi">…</td><td data-c="rv">…</td><td><a href="#/stats?tab=mock&report=' + e.id + '">Report</a></td></tr>'; }).join("") + "</tbody></table>" : '<p class="small muted">No mock finals yet.</p>') + "</div>";
    b.innerHTML = h;
    past.forEach(function (e) { F.AS.load("mock:" + e.id).then(function (at) {
      var tr = b.querySelector('[data-past="' + e.id + '"]'); if (!tr || !at) return; var s = at.sum, put = function (k, t) { tr.querySelector('[data-c="' + k + '"]').textContent = t; };
      put("lo", pct(s.low) + (s.verified ? " (AI verified)" : "")); put("hi", s.pending ? pct(s.low) + "–" + pct(s.high) : pct(s.low)); put("rv", s.counts.review + " parts");
    }, function () {}); });
    var sel = setup || "m1";
    b.querySelectorAll("[data-ex]").forEach(function (x) { x.onclick = function () { sel = x.getAttribute("data-ex"); b.querySelectorAll("[data-ex]").forEach(function (y) { y.classList.toggle("primary", y === x); }); b.querySelector("#prLink").href = "#/stats?tab=print&set=" + sel; }; });
    b.querySelector('[data-a="start"]').onclick = function () {
      var min = Math.max(0, Math.round(+b.querySelector("#exMin").value || 0)), res = {};
      b.querySelectorAll("[data-res]").forEach(function (c) { res[c.getAttribute("data-res")] = c.checked; });
      w.settings.examMin = min; w.settings.res = res;
      w.active = {id: U.uid("wx"), set: sel, start: Date.now(), min: min, res: res, answers: {}, i: 0, done: false};
      w.exams.push(w.active); save(); F.render();
    };
  };
  function examScore(e) {
    var auto = 0, an = 0, self = 0, sn = 0, selfDone = true, parts = 0, sum = 0;
    Object.keys(e.res || {}).forEach(function (qid) {
      var rr = e.res[qid];
      Object.keys(rr).forEach(function (pid) {
        var pr = rr[pid], comp = []; parts++;
        if (pr.auto != null) { auto += pr.auto; an++; comp.push(pr.auto); }
        if (pr.rubN) { if (pr.rub) { var f = pr.rub.filter(Boolean).length / pr.rubN; self += f; sn++; comp.push(f); } else { selfDone = false; comp.push(0); } }
        sum += comp.length ? comp.reduce(function (a, b) { return a + b; }, 0) / comp.length : 0;
      });
    });
    return {auto: an ? auto / an : null, self: sn ? self / sn : null, selfDone: selfDone, overall: parts ? sum / parts : null, parts: parts};
  }
  WB.examScore = examScore;
  function runExam(b, ex, qs) {
    var list = examQs(ex.set), i = Math.max(0, Math.min(list.length - 1, qs.i != null ? +qs.i : ex.i || 0)); ex.i = i; save();
    var q = list[i];
    var nav = '<div class="qnav" aria-label="Questions">' + list.map(function (x, k) { var a = ex.answers[x.id], any = a && Object.keys(a).some(function (p) { return Object.keys(a[p] || {}).some(function (kk) { var v = a[p][kk]; return v && (typeof v !== "object" || Object.keys(v).some(function (z) { return v[z]; })); }); }); return '<a href="#/stats?tab=mock&i=' + k + '" class="' + (k === i ? "on " : "") + (any || (ex.touched && ex.touched[x.id]) ? "done" : "") + '" aria-label="Question ' + (k + 1) + '">' + (k + 1) + "</a>"; }).join("") + "</div>";
    var top = '<div class="sess-bar wb-exam-bar no-print"><strong>' + esc(examTitle(ex.set)) + "</strong> · Question " + (i + 1) + " of " + list.length + ' · <span id="exClock"></span>' + nav + '<button class="btn sm" data-a="expex" title="Download the whole test as it is now, for an AI reviewer">Export</button><button class="btn sm danger" data-a="submit">Submit exam</button></div>';
    var navHtml = (i > 0 ? '<a class="btn" href="#/stats?tab=mock&i=' + (i - 1) + '">◀ Previous</a>' : "") + (i < list.length - 1 ? '<a class="btn primary" href="#/stats?tab=mock&i=' + (i + 1) + '">Next ▶</a>' : '<button class="btn primary" data-a="submit2">Review & submit</button>');
    V.workspace(b, q, {ctx: "exam", exam: ex, top: top, navHtml: navHtml});
    function submit() { F.ui.confirm("Submit the exam? Your handwriting will be locked and the results shown. This cannot be undone.", finish); }
    b.querySelectorAll('[data-a="submit"],[data-a="submit2"]').forEach(function (x) { x.onclick = submit; });
    b.querySelector('[data-a="expex"]').onclick = function () { F.ASview.exportTest("mock:" + ex.id); };
    var clk = b.querySelector("#exClock");
    function tick() {
      if (!clk.isConnected) { clearInterval(iv); return; }
      var el = Math.floor((Date.now() - ex.start) / 1000);
      if (ex.min) { var left = ex.min * 60 - el; if (left <= 0) { clearInterval(iv); F.ui.toast("Time is up — submitting.", "bad"); finish(); return; } clk.textContent = "⏱ " + Math.floor(left / 60) + ":" + U.pad(left % 60) + " left"; clk.className = left < 300 ? "bad" : ""; }
      else clk.textContent = "⏱ " + Math.floor(el / 60) + ":" + U.pad(el % 60) + " (no limit)";
    }
    var iv = setInterval(tick, 1000); tick(); cleanupAdd(function () { clearInterval(iv); });
    function finish() {
      clearInterval(iv);
      var w = st(); ex.done = true; ex.end = Date.now(); ex.res = {};
      list.forEach(function (x) {
        var v = ex.answers[x.id] || {}, graded = {};
        x.parts.forEach(function (p) { graded[p.id] = G.part(p, v[p.id], false); });
        var a = WB.record(x, v, graded, {mode: "exam", ink: "st:" + ex.id + ":" + x.id, exam: ex.id});
        ex.res[x.id] = {}; x.parts.forEach(function (p) { ex.res[x.id][p.id] = {auto: graded[p.id].auto, rev: graded[p.id].rev || undefined, tags: graded[p.id].tags, rubN: (p.rubric || []).length, rub: null, att: a.id}; });
      });
      w.active = null; save();
      Promise.all(list.map(function (x) { return F.Ink.load("st:" + ex.id + ":" + x.id).then(function (d) { return d ? F.Ink.lock(d.id) : null; }); })).catch(function (e) { F.ui.toast("Some handwriting could not be locked: " + e.message, "bad"); }).then(function () { F.go("#/stats?tab=mock&report=" + ex.id); });
    }
  }
  function report(b, id) {
    var w = st(), ex = w.exams.filter(function (e) { return e.id === id; })[0];
    if (!ex) { b.innerHTML = '<div class="card">Exam not found.</div>'; return; }
    var list = examQs(ex.set), dur = Math.round((ex.end - ex.start) / 6e4);
    var h = '<div class="card"><h2>' + esc(examTitle(ex.set)) + ' — results</h2><div class="gym-kpis">' +
      [[dur + " min", "time used" + (ex.min ? " of " + ex.min : "")]].map(function (k) { return '<div class="gk"><div class="kpi">' + esc(k[0]) + '</div><div class="tiny muted">' + esc(k[1]) + "</div></div>"; }).join("") + "</div>" +
      '<p class="tiny muted"><span class="gtag auto">auto-checked</span> numbers, choices and hypotheses were verified by Finals HQ. <span class="gtag self">self-assessed</span> written explanations stay pending until you save a self-check below or import an AI review. Pending is never counted as wrong.</p>' +
      '<div class="row"><button class="btn" data-a="pdf">Export exam (PDF with handwriting)</button><button class="btn" data-a="aipdf">Export for AI review (no answers)</button><a class="btn primary" href="#/stats?tab=work&start=weak">Targeted practice →</a></div></div><div id="asPanel"></div>';
    list.forEach(function (q, k) {
      var rr = ex.res[q.id] || {}, v = ex.answers[q.id] || {};
      h += '<div class="card"><div class="card-h"><h3>' + (k + 1) + ". " + esc(q.title) + '</h3><a class="btn sm" href="#/stats?tab=mreview&ex=' + ex.id + "&q=" + q.id + '">See my handwriting</a></div><div class="orig-q small">' + esc(q.text) + "</div>";
      q.parts.forEach(function (p) {
        var pr = rr[p.id] || {};
        h += '<div class="clarify"><strong>' + esc(p.label) + "</strong> " + esc(p.text) + p.fields.map(function (f) { if (f.type === "written" || f.learnOnly) return ""; G.prep(p); return resHtml(G.field(f, (v[p.id] || {})[f.k])); }).join("") + '<div data-ai="' + p.id + '"></div>' +
          '<details><summary class="small">Verified steps</summary><div class="orig-q small">' + esc(p.key) + "</div></details>" +
          ((p.rubric || []).length ? '<div class="rubric"><span class="gtag self">self-assessed</span>' + p.rubric.map(function (r, i) { return '<label><input type="checkbox" data-xr="' + q.id + "|" + p.id + '" data-i="' + i + '"' + (pr.rub && pr.rub[i] ? " checked" : "") + "> " + esc(r) + "</label>"; }).join("") + "</div>" : "") + "</div>";
      });
      h += "</div>";
    });
    b.innerHTML = h;
    var panel = F.ASview.panel(b.querySelector("#asPanel"), "mock:" + ex.id, {onLoad: function (at) {
      at.questions.forEach(function (q) { q.parts.forEach(function (p) { var d = b.querySelector('[data-ai="' + p.id + '"]'); if (d) d.innerHTML = '<div class="small" style="margin:.3rem 0">' + F.ASview.chip(p.status) + ' <span class="muted">' + F.AS.pts(p.earned) + (p.pending ? " to " + F.AS.pts(p.earned + p.pending) : "") + " / " + p.points + (p.points === 1 ? " point" : " points") + (p.reason && !p.ai ? ". " + esc(p.reason) : "") + "</span></div>" + F.ASview.partAI(p); }); });
    }});
    b.querySelectorAll("[data-xr]").forEach(function (c) {
      c.onchange = function () {
        var ids = c.getAttribute("data-xr").split("|"), qid = ids[0], pid = ids[1], pr = ex.res[qid][pid], arr = [];
        b.querySelectorAll('[data-xr="' + qid + "|" + pid + '"]').forEach(function (x) { arr[+x.getAttribute("data-i")] = x.checked; });
        pr.rub = arr; if (pr.att) WB.setRubric(pr.att, pid, arr); save(); panel.redraw();
      };
    });
    function pdf(withNothing) {
      F.Ink.packagePDF(list.map(function (q, k) { return {title: (k + 1) + ". " + q.title, text: qExportText(q, k === 0 && withNothing), docId: "st:" + ex.id + ":" + q.id}; })).then(function (bl) { F.Ink.deliver(bl, (withNothing ? "ai-review-" : "") + "math130-" + ex.set + "-" + U.today() + ".pdf"); });
    }
    b.querySelector('[data-a="pdf"]').onclick = function () { pdf(false); };
    b.querySelector('[data-a="aipdf"]').onclick = function () { pdf(true); };
  }
  V.mreview = function (b, qs) {
    var q = WB.byId(qs.q); if (!q) { b.innerHTML = '<div class="card">Not found.</div>'; return; }
    var qh = '<div class="pw-card"><a href="#/stats?tab=mock&report=' + esc(qs.ex) + '">← Exam results</a><h2>' + esc(q.title) + '</h2><div class="orig-q">' + esc(q.text) + "</div>" + q.parts.map(function (p) { return '<p class="small"><strong>' + esc(p.label) + "</strong> " + esc(p.text) + '</p><details class="clarify"><summary>Verified steps</summary><div class="orig-q small">' + esc(p.key) + "</div></details>"; }).join("") + "</div>";
    var sh = F.PW.mount(b, {qHtml: qh, docId: "st:" + qs.ex + ":" + q.id, readOnly: true, fileName: "mock-" + q.id});
    cleanupAdd(function () { sh.destroy(); });
  };

  /* printable exam (for real paper) */
  V.print = function (b, qs) {
    var list = examQs(qs.set || "official");
    b.innerHTML = '<div class="no-print notice info">Printable version — use your browser\'s Print (⌘P / Share → Print). Answers are not included. <button class="btn sm" onclick="window.print()">Print</button> <a href="#/stats?tab=mock">Back</a></div>' +
      '<div class="print-page"><h1>' + esc(examTitle(qs.set || "official")) + '</h1><p>Name: ______________________ Date: __________</p><p><strong>Instructions:</strong> ' + esc(OFF.instructions) + "</p></div>" +
      list.map(function (q, k) { return '<div class="print-page"><h2>' + (k + 1) + ". " + esc(q.title) + '</h2><div class="orig-q">' + esc(q.text) + "</div>" + q.parts.map(function (p) { return "<p><strong>" + esc(p.label) + "</strong> " + esc(p.text) + '</p><div class="print-lines" style="height:' + (p.fields.some(function (f) { return f.type === "written"; }) ? 190 : 130) + 'px"></div>'; }).join("") + "</div>"; }).join("");
  };

  /* ---------------------------------------------------------------- study guide */
  var GUIDE = [
    ["1. Sampling & Experimental Design", ["sampling", "param-stat"], "**Population** = all individuals or items of interest. **Sample** = the subset actually selected for data collection.\n\n**Biased sample:** the method systematically favours some outcomes or groups.\n- *Selection / undercoverage bias:* some subgroups are left out or under-represented.\n- *Voluntary response bias:* people choose themselves (attracts strong opinions).\n- *Nonresponse bias:* selected people can't be reached or refuse, and their answers would differ.\n\n**Random sampling** (e.g. a Simple Random Sample: every group of size n has an equal chance) eliminates systematic bias.\n\n**Parameter** describes a population (p, μ); **statistic** describes a sample (p̂, x̄).", "Example: an online poll that anyone may answer → voluntary response bias."],
    ["2. Descriptive Statistics", ["descriptive"], "x̄ = Σxᵢ / n — the average; sensitive to outliers.\n\ns² = Σ(xᵢ − x̄)² / (n − 1) — divide by **n − 1** (degrees of freedom).\n\ns = √s² — typical distance from the mean, in the data's units.\n\nSteps: mean → deviations xᵢ − x̄ → square them → add → ÷ (n − 1) → square root.", "Example: 2, 4, 6 → x̄ = 4; deviations −2, 0, 2; squares 4, 0, 4; s² = 8/2 = 4; s = 2."],
    ["3. Basic Probability & Normal Distributions", ["probability", "normal"], "0 ≤ P(A) ≤ 1 · P(Aᶜ) = 1 − P(A) · P(A ∪ B) = P(A) + P(B) − P(A ∩ B) · disjoint: P(A ∩ B) = 0, so P(A ∪ B) = P(A) + P(B).\n\nz = (x − μ) / σ — standard deviations from the mean.\n- Left tail P(Z ≤ z): read the cumulative z-table.\n- Right tail P(Z ≥ z): 1 − table value.\n- Between: larger cumulative area − smaller.", "Example: μ = 50, σ = 10, P(X > 65): z = 1.50, 1 − 0.9332 = 0.0668."],
    ["4. Confidence Intervals", ["ci-prop", "ci-mean", "ci-interp"], "Point estimate ± (critical value) × (standard error).\n\n| Parameter | Conditions | Interval |\n|---|---|---|\n| p | random; np̂ ≥ 10 and n(1 − p̂) ≥ 10 | p̂ ± z*√(p̂(1 − p̂)/n) |\n| μ (σ unknown) | random; n ≥ 30 or Normal population | x̄ ± t*·s/√n, df = n − 1 |\n| μ (σ known) | random; n ≥ 30 or Normal population | x̄ ± z*·σ/√n |\n\nInterpretation: “We are C% confident that the true population [mean/proportion] lies between [lower] and [upper].” It does **not** mean a C% probability that the fixed parameter is in this one interval.", "Higher confidence → wider. Larger n → narrower."],
    ["5. Hypothesis Testing (1-Sample)", ["ht-prop", "ht-mean", "ht-decision"], "1. **Hypotheses:** H₀ always has “=” (p = p₀ or μ = μ₀). Hₐ: <, > or ≠ (what you suspect).\n2. **Conditions & statistic:**\n- proportion: random; np₀ ≥ 10 and n(1 − p₀) ≥ 10 (use p₀, not p̂); z = (p̂ − p₀)/√(p₀(1 − p₀)/n)\n- mean (σ unknown): random; n ≥ 30 or Normal; t = (x̄ − μ₀)/(s/√n), df = n − 1\n3. **p-value** (assuming H₀ true): left (<) area left · right (>) area right · two-tailed (≠) 2 × one tail.\n4. **Decide & conclude:** p ≤ α → reject H₀ (convincing evidence for Hₐ). p > α → fail to reject H₀ (insufficient evidence; never “accept H₀”). Always conclude in context.", "Failing to reject never proves H₀."]
  ];
  V.guide = function (b) {
    b.innerHTML = '<div class="card"><p class="small">The professor\'s <em>Comprehensive Course Study Guide</em>, condensed. Every section ends with practice on exactly that topic. <span class="src prof">Course material</span></p></div>' +
      GUIDE.map(function (g) {
        var n = BANK.practice.filter(function (q) { return g[1].indexOf(q.topic) >= 0; }).length, off = OFF.qs.filter(function (q) { return g[1].indexOf(q.topic) >= 0; });
        return '<div class="card"><h2>' + esc(g[0]) + "</h2>" + md(g[2]) + '<p class="small muted">' + esc(g[3]) + '</p><div class="row">' + g[1].map(function (t) { return '<a class="btn sm primary" href="#/stats?tab=work&start=topic&topic=' + t + '">Practise: ' + esc(WB.topicName(t)) + "</a>"; }).join("") +
          off.map(function (q) { return '<a class="btn sm" href="#/stats?tab=solve&q=' + q.id + '">Official Q' + q.n + "</a>"; }).join("") + '</div><div class="tiny muted">' + n + " practice questions on this section.</div></div>";
      }).join("");
  };

  /* ---------------------------------------------------------------- readiness */
  V.ready = function (b) {
    var r = WB.readiness(), o = r.official;
    function box(t, v, src, note) { return '<div class="gk"><div class="tiny muted">' + esc(t) + '</div><div class="kpi">' + (v.v == null ? "—" : pct(v.v)) + '</div><div class="src-l">' + src + (v.n ? " · " + v.n + " answers" : " · no data yet") + "</div>" + (note ? '<div class="tiny muted">' + esc(note) + "</div>" : "") + "</div>"; }
    var ex = r.exams.map(function (e) { var at = F.AS.build("mock:" + e.id), s = at.sum; return '<li><a href="#/stats?tab=results&a=mock:' + e.id + '">' + esc(examTitle(e.set)) + "</a>: " + pct(s.low) + " confirmed" + (s.pending ? ", possible " + pct(s.low) + "–" + pct(s.high) : "") + (s.verified ? " (verified by AI review)" : "") + "</li>"; }).join("");
    b.innerHTML = '<div class="card"><h2>Statistics readiness</h2><p class="small">Computed only from what you actually did. Targets for an A (preparation goals, not a grade prediction): all 12 official questions and 29 parts mastered, and ≥ 95% on unfamiliar mock finals.</p>' +
      '<div class="ready-grid">' +
      '<div class="gk"><div class="tiny muted">Official questions mastered</div><div class="kpi">' + o.qMastered + "/12</div>" + F.ui.bar(o.qMastered / 12) + '<div class="src-l">auto + self-assessed</div></div>' +
      '<div class="gk"><div class="tiny muted">Official answer parts mastered</div><div class="kpi">' + o.pMastered + "/29</div>" + F.ui.bar(o.pMastered / 29) + '<div class="src-l">auto + self-assessed</div></div>' +
      box("Numerical answers", r.num, "auto-checked") + box("Hypotheses", r.hyp, "auto-checked") + box("Decisions (reject / fail)", r.dec, "auto-checked") + box("Choosing the method", r.method, "auto-checked", "advanced problems") +
      box("Conditions", r.cond, "auto + self-assessed") + box("Interpreting intervals", r.interp, "self-assessed") + box("Conclusions in context", r.conc, "self-assessed") +
      box("Independent problem solving", r.indep, "practice parts fully right, no solution seen") + box("Advanced problems", r.adv, "parts fully right") +
      "</div></div>" +
      '<div class="card"><h2>Mock finals</h2>' + (ex ? "<ul>" + ex + "</ul>" : '<p class="small muted">No mock final yet.</p>') + '<a class="btn" href="#/stats?tab=mock">Mock finals →</a></div>' +
      '<div class="card"><h2>Recent mistake patterns</h2>' + (WB.weakList().length ? "<ul>" + WB.weakList().slice(0, 8).map(function (x) { return "<li>" + esc(x.name) + " — " + x.n + "×</li>"; }).join("") + "</ul>" : '<p class="small muted">None recorded. Only mistakes the auto-checker could identify, or that you marked in a self-check, appear here.</p>') + "</div>";
  };
})();

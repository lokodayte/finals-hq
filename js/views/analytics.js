(function () {
  var F = FHQ, U = F.u, E = F.E, P = F.P;
  F.views.analytics = function (el) {
    var S = F.S, h = '<div class="page-h"><div><h1>Progress analytics</h1><div class="muted small">Readiness is evidence-based. Study time is shown separately and is never treated as proof of understanding.</div></div></div>';
    // readiness cards
    h += '<div class="grid g3">' + ["stats", "prog", "phil"].map(function (sub) {
      var r = E.readiness(sub), d = F.P.deadline({stats: "stats-exam", prog: "prog-exam", phil: "phil-exam"}[sub]);
      var x = '<div class="card s-' + sub + '" style="border-top:3px solid var(--c)"><div class="row between"><h2 style="margin:0">' + F.subjects[sub].name + "</h2>" + (d && d.date ? '<span class="small muted">' + U.countdown(U.deadlineDate(d)) + "</span>" : "") + '</div><div class="kpi">' + (r.score == null ? '<span class="muted" style="font-size:1.1rem">Not assessed yet</span>' : Math.round(r.score * 100) + "%") + "</div>";
      if (r.score == null) x += '<p class="small">Needs at least ' + r.need + " answered questions (have " + r.n + ") before a percentage is meaningful.</p>" + F.ui.bar(r.n / r.need);
      else {
        x += '<table class="tbl small"><tbody>' + [["Practice accuracy (recent, per topic)", r.parts.accuracy, r.weights.accuracy], ["Topic coverage (≥5 answers each)", r.parts.coverage, r.weights.coverage], ["Latest full simulation", r.parts.simulation, r.weights.simulation], ["Unresolved mistakes (fewer = higher)", r.parts.mistakes, r.weights.mistakes]].map(function (row) { return "<tr><td>" + row[0] + "</td><td>" + (row[1] == null ? "none yet" : U.pct(row[1])) + '</td><td class="muted">×' + row[2].toFixed(2) + "</td></tr>"; }).join("") + "</tbody></table>" + (r.provisional ? '<p class="tiny warn">Provisional: no full simulation yet — its weight is spread over the other parts.</p>' : "");
      }
      x += "<h4>What’s holding you back</h4>" + (r.blocking.length ? '<ul class="small">' + r.blocking.slice(0, 7).map(function (b) { return "<li>" + (b.topic ? "<strong>" + U.esc(E.topicName(sub, b.topic)) + "</strong>: " : "") + U.esc(b.why) + "</li>"; }).join("") + (r.blocking.length > 7 ? "<li>… " + (r.blocking.length - 7) + " more</li>" : "") + "</ul>" : '<p class="small good">Nothing flagged.</p>');
      return x + "</div>";
    }).join("") + "</div>";

    // scores over time (line, ≤3 series, legend + direct labels)
    var series = ["stats", "prog", "phil"].map(function (sub) { return {sub: sub, pts: S.examHistory.filter(function (e) { return e.subject === sub && e.score != null && (e.mode === "sim" || e.mode === "quick" || e.mode === "diag"); }).map(function (e) { return {t: e.end, v: e.score, title: e.title}; })}; }).filter(function (s) { return s.pts.length; });
    h += '<div class="grid g2" style="margin-top:.9rem"><div class="card"><h2>Practice exam scores over time</h2>' + (series.length ? lineChart(series) : '<p class="muted small">No completed diagnostics, quizzes or simulations yet.</p>') + "</div>";
    // daily study bars
    var days = []; for (var d = F.planWindow.start; d <= F.planWindow.end; d = U.addDays(d, 1)) days.push(d);
    var mins = days.map(function (x) { return P.studiedOn(x); });
    h += '<div class="card"><h2>Daily focused study (Dec 4–18)</h2>' + barChart(days, mins) + '<p class="small muted">' + consistency(days, mins) + "</p></div></div>";

    // per subject table
    var bySub = P.studiedBySubject();
    var rows = Object.keys(F.subjects).map(function (k) {
      var tasks = S.tasks.filter(function (t) { return t.subject === k && P.isStudy(t) && !P.obsolete(t) && !t.dismissed; }), done = tasks.filter(function (t) { return t.done; });
      var rem = tasks.filter(function (t) { return !t.done; }).reduce(function (s, t) { return s + (+t.dur || 0); }, 0);
      return {k: k, min: bySub[k] || 0, done: done.length, total: tasks.length, rem: rem};
    }).filter(function (r) { return r.total || r.min; });
    var maxMin = Math.max.apply(null, rows.map(function (r) { return r.min; }).concat([1]));
    h += '<div class="card" style="margin-top:.9rem"><h2>By subject</h2><table class="tbl"><thead><tr><th>Subject</th><th style="width:30%">Time studied</th><th>Tasks done</th><th>Remaining planned work</th></tr></thead><tbody>' + rows.map(function (r) { return "<tr><td>" + F.ui.badge(r.k) + " " + F.subjects[r.k].name + '</td><td><div class="row" style="flex-wrap:nowrap"><div style="flex:1">' + '<div class="bar"><i style="width:' + (r.min / maxMin * 100).toFixed(1) + '%;background:' + F.subjects[r.k].color + '"></i></div></div><span class="small" style="min-width:3.5rem;text-align:right">' + U.dur(r.min) + "</span></div></td><td>" + r.done + " / " + r.total + "</td><td>" + U.dur(r.rem) + "</td></tr>"; }).join("") + "</tbody></table></div>";

    // topic accuracy
    h += '<div class="grid g3" style="margin-top:.9rem">' + ["stats", "prog", "phil"].map(function (sub) {
      var ts = E.topicStats(sub);
      return '<div class="card"><h3>' + F.subjects[sub].name + ' — accuracy by topic</h3><table class="tbl small"><thead><tr><th>Topic</th><th>n</th><th>Recent</th></tr></thead><tbody>' + Object.keys(ts).map(function (k) { var o = ts[k]; return "<tr><td>" + U.esc(E.topicName(sub, k)) + "</td><td>" + o.n + '</td><td class="lv-' + o.level + '" title="' + E.levelLabel[o.level] + '">' + (o.n < E.MIN_TOPIC ? (o.n ? U.pct(o.acc) + "*" : "—") : U.pct(o.acc)) + "</td></tr>"; }).join("") + '</tbody></table><p class="tiny muted">* fewer than ' + E.MIN_TOPIC + " answers — not classified yet. Recent = last 10.</p></div>";
    }).join("") + "</div>";

    // mistakes & flashcards
    var rec = Object.keys(S.mistakes).map(function (k) { return S.mistakes[k]; }).filter(function (m) { return m.count >= 2 && E.Q[m.qid]; }).sort(function (a, b) { return b.count - a.count; });
    var cards = E.allCards(), cm = {};
    cards.forEach(function (c) { var o = cm[c.subject] = cm[c.subject] || {n: 0, seen: 0, m: 0}; o.n++; if (S.cards[c.id]) o.seen++; if (E.cardMastered(c.id)) o.m++; });
    h += '<div class="grid g2" style="margin-top:.9rem"><div class="card"><h2>Recurring mistakes</h2>' + (rec.length ? '<table class="tbl small"><thead><tr><th>Question</th><th>Topic</th><th>Times</th><th>Status</th></tr></thead><tbody>' + rec.slice(0, 12).map(function (m) { return '<tr><td><a href="#/exams?start=one&q=' + m.qid + '">' + U.esc(E.Q[m.qid].title) + "</a></td><td>" + U.esc(E.topicName(m.subject, m.topic)) + "</td><td>" + m.count + "</td><td>" + (m.mastered ? '<span class="good">mastered</span>' : "open") + "</td></tr>"; }).join("") + "</tbody></table>" : '<p class="muted small">None yet (a mistake made twice or more appears here).</p>') +
      '</div><div class="card"><h2>Flashcard mastery</h2><table class="tbl small"><thead><tr><th>Subject</th><th>Cards</th><th>Seen</th><th>Mastered</th></tr></thead><tbody>' + Object.keys(cm).map(function (k) { return "<tr><td>" + F.ui.badge(k) + " " + F.subjects[k].name + "</td><td>" + cm[k].n + "</td><td>" + cm[k].seen + "</td><td>" + cm[k].m + " (" + U.pct(cm[k].m / cm[k].n) + ")</td></tr>"; }).join("") + '</tbody></table><p class="tiny muted">Mastered = reviewed ≥2 times and current interval ≥3 days.</p></div></div>';
    el.innerHTML = h;
  };

  function consistency(days, mins) {
    var today = U.today(), past = days.filter(function (d) { return d <= today; }), n = 0, streak = 0;
    past.forEach(function (d, i) { if (mins[days.indexOf(d)] >= 25) n++; });
    for (var i = days.indexOf(today) >= 0 ? days.indexOf(today) : days.length - 1; i >= 0; i--) { if (mins[i] >= 25) streak++; else if (days[i] !== today) break; }
    return past.length ? "Studied ≥25 min on " + n + " of " + past.length + " days so far · current streak " + streak + " day" + (streak === 1 ? "" : "s") + "." : "The finals period hasn’t started.";
  }
  function barChart(days, mins) {
    var W = 420, H = 210, pad = 30, bw = (W - pad - 10) / days.length, max = Math.max(60, Math.max.apply(null, mins)), cap = F.S.settings.dailyCap, top = Math.max(max, cap);
    var y = function (v) { return H - 24 - v / top * (H - 44); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="chart" role="img" aria-label="Minutes studied per day">';
    [0, 60, 120, 180, 240, 300].filter(function (v) { return v <= top; }).forEach(function (v) { s += '<line x1="' + pad + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)"/><text x="' + (pad - 4) + '" y="' + (y(v) + 3) + '" font-size="11" text-anchor="end" fill="var(--muted)">' + v / 60 + "h</text>"; });
    s += '<line x1="' + pad + '" x2="' + W + '" y1="' + y(cap) + '" y2="' + y(cap) + '" stroke="var(--muted)" stroke-dasharray="4 3"/><text x="' + (W - 2) + '" y="' + (y(cap) - 3) + '" font-size="11" text-anchor="end" fill="var(--muted)">daily cap</text>';
    days.forEach(function (d, i) {
      var v = mins[i], x = pad + i * bw + 2, w = Math.max(2, bw - 4), hh = H - 24 - y(v);
      if (v > 0) s += '<path d="M' + x + "," + (H - 24) + "V" + (y(v) + Math.min(4, hh)) + "q0,-4 4,-4h" + (w - 8) + "q4,0 4,4V" + (H - 24) + 'Z" fill="var(--accent)"><title>' + U.dayName(d) + ": " + U.dur(v) + "</title></path>";
      s += '<rect x="' + (x - 2) + '" y="10" width="' + bw + '" height="' + (H - 34) + '" fill="transparent"><title>' + U.dayName(d) + ": " + U.dur(v) + "</title></rect>";
      s += '<text x="' + (x + w / 2) + '" y="' + (H - 10) + '" font-size="11" text-anchor="middle" fill="var(--muted)">' + U.parseYmd(d).getDate() + "</text>";
    });
    return s + "</svg>";
  }
  function lineChart(series) {
    var W = 420, H = 230, pad = 36, all = []; series.forEach(function (s) { s.pts.forEach(function (p) { all.push(p.t); }); });
    var t0 = Math.min.apply(null, all), t1 = Math.max.apply(null, all); if (t1 === t0) { t0 -= 864e5; t1 += 864e5; }
    var x = function (t) { return pad + (t - t0) / (t1 - t0) * (W - pad - 84); }, y = function (v) { return 14 + (1 - v) * (H - 40); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="chart" role="img" aria-label="Practice exam scores over time">';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) { s += '<line x1="' + pad + '" x2="' + (W - 84) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)"/><text x="' + (pad - 4) + '" y="' + (y(v) + 3) + '" font-size="11" text-anchor="end" fill="var(--muted)">' + v * 100 + "%</text>"; });
    s += '<line x1="' + pad + '" x2="' + (W - 84) + '" y1="' + y(0.9) + '" y2="' + y(0.9) + '" stroke="var(--good)" stroke-dasharray="4 3"/><text x="' + (pad + 4) + '" y="' + (y(0.9) + 13) + '" font-size="11" fill="var(--muted)">90% goal</text>';
    var labels = [];
    series.forEach(function (se) {
      var c = F.subjects[se.sub].color, pts = se.pts;
      s += '<polyline fill="none" stroke="' + c + '" stroke-width="2" points="' + pts.map(function (p) { return x(p.t) + "," + y(p.v); }).join(" ") + '"/>';
      pts.forEach(function (p) { s += '<circle cx="' + x(p.t) + '" cy="' + y(p.v) + '" r="4.5" fill="' + c + '" stroke="var(--panel)" stroke-width="2"><title>' + U.esc(p.title) + " — " + Math.round(p.v * 100) + "% (" + new Date(p.t).toLocaleDateString() + ")</title></circle>"; });
      var l = pts[pts.length - 1]; labels.push({x: x(l.t) + 8, y: y(l.v) + 4, t: F.subjects[se.sub].short + " " + Math.round(l.v * 100) + "%"});
    });
    labels.sort(function (a, b) { return a.y - b.y; });
    for (var i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 14) labels[i].y = labels[i - 1].y + 14; // keep direct labels apart
    labels.forEach(function (lb) { s += '<text x="' + lb.x + '" y="' + lb.y + '" font-size="12" fill="var(--text)">' + lb.t + "</text>"; });
    s += "</svg>";
    s += '<div class="row small">' + series.map(function (se) { return '<span class="row" style="gap:.3rem"><span class="dot" style="background:' + F.subjects[se.sub].color + '"></span>' + F.subjects[se.sub].name + " (" + se.pts.length + ")</span>"; }).join("") + "</div>";
    return s;
  }
})();

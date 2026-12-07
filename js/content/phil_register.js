/* Registers the guided mastery-test and comparison questions in the shared Philosophy question bank
   (loaded BEFORE engine.js). New ids: ph-g-<topic>-<t#> and ph-c-<comparison>-<#>. Existing ids are untouched.
   g:true marks them so the three existing practice tests keep exactly their original questions. */
(function () {
  var F = FHQ, Q = F.philQuestions, lvlDiff = {1: 1, 2: 2, 3: 2, 4: 3};
  function add(id, topic, x, extra) {
    var q = {id: id, subject: "phil", topic: topic, diff: lvlDiff[x.l || 2], kind: "mcq", core: (x.l || 2) < 4, g: true, level: x.l || 3, tag: x.tag || "confuse", concept: x.c || null,
      title: F.philTopics[topic] + " — " + ["", "Recognition", "Understanding", "Application", "Exam preparation"][x.l || 3],
      stem: "", parts: [{type: "mcq", prompt: x.q, choices: x.o, answer: x.a, no: x.no}],
      solution: x.why, source: (F.philThinkers.filter(function (t) { return t.id === topic; })[0] || {}).source || "prof"};
    if (extra) Object.keys(extra).forEach(function (k) { q[k] = extra[k]; });
    Q.push(q);
  }
  Object.keys(F.philGuided || {}).forEach(function (topic) {
    F.philGuided[topic].test.forEach(function (x) { add("ph-g-" + topic + "-" + x.id, topic, x); });
  });
  (F.philCompareT || []).forEach(function (c) {
    c.qs.forEach(function (x, i) { add("ph-c-" + c.id + "-" + (i + 1), c.topic, {l: 4, tag: "confuse", c: null, q: x.q, o: x.o, a: x.a, why: x.why, no: x.no}, {cmp: c.id}); });
  });
})();

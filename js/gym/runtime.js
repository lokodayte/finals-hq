/* F.PY — talks to the Python worker. One request at a time; a watchdog terminates and restarts the
   worker if something hangs (the harness also stops infinite loops itself with a step limit). */
(function () {
  var F = FHQ;
  var worker = null, state = "idle", stage = 0, stageText = "", err = "", seq = 0, cur = null, listeners = [], gen = 0;
  var TIMEOUT = {init: 120000, tests: 25000, run: 15000, shell_reset: 15000, shell_push: 12000, shell_state: 8000};

  function emit() { listeners.slice().forEach(function (fn) { try { fn(PY.status()); } catch (e) {} }); }
  function spawn() {
    try { worker = new Worker("js/gym/worker.js?v=fhq-v13") /* keep the tag in step with sw.js VERSION */; gen++; }
    catch (e) { state = "error"; err = "This browser blocked the Python worker (" + e.message + ")."; emit(); return false; }
    worker.onmessage = function (e) {
      var d = e.data;
      if (d.type === "progress") { stage = d.stage; stageText = d.text; if (d.stage >= 4) { state = state === "busy" ? "busy" : "ready"; } emit(); return; }
      if (d.type === "result" && cur && cur.id === d.id) {
        var c = cur; cur = null; clearTimeout(c.timer);
        if (state !== "error") state = "ready";
        if (d.ok) c.res(d.out); else { if (c.op === "init") { state = "error"; err = d.fatal; } c.rej(new Error(d.fatal)); }
        emit(); pump();
      }
    };
    worker.onerror = function (e) { e.preventDefault && e.preventDefault(); fail("The Python worker crashed (" + (e.message || "unknown error") + ")."); };
    return true;
  }
  function fail(msg) {
    if (worker) { worker.terminate(); worker = null; }
    var c = cur; cur = null;
    state = "error"; err = msg; stage = 0; emit();
    if (c) { clearTimeout(c.timer); c.rej(new Error(msg)); }
    queue.splice(0).forEach(function (q) { q.rej(new Error(msg)); });
  }
  var queue = [];
  function pump() {
    if (cur || !queue.length) return;
    if (!worker && !spawn()) { queue.splice(0).forEach(function (q) { q.rej(new Error(err)); }); return; }
    cur = queue.shift(); cur.id = ++seq;
    if (state !== "loading") state = stage >= 4 ? "busy" : "loading";
    emit();
    var limit = (TIMEOUT[cur.op] || 20000) + (stage >= 4 ? 0 : TIMEOUT.init);
    cur.timer = setTimeout(function () { restart("timeout"); }, limit);
    worker.postMessage({id: cur.id, op: cur.op, payload: cur.payload});
  }
  function restart(why) {
    var c = cur; cur = null;
    if (worker) { worker.terminate(); worker = null; }
    stage = 0; state = "idle"; emit();
    if (c) { clearTimeout(c.timer); c.rej(Object.assign(new Error(why === "stop" ? "Stopped." : "Your code ran too long and was stopped (" + Math.round((TIMEOUT[c.op] || 20000) / 1000) + " s). Python restarts automatically."), {stopped: true, why: why})); }
    if (queue.length) pump();
  }

  var PY = F.PY = {
    status: function () { return {state: state, stage: stage, text: stageText, error: err, busy: !!cur, gen: gen}; },
    on: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (x) { return x !== fn; }); }; },
    ready: function () { return stage >= 4 && !!worker; },
    load: function () { if (PY.ready()) return Promise.resolve("ok"); return PY.call("init"); },
    call: function (op, payload) {
      if (state === "error") { state = "idle"; err = ""; }
      return new Promise(function (res, rej) { queue.push({op: op, payload: payload, res: res, rej: rej}); pump(); });
    },
    /* Stop button: kill whatever is running; the worker is rebuilt on the next request. */
    stop: function () { if (cur) restart("stop"); },
    json: function (op, payload) { return PY.call(op, payload).then(function (s) { return JSON.parse(s); }); }
  };
})();

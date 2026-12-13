/* Coding Gym Python worker: real CPython (Pyodide) running in a Web Worker.
   The page can terminate this worker at any time (Stop button / watchdog) without freezing.
   Paths are relative to this file, so the app works under any sub-path (e.g. /finals-hq/). */
var PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
var py = null, booting = null, Q = self.location.search; // same ?v= tag as this file, so caches never mix versions

function progress(stage, text) { postMessage({type: "progress", stage: stage, text: text}); }

async function boot() {
  progress(1, "Downloading the Python runtime (about 10 MB, only the first time)…");
  importScripts(PYODIDE_URL + "pyodide.js");
  progress(2, "Starting Python…");
  py = await loadPyodide({indexURL: PYODIDE_URL});
  progress(3, "Loading the grader and the Marist Exchange code…");
  var res = await Promise.all([
    fetch("../../py/gym_harness.py" + Q, {cache: "no-cache"}).then(function (r) { if (!r.ok) throw new Error("gym_harness.py: HTTP " + r.status); return r.text(); }),
    fetch("../../py/marist_exchange_baseline_code.py" + Q, {cache: "no-cache"}).then(function (r) { if (!r.ok) throw new Error("baseline code: HTTP " + r.status); return r.text(); })
  ]);
  py.FS.mkdirTree("/fhq");
  py.FS.writeFile("/fhq/gym_harness.py", res[0]);
  py.runPython("import sys\nsys.path.insert(0, '/fhq')\nimport gym_harness as H\n");
  py.globals.set("_baseline_src", res[1]);
  py.runPython("H.init('/fhq/run', _baseline_src, True)\nimport sys\nsys.setrecursionlimit(400)\n");
  py.globals.delete("_baseline_src");
  progress(4, "Python is ready.");
}

function call(fn, arg) {
  py.globals.set("_arg", typeof arg === "string" ? arg : JSON.stringify(arg));
  var out = py.runPython("H." + fn + "(_arg)");
  py.globals.delete("_arg");
  return out;
}

self.onmessage = async function (e) {
  var m = e.data;
  try {
    if (!py) { if (!booting) booting = boot(); await booting; }
    var out;
    if (m.op === "init") out = "ok";
    else if (m.op === "tests") out = call("run_tests", m.payload);
    else if (m.op === "run") out = call("run_program", m.payload);
    else if (m.op === "shell_reset") out = call("shell_reset", m.payload);
    else if (m.op === "shell_push") out = call("shell_push", m.payload);
    else if (m.op === "shell_state") { py.globals.set("_arg", ""); out = py.runPython("H.shell_state()"); }
    else throw new Error("unknown op " + m.op);
    postMessage({type: "result", id: m.id, ok: true, out: out});
  } catch (err) {
    booting = py ? booting : null;
    postMessage({type: "result", id: m.id, ok: false, fatal: String(err && err.message || err).slice(-1500)});
  }
};

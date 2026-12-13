/* Offline cache for the app shell. Bump VERSION after every deploy so phones pick up changes. */
var VERSION = "fhq-v8";
var SHELL = ["./", "./index.html", "./css/app.css", "./css/theme.css", "./manifest.webmanifest", "./assets/icon.svg", "./assets/icon-192.png", "./js/content/plan.js", "./js/content/stats_questions.js", "./js/content/stats_lessons.js", "./js/statmath.js", "./js/math.js", "./js/core.js", "./js/engine.js", "./js/planner.js", "./js/components.js", "./js/gym/bank.js", "./js/gym/reference.js", "./js/gym/runtime.js", "./js/gym/editor.js", "./js/gym/engine.js", "./js/views/start.js", "./js/views/dashboard.js", "./js/views/planner.js", "./js/views/library.js", "./js/views/stats.js", "./js/views/gym.js", "./js/views/exams.js", "./js/views/practice.js", "./js/views/analytics.js", "./js/views/settings.js", "./js/app.js", "./js/gym/worker.js", "./py/gym_harness.py", "./py/marist_exchange_baseline_code.py"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION && k !== "pyodide"; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.origin === location.origin) {
    // network-first for the page so updates arrive; cache-first for everything else
    if (e.request.mode === "navigate") { e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(VERSION).then(function (ca) { ca.put("./index.html", c); }); return r; }).catch(function () { return caches.match("./index.html"); })); return; }
    e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request).then(function (res) { var c = res.clone(); caches.open(VERSION).then(function (ca) { ca.put(e.request, c); }); return res; }); }));
  } else if (/cdn\.jsdelivr\.net\/(pyodide|npm\/codemirror@)/.test(u.href)) {
    // Python runtime + code editor: cache after the first successful download so they work offline later
    e.respondWith(caches.open("pyodide").then(function (ca) { return ca.match(e.request).then(function (r) { return r || fetch(e.request).then(function (res) { if (res.ok) ca.put(e.request, res.clone()); return res; }); }); }));
  }
});

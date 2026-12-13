/* Offline cache for the app shell. On every deploy bump VERSION here AND the ?v= tag on every script/stylesheet in
   index.html, so an old cache can never serve old files to the new page. */
var VERSION = "fhq-v9";
var SHELL = ["./", "./index.html", "./css/app.css?v=fhq-v9", "./css/theme.css?v=fhq-v9", "./manifest.webmanifest", "./assets/icon.svg", "./assets/icon-192.png", "./js/content/plan.js?v=fhq-v9", "./js/content/stats_questions.js?v=fhq-v9", "./js/content/stats_lessons.js?v=fhq-v9", "./js/statmath.js?v=fhq-v9", "./js/math.js?v=fhq-v9", "./js/core.js?v=fhq-v9", "./js/engine.js?v=fhq-v9", "./js/planner.js?v=fhq-v9", "./js/components.js?v=fhq-v9", "./js/gym/bank.js?v=fhq-v9", "./js/gym/reference.js?v=fhq-v9", "./js/gym/runtime.js?v=fhq-v9", "./js/gym/editor.js?v=fhq-v9", "./js/gym/engine.js?v=fhq-v9", "./js/views/start.js?v=fhq-v9", "./js/views/dashboard.js?v=fhq-v9", "./js/views/planner.js?v=fhq-v9", "./js/views/library.js?v=fhq-v9", "./js/views/stats.js?v=fhq-v9", "./js/views/gym.js?v=fhq-v9", "./js/views/exams.js?v=fhq-v9", "./js/views/practice.js?v=fhq-v9", "./js/views/analytics.js?v=fhq-v9", "./js/views/settings.js?v=fhq-v9", "./js/app.js?v=fhq-v9", "./js/gym/worker.js?v=fhq-v9", "./py/gym_harness.py?v=fhq-v9", "./py/marist_exchange_baseline_code.py?v=fhq-v9"];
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

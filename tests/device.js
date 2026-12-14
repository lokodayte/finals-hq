// A fake "device": its own localStorage, IndexedDB and copy of the app's real code, running in Node.
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, ".."), NM = process.env.FHQ_NM || path.join(__dirname, "node_modules"), need = n => require(path.join(NM, n));
const { IDBFactory, IDBRequest } = need("fake-indexeddb");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), files = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
const el = () => new Proxy(function () {}, {get: (t, k) => k === "style" || k === "classList" || k === "dataset" ? {add() {}, remove() {}, toggle() {}, contains: () => false, setProperty() {}} : k === Symbol.toPrimitive ? () => "" : (t[k] !== undefined ? t[k] : () => null), set: () => true});
exports.ROOT = ROOT; exports.need = need;
exports.device = function (o) {
  o = o || {}; const mem = o.mem || {}, on = {};
  const ctx = {console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, Promise, Date, Math, JSON, URL, URLSearchParams, queueMicrotask, structuredClone, performance, ArrayBuffer, Uint8Array, TextEncoder, TextDecoder, Blob, Headers: global.Headers, Request: global.Request, Response: global.Response, FormData: global.FormData, AbortController, crypto: require("crypto").webcrypto, btoa, atob,
    indexedDB: o.idb || new IDBFactory(), IDBRequest, fetch: o.fetch, WebSocket: o.WebSocket, navigator: {onLine: true}, location: {hash: "", protocol: "https:", hostname: "x"}, history: {replaceState() {}},
    addEventListener: (t, f) => (on[t] = on[t] || []).push(f), removeEventListener() {}, matchMedia: () => ({matches: false, addEventListener() {}}),
    localStorage: {getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }},
    document: {hidden: false, addEventListener: (t, f) => (on["d:" + t] = on["d:" + t] || []).push(f), createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], documentElement: el(), body: el()}};
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  const want = files.filter(f => /content\/|grading|statmath|js\/(core|db|config|records|sync|engine|planner|cloud|coach|assess)\.js|js\/wb\/|js\/gym\/(engine|bank|topics|exercises|.*data.*)|vendor\/supabase/.test(f));
  want.forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, f));
  ctx.FHQ_CLOUD = {url: "", key: ""}; // tests never talk to the real project
  const F = ctx.FHQ; F.ui = Object.assign(F.ui || {}, {toast: m => { ctx.lastToast = m; }}); F.render = () => {}; F.store.load(); F.WB.ensure(); if (F.G) F.G.ensure(F.S);
  F.Ink = F.Ink || {strokeCount: d => d ? d.pages.reduce((a, p) => a + p.s.length, 0) : 0, load: id => F.DB.get("ink", id)};
  return {F, ctx, mem, on, files: want, fire: (t, e) => (on[t] || []).forEach(f => f(e || {}))};
};
let n = 0, fails = 0; exports.ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL  " + m); } else if (process.env.V) console.log("ok    " + m); };
exports.done = name => { console.log(fails ? `${name}: ${fails} of ${n} FAILED` : `${name}: ALL PASSED — ${n} checks`); process.exit(fails ? 1 : 0); };

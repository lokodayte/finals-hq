/* F.Cloud — automatic sync between devices (Supabase). Local first: the page always works on F.S and IndexedDB;
   this file sends and receives single records (js/records.js) in the background.

   Own database "finalsHQ-cloud" (the app's data stays in localStorage + "finalsHQ" and is never moved):
     rec  {k, ver, c, r}  c = content both sides agreed on (canonical JSON, null = deleted), r = newer cloud version that waits to be merged
     ink  {id, ver, b, r} b = fingerprint of the agreed drawing (stroke hashes per page)
     meta                 account, position in the cloud's change list, waiting changes, report, …
   One round: pull → merge into F.S → save locally → remember the common version → push what is still different.
   The server refuses a record that is based on an old version, so a repeated or late request can't overwrite or duplicate anything. */
(function () {
  var F = FHQ, U = F.u, R = F.Rec, C = F.Cloud = {}, BUCKET = "fhq", CFG = "finalsHQ.cloudcfg", REBASE = "finalsHQ.rebase";
  var IDLE = 60000, client = null, base = {}, ink = {}, meta = {}, loaded = null, running = null, again = false, timer = 0, firstAt = 0, retryT = 0, fails = 0, dirtyInk = {}, inkScanned = false, chan = null, lastPull = 0;
  var st = C.state = {on: false, user: null, phase: "off", error: "", last: 0, pending: 0, held: 0};

  /* ---------------------------------------------------------------- connection data */
  C.checkConfig = function (url, key) { // → error text or ""
    url = String(url || "").trim(); key = String(key || "").trim(); if (!url || !key) return "Both values are needed.";
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(url)) return "The Project URL looks like https://abcdefgh.supabase.co";
    if (/^sb_secret_/.test(key)) return "This is the SECRET key. Never use it here. Copy the publishable key instead (and delete this secret key in Supabase if you pasted it anywhere public).";
    if (/^eyJ/.test(key)) { var role = ""; try { role = JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role; } catch (e) { return "This key can't be read. Copy it again."; } if (role !== "anon") return "This key has the role “" + role + "”. Never use it here. Copy the anon / publishable key instead."; return ""; }
    return /^sb_publishable_/.test(key) ? "" : "The key should start with sb_publishable_ (or eyJ… for the older anon key).";
  };
  C.config = function () { var c = null; try { c = JSON.parse(localStorage.getItem(CFG) || "null"); } catch (e) {} if (!c || C.checkConfig(c.url, c.key)) c = window.FHQ_CLOUD; return c && c.url && !C.checkConfig(c.url, c.key) ? {url: c.url.trim().replace(/\/$/, ""), key: c.key.trim()} : null; };
  C.setConfig = function (url, key) { var e = C.checkConfig(url, key); if (e) throw new Error(e); localStorage.setItem(CFG, JSON.stringify({url: url.trim(), key: key.trim()})); client = null; return C.start(); };
  C.configured = function () { return !!C.config(); };
  function cl() {
    if (client) return client; var c = C.config(); if (!c || !window.supabase) return null;
    client = window.supabase.createClient(c.url, c.key, {auth: {storageKey: "finalsHQ.auth", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false}});
    client.auth.onAuthStateChange(function (ev, s) { if (ev === "SIGNED_OUT") { st.user = null; stopLive(); set(st.on ? "signin" : "off"); } else if (s && s.user) { st.user = {id: s.user.id, email: s.user.email}; emit(); } });
    return client;
  }

  /* ---------------------------------------------------------------- status */
  var subs = []; C.onStatus = function (f) { subs.push(f); return function () { subs = subs.filter(function (x) { return x !== f; }); }; };
  function emit() { subs.slice().forEach(function (f) { try { f(st); } catch (e) {} }); }
  function set(p, err) { st.phase = p; st.error = err || ""; emit(); }
  /* phase: off | signin | setup | saving | synced | offline | failed */
  C.label = function () { return {off: "Saved on this device only", signin: "Sign in again to sync", setup: "Sync is not turned on yet", saving: "Saving changes", synced: "Synced", offline: "Offline — saved locally", failed: "Sync failed — retry available"}[st.phase]; };
  C.detail = function () { return {off: "", signin: "Your work is safe on this device.", setup: "Turn it on once on this device.", saving: "Your changes are saved on this device and are being sent.", synced: "Everything is in your account.", offline: "Your changes are saved on this device. They are sent when the connection is back.", failed: "Your changes are saved on this device. Finals HQ keeps trying."}[st.phase]; };
  C.online = online;
  function online() { return !(navigator && navigator.onLine === false); }
  function netErr(e) { return !e || e.status === 0 || /fetch|network|load failed|timed? ?out|connection/i.test(e.message || "") && !(e.status >= 400); }
  function fail(e) { var x = new Error(e && e.message || String(e)); x.status = e && (e.status || +e.statusCode); x.code = e && e.code; x.net = netErr(x); return x; }
  function must(p) { return Promise.resolve(p).then(function (r) { if (r && r.error) { if (r.status !== undefined && r.error.status === undefined) r.error.status = r.status; throw fail(r.error); } return r && "data" in r ? r.data : r; }, function (e) { throw fail(e); }); }

  /* ---------------------------------------------------------------- own database */
  var dbp = null;
  function db() {
    if (!dbp) { dbp = new Promise(function (res, rej) { var q = indexedDB.open("finalsHQ-cloud", 1); q.onupgradeneeded = function () { q.result.createObjectStore("rec", {keyPath: "k"}); q.result.createObjectStore("ink", {keyPath: "id"}); q.result.createObjectStore("meta"); }; q.onsuccess = function () { q.result.onversionchange = function () { q.result.close(); dbp = null; }; res(q.result); }; q.onerror = function () { rej(q.error); }; }); dbp.catch(function () { dbp = null; }); }
    return dbp;
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction(["rec", "ink", "meta"], mode), out = fn(t.objectStore("rec"), t.objectStore("ink"), t.objectStore("meta")); t.oncomplete = function () { res(out); }; t.onerror = t.onabort = function () { rej(new Error("Sync storage: " + (t.error && t.error.message || "could not write"))); }; }); }); }
  function load(force) { // base data; again when another tab has synced in the meantime
    return tx("readonly", function (r, i, m) { var o = {}; o.rev = m.get("rev"); return o; }).then(function (o) {
      if (!force && loaded !== null && loaded === (o.rev.result || 0)) return;
      return tx("readonly", function (r, i, m) { return {r: r.getAll(), i: i.getAll(), m: m.get("m"), rev: m.get("rev")}; }).then(function (q) {
        base = {}; q.r.result.forEach(function (x) { base[x.k] = x; }); ink = {}; q.i.result.forEach(function (x) { ink[x.id] = x; }); meta = q.m.result || {}; loaded = q.rev.result || 0; st.on = !!meta.on; st.last = meta.last || 0;
      });
    });
  }
  function commit(keys, inks) { // everything belonging together in one transaction
    loaded = (loaded || 0) + 1; return tx("readwrite", function (r, i, m) { (keys || []).forEach(function (k) { if (base[k]) r.put(base[k]); else r.delete(k); }); (inks || []).forEach(function (id) { i.put(ink[id]); }); m.put(meta, "m"); m.put(loaded, "rev"); });
  }
  function lock(fn) { return navigator.locks && navigator.locks.request ? navigator.locks.request("finalsHQ-sync", fn) : fn(); } // one tab at a time

  /* ---------------------------------------------------------------- is something being written right now? */
  var typed = 0, more = false /* new work while a round was running */, merging = false; C.touched = 0; C.away = false; C.touch = function () { C.touched = typed = Date.now(); C.away = false; if (work() && F.Coach) F.Coach.note(); };
  function work() { var r = F.route || {}, q = r.q || {}; return /^(exams|flashcards|practice)$/.test(r.name) || r.name === "stats" && /^(solve|mock|test|work)$/.test(q.tab || "") || r.name === "prog" && /^(code|exam|shell|first|trace|paper|pexam|review)$/.test(q.v || ""); }
  C.busy = function () { return work() && C.touched && Date.now() - C.touched < IDLE; };
  var VOLATILE = /^(wd|gw|now-\w+|wx|gx)(\/|$)/;
  var MINE = {stats: /^(wd\/|wx\/|now-wb)/, prog: /^(gw\/|gx\/|now-g)/, exams: /^now-quiz/}; // what the open page is showing
  /* the field with the cursor, if it is on the page */
  function field() { var a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName || "") && a.closest && a.closest("#main") ? a : null; }
  function touchScreen() { return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); }
  /* The open work page must not change now: something was written in the last minute, a window is open, or (on a touch screen, where a
     redraw would close the keyboard) the cursor is in a field. Leaving the app ends this, so the newest version is there when you come back. */
  function frozen() { return work() && (C.busy() || !!document.querySelector(".modal-bg") || !C.away && touchScreen() && !!field()); }
  function held(k) { var m = MINE[(F.route || {}).name]; return !!m && m.test(k) && frozen(); }
  C.held = held;

  /* ---------------------------------------------------------------- one round */
  function val(c) { return c == null ? undefined : JSON.parse(c); }
  function baseVal(k) { return base[k] ? val(base[k].c) : undefined; }
  function pull() {
    var got = 0; function page() {
      return must(cl().rpc("fhq_pull", {after_ver: meta.cursor || 0, max_rows: 400})).then(function (rows) {
        rows = rows || []; if (!rows.length) return got; var ks = [], is = [];
        rows.forEach(function (x) {
          x.ver = +x.ver; var r = {ver: x.ver, c: x.deleted || x.v == null ? null : R.canon(JSON.parse(x.v)), ts: +x.ts || 0};
          if (x.k.indexOf("ink/") === 0) { var id = x.k.slice(4), e = ink[id] || (ink[id] = {id: id, ver: 0, b: null}); if (r.ver > e.ver) { e.r = {ver: r.ver, v: val(r.c), ts: r.ts}; is.push(id); } }
          else if (R.known(x.k)) { var b = base[x.k]; if (!b || r.ver > b.ver) { if (!b) b = base[x.k] = {k: x.k, ver: 0, c: null}; b.r = r; ks.push(x.k); } }
          meta.cursor = Math.max(meta.cursor || 0, x.ver);
        });
        got += rows.length; return commit(ks, is).then(function () { return rows.length >= 400 ? page() : got; });
      });
    }
    return page();
  }
  function conflict(k, kept, other, label) {
    if (other === undefined || other === null) return; var id = R.hash(k + "|" + R.canon(other)); F.S.conflicts = F.S.conflicts || {};
    if (!F.S.conflicts[id]) noted = true, F.S.conflicts[id] = {id: id, k: k, ts: Date.now(), label: label || R.label(k), other: R.clone(other), kept: R.clone(kept) || null};
  }
  var noted = false; C.addConflict = conflict;
  /* merge everything that waits; returns {keys changed in the base, shown: work in progress changed} */
  function mergeIn() {
    var now = R.split(F.S), keys = [], changed = false, shown = false, extra = []; noted = false; var dirt = meta.dirt || {};
    Object.keys(base).forEach(function (k) {
      var b = base[k]; if (!b.r || held(k)) return; var l = now[k], rv = val(b.r.c), d = dirt[k], lt = d ? d.ts : 0;
      var m = R.merge(k, val(b.c), l, rv, {pr: b.r.ts > lt, conflict: conflict, extra: function (kk, v) { extra.push([kk, v]); }});
      if (!R.eq(m, l)) { R.put(F.S, k, m); changed = true; if (VOLATILE.test(k) && (MINE[(F.route || {}).name] || /^$/).test(k)) shown = true; }
      base[k] = {k: k, ver: b.r.ver, c: b.r.c}; keys.push(k);
    });
    extra.forEach(function (x) { if (R.get(F.S, x[0]) === undefined) { R.put(F.S, x[0], x[1]); changed = true; } });
    if (changed) R.finish(F.S);
    return {keys: keys, changed: changed || noted, shown: shown};
  }
  function diff() { // what this device has to send; also remembers when each difference was made
    var now = R.split(F.S), out = [], dirt = {}, old = meta.dirt || {}, heal = false, t = Date.now(); st.held = 0;
    Object.keys(now).concat(Object.keys(base).filter(function (k) { return !(k in now); })).forEach(function (k) {
      var b = base[k], c = k in now ? R.canon(now[k]) : null; if (b && b.r) { st.held++; if (c !== b.c) dirt[k] = mark(k, c); return; } if (b ? b.c === c : c === null) return;
      var o = R.outgoing(k, b ? val(b.c) : undefined, now[k]); if (o.heal) { R.put(F.S, k, val(b.c)); heal = true; } if (o.same) return;
      dirt[k] = mark(k, c); out.push({k: k, v: o.del ? null : R.canon(o.v), b: b ? b.ver : 0, d: !!o.del, t: dirt[k].ts});
    });
    function mark(k, c) { var h = R.hash(c || ""), x = old[k]; return x && x.h === h ? x : {h: h, ts: x || st.scanned ? t : F.store.lastSave || t}; }
    meta.dirt = dirt; st.scanned = true; if (heal) { R.finish(F.S); F.store.save(); } return out;
  }
  C.BATCH = {n: 200, bytes: 700000};
  function push(items) {
    var conflicts = 0, i = 0;
    function next() {
      if (i >= items.length) return Promise.resolve(conflicts); var b = [], size = 0; while (i < items.length && b.length < C.BATCH.n && (!b.length || size + (items[i].v || "").length < C.BATCH.bytes)) { size += (items[i].v || "").length; b.push(items[i++]); }
      return must(cl().rpc("fhq_push", {items: b, device: F.S.deviceId || null})).then(function (res) {
        var by = {}, ks = []; b.forEach(function (x) { by[x.k] = x; });
        (res.saved || []).forEach(function (s) { base[s.k] = {k: s.k, ver: +s.ver, c: by[s.k].v}; if (meta.dirt) delete meta.dirt[s.k]; ks.push(s.k); });
        (res.conflicts || []).forEach(function (s) { var e = base[s.k] || (base[s.k] = {k: s.k, ver: 0, c: null}); e.r = {ver: +s.ver, c: s.deleted || s.v == null ? null : R.canon(JSON.parse(s.v)), ts: +s.ts || 0}; ks.push(s.k); conflicts++; });
        if (+res.seq === (meta.cursor || 0) + (res.saved || []).length) meta.cursor = +res.seq; // only our own changes: nothing to fetch again
        return commit(ks).then(next);
      });
    }
    return next();
  }

  /* ---------------------------------------------------------------- handwriting: the drawing is a file in private storage, the record points to it */
  function inkPrint(d) { return {m: R.hash(R.canon({paper: d.paper, locked: !!d.locked, meta: d.meta})), pages: d.pages.map(function (p) { return p.s.map(function (s) { return R.hash(R.canon(s)); }); })}; }
  C.inkPrint = inkPrint;
  function same(a, b) { return !!a && !!b && R.eq(a, b); }
  function sPath(id, pr) { return st.user.id + "/ink/" + R.hash(id) + "-" + id.replace(/[^A-Za-z0-9]+/g, "-").slice(0, 60) + "/" + R.hash(R.canon(pr)) + ".json"; }
  function up(path, text) { return must(cl().storage.from(BUCKET).upload(path, new Blob([text], {type: "application/json"}), {contentType: "application/json", upsert: true})); }
  function down(path) { return must(cl().storage.from(BUCKET).download(path)).then(function (b) { return b.text(); }); }
  function box(list) { var b = null; list.forEach(function (s) { for (var i = 0; i < s.p.length; i += 3) { var x = s.p[i], y = s.p[i + 1]; if (!b) b = [x, y, x, y]; else { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } } }); return b; }
  /* bp = fingerprint of the common version (or null). → {doc, copy} ; copy = the other version, when the two can't be joined safely */
  C.mergeInk = function (bp, l, r) {
    var lp = inkPrint(l), rp = inkPrint(r); if (same(lp, rp)) return {doc: l}; if (same(bp, lp)) return {doc: r}; if (same(bp, rp)) return {doc: l};
    var nl = cnt(l), nr = cnt(r); if (!bp) { if (!nl) return {doc: r}; if (!nr) return {doc: l}; }
    var newer = (r.updated || r.lockedAt || 0) > (l.updated || l.lockedAt || 0) ? r : l, other = newer === r ? l : r;
    if ((l.ws || {}).id !== (r.ws || {}).id) return !nl ? {doc: r} : !nr ? {doc: l} : {doc: newer, copy: other}; // written on two different printed pages: never join them
    if (!bp || l.locked || r.locked) { if (l.locked !== r.locked) { newer = l.locked ? l : r; other = newer === l ? r : l; } return {doc: newer, copy: other}; }
    var pages = [], clash = false, n = Math.max(l.pages.length, r.pages.length);
    for (var i = 0; i < n; i++) {
      var B = {}, L = {}, Rr = {}, out = []; (bp.pages[i] || []).forEach(function (h) { B[h] = 1; }); (lp.pages[i] || []).forEach(function (h) { L[h] = 1; }); (rp.pages[i] || []).forEach(function (h) { Rr[h] = 1; });
      var ls = l.pages[i] ? l.pages[i].s : [], rs = r.pages[i] ? r.pages[i].s : [], addL = [], addR = [];
      ls.forEach(function (s, j) { var h = lp.pages[i][j]; if (Rr[h] || !B[h]) out.push(s); if (!B[h] && !Rr[h]) addL.push(s); }); rs.forEach(function (s, j) { var h = rp.pages[i][j]; if (!L[h] && !B[h]) { out.push(s); addR.push(s); } });
      var a = box(addL), b = box(addR); if (a && b && a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]) clash = true; pages.push({s: out}); // both wrote on the same spot
    }
    if (clash) return {doc: newer, copy: other};
    return {doc: Object.assign({}, newer, {pages: pages, created: Math.min(l.created || Infinity, r.created || Infinity), updated: Math.max(l.updated || 0, r.updated || 0)})};
  };
  function cnt(d) { return d.pages.reduce(function (a, p) { return a + p.s.length; }, 0); }
  C.inkChanged = function (id) { dirtyInk[id] = Date.now(); C.changed(); };
  function scanInk() { // once per start: drawings changed while sync was not running
    if (inkScanned) return Promise.resolve(); return F.DB.keys("ink").then(function (ids) {
      return ids.reduce(function (p, id) { return p.then(function () { return F.DB.get("ink", id).then(function (d) { if (d && d.pages && !(ink[id] ? same(ink[id].b, inkPrint(d)) : !cnt(d))) dirtyInk[id] = dirtyInk[id] || Date.now(); }); }); }, Promise.resolve());
    }).then(function () { inkScanned = true; });
  }
  function inkOpen(id) { return !!(F.Ink && F.Ink.live && F.Ink.live[id]) && C.touched && Date.now() - C.touched < IDLE; }
  function syncInk() {
    var shown = false, conf = 0;
    return scanInk().then(function () {
      var ids = {}; Object.keys(dirtyInk).forEach(function (id) { ids[id] = 1; }); Object.keys(ink).forEach(function (id) { if (ink[id].r) ids[id] = 1; });
      return Object.keys(ids).reduce(function (p, id) { return p.then(function () { return one(id); }); }, Promise.resolve());
    }).then(gc).then(function () { return {shown: shown, conflicts: conf}; });
    function one(id) {
      var e = ink[id] || (ink[id] = {id: id, ver: 0, b: null}), mark = dirtyInk[id];
      if (e.r && inkOpen(id)) { st.held++; return; }
      return F.DB.get("ink", id).then(function (l) {
        if (!e.r) return send(l);
        var rv = e.r.v, take = function (doc) { e.ver = e.r.ver; e.b = rv ? rv.pr : null; e.path = rv && rv.p; delete e.r; return doc; };
        if (!rv) { take(); return commit([], [id]).then(function () { return send(l); }); }
        if (l && same(inkPrint(l), rv.pr)) { take(); delete dirtyInk[id]; return commit([], [id]); }
        return down(rv.p).then(function (t) {
          if (inkOpen(id) || dirtyInk[id] !== mark) { st.held++; return; } // drawn on while the other version was loading: merge later, with the new strokes
          var r = JSON.parse(t); if (!r || !Array.isArray(r.pages)) throw new Error("A drawing in the cloud is damaged: " + id); r.id = id;
          var m = l ? C.mergeInk(e.b, l, r) : {doc: r}, w = Promise.resolve(), cid;
          if (m.copy) { cid = id + ":copy-" + R.hash(R.canon(inkPrint(m.copy))); w = F.DB.put("ink", Object.assign(R.clone(m.copy), {id: cid, copiedFrom: id, locked: true}), true).then(function () { conflict("ink/" + id, {ink: id}, {ink: cid}, "Handwriting"); dirtyInk[cid] = Date.now(); F.store.save(); }); }
          return w.then(function () { return m.doc === l ? null : F.DB.put("ink", m.doc, true).then(function () { if (F.Ink && F.Ink.live && F.Ink.live[id]) redraw(); }); }).then(function () { take(); return commit([], [id]); }).then(function () { if (cid) return F.DB.get("ink", cid).then(function (c) { return sendAs(cid, c); }); }).then(function () { return send(m.doc); });
        }, function (x) { if (x.status === 404 || x.status === 400 && /not.?found/i.test(x.message)) { again = true; return; } throw x; }); // replaced in the meantime: the newer record comes with the next pull
      });
      function send(l) { return sendAs(id, l, mark); }
    }
    function sendAs(id, l, mark) {
      var e = ink[id] || (ink[id] = {id: id, ver: 0, b: null}); if (!l || !l.pages) { delete dirtyInk[id]; return; }
      var pr = inkPrint(l); if (same(e.b, pr) || !e.b && !cnt(l)) { if (dirtyInk[id] === mark) delete dirtyInk[id]; return; }
      var path = sPath(id, pr), old = e.path;
      return up(path, JSON.stringify(l)).then(function () { return must(cl().rpc("fhq_push", {items: [{k: "ink/" + id, v: JSON.stringify({p: path, pr: pr, n: cnt(l), u: l.updated || 0}), b: e.ver, d: false, t: l.updated || Date.now()}], device: F.S.deviceId || null})); }).then(function (res) {
        var s = (res.saved || [])[0], c = (res.conflicts || [])[0];
        if (s) { e.ver = +s.ver; e.b = pr; e.path = path; if (dirtyInk[id] === mark || mark === undefined) delete dirtyInk[id]; if (old && old !== path) (meta.gc = meta.gc || []).push({p: old, ts: Date.now()}); }
        else if (c) { e.r = {ver: +c.ver, v: c.deleted || c.v == null ? null : JSON.parse(c.v), ts: +c.ts}; conf++; }
        return commit([], [id]);
      });
    }
    function gc() { // replaced versions of a drawing, 15 minutes later (another device may be loading one)
      var now = Date.now(), used = {}; Object.keys(ink).forEach(function (id) { if (ink[id].path) used[ink[id].path] = 1; }); var go = (meta.gc || []).filter(function (x) { return now - x.ts > 9e5; }); if (!go.length) return;
      var del = go.filter(function (x) { return !used[x.p]; }).map(function (x) { return x.p; }); meta.gc = meta.gc.filter(function (x) { return go.indexOf(x) < 0; });
      return (del.length ? must(cl().storage.from(BUCKET).remove(del)).catch(function () {}) : Promise.resolve()).then(function () { return commit(); });
    }
  }

  /* ---------------------------------------------------------------- the round */
  function round(why) {
    var out = {changed: false, shown: false}, loops = 0;
    F.store.refresh(); // work saved by another tab
    return load().then(function () {
      if (!meta.on) return;
      if (localStorage.getItem(REBASE) || meta.dev !== F.S.deviceId) { return rebase(); } // data was restored / imported / lost: compare with the cloud from the start, delete nothing
    }).then(function () { return meta.on && step(); }).then(function () { return out; });
    function step() {
      if (++loops > 8) { again = true; return; }
      return pull().then(function () {
        var m = mergeIn(); out.changed = out.changed || m.changed; out.shown = out.shown || m.shown;
        merging = true; try { if (m.shown) redraw(); /* at once: the open page must never show older work than the data it would save over */ if (m.changed) F.store.save(); } finally { merging = false; }
        if (m.changed) { if (F.store.saveError) throw new Error("This device could not save: " + F.store.saveError); } // first the data, then "we agree on this version"
        return commit(m.keys);
      }).then(function () { var items = diff(); st.pending = items.length; if (/^(start|focus|visible|online|retry)$/.test(why) && Date.now() - typed < PAUSE) { more = true; return 0; } // only looked for news; sending waits for the pause
        if (items.length && st.phase === "synced") set("saving"); else emit(); return push(items); }).then(function (c) { if (c) return step(); return syncInk().then(function (i) { out.shown = out.shown || i.shown; if (i.conflicts) return step(); var left = diff().length; if (left && Date.now() - typed < PAUSE) { more = true; return; } if (left && loops < 4) return step(); }); });
    }
  }
  function rebase() {
    var d = R.defaults(); base = {}; Object.keys(d).forEach(function (k) { base[k] = {k: k, ver: 0, c: R.canon(d[k])}; });
    ink = {}; inkScanned = false; meta.cursor = 0; meta.dirt = {}; meta.dev = F.S.deviceId; loaded = (loaded || 0) + 1;
    return tx("readwrite", function (r, i, m) { r.clear(); i.clear(); Object.keys(base).forEach(function (k) { r.put(base[k]); }); m.put(meta, "m"); m.put(loaded, "rev"); }).then(function () { localStorage.removeItem(REBASE); });
  }
  C.sync = function (why) {
    if (!st.on || !cl()) return Promise.resolve(false);
    if (running) { again = true; return running; }
    clearTimeout(timer); clearTimeout(retryT); timer = 0; firstAt = 0;
    if (!online()) { return offlineScan(); }
    if (!st.user) return session().then(function (u) { if (u) { live(); return C.sync(why); } return false; });
    again = more = false; if (why === "button" || !/^(synced|offline|failed)$/.test(st.phase)) set("saving"); // looking for news from other devices is silent
    running = lock(function () { return round(why); }).then(function (o) {
      running = null; if (!st.on) return false; fails = 0; meta.last = st.last = Date.now(); st.pending = 0; lastPull = Date.now(); set(more ? "saving" : "synced"); commit().catch(function () {});
      if (o && (o.changed || o.shown)) show(o.shown); if (again || more) later(400); else if (st.held) later(IDLE / 4); return true;
    }, function (e) {
      running = null; e = e.net === undefined ? fail(e) : e; var auth = e.status === 401 || /JWT|not signed in/i.test(e.message);
      if (auth) { return cl().auth.refreshSession().then(function (r) { if (r && r.data && r.data.session) { if (++fails < 3) later(1000); else bad(e); } else if (r && r.error && netErr(r.error)) off(); else { st.user = null; set("signin"); } return false; }, function () { off(); return false; }); }
      if (e.net) off(); else bad(e); return false;
    });
    function off() { fails++; try { st.pending = diff().length; } catch (x) {} if (online() && fails >= 3) set("failed", "The sync server can't be reached."); else set("offline"); retry(); } function bad(e) { fails++; set("failed", nice(e)); retry(); }
    return running;
  };
  function nice(e) { if (/fhq_push|fhq_pull|schema cache|does not exist/i.test(e.message)) return "The database is not set up yet: run supabase/setup.sql in your Supabase project."; if (/bucket/i.test(e.message)) return "The private storage “fhq” is missing: run supabase/setup.sql again."; return e.message; }
  C.niceError = nice;
  function retry() { clearTimeout(retryT); retryT = setTimeout(function () { C.sync("retry"); }, Math.min(300000, 5000 * Math.pow(3, Math.min(fails - 1, 4)))); }
  function offlineScan() { return load().then(function () { if (!meta.on) return false; st.pending = diff().length; return commit().then(function () { set("offline"); return false; }); }).catch(function () { set("offline"); return false; }); }
  /* a cloud save waits until you have not typed or drawn for PAUSE; only when you never pause, after CAP */
  var PAUSE = 1500, CAP = 60000;
  function later(ms) { clearTimeout(timer); timer = setTimeout(function () { var n = Date.now(), w = typed + PAUSE - n; if (w > 0 && !(firstAt && n - firstAt > CAP)) return later(w); C.sync("auto"); }, ms); }
  /* called after every local save */
  C.changed = function () { if (!st.on || !st.user && online()) return; if (merging) return; var n = Date.now(); if (!firstAt) firstAt = n; if (running) { more = true; return; } if (st.phase === "synced") set("saving"); later(Math.max(50, Math.min(PAUSE, firstAt + CAP - n))); };
  /* redraw the page with the new data, but never under the user's hands */
  var showT = 0;
  function show(shown) {
    clearTimeout(showT); if (work() && (C.touched || document.querySelector("#main .ink, #main .CodeMirror, #main input[data-k], #main textarea"))) return; // what belongs to the open question was already shown by redraw()
    var busy = document.querySelector(".modal-bg") || Date.now() - typed < 3000 || !work() && (field() || unsaved());
    if (busy) { showT = setTimeout(function () { show(shown); }, 5000); return; }
    redraw();
  }
  function redraw() { (F.redraw || F.render)(); C.touched = 0; }
  /* a form that was filled in but not saved yet: it is left alone until you open another page */
  function unsaved() { return [].some.call(document.querySelectorAll("#main input:not([type=search]), #main textarea"), function (e) { return /^(checkbox|radio)$/.test(e.type) ? e.checked !== e.defaultChecked : e.value !== e.defaultValue; }); }

  /* ---------------------------------------------------------------- live updates */
  function live() {
    if (chan || !cl() || !st.user) return; try { chan = cl().channel("fhq-" + st.user.id).on("postgres_changes", {event: "*", schema: "public", table: "fhq_heads", filter: "user_id=eq." + st.user.id}, function (p) { if (!p.new || +p.new.seq > (meta.cursor || 0)) { if (running) again = true; else later(200); } }).subscribe(); } catch (e) { chan = null; }
  }
  function stopLive() { if (chan && client) { try { client.removeChannel(chan); } catch (e) {} } chan = null; }
  function session() { // → user or null. No network and an expired sign-in is "offline", not "signed out"
    return cl().auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (s) { st.user = {id: s.user.id, email: s.user.email}; return st.user; } if (r && r.error && netErr(r.error) || !online()) { fresh(); set("offline"); fails++; retry(); return null; } set(st.on ? "signin" : "off"); return null; }, function () { set("offline"); fails++; retry(); return null; });
  }
  /* after a failed renewal of the sign-in the library waits 60 s before it tries again, also when the network is back: start with a new connection */
  function fresh() { stopLive(); try { client.auth.stopAutoRefresh(); } catch (e) {} client = null; }
  C.start = function () {
    if (!cl()) { set("off"); return Promise.resolve(); }
    return load(true).then(session).then(function (u) {
      if (!u) return; if (meta.on && meta.uid === u.id) { live(); return C.sync("start"); } st.on = false; set("setup");
    }).catch(function (e) { set("failed", e.message); });
  };
  C.signIn = function (email, pw) { return must(cl().auth.signInWithPassword({email: email, password: pw})).then(function (d) { st.user = {id: d.user.id, email: d.user.email}; return load(true); }).then(function () { if (meta.on && meta.uid === st.user.id) { st.on = true; live(); return C.sync("signin"); } st.on = false; set("setup"); }); };
  /* everything stays on this device and in the account */
  C.signOut = function () { return (st.on && online() ? C.sync("signout") : Promise.resolve()).then(function () { stopLive(); return cl().auth.signOut({scope: "local"}); }).then(function () { st.user = null; set(st.on ? "signin" : "off"); }); };
  C.turnOff = function () { return load().then(function () { meta.on = false; st.on = false; return commit(); }).then(function () { stopLive(); set(st.user ? "setup" : "off"); }); };
  C.other = function () { return !!(meta.uid && st.user && meta.uid !== st.user.id); }; // this browser was connected to another account before

  /* ---------------------------------------------------------------- first connection: preview → backup → join */
  function all() { var o = {}, cur = 0; function page() { return must(cl().rpc("fhq_pull", {after_ver: cur, max_rows: 400})).then(function (rows) { (rows || []).forEach(function (x) { cur = Math.max(cur, +x.ver); o[x.k] = x.deleted ? undefined : JSON.parse(x.v); }); return (rows || []).length >= 400 ? page() : o; }); } return page(); }
  function empty() { var s = F.store.fresh(); if (F.G) F.G.ensure(s); if (F.WB) F.WB.ensure(s); return s; }
  C.preview = function () {
    return Promise.all([all(), F.DB.all("ink")]).then(function (x) {
      var rows = x[0], cs = empty(), ms = R.clone(F.S), d = R.defaults(), l = R.split(F.S), conf = [], cloudInk = {}, n = 0;
      Object.keys(rows).forEach(function (k) { if (rows[k] === undefined) return; n++; if (k.indexOf("ink/") === 0) { if (rows[k].n) cloudInk[k.slice(4)] = rows[k]; return; } if (!R.known(k)) return; R.put(cs, k, rows[k]); var m = R.merge(k, d[k], l[k], rows[k], {pr: true, conflict: function (kk) { conf.push(R.label(kk)); }}); R.put(ms, k, m); });
      R.finish(cs); R.finish(ms); var li = {}; x[1].forEach(function (doc) { if (doc.pages && cnt(doc)) li[doc.id] = inkPrint(doc); });
      var a = R.count(F.S), b = R.count(cs), c = R.count(ms); a.drawings = Object.keys(li).length; b.drawings = Object.keys(cloudInk).length; c.drawings = a.drawings + Object.keys(cloudInk).filter(function (k) { return !li[k]; }).length;
      Object.keys(li).forEach(function (k) { if (cloudInk[k] && !same(li[k], cloudInk[k].pr)) conf.push("Handwriting"); });
      return {here: a, cloud: b, joined: c, conflicts: conf, cloudRows: n, cloudEmpty: !n, other: C.other()};
    });
  };
  /* o.progress(text). Nothing is sent before the full backup exists and has been read back. */
  C.enable = function (o) {
    o = o || {}; var say = o.progress || function () {}, rep = {ts: Date.now(), device: F.S.deviceId, before: null, cloudBefore: null, after: null}, snap, inkBefore;
    say("Making a full backup on this device…"); F.store.save();
    return F.DB.snapshot("Before turning on cloud sync", F.store.raw(), true, true).then(function (s) { return F.DB.get("snap", s.id); }).then(function (s) {
      if (!s || s.state !== F.store.raw() || !s.ink) throw new Error("The backup could not be verified, so nothing was changed. Free some storage and try again."); snap = s; rep.backup = s.id;
      say("Checking what is already in the cloud…"); return C.preview();
    }).then(function (p) {
      rep.before = p.here; rep.cloudBefore = p.cloud; inkBefore = p.here.drawings; rep.expected = p.joined; say("Copying the backup to your private storage…");
      var head = {format: "finalsHQ-full-backup", fv: 1, created: new Date().toISOString(), device: F.S.deviceId, dataVersion: F.S.v}, body = JSON.stringify(Object.assign({}, head, {state: JSON.parse(snap.state), ink: snap.ink})), path = st.user.id + "/backups/" + new Date().toISOString().replace(/[:.]/g, "-") + "-" + R.hash(String(F.S.deviceId)) + ".json";
      if (body.length > 2.4e7) { body = JSON.stringify(Object.assign({}, head, {state: JSON.parse(snap.state), ink: []})); rep.backupNoInk = true; } // the drawings are uploaded one by one anyway
      return up(path, body).then(function () { rep.cloudBackup = path; });
    }).then(function () {
      say("Joining both sides…"); return lock(function () { // a full backup restored on two devices gives both the same device name
        return all().then(function (rows) { var id = F.S.deviceId; if (meta.dev !== id && rows["gt/" + id] !== undefined || !id) { F.S.deviceId = U.uid("dev"); F.store.save(); } meta = {uid: st.user.id, on: true, cursor: 0, rep: rep, dev: F.S.deviceId}; st.on = true; return rebase(); });
      });
    }).then(function () { live(); return C.sync("first"); }).then(function (ok) {
      if (!ok) throw new Error(st.phase === "offline" ? "The connection was lost. Your data is safe; sync continues by itself when you are online." : st.error || "The first sync did not finish. It will be tried again.");
      return F.DB.all("ink").then(function (docs) {
        var a = rep.after = R.count(F.S); a.drawings = docs.filter(function (d) { return d.pages && cnt(d); }).length; var must0 = ["statAnswers", "mocks", "quizAnswers", "quizzes", "mistakes", "aiGradings", "cards", "codeSolved", "codeTried", "codeSubmits", "codeExams", "paperAnswers", "traces", "focusSessions", "drawings"];
        rep.missing = must0.filter(function (k) { return a[k] < Math.max(rep.before[k] || 0, rep.cloudBefore[k] || 0); }); rep.conflicts = C.conflicts().length; rep.done = Date.now(); meta.rep = rep; return commit().then(function () { return rep; });
      });
    });
  };
  C.report = function () { return load().then(function () { return meta.rep || null; }); };
  C.conflicts = function () { var c = F.S.conflicts || {}; return Object.keys(c).map(function (k) { return c[k]; }).filter(function (x) { return x && !x.done; }).sort(function (a, b) { return b.ts - a.ts; }); };
  /* use = true: put the other version in place (the current one is kept as a new copy) */
  C.resolve = function (id, use) {
    var c = (F.S.conflicts || {})[id]; if (!c) return Promise.resolve(); var p = Promise.resolve();
    if (use && c.k.indexOf("ink/") === 0) { var d = c.k.slice(4); p = Promise.all([F.DB.get("ink", d), F.DB.get("ink", c.other.ink)]).then(function (x) { if (!x[1]) throw new Error("The other drawing is not on this device yet. Sync first."); var cid = d + ":copy-" + R.hash(R.canon(inkPrint(x[0]))); return F.DB.put("ink", Object.assign(R.clone(x[0]), {id: cid, copiedFrom: d, locked: true})).then(function () { conflict(c.k, {ink: d}, {ink: cid}, "Handwriting"); return F.DB.put("ink", Object.assign(R.clone(x[1]), {id: d, locked: !!x[0].locked, updated: Date.now()})); }); }); }
    else if (use && C.canUse(c)) { var now = R.get(F.S, c.k); if (now !== undefined && !R.eq(now, c.other)) conflict(c.k, c.other, now); R.put(F.S, c.k, R.clone(c.other)); R.finish(F.S); }
    return p.then(function () { c.done = Date.now(); F.store.save(); });
  };
  C.canUse = function (c) { return /^(wd|gw|no|ink)\//.test(c.k); };

  /* ---------------------------------------------------------------- when to sync */
  F.store.onSave = function () { C.changed(); };
  C.boot = function () {
    ["input", "keydown", "pointerdown"].forEach(function (t) { document.addEventListener(t, function (e) { if (e.target && e.target.closest && e.target.closest("#main, .modal-bg, .ink")) C.touch(); }, true); });
    window.addEventListener("online", function () { fails = 0; C.sync("online"); }); window.addEventListener("offline", function () { if (st.on) offlineScan(); });
    function left() { C.away = true; C.touched = 0; if (st.on && st.held) later(100); }
    window.addEventListener("blur", left); document.addEventListener("visibilitychange", function () { if (document.hidden) left(); });
    document.addEventListener("visibilitychange", function () { if (!st.on) return; if (document.hidden) { F.store.save(); C.sync("hidden"); } else if (Date.now() - lastPull > 3000) C.sync("visible"); });
    window.addEventListener("focus", function () { if (st.on && Date.now() - lastPull > 10000) C.sync("focus"); });
    window.addEventListener("hashchange", function () { C.touched = 0; if (st.held) later(100); });
    setInterval(function () { if (st.on && !document.hidden && Date.now() - lastPull > 45000 && st.phase !== "failed" && st.phase !== "offline") later(50); }, 15000);
    return C.start();
  };
  C._test = function () { return {base: base, ink: ink, meta: meta, dirtyInk: dirtyInk}; };
})();

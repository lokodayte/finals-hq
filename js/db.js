/* F.DB — small IndexedDB wrapper for data that is too big for localStorage:
   handwriting (vector strokes) and recoverable backups (snapshots). Every call returns a Promise that
   rejects with a readable Error, so callers can show a real "not saved" state instead of a false one. */
(function () {
  var F = FHQ;
  var NAME = "finalsHQ", VER = 1, dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(new Error("This browser has no IndexedDB (private browsing?) — handwriting can't be saved.")); return; }
      var r;
      try { r = indexedDB.open(NAME, VER); } catch (e) { rej(new Error("Storage is blocked: " + e.message)); return; }
      r.onupgradeneeded = function () {
        var db = r.result;
        if (!db.objectStoreNames.contains("ink")) db.createObjectStore("ink", {keyPath: "id"});
        if (!db.objectStoreNames.contains("snap")) db.createObjectStore("snap", {keyPath: "id"});
      };
      r.onsuccess = function () { var db = r.result; db.onversionchange = function () { db.close(); dbp = null; }; res(db); };
      r.onerror = function () { rej(new Error("Could not open storage: " + (r.error && r.error.message || "unknown error"))); };
      r.onblocked = function () { rej(new Error("Storage is blocked by another open Finals HQ tab. Close the other tab and reload.")); };
    });
    dbp.catch(function () { dbp = null; });
    return dbp;
  }
  function tx(store, mode, fn) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t, out;
        try { t = db.transaction(store, mode); } catch (e) { rej(new Error("Storage error: " + e.message)); return; }
        var s = t.objectStore(store);
        try { out = fn(s); } catch (e) { rej(e); return; }
        t.oncomplete = function () { res(out instanceof IDBRequest ? out.result : out && out.__v !== undefined ? out.__v : out); };
        t.onerror = function () { rej(new Error(quota(t.error) ? "Storage is full — export a backup and delete old work." : "Storage error: " + (t.error && t.error.message || "unknown"))); };
        t.onabort = function () { rej(new Error(quota(t.error) ? "Storage is full — export a backup and delete old work." : "Save was cancelled by the browser" + (t.error ? ": " + t.error.message : "."))); };
      });
    });
  }
  function quota(e) { return e && (e.name === "QuotaExceededError" || /quota/i.test(e.message || "")); }
  var DB = F.DB = {
    open: open,
    get: function (store, id) { return tx(store, "readonly", function (s) { return s.get(id); }); },
    put: function (store, obj, quiet) { return tx(store, "readwrite", function (s) { s.put(obj); return {__v: true}; }).then(function (x) { if (store === "ink" && !quiet && F.Cloud) F.Cloud.inkChanged(obj.id); return x; }); }, // quiet: written by cloud sync itself
    putMany: function (store, list) { return tx(store, "readwrite", function (s) { list.forEach(function (o) { s.put(o); }); return {__v: list.length}; }).then(function (x) { if (store === "ink" && F.Cloud) list.forEach(function (o) { F.Cloud.inkChanged(o.id); }); return x; }); },
    del: function (store, id) { return tx(store, "readwrite", function (s) { s.delete(id); return {__v: true}; }); },
    all: function (store) { return tx(store, "readonly", function (s) { return s.getAll(); }); },
    keys: function (store) { return tx(store, "readonly", function (s) { return s.getAllKeys(); }); },
    /* ask the browser not to evict our data (Safari may still clear it after weeks of not opening the site) */
    persist: function () { try { if (navigator.storage && navigator.storage.persist) return navigator.storage.persist(); } catch (e) {} return Promise.resolve(false); },
    estimate: function () { try { if (navigator.storage && navigator.storage.estimate) return navigator.storage.estimate(); } catch (e) {} return Promise.resolve(null); }
  };

  /* ---------- recoverable backups ("snapshots") ----------
     A snapshot is a full copy of the localStorage data (and optionally all handwriting) taken before anything
     risky: a data migration, an import, a merge or a restore. The last 12 are kept. */
  DB.snapshot = function (why, rawState, withInk, keep) { // keep: never removed automatically (made before cloud sync is turned on)
    var id = "snap-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    var p = withInk ? DB.all("ink").catch(function () { return null; }) : Promise.resolve(null);
    return p.then(function (ink) {
      var o = {id: id, ts: Date.now(), why: why, keep: !!keep, size: (rawState || "").length, state: rawState, ink: ink, inkCount: ink ? ink.length : null};
      return DB.put("snap", o).then(function () { return DB.prune(12); }).then(function () { return o; });
    });
  };
  DB.prune = function (keep) {
    return DB.all("snap").then(function (list) {
      list = list.filter(function (o) { return !o.keep; }).sort(function (a, b) { return b.ts - a.ts; });
      var gone = list.slice(keep);
      return Promise.all(gone.map(function (o) { return DB.del("snap", o.id); }));
    });
  };
})();

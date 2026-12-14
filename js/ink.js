/* F.Ink — the shared handwriting engine (Statistics + Programming).
   - Vector strokes in fixed page units (a page is 1000 × 1294 units = US Letter), so rotating the iPad,
     resizing the window or zooming never distorts or loses writing.
   - Pointer Events: Apple Pencil (pointerType "pen") with pressure, mouse, optional finger drawing.
     "Pen only" mode: fingers pan (one finger) and zoom (two fingers) instead of drawing; while the pen is
     down, touches are ignored. This is best-effort palm rejection — Safari does not tell us what is a palm.
   - Pen, highlighter, stroke eraser, undo/redo, 4 colours, 3 widths, blank / lined / grid / code paper,
     unlimited pages, zoom and pan, full-window mode.
   - Saved to IndexedDB (F.DB "ink" store) shortly after every stroke; the status line only says "Saved"
     after the database confirmed the write. Failures are shown in red and as a toast.
   - Worksheets: a drawing may carry a printed PDF worksheet (doc.ws, made by F.Sheet). It is stored with the writing, so
     both always belong together; the first doc.ws.pages.length pages are printed pages, pages after that are extra paper.
   - Export: PNG of a page, one PDF with all pages, multi-answer PDFs (sessions, exams, AI-review packages). */
(function () {
  var F = FHQ, U = F.u, DB = F.DB;
  var PW = 1000, PH = 1294, GAP = 30;
  var COLORS = [["#1f2937", "Black"], ["#1d4ed8", "Blue"], ["#dc2626", "Red"], ["#15803d", "Green"]];
  var WIDTHS = [[1.8, "Fine"], [2.7, "Medium"], [4, "Bold"]];
  var HL = {c: "#facc15", w: 18};
  var Ink = F.Ink = {PW: PW, PH: PH, live: {} /* drawings that are open for writing right now */};

  function settings() {
    var s = F.S.settings.ink;
    if (!s || typeof s !== "object") s = F.S.settings.ink = {};
    if (s.tool === undefined) s.tool = "pen";
    if (s.color === undefined) s.color = 0;
    if (s.w === undefined) s.w = 1;
    if (s.penOnly === undefined) s.penOnly = !!(navigator.maxTouchPoints > 0); // touch screens: fingers move the page
    if (s.pressure === undefined) s.pressure = true;
    return s;
  }
  Ink.settings = settings;

  /* ---------------------------------------------------------------- documents */
  Ink.blank = function (id, meta, paper, ws) {
    var d = blank(id, ws ? Object.assign({}, meta, {ws: ws.id}) : meta, paper);
    if (ws) { d.ws = ws; d.pages = ws.pages.map(function () { return {s: []}; }); }
    return d;
  };
  /* number of printed pages (0 = blank-page drawing) */
  Ink.printed = function (doc) { return doc && doc.ws ? doc.ws.pages.length : 0; };
  function blank(id, meta, paper) {
    return {id: id, v: 1, created: Date.now(), updated: 0, meta: meta || {}, paper: Object.assign({type: "lined", guides: false, margin: false}, paper || {}), pages: [{s: []}], locked: false, dev: F.S && F.S.deviceId};
  }
  Ink.load = function (id) { return DB.get("ink", id); };
  Ink.strokeCount = function (doc) { return doc ? doc.pages.reduce(function (a, p) { return a + p.s.length; }, 0) : 0; };
  /* copy a document to a new id (used to freeze a submitted answer and keep working on a separate copy) */
  Ink.copy = function (fromId, toId, patch) {
    return DB.get("ink", fromId).then(function (d) {
      var c = d ? JSON.parse(JSON.stringify(d)) : Ink.blank(toId);
      c.id = toId; c.created = Date.now(); c.copiedFrom = fromId; Object.assign(c, patch || {}); c.updated = Date.now();
      return DB.put("ink", c).then(function () { return c; });
    });
  };
  Ink.lock = function (id, patch) {
    return DB.get("ink", id).then(function (d) {
      d = d || Ink.blank(id);
      d.locked = true; d.lockedAt = Date.now(); Object.assign(d, patch || {}); d.updated = Date.now();
      return DB.put("ink", d).then(function () { return d; });
    });
  };

  /* ---------------------------------------------------------------- drawing primitives */
  function paperDraw(ctx, paper, top) {
    var t = paper.type;
    ctx.save(); ctx.lineWidth = 1;
    if (t === "lined" || t === "code") {
      var step = t === "code" ? 40 : 38, y0 = t === "code" ? 96 : 110;
      ctx.strokeStyle = "#c8d6ec";
      for (var y = y0; y < PH - 40; y += step) { ctx.beginPath(); ctx.moveTo(20, top + y); ctx.lineTo(PW - 20, top + y); ctx.stroke(); }
      if (paper.margin || t === "lined") { ctx.strokeStyle = "#f0b4b4"; ctx.beginPath(); ctx.moveTo(78, top + 30); ctx.lineTo(78, top + PH - 30); ctx.stroke(); }
      if (t === "code" && paper.guides) {
        ctx.strokeStyle = "#d4d4d8"; ctx.setLineDash([4, 6]);
        for (var k = 1; k <= 6; k++) { var x = 90 + k * 56; ctx.beginPath(); ctx.moveTo(x, top + y0 - step); ctx.lineTo(x, top + PH - 50); ctx.stroke(); }
        ctx.setLineDash([]);
      }
    } else if (t === "grid") {
      ctx.strokeStyle = "#dfe5ee";
      for (var gx = 25; gx < PW; gx += 25) { ctx.beginPath(); ctx.moveTo(gx, top + 10); ctx.lineTo(gx, top + PH - 10); ctx.stroke(); }
      for (var gy = 25; gy < PH; gy += 25) { ctx.beginPath(); ctx.moveTo(10, top + gy); ctx.lineTo(PW - 10, top + gy); ctx.stroke(); }
    }
    ctx.restore();
  }
  function widthAt(st, pr) { return st.t === "hl" ? st.w : st.w * (0.35 + 0.65 * pr); }
  function drawStroke(ctx, st, top) {
    var p = st.p, n = p.length / 3;
    if (!n) return;
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = st.c; ctx.fillStyle = st.c;
    if (st.t === "hl") {
      ctx.globalAlpha = 0.3; ctx.lineWidth = st.w; ctx.beginPath(); ctx.moveTo(p[0], top + p[1]);
      for (var i = 1; i < n; i++) ctx.lineTo(p[i * 3], top + p[i * 3 + 1]);
      if (n === 1) ctx.lineTo(p[0] + 0.1, top + p[1]);
      ctx.stroke(); ctx.restore(); return;
    }
    if (n === 1) { ctx.beginPath(); ctx.arc(p[0], top + p[1], widthAt(st, p[2]) / 2, 0, 7); ctx.fill(); ctx.restore(); return; }
    for (var j = 1; j < n; j++) {
      ctx.lineWidth = widthAt(st, (p[j * 3 - 1] + p[j * 3 + 2]) / 2);
      ctx.beginPath();
      if (j >= 2) { // smooth: start from the midpoint of the previous segment
        ctx.moveTo((p[j * 3 - 6] + p[j * 3 - 3]) / 2, top + (p[j * 3 - 5] + p[j * 3 - 2]) / 2);
        ctx.quadraticCurveTo(p[j * 3 - 3], top + p[j * 3 - 2], (p[j * 3 - 3] + p[j * 3]) / 2, top + (p[j * 3 - 2] + p[j * 3 + 1]) / 2);
        if (j === n - 1) ctx.lineTo(p[j * 3], top + p[j * 3 + 1]);
      } else { ctx.moveTo(p[0], top + p[1]); ctx.lineTo((p[0] + p[3]) / 2, top + (p[1] + p[4]) / 2); if (n === 2) ctx.lineTo(p[3], top + p[4]); }
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawPage(ctx, doc, i, top, label, bg) { // bg: picture of the printed worksheet page
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, top, PW, PH);
    var np = Ink.printed(doc), printed = i < np;
    if (!printed) paperDraw(ctx, doc.paper || {type: "lined"}, top); else if (bg) { ctx.imageSmoothingQuality = "high"; ctx.drawImage(bg, 0, top, PW, F.Sheet.PAGE_U); } else if (label !== false) { ctx.fillStyle = "#9ca3af"; ctx.font = "20px -apple-system, Segoe UI, sans-serif"; ctx.fillText("Loading the question…", 66, top + 80); }
    var pg = doc.pages[i];
    pg.s.forEach(function (st) { if (st.t === "hl") drawStroke(ctx, st, top); });
    pg.s.forEach(function (st) { if (st.t !== "hl") drawStroke(ctx, st, top); });
    if (label !== false && !printed) { ctx.fillStyle = "#9ca3af"; ctx.font = "16px -apple-system, Segoe UI, sans-serif"; ctx.textAlign = "right"; ctx.fillText("Page " + (i + 1) + " of " + doc.pages.length, PW - 28, top + PH - 18); ctx.textAlign = "left"; }
  }
  /* full-resolution page image (white paper), used for PNG/PDF export and thumbnails */
  Ink.renderPage = function (doc, i, scale, bg) {
    scale = scale || 1.6;
    var c = document.createElement("canvas"); c.width = Math.round(PW * scale); c.height = Math.round(PH * scale);
    var ctx = c.getContext("2d"); ctx.setTransform(scale, 0, 0, scale, 0, 0); drawPage(ctx, doc, i, 0, undefined, bg);
    return c;
  };
  /* the same with the printed worksheet page behind the writing → Promise */
  Ink.pageImage = function (doc, i, scale) { return i < Ink.printed(doc) ? F.Sheet.bitmap(doc.ws, i, PW * scale).then(function (bg) { var c = Ink.renderPage(doc, i, scale, bg); bg.width = 0; return c; }) : Promise.resolve(Ink.renderPage(doc, i, scale)); };
  /* a page of plain text (question, data, requirements) for export packages */
  Ink.textPages = function (title, text, scale) {
    scale = scale || 1.6;
    var pages = [], c, ctx, y, LH = 27, MAXY = PH - 70;
    function newPage() { c = document.createElement("canvas"); c.width = Math.round(PW * scale); c.height = Math.round(PH * scale); ctx = c.getContext("2d"); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, PW, PH); ctx.fillStyle = "#111827"; y = 70; pages.push(c); }
    newPage();
    ctx.font = "bold 30px -apple-system, Segoe UI, sans-serif"; wrap(title, 30, true);
    y += 10;
    String(text || "").replace(/\*\*/g, "").replace(/`/g, "").split("\n").forEach(function (line) {
      var mono = /^( {2,}|\t)/.test(line) || /^(def |class |for |if |return |import |from )/.test(line.trim()) && /^\s/.test(line);
      ctx.font = (mono ? "20px Menlo, Consolas, monospace" : "21px -apple-system, Segoe UI, sans-serif");
      if (!line.trim()) { y += LH * 0.6; return; }
      wrap(line, 21, false, mono);
    });
    function wrap(s, size, bold, mono) {
      var words = mono ? [s] : s.split(/(\s+)/), line = "", maxW = PW - 120;
      function out(l) { if (y > MAXY) { newPage(); ctx.font = (bold ? "bold " : "") + size + "px " + (mono ? "Menlo, monospace" : "-apple-system, Segoe UI, sans-serif"); } ctx.fillStyle = "#111827"; ctx.fillText(l, 60, y); y += bold ? 40 : LH; }
      words.forEach(function (w) { if (ctx.measureText(line + w).width > maxW && line.trim()) { out(line.trimEnd()); line = w.trimStart(); } else line += w; });
      if (line.trim() || mono) out(line);
    }
    return pages;
  };

  /* ---------------------------------------------------------------- export helpers */
  function b64ToBytes(b64) { var bin = atob(b64), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
  /* minimal PDF writer: one JPEG image per US-Letter page */
  Ink.pdf = function (canvases) {
    var enc = new TextEncoder(), chunks = [], len = 0, offs = [];
    function add(x) { var b = typeof x === "string" ? enc.encode(x) : x; chunks.push(b); len += b.length; }
    function obj(id, fn) { offs[id] = len; add(id + " 0 obj\n"); fn(); add("\nendobj\n"); }
    var n = canvases.length, kids = [];
    for (var k = 0; k < n; k++) kids.push((3 + 3 * k) + " 0 R");
    add("%PDF-1.4\n%âãÏÓ\n");
    obj(1, function () { add("<< /Type /Catalog /Pages 2 0 R >>"); });
    obj(2, function () { add("<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + n + " >>"); });
    canvases.forEach(function (cv, k) {
      var p = 3 + 3 * k, bytes = b64ToBytes(cv.toDataURL("image/jpeg", 0.88).split(",")[1]);
      var ar = cv.height / cv.width, ph = Math.round(612 * ar);
      obj(p, function () { add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 " + ph + "] /Resources << /XObject << /Im" + k + " " + (p + 1) + " 0 R >> >> /Contents " + (p + 2) + " 0 R >>"); });
      obj(p + 1, function () { add("<< /Type /XObject /Subtype /Image /Width " + cv.width + " /Height " + cv.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + bytes.length + " >>\nstream\n"); add(bytes); add("\nendstream"); });
      var cs = "q 612 0 0 " + ph + " 0 0 cm /Im" + k + " Do Q";
      obj(p + 2, function () { add("<< /Length " + cs.length + " >>\nstream\n" + cs + "\nendstream"); });
    });
    var size = 3 + 3 * n, xref = len, pad = function (v) { v = String(v); while (v.length < 10) v = "0" + v; return v; };
    add("xref\n0 " + size + "\n0000000000 65535 f \n");
    for (var id = 1; id < size; id++) add(pad(offs[id]) + " 00000 n \n");
    add("trailer\n<< /Size " + size + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
    return new Blob(chunks, {type: "application/pdf"});
  };
  Ink.download = function (blob, name) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  };
  /* iPad: the share sheet (Save to Files, AirDrop, …) is often nicer than a download */
  Ink.canShare = function (blob, name) { try { return !!(navigator.canShare && navigator.canShare({files: [new File([blob], name, {type: blob.type})]})); } catch (e) { return false; } };
  Ink.deliver = function (blob, name) {
    if (Ink.canShare(blob, name)) return navigator.share({files: [new File([blob], name, {type: blob.type})], title: name}).catch(function (e) { if (e && e.name !== "AbortError") Ink.download(blob, name); });
    Ink.download(blob, name); return Promise.resolve();
  };
  function canvasBlob(c) { return new Promise(function (res) { c.toBlob(function (b) { res(b); }, "image/png"); }); }
  Ink.pagePNG = function (doc, i) { return Ink.pageImage(doc, i, 2).then(canvasBlob); };
  /* items: [{title, text, docId, doc, skipEmpty}] → one PDF: optional text page(s), then the handwriting pages */
  Ink.packagePDF = function (items) {
    return Promise.all(items.map(function (it) { return it.doc ? Promise.resolve(it.doc) : it.docId ? Ink.load(it.docId).catch(function () { return null; }) : Promise.resolve(null); })).then(function (docs) {
      var pages = [], p = Promise.resolve();
      items.forEach(function (it, k) {
        p = p.then(function () {
          if (it.title || it.text) pages = pages.concat(Ink.textPages(it.title || "", it.text || ""));
          var d = docs[k], q = Promise.resolve();
          if (d && Ink.strokeCount(d)) d.pages.forEach(function (pg, i) { if (pg.s.length || i === 0) q = q.then(function () { return Ink.pageImage(d, i, 1.4); }).then(function (c) { pages.push(c); }); });
          else if (it.docId) pages = pages.concat(Ink.textPages("(no handwriting saved for this answer)", ""));
          return q;
        });
      });
      return p.then(function () { return Ink.pdf(pages); });
    });
  };

  /* ---------------------------------------------------------------- the interactive component */
  var ICON = {pen: "✏️", hl: "🖍️", eraser: "🧽"};
  Ink.mount = function (host, o) {
    o = o || {};
    var set = settings(), doc = null, ro = !!o.readOnly, destroyed = false;
    var view = {s: 1, x: 0, y: 0, z: 1, fit: 1}, cssW = 0, cssH = 0, dpr = 1;
    var undo = [], redo = [], cur = null, touches = {}, gesture = null, penDownAt = 0, raf = 0;
    var dirty = false, saveT = 0, saveP = Promise.resolve(), statusState = "";
    host.classList.add("ink");
    host.innerHTML = '<div class="ink-bar" role="toolbar" aria-label="Handwriting tools"></div>' +
      '<div class="ink-stage"><canvas class="ink-cv" aria-label="Handwriting area' + (o.label ? " — " + U.esc(o.label) : "") + '"></canvas><div class="ink-load tiny muted">Loading your writing…</div></div>' +
      '<div class="ink-foot"><span class="ink-status" role="status" aria-live="polite"></span><span class="ink-pg tiny muted"></span></div>';
    var bar = host.querySelector(".ink-bar"), stage = host.querySelector(".ink-stage"), cv = host.querySelector(".ink-cv"), ctx = cv.getContext("2d");
    var stEl = host.querySelector(".ink-status"), pgEl = host.querySelector(".ink-pg");

    var waitT = 0; // "Saving…" is only written when saving takes longer than usual; otherwise the line would change with every stroke
    function status(txt, kind) { statusState = kind || ""; clearTimeout(waitT); if (kind === "wait") { waitT = setTimeout(function () { paintStatus(txt, kind); }, 2500); return; } paintStatus(txt, kind); }
    function paintStatus(txt, kind) { if (stEl.textContent === txt && stEl.className === "ink-status " + (kind || "")) return; stEl.textContent = txt; stEl.className = "ink-status " + (kind || ""); if (o.onStatus) o.onStatus(kind, txt); }
    function pageTop(i) { return i * (PH + GAP); }
    function totalH() { return doc ? doc.pages.length * (PH + GAP) - GAP : PH; }

    /* ---------- toolbar ---------- */
    function btn(k, label, title, on) { return '<button type="button" class="ink-b' + (on ? " on" : "") + '" data-k="' + k + '" title="' + U.esc(title) + '" aria-label="' + U.esc(title) + '"' + (on !== undefined ? ' aria-pressed="' + !!on + '"' : "") + ">" + label + "</button>"; }
    function drawBar() {
      if (!doc) { bar.innerHTML = ""; return; }
      var h = "";
      if (!ro) {
        h += '<span class="ink-g">' + btn("t-pen", ICON.pen, "Pen", set.tool === "pen") + btn("t-hl", ICON.hl, "Highlighter", set.tool === "hl") + btn("t-eraser", ICON.eraser, "Eraser (removes whole strokes)", set.tool === "eraser") + "</span>";
        h += '<span class="ink-g">' + COLORS.map(function (c, i) { return '<button type="button" class="ink-b sw' + (set.color === i ? " on" : "") + '" data-k="c-' + i + '" title="' + c[1] + ' ink" aria-label="' + c[1] + ' ink" aria-pressed="' + (set.color === i) + '"><i style="background:' + c[0] + '"></i></button>'; }).join("") + "</span>";
        h += '<span class="ink-g">' + WIDTHS.map(function (w, i) { return '<button type="button" class="ink-b wd' + (set.w === i ? " on" : "") + '" data-k="w-' + i + '" title="' + w[1] + ' pen" aria-label="' + w[1] + ' pen" aria-pressed="' + (set.w === i) + '"><i style="height:' + Math.round(w[0] * 1.6) + 'px"></i></button>'; }).join("") + "</span>";
        h += '<span class="ink-g">' + btn("undo", "↶", "Undo") + btn("redo", "↷", "Redo") + "</span>";
      }
      h += '<span class="ink-g">' + btn("pg-prev", "▲", "Previous page") + btn("pg-next", "▼", "Next page") + (ro ? "" : btn("pg-add", "＋ Page", "Add a page")) + "</span>";
      h += '<span class="ink-g">' + btn("z-out", "−", "Zoom out") + btn("z-fit", "Fit", "Fit page width") + btn("z-in", "+", "Zoom in") + "</span>";
      h += '<span class="ink-g">' + (ro ? "" : btn("pen-only", set.penOnly ? "✍️ Pen only" : "☝️ Finger draws", set.penOnly ? "Pen only: fingers move and zoom the page (tap to let fingers draw)" : "Fingers draw (tap for pen only)", set.penOnly)) +
        (o.fs !== false ? btn("fs", "⛶", "Full window (Esc to leave)") : "") + btn("more", "⋯", "Paper, export and more") + "</span>";
      bar.innerHTML = h;
    }
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-k]"); if (!b) return;
      var k = b.getAttribute("data-k");
      if (k.indexOf("t-") === 0) { set.tool = k.slice(2); saveSettings(); drawBar(); return; }
      if (k.indexOf("c-") === 0) { set.color = +k.slice(2); if (set.tool !== "pen") set.tool = "pen"; saveSettings(); drawBar(); return; }
      if (k.indexOf("w-") === 0) { set.w = +k.slice(2); if (set.tool === "eraser") set.tool = "pen"; saveSettings(); drawBar(); return; }
      if (k === "undo") return doUndo();
      if (k === "redo") return doRedo();
      if (k === "pg-add") return addPage();
      if (k === "pg-prev" || k === "pg-next") return goPage(curPage() + (k === "pg-next" ? 1 : -1));
      if (k === "z-in") return zoomBy(1.25, cssW / 2, cssH / 2);
      if (k === "z-out") return zoomBy(0.8, cssW / 2, cssH / 2);
      if (k === "z-fit") { view.z = 1; layout(); goPage(curPage()); return; }
      if (k === "pen-only") { set.penOnly = !set.penOnly; saveSettings(); drawBar(); F.ui.toast(set.penOnly ? "Pen only: fingers scroll and zoom." : "Fingers draw too (two fingers still scroll and zoom)."); return; }
      if (k === "fs") return toggleFS();
      if (k === "more") return moreMenu();
    });
    function saveSettings() { F.store.saveSoon(); }

    function moreMenu() {
      var p = doc.paper, np = Ink.printed(doc), onPrint = curPage() < np, papers = [["lined", "Lined"], ["grid", "Grid"], ["blank", "Blank"], ["code", "Code paper"]];
      var m = F.ui.modal("Writing options", (ro ? "" : np ? '<p class="small">This is a printed worksheet. With “＋ Page” you can add extra pages after it.</p>' : '<h4>Paper</h4><div class="row">' + papers.map(function (x) { return '<button class="btn' + (p.type === x[0] ? " primary" : "") + '" data-paper="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>" +
        (!np && p.type === "code" ? '<label class="row small" style="margin-top:.5rem"><input type="checkbox" id="inkGuides"' + (p.guides ? " checked" : "") + '> Indentation guides (dotted lines every 4 spaces)</label><label class="row small"><input type="checkbox" id="inkMargin"' + (p.margin ? " checked" : "") + "> Left margin line</label>" : "") +
        '<label class="row small" style="margin-top:.5rem"><input type="checkbox" id="inkPress"' + (set.pressure ? " checked" : "") + "> Pressure-sensitive ink (Apple Pencil)</label>") +
        '<h4>Export</h4><div class="row"><button class="btn" data-x="png">This page as PNG</button><button class="btn" data-x="pdf">All pages as PDF</button></div>' +
        (ro ? "" : '<h4>Page</h4><div class="row"><button class="btn danger" data-x="clear">Clear my writing on this page…</button>' + (doc.pages.length > 1 && !onPrint ? '<button class="btn danger" data-x="delpage">Delete this page…</button>' : "") + "</div>") +
        '<p class="tiny muted" style="margin-top:.6rem">Pages: ' + doc.pages.length + " · strokes: " + Ink.strokeCount(doc) + " · " + (doc.locked ? "submitted — read-only" : "saved automatically on this device") + "</p>", {});
      m.el.querySelectorAll("[data-paper]").forEach(function (b) { b.onclick = function () { doc.paper.type = b.getAttribute("data-paper"); if (doc.paper.type === "code" && o.codeDefaults) Object.assign(doc.paper, o.codeDefaults); changed(); m.close(); redraw(); moreMenu(); }; });
      var g = m.el.querySelector("#inkGuides"); if (g) g.onchange = function () { doc.paper.guides = g.checked; changed(); redraw(); };
      var mg = m.el.querySelector("#inkMargin"); if (mg) mg.onchange = function () { doc.paper.margin = mg.checked; changed(); redraw(); };
      var pr = m.el.querySelector("#inkPress"); if (pr) pr.onchange = function () { set.pressure = pr.checked; saveSettings(); };
      m.el.querySelectorAll("[data-x]").forEach(function (b) {
        b.onclick = function () {
          var x = b.getAttribute("data-x"), name = (o.fileName || "finals-hq-handwriting") ;
          if (x === "png") Ink.pagePNG(doc, curPage()).then(function (bl) { Ink.deliver(bl, name + "-p" + (curPage() + 1) + ".png"); });
          if (x === "pdf" && np) F.Sheet.exportPDF([{doc: doc}], null, {title: name}).then(function (u8) { Ink.deliver(new Blob([u8], {type: "application/pdf"}), name + ".pdf"); }).catch(function (e) { F.ui.toast("The PDF could not be made: " + e.message, "bad"); });
          else if (x === "pdf") Ink.packagePDF([{doc: doc, title: o.exportTitle || "", text: o.exportText || ""}]).then(function (bl) { Ink.deliver(bl, name + ".pdf"); });
          if (x === "clear") { m.close(); F.ui.confirm("Clear everything on page " + (curPage() + 1) + "? You can undo this.", function () { var i = curPage(), old = doc.pages[i].s; if (!old.length) return; doc.pages[i].s = []; push({k: "clear", page: i, strokes: old}); changed(); redraw(); }); }
          if (x === "delpage") { m.close(); F.ui.confirm("Delete page " + (curPage() + 1) + " and its writing?", function () { var i = curPage(); push({k: "delpage", page: i, pg: doc.pages[i]}); doc.pages.splice(i, 1); changed(); layout(); goPage(Math.min(i, doc.pages.length - 1)); }); }
        };
      });
    }

    /* ---------- full window ---------- */
    var fsEl = o.fsEl || host;
    function isFS() { return fsEl.classList.contains("ink-fs"); }
    function toggleFS(force) {
      var on = force !== undefined ? force : !isFS();
      fsEl.classList.toggle("ink-fs", on); document.body.classList.toggle("ink-fs-on", on);
      var b = bar.querySelector('[data-k="fs"]'); if (b) { b.textContent = on ? "✕" : "⛶"; b.title = on ? "Leave full window" : "Full window (Esc to leave)"; }
      if (o.onFS) o.onFS(on);
      setTimeout(layoutKeep, 60);
    }
    function onKey(e) {
      if (e.key === "Escape" && isFS()) { toggleFS(false); return; }
      if (ro || !doc) return;
      var tag = (e.target && e.target.tagName) || "";
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable)) return;
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "z" && host.isConnected && (host.contains(document.activeElement) || document.activeElement === document.body)) { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
    }
    document.addEventListener("keydown", onKey);

    /* ---------- view ---------- */
    function layout() {
      var r = stage.getBoundingClientRect(); cssW = Math.max(100, r.width); cssH = Math.max(120, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      if (cssW * cssH * dpr * dpr > 16e6) dpr = Math.sqrt(16e6 / (cssW * cssH)); // keep the canvas within Safari's memory limits
      cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); cv.style.width = cssW + "px"; cv.style.height = cssH + "px";
      view.fit = Math.min((cssW - 12) / PW, 3); view.s = view.fit * view.z;
      clamp(); redraw();
    }
    function layoutKeep() { var cy = view.y + cssH / view.s / 2; layout(); view.y = cy - cssH / view.s / 2; clamp(); redraw(); }
    function clamp() {
      var vw = cssW / view.s, vh = cssH / view.s;
      if (vw >= PW) view.x = -(vw - PW) / 2; else view.x = Math.max(-20, Math.min(PW - vw + 20, view.x));
      view.y = Math.max(-20, Math.min(Math.max(-20, totalH() - vh + 40), view.y));
    }
    function curPage() { if (!doc) return 0; var mid = view.y + (cssH / view.s) * 0.35; return Math.max(0, Math.min(doc.pages.length - 1, Math.floor(mid / (PH + GAP)))); }
    function goPage(i) { if (!doc) return; i = Math.max(0, Math.min(doc.pages.length - 1, i)); view.y = pageTop(i) - 10; clamp(); redraw(); }
    function zoomBy(f, cx, cy) {
      var nz = Math.max(0.5, Math.min(4, view.z * f)); if (nz === view.z) return;
      var ux = view.x + cx / view.s, uy = view.y + cy / view.s;
      view.z = nz; view.s = view.fit * nz; view.x = ux - cx / view.s; view.y = uy - cy / view.s; clamp(); redraw();
    }
    function redraw() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; paint(); }); }
    function paint() {
      if (destroyed) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = getComputedStyle(stage).getPropertyValue("--ink-desk").trim() || "#e7e2d8"; ctx.fillRect(0, 0, cssW, cssH);
      if (!doc) return;
      ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, -view.x * dpr * view.s, -view.y * dpr * view.s);
      var y0 = view.y, y1 = view.y + cssH / view.s;
      for (var i = 0; i < doc.pages.length; i++) {
        var t = pageTop(i); if (t > y1 || t + PH < y0) continue;
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,.12)"; ctx.shadowBlur = 8 / view.s; ctx.fillStyle = "#fff"; ctx.fillRect(0, t, PW, PH); ctx.restore();
        var bg = null, px = PW * view.s * dpr, fresh = function () { if (!destroyed) redraw(); };
        if (i < Ink.printed(doc)) bg = F.Sheet.bg(doc.ws, i, px, fresh);
        drawPage(ctx, doc, i, t, undefined, bg);
        if (bg && px > 2500) sharp(i, t, y0, y1, fresh);
      }
      if (cur && cur.st) drawStroke(ctx, cur.st, pageTop(cur.page));
      pgEl.textContent = "Page " + (curPage() + 1) + " of " + doc.pages.length + (view.z !== 1 ? " · " + Math.round(view.z * 100) + "%" : "");
    }

    /* zoomed in: the visible part of the printed page again in full sharpness, then the writing on top of it */
    function sharp(i, t, y0, y1, fresh) {
      var s = view.s * dpr, x0 = Math.max(0, view.x), w = Math.min(PW, view.x + cssW / view.s) - x0, a = Math.max(0, y0 - t), b = Math.min(PH, y1 - t); if (w < 5 || b - a < 5 || i !== curPage()) return;
      var d = F.Sheet.detail(doc.ws, i, {x: x0, y: a, w: w, h: b - a}, s, fresh); if (!d) return;
      ctx.drawImage(d.c, d.r.x, t + d.r.y, d.c.width / d.s, d.c.height / d.s); var pg = doc.pages[i].s;
      ctx.save(); ctx.beginPath(); ctx.rect(0, t, PW, PH); ctx.clip(); pg.forEach(function (st) { if (st.t === "hl") drawStroke(ctx, st, t); }); pg.forEach(function (st) { if (st.t !== "hl") drawStroke(ctx, st, t); }); ctx.restore();
    }

    /* ---------- editing + history ---------- */
    function push(a) { undo.push(a); if (undo.length > 300) undo.shift(); redo = []; }
    function doUndo() {
      var a = undo.pop(); if (!a) return;
      if (a.k === "add") { var s = doc.pages[a.page].s, i = s.indexOf(a.st); if (i >= 0) s.splice(i, 1); }
      else if (a.k === "erase") a.items.forEach(function (it) { doc.pages[it.page].s.splice(Math.min(it.idx, doc.pages[it.page].s.length), 0, it.st); });
      else if (a.k === "clear") doc.pages[a.page].s = a.strokes;
      else if (a.k === "addpage") doc.pages.splice(a.page, 1);
      else if (a.k === "delpage") doc.pages.splice(a.page, 0, a.pg);
      redo.push(a); changed(); clamp(); redraw();
    }
    function doRedo() {
      var a = redo.pop(); if (!a) return;
      if (a.k === "add") doc.pages[a.page].s.push(a.st);
      else if (a.k === "erase") a.items.slice().sort(function (x, y) { return y.idx - x.idx; }).forEach(function (it) { var s = doc.pages[it.page].s, i = s.indexOf(it.st); if (i >= 0) s.splice(i, 1); });
      else if (a.k === "clear") doc.pages[a.page].s = [];
      else if (a.k === "addpage") doc.pages.splice(a.page, 0, {s: []});
      else if (a.k === "delpage") doc.pages.splice(a.page, 1);
      undo.push(a); changed(); clamp(); redraw();
    }
    function addPage() { doc.pages.push({s: []}); push({k: "addpage", page: doc.pages.length - 1}); changed(); clamp(); goPage(doc.pages.length - 1); }

    /* ---------- saving ---------- */
    function changed() { if (ro) return; dirty = true; if (statusState !== "wait") status("Not saved yet…", "wait"); clearTimeout(saveT); saveT = setTimeout(flush, 450); if (o.onChange) o.onChange(doc); }
    function flush() {
      clearTimeout(saveT);
      if (!dirty || !doc || ro) return saveP;
      dirty = false; if (statusState !== "wait") status("Saving…", "wait");
      doc.updated = Date.now(); doc.pen = {color: COLORS[set.color][0], w: WIDTHS[set.w][0]}; doc.dev = F.S.deviceId;
      saveP = DB.put("ink", doc).then(function () {
        if (!dirty) status("Saved ✓ " + new Date().toLocaleTimeString([], {hour: "numeric", minute: "2-digit"}), "ok");
        return true;
      }, function (e) {
        dirty = true; status("NOT SAVED — " + e.message, "bad"); F.ui.toast("Handwriting was NOT saved: " + e.message, "bad");
        throw e;
      });
      return saveP;
    }
    function onHide(e) { if (document.visibilityState === "hidden" || (e && e.type === "pagehide")) flush().catch(function () {}); }
    document.addEventListener("visibilitychange", onHide); window.addEventListener("pagehide", onHide);

    /* ---------- pointer input ---------- */
    function toUnits(e) {
      var r = cv.getBoundingClientRect(), x = view.x + (e.clientX - r.left) / view.s, y = view.y + (e.clientY - r.top) / view.s;
      var page = Math.floor((y + GAP / 2) / (PH + GAP)); page = Math.max(0, Math.min(doc.pages.length - 1, page));
      return {x: x, y: y - pageTop(page), page: page, cx: e.clientX - r.left, cy: e.clientY - r.top};
    }
    function pressureOf(e) { if (e.pointerType !== "pen" || !set.pressure) return 0.6; var p = e.pressure; return p > 0 ? Math.min(1, p) : 0.6; }
    function eraseAt(u) {
      var s = doc.pages[u.page].s, r = 10 / view.z + 4, hit = false;
      for (var i = s.length - 1; i >= 0; i--) {
        var p = s[i].p, rr = r + (s[i].t === "hl" ? s[i].w / 2 : s[i].w);
        for (var j = 0; j < p.length; j += 3) {
          var dx = p[j] - u.x, dy = p[j + 1] - u.y;
          if (dx * dx + dy * dy <= rr * rr) { cur.items.push({page: u.page, idx: i, st: s[i]}); s.splice(i, 1); hit = true; break; }
        }
      }
      if (hit) redraw();
    }
    function startStroke(e) {
      var u = toUnits(e);
      if (u.y < -GAP / 2 || u.y > PH + GAP / 2) return;
      var eraser = set.tool === "eraser" || (e.pointerType === "pen" && (e.buttons & 32));
      cur = {id: e.pointerId, type: e.pointerType, page: u.page, eraser: eraser, items: [], last: u};
      if (eraser) { eraseAt(u); return; }
      var hl = set.tool === "hl";
      cur.st = {t: hl ? "hl" : "pen", c: hl ? HL.c : COLORS[set.color][0], w: hl ? HL.w : WIDTHS[set.w][0], p: [r1(u.x), r1(u.y), r2(pressureOf(e))]};
      redraw();
    }
    function r1(v) { return Math.round(v * 10) / 10; }
    function r2(v) { return Math.round(v * 100) / 100; }
    function moveStroke(e) {
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (!evs || !evs.length) evs = [e];
      evs.forEach(function (ev) {
        var u = toUnits(ev);
        var y = view.y + u.cy / view.s - pageTop(cur.page), x = u.x; // stay on the page where the stroke started
        if (cur.eraser) { eraseAt({x: x, y: y, page: cur.page}); return; }
        var p = cur.st.p, lx = p[p.length - 3], ly = p[p.length - 2];
        if ((x - lx) * (x - lx) + (y - ly) * (y - ly) < 0.5) return;
        p.push(r1(x), r1(y), r2(pressureOf(ev)));
        // draw just the new segment now (full repaint happens on the next frame)
        ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, -view.x * dpr * view.s, -view.y * dpr * view.s);
        var n = p.length / 3; drawStroke(ctx, {t: cur.st.t, c: cur.st.c, w: cur.st.w, p: p.slice(Math.max(0, (n - 3) * 3))}, pageTop(cur.page));
      });
    }
    function endStroke(cancelled) {
      var c = cur; cur = null; if (!c) return;
      if (c.eraser) { if (c.items.length) { push({k: "erase", items: c.items}); changed(); } redraw(); return; }
      if (cancelled && c.type === "touch") { redraw(); return; } // a palm/second finger cancelled this finger stroke
      doc.pages[c.page].s.push(c.st); push({k: "add", page: c.page, st: c.st}); changed(); redraw();
    }
    function touchCount() { return Object.keys(touches).length; }
    function down(e) {
      if (!doc) return;
      if (e.pointerType === "touch") {
        touches[e.pointerId] = {x: e.clientX, y: e.clientY};
        if (cur && cur.type === "pen") return; // palm while writing: ignore
        if (Date.now() - penDownAt < 400) return;
        if (cur && cur.type === "touch") { cur = null; redraw(); } // second finger: switch to scroll / zoom
        if (!ro && !set.penOnly && touchCount() === 1) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} startStroke(e); return; }
        gesture = gestureStart(); e.preventDefault(); return;
      }
      if (e.pointerType === "pen") { penDownAt = Date.now(); gesture = null; if (cur && cur.type === "touch") cur = null; }
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (ro) { if (e.pointerType === "mouse") { gesture = {mouse: true, x: e.clientX, y: e.clientY, vx: view.x, vy: view.y}; } return; }
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      startStroke(e);
    }
    function gestureStart() {
      var ids = Object.keys(touches), a = touches[ids[0]], b = touches[ids[1]];
      if (ids.length >= 2) return {two: true, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, z: view.z};
      return {two: false, x: a.x, y: a.y};
    }
    function move(e) {
      if (e.pointerType === "touch" && touches[e.pointerId]) {
        touches[e.pointerId] = {x: e.clientX, y: e.clientY};
        if (cur && cur.type === "touch" && cur.id === e.pointerId) { e.preventDefault(); moveStroke(e); return; }
        if (!gesture || (cur && cur.type === "pen")) return;
        e.preventDefault();
        var ids = Object.keys(touches);
        if (ids.length >= 2 && gesture.two) {
          var a = touches[ids[0]], b = touches[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          var r = cv.getBoundingClientRect();
          view.x -= (mx - gesture.mx) / view.s; view.y -= (my - gesture.my) / view.s;
          var target = Math.max(0.5, Math.min(4, gesture.z * d / gesture.d));
          zoomBy(target / view.z, mx - r.left, my - r.top);
          gesture.mx = mx; gesture.my = my; clamp(); redraw();
        } else if (ids.length >= 2) gesture = gestureStart();
        else { var t = touches[ids[0]]; view.x -= (t.x - gesture.x) / view.s; view.y -= (t.y - gesture.y) / view.s; gesture.x = t.x; gesture.y = t.y; clamp(); redraw(); }
        return;
      }
      if (gesture && gesture.mouse) { view.x = gesture.vx - (e.clientX - gesture.x) / view.s; view.y = gesture.vy - (e.clientY - gesture.y) / view.s; clamp(); redraw(); return; }
      if (cur && cur.id === e.pointerId) { e.preventDefault(); moveStroke(e); }
    }
    function up(e) {
      if (e.pointerType === "touch") {
        delete touches[e.pointerId];
        if (cur && cur.type === "touch" && cur.id === e.pointerId) { endStroke(e.type === "pointercancel"); return; }
        gesture = touchCount() ? gestureStart() : null; return;
      }
      if (gesture && gesture.mouse) { gesture = null; return; }
      if (cur && cur.id === e.pointerId) endStroke(false);
    }
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("lostpointercapture", function (e) { if (cur && cur.id === e.pointerId && e.pointerType !== "touch") endStroke(false); });
    function wheel(e) {
      if (!doc) return; e.preventDefault();
      var r = cv.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomBy(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
      else { view.x += (e.shiftKey ? e.deltaY : e.deltaX) / view.s; if (!e.shiftKey) view.y += e.deltaY / view.s; clamp(); redraw(); }
    }
    cv.addEventListener("wheel", wheel, {passive: false});
    ["gesturestart", "gesturechange", "touchstart", "touchmove", "selectstart", "contextmenu"].forEach(function (t) { stage.addEventListener(t, function (e) { if (e.cancelable) e.preventDefault(); }, {passive: false}); });
    var ro2 = window.ResizeObserver ? new ResizeObserver(function () { if (doc) layoutKeep(); }) : null;
    if (ro2) ro2.observe(stage); else window.addEventListener("resize", layoutKeep);

    /* ---------- load ---------- */
    var ready = (o.doc ? Promise.resolve(o.doc) : Ink.load(o.docId)).then(function (d) {
      if (destroyed) return;
      doc = d || Ink.blank(o.docId, o.meta, o.paper, o.sheet);
      // nothing written yet: take the newest worksheet. Once there is writing, the page it was written on never changes.
      if (d && o.sheet && !d.locked && !Ink.strokeCount(d) && (!d.ws || d.ws.id !== o.sheet.id)) doc = Ink.blank(o.docId, o.meta, o.paper, o.sheet);
      while (doc.pages.length < Ink.printed(doc)) doc.pages.push({s: []});
      if (!doc.pages || !doc.pages.length) doc.pages = [{s: []}];
      if (doc.locked) ro = true;
      host.querySelector(".ink-load").remove();
      host.classList.toggle("ro", ro);
      drawBar(); layout(); view.y = -10; clamp(); redraw();
      status(doc.locked ? "Submitted " + (doc.lockedAt ? new Date(doc.lockedAt).toLocaleString() : "") + " — read-only" : d ? "Saved ✓" : "Nothing written yet", doc.locked ? "" : d ? "ok" : "");
      return doc;
    }, function (e) {
      var l = host.querySelector(".ink-load"); if (l) { l.className = "ink-load notice bad small"; l.textContent = "Handwriting storage is unavailable: " + e.message; }
      status("NOT SAVED — storage unavailable", "bad");
      throw e;
    });
    ready.catch(function () {});
    if (!ro && o.docId) Ink.live[o.docId] = (Ink.live[o.docId] || 0) + 1;

    return {
      ready: ready,
      doc: function () { return doc; },
      flush: function () { return flush(); },
      isDirty: function () { return dirty || statusState === "bad"; },
      strokes: function () { return Ink.strokeCount(doc); },
      redraw: redraw, layout: layoutKeep, fullscreen: toggleFS,
      setPaper: function (p) { if (!doc) return; Object.assign(doc.paper, p); changed(); redraw(); },
      destroy: function () {
        if (destroyed) return; destroyed = true; if (!ro && o.docId && !--Ink.live[o.docId]) delete Ink.live[o.docId];
        try { flush().catch(function () {}); } catch (e) {}
        document.removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", onHide);
        if (ro2) ro2.disconnect(); else window.removeEventListener("resize", layoutKeep);
        if (isFS()) { fsEl.classList.remove("ink-fs"); document.body.classList.remove("ink-fs-on"); }
      }
    };
  };

  /* small read-only preview image of a saved answer (first page) */
  Ink.thumb = function (docId, width) {
    return Ink.load(docId).then(function (d) {
      if (!d) return null; var i = 0; if (Ink.printed(d)) d.pages.some(function (p, k) { if (p.s.length) { i = k; return true; } return false; }); // a worksheet: the first page with writing
      return Ink.pageImage(d, i, (width || 240) / PW * (Ink.printed(d) ? 2 : 1)).then(function (c) { return {url: c.toDataURL("image/png"), pages: d.pages.length, strokes: Ink.strokeCount(d), locked: d.locked, updated: d.updated}; });
    });
  };
})();

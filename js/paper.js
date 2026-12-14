/* F.PW — the shared "paper workspace": question column + large handwriting area.
   Landscape / wide screens: side by side. Portrait / narrow: question on top (scrolls), handwriting below.
   Full window keeps the question visible (it can be hidden for maximum writing space).
   Worksheets (o.sheet) have the question printed on the page, so they use the full width and no question column. */
(function () {
  var F = FHQ, U = F.u;
  F.PW = {};
  F.PW.mount = function (host, o) {
    host.innerHTML = (o.top || "") + '<div class="pw' + (o.sheet ? " sheet" : "") + '"><section class="pw-q" aria-label="Question"' + (o.sheet ? " hidden" : "") + ">" + (o.sheet ? "" : o.qHtml || "") + '</section><section class="pw-ink" aria-label="Your handwritten answer"><div class="pw-fsbar" hidden><button type="button" class="btn sm" data-pw-hideq title="Hide / show the question"' + (o.sheet ? " hidden" : "") + ">⇔ Hide question</button>" + (o.fsHtml || "") + '<span class="tiny muted">Full window · Esc or ✕ to leave</span></div><div class="pw-inkhost"></div></section></div>';
    var pw = host.querySelector(".pw"), q = host.querySelector(".pw-q"), ih = host.querySelector(".pw-inkhost");
    ih.style.display = "flex"; ih.style.flex = "1"; ih.style.minHeight = "0";
    var ink = F.Ink.mount(ih, {docId: o.docId, meta: o.meta, paper: o.paper, sheet: o.sheet, codeDefaults: o.codeDefaults, readOnly: o.readOnly, doc: o.doc, fsEl: pw, fileName: o.fileName, exportTitle: o.exportTitle, exportText: o.exportText, label: o.label,
      onFS: function (on) { host.querySelector(".pw-fsbar").hidden = !on; if (!on) pw.classList.remove("q-hidden"); syncBtn(); if (o.onFS) o.onFS(on); }});
    function syncBtn() { var b = host.querySelector("[data-pw-hideq]"); b.textContent = pw.classList.contains("q-hidden") ? "⇔ Show question" : "⇔ Hide question"; }
    host.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pw-hideq]"); if (!b) return;
      pw.classList.toggle("q-hidden"); syncBtn(); setTimeout(ink.layout, 50);
    });
    return {pw: pw, q: q, ink: ink, destroy: function () { ink.destroy(); }};
  };
})();

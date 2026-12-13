/* F.GE — code editor for the Coding Gym.
   Uses CodeMirror 5 (syntax highlighting, line numbers, bracket matching, undo, 4-space indent) loaded once
   from a CDN. No autocomplete of any kind. If the CDN can't be reached (offline), falls back to the built-in
   textarea editor (highlighting, Tab/Shift+Tab, auto-indent) so practice never stops. */
(function () {
  var F = FHQ, U = F.u;
  var CM = "https://cdn.jsdelivr.net/npm/codemirror@5.65.16/";
  var loading = null;

  function addScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = function () { rej(new Error("load " + src)); }; document.head.appendChild(s); });
  }
  function loadCM() {
    if (window.CodeMirror && CodeMirror.modes && CodeMirror.modes.python) return Promise.resolve(true);
    if (loading) return loading;
    var css = document.createElement("link"); css.rel = "stylesheet"; css.href = CM + "lib/codemirror.css"; document.head.appendChild(css);
    var timeout = new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")); }, 9000); });
    loading = Promise.race([addScript(CM + "lib/codemirror.js").then(function () {
      return Promise.all([addScript(CM + "mode/python/python.js"), addScript(CM + "addon/edit/matchbrackets.js"), addScript(CM + "addon/selection/active-line.js")]);
    }), timeout]).then(function () { return true; }).catch(function () { loading = null; return false; });
    return loading;
  }

  var GE = F.GE = {loaded: function () { return !!(window.CodeMirror && CodeMirror.modes && CodeMirror.modes.python); }, preload: loadCM};

  /* opts: {value, onChange(v), readOnly, font, label, minLines} → api */
  GE.create = function (host, opts) {
    opts = opts || {};
    var api = {cm: null, fallback: null, _val: opts.value || ""};
    host.innerHTML = '<div class="ge-loading tiny muted">Loading editor…</div>';
    function setupFallback() {
      host.innerHTML = '<div class="ge-fb"></div><div class="tiny muted" style="margin-top:.25rem">Simple editor (the full editor could not be downloaded — you may be offline).</div>';
      api.fallback = F.C.editor(host.querySelector(".ge-fb"), api._val, function (v) { api._val = v; if (opts.onChange) opts.onChange(v); }, {label: opts.label || "Code editor", rows: Math.max(opts.minLines || 12, (api._val.split("\n").length + 2))});
      if (opts.readOnly) api.fallback.ta.readOnly = true;
      api.setFont(opts.font || 15);
    }
    function setupCM() {
      host.innerHTML = "";
      var cm = CodeMirror(host, {
        value: api._val, mode: {name: "python", version: 3, singleLineStringErrors: false}, lineNumbers: true, indentUnit: 4, tabSize: 4,
        indentWithTabs: false, smartIndent: true, electricChars: true, matchBrackets: true, styleActiveLine: true, lineWrapping: false,
        readOnly: opts.readOnly ? "nocursor" : false, viewportMargin: Infinity, screenReaderLabel: opts.label || "Code editor",
        extraKeys: {
          "Tab": function (c) { if (c.somethingSelected()) c.indentSelection("add"); else c.replaceSelection("    ", "end"); },
          "Shift-Tab": function (c) { c.indentSelection("subtract"); },
          "Backspace": function (c) {
            var cur = c.getCursor(), line = c.getLine(cur.line), before = line.slice(0, cur.ch);
            if (!c.somethingSelected() && before.length && /^ +$/.test(before)) { var n = before.length % 4 || 4; c.replaceRange("", {line: cur.line, ch: cur.ch - n}, cur); return; }
            return CodeMirror.Pass;
          },
          "Ctrl-Enter": false, "Cmd-Enter": false, "Shift-Ctrl-Enter": false, "Shift-Cmd-Enter": false
        }
      });
      api.cm = cm;
      cm.on("change", function () { api._val = cm.getValue(); api.clearMarks(); if (opts.onChange) opts.onChange(api._val); });
      api.setFont(opts.font || 15);
      setTimeout(function () { cm.refresh(); }, 30);
    }
    api.get = function () { return api.cm ? api.cm.getValue() : api.fallback ? api.fallback.get() : api._val; };
    api.set = function (v) { api._val = v; if (api.cm) { api.cm.setValue(v); api.cm.clearHistory(); } else if (api.fallback) api.fallback.set(v); };
    api.focus = function () { if (api.cm) api.cm.focus(); else if (api.fallback) api.fallback.ta.focus(); };
    api.refresh = function () { if (api.cm) api.cm.refresh(); };
    api.setFont = function (px) { host.style.setProperty("--ge-font", px + "px"); if (api.cm) api.cm.refresh(); };
    api.marks = [];
    api.markError = function (line) {
      api.clearMarks(); if (!line || line < 1) return;
      if (api.cm) { var l = Math.min(line, api.cm.lineCount()) - 1; api.cm.addLineClass(l, "background", "ge-err-line"); api.marks.push(l); api.cm.scrollIntoView({line: l, ch: 0}, 80); }
    };
    api.clearMarks = function () { if (api.cm) api.marks.forEach(function (l) { api.cm.removeLineClass(l, "background", "ge-err-line"); }); api.marks = []; };
    loadCM().then(function (ok) { if (!host.isConnected) return; if (ok) setupCM(); else setupFallback(); if (opts.onReady) opts.onReady(api); });
    return api;
  };

  /* read-only highlighted code (used around the one-line input in Level 1 drills) */
  GE.static = function (code) { return '<pre class="code ge-static"><code>' + F.hl(code) + "</code></pre>"; };
})();

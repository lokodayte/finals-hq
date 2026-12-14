/* F.gymBrief — a plain-English brief for EVERY Coding Gym exercise, built from the exercise's own data
   (signature, tests, given functions, files), so it can never disagree with what is actually tested:
     What it's about · What you get (each parameter, explained, with an example value) · What already exists
     · What you must produce (return / print / change / save) · Example · Required edge cases.
   It never shows the solution. Exercise IDs, prompts and tests are unchanged. */
(function () {
  var F = FHQ, U = F.u;
  var esc = function (s) { return U.esc(String(s)); };
  var GLOSS = {
    Accounts: "the list of account rows (one row per account)", ID: "an ID text such as a member or item ID",
    Items: "the Items table — a list of rows, one row per item for sale", Members: "the Members table — a list of rows, one row per member",
    a: "the first number", b: "the second number", amount: "an amount of money", common: "a list of common (easy-to-guess) plain-text passwords",
    count: "how many times / how many", dst: "the name of the file to write to (destination)", src: "the name of the file to read from (source)",
    email: "an email address (text)", filename: "the name of a text file", first: "a first name", last: "a last name", fromID: "the ID the money comes from", toID: "the ID the money goes to",
    height: "the height (a number)", width: "the width (a number)", high: "the upper boundary (the task says whether it is included)", low: "the lower boundary (the task says whether it is included)",
    index: "a position in a list (counting starts at 0)", input_pw: "the password the user just typed", item: "one item (a row or an object, see the example)", itemID: "an item's ID, e.g. 'I1'",
    limit: "the boundary value the task compares against", line: "one line of text", max_price: "the highest price allowed", member: "one member (a row or an object, see the example)", memberID: "a member's ID, e.g. 'M1'",
    min_gpa: "the minimum GPA needed", msg: "a message (text)", n: "a whole number", name: "a name (text)", names: "a list of names (texts)", "new": "the new value", old: "the old value",
    new_name: "the new name", new_password: "the new password", new_price: "the new price", new_pw: "the new password", new_status: "the new status text, e.g. 'approved'",
    nums: "a list of numbers", p1: "the price of the first order line", p2: "the price of the second order line", q1: "the quantity of the first order line", q2: "the quantity of the second order line",
    password: "a plain-text password", pw: "a plain-text password", price: "a price (a number)", prices: "a list of prices", products: "a list of product rows", qty: "a quantity (how many)",
    rid: "a row ID to look for", role: "a role name (text)", row: "one row (a list of values)", rows: "a list of rows (a table)", salt: "the salt text that is added to the password before hashing",
    score: "one score (a number)", scores: "a list of scores", sellerID: "a seller's member ID, e.g. 'M2'", shapes: "a list of shape objects", sid: "a student ID",
    status: "a status text, e.g. 'pending', 'approved' or 'sold'", stock: "the stock table — a list of rows (the task gives the columns)", stored_hash: "the hash that was saved earlier", students: "a list of student rows",
    text: "a piece of text", total: "a running total", typed: "what the user typed", user: "one user (a row or object)", username: "a user name (text)", users: "a list of users",
    value: "one value", values: "a list of values", word: "one word (text)", words: "a list of words"
  };
  var WHAT = {func: "functions", cond: "if / else decisions", loop: "loops", list: "lists and tables (lists of rows)", str: "text (strings)", file: "reading and writing files", search: "searching and changing rows",
    cls: "classes and objects", inh: "inheritance", dict: "dictionaries", hash: "passwords and hashing", mx: "the Marist Exchange project", review: "the professor's review"};

  function splitArgs(s) {
    var out = [], depth = 0, q = null, cur = "";
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (q) { cur += ch; if (ch === "\\") { cur += s[++i] || ""; continue; } if (ch === q) q = null; continue; }
      if (ch === "'" || ch === '"') { q = ch; cur += ch; continue; }
      if ("([{".indexOf(ch) >= 0) depth++;
      if (")]}".indexOf(ch) >= 0) depth--;
      if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function callArgs(call, fn) {
    var m = call.match(new RegExp("^\\s*(?:[\\w.]+\\.)?" + fn + "\\s*\\(([\\s\\S]*)\\)\\s*$"));
    return m ? splitArgs(m[1]) : null;
  }
  function py(v) {
    if (v === null || v === undefined) return "None";
    if (v === true) return "True"; if (v === false) return "False";
    if (typeof v === "string") return "'" + v.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n") + "'";
    if (typeof v === "number") return String(v);
    if (Array.isArray(v)) return "[" + v.map(py).join(", ") + "]";
    if (typeof v === "object") return "{" + Object.keys(v).map(function (k) { return "'" + k + "': " + py(v[k]); }).join(", ") + "}";
    return String(v);
  }
  function short(s, n) { s = String(s); n = n || 90; return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function typeOf(lit) {
    lit = (lit || "").trim();
    if (/^\[\s*\[/.test(lit)) return "a list of rows";
    if (/^\[\s*\]$/.test(lit)) return "a list (here empty)";
    if (/^\[/.test(lit)) return "a list";
    if (/^['"]/.test(lit)) return "text";
    if (/^-?\d+\.\d+$/.test(lit)) return "a decimal number";
    if (/^-?\d+$/.test(lit)) return "a whole number";
    if (/^(True|False)$/.test(lit)) return "True or False";
    if (/^\{/.test(lit)) return "a dictionary";
    return "";
  }
  function sig(x) {
    var src = (x.template || "") + "\n" + (x.starter || "") + "\n" + (x.sol || "");
    var re = /def\s+(\w+)\s*\(([^)]*)\)/g, m;
    while ((m = re.exec(src))) if (m[1] === x.func) return m[2].split(",").map(function (p) { return p.trim().split("=")[0].split(":")[0].trim(); }).filter(function (p) { return p && p !== "self"; });
    return null;
  }
  function classInfo(x) {
    var src = x.sol || "", cls = [], m, re = /class\s+(\w+)\s*(?:\(([^)]*)\))?\s*:/g;
    while ((m = re.exec(src))) cls.push({name: m[1], parent: m[2] || ""});
    return cls;
  }

  F.gymBrief = function (x) {
    var b = {about: WHAT[x.t] || G_topic(x), inputs: [], exists: [], produce: [], example: null, edges: []};
    var vis = x.tests.filter(function (t) { return !t.hidden; }), params = sig(x), first = vis.filter(function (t) { return t.call; })[0] || x.tests.filter(function (t) { return t.call; })[0];
    /* inputs */
    if (params && params.length) {
      var args = first ? callArgs(first.call, x.func) : null;
      params.forEach(function (p, i) {
        var lit = args && args[i], tp = typeOf(lit), g = GLOSS[p];
        b.inputs.push({name: p, meaning: g || (tp ? tp : "see the example"), ex: lit ? short(lit, 70) : null});
      });
    }
    var cls = !params && x.func ? classInfo(x) : [];
    /* what exists */
    if (x.given && x.given.length) b.exists.push("Already available — use them, don't rewrite them: " + x.given.map(function (g) { return "`" + g + "`"; }).join(", ") + ".");
    if (x.env === "baseline") b.exists.push("The professor's Marist Exchange code is loaded: every class and function on the reference sheet exists.");
    else if (x.module) b.exists.push("You can import `marist_exchange_baseline_code` as in IDLE.");
    if (x.files && Object.keys(x.files).length) b.exists.push("These files already exist: " + Object.keys(x.files).map(function (f) { return "`" + f + "`"; }).join(", ") + ".");
    if (x.kind === "line") b.exists.push("All the other lines are written. You write only the one missing line.");
    if (x.kind === "debug") b.exists.push("The code is complete but has a bug. Find it and fix it — don't rewrite everything.");
    /* what to produce */
    var kinds = {}; x.tests.forEach(function (t) { Object.keys(t.exp || {}).forEach(function (k) { kinds[k] = 1; }); });
    if (cls.length) {
      cls.forEach(function (c) {
        var body = (x.sol || "").split(/\nclass\s+/).filter(function (blk) { return blk.indexOf(c.name) === 0 || blk.indexOf("class " + c.name) === 0; })[0] || "";
        var ms = [], mm, mre = /def\s+(\w+)\s*\(self\s*,?\s*([^)]*)\)/g;
        while ((mm = mre.exec(body))) ms.push(mm[1] === "__init__" ? "created as `" + c.name + "(" + mm[2] + ")`" : "method `" + mm[1] + "(" + mm[2] + ")`");
        if (ms.length) b.inputs.push({name: c.name, meaning: ms.join(" · "), ex: null, raw: true});
      });
    }
    if (x.kind === "script") b.produce.push("A sequence of statements (like typing them in IDLE), in the order the task describes.");
    else if (cls.length) { var mine = cls.filter(function (c) { return c.name === x.func; }); if (!mine.length) mine = cls; b.produce.push("Write / finish the class " + mine.map(function (c) { return "`" + c.name + "`" + (c.parent ? " (a child of `" + c.parent + "`)" : ""); }).join(" and ") + " with the attributes and methods the task names."); }
    if (kinds.ret) b.produce.push("**Return** the result with `return` (the tests use the returned value — printing it is not enough).");
    if (kinds.out) b.produce.push("**Print** exactly the lines shown in the example (spelling, spaces and order matter).");
    if (kinds.state && cls.length) b.produce.push("The tests create objects, call the methods and then check the attributes and results, as in the example.");
    else if (kinds.state && !kinds.ret) b.produce.push(x.kind === "line" ? "Create / change the variable the task names." : "**Change** the list or object the task names (in place). " + (/return/i.test(x.prompt) && /\breturn[ \t]+\S/.test(x.sol) ? "Also **return** what the task asks for." : "Nothing needs to be returned."));
    else if (kinds.state) b.produce.push("Some tests also check that a list or object was changed correctly.");
    if (kinds.files) b.produce.push("**Save** the result to the file the task names (the tests read the file afterwards).");
    /* example */
    var ex = first || vis[0] || x.tests[0];
    if (ex) {
      var e = ex.exp || {}, lines = [];
      if (ex.do) lines.push(ex.do);
      if (ex.call) lines.push(ex.call + ("ret" in e ? "   →   returns " + py(e.ret) : ""));
      if (e.out != null) lines.push("prints:\n" + e.out.replace(/\n$/, ""));
      if (e.state && ex.state) ex.state.forEach(function (n, i) { lines.push("afterwards " + n + " is " + short(py(e.state[i]), 160)); });
      if (e.files) Object.keys(e.files).forEach(function (f) { lines.push("afterwards " + f + " contains:\n" + String(e.files[f]).replace(/\n$/, "")); });
      b.example = lines.join("\n");
    }
    /* edge cases (rules the tests require) */
    var seen = {};
    x.tests.forEach(function (t) {
      if (!t.call || !params) return;
      var a = callArgs(t.call, x.func); if (!a) return;
      var e = t.exp || {};
      a.forEach(function (lit, i) {
        var p = params[i]; if (!p) return;
        var empty = /^\[\s*\]$/.test(lit) ? "an empty list" : /^(''|"")$/.test(lit) ? "empty text ''" : null;
        if (empty && "ret" in e && !seen[p + "e"]) { seen[p + "e"] = 1; b.edges.push("If `" + p + "` is " + empty + ", return `" + py(e.ret) + "`."); }
        if (empty && e.out != null && !("ret" in e) && !seen[p + "o"]) { seen[p + "o"] = 1; b.edges.push("If `" + p + "` is " + empty + ", print " + (e.out ? "`" + short(e.out.replace(/\n/g, " ⏎ "), 60) + "`" : "nothing") + "."); }
      });
      if ("ret" in e && e.ret === null && !seen.none && x.tests.some(function (tt) { return tt.exp && "ret" in tt.exp && tt.exp.ret !== null; })) { seen.none = 1; b.edges.push("When nothing matches, return `None` (not an empty list, not False)."); }
      if ("ret" in e && e.ret === false && !seen.f && x.tests.some(function (tt) { return tt.exp && tt.exp.ret === true; })) { seen.f = 1; b.edges.push("The result is always `True` or `False` (a boolean), never text like 'yes'."); }
    });
    if (x.forbid && x.forbid.length) b.edges.push("Do not use " + x.forbid.map(function (f) { return "`" + f + "()`"; }).join(", ") + " — write that part yourself.");
    return b;
  };
  function G_topic(x) { return x.t; }

  F.gymBrief.html = function (x, o) {
    o = o || {};
    var b = F.gymBrief(x), md = U.md, h = '<div class="gx-brief">';
    function row(k, v) { h += '<div class="gb-r"><div class="gb-k">' + k + '</div><div class="gb-v">' + v + "</div></div>"; }
    if (b.inputs.length) row("What you get", "<ul>" + b.inputs.map(function (p) { return "<li><code>" + esc(p.name) + "</code> — " + (p.raw ? '<span class="md-inline">' + md(p.meaning) + "</span>" : esc(p.meaning)) + (p.ex ? ' <span class="tiny muted">e.g. <code>' + esc(p.ex) + "</code></span>" : "") + "</li>"; }).join("") + "</ul>");
    if (b.exists.length) row("Already exists", b.exists.map(function (s) { return '<div class="md-inline">' + md(s) + "</div>"; }).join(""));
    if (b.produce.length) row("You must", b.produce.map(function (s) { return '<div class="md-inline">' + md(s) + "</div>"; }).join(""));
    if (b.example && x.kind !== "script" && !o.noExample) row("Example", '<pre class="code tiny-code">' + esc(b.example) + "</pre>");
    if (b.edges.length) row("Must also handle", "<ul>" + b.edges.map(function (s) { return '<li class="md-inline">' + md(s) + "</li>"; }).join("") + "</ul>");
    return h + "</div>";
  };
  F.gymBrief.text = function (x) {
    var b = F.gymBrief(x), t = "";
    if (b.inputs.length) t += "What you get:\n" + b.inputs.map(function (p) { return "  - " + p.name + ": " + p.meaning.replace(/`/g, "") + (p.ex ? " (e.g. " + p.ex + ")" : ""); }).join("\n") + "\n";
    if (b.exists.length) t += "Already exists:\n" + b.exists.map(function (s) { return "  - " + s.replace(/[`*]/g, ""); }).join("\n") + "\n";
    if (b.produce.length) t += "You must:\n" + b.produce.map(function (s) { return "  - " + s.replace(/[`*]/g, ""); }).join("\n") + "\n";
    if (b.example && x.kind !== "script") t += "Example:\n" + b.example.split("\n").map(function (l) { return "  " + l; }).join("\n") + "\n";
    if (b.edges.length) t += "Must also handle:\n" + b.edges.map(function (s) { return "  - " + s.replace(/[`*]/g, ""); }).join("\n") + "\n";
    return t;
  };
})();

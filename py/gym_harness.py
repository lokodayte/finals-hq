"""Finals HQ Coding Gym — Python test harness.

Runs inside Pyodide (browser Web Worker) and in normal CPython (tools/gym/build.py
uses the same file to verify every exercise). Grading is behaviour-based: your code
is executed and its results are compared with results recorded from a verified
reference solution. Different correct programs therefore pass.
"""
import ast
import builtins
import codeop
import contextlib
import difflib
import io
import json
import math
import os
import re
import sys
import traceback
import types

USER = "your_code.py"
MOD = "marist_exchange_baseline_code"
ST = {"root": "/tmp/fhq", "baseline": "", "max_steps": 3_000_000, "steps": 0, "trace": True}
STATUS_WORDS = {"Approved", "Pending", "Sold", "Removed", "Disabled"}


class OutputLimit(BaseException):
    pass


class StepLimit(BaseException):
    pass


class _Out(io.StringIO):
    LIMIT = 60_000

    def write(self, s):
        if self.tell() + len(s) > self.LIMIT:
            super().write(s[: max(0, self.LIMIT - self.tell())])
            raise OutputLimit()
        return super().write(s)


def init(root, baseline_src, trace=True):
    ST["root"] = root
    ST["baseline"] = baseline_src
    ST["trace"] = trace
    for d in ("work", "shell"):
        os.makedirs(os.path.join(root, d), exist_ok=True)
    return "ok"


# ---------------------------------------------------------------- helpers
def _reset_dir(path, files):
    os.makedirs(path, exist_ok=True)
    for n in os.listdir(path):
        p = os.path.join(path, n)
        if os.path.isfile(p):
            os.remove(p)
    for name, content in (files or {}).items():
        with open(os.path.join(path, name), "w", encoding="utf-8") as f:
            f.write(content)


def _read_dir(path):
    out = {}
    for n in sorted(os.listdir(path)):
        p = os.path.join(path, n)
        if os.path.isfile(p) and not n.endswith(".py") and not n.startswith("__"):
            try:
                with open(p, encoding="utf-8") as f:
                    out[n] = f.read()
            except Exception:
                out[n] = "(could not read)"
    return out


def _tracer(frame, event, arg):
    if frame.f_code.co_filename not in (USER, "<shell>"):
        return None
    return _local


def _local(frame, event, arg):
    if event == "line":
        ST["steps"] += 1
        if ST["steps"] > ST["max_steps"]:
            raise StepLimit()
    return _local


def _no_input(*a, **k):
    raise RuntimeError("input() is not used in these exercises. Pass values as function arguments instead.")


@contextlib.contextmanager
def _guard(buf):
    old_in = builtins.input
    builtins.input = _no_input
    ST["steps"] = 0
    if ST["trace"]:
        sys.settrace(_tracer)
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            yield
    finally:
        sys.settrace(None)
        builtins.input = old_in


def new_env(env, cwd):
    """Fresh namespace. 'baseline' = the Marist Exchange module is already loaded."""
    sys.modules.pop(MOD, None)
    if env == "baseline":
        mod = types.ModuleType(MOD)
        mod.__file__ = os.path.join(cwd, MOD + ".py")
        old = os.getcwd()
        os.chdir(cwd)
        try:
            exec(compile(ST["baseline"], MOD + ".py", "exec"), mod.__dict__)
        finally:
            os.chdir(old)
        sys.modules[MOD] = mod
        return mod.__dict__
    return {"__name__": "__main__", "__builtins__": builtins}


def _prep_module(cwd, log):
    """Put marist_exchange_baseline_code.py next to the user's code (like the IDLE
    folder), import it once and record calls, so 'from ... import *' works."""
    import importlib
    with open(os.path.join(cwd, MOD + ".py"), "w", encoding="utf-8") as f:
        f.write(ST["baseline"])
    if cwd not in sys.path:
        sys.path.insert(0, cwd)
    sys.modules.pop(MOD, None)
    importlib.invalidate_caches()
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        mod = importlib.import_module(MOD)
    _instrument(mod.__dict__, log)
    return mod


def _merge_classes(ns, originals):
    """'Add a method to Seller': copy new methods onto the existing class so
    subclasses and isinstance() keep working."""
    for name, orig in originals.items():
        new = ns.get(name)
        if isinstance(new, type) and new is not orig:
            for k, v in new.__dict__.items():
                if k in ("__dict__", "__weakref__", "__module__", "__qualname__", "__doc__"):
                    continue
                if callable(v) or isinstance(v, (staticmethod, classmethod, property)):
                    setattr(orig, k, v)
            ns[name] = orig


def _instrument(ns, log):
    """Record calls in the Marist Exchange module (for IDLE-sequence questions)."""
    if "Member" not in ns:
        return

    def wrap(cls, meth, kind):
        f = getattr(cls, meth, None)
        if f is None:
            return

        def w(self, *a, **k):
            before = None
            if kind == "buy":
                it = ns["Member"].find_item(a[0] if a else k.get("itemID"))
                before = it[6] if it else None
            r = f(self, *a, **k)
            log.append({"call": meth, "by": type(self).__name__, "role": getattr(self, "role", None),
                        "args": [str(x) for x in a], "before": before, "n": len(r) if isinstance(r, list) else None})
            return r
        w.__name__ = meth
        setattr(cls, meth, w)

    wrap(ns["Buyer"], "buy_item", "buy")
    for cls, m in (("Administrator", "approve_account"), ("Administrator", "approve_item"),
                   ("Administrator", "remove_account"), ("SuperAdmin", "create_admin"),
                   ("Member", "search_items"), ("Seller", "add_item")):
        wrap(ns[cls], m, "")


def norm(v, depth=0):
    if depth > 6:
        return repr(v)
    if v is None or isinstance(v, (bool, int, str)):
        return v
    if isinstance(v, float):
        if math.isnan(v) or math.isinf(v):
            return repr(v)
        return v
    if isinstance(v, (list, tuple)):
        return [norm(x, depth + 1) for x in v]
    if isinstance(v, (set, frozenset)):
        return sorted((norm(x, depth + 1) for x in v), key=repr)
    if isinstance(v, dict):
        return {str(k): norm(x, depth + 1) for k, x in v.items()}
    return {"__obj__": type(v).__name__}


def same(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return math.isclose(a, b, rel_tol=1e-6, abs_tol=1e-6)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)
    return a == b


def show(v):
    if isinstance(v, dict) and "__obj__" in v and len(v) == 1:
        return "<" + v["__obj__"] + " object>"
    s = repr(v)
    return s if len(s) < 400 else s[:400] + " …"


def norm_out(s):
    lines = [ln.rstrip() for ln in (s or "").replace("\r", "").split("\n")]
    while lines and lines[-1] == "":
        lines.pop()
    return "\n".join(lines)


def file_lines(s):
    return [ln.rstrip() for ln in (s or "").replace("\r", "").rstrip("\n").split("\n")] if s else []


# ------------------------------------------------------------- explanations
def explain(e, src, ns=None):
    """Return dict(type, line, msg, simple, tip, tag) for an exception."""
    et = type(e).__name__
    msg = str(e)
    line = None
    if isinstance(e, SyntaxError) and (e.filename in (USER, "<shell>") or e.filename is None):
        line = e.lineno
    else:
        for fr in traceback.extract_tb(e.__traceback__):
            if fr.filename in (USER, "<shell>"):
                line = fr.lineno
    code_line = ""
    lines = (src or "").split("\n")
    if line and 0 < line <= len(lines):
        code_line = lines[line - 1].strip()
    simple, tip, tag = _explain(et, msg, e, src, ns, code_line)
    if isinstance(e, StepLimit):
        et, msg = "Stopped", "ran too long"
    if isinstance(e, OutputLimit):
        et, msg = "Stopped", "too much output"
    return {"type": et, "line": line, "msg": msg, "simple": simple, "tip": tip, "tag": tag, "code": code_line}


def _names_in(src):
    try:
        t = ast.parse(src)
    except Exception:
        return set()
    out = set()
    for n in ast.walk(t):
        if isinstance(n, ast.Name):
            out.add(n.id)
        elif isinstance(n, (ast.FunctionDef, ast.ClassDef)):
            out.add(n.name)
        elif isinstance(n, ast.arg):
            out.add(n.arg)
        elif isinstance(n, ast.Attribute) and isinstance(n.value, ast.Name) and n.value.id == "self":
            out.add("self." + n.attr)
    return out


def _explain(et, msg, e, src, ns, code_line):
    m = msg
    if isinstance(e, StepLimit):
        return ("Your code ran for too long, so it was stopped. This is usually a loop that never ends.",
                "Check your loop: does a while-condition ever become False? Do you change the counter inside the loop?", "infinite-loop")
    if isinstance(e, OutputLimit):
        return ("Your code printed a huge amount of text, so it was stopped (probably a loop that never ends).",
                "Check the loop that prints.", "infinite-loop")
    if isinstance(e, SystemExit):
        return ("Login failed, so the program stopped. Member.__init__ prints 'Login failed' and calls sys.exit().",
                "The member ID must exist, the password must be right, and the account status must be 'approved' (approve it first). The role must match the class too.", "login")
    if et == "IndentationError" or et == "TabError":
        if "expected an indented block" in m:
            return ("The line after a colon (:) must be indented.", "Put 4 spaces in front of the lines inside the if / for / def.", "indent")
        if "unexpected indent" in m:
            return ("This line has more spaces in front than it should.", "Line it up with the lines above it.", "indent")
        if "unindent" in m:
            return ("The spaces in front of this line don't match any block above.", "Use exactly 4 spaces per level.", "indent")
        return ("The indentation (spaces at the start of lines) is wrong.", "Use 4 spaces for each level.", "indent")
    if et == "SyntaxError":
        if "expected ':'" in m:
            return ("A colon (:) is missing at the end of this line.", "Lines that start with if, elif, else, for, while, def and class end with :", "colon")
        if "Maybe you meant '=='" in m or ("cannot assign to" in m and ("comparison" in m or "expression" in m)) or re.match(r"^\s*(if|elif|while)\b[^=]*[^=!<>]=[^=]", code_line or ""):
            return ("You used = inside a condition. One = stores a value; == compares.", "Write if x == y: to compare.", "eq-assign")
        if "invalid character" in m and any(c in code_line for c in "“”‘’"):
            return ("This line has curly quotes (“ ” or ‘ ’). Python only understands straight quotes.", 'Retype them as " or \'.', "syntax")
        if "unterminated string" in m or "EOL while scanning" in m:
            return ("A string is missing its closing quote.", "Every \" or ' needs a matching one on the same line.", "syntax")
        if "was never closed" in m or "unmatched" in m or "does not match opening" in m:
            return ("A bracket ( [ { is not closed, or there is an extra one.", "Count the opening and closing brackets on this line (and the line before).", "brackets")
        if "'return' outside function" in m:
            return ("return can only be used inside a function.", "Indent this line so it is inside the def.", "indent")
        if "cannot assign to function call" in m:
            return ("You can't put a function call on the left of =.", "The name you store into goes on the left: x = float(y).", "syntax")
        if "expected 'except' or 'finally'" in m:
            return ("A try: block needs an except: block.", "Add except ...: after the try block.", "syntax")
        if "Perhaps you forgot a comma" in m:
            return ("Python expected a comma between two values here.", "Check lists and function calls: values are separated by commas.", "syntax")
        first = re.match(r"^\s*([A-Za-z_]+)\b", code_line or "")
        if first:
            kw = difflib.get_close_matches(first.group(1), ["return", "print", "while", "for", "if", "elif", "else", "def", "class", "import", "from", "with", "True", "False", "None", "and", "not", "pass", "break", "continue"], n=1, cutoff=0.75)
            low = first.group(1).lower()
            if low != first.group(1) and low in ("return", "print", "while", "for", "if", "elif", "else", "def", "class", "import", "from", "with", "and", "not", "pass", "break", "continue"):
                kw = [low]
            if kw and kw[0] != first.group(1):
                return (f"'{first.group(1)}' is not a Python word. Did you mean {kw[0]}?", f"Check the spelling of {kw[0]} (Python words are case-sensitive).", "name")
        return ("Python can't read this line (syntax error).", "Look for a missing colon, quote, bracket or comma on this line or the line just before it.", "syntax")
    if et == "UnboundLocalError" or (et == "NameError" and "cannot access local variable" in m):
        nm = re.findall(r"'(\w+)'", m)
        n = nm[0] if nm else "the variable"
        start = "[]" if re.search(re.escape(n) + r"\.append\(", src or "") else "0"
        return (f"You use {n} before giving it a first value inside this function.",
                f"Create it before the loop, for example {n} = {start}. (If {n} is a global list, don't assign to it with = inside the function.)", "no-init")
    if et == "NameError":
        nm = re.findall(r"name '(\w+)' is not defined", m)
        n = nm[0] if nm else "?"
        known = _names_in(src) | set((ns or {}).keys())
        if re.match(r"^\s*" + re.escape(n) + r"\s*==", code_line or ""):
            return (f"This line compares {n} with == instead of storing a value in it.",
                    f"Use one = to store: {n} = ...", "eq-assign")
        if n == "self" and re.search(r"\w\(\s*self\s*,", code_line or "") and not re.match(r"\s*def ", code_line or ""):
            return ("You passed self yourself when calling. Python fills in self automatically.",
                    "Remove self from the call: Book('Dune', 412).", "args")
        if n == "self":
            return ("self is not defined here. self only exists inside a method whose first parameter is self.",
                    "Check that this code is inside the class and the method starts with def name(self, ...):", "self")
        in_method = re.search(r"def \w+\(\s*self", src or "")
        if "self." + n in known or (in_method and n in ("memberID", "name", "email", "password", "role", "status")):
            return (f"{n} is an attribute of the object, not a normal variable.", f"Write self.{n} inside the method.", "self")
        close = difflib.get_close_matches(n, [k for k in known if k != n and not k.startswith("self.") and not k.startswith("__")], n=1, cutoff=0.7)
        if close:
            return (f"There is no variable called {n}.", f"Did you mean {close[0]}? Python is case-sensitive.", "name")
        if n in ("true", "false", "none"):
            return (f"{n} should start with a capital letter.", "Write True, False or None.", "name")
        return (f"You use the name {n}, but it was never created.", "Create it first (or check the spelling). Strings need quotes: 'approved'.", "name")
    if et == "TypeError":
        if re.search(r"can only concatenate str|unsupported operand type\(s\) for [-+*/]=?: '(int|float)' and 'str'|unsupported operand type\(s\) for [-+*/]=?: 'str' and '(int|float)'|not supported between instances of '(str)' and '(int|float)'|not supported between instances of '(int|float)' and 'str'", m):
            return ("You are mixing text (str) and numbers. In these lists numbers like prices are stored as text.",
                    "Convert first: float(row[3]). To build text, use str(number).", "type-convert")
        if re.search(r"takes (0|1) positional arguments? but (1|2) (was|were) given", m) and code_line:
            return ("A method is missing self as its first parameter (Python passes the object automatically).",
                    "Write def method_name(self, ...):", "self")
        if "missing" in m and "required positional argument" in m:
            return ("A function or method was called with too few values.", "Check its parameters (see the Reference panel) and pass every one, in order.", "args")
        if re.search(r"takes \d+ positional arguments? but \d+ (was|were) given", m):
            return ("A function or method got more values than it accepts.", "Check how many parameters it has. Methods: don't pass self yourself.", "args")
        if "'NoneType' object is not subscriptable" in m or "'NoneType' object is not iterable" in m:
            return ("You used [ ] or a loop on None. Usually a search found nothing (find_member/find_item return None), or a function forgot to return.",
                    "Check for None first: if row is None: ...", "none")
        if "object is not callable" in m:
            return ("You put ( ) after something that is not a function.", "Use [ ] to get an item from a list: row[0], not row(0).", "call")
        if "list indices must be integers" in m:
            return ("A list position must be a whole number, but you used something else (often a whole row or a string).",
                    "With for row in Items: use row[6]. With for i in range(len(Items)): use Items[i][6].", "index")
        if "is not iterable" in m:
            return ("A for loop needs a list (or range), not a single number.", "Did you mean for i in range(n): ?", "loop")
        if "has no len()" in m:
            return ("len() works on lists and strings, not numbers.", "Check what you pass to len().", "loop")
        if "write() argument must be str" in m:
            return ("file.write() accepts one string only.", "Join a row first: ','.join(row) + '\\n'.", "file-write")
        if "'NoneType' object" in m and ("subscriptable" in m or "item assignment" in m):
            return ("This value is None, so you can't use [ ] on it. A search (like find_member/find_item) found nothing.",
                    "Check first: if row is None: return ... before using row[...].", "none")
        if "does not support item assignment" in m:
            return ("You tried to change one character of a string (or a tuple). That isn't allowed.", "Build a new value, or change the list item instead.", "index")
        if "unhashable type" in m:
            return ("A list can't be used as a dictionary key or set member.", "Use a string or number as the key.", "type")
        if "argument must be" in m and "not" in m:
            return ("A value has the wrong type for this function.", "Check what type the function expects (str, int, float, list).", "type")
        return ("A value has the wrong type for this operation.", "Print the values to see their types, e.g. print(type(x)).", "type")
    if et == "IndexError":
        return ("You used an index (position) that doesn't exist.", "Indexes start at 0; the last one is len(row) - 1. Check the row table in the Reference panel.", "index")
    if et == "KeyError":
        return (f"The key {m} is not in the dictionary.", "Check the spelling, or check with if key in d: first.", "key")
    if et == "AttributeError":
        if "'NoneType' object has no attribute" in m:
            return ("You used a dot (.) on None. Often a function forgot to return, or a search found nothing.", "Check for None before using it.", "none")
        if "'list' object has no attribute 'split'" in m or "'list' object has no attribute 'strip'" in m:
            return ("split()/strip() work on one string, not on a list.", "Use them on a line inside the loop: line.strip().split(',').", "file-parse")
        if "'str' object has no attribute 'append'" in m:
            return ("append() is a list method, but this is a string.", "Make it a list first: result = [].", "list")
        mm = re.findall(r"'(\w+)' object has no attribute '(\w+)'", m)
        if mm:
            cls, at = mm[0]
            if cls in ("int", "float", "str", "list", "dict", "module"):
                return (f"A {cls} has no .{at}.", "Check the spelling, and what type this value really is.", "attr")
            owners = [k for k, v in (ns or {}).items() if isinstance(v, type) and at in v.__dict__ and k != cls]
            if owners:
                return (f"A {cls} object can't call {at}(). That method belongs to {owners[0]}.",
                        f"Log in as a {owners[0]} (or a class that inherits from it) to use {at}().", "attr")
            return (f"The {cls} object has no attribute {at}.", f"Did you set self.{at} in __init__? Check the spelling (also on the Reference panel).", "self")
        if "module" in m:
            return ("That module has no such function.", "Check the spelling: hashlib.sha256(text.encode()).hexdigest().", "attr")
        return ("This object doesn't have that attribute or method.", "Check the spelling.", "attr")
    if et == "ZeroDivisionError":
        return ("You divided by zero. This happens when no items match, so the count is 0.", "Before dividing, check: if count == 0: return 0 (or what the task asks).", "zero-div")
    if et == "ValueError":
        if "could not convert string to float" in m:
            bad = re.findall(r"float: '(.*)'$", m)
            if bad and re.fullmatch(r"[A-Za-z_ ]+", bad[0]):
                return (f"float() got the word '{bad[0]}'. That looks like a header line or the wrong column.",
                        "Skip the header first (f.readline() before the loop), and check the column index.", "header")
            return ("float() got text that is not a number.", "Check you convert the number column, and strip() spaces/newlines first.", "type-convert")
        if "invalid literal for int()" in m:
            return ("int() got text that is not a whole number (for example '3.5' or 'abc').", "Use float() for decimals, and check you used the right column.", "type-convert")
        if "not enough values to unpack" in m or "too many values to unpack" in m:
            return ("The number of variables on the left doesn't match the number of values.", "Count the columns in the row.", "unpack")
        return ("A value is not valid for this operation.", "Print the value to see what it really is.", "value")
    if et == "FileNotFoundError":
        return ("That file does not exist (yet).", "Check the file name exactly (capital letters matter). Use the name from the task.", "file-missing")
    if et == "UnsupportedOperation":
        return ("You opened the file in the wrong mode for what you do with it.", "'r' = read, 'w' = write (replaces the file), 'a' = add to the end.", "file-mode")
    if et == "RecursionError":
        return ("A function keeps calling itself and never stops.", "Check that you didn't call the function inside itself by mistake.", "recursion")
    if et == "RuntimeError" and "input()" in m:
        return ("input() can't be used here.", "Use the function's parameters instead.", "input")
    return ("Python stopped with an error.", "Read the message and look at the line shown.", "other")


# --------------------------------------------------------------- detectors
def _funcs(tree):
    return [n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)]


def _contains_return(nodes):
    return any(isinstance(n, ast.Return) for n in nodes)


def detect(src, ex, failed, rets_none_expected_value, printed_expected):
    """Static checks that explain common logic mistakes. Only used when a test failed."""
    out = []
    try:
        tree = ast.parse(src)
    except Exception:
        return out
    fname = ex.get("func")
    defs = {n.name: n for n in _funcs(tree)}
    classes = {n.name: n for n in ast.walk(tree) if isinstance(n, ast.ClassDef)}
    if fname and fname not in defs and fname not in classes:
        close = difflib.get_close_matches(fname, list(defs) + list(classes), n=1, cutoff=0.6)
        out.append({"tag": "name", "line": None,
                    "msg": f"Your code must define {fname} (spelled exactly like that)." + (f" You wrote {close[0]}." if close else "")})
    for fn in defs.values():
        # return inside loop
        for loop in [n for n in ast.walk(fn) if isinstance(n, (ast.For, ast.While))]:
            flag = None
            for st in loop.body:
                if isinstance(st, ast.Return):
                    flag = st
                elif isinstance(st, ast.If) and _contains_return(st.body) and st.orelse and _contains_return(st.orelse):
                    flag = st
            if flag is not None:
                out.append({"tag": "return-in-loop", "line": flag.lineno,
                            "msg": "Your return is inside the loop, so the function stops while checking the first item. Move the final return after the loop (one level less indented)."})
                break
        # reset inside loop
        for loop in [n for n in ast.walk(fn) if isinstance(n, (ast.For, ast.While))]:
            aug = {n.target.id for n in ast.walk(loop) if isinstance(n, ast.AugAssign) and isinstance(n.target, ast.Name)}
            aug |= {n.func.value.id for n in ast.walk(loop) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr == "append" and isinstance(n.func.value, ast.Name)}
            for st in loop.body:
                if isinstance(st, ast.Assign) and len(st.targets) == 1 and isinstance(st.targets[0], ast.Name):
                    nm = st.targets[0].id
                    if nm in aug and isinstance(st.value, (ast.Constant, ast.List)):
                        out.append({"tag": "reset-in-loop", "line": st.lineno,
                                    "msg": f"You set {nm} back to its start value inside the loop, so it restarts every time. Create it once, before the loop."})
        # assigning the loop variable
        for loop in [n for n in ast.walk(fn) if isinstance(n, ast.For) and isinstance(n.target, ast.Name)]:
            for st in ast.walk(loop):
                if isinstance(st, ast.Assign) and any(isinstance(t, ast.Name) and t.id == loop.target.id for t in st.targets):
                    out.append({"tag": "loop-var", "line": st.lineno,
                                "msg": f"Changing {loop.target.id} itself doesn't change the list. Change one position instead, e.g. {loop.target.id}[6] = 'approved'."})
                    break
    # self problems
    for cls in classes.values():
        for fn in [n for n in cls.body if isinstance(n, ast.FunctionDef)]:
            static = any(isinstance(d, ast.Name) and d.id == "staticmethod" for d in fn.decorator_list)
            if not static and (not fn.args.args or fn.args.args[0].arg != "self"):
                out.append({"tag": "self", "line": fn.lineno, "msg": f"The method {fn.name} needs self as its first parameter."})
            params = {a.arg for a in fn.args.args}
            if fn.name == "__init__":
                for st in fn.body:
                    if isinstance(st, ast.Assign) and len(st.targets) == 1 and isinstance(st.targets[0], ast.Name) and st.targets[0].id in params:
                        out.append({"tag": "self", "line": st.lineno,
                                    "msg": f"{st.targets[0].id} = ... only makes a local variable. Store it on the object: self.{st.targets[0].id} = {st.targets[0].id}"})
    # or-pattern, status words, roles, range
    for n in ast.walk(tree):
        if isinstance(n, ast.BoolOp) and isinstance(n.op, ast.Or) and any(isinstance(v, ast.Constant) and isinstance(v.value, str) for v in n.values):
            out.append({"tag": "condition", "line": n.lineno, "msg": "x == 'a' or 'b' is always True. Repeat the comparison: x == 'a' or x == 'b'."})
        if isinstance(n, ast.Constant) and isinstance(n.value, str) and n.value in STATUS_WORDS and ex.get("struct") in ("baseline", "review"):
            out.append({"tag": "status-case", "line": n.lineno, "msg": f"Status values are lowercase: '{n.value.lower()}', not '{n.value}'."})
        if isinstance(n, ast.Constant) and n.value == "Admin" and ex.get("struct") == "baseline":
            out.append({"tag": "role", "line": n.lineno, "msg": "In the Marist Exchange code the role is 'Administrator' (the review guide's short name 'Admin' is not used in the code)."})
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "range" and n.args:
            a = n.args
            if len(a) == 1 and isinstance(a[0], ast.BinOp) and isinstance(a[0].op, ast.Sub) and isinstance(a[0].left, ast.Call) and getattr(a[0].left.func, "id", "") == "len":
                out.append({"tag": "range", "line": n.lineno, "msg": "range(len(L) - 1) skips the last item. range(len(L)) already stops at the last index."})
            if len(a) == 2 and isinstance(a[0], ast.Constant) and a[0].value == 1 and isinstance(a[1], ast.Call) and getattr(a[1].func, "id", "") == "len":
                out.append({"tag": "range", "line": n.lineno, "msg": "range(1, len(L)) skips the first item (index 0)."})
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "print" and rets_none_expected_value:
            pass
    has_value_return = any(isinstance(n, ast.Return) and n.value is not None for n in ast.walk(tree))
    if rets_none_expected_value:
        if printed_expected:
            out.append({"tag": "print-return", "line": None, "msg": "You printed the answer, but the task wants it returned. Use return instead of print."})
        elif not has_value_return:
            out.append({"tag": "no-return", "line": None, "msg": "Your function never returns a value, so the result is None. Add return ... at the end."})
        else:
            out.append({"tag": "no-return", "line": None, "msg": "Your function returned None for this test. Some path through the function has no return (for example after the loop)."})
    # exercise-specific rules
    if failed:
        for ln in src.split("\n"):
            if ".split(" in ln and "strip" not in ln and re.search(r"\bline\w*\.split\(", ln) and not re.search(r"\bline\w*\s*=\s*line\w*\.r?strip", src):
                out.append({"tag": "strip", "line": None, "msg": "Each line from a file ends with '\\n'. Use line.strip().split(',') so the last value doesn't keep it."})
                break
    for r in ex.get("rules") or []:
        hit = re.search(r["re"], src) if "re" in r else None
        miss = ("nre" in r) and not re.search(r["nre"], src)
        if (("re" in r and hit) or miss):
            out.append({"tag": r.get("tag", "rule"), "line": None, "msg": r["msg"]})
    seen, res = set(), []
    for f in out:
        if f["msg"] not in seen:
            seen.add(f["msg"])
            res.append(f)
    return res


def _forbidden(src, names):
    if not names:
        return None
    try:
        tree = ast.parse(src)
    except Exception:
        return None
    for n in ast.walk(tree):
        if isinstance(n, ast.Call):
            f = n.func
            nm = f.id if isinstance(f, ast.Name) else f.attr if isinstance(f, ast.Attribute) else None
            if nm in names:
                return nm
    return None


# --------------------------------------------------------------- running
def _exec_user(src, ns, buf):
    code = compile(src, USER, "exec")
    with _guard(buf):
        exec(code, ns)


def _do(code, ns, buf):
    with _guard(buf):
        exec(compile(code, "<test>", "exec"), ns)


def _eval(expr, ns, buf):
    with _guard(buf):
        return eval(compile(expr, "<test>", "eval"), ns)


def _bad(e):
    return isinstance(e, (Exception, SystemExit, StepLimit, OutputLimit))


def run_one(src, ex, t, record=False):
    """Run one test in a fresh environment. record=True returns observed values
    (used by the build to record the reference solution's behaviour)."""
    env = ex.get("env") or "plain"
    cwd = os.path.join(ST["root"], "work")
    _reset_dir(cwd, dict(ex.get("files") or {}, **(t.get("files_in") or {})))
    old = os.getcwd()
    os.chdir(cwd)
    obs = {"ret": None, "out": "", "state": [], "files": {}}
    res = {"name": t.get("name", ""), "ok": True, "hidden": bool(t.get("hidden")), "checks": []}
    buf = _Out()
    log = []
    try:
        ns = new_env(env, cwd)
        originals = {k: v for k, v in ns.items() if isinstance(v, type)} if env == "baseline" else {}
        if ex.get("module"):
            ns["_mod"] = _prep_module(cwd, log)
        if ex.get("setup"):
            _do(ex["setup"], ns, buf)
        if t.get("pre"):
            _do(t["pre"], ns, buf)
        ns["_fhq_log"] = log
        ns["_vals"] = lambda: list(ns.values())
        stage = "your code"
        try:
            _exec_user(src, ns, buf)
            if originals:
                _merge_classes(ns, originals)
            stage = "test"
            if t.get("do"):
                _do(t["do"], ns, buf)
            if t.get("call"):
                obs["ret"] = norm(_eval(t["call"], ns, buf))
        except BaseException as e:
            if not _bad(e):
                raise
            if isinstance(e, SystemExit) and ex.get("kind") == "script":
                res["stopped"] = explain(e, src, ns)
            else:
                res["ok"] = False
                res["error"] = explain(e, src if stage == "your code" or _from_user(e) else "", ns)
                if stage == "test" and not _from_user(e) and res["error"]["line"] is None:
                    res["error"]["where"] = "while testing: " + (t.get("call") or t.get("do") or "")
        obs["out"] = buf.getvalue()
        if "error" not in res:
            for expr in t.get("state") or []:
                try:
                    obs["state"].append(norm(_eval(expr, ns, io.StringIO())))
                except BaseException as e:
                    if not _bad(e):
                        raise
                    obs["state"].append({"__error__": type(e).__name__ + ": " + str(e)})
            for fn in t.get("files") or []:
                p = os.path.join(cwd, fn)
                obs["files"][fn] = open(p, encoding="utf-8").read() if os.path.exists(p) else None
            for chk in t.get("ok") or []:
                try:
                    good = bool(_eval(chk[0], ns, io.StringIO()))
                except BaseException as e:
                    if not _bad(e):
                        raise
                    good = False
                res["checks"].append({"ok": good, "msg": chk[1]})
                if not good:
                    res["ok"] = False
    finally:
        os.chdir(old)
    res["out"] = obs["out"][-4000:]
    if record:
        return obs, res
    return obs, res


def _from_user(e):
    return any(fr.filename == USER for fr in traceback.extract_tb(e.__traceback__))


def compare(t, obs, res):
    """Compare observed behaviour with the recorded expectation t['exp']."""
    if "error" in res:
        return res
    exp = t.get("exp") or {}
    fails = []
    if t.get("call") and t.get("ret", True):
        if not same(obs["ret"], exp.get("ret")):
            fails.append({"what": "Returned value", "expected": show(exp.get("ret")), "got": show(obs["ret"])})
    if t.get("out") == "exact":
        if norm_out(obs["out"]) != norm_out(exp.get("out")):
            fails.append({"what": "Printed output", "expected": norm_out(exp.get("out")) or "(nothing)", "got": norm_out(obs["out"]) or "(nothing)", "block": True})
    if t.get("out") == "lines":
        def nb(x):
            return [ln.rstrip() for ln in (x or "").replace("\r", "").split("\n") if ln.strip()]
        if nb(obs["out"]) != nb(exp.get("out")):
            fails.append({"what": "Printed lines", "expected": "\n".join(nb(exp.get("out"))) or "(nothing)", "got": "\n".join(nb(obs["out"])) or "(nothing)", "block": True})
    low = obs["out"].lower()
    for s in t.get("has") or []:
        if s.lower() not in low:
            fails.append({"what": "Printed output", "expected": f"should include {s!r}", "got": norm_out(obs["out"])[-600:] or "(nothing printed)", "block": True})
            break
    for s in t.get("hasnt") or []:
        if s.lower() in low:
            fails.append({"what": "Printed output", "expected": f"should NOT include {s!r}", "got": norm_out(obs["out"])[-600:], "block": True})
            break
    for i, expr in enumerate(t.get("state") or []):
        got = obs["state"][i]
        want = (exp.get("state") or [None] * (i + 1))[i]
        if not same(got, want):
            label = (t.get("labels") or {}).get(expr, expr)
            fails.append({"what": label, "expected": show(want), "got": show(got) if not (isinstance(got, dict) and "__error__" in got) else got["__error__"]})
    for fn in t.get("files") or []:
        want, got = (exp.get("files") or {}).get(fn), obs["files"].get(fn)
        if got is None and want is not None:
            fails.append({"what": f"File {fn}", "expected": want, "got": "(file was not created)", "block": True})
        elif file_lines(got) != file_lines(want) or (want and want.endswith("\n") and got and not got.endswith("\n") and t.get("strict_nl")):
            fails.append({"what": f"File {fn}", "expected": want or "(empty)", "got": got or "(empty)", "block": True, "file": fn})
    for c in res["checks"]:
        if not c["ok"]:
            fails.append({"what": "Check", "expected": c["msg"], "got": "not true"})
    if fails:
        res["ok"] = False
        res["fails"] = fails
    return res


def run_tests(payload):
    """payload: {code, ex, which: 'visible'|'all'} -> JSON string"""
    if isinstance(payload, str):
        payload = json.loads(payload)
    src = payload["code"]
    ex = payload["ex"]
    which = payload.get("which", "all")
    progress = payload.get("progress")
    out = {"results": [], "feedback": [], "tags": []}
    try:
        compile(src, USER, "exec")
    except SyntaxError as e:
        info = explain(e, src)
        out["error"] = info
        out["tags"].append(info["tag"])
        out["passed"] = 0
        out["total"] = len([t for t in ex["tests"] if which == "all" or not t.get("hidden")])
        return json.dumps(out)
    bad = _forbidden(src, ex.get("forbid"))
    if bad:
        out["error"] = {"type": "Rule", "line": None, "msg": "", "simple": f"This exercise asks you to write that logic yourself, so you can't call {bad}() here.", "tip": "Use a loop and if-statements instead.", "tag": "rule"}
        out["tags"].append("rule")
        out["passed"] = 0
        out["total"] = len(ex["tests"])
        return json.dumps(out)
    tests = [t for t in ex["tests"] if which == "all" or not t.get("hidden")]
    any_none_vs_value = False
    printed_expected = False
    for i, t in enumerate(tests):
        if progress:
            progress(i)
        obs, res = run_one(src, ex, t)
        res = compare(t, obs, res)
        if not res["ok"] and "error" not in res and t.get("call") and t.get("ret", True):
            want = (t.get("exp") or {}).get("ret")
            if obs["ret"] is None and want is not None:
                any_none_vs_value = True
                if show(want).strip("'\"") in obs["out"] or str(want) in obs["out"]:
                    printed_expected = True
        if not res["ok"] and "fails" in res:
            for f in res["fails"]:
                if f.get("file"):
                    w, g = file_lines((t.get("exp") or {}).get("files", {}).get(f["file"])), file_lines(obs["files"].get(f["file"]))
                    if len(g) < len(w) and "".join(g).replace(" ", "") == "".join(w).replace(" ", ""):
                        out["feedback"].append({"tag": "newline", "line": None, "msg": "Your lines are stuck together. Add '\\n' at the end of each line you write."})
                if isinstance(f.get("got"), str) and "\\n" in f["got"] and "\\n" not in str(f.get("expected")):
                    out["feedback"].append({"tag": "strip", "line": None, "msg": "Your values still contain '\\n'. Use line.strip() before split(',')."})
        out["results"].append(res)
    passed = sum(1 for r in out["results"] if r["ok"])
    out["passed"] = passed
    out["total"] = len(out["results"])
    errs = [r["error"] for r in out["results"] if "error" in r]
    if errs:
        out["error"] = errs[0]
        out["tags"].append(errs[0]["tag"])
    if passed < out["total"]:
        fb = detect(src, ex, True, any_none_vs_value, printed_expected)
        out["feedback"] = (out["feedback"] + fb)
        if not out["feedback"] and not errs:
            out["feedback"].append({"tag": "logic", "line": None, "msg": "Look at the first failed test: compare Expected with Your result, then follow your code by hand with that data."})
    seen, fb2 = set(), []
    for f in out["feedback"]:
        if f["msg"] not in seen:
            seen.add(f["msg"])
            fb2.append(f)
    out["feedback"] = fb2[:3]
    out["tags"] += [f["tag"] for f in out["feedback"]]
    return json.dumps(out)


def run_program(payload):
    """'Run Code': execute the program once (like pressing F5) and show its output."""
    if isinstance(payload, str):
        payload = json.loads(payload)
    src = payload["code"]
    ex = payload.get("ex") or {}
    env = ex.get("env") or "plain"
    cwd = os.path.join(ST["root"], "work")
    first = (ex.get("tests") or [{}])[0] if ex.get("kind") != "script" else {}
    _reset_dir(cwd, dict(ex.get("files") or {}, **(first.get("files_in") or {})))
    old = os.getcwd()
    os.chdir(cwd)
    buf = _Out()
    result = {"out": "", "error": None}
    try:
        ns = new_env(env, cwd)
        originals = {k: v for k, v in ns.items() if isinstance(v, type)} if env == "baseline" else {}
        if ex.get("module"):
            _prep_module(cwd, [])
        try:
            if ex.get("setup"):
                _do(ex["setup"], ns, buf)
            if first.get("pre") and ex.get("kind") != "script":
                _do(first["pre"], ns, buf)
            _exec_user(src, ns, buf)
            if originals:
                _merge_classes(ns, originals)
        except BaseException as e:
            if not _bad(e):
                raise
            result["error"] = explain(e, src, ns)
        result["out"] = buf.getvalue()
        result["files"] = _read_dir(cwd)
        if env == "baseline" and "Members" in ns:
            result["members"] = norm(ns["Members"])
            result["items"] = norm(ns["Items"])
    finally:
        os.chdir(old)
    return json.dumps(result)


# --------------------------------------------------------------- IDLE shell
SH = {"ns": None, "buf": "", "log": []}


def shell_reset(files):
    if isinstance(files, str):
        files = json.loads(files)
    cwd = os.path.join(ST["root"], "shell")
    _reset_dir(cwd, files)
    with open(os.path.join(cwd, MOD + ".py"), "w", encoding="utf-8") as f:
        f.write(ST["baseline"])
    sys.modules.pop(MOD, None)
    SH["ns"] = {"__name__": "__main__", "__builtins__": builtins}
    SH["buf"] = ""
    return "ok"


def shell_push(line):
    """Feed one line like the IDLE prompt. Returns JSON {more, out, error}."""
    cwd = os.path.join(ST["root"], "shell")
    src = SH["buf"] + line if not SH["buf"] else SH["buf"] + "\n" + line
    try:
        code = codeop.compile_command(src, "<shell>", "single")
    except (SyntaxError, OverflowError, ValueError) as e:
        SH["buf"] = ""
        return json.dumps({"more": False, "out": "", "error": explain(e, src)})
    if code is None:
        SH["buf"] = src
        return json.dumps({"more": True, "out": "", "error": None})
    SH["buf"] = ""
    old = os.getcwd()
    os.chdir(cwd)
    if cwd not in sys.path:
        sys.path.insert(0, cwd)
    buf = _Out()
    err = None
    try:
        with _guard(buf):
            exec(code, SH["ns"])
    except BaseException as e:
        if not _bad(e):
            raise
        err = explain(e, src, SH["ns"])
        if isinstance(e, SystemExit):
            err["simple"] = "Login failed → the code called sys.exit(), which raises SystemExit. This practice shell keeps your other variables; real IDLE may not, so in an exam answer only log in after the account is approved."
    finally:
        os.chdir(old)
    return json.dumps({"more": False, "out": buf.getvalue(), "error": err})


def shell_state():
    ns = SH["ns"] or {}
    mod = sys.modules.get(MOD)
    src = mod.__dict__ if mod else ns
    st = {"members": norm(src.get("Members")) if "Members" in src else None,
          "items": norm(src.get("Items")) if "Items" in src else None, "objects": [], "files": _read_dir(os.path.join(ST["root"], "shell"))}
    Member = src.get("Member")
    for k, v in ns.items():
        if k.startswith("_"):
            continue
        if Member is not None and isinstance(v, Member):
            st["objects"].append({"name": k, "cls": type(v).__name__, "memberID": getattr(v, "memberID", ""), "role": getattr(v, "role", ""), "status": getattr(v, "status", "")})
    return json.dumps(st)

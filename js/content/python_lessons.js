/* CMPT 120L — Intro to Programming (Python). "prof" = from Dr. Norton's Final Examination Review (ITP F26.1)
   or the baseline Marist Exchange code; "supp" = supplementary explanation. */
window.FHQ = window.FHQ || {};

FHQ.progScope = {
  languageNote: "Confirmed: the final is in Python 3 (IDLE), matching the syllabus, final review, labs and Marist Exchange.",
  confirmed: [
    "§1 Hashing: hashlib.sha256(...).hexdigest(), salting, validate_login, register_account (dictionary of username → hash)",
    "§2 OOP: classes, __init__, self, attributes, methods, inheritance with super().__init__, class attributes (Counter)",
    "§3 Marist Exchange: functions that loop over the Members / Items lists and use the field indexes, find_member / find_item, saving to file",
    "§4 Using the Marist Exchange in IDLE: putting statements in the correct order (import → LoadSystem → create/approve → login → act)",
    "§5 Persistent data: open/read/readlines/write/append, 'r' 'w' 'a' modes, with-blocks, split(',') and strip(), computing from file data"
  ],
  style: [
    "Write a complete function from a description (most of the review guide)",
    "Order IDLE statements so a scenario works",
    "Predict / reason about what code does with the Members and Items lists",
    "The review guide uses a SHORTER Items layout in §3 ([itemID, ownerID, title, price, status]); the real baseline uses 7 fields. Read the layout given in each question!"
  ],
  unknown: [
    "Exam format (paper vs computer, IDLE allowed?), length and allowed resources — your calendar shows the Programming Exam Tue Dec 15, 1:00–2:00 PM",
    "Whether the project explanation/demo is separate from the exam",
    "Project due date: not in any file. Your calendar has 'Programming Project R…' Thu Dec 10, 2:30–3:30 — confirm what that is"
  ],
  weights: "Syllabus: Final exam 25%, Project 10%."
};

FHQ.progTopics = {
  basics: "Python basics", hashing: "Hashing & passwords", oop: "Classes & inheritance", exchange: "Marist Exchange code",
  idle: "Using the Exchange in IDLE", files: "Files & persistent data", regex: "Regex validation", ai: "AI tools & integrity"
};

FHQ.progLessons = [
{
  id: "py-basics", subject: "prog", chapter: "0. Foundations", title: "Variables, types, lists, loops, functions", source: "supp", topics: ["basics"],
  simple: "A program is a list of instructions. Variables hold values, `if` makes decisions, `for` repeats over a collection, and functions package steps under a name so you can reuse them.",
  detailed: "**Types you need:** `int` (3), `float` (2.5), `str` (\"hi\"), `bool` (True/False), `list` ([1, 2]), `dict` ({\"a\": 1}), `None`.\n\n**Lists** are ordered and mutable: `L.append(x)`, `L[0]`, `L[-1]`, `len(L)`, `for x in L:`. A *list of lists* is a table: `Members[0][4]` = role of the first member.\n\n**Loops:** `for r in Members:` visits every row. Use an **accumulator** to compute something: start a variable before the loop (`total = 0`), update it inside, use it after.\n\n**Functions:** `def name(params):` … `return value`. `return` sends a value back to the caller and **ends the function immediately**. `print` only shows text; a function that prints but doesn't return gives back `None`.\n\n**Strings:** `.lower()`, `.strip()`, `.split(',')`, `','.join(list)`, f-strings `f\"{price:.2f}\"`, `in` for substring tests.\n\n**Conversions:** `float(\"25.0\")`, `int(\"3\")`, `str(25.0)`. `float(\"abc\")` raises `ValueError` — catch it with `try/except ValueError`.",
  definitions: [["Accumulator","A variable updated each loop iteration (sum, count, list of matches)."],["Return value","The value a function hands back with return."],["None","Python's 'no value'; returned by functions without a return statement."],["Mutable","Can be changed in place (lists, dicts). Strings are immutable."]],
  formulas: [],
  examples: [{title:"Count + average pattern", body:"```python\ndef average_price(items):\n    total = 0.0\n    count = 0\n    for it in items:\n        total += float(it[3])\n        count += 1\n    if count == 0:\n        return 0.0\n    return total / count\n```"}],
  mistakes: ["`return` inside the loop (stops after the first row).", "Printing instead of returning.", "Forgetting `float()` — everything read from a file is a string.", "Dividing by zero when the list is empty.", "Using `=` (assign) instead of `==` (compare)."],
  strategy: ["Before writing, say the pattern out loud: 'find one', 'count', 'sum', 'collect a list', 'update a row then save'."],
  summary: ["Loop + accumulator is 80% of the exam", "return ≠ print", "File data is text → convert", "Guard against empty lists / None"]
},
{
  id: "py-hashing", subject: "prog", chapter: "1. Hashing", title: "Password hashing, salting & login", source: "prof", topics: ["hashing"],
  simple: "We never store the real password. We store its **hash** — a fixed-length fingerprint. At login we hash what the user typed and compare fingerprints.",
  detailed: "`hashlib.sha256(text.encode('utf-8')).hexdigest()` → a 64-character hex string.\n\n- **Deterministic:** same input → same hash (that's what makes login possible).\n- **One-way:** you can't get the password back from the hash.\n- **Sensitive:** 'secret' and 'Secret' produce totally different hashes.\n- `.encode()` turns the str into bytes; sha256 only accepts bytes.\n\n**Salt:** extra text added before hashing (`password + salt`) so identical passwords don't produce identical stored hashes, and pre-computed tables don't work.\n\n**Login pattern (review §1 Q2):**\n```python\ndef validate_login(username, password, users):\n    if username not in users:\n        return False\n    return users[username] == hash_password(password)\n```\n**Register pattern (§1 Q3):** reject an existing username, otherwise store `users[username] = hash_password(password)`.\n\nIn the Marist Exchange, `Member.__init__` hashes the typed password and looks for a row where `r[0] == memberID and r[3] == hpw`. `change_password` hashes the new password, updates `self.password` **and** the global row `r[3]`, then calls `SaveMembers()`.",
  definitions: [["Hash","Fixed-length, one-way fingerprint of data."],["SHA-256","Hash algorithm producing 256 bits = 64 hex characters."],["Salt","Extra data combined with a password before hashing."],["hexdigest()","Returns the hash as a hex string."]],
  formulas: [{name:"Hash a password", f:"hashlib.sha256(pw.encode('utf-8')).hexdigest()", when:"Storing or checking passwords.", why:"sha256 needs bytes; hexdigest gives a printable string."}],
  examples: [{title:"Review §1 Q1", body:"```python\ndef hash_password_with_salt(password, salt):\n    return hashlib.sha256((password + salt).encode()).hexdigest()\n```"}],
  mistakes: ["Comparing the plain password to the stored hash.", "Forgetting `.encode()` (TypeError).", "`users[username]` when username might be missing → KeyError; check `in` first.", "Storing the plain password in the dictionary."],
  strategy: ["Always: hash what was typed, then compare hash to hash."],
  summary: ["Store hashes, never passwords", "sha256(...encode()).hexdigest() → 64 hex chars", "Salt = add text before hashing", "Login = hash input, compare"]
},
{
  id: "py-oop", subject: "prog", chapter: "2. OOP", title: "Classes, objects, inheritance & super()", source: "prof", topics: ["oop"],
  simple: "A **class** is a blueprint; an **object** is one thing built from it. `__init__` runs when the object is created and stores its data on `self`. A **subclass** reuses its parent's code and adds or changes behaviour.",
  detailed: "```python\nclass Book:\n    def __init__(self, title, author, pages):\n        self.title = title\n        self.author = author\n        self.pages = pages\n    def is_long(self):\n        return self.pages > 300\n```\n- `self` = the specific object the method is working on. `b.is_long()` passes `b` as `self` automatically.\n- **Instance attributes** (`self.title`) belong to one object. **Class attributes** (`Counter.count = 0` defined in the class body) are shared by all objects.\n\n**Inheritance:** `class Teacher(Person):` — Teacher gets all Person methods. In the child's `__init__`, call `super().__init__(name, age)` so the parent sets its attributes, then add `self.subject = subject`.\n\n**Overriding:** a child can define a method with the same name; Python uses the child's version first (it searches child → parent).\n\n**In the Marist Exchange:** `Member` is the base class (login + view/search + change_password). `Buyer`, `Seller`, `Administrator` inherit from `Member`; `SuperAdmin` inherits from `Administrator`, so a SuperAdmin can approve accounts and items too. Each role's `__init__` calls `super().__init__(memberID, password)` (which does the login) then checks `self.role`.\n\n**@staticmethod:** `Member.find_member(id)` has no `self`; it's a utility that lives in the class. Call it on the class: `Member.find_member('M200')`.",
  definitions: [["Class","Blueprint defining attributes and methods."],["Object / instance","A concrete value created from a class."],["self","Reference to the current object inside methods."],["Inheritance","Child class gets the parent's attributes and methods."],["super()","Gives access to the parent class's methods (e.g. its __init__)."],["Override","Child redefines a parent's method."],["Static method","Method that needs no object (no self)."]],
  formulas: [],
  examples: [{title:"Review §2 Q2 — Teacher(Person)", body:"```python\nclass Person:\n    def __init__(self, name, age):\n        self.name = name\n        self.age = age\n\nclass Teacher(Person):\n    def __init__(self, name, age, subject):\n        super().__init__(name, age)\n        self.subject = subject\n    def introduce(self):\n        return f\"I am {self.name} and I teach {self.subject}.\"\n```"},{title:"Review §2 Q4 — counting objects", body:"```python\nclass Counter:\n    count = 0              # class attribute (shared)\n    def __init__(self):\n        Counter.count += 1 # NOT self.count += 1\n```"}],
  mistakes: ["Forgetting `self` as the first parameter.", "Writing `name = name` instead of `self.name = name`.", "Not calling `super().__init__` (child object is missing parent attributes → AttributeError).", "`self.count += 1` for a shared counter (creates an instance attribute instead).", "Calling `Book.is_long()` without an object."],
  strategy: ["Draw the hierarchy: Member → Buyer / Seller / Administrator → SuperAdmin. Ask 'which class defines this method?'"],
  summary: ["class = blueprint; object = instance", "__init__ stores data on self", "Child(Parent) + super().__init__", "SuperAdmin IS-A Administrator IS-A Member"]
},
{
  id: "py-exchange-data", subject: "prog", chapter: "3. Marist Exchange", title: "The data model: Members & Items", source: "prof", topics: ["exchange"],
  simple: "All data lives in two global lists of lists. Each inner list is one row; you read a field by its **index**.",
  detailed: "**Members row** — `[memberID, name, email, hashed_pw, role, status]`\n| index | 0 | 1 | 2 | 3 | 4 | 5 |\n|---|---|---|---|---|---|---|\n| field | memberID | name | email | hashed_pw | role | status |\n\nroles: Buyer, Seller, Administrator, SuperAdmin · status: pending, approved, disabled\n\n**Items row** — `[itemID, name, description, price, imageName, sellerID, status]`\n| index | 0 | 1 | 2 | 3 | 4 | 5 | 6 |\n|---|---|---|---|---|---|---|---|\n| field | itemID | name | description | price | imageName | sellerID | status |\n\nstatus: pending, approved, sold, removed\n\n⚠️ **The final review §3 uses a different 5-field Items layout**: `[itemID, ownerID, title, price, status]` (status at index 4). On the exam, use whatever layout the question gives.\n\n**Key facts**\n- Prices are stored as **strings** (`str(price_val)`), so convert with `float()` before maths.\n- `find_member` / `find_item` return the **actual row list** (not a copy). Changing `r[5] = 'approved'` changes the global list — then call `SaveMembers()` / `SaveItems()` so the change reaches the file.\n- `LoadMembers` uses `Members.clear()` + `Members.extend(temp)` to keep the *same list object*, so other modules that imported `Members` still see the data.\n- Files are plain comma-separated lines; the code **intentionally avoids the csv module**, so a comma inside a name or description breaks the row (wrong number of fields → row skipped on load).",
  definitions: [["Global list","Module-level variable (Members, Items) shared by all functions."],["Row","One inner list = one member or item."],["Field index","Position of a value inside a row."]],
  formulas: [],
  examples: [{title:"Total value of approved items (baseline layout)", body:"```python\ndef total_approved_value():\n    total = 0.0\n    for it in Items:\n        if it[6] == 'approved':\n            total += float(it[3])\n    return total\n```"},{title:"Review §3 layout (status at index 4)", body:"```python\ndef show_pending_items(items):\n    for item in items:\n        if item[4] == 'pending':\n            print(item[0], item[2])\n```"}],
  mistakes: ["Mixing up index 5 (sellerID) and 6 (status) in Items.", "Forgetting to Save after changing a row.", "Comparing price strings numerically.", "Using `.strip()`-less data from a hand-edited CSV: `' approved'` ≠ `'approved'` (your own Items.csv has spaces after commas!)."],
  strategy: ["Write the index table at the top of your exam paper before you start coding."],
  summary: ["Members: 0 id,1 name,2 email,3 hash,4 role,5 status", "Items: 0 id,1 name,2 desc,3 price,4 image,5 seller,6 status", "find_* returns the real row", "Change → Save"]
},
{
  id: "py-exchange-flow", subject: "prog", chapter: "3. Marist Exchange", title: "How the system works end-to-end", source: "prof", topics: ["exchange","idle"],
  simple: "Load data → people request accounts (pending) → an admin approves them → they log in by creating a role object → sellers add items (pending) → admin approves items → buyers see/buy approved items.",
  detailed: "**1. LoadSystem()** reads Members.csv and Items.csv into the lists and prints `System loaded.`\n\n**2. CreateAccount(id, name, email, pw, role)** — only Buyer/Seller; checks unique ID, valid Marist email (`first.last[digits]@marist.edu`), hashes the password, appends `'pending'`, saves, prints `Account request submitted.`\n\n**3. Approval:** an `Administrator` or `SuperAdmin` object calls `approve_account(id)` → status `'approved'`.\n\n**4. Login = constructing an object:** `seller = Seller('M200', 'secret')`. `Member.__init__` hashes the password, finds the matching row, and requires status `'approved'`. On failure it prints `Login failed` and calls **`sys.exit()`** — in IDLE this stops the script. Each subclass then checks the role.\n\n**5. Items:** `seller.add_item(...)` validates unique ID, image name (`name.jpg|jpeg|png|gif`, case-insensitive), numeric price (negative → 0.0), appends with `self.memberID` as seller and `'pending'`. `admin.approve_item(id)` → `'approved'`. `seller.remove_item(id)` only for own, not sold, not already removed → `'removed'`.\n\n**6. Viewing:** `view_items()` and `search_items(word)` show **approved items only**; search is case-insensitive over name and description and returns the list of matching rows.\n\n**7. SuperAdmin.create_admin(...)** creates an already-approved Administrator/SuperAdmin.\n\n**Still to implement for the full test** (not in the baseline): `ShowLandingPage()`, `Buyer.buy_item(itemID)`, `Administrator.remove_account(memberID)` — see the Project workspace.",
  definitions: [["sys.exit()","Stops the program. Used here when login fails."],["Pending","Waiting for admin approval."]],
  formulas: [],
  examples: [{title:"Minimal IDLE session", body:"```python\nfrom marist_exchange import *\nLoadSystem()\nCreateAccount(\"M201\", \"Mary Jones\", \"mary.jones@marist.edu\", \"secret\", \"Buyer\")\nroger = SuperAdmin(\"SA100\", \"secret\")\nroger.approve_account(\"M201\")\nbuyer = Buyer(\"M201\", \"secret\")\nbuyer.view_items()\n```"}],
  mistakes: ["Logging in before the account is approved (Login failed → exit).", "Calling methods on the class instead of an object: `Seller.add_item(...)`.", "Expecting pending items to show in view_items."],
  strategy: ["For any ordering question ask: does it exist? is it approved? is someone logged in with the right role?"],
  summary: ["Load → request → approve → login → act", "Login failure exits", "Only approved items are visible", "Admins approve; SuperAdmin also creates admins"]
},
{
  id: "py-files", subject: "prog", chapter: "4. Files", title: "Reading & writing files (persistent data)", source: "prof", topics: ["files"],
  simple: "Variables vanish when the program ends; files persist. Open a file in a **mode**, read or write lines, and let `with` close it.",
  detailed: "**Modes:** `'r'` read (error if missing), `'w'` write (**erases** the file first / creates it), `'a'` append (adds to the end / creates it).\n\n```python\nwith open('data.txt', 'r') as f:\n    for line in f:\n        line = line.strip()   # remove the trailing \\n\n        parts = line.split(',')\n```\n- `f.read()` → whole file as one string; `f.readlines()` → list of lines (each still ends with `\\n`); iterating `for line in f` reads line by line.\n- `f.write(text)` does **not** add a newline — add `\"\\n\"` yourself.\n- Numbers read from files are strings → `int()` / `float()`.\n- `FileNotFoundError` when opening a missing file in `'r'` mode — catch it with `try/except`.\n\n**Review §5 patterns:** print every line; print only lines containing 'math'; append a student `name,grade`; save a list of members one per line; compute an average from a column of numbers.\n\n**Your lab (Oct 30) bug:** `append_timestamp` used `'w'`, so every call erased the previous timestamps (your example.txt contains only one line). Append mode `'a'` fixes it.",
  definitions: [["Mode","How a file is opened: r, w, a."],["with block","Automatically closes the file, even after errors."],["strip()","Removes whitespace including \\n from both ends."],["split(',')","Breaks a string into a list at each comma."]],
  formulas: [],
  examples: [{title:"Review §5 — average of a numbers file", body:"```python\ndef compute_average(filename):\n    total = 0\n    count = 0\n    with open(filename, 'r') as f:\n        for line in f:\n            line = line.strip()\n            if line != \"\":\n                total += float(line)\n                count += 1\n    if count == 0:\n        return 0\n    return total / count\n```"}],
  mistakes: ["Using 'w' when you meant 'a'.", "Forgetting `\\n` in write.", "Forgetting strip() → last field ends with '\\n'.", "Adding strings: '3' + '4' = '34'."],
  strategy: ["Read → strip → split → convert → use. Write → join → + '\\n'."],
  summary: ["r / w (erase) / a (add)", "with open(...) as f", "strip, split, convert", "write needs \\n"]
},
{
  id: "py-regex", subject: "prog", chapter: "3. Marist Exchange", title: "Regex validation in the project", source: "prof", topics: ["regex"],
  simple: "A regular expression is a pattern. `re.fullmatch(pattern, text)` returns a match only if the WHOLE text fits the pattern.",
  detailed: "**Email:** `^[A-Za-z]+\\.[A-Za-z]+[0-9]*@marist\\.edu$` → letters, a dot, letters, optional digits, then exactly `@marist.edu`. `john.smith@marist.edu` ✓, `jane.doe22@marist.edu` ✓, `john@marist.edu` ✗ (no dot part), `john.smith@gmail.com` ✗.\n\n**Image name:** `^[A-Za-z0-9_-]+\\.(jpg|jpeg|png|gif)$` with `re.IGNORECASE` → `lamp.jpg` ✓, `PHOTO.JPG` ✓, `bottle.JPG` ✓, `badimage.txt` ✗, `my lamp.jpg` ✗ (space).\n\nPieces: `[A-Za-z]` one letter; `+` one or more; `*` zero or more; `\\.` a literal dot; `(a|b)` either; `^`/`$` start/end.",
  definitions: [["re.fullmatch","Match the entire string or return None."],["Character class [..]","Any one of the listed characters."]],
  formulas: [], examples: [], mistakes: ["Forgetting that `.` unescaped means 'any character'.", "Thinking digits are allowed before the dot in the email."],
  strategy: ["Test edge cases by reading the pattern left to right."], summary: ["fullmatch = whole string", "Email: first.last[digits]@marist.edu", "Images: jpg/jpeg/png/gif, any case"]
},
{
  id: "py-debug", subject: "prog", chapter: "5. Exam skills", title: "Tracing, debugging & reading errors", source: "supp", topics: ["basics","exchange"],
  simple: "When code misbehaves, read the error's **last line** (type + message) and the line number, then trace values by hand.",
  detailed: "| Error | Usual cause |\n|---|---|\n| `NameError` | variable/function not defined or misspelled; forgot to import |\n| `TypeError` | wrong types (str + int, calling None, missing argument) |\n| `IndexError` | list index too large (row with fewer fields) |\n| `KeyError` | dictionary key missing |\n| `AttributeError` | object has no such attribute/method (forgot super().__init__ or wrong method name) |\n| `ValueError` | float('abc') |\n| `IndentationError` | inconsistent indentation |\n| `TypeError: 'NoneType' object is not subscriptable` | used `find_item(...)` result without checking for None |\n\n**Tracing:** make a table with one column per variable, step through each line, update values.\n\n**Writing code on paper:** write the function header, write the pattern skeleton (loop / if / return), then fill in field indexes, then handle edge cases (None, empty, wrong status).",
  definitions: [], formulas: [], examples: [],
  mistakes: ["Skipping the None check after find_member / find_item.", "Testing only the happy path."],
  strategy: ["Every function you write: 1 happy-path test + 1 failure test (not found / wrong status)."],
  summary: ["Read the last line of the traceback", "Trace with a table", "Always guard None"]
},
{
  id: "py-ai", subject: "prog", chapter: "5. Exam skills", title: "Using AI tools responsibly in this course", source: "prof", topics: ["ai"],
  simple: "The syllabus emphasizes using AI as a tool while you remain responsible for understanding and explaining every line you submit.",
  detailed: "Your syllabus discusses AI tools and academic integrity. Practical rule for the project: **if you can't explain a line, it isn't ready to submit.** This app gives full reference solutions only behind a 'reveal' button and asks you to explain your code in your own words. Check your syllabus/professor for the exact allowed-use policy for the final project and exam — this app does not know it.",
  definitions: [], formulas: [], examples: [], mistakes: ["Submitting code you can't trace or explain."], strategy: ["After any AI help: re-type, run, trace, and explain it out loud."], summary: ["You own every line you submit"]
}
];

FHQ.pySyntax = [
  {group:"Basics", items:[["Print","print(\"Total:\", total)\nprint(f\"${price:.2f}\")"],["If / elif / else","if x > 0:\n    ...\nelif x == 0:\n    ...\nelse:\n    ..."],["For over list","for r in Members:\n    print(r[0])"],["For with range","for i in range(len(L)):\n    print(i, L[i])"],["While","while n > 0:\n    n -= 1"],["Function","def f(a, b=0):\n    return a + b"]]},
  {group:"Strings", items:[["Clean & split","parts = line.strip().split(\",\")"],["Join","line = \",\".join(row)"],["Case-insensitive search","if word.lower() in text.lower():"],["Convert","float(\"12.5\"); int(\"3\"); str(25.0)"],["f-string","f\"{itemID} | {name} | ${price:.2f}\""]]},
  {group:"Lists & dicts", items:[["List ops","L.append(x); L.remove(x); len(L); x in L"],["Dict ops","d[k] = v; d.get(k); k in d; for k, v in d.items():"],["List of lists","Items[0][6]   # status of first item"]]},
  {group:"Errors", items:[["try/except","try:\n    v = float(price)\nexcept ValueError:\n    v = 0.0"],["Missing file","try:\n    with open(fn) as f: ...\nexcept FileNotFoundError:\n    pass"]]},
  {group:"Files", items:[["Read lines","with open(fn, \"r\") as f:\n    for line in f:\n        line = line.strip()"],["Write (erase)","with open(fn, \"w\") as f:\n    f.write(text + \"\\n\")"],["Append","with open(fn, \"a\") as f:\n    f.write(text + \"\\n\")"]]},
  {group:"Classes", items:[["Class","class Book:\n    def __init__(self, title):\n        self.title = title\n    def show(self):\n        print(self.title)"],["Inheritance","class Teacher(Person):\n    def __init__(self, name, age, subject):\n        super().__init__(name, age)\n        self.subject = subject"],["Class attribute","class Counter:\n    count = 0\n    def __init__(self):\n        Counter.count += 1"],["Static method","@staticmethod\ndef find_member(memberID):\n    ..."]]},
  {group:"Hashing & regex", items:[["SHA-256","import hashlib\nhashlib.sha256(pw.encode(\"utf-8\")).hexdigest()"],["Full match","import re\nre.fullmatch(pattern, text) is not None"]]},
  {group:"Marist Exchange patterns", items:[["Find + guard + update + save","r = Member.find_member(memberID)\nif r is None:\n    print(\"...: member not found.\")\n    return\nr[5] = 'approved'\nSaveMembers()"],["Filter approved items","for it in Items:\n    if it[6] == 'approved':\n        ..."]]}
];

/* Feedback on the student's own finals_review.py (read from the Intro_to_Programming folder). */
FHQ.reviewFeedback = [
  {area:"§3 reset_member_password / approve_item_and_save", issue:"No check that find_member / find_item returned None before indexing the row.", fix:"Add `if r is None: print('... not found'); return` before `r[3] = ...`. A missing ID otherwise crashes with TypeError: 'NoneType' object is not subscriptable.", severity:"high"},
  {area:"§4 IDLE scenarios", issue:"Uses `admin.disable_account(...)` and `buyer.purchase_item(...)`, but the full test calls `remove_account` and `buy_item`.", fix:"Use the method names the test script calls (remove_account, buy_item) — and these must be implemented in your project.", severity:"high"},
  {area:"§4 IDLE scenarios", issue:"LoadSystem() and CreateAccount(...) for the same ID are repeated in several scenarios in one file.", fix:"In one IDLE session, load once. A second CreateAccount with the same ID prints 'memberID already exists.' — fine on the exam if each scenario is separate, but know why.", severity:"low"},
  {area:"lab, oct 30.py append_timestamp", issue:"Opens the file with 'w', so each call erases previous timestamps.", fix:"Use mode 'a'.", severity:"medium"},
  {area:"past_lab.py DisplayProduct", issue:"Concatenates a str with a float (TypeError).", fix:"Use an f-string or str(price).", severity:"medium"},
  {area:"test.py productinfo", issue:"Missing space before 'is' in the printed sentence.", fix:"Check spacing in string concatenation; f-strings avoid this.", severity:"low"},
  {area:"Your Items.csv", issue:"Fields have spaces after commas, so the status reads ' approved' and never equals 'approved'.", fix:"Either save files without spaces (SaveItems does this) or strip each field: [p.strip() for p in line.split(',')].", severity:"medium"}
];

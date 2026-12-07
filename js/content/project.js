/* Marist Exchange project workspace content. Facts come from marist_exchange_baseline_code.py and
   marist_exchange_full_test.py. Due date / rubric were NOT in any file — they are editable and flagged. */
window.FHQ = window.FHQ || {};

FHQ.project = {
  unknowns: [
    "Official due date and submission method (not in the syllabus or files). Your calendar shows 'Programming Project R…' on Thu Dec 10, 2:30–3:30 PM — find out if that is a review, a presentation, or the deadline.",
    "Grading rubric and the exact output wording the professor expects for buy_item / remove_account / ShowLandingPage (the test script only calls them; it doesn't show the expected messages).",
    "Whether you must present / demo / answer questions about the code.",
    "Whether remove_account should DELETE the row or set status 'disabled'. The test section is titled 'ADMIN REMOVES / DISABLES ACCOUNTS' and MEMBER_STATUS includes 'disabled', so disabling is the safer reading — confirm."
  ],
  requirements: [
    {id:"r1", text:"File must be named marist_exchange.py — the test does `from marist_exchange import *`.", src:"test"},
    {id:"r2", text:"Members.csv must contain an approved SuperAdmin SA100 whose password is 'secret' before the test runs (the test logs in as SuperAdmin('SA100','secret')).", src:"test"},
    {id:"r3", text:"Implement ShowLandingPage() (module-level function).", src:"test"},
    {id:"r4", text:"Implement Buyer.buy_item(itemID).", src:"test"},
    {id:"r5", text:"Implement Administrator.remove_account(memberID) (SuperAdmin inherits it).", src:"test"},
    {id:"r6", text:"Keep all baseline behaviour: CreateAccount validation, approvals, add/remove item rules, view/search, change_password, create_admin.", src:"baseline"},
    {id:"r7", text:"Persist every change with SaveMembers() / SaveItems().", src:"baseline"},
    {id:"r8", text:"Data files: plain comma-separated lines, no csv module, 6 fields for Members and 7 for Items.", src:"baseline"},
    {id:"r9", text:"Be able to explain every line (syllabus emphasizes understanding and academic integrity).", src:"syllabus"}
  ],
  defaultTasks: [
    {t:"Copy the baseline into marist_exchange.py and run LoadSystem() in IDLE", est:10},
    {t:"Create a clean Members.csv with only SA100 (password 'secret', SuperAdmin, approved) and an empty Items.csv", est:10},
    {t:"Write ShowLandingPage(): banner + approved items + count", est:25},
    {t:"Write Buyer.buy_item(itemID): not found / not approved / mark sold + save", est:25},
    {t:"Write Administrator.remove_account(memberID): not found / already disabled / disable + save", est:25},
    {t:"Run marist_exchange_full_test.py on fresh data files and compare with the expected output", est:20},
    {t:"Fix differences; re-run on fresh data", est:30},
    {t:"Prepare explanations (Explain-your-code tab) and practise out loud", est:40},
    {t:"Final submission checklist", est:15}
  ],
  knownIssues: [
    {title:"Running the test twice without resetting the CSV files", detail:"The test changes the data (M201's password becomes 'secret2', accounts already exist). On the second run CreateAccount prints 'memberID already exists', approvals print 'member not pending', and Buyer('M201','secret') prints 'Login failed' and sys.exit() stops the script. Reset Members.csv (only SA100) and empty Items.csv before every full run.", severity:"high"},
    {title:"Commas inside names/descriptions", detail:"Save writes ','.join(...) with no quoting. A description like 'Lamp, LED' creates 8 fields; LoadItems skips rows that don't have exactly 7 → the item silently disappears after reload.", severity:"medium"},
    {title:"Spaces in hand-edited CSV", detail:"Your own Items.csv has spaces after commas, so status is ' approved'. Comparisons fail. Don't hand-edit with spaces, or strip each field when loading.", severity:"medium"},
    {title:"sys.exit() on failed login", detail:"In IDLE, a failed login ends the running script (it raises SystemExit). In the shell it may restart. Know this when demoing.", severity:"low"},
    {title:"Prices are strings", detail:"Items store str(price_val). Always float(it[3]) before maths.", severity:"low"}
  ],
  testSections: [
    {s:"LOAD SYSTEM", check:"Prints 'System loaded.'"},
    {s:"SHOW STARTING DATA", check:"Only SA100 is listed; 'No items.'"},
    {s:"TEST VALIDATION HELPER FUNCTIONS", check:"True, True, False, True, True, False"},
    {s:"TEST PASSWORD HASHING", check:"First two hashes identical; secret2 different"},
    {s:"CREATE NEW ACCOUNTS", check:"4 submitted; invalid email; duplicate ID; bad role"},
    {s:"SUPERADMIN LOGIN AND APPROVES ACCOUNTS", check:"4 approved; M999 not found; M200 not pending"},
    {s:"SUPERADMIN CREATES ADMINISTRATORS", check:"A300 + SA300 created; bad email; bad role; duplicate"},
    {s:"ADMINISTRATOR / SELLER LOGINS", check:"No 'Login failed'"},
    {s:"SELLER ADDS ITEMS", check:"I300, I301, I302, I303 (price → 0.0), I306 submitted; duplicate; invalid image; price not a number"},
    {s:"ADMIN APPROVES ITEMS", check:"7 approved; I999 not found; I300 not pending"},
    {s:"SHOW LANDING PAGE", check:"YOUR function: banner + 7 approved items"},
    {s:"SELLER VIEWS AND SEARCHES", check:"lamp → I300; OFFICE → I301; notebook → I302; nothing → No matching items; DESK → I300 + I400 (tablet stand description contains 'desk')"},
    {s:"STATIC FIND METHODS", check:"Rows for M200 / I300, None for the 999 IDs"},
    {s:"SELLER REMOVES ITEMS", check:"I302 removed; already removed; not found; I400 does not belong to this seller"},
    {s:"BUYER PURCHASES ITEMS", check:"YOUR method: I300 purchased; second time not available (sold); I302 not available (removed); I999 not found"},
    {s:"TRY REMOVING A SOLD ITEM", check:"sold items cannot be removed"},
    {s:"CHANGE PASSWORD / LOGIN WITH NEW PASSWORD", check:"Password updated; login with secret2 works"},
    {s:"ADMIN REMOVES / DISABLES ACCOUNTS", check:"YOUR method: M205 disabled; already disabled; M999 not found"},
    {s:"FINAL BUYER SEARCHES / SNAPSHOT", check:"chair → I301; lamp → No matching items (I300 is sold); cable → I401"}
  ],
  submission: [
    "File named marist_exchange.py, runs without errors in IDLE",
    "Full test runs start-to-finish on FRESH data files (no 'Login failed', no traceback)",
    "Output compared section-by-section with the expected output",
    "New methods are inside the correct classes (buy_item in Buyer, remove_account in Administrator)",
    "Docstrings on new functions; consistent message style ('method_name: problem.')",
    "No leftover debug prints / commented-out experiments",
    "Members.csv / Items.csv included or excluded as the professor requires (confirm)",
    "You can explain every line (practise the Explain tab)",
    "Submitted through the official channel before the deadline (confirm where)"
  ],
  explain: [
    {q:"Walk me through what happens when someone runs `buyer = Buyer('M201', 'secret')`.", a:"Buyer.__init__ calls super().__init__ → Member.__init__ hashes 'secret', loops over Members looking for a row with that ID AND that hash. If none, or status isn't 'approved', it prints 'Login failed' and sys.exit(). Otherwise it copies the row fields into self.memberID … self.status. Back in Buyer.__init__ it checks self.role == 'Buyer', otherwise Login failed."},
    {q:"Why are passwords hashed, and how does login work without knowing the password?", a:"Storing only SHA-256 hashes means a leaked file doesn't reveal passwords. Hashing is deterministic, so at login we hash what was typed and compare it with the stored hash."},
    {q:"Why does find_item return the row itself, and why does that matter for buy_item?", a:"It returns a reference to the inner list stored in Items. Setting it[6] = 'sold' changes the global data directly; then SaveItems() writes it to Items.csv."},
    {q:"Explain the order of checks in your buy_item.", a:"First None (otherwise it[6] crashes), then status must be 'approved' (pending, sold and removed items can't be bought), then change status, save, confirm. Guard clauses with return keep the happy path unindented."},
    {q:"Why does a SuperAdmin also have remove_account?", a:"SuperAdmin inherits from Administrator, which inherits from Member, so it gets every Administrator method."},
    {q:"Why does LoadMembers use clear() + extend() instead of Members = temp?", a:"Assigning a new list would rebind the name inside this module only; code that already holds a reference (e.g. a `from marist_exchange import *` in the test) would keep the old list. clear/extend mutates the same list object."},
    {q:"Why does the second search for 'lamp' at the end print 'No matching items.'?", a:"I300 was purchased (status 'sold'); search_items only looks at approved items."},
    {q:"What happens if a seller adds an item with price -10?", a:"float(-10) works, then price_val < 0 sets it to 0.0; the item is stored with price '0.0'."},
    {q:"What would you improve?", a:"Ideas: use the csv module (commas in text), return instead of sys.exit on failed login, let the buyer ID be recorded on purchase, prevent disabling yourself, unit tests per method."},
    {q:"Why disable instead of deleting an account?", a:"Keeps history (items still reference the sellerID), allows re-enabling, and MEMBER_STATUS already includes 'disabled'. Login already refuses non-approved accounts, so a disabled member can't log in."}
  ],
  hints: {
    landing: ["Module-level function, no self.", "Loop over Items; only it[6] == 'approved'.", "Reuse the float(price) try/except pattern from view_items.", "Count the items you print; handle zero."],
    buy: ["Defined inside class Buyer, first parameter self.", "Look the item up with Member.find_item.", "Three outcomes: not found, not approved, purchased.", "Change it[6] then SaveItems()."],
    remove: ["Defined inside class Administrator so SuperAdmin inherits it.", "Member.find_member → guard None.", "Already disabled? → message.", "Set r[5] = 'disabled'; SaveMembers()."]
  }
};

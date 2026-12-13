/* Official exam reference sheet (verbatim, as provided by the professor) + categorized view + data tables.
   Opening the reference never counts as a hint or assistance. In exam simulations only the official sheet,
   the categorized signatures (same content, regrouped) and the verified data structures are shown — the
   behaviour notes and example values are hidden there. */
(function () {
  var F = FHQ;
  var ORIGINAL = [
    "def hash_password(pw: str) -> str:",
    "",
    "def is_valid_marist_email(email: str) -> bool:",
    "",
    "def is_valid_image_name(filename: str) -> bool:",
    "",
    "ROLES = {'Buyer', 'Seller', 'Administrator', 'SuperAdmin'}",
    "MEMBER_STATUS = {'pending', 'approved', 'disabled'}",
    "ITEM_STATUS = {'pending', 'approved', 'sold', 'removed'}",
    "",
    "Members: list[list] = []",
    "Items: list[list] = []",
    "",
    "def LoadSystem() -> None:",
    "def CreateAccount(memberID: str, name: str, email: str, password: str, role: str) -> None:",
    "def ShowAllMembers() -> None:",
    "def ShowAllItems() -> None:",
    "def SaveMembers() -> None:",
    "def SaveItems() -> None:",
    "def LoadMembers() -> None:",
    "def LoadItems() -> None:",
    "def ShowLandingPage() -> None:",
    "",
    "class Member:",
    "    def __init__(self, memberID: str, password: str) -> None:",
    "    def change_password(self, newPassword: str) -> None:",
    "    def view_items(self) -> None:",
    "    def search_items(self, searchWord: str) -> list[list]:",
    "    @staticmethod",
    "    def find_member(memberID: str) -> list | None:",
    "    @staticmethod",
    "    def find_item(itemID: str) -> list | None:",
    "",
    "class Buyer(Member):",
    "    def __init__(self, memberID: str, password: str) -> None:",
    "    def buy_item(self, itemID: str) -> None:",
    "",
    "class Seller(Member):",
    "    def __init__(self, memberID: str, password: str) -> None:",
    "    def add_item(self, itemID: str, name: str, description: str, price: float, imageName: str) -> None:",
    "    def remove_item(self, itemID: str) -> None:",
    "",
    "class Administrator(Member):",
    "    def __init__(self, memberID: str, password: str) -> None:",
    "    def approve_account(self, memberID: str) -> None:",
    "    def remove_account(self, memberID: str) -> None:",
    "    def approve_item(self, itemID: str) -> None:",
    "",
    "class SuperAdmin(Administrator):",
    "    def __init__(self, memberID: str, password: str) -> None:",
    "    def create_admin(self, memberID: str, name: str, email: str, password: str, role: str) -> None:"
  ].join("\n");

  /* what = behaviour verified by reading the professor's baseline file (kept unmodified at the top of py/marist_exchange_baseline_code.py).
     spec = described only in the professor's specification (not in the baseline file); Finals HQ adds a
     practice version so it can run — its printed messages are Finals HQ's own wording. */
  var SIGS = [
    {cat: "Global variables & allowed values", items: [
      {sig: "ROLES = {'Buyer', 'Seller', 'Administrator', 'SuperAdmin'}", what: "Exact role strings (capitalized). 'Admin' is NOT a role in the code."},
      {sig: "MEMBER_STATUS = {'pending', 'approved', 'disabled'}", what: "Member status at index 5 of a Members row. Always lowercase."},
      {sig: "ITEM_STATUS = {'pending', 'approved', 'sold', 'removed'}", what: "Item status at index 6 of an Items row. Always lowercase."},
      {sig: "Members: list[list] = []", what: "A list of rows; each row is a list of 6 strings. See the Members table."},
      {sig: "Items: list[list] = []", what: "A list of rows; each row is a list of 7 strings. See the Items table."}]},
    {cat: "Utility functions", items: [
      {sig: "def hash_password(pw: str) -> str:", what: "Returns the SHA-256 hex string (64 characters) of pw."},
      {sig: "def is_valid_marist_email(email: str) -> bool:", what: "True for first.last@marist.edu (letters, a dot, letters, optional digits)."},
      {sig: "def is_valid_image_name(filename: str) -> bool:", what: "True for names ending in .jpg, .jpeg, .png or .gif (letters, digits, _ or - before the dot)."}]},
    {cat: "System functions", items: [
      {sig: "def LoadSystem() -> None:", what: "Calls LoadMembers() and LoadItems(), prints 'System loaded.'"},
      {sig: "def CreateAccount(memberID: str, name: str, email: str, password: str, role: str) -> None:", what: "Only 'Buyer' or 'Seller'. Refuses a duplicate ID or a non-Marist email. Adds a 'pending' account (hashed password) and calls SaveMembers()."},
      {sig: "def ShowAllMembers() -> None:", what: "Prints each member (password not shown)."},
      {sig: "def ShowAllItems() -> None:", what: "Prints every item with its status."},
      {sig: "def SaveMembers() -> None:", what: "Writes Members to Members.csv (one comma-separated row per line)."},
      {sig: "def SaveItems() -> None:", what: "Writes Items to Items.csv."},
      {sig: "def LoadMembers() -> None:", what: "Reads Members.csv into Members (rows with exactly 6 values)."},
      {sig: "def LoadItems() -> None:", what: "Reads Items.csv into Items (rows with exactly 7 values)."},
      {sig: "def ShowLandingPage() -> None:", what: "Specification only (not in the baseline file): shows up to 4 random approved items. Finals HQ practice version.", spec: true}]},
    {cat: "Member class", items: [
      {sig: "def __init__(self, memberID: str, password: str) -> None:", what: "This IS the login. Wrong ID/password or status not 'approved' → prints 'Login failed' and calls sys.exit()."},
      {sig: "def change_password(self, newPassword: str) -> None:", what: "Stores hash_password(newPassword) in the row and calls SaveMembers()."},
      {sig: "def view_items(self) -> None:", what: "Prints all approved items."},
      {sig: "def search_items(self, searchWord: str) -> list[list]:", what: "Approved items whose name or description contains the word (any case). Prints them and RETURNS the list of rows."},
      {sig: "@staticmethod def find_member(memberID: str) -> list | None:", what: "Returns the Members row, or None. Call it as Member.find_member(id)."},
      {sig: "@staticmethod def find_item(itemID: str) -> list | None:", what: "Returns the Items row, or None. Call it as Member.find_item(id)."}]},
    {cat: "Buyer class (inherits Member)", items: [
      {sig: "def __init__(self, memberID: str, password: str) -> None:", what: "Logs in; the role must be 'Buyer'."},
      {sig: "def buy_item(self, itemID: str) -> None:", what: "Specification only (not in the baseline file): an approved item becomes 'sold' and Items is saved. Finals HQ practice version.", spec: true}]},
    {cat: "Seller class (inherits Member)", items: [
      {sig: "def __init__(self, memberID: str, password: str) -> None:", what: "Logs in; the role must be 'Seller'."},
      {sig: "def add_item(self, itemID: str, name: str, description: str, price: float, imageName: str) -> None:", what: "Refuses a duplicate itemID or a bad image name. Stores price as text (str(float)), sellerID = self.memberID, status 'pending'; calls SaveItems()."},
      {sig: "def remove_item(self, itemID: str) -> None:", what: "Only the owner; not if sold or already removed. Sets status 'removed' and saves."}]},
    {cat: "Administrator class (inherits Member)", items: [
      {sig: "def __init__(self, memberID: str, password: str) -> None:", what: "Logs in; the role must be 'Administrator' or 'SuperAdmin'."},
      {sig: "def approve_account(self, memberID: str) -> None:", what: "Only a 'pending' member → 'approved'; saves."},
      {sig: "def remove_account(self, memberID: str) -> None:", what: "Specification only (not in the baseline file): sets the member's status to 'disabled' and saves. Finals HQ practice version.", spec: true},
      {sig: "def approve_item(self, itemID: str) -> None:", what: "Only a 'pending' item → 'approved'; saves."}]},
    {cat: "SuperAdmin class (inherits Administrator)", items: [
      {sig: "def __init__(self, memberID: str, password: str) -> None:", what: "Logs in; the role must be 'SuperAdmin'."},
      {sig: "def create_admin(self, memberID: str, name: str, email: str, password: str, role: str) -> None:", what: "role must be 'Administrator' or 'SuperAdmin'. Creates an account that is already 'approved'; saves."}]}
  ];

  var TABLES = {
    members: {title: "Members row (baseline code)", src: "Verified from the professor's baseline code (comments and SaveMembers).", cols: [
      [0, "memberID", "'M201'", "str"], [1, "name", "'Sam Seller'", "str"], [2, "email", "'sam.seller@marist.edu'", "str"],
      [3, "hashed_pw", "hash_password('sell1') → 64-char text", "str"], [4, "role", "'Seller'", "str (one of ROLES)"], [5, "status", "'approved'", "str (one of MEMBER_STATUS)"]]},
    items: {title: "Items row (baseline code)", src: "Verified from the professor's baseline code (comments, add_item and SaveItems).", cols: [
      [0, "itemID", "'I201'", "str"], [1, "name", "'Desk Lamp'", "str"], [2, "description", "'LED desk lamp'", "str"],
      [3, "price", "'24.99'", "str — text! use float(row[3]) for math; add_item stores str(float(price))"], [4, "imageName", "'lamp.jpg'", "str"],
      [5, "sellerID", "'M201'", "str (a memberID)"], [6, "status", "'approved'", "str (one of ITEM_STATUS)"]]},
    review: {title: "Items row — REVIEW GUIDE (simplified, section 3 only)", src: "From the Final Examination Review, section 3. NOT the baseline structure. Used only by review questions 3.1–3.5.", cols: [
      [0, "itemID", "'I301'", "str"], [1, "ownerID", "'M201'", "str"], [2, "title", "'Desk Lamp'", "str"], [3, "price", "'25.0'", "str in Finals HQ's practice data (review doesn't say)"], [4, "status", "'approved'", "str"]]}
  };

  F.gymRef = {original: ORIGINAL, sigs: SIGS, tables: TABLES};

  var U = F.u;
  function tableHtml(t, exam) {
    return '<div class="ref-tbl"><div class="ref-tt">' + U.esc(t.title) + '</div><table class="tbl small"><thead><tr><th>Index</th><th>Attribute</th>' + (exam ? "" : "<th>Example</th>") + "<th>Type</th></tr></thead><tbody>" +
      t.cols.map(function (c) { return "<tr><td><code>[" + c[0] + "]</code></td><td><code>" + U.esc(c[1]) + "</code></td>" + (exam ? "" : "<td><code>" + U.esc(c[2]) + "</code></td>") + "<td>" + U.esc(exam ? c[3].split(" — ")[0].split(" (")[0].replace(/;.*/, "") : c[3]) + "</td></tr>"; }).join("") +
      "</tbody></table>" + (exam ? "" : '<div class="tiny muted">' + U.esc(t.src) + "</div>") + "</div>";
  }
  /* struct: 'baseline' | 'review' | 'own' — which data tables matter for the current exercise */
  F.gymRef.dataHtml = function (struct, exam) {
    var h = "";
    if (struct === "review") h += '<div class="notice warn small" style="margin:.2rem 0 .5rem">This question uses the review guide\'s <strong>simplified</strong> Items row (5 columns), not the baseline row.</div>' + tableHtml(TABLES.review, exam) + tableHtml(TABLES.members, exam);
    else h += tableHtml(TABLES.members, exam) + tableHtml(TABLES.items, exam) + (exam ? "" : '<details class="more"><summary>Review guide\'s simplified Items row (different!)</summary><div class="more-b">' + tableHtml(TABLES.review, exam) + "</div></details>");
    return h;
  };
  F.gymRef.sigsHtml = function (q, exam) {
    q = (q || "").toLowerCase().trim();
    var out = SIGS.map(function (g) {
      var items = g.items.filter(function (it) { return !q || (g.cat + " " + it.sig + " " + it.what).toLowerCase().indexOf(q) >= 0; });
      if (!items.length) return "";
      return '<div class="ref-cat"><div class="ref-ct">' + U.esc(g.cat) + "</div>" + items.map(function (it) {
        return '<div class="ref-it"><code class="ref-sig">' + F.hl(it.sig) + "</code>" + (exam ? "" : '<div class="tiny ' + (it.spec ? "warn" : "muted") + '">' + U.esc(it.what) + "</div>") + "</div>";
      }).join("") + "</div>";
    }).join("");
    return out || '<p class="small muted">Nothing matches “' + U.esc(q) + "”.</p>";
  };
  F.gymRef.originalHtml = function (q) {
    q = (q || "").toLowerCase().trim();
    var lines = ORIGINAL.split("\n").map(function (l) { var hit = q && l.toLowerCase().indexOf(q) >= 0; return '<span class="' + (hit ? "ref-hit" : "") + '">' + (F.hl(l) || " ") + "</span>"; });
    return '<pre class="code ref-orig"><code>' + lines.join("\n") + "</code></pre>";
  };
})();

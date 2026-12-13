# ----------------------------------------------------------------------------
# HOW TO USE THIS SYSTEM (IDLE)
# ----------------------------------------------------------------------------
# 1. Run or import this file.
# 2. Call LoadSystem() to load data from files.
# 3. Log in using a role class, for example:
#       roger = SuperAdmin('SA100', 'secret')
# 4. Call system functions and methods as needed.

"""
marist_exchange.py
Intro to Programming — Spring 2026

Extended version for the laboratory:
Extending Member, Seller, and Administrator
"""

from __future__ import annotations
import sys
import hashlib
import re


# ----------------------------------------------------------------------------
# Password hashing
# ----------------------------------------------------------------------------
def hash_password(pw: str) -> str:
    """Return a hexadecimal SHA-256 hash of the given password string."""
    pw = str(pw)
    return hashlib.sha256(pw.encode('utf-8')).hexdigest()

# ----------------------------------------------------------------------------
# Validation functions using RE
# ----------------------------------------------------------------------------

def is_valid_marist_email(email: str) -> bool:
    ME = r"^[A-Za-z]+\.[A-Za-z]+[0-9]*@marist\.edu$"
    return re.fullmatch(ME, email) is not None

def is_valid_image_name(filename: str) -> bool:
    IMAGE_NAME_RE = r"^[A-Za-z0-9_-]+\.(jpg|jpeg|png|gif)$"
    return re.fullmatch(IMAGE_NAME_RE, filename, re.IGNORECASE) is not None

# ----------------------------------------------------------------------------
# Constants 
# ----------------------------------------------------------------------------
ROLES = {'Buyer', 'Seller', 'Administrator', 'SuperAdmin'}
MEMBER_STATUS = {'pending', 'approved', 'disabled'}        
ITEM_STATUS = {'pending', 'approved', 'sold', 'removed'}

# ----------------------------------------------------------------------------
# Global data
# Rows:
#   Members: [ [memberID, name, email, hashed_pw, role, status], ...]
#       role   ∈ ROLES
#       status ∈ MEMBER_STATUS
#   Items:   [ [itemID, name, description, price, imageName, sellerID, status], ...]
#       status ∈ ITEM_STATUS
# ----------------------------------------------------------------------------

Members: list[list] = []
Items: list[list] = []

# ----------------------------------------------------------------------------
# Module entry point
# ----------------------------------------------------------------------------
def LoadSystem() -> None:
    """Module initialization: load persisted data and announce readiness."""
    LoadMembers()
    LoadItems()
    print("System loaded.")

# ----------------------------------------------------------------------------
# Administrative functions
# ----------------------------------------------------------------------------
def CreateAccount(memberID: str, name: str, email: str, password: str, role: str) -> None:
    """Create a pending account request for Buyers or Sellers."""
    # Validate role
    if role not in {'Buyer', 'Seller'}:
        print("CreateAccount: role must be 'Buyer' or 'Seller'.")
        return

    # Unique ID
    if Member.find_member(memberID) is not None:
        print("CreateAccount: memberID already exists.")
        return

    # Validate email
    if is_valid_marist_email(email) == False:
        print("CreateAccount: invalid Marist email.")
        return

    # Hash password and append
    hpw = hash_password(password)
    Members.append([memberID, name, email, hpw, role, 'pending'])
    SaveMembers()
    print("Account request submitted.")
  
# ----------------------------------------------------------------------------
# Convenience printing (optional utilities)
# ----------------------------------------------------------------------------
def ShowAllMembers() -> None:
    """Print a compact snapshot of Members (omit full password hashes)."""
    if len(Members) == 0:
        print("No members.")
        return
    for r in Members:
        print([r[0], r[1], r[2], r[4], r[5]])

def ShowAllItems() -> None:
    """Print a compact snapshot of Items in a readable format."""
    if len(Items) == 0:
        print("No items.")
        return
    for it in Items:
        itemID, name, description, price, imageName, sellerID, status = it
        try:
            price_val = float(price)
        except ValueError:
            price_val = 0.0
        print(f"{itemID} | {name} | ${price_val:.2f} | seller={sellerID} | status={status}")

# ----------------------------------------------------------------------------
# Persistence helpers 
# ----------------------------------------------------------------------------
# NOTE: We *intentionally* avoid the csv module.
# Each row is stored as a single comma-separated line with a trailing newline.

def SaveMembers() -> None:
    """Persist the in-memory `Members` list to 'Members.csv'."""

    with open("Members.csv", "w", encoding="utf-8") as f:
        for r in Members:
            # [memberID, name, email, hashed_pw, role, status]
            line = ",".join([str(r[0]), str(r[1]), str(r[2]), str(r[3]), str(r[4]), str(r[5])])
            f.write(line + "\n")

def SaveItems() -> None:
    """Persist the in-memory `Items` list to 'Items.csv'."""

    with open("Items.csv", "w", encoding="utf-8") as f:
        for it in Items:
            # [itemID, name, description, price, imageName, sellerID, status]
            # Coerce price to string
            line = ",".join([str(it[0]), str(it[1]), str(it[2]), str(it[3]), str(it[4]), str(it[5]), str(it[6])])
            f.write(line + "\n")

def LoadMembers() -> None:
    """Load 'Members.csv' into the in-memory `Members` list."""
    global Members
    try:
        with open("Members.csv", "r", encoding="utf-8") as f:
            lines = f.readlines()
        temp: list[list] = []
        for ln in lines:
            ln = ln.strip()
            if ln == "":
                continue
            parts = ln.split(",")
            if len(parts) != 6:
                continue
            temp.append(parts)
        Members.clear()
        Members.extend(temp) # Preserve the original global list object
    except FileNotFoundError:
        # No members yet; keep current list
        pass
    except OSError:
        print("LoadMembers: I/O error while reading Members.csv")

def LoadItems() -> None:
    """Load 'Items.csv' into the in-memory `Items` list."""
    global Items
    try:
        with open("Items.csv", "r", encoding="utf-8") as f:
            lines = f.readlines()
        temp: list[list] = []
        for ln in lines:
            ln = ln.strip()
            if ln == "":
                continue
            parts = ln.split(",")
            if len(parts) != 7:
                continue
            temp.append(parts)
        Items.clear()
        Items.extend(temp) # Preserve the original global list object
       
    except FileNotFoundError:
        # No items yet; keep current list
        pass
    except OSError:
        print("LoadItems: I/O error while reading Items.csv")

# ----------------------------------------------------------------------------
# Core classes
# ----------------------------------------------------------------------------
class Member:
    """Base class for all roles."""

    def __init__(self, memberID: str, password: str) -> None:
        """Validate credentials and initialize common attributes."""
        hpw = hash_password(password)
        row = None
        for r in Members:
            if r[0] == memberID and r[3] == hpw:
                row = r
                break
        if row is None:
            print("Login failed")
            sys.exit()
        if row[5] != 'approved':
            print("Login failed")
            sys.exit()
        # Load instance attributes
        self.memberID = row[0]
        self.name = row[1]
        self.email = row[2]
        self.password = row[3]   # hashed
        self.role = row[4]
        self.status = row[5]

    def change_password(self, newPassword: str) -> None:
        """Update the member's password (hash before storing)."""
        new_hash = hash_password(newPassword)
        # Update instance
        self.password = new_hash
        # Update global row
        r = Member.find_member(self.memberID)
        if r is None:
            print("change_password: member not found.")
            return
        r[3] = new_hash
        SaveMembers()
        print("Password updated.")

    def change_email(self, newEmail: str) -> None:
        newEmail = newEmail.strip()

        if is_valid_marist_email(newEmail) == False:
            print("Change_email: invalid Marist email.")
            return

        for row in Members:
            if row[2].lower() == newEmail.lower() and row[0] != self.memberID:
                print("change_email: email already in use.")
                return
            
        r = Member.find_member(self.memberID)
        if r is None:
            print("change_email: member not found.")
            return
        r[2] = newEmail1
        self.email = newEmail
        SaveMembers()
        print("Email updated.")
        

    def view_items(self) -> None:
        """Print all approved items in a compact, readable format."""
        found = False
        for it in Items:
            if it[6] == 'approved':
                itemID = it[0]
                name = it[1]
                price = it[3]
                try:
                    price_val = float(price)
                except ValueError:
                    price_val = 0.0
                print(f"{itemID} | {name} | ${price_val:.2f}")
                found = True

        if found == False:
            print("No approved items.")

    def search_items(self, searchWord: str) -> list[list]:
        """Search approved items by name or description."""
        matches: list[list] = []
        searchWord = searchWord.lower()
        searchWord = searchWord.strip()

        for it in Items:
            if it[6] == 'approved':
                name = it[1].lower()
                description = it[2].lower()
                if searchWord in name or searchWord in description:
                    matches.append(it)
                    itemID = it[0]
                    price = it[3]
                    try:
                        price_val = float(price)
                    except ValueError:
                        price_val = 0.0
                    print(f"{itemID} | {it[1]} | ${price_val:.2f}")

        if len(matches) == 0:
            print("No matching items.")

        return matches

    @staticmethod
    def find_member(memberID: str) -> list | None:
        """Return the member row with the given ID or None if not found."""
        for r in Members:
            if r[0] == memberID:
                return r
        return None

    @staticmethod
    def find_item(itemID: str) -> list | None:
        """Return the item row with the given ID or None if not found."""
        for it in Items:
            if it[0] == itemID:
                return it
        return None



class Buyer(Member):
    """Buyer role: can view and purchase approved items."""

    def __init__(self, memberID: str, password: str) -> None:
        """Login as Buyer; exit if role mismatch or login fails."""
        super().__init__(memberID, password)
        if self.role != 'Buyer':
            print("Login failed")
            sys.exit()

class Seller(Member):
    """Seller role: may submit and manage their items."""

    def __init__(self, memberID: str, password: str) -> None:
        """Login as Seller; exit if role mismatch or login fails."""
        super().__init__(memberID, password)
        if self.role != 'Seller':
            print("Login failed")
            sys.exit()

    def add_item(self, itemID: str, name: str, description: str, price: float, imageName: str) -> None:
        """Submit a new item with initial status 'pending'."""
        if Member.find_item(itemID) is not None:
            print("add_item: itemID already exists.")
            return

        if is_valid_image_name(imageName) == False:
            print("add_item: invalid image filename.")
            return

        try:
            price_val = float(price)
        except ValueError:
            print("add_item: price must be a number.")
            return

        if price_val < 0:
            price_val = 0.0

        Items.append([itemID, name, description, str(price_val), imageName, self.memberID, 'pending'])
        SaveItems()
        print(f"Item submitted: {itemID}")

    def remove_item(self, itemID: str) -> None:
        """Mark one of the seller's items as removed."""
        it = Member.find_item(itemID)

        if it is None:
            print("remove_item: item not found.")
            return

        if it[5] != self.memberID:
            print("remove_item: item does not belong to this seller.")
            return

        if it[6] == 'sold':
            print("remove_item: sold items cannot be removed.")
            return

        if it[6] == 'removed':
            print("remove_item: item already removed.")
            return

        it[6] = 'removed'
        SaveItems()
        print(f"Item removed: {itemID}")

class Administrator(Member):
    """Administrator role: may approve items and accounts."""

    def __init__(self, memberID: str, password: str) -> None:
        """Login as Administrator; exit if role mismatch or login fails."""
        super().__init__(memberID, password)
        if self.role != 'Administrator' and self.role != 'SuperAdmin':
            print("Login failed")
            sys.exit()

    def approve_account(self, memberID: str) -> None:
        """Approve a pending account by setting its status to 'approved'."""
        r = Member.find_member(memberID)
        if r is None:
            print("approve_account: member not found.")
            return
        if r[5] != 'pending':
            print("approve_account: member not pending.")
            return
        r[5] = 'approved'
        SaveMembers()
        print(f"Account approved: {memberID}")

    def approve_item(self, itemID: str) -> None:
        """Approve a pending item by setting its status to 'approved'."""
        it = Member.find_item(itemID)

        if it is None:
            print("approve_item: item not found.")
            return

        if it[6] != 'pending':
            print("approve_item: item not pending.")
            return

        it[6] = 'approved'
        SaveItems()
        print(f"Item approved: {itemID}")


class SuperAdmin(Administrator):
    """SuperAdmin: inherits Administrator abilities; may manage admins."""

    def __init__(self, memberID: str, password: str) -> None:
        """Login as SuperAdmin; exit if role mismatch or login fails."""
        # Authenticate as Administrator; then check role
        super().__init__(memberID, password)
        if self.role != 'SuperAdmin':
            print("Login failed")
            sys.exit()

    def create_admin(self, memberID: str, name: str, email: str, password: str, role: str) -> None:
        """Create an approved Administrator or SuperAdmin account."""
        if role != 'Administrator' and role != 'SuperAdmin':
            print("create_admin: role must be 'Administrator' or 'SuperAdmin'.")
            return
        if Member.find_member(memberID) is not None:
            print("create_admin: memberID already exists.")
            return
        if is_valid_marist_email(email) == False:
            print("create_admin: invalid Marist email.")
            return
        hpw = hash_password(password)
        Members.append([memberID, name, email, hpw, role, 'approved'])
        SaveMembers()
        print(f"{role} created and approved: {memberID}")


# ============================================================================
# FINALS HQ PRACTICE ADDITIONS  (NOT part of the professor's baseline file)
# ----------------------------------------------------------------------------
# The official reference sheet lists Buyer.buy_item, Administrator.remove_account
# and ShowLandingPage, but the baseline code does not contain them.
# They are written here from the behavior described in the professor's
# "Marist Exchange System Specification". The exact printed messages are
# Finals HQ's own wording, not the professor's.
# Everything above this block is the professor's baseline code, unchanged.
# ============================================================================
import random


def ShowLandingPage() -> None:
    """Randomly show up to 4 approved items (specification section 10)."""
    approved = []
    for it in Items:
        if it[6] == 'approved':
            approved.append(it)
    if len(approved) == 0:
        print("No approved items.")
        return
    if len(approved) > 4:
        approved = random.sample(approved, 4)
    print("LANDING PAGE")
    for it in approved:
        try:
            price_val = float(it[3])
        except ValueError:
            price_val = 0.0
        print(f"Item ID: {it[0]}")
        print(f"Item name: {it[1]}")
        print(f"Description: {it[2]}")
        print(f"Price: ${price_val:.2f}")
        print(f"Image: {it[4]}")
        print("-" * 20)


def _fhq_buy_item(self, itemID: str) -> None:
    """Purchase an approved item (specification: Buyer.buy_item)."""
    it = Member.find_item(itemID)
    if it is None:
        print(f"buy_item: item not found: {itemID}")
        return
    if it[6] != 'approved':
        print(f"buy_item: item {itemID} is not approved.")
        return
    it[6] = 'sold'
    SaveItems()
    print(f"Item purchased: {itemID}")


def _fhq_remove_account(self, memberID: str) -> None:
    """Disable an account (specification: Administrator.remove_account)."""
    r = Member.find_member(memberID)
    if r is None:
        print("remove_account: member not found.")
        return
    if r[5] == 'disabled':
        print("remove_account: member already disabled.")
        return
    r[5] = 'disabled'
    SaveMembers()
    print(f"Account disabled: {memberID}")


Buyer.buy_item = _fhq_buy_item
Administrator.remove_account = _fhq_remove_account

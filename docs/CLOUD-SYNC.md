# Cloud sync: setup, migration and tests

Part 1 is **done** (December 14, 2026): the project exists, the setup script has run and `js/config.js` is filled in. Continue with part 2 on each device. Until you turn sync on there, everything is saved on that device only.

## 1. Set it up once (about 10 minutes, on the MacBook)

Before you start: open Finals HQ on the MacBook, go to **More → Settings & data → Backup & reset**, and export a full backup file. Keep it.

1. Go to https://supabase.com, create a free account, then **New project**.
   - Choose any name and a region near you.
   - Supabase asks for a **database password**. Save it in your password manager. Finals HQ never needs it.
2. In the project open **SQL Editor → New query**. Paste everything from [`supabase/setup.sql`](../supabase/setup.sql) and press **Run**.
   - The result must list `fhq_records` and `fhq_heads`, both with `true`.
3. Open **Authentication → Users → Add user → Create new user**. Enter your e-mail and a new strong password, and tick **Auto Confirm User**.
   - This is the account you will use on every device.
4. Open **Authentication → Sign In / Providers** and turn off **Allow new users to sign up**. Save.
5. Copy two values. Both are in the **Connect** window of the project; the key is also in **Settings → API Keys**.
   - **Project URL**: `https://something.supabase.co`
   - **Publishable key**: starts with `sb_publishable_`
6. Put them in `js/config.js` and publish the site:

   ```js
   FHQ_CLOUD = {url: "https://something.supabase.co", key: "sb_publishable_..."};
   ```

   Both values are made to be public. Or leave the file empty and type them on the **Sync** page of each device.

**Never** put these in the website, in GitHub or in a chat: a secret key (`sb_secret_...`), a `service_role` key, the database password, your account password. The app refuses secret keys.

## 2. Turn it on, device by device

1. **MacBook first.** Open **Sync**, sign in, read the table (this device / your account / after joining), then press **Back up and turn on sync**. Wait for **Synced**.
2. **Then the iPad**, the same way. Then the iPhone.
3. Solve one exercise on the iPad and look at it on the MacBook. That is the last check that your real project works.

Use the same web address and, on the iPad, always the same way in. Safari and an app icon on the Home Screen can have separate storage, so sign in to each one you use.

## 3. What the status means

The dot at the top of every page shows the status. Point at it or tap it for details: connection, last successful sync, what is waiting, and **Sync now**.

| Dot | Status | Meaning |
|---|---|---|
| Green | Synced | Everything is in your account. |
| Gray | Saving changes | Saved on this device, being sent. |
| Gray | Offline — saved locally | No connection. It is sent when the connection is back. |
| Red | Sync failed — retry available | Saved on this device. Finals HQ keeps trying; the details show the reason. |

- What you type is saved on the device at once. It is sent about 1.5 seconds after you stop typing. If you never pause, it is sent once a minute.
- If you changed the same answer, code or drawing on two devices before they synced, both versions are kept. The Sync page shows the other one.
- Theme, sound and pen settings stay separate on each device.
- While you are typing on a page, changes to that page from another device wait until you stop for a minute or leave the app. They never move the page or the cursor.
- Supabase can pause a free project that is not used for a while. If sync fails after a long break, open the project in the Supabase dashboard and restore it. Your work on the devices is not affected.

## 4. Migration report: what happens to the saved work

| Where it was | What happens |
|---|---|
| `finalsHQ.v1` (answers, code, results, AI grading, planner, cards) | Stays, same format and same IDs. A copy goes to your account as small separate records. |
| Handwriting database `finalsHQ` | Stays. Each drawing is copied to your private storage. |
| Backup files from older versions | Can still be imported. |

Turning on sync on a device does this, in order:

1. Makes a full backup on the device that is never removed automatically, and a copy in your private storage.
2. Reads what is in the account.
3. Joins both sides. Results are never deleted by joining. An empty device cannot replace the account.
4. Recalculates totals from the joined list of results, so nothing is counted twice.
5. Compares the counts before and after, and shows this as **Migration report** on the Sync page.

Your own numbers appear there when you turn sync on. They are not in this file, because your real progress is only in your browser and was not opened for this work.

**To go back:** first press **Turn off sync on this device** on the Sync page. Then More → Settings & data → Backup & reset lists the saved backups and can restore one. If sync stays on, the restored data is joined with your account again, so newer work comes back.

## 5. How the data is protected

- Row Level Security is on for both tables. An account can read and change only its own rows. Visitors who are not signed in get nothing.
- Handwriting and backups are in a private storage bucket, in a folder that only the account can open.
- The server refuses a change that is based on an old version, so an old device cannot overwrite newer work, and sending twice cannot create duplicates.
- The session of a signed-in device is kept in that browser. On a shared computer, use **Sign out**.

## 6. What was tested

Run the tests with Node 22 or newer:

```bash
cd tests && npm install && npm test
```

Tested with a local stand-in for Supabase: real PostgreSQL running this same `setup.sql`, with a simplified sign-in, storage and live channel.

- Joining rules, with random changes on several devices (`records.test.js`)
- Guided steps (`coach.test.js`)
- Update from older data and older backups, offline file list (`update.test.js`)
- Visitors, a second account, forged sign-in, secret keys (`security.test.js`)
- First migration, empty second device, live updates, handwriting, unfinished code and exams, offline and reconnect, conflicts, repeated and failed requests, expired sign-in (`sync.test.js`)
- By hand in Chrome and Safari 27 on a Mac: update from v11 to v12 with saved work, opening offline, sign-in and first sync, 22 pages at MacBook, iPad and iPhone sizes

- On the real Supabase project, without any study data: setup script, saving and reading with the account, repeated saving, another account, visitors, private files, sign-ups turned off

**Not tested yet:**

- Real progress moving between two devices through the real project. Part 2, step 3 is this check.
- A real iPad or iPhone, and Apple Pencil.

## 7. Publishing a change

1. Change `fhq-v16` to the next number in `index.html`, `sw.js` and `js/gym/runtime.js`. `update.test.js` checks `index.html` and `sw.js`.
2. Run the tests.
3. Merge into `main` and push. GitHub Pages publishes it in a minute or two. Saved work is not touched.

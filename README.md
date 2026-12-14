# Finals HQ

Finals HQ is a personal study command center for the Dec 4–18, 2026 finals period:
- MATH 130 Statistics
- CMPT 120L Programming, plus the Marist Exchange project
- PHIL 101 Exam III and the final paper
- the BUS & MGT presentation

It is one static web app: plain HTML, CSS and JavaScript.
- It works without an account, server or paid service.
- Your data stays in your browser. Optional: sync between your devices through your own free Supabase project, see [docs/CLOUD-SYNC.md](docs/CLOUD-SYNC.md).

## Open it right now (no setup)

Double-click `index.html`. The app is built to work from the file.
- Offline caching needs a web address, not a file.
- Some browsers also block the Python runner on `file://` pages.

If **Run** doesn't work, use a local server or GitHub Pages. (Everything was tested through a local server.)

Local server (from this folder):

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

## Put it on GitHub Pages (free)

1. Create a repository on github.com (for example `finals-hq`).
2. Upload the **contents of this folder** so that `index.html` is at the top level: use **Add file → Upload files** and drag everything in.
3. Go to **Settings → Pages → Build and deployment**. Set **Source: Deploy from a branch**, **Branch: `main`**, **Folder: `/ (root)`**, then **Save**.
4. After about a minute the site is at `https://<your-username>.github.io/finals-hq/`. Open it on your MacBook, iPad and iPhone.
   - On iPhone/iPad you can use **Share → Add to Home Screen**.

**Public or private?** A public repository means anyone with the link can read the files.
- That includes the course's Marist Exchange baseline code and the reference solutions in `js/content/project_assets.js`.
- Two options:
  - Make the repository **private**. GitHub Pages on a private repo needs GitHub Pro, which is free for students through the GitHub Student Developer Pack.
  - Or leave out the `tools/` folder and accept that the content is visible.
- Check your course's policy on sharing course materials.

`tools/` is **not** needed for the website. Those are the scripts that generated and verified the question banks.

### Updating the site later

Upload the changed files again.
- Raise the version number first, see part 7 of [docs/CLOUD-SYNC.md](docs/CLOUD-SYNC.md). Otherwise a device can keep showing the old version.
- Your saved progress is not affected.

## Your data

- Everything (tasks, answers, mistakes, flashcards, timer history, drafts) is saved automatically in **this browser on this device**.
- With [cloud sync](docs/CLOUD-SYNC.md) turned on, it is also in your own private account and on your other devices.
- Without cloud sync, move it by hand:
  1. **Settings & data → Backup & reset → Export backup**.
  2. AirDrop or email the `.json` file.
  3. On the other device, choose **Import backup**.
- Export a backup before clearing Safari or Chrome website data.
- **Your draft paper lives in localStorage too.** Copy it into a real document regularly.

## What's inside

| Area | What it does |
|---|---|
| Dashboard | Clock, countdowns, today's top 3 tasks, schedule, study time, readiness, and a "start this next" button |
| Planner | Day timeline (classes, travel buffers, meals and family time protected), week view with drag-and-drop, month calendar, backlog, **Re-plan missed** |
| Statistics | Lessons, interactive distributions (rejection regions, critical values, p-values), searchable formula sheet, z and t tables, step-by-step calculators |
| Programming | Python 3 (confirmed) lessons, syntax sheet, code editor that runs real Python (Pyodide) with the Exchange files loaded, visual explanations, feedback on your project files |
| Exchange project | Requirements, tasks, hints, code walkthrough, testing checklist, expected-output diff, bugs, explain-it-out-loud prep, submission checklist |
| Philosophy | Exam III thinkers (argument maps, objections, comparisons), practice with model answers and rubrics (self-graded), essay planner, index-card builder |
| Paper | Thesis and argument builder, outline, source tracker (no invented quotes or pages), draft with word count, revision and proofreading checklists |
| Business | Slide-by-slide rehearsal with timer and speaking-time estimate, Q&A practice, checklist |
| Exam center | Diagnostic, learning, timed simulation (auto-submit, optional extension), weakness, quick 5/10/15, final review; flags, autosave, results by topic, history |
| Mistakes | Every wrong answer is saved automatically and reviewed at about 1/3/7 days (compressed near the exam) |
| Flashcards | 179 cards plus your own, spaced repetition, daily queue |
| Focus timer | 25/50/90/custom, breaks, full-screen focus mode; stays accurate across tabs and refreshes; logs time per subject and task |
| Analytics | Readiness with its formula shown, what's holding you back, scores over time, daily study, accuracy by topic, recurring mistakes |

Keyboard: `/` search, `?` shortcuts, `g` then a letter to jump (for example `g s` for Statistics), `[` sidebar.

## How readiness is calculated (and why it says "Not assessed yet")

The score combines four things:

| Part | Weight |
|---|---|
| Recent accuracy per topic | 40% |
| Topic coverage (5 or more answers per topic) | 25% |
| Latest full timed simulation | 25% |
| Unresolved mistakes | 10% |

- It shows "Not assessed yet" until you have answered at least 20 questions in that subject.
- It is marked **provisional** until you complete a simulation.
- Study time is shown separately and never counts as evidence of understanding.
- A topic is never called "mastered" after only 1–2 questions.

## Honest limits

- **Python runs in your browser** using Pyodide. It downloads about 10 MB from cdn.jsdelivr.net the first time you press Run, then works offline on hosted versions. Code that runs longer than 10 s is stopped.
- The app **never pretends** to run code: output comes from real Python, or the app says it couldn't run.
- The "exact output" and multiple-choice questions are graded automatically.
- Written answers (philosophy, explanations, essays) are **self-assessed against a rubric and model answer**, not keyword-graded.
- Numeric statistics answers accept rounding within a stated tolerance.

## Things that need your confirmation (marked in the app)

- **Marist Exchange project due date** is not in the materials. Set it in Settings → Deadlines.
- **Business presentation date/time** (Dec 17, 2:00 PM, The Courtyard) is unconfirmed.
- **Philosophy paper prompt and requirements** were not in the files. Paste them in Paper → Requirements.
- **Philosophy Exam III scope** is inferred from the syllabus and readings. Untick anything your professor says is not on it (Philosophy → Scope).
- One reading scan (MLK) was unreadable. Its content is marked as supplementary background.
- **Exam rooms, allowed calculators and tables** were not stated. Statistics simulations ask each time (change in Settings).

## For maintenance (optional)

The question banks are generated and checked by scripts in `tools/`:

```bash
python3 tools/build_stats.py
```

```bash
python3 tools/build_python.py
```

```bash
python3 tools/build_project_assets.py
```

```bash
node tools/verify.mjs
```

`verify.mjs` does two things:
- Checks the JavaScript statistics math against Python (max error 1e-14).
- Validates every question, exam and plan task.

Statistics answers are computed by Python, not typed by hand. Python coding questions were checked by running each reference solution against its tests in the browser.

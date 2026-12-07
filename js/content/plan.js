/* Default deadlines, calendar commitments and the personalized Dec 4–18 plan.
   Commitments come from your calendar screenshots (Dec 6–19; MITRE excluded). Everything is editable in the app.
   The baseline plan was re-ordered with your deadline-relative rules (3 days / 2 days / 1 day / exam day). */
window.FHQ = window.FHQ || {};

FHQ.subjects = {
  stats:   {name:"Statistics", short:"Stats", course:"MATH 130", color:"#2f7cf6"},
  prog:    {name:"Programming", short:"Prog", course:"CMPT 120L (Python)", color:"#16a37b"},
  project: {name:"Programming project", short:"Project", course:"Marist Exchange", color:"#0e9aa7"},
  phil:    {name:"Philosophy Exam III", short:"Phil", course:"PHIL 101", color:"#8b5cf6"},
  paper:   {name:"Philosophy paper", short:"Paper", course:"PHIL 101", color:"#c058d6"},
  bus:     {name:"Business presentation", short:"Bus", course:"BUS & MGT", color:"#e08a1e"},
  general: {name:"General", short:"Gen", course:"", color:"#7b8494"}
};

FHQ.defaultDeadlines = [
  {id:"phil-exam", subject:"phil", kind:"exam", title:"PHIL 101 — Exam III", date:"2026-12-09", time:"15:30", end:"16:45", place:"Donnelly 237", confirmed:true, note:"Syllabus lists Exam III on 12/9; class meets 3:30–4:45. Probably covers only the material since Exam II — inferred, not confirmed by the professor. One index card (front & back) allowed."},
  {id:"prog-exam", subject:"prog", kind:"exam", title:"Programming final exam", date:"2026-12-15", time:"13:00", end:"14:00", place:"", confirmed:true, note:"From your calendar ('Programming Exam 1–2pm'). Room and allowed resources not confirmed."},
  {id:"paper", subject:"paper", kind:"deadline", title:"Philosophy final paper due", date:"2026-12-16", time:"23:59", end:"", place:"", confirmed:true, note:"Syllabus: due 12/16 at 11:59 PM. Prompt not provided — paste it into the Paper workspace."},
  {id:"stats-exam", subject:"stats", kind:"exam", title:"MATH 130 — Statistics final", date:"2026-12-17", time:"08:00", end:"09:00", place:"", confirmed:true, note:"From your calendar ('MATH EXAM 8–9am'). Room, length, calculator/table/formula-sheet rules not confirmed."},
  {id:"bus-pres", subject:"bus", kind:"exam", title:"Business presentation (The Courtyard)", date:"2026-12-17", time:"14:00", end:"15:00", place:"", confirmed:false, note:"UNCONFIRMED: your calendar has 'BUS & MGT 2–3pm' on Thu Dec 17. Edit if the presentation is on another day."},
  {id:"project", subject:"project", kind:"deadline", title:"Marist Exchange project due", date:"", time:"", end:"", place:"", confirmed:false, note:"Due date NOT in any file. Set it here. Calendar: 'Programming Project R…' Thu Dec 10, 2:30–3:30 — check what it is."}
];

FHQ.defaultCommitments = [
  {date:"2026-12-06", start:"14:00", end:"15:00", title:"BUS & MGT Meeting (preparation meeting)", type:"meeting"},
  {date:"2026-12-07", start:"08:00", end:"09:15", title:"Statistics — Hancock 2019", type:"class"},
  {date:"2026-12-07", start:"10:00", end:"12:30", title:"Work — SCSM", type:"work"},
  {date:"2026-12-07", start:"15:30", end:"16:45", title:"Philosophy — Donnelly 237", type:"class"},
  {date:"2026-12-08", start:"09:30", end:"10:45", title:"Bus & Mgt — Dyson 1002", type:"class"},
  {date:"2026-12-08", start:"12:30", end:"13:45", title:"Programming — HC 1021", type:"class"},
  {date:"2026-12-08", start:"17:00", end:"18:15", title:"Writing for College — Music 3203", type:"class"},
  {date:"2026-12-08", start:"18:30", end:"19:30", title:"Cybersecurity Club", type:"other"},
  {date:"2026-12-09", start:"09:00", end:"13:00", title:"Work", type:"work"},
  {date:"2026-12-09", start:"15:30", end:"16:45", title:"PHIL Exam III — Donnelly 237", type:"exam"},
  {date:"2026-12-10", start:"08:00", end:"09:15", title:"Statistics — Hancock 2019", type:"class"},
  {date:"2026-12-10", start:"09:30", end:"11:30", title:"Work", type:"work"},
  {date:"2026-12-10", start:"14:30", end:"15:30", title:"Programming Project R… (confirm what this is)", type:"meeting"},
  {date:"2026-12-10", start:"17:00", end:"18:15", title:"Writing for College — Music 3203", type:"class"},
  {date:"2026-12-11", start:"09:30", end:"10:45", title:"Bus & Mgt — Dyson 1002", type:"class"},
  {date:"2026-12-11", start:"12:30", end:"13:45", title:"Programming — HC 1021", type:"class"},
  {date:"2026-12-11", start:"14:00", end:"15:15", title:"Programming lab — HC 0005", type:"class"},
  {date:"2026-12-11", start:"15:30", end:"17:00", title:"Work", type:"work"},
  {date:"2026-12-14", start:"08:00", end:"09:15", title:"Statistics — Hancock 2019", type:"class"},
  {date:"2026-12-14", start:"10:00", end:"12:30", title:"Work — SCSM", type:"work"},
  {date:"2026-12-14", start:"15:30", end:"16:45", title:"Philosophy — Donnelly 237", type:"class"},
  {date:"2026-12-15", start:"09:30", end:"10:45", title:"Bus & Mgt — Dyson 1002", type:"class"},
  {date:"2026-12-15", start:"13:00", end:"14:00", title:"PROGRAMMING EXAM", type:"exam"},
  {date:"2026-12-15", start:"17:00", end:"18:15", title:"Writing for College — Music 3203", type:"class"},
  {date:"2026-12-15", start:"18:30", end:"19:30", title:"Cybersecurity Club", type:"other"},
  {date:"2026-12-16", start:"09:00", end:"13:00", title:"Work", type:"work"},
  {date:"2026-12-16", start:"15:30", end:"16:30", title:"Philo Final Paper (calendar block)", type:"other"},
  {date:"2026-12-17", start:"08:00", end:"09:00", title:"MATH EXAM", type:"exam"},
  {date:"2026-12-17", start:"09:30", end:"11:30", title:"Work", type:"work"},
  {date:"2026-12-17", start:"14:00", end:"15:00", title:"BUS & MGT (presentation? — confirm)", type:"exam"},
  {date:"2026-12-17", start:"17:00", end:"18:15", title:"Writing for College — Music 3203", type:"class"},
  {date:"2026-12-18", start:"09:30", end:"10:45", title:"Bus & Mgt — Dyson 1002", type:"class"},
  {date:"2026-12-18", start:"12:30", end:"13:45", title:"Programming — HC 1021", type:"class"},
  {date:"2026-12-18", start:"14:00", end:"15:15", title:"Programming lab — HC 0005", type:"class"},
  {date:"2026-12-18", start:"15:30", end:"17:00", title:"Work", type:"work"}
];

/* Protected personal time (applied every day; editable in Settings). */
FHQ.defaultProtected = [
  {start:"12:00", end:"12:30", title:"Lunch", flex:true},
  {start:"18:30", end:"19:15", title:"Dinner", flex:true},
  {start:"20:30", end:"21:00", title:"Family time", flex:false}
];

(function () {
  var T = [];
  var n = 0;
  function t(date, subject, dur, title, objective, steps, link, pri, opt) {
    opt = opt || {};
    T.push({id:"p"+(++n), date:date, subject:subject, dur:dur, title:title, objective:objective, steps:steps||[], link:link||"",
      practice:opt.practice||"", priority:pri||2, kind:opt.kind||"study", exam:opt.exam||"", start:opt.start||"", timed:!!opt.timed,
      done:false, actual:0, result:"", followup:"", origin:"plan"});
  }
  // ---------- WEEK 1 ----------
  // Fri Dec 4 — baseline
  t("2026-12-04","stats",60,"Statistics diagnostic (study-guide topics)","Find your strong and weak topics before studying.",["Start the Stats diagnostic in the Exam Center (one question per topic family)","Do not look anything up — this measures where you are","Read the topic breakdown; mistakes go to the notebook automatically","Write down which formulas you couldn't recall"],"#/exams?start=diag&subject=stats",1,{exam:"stats-exam",practice:"~14-question diagnostic"});
  t("2026-12-04","prog",45,"Programming diagnostic (Python: tracing, OOP, files, Exchange)","Measure your level on the confirmed review-guide topics.",["Start the Programming diagnostic","Includes code tracing, concept and short coding questions","Note every topic below 60%"],"#/exams?start=diag&subject=prog",1,{exam:"prog-exam",practice:"Diagnostic"});
  t("2026-12-04","project",30,"Project: review requirements & what's unfinished","Know exactly what is left: ShowLandingPage, buy_item, remove_account.",["Open Project → Requirements","Compare the baseline with the full test (3 missing features)","Re-order the task list by priority"],"#/project",2,{exam:"project"});
  t("2026-12-04","paper",30,"Paper: find/paste the prompt and identify remaining work","Have the assignment instructions in the workspace.",["Paste the official prompt into Paper → Requirements (it was not in the files)","Write a one-sentence working thesis","List what's left (reading, outline, draft)"],"#/paper",2,{exam:"paper"});
  // Sat Dec 5
  t("2026-12-05","stats",90,"Stats: fix the two weakest diagnostic topics + hypothesis setup","Relearn weak topics; practise writing H₀/Hₐ and choosing the method.",["Open the two lowest topics from your diagnostic (Analytics → topics)","Read each lesson: simple → detailed → worked example","Writing-hypotheses lesson + 'Choosing the method' lesson","Do 10–15 targeted questions (Weakness mode)"],"#/exams?start=weak&subject=stats",1,{exam:"stats-exam",practice:"10–15 targeted questions"});
  t("2026-12-05","prog",75,"Programming: weakest topics — tracing & debugging","Trace code by hand and find bugs; write short functions independently.",["Lesson for your weakest topic","Learning mode: output + bug questions on that topic","Write 2 short functions in the editor without looking at solutions"],"#/exams?start=weak&subject=prog",1,{exam:"prog-exam",practice:"Tracing + 2 coding questions"});
  t("2026-12-05","project",45,"Project: implement Buyer.buy_item","Highest-priority missing feature.",["Read Project → Build guide → buy_item hints (not the solution)","Write it inside class Buyer in IDLE","Test: buy approved, buy twice, buy missing ID"],"#/project?tab=build",1,{exam:"project"});
  t("2026-12-05","paper",30,"Paper: develop the thesis & main supporting arguments","Thesis + 2–3 reasons.",["Thesis builder: claim + because + although","List 2–3 supporting arguments as premises"],"#/paper?tab=argument",2,{exam:"paper"});
  // Sun Dec 6
  t("2026-12-06","bus",60,"Attend BUS & MGT preparation meeting (2–3 PM) & record what's confirmed","Record format, date, timing and expectations.",["Attend the meeting","In Business → Notes record: presentation date/time, time limit, team order, Q&A format","Update the presentation date in Settings → Deadlines if needed"],"#/business?tab=notes",2,{kind:"event",start:"14:00",exam:"bus-pres"});
  t("2026-12-06","stats",60,"Stats: retry Fri/Sat mistakes + short mixed quiz","Fix early mistakes before they stick.",["Mistake notebook → retry each Stats mistake without the solution","Quick review: 10-minute mixed quiz"],"#/mistakes?subject=stats",1,{exam:"stats-exam",practice:"Retry + 10-min quiz"});
  t("2026-12-06","prog",45,"Programming: write & trace code independently (OOP + files)","Independent practice.",["Learning mode: OOP coding questions (write before revealing)","Trace one file-reading function line by line"],"#/exams?start=learn&subject=prog&topic=oop",1,{exam:"prog-exam"});
  t("2026-12-06","phil",60,"Phil Exam III: confirm scope + first full practice test (3 days before)","Deadline rule: full practice ≈3 days before the exam.",["Check Phil → Scope; mark anything your notes say is NOT on the exam","Read the comparison tables (10 min)","Take Phil Practice Test 1 (timed)","Self-grade written answers with the rubric"],"#/exams?start=sim&exam=phil-ex1",1,{exam:"phil-exam",timed:true,practice:"Practice Test 1"});
  t("2026-12-06","bus",15,"Business: review slides & speaking script","Light review only.",["Read each slide + script once","Mark difficult points"],"#/business",3,{exam:"bus-pres"});
  // Mon Dec 7
  t("2026-12-07","phil",45,"Phil: targeted practice on weak thinkers (2 days before)","Fix weaknesses from Practice Test 1.",["Weakness mode for Philosophy","Re-read the lesson for each thinker you missed","Explain each argument out loud as premises → conclusion"],"#/exams?start=weak&subject=phil",1,{exam:"phil-exam"});
  t("2026-12-07","stats",75,"Stats: remaining weak topics + interpreting results","Mixed problems that don't tell you which method to use.",["Lesson: p-values, decisions & conclusions in context","Learning mode: method-choice + interpretation questions","Explain your reasoning in one sentence for each answer"],"#/exams?start=learn&subject=stats&topic=method-choice",1,{exam:"stats-exam"});
  t("2026-12-07","prog",60,"Programming: write functions (Exchange patterns) without AI help","Find/guard/update/save pattern.",["Learning mode: Exchange coding questions","Write first, then compare with the reference","Add every wrong one to your follow-ups"],"#/exams?start=learn&subject=prog&topic=exchange",1,{exam:"prog-exam"});
  t("2026-12-07","paper",30,"Paper: main argument + evidence/objections list","Build the argument map.",["Paper → Argument: premises and conclusion","List possible objections"],"#/paper?tab=argument",2,{exam:"paper"});
  // Tue Dec 8
  t("2026-12-08","phil",45,"Phil: readiness quiz + build your index card (1 day before)","Short readiness check and prepare the allowed index card.",["10-minute quick quiz (Philosophy)","Phil → Index card: fill front & back (key terms, argument skeletons)","Copy it onto your real index card","Sleep — no late-night cramming"],"#/phil?tab=card",1,{exam:"phil-exam"});
  t("2026-12-08","stats",60,"Stats: mixed practice set + formula sheet update","Mixed questions; review mistakes.",["Quick review: 15-minute mixed quiz","Review each wrong answer in the mistake notebook","Star the formulas you needed in the Formula sheet"],"#/exams?start=quick&subject=stats&min=15",1,{exam:"stats-exam"});
  t("2026-12-08","prog",45,"Programming: debugging & code-output quiz","Explain why incorrect code fails.",["Learning mode: bug + output questions","For each bug say which error type and why"],"#/exams?start=learn&subject=prog&kind=bug",1,{exam:"prog-exam"});
  t("2026-12-08","project",60,"Project: implement remove_account + ShowLandingPage, test","Finish the remaining features.",["remove_account inside Administrator (SuperAdmin inherits)","ShowLandingPage at module level","Record bugs in Project → Bugs"],"#/project?tab=build",1,{exam:"project"});
  // Wed Dec 9 — Phil exam 3:30
  t("2026-12-09","phil",30,"Phil exam day: short review only","Look over your index card and comparison tables. No new material.",["Read your index card","Skim comparison tables","Arrive early to Donnelly 237"],"#/phil?tab=compare",1,{exam:"phil-exam",start:"14:00"});
  t("2026-12-09","stats",75,"Stats: FULL practice exam #1 (timed)","First realistic simulation (after the Phil exam is done).",["Exam Center → Simulation → Stats Practice Exam 1 (timed, no notes unless allowed)","Don't look anything up — answer like the real thing"],"#/exams?start=sim&exam=stats-ex1",1,{exam:"stats-exam",timed:true});
  t("2026-12-09","stats",30,"Stats: analyse practice exam #1","Turn the simulation into a fix-list.",["Open the result → read every solution","Note the 3 weakest topics","Retry the mistakes once"],"#/mistakes?subject=stats",2,{exam:"stats-exam"});
  t("2026-12-09","bus",15,"Business: timed rehearsal #1","Run the full script with the timer.",["Business → Rehearse: full run with timer","Log the rehearsal"],"#/business?tab=rehearse",3,{exam:"bus-pres"});
  t("2026-12-09","paper",30,"Paper: counterargument + response","Add a serious objection and reply.",["Paper → Argument: strongest objection","Write your response"],"#/paper?tab=argument",2,{exam:"paper"});
  // Thu Dec 10
  t("2026-12-10","prog",105,"Programming: FULL practice exam #1 (timed) + analysis","First realistic programming simulation.",["Simulation → Programming Practice Exam 1","Review every incorrect answer","Trace the ones you got wrong again"],"#/exams?start=sim&exam=prog-ex1",1,{exam:"prog-exam",timed:true});
  t("2026-12-10","stats",60,"Stats: three weakest areas from exam #1","New problems on those weaknesses.",["Weakness mode (Stats)","Use the distribution visualizer for p-value/tail questions"],"#/exams?start=weak&subject=stats",1,{exam:"stats-exam"});
  t("2026-12-10","project",45,"Project: run the full test on fresh data; code quality","Compare against expected output.",["Reset Members.csv (only SA100) and empty Items.csv","Run marist_exchange_full_test.py","Tick sections in Project → Testing"],"#/project?tab=testing",1,{exam:"project"});
  // ---------- WEEK 2 ----------
  // Fri Dec 11
  t("2026-12-11","stats",60,"Stats: mistake-notebook exercises + method selection","When and why to use each method.",["Retry due Stats mistakes","Method-choice questions (Learning mode)"],"#/mistakes?subject=stats",1,{exam:"stats-exam"});
  t("2026-12-11","prog",60,"Programming: mistakes from exam #1 + similar new exercises","Different questions on the same skills.",["Mistake notebook (Programming)","Weakness mode"],"#/exams?start=weak&subject=prog",1,{exam:"prog-exam"});
  t("2026-12-11","paper",45,"Paper: full first draft — part 1 (intro, thesis, argument)","Draft ≥3 days before the deadline (rule).",["Write in Paper → Draft","Don't polish yet — get every section down"],"#/paper?tab=draft",1,{exam:"paper"});
  t("2026-12-11","paper",45,"Paper: full first draft — part 2 (objection, reply, conclusion)","Finish the complete draft today.",["Write the objection and your response","Write the conclusion","Check the logical structure against your outline"],"#/paper?tab=draft",1,{exam:"paper"});
  // Sat Dec 12
  t("2026-12-12","prog",90,"Programming: FULL practice exam #2 (3 days before)","Independent problem-solving under time.",["Simulation → Programming Practice Exam 2","Compare with exam #1 in Analytics"],"#/exams?start=sim&exam=prog-ex2",1,{exam:"prog-exam",timed:true});
  t("2026-12-12","stats",105,"Stats: FULL practice exam #2 + compare with #1","Identify recurring mistakes.",["Simulation → Stats Practice Exam 2","Compare scores by topic"],"#/exams?start=sim&exam=stats-ex2",1,{exam:"stats-exam",timed:true});
  t("2026-12-12","project",60,"Project: finish core functionality + final bug list","Core done ≥3 days before submission (rule).",["Fix remaining test differences","Write the final bug list"],"#/project?tab=bugs",1,{exam:"project"});
  // Sun Dec 13
  t("2026-12-13","prog",75,"Programming: targeted exercises (2 days before)","Correct recurring mistakes.",["Weakness mode","Syntax sheet review: classes, files, dict/list patterns"],"#/exams?start=weak&subject=prog",1,{exam:"prog-exam"});
  t("2026-12-13","paper",60,"Paper: revise thesis, counterarguments, citations","Revision pass.",["Revision checklist","Check every citation is from a real source you used"],"#/paper?tab=revise",1,{exam:"paper"});
  t("2026-12-13","project",60,"Project: full test, documentation, explanation practice","Be able to explain every line.",["Run the full test on fresh data","Project → Explain: answer each question out loud"],"#/project?tab=explain",1,{exam:"project"});
  t("2026-12-13","stats",30,"Stats: active recall — formulas & recurring mistakes","Light session.",["Flashcards (Stats)","Review recurring mistakes"],"#/flashcards?subject=stats",2,{exam:"stats-exam"});
  // Mon Dec 14
  t("2026-12-14","prog",75,"Programming: readiness assessment (1 day before) + exam prep","Shorter readiness check; prepare materials.",["Simulation → Programming Practice Exam 3","Review only the misses","Check room/time; prepare materials; sleep"],"#/exams?start=sim&exam=prog-ex3",1,{exam:"prog-exam",timed:true});
  t("2026-12-14","stats",105,"Stats: FULL practice exam #3 (3 days before)","Realistic conditions.",["Simulation → Stats Practice Exam 3","List remaining weaknesses"],"#/exams?start=sim&exam=stats-ex3",1,{exam:"stats-exam",timed:true});
  t("2026-12-14","bus",15,"Business: timed rehearsal #2","Full run with timer.",["Rehearse mode; log it"],"#/business?tab=rehearse",3,{exam:"bus-pres"});
  // Tue Dec 15 — Prog exam 1 PM
  t("2026-12-15","prog",30,"Programming exam day: short review","Syntax sheet + Exchange index table. No full exams.",["Read the Exchange data-model table","Skim the syntax sheet","Arrive early"],"#/prog?tab=syntax",1,{exam:"prog-exam",start:"11:00"});
  t("2026-12-15","stats",75,"Stats: targeted remaining weaknesses (2 days before)","Only topics not yet mastered.",["Weakness mode (Stats)","Retry unresolved mistakes"],"#/exams?start=weak&subject=stats",1,{exam:"stats-exam"});
  t("2026-12-15","paper",45,"Paper: final proofreading","Proofreading checklist.",["Paper → Proofread checklist","Read aloud once"],"#/paper?tab=revise",1,{exam:"paper"});
  t("2026-12-15","project",30,"Project: submission readiness","Verify requirements and files.",["Project → Submission checklist"],"#/project?tab=submit",1,{exam:"project"});
  // Wed Dec 16
  t("2026-12-16","stats",90,"Stats: final readiness assessment (1 day before)","Short assessment + review essentials; prepare materials.",["Final review mode (Stats)","Review formula sheet","Prepare calculator/pencil; check room; sleep early"],"#/exams?start=final&subject=stats",1,{exam:"stats-exam"});
  t("2026-12-16","paper",30,"Paper: submit before 11:59 PM (aim for earlier)","Submit early.",["Confirm format & file","Submit and save the confirmation"],"#/paper?tab=submit",1,{exam:"paper"});
  t("2026-12-16","bus",15,"Business: final rehearsal","Last run-through.",["Rehearse mode; review Q&A"],"#/business?tab=rehearse",3,{exam:"bus-pres"});
  // Thu Dec 17 — Stats exam 8 AM, presentation 2 PM (unconfirmed)
  t("2026-12-17","stats",30,"Stats exam day: short review (formulas + top mistakes)","No full exams before the real one.",["Formula sheet","Top recurring mistakes","Arrive early"],"#/stats?tab=formulas",1,{exam:"stats-exam",start:"06:45"});
  t("2026-12-17","bus",15,"Business: quick look at slides before 2 PM","Key numbers + handoff to JJ.",["Business → Key numbers"],"#/business",3,{exam:"bus-pres",start:"12:45"});
  // Fri Dec 18
  t("2026-12-18","general",30,"Completion: verify all submissions and export progress","Wrap up the semester.",["Check every deadline is marked done","Settings → Export backup","Mark the semester complete"],"#/settings",2,{});
  FHQ.defaultTasks = T;
})();

FHQ.planWindow = {start:"2026-12-04", end:"2026-12-18"};

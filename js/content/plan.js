/* Default deadlines, calendar commitments and the personalized Dec 4–18 plan.
   Commitments come from your calendar screenshots (Dec 6–19; MITRE excluded). Everything is editable in the app.
   The baseline plan was re-ordered with your deadline-relative rules (3 days / 2 days / 1 day / exam day). */
window.FHQ = window.FHQ || {};

FHQ.subjects = {
  stats:   {name:"Statistics", short:"Stats", course:"MATH 130", color:"#2f7cf6"},
  prog:    {name:"Programming", short:"Prog", course:"CMPT 120L (Python)", color:"#16a37b"},
  general: {name:"General", short:"Gen", course:"", color:"#7b8494"}
};
/* Subjects removed in data version 2 (their saved data is kept in storage, archived, never deleted). */
FHQ.removedSubjects = ["project", "phil", "paper", "bus"];

FHQ.defaultDeadlines = [
  {id:"prog-exam", subject:"prog", kind:"exam", title:"Programming final exam", date:"2026-12-15", time:"13:00", end:"14:00", place:"", confirmed:true, note:"From your calendar ('Programming Exam 1–2pm'). Room and allowed resources not confirmed."},
  {id:"stats-exam", subject:"stats", kind:"exam", title:"MATH 130 — Statistics final", date:"2026-12-17", time:"08:00", end:"09:00", place:"", confirmed:true, note:"From your calendar ('MATH EXAM 8–9am'). Room, length, calculator/table/formula-sheet rules not confirmed."}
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
  // Sat Dec 5
  t("2026-12-05","stats",90,"Stats: fix the two weakest diagnostic topics + hypothesis setup","Relearn weak topics; practise writing H₀/Hₐ and choosing the method.",["Open the two lowest topics from your diagnostic (Analytics → topics)","Read each lesson: simple → detailed → worked example","Writing-hypotheses lesson + 'Choosing the method' lesson","Do 10–15 targeted questions (Weakness mode)"],"#/exams?start=weak&subject=stats",1,{exam:"stats-exam",practice:"10–15 targeted questions"});
  // Sun Dec 6
  t("2026-12-06","stats",60,"Stats: retry Fri/Sat mistakes + short mixed quiz","Fix early mistakes before they stick.",["Mistake notebook → retry each Stats mistake without the solution","Quick review: 10-minute mixed quiz"],"#/mistakes?subject=stats",1,{exam:"stats-exam",practice:"Retry + 10-min quiz"});
  // Mon Dec 7
  t("2026-12-07","stats",75,"Stats: remaining weak topics + interpreting results","Mixed problems that don't tell you which method to use.",["Lesson: p-values, decisions & conclusions in context","Learning mode: method-choice + interpretation questions","Explain your reasoning in one sentence for each answer"],"#/exams?start=learn&subject=stats&topic=method-choice",1,{exam:"stats-exam"});
  // Tue Dec 8
  t("2026-12-08","stats",60,"Stats: mixed practice set + formula sheet update","Mixed questions; review mistakes.",["Quick review: 15-minute mixed quiz","Review each wrong answer in the mistake notebook","Star the formulas you needed in the Formula sheet"],"#/exams?start=quick&subject=stats&min=15",1,{exam:"stats-exam"});
  // Wed Dec 9 — Phil exam 3:30
  t("2026-12-09","stats",75,"Stats: FULL practice exam #1 (timed)","First realistic simulation (after the Phil exam is done).",["Exam Center → Simulation → Stats Practice Exam 1 (timed, no notes unless allowed)","Don't look anything up — answer like the real thing"],"#/exams?start=sim&exam=stats-ex1",1,{exam:"stats-exam",timed:true});
  t("2026-12-09","stats",30,"Stats: analyse practice exam #1","Turn the simulation into a fix-list.",["Open the result → read every solution","Note the 3 weakest topics","Retry the mistakes once"],"#/mistakes?subject=stats",2,{exam:"stats-exam"});
  // Thu Dec 10
  t("2026-12-10","stats",60,"Stats: three weakest areas from exam #1","New problems on those weaknesses.",["Weakness mode (Stats)","Use the distribution visualizer for p-value/tail questions"],"#/exams?start=weak&subject=stats",1,{exam:"stats-exam"});
  // ---------- WEEK 2 ----------
  // Fri Dec 11
  t("2026-12-11","stats",60,"Stats: mistake-notebook exercises + method selection","When and why to use each method.",["Retry due Stats mistakes","Method-choice questions (Learning mode)"],"#/mistakes?subject=stats",1,{exam:"stats-exam"});
  // Sat Dec 12
  t("2026-12-12","stats",105,"Stats: FULL practice exam #2 + compare with #1","Identify recurring mistakes.",["Simulation → Stats Practice Exam 2","Compare scores by topic"],"#/exams?start=sim&exam=stats-ex2",1,{exam:"stats-exam",timed:true});
  // Sun Dec 13
  t("2026-12-13","stats",30,"Stats: active recall — formulas & recurring mistakes","Light session.",["Flashcards (Stats)","Review recurring mistakes"],"#/flashcards?subject=stats",2,{exam:"stats-exam"});
  // Mon Dec 14
  t("2026-12-14","stats",105,"Stats: FULL practice exam #3 (3 days before)","Realistic conditions.",["Simulation → Stats Practice Exam 3","List remaining weaknesses"],"#/exams?start=sim&exam=stats-ex3",1,{exam:"stats-exam",timed:true});
  // Tue Dec 15 — Prog exam 1 PM
  t("2026-12-15","stats",75,"Stats: targeted remaining weaknesses (2 days before)","Only topics not yet mastered.",["Weakness mode (Stats)","Retry unresolved mistakes"],"#/exams?start=weak&subject=stats",1,{exam:"stats-exam"});
  // Wed Dec 16
  t("2026-12-16","stats",90,"Stats: final readiness assessment (1 day before)","Short assessment + review essentials; prepare materials.",["Final review mode (Stats)","Review formula sheet","Prepare calculator/pencil; check room; sleep early"],"#/exams?start=final&subject=stats",1,{exam:"stats-exam"});
  // Thu Dec 17 — Stats exam 8 AM, presentation 2 PM (unconfirmed)
  t("2026-12-17","stats",30,"Stats exam day: short review (formulas + top mistakes)","No full exams before the real one.",["Formula sheet","Top recurring mistakes","Arrive early"],"#/stats?tab=formulas",1,{exam:"stats-exam",start:"06:45"});
  // Fri Dec 18
  t("2026-12-18","general",30,"Completion: verify all submissions and export progress","Wrap up the semester.",["Check every deadline is marked done","Settings → Export backup","Mark the semester complete"],"#/settings",2,{});
  // ---------- Programming: Coding Gym (rebuilt Dec 12) ----------
  t("2026-12-12","prog",30,"Coding Gym: coding diagnostic","Sets your starting level in each topic by writing real code.",["Programming → Start diagnostic","8 short coding problems, one per topic","No hints during the diagnostic"],"#/prog?v=code&mode=diag",1,{exam:"prog-exam",practice:"8 coding problems"});
  t("2026-12-12","prog",60,"Coding Gym: Professor's Review — sections 1–3","Solve the review questions yourself in the editor.",["Programming → Professor's Review","Do 1.1–3.5 without hints first","Use the Reference panel freely (it's allowed on the exam)"],"#/prog?v=review",1,{exam:"prog-exam"});
  t("2026-12-13","prog",60,"Coding Gym: Professor's Review — sections 4–5 (IDLE + files)","Practise the IDLE statement sequences and file questions.",["Review questions 4.1–5.5","Try the IDLE shell with the scenarios from section 4"],"#/prog?v=review",1,{exam:"prog-exam"});
  t("2026-12-13","prog",60,"Coding Gym: Final Exam Simulation 1 (timed, 3 days before rule)","Exam conditions: no hints, feedback only after submitting.",["Programming → Final exam simulation → Practice final 1","Afterwards: start the targeted practice it suggests"],"#/prog?v=exam",1,{exam:"prog-exam",timed:true});
  t("2026-12-14","prog",60,"Coding Gym: Weakness mode","Fix the topics and mistakes the gym found.",["Programming → Weakness mode","Keep going until the session ends or 45 minutes pass"],"#/prog?v=code&mode=weak",1,{exam:"prog-exam"});
  t("2026-12-14","prog",60,"Coding Gym: Final Exam Simulation 2 + review","Readiness check the day before.",["Practice final 2 (timed)","Redo the questions you missed","Sleep"],"#/prog?v=exam",1,{exam:"prog-exam",timed:true});
  t("2026-12-15","prog",30,"Programming exam day: short warm-up","Reference sheet + 3 easy problems. No full exams.",["Read the reference sheet and data tables","Solve 3 Level 1–2 problems in Endless mode","Arrive early"],"#/prog?v=code&mode=endless",1,{exam:"prog-exam",start:"11:00"});
  FHQ.defaultTasks = T;
})();

FHQ.planWindow = {start:"2026-12-04", end:"2026-12-18"};

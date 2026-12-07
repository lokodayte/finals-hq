/* Visual, low-reading versions of each Exam III thinker.
   Short paraphrases only (no quotations); the full reading notes stay in philosophy.js.
   map.stages: premises → conclusion (a second stage builds on the first).
   objection.hits names the step it attacks; reply = the best answer to it. */
window.FHQ = window.FHQ || {};
FHQ.philVisual = {
  relativism: {
    icon: "🌍", short: "Relativism",
    big: "Is right and wrong the same everywhere — or does it depend on your culture?",
    scene: {ico: "🧳", text: "Two travellers. One says “whatever a culture approves is right there.” The other says “some things are wrong everywhere.”"},
    remember: ["Relativism: right = what your culture (or you) approves", "Objectivism: some moral truths hold for everyone", "Reformer’s dilemma: if culture decides right, every reformer (like King) is wrong by definition"],
    map: {stages: [{ps: ["Cultures disagree about morality", "If morality were objective, cultures would agree"], c: "So there is no objective morality"}],
      objection: {hits: "P2", text: "Disagreement doesn’t prove there’s no answer — one side can simply be wrong"},
      reply: "Relativist: then who gets to decide which side is wrong?"}
  },
  plato: {
    icon: "🚢", short: "Plato",
    big: "Ruling is a skill. Democracy hands the ship to people who can’t sail — and too much freedom ends in tyranny.",
    scene: {ico: "🧭", text: "Would you pick a ship’s pilot because they’re rich, or by a vote — or because they know how to sail?"},
    remember: ["Pilot analogy: choose rulers for skill, not wealth or popularity", "Cities decline: oligarchy → democracy → tyranny", "Endless freedom dissolves authority, so people accept a tyrant"],
    chain: [["💰", "Oligarchy", "rule by the rich"], ["🗳️", "Democracy", "freedom for all"], ["👑", "Tyranny", "one strongman"]],
    map: {stages: [{ps: ["Ruling well needs knowledge, like sailing a ship", "Oligarchy picks the rich; democracy treats everyone as equal — neither picks by knowledge", "Democracy’s endless freedom dissolves all authority"], c: "Democracy is unstable and slides into tyranny"}],
      objection: {hits: "P1", text: "Du Bois: the knowledge government needs — people’s own needs — is spread across everyone"},
      reply: "Plato-style reply: knowing your needs isn’t the same as knowing good policy"}
  },
  dubois: {
    icon: "👥", short: "Du Bois",
    big: "Shut a group out of power and government loses knowledge that only they have.",
    scene: {ico: "🏘️", text: "Only the people who live on a street know where it floods. Leave them out of the planning meeting and the plan fails."},
    remember: ["“Wisdom of all”: each group knows its own needs best", "Excluding groups makes government worse, not just unfair", "Give political power first — don’t make people wait for education"],
    map: {stages: [{ps: ["Good government needs to know everyone’s needs", "Each group knows its own needs best", "Excluding a group throws that knowledge away"], c: "Democracy must include everyone"}],
      objection: {hits: "P2", text: "Knowing your needs isn’t knowing which policy will fix them"},
      reply: "Du Bois: experts lack exactly this knowledge — and exclusion is what keeps people uneducated"}
  },
  mill: {
    icon: "🛡️", short: "Mill",
    big: "Society may limit your freedom only to stop you from harming others.",
    scene: {ico: "🍔", text: "Eating junk food mostly affects you → others may advise, not force. Driving drunk endangers others → society may stop you."},
    remember: ["Harm principle: only harm to OTHERS justifies coercion", "“For your own good” isn’t enough — persuade, don’t compel", "Tyranny of the majority includes social pressure, not only laws"],
    map: {stages: [{ps: ["Coercion is justified only to prevent harm to others", "Many actions mainly affect only yourself"], c: "Society may not coerce you there — even for your own good"}],
      objection: {hits: "P2", text: "Almost nothing affects only yourself"},
      reply: "Mill: what counts is what affects others directly and in the first instance"}
  },
  util: {
    icon: "⚖️", short: "Carritt",
    big: "Utilitarianism: do whatever produces the most good. Carritt: that ignores justice and rights.",
    scene: {ico: "🧑‍⚖️", text: "A sheriff could stop a riot by framing one innocent person. More total good — but clearly wrong."},
    remember: ["Utilitarianism: right = most total good (only consequences count)", "Carritt: it can’t explain justice, promises or fair punishment", "Rule utilitarianism tries to fix this: follow the rules that work best long-term"],
    map: {stages: [{ps: ["If utilitarianism is true, the right act produces the most total good", "Sometimes the most good requires a clearly wrong act (punishing an innocent, breaking a promise)"], c: "So utilitarianism is false — it forgets rights"}],
      objection: {hits: "P2", text: "Rule utilitarian: a rule against punishing innocents produces the most good in the long run"},
      reply: "Carritt: that either collapses back into act utility, or secretly relies on rights"}
  },
  virtue: {
    icon: "🎹", short: "Annas",
    big: "Being good is like a skill — practised, thoughtful, and part of living well.",
    scene: {ico: "🎹", text: "A pianist practises until playing is fluent — yet still thinks and keeps improving. Annas says virtue works the same way."},
    remember: ["Virtue = a reflective, stable disposition — not mindless habit", "Skill analogy: learned by practice plus understanding", "Living virtuously is part of flourishing (eudaimonia)"],
    map: {stages: [{ps: ["Virtues are learned and used like practical skills", "A skill involves understanding, not just habit"], c: "So virtue is reflective and can improve"}, {ps: ["Flourishing consists in exercising the virtues"], c: "So becoming virtuous is how you live well"}],
      objection: {hits: "the theory", text: "No clear guidance: “do what the virtuous person would do” — but who is that?"},
      reply: "Annas: like any skill, you start by learning from good examples, then reason for yourself"}
  },
  crito: {
    icon: "🏛️", short: "Crito",
    big: "Socrates refuses to escape prison: never do wrong — not even to someone who wronged you.",
    scene: {ico: "🔓", text: "Crito has bribed the guards; the escape is ready. Socrates asks only one thing: would escaping be just?"},
    remember: ["Never do wrong, even in return for wrong", "Persuade or obey: change the law by argument, or follow it", "Living in Athens all his life = an implicit agreement to its laws"],
    map: {stages: [{ps: ["Never do wrong, even in return for wrong", "Keep just agreements", "By staying in Athens, Socrates agreed to obey its laws (or persuade them)", "Escaping would break that agreement and harm the Laws"], c: "Socrates must not escape"}],
      objection: {hits: "P3", text: "Is staying really consent if leaving is hard?"},
      reply: "The Laws: he was free to leave, and could have proposed exile at his trial — he didn’t"}
  },
  mlk: {
    icon: "✊", short: "King",
    big: "Unjust laws don’t bind us — break them openly, peacefully, and accept the penalty.",
    scene: {ico: "🚶", text: "Marching without a permit to protest segregation: in the open, nonviolent, and ready to go to jail."},
    remember: ["Just law fits the moral law; unjust law degrades people", "Nonviolent action creates tension that forces negotiation", "Break unjust laws openly and accept the penalty — that respects law"],
    map: {stages: [{ps: ["We must obey just laws and disobey unjust ones", "Segregation laws degrade people and were imposed on a minority with no vote"], c: "So segregation laws are unjust"}, {ps: [], c: "It’s right to break them — openly, nonviolently, accepting the penalty"}],
      objection: {hits: "C", text: "Won’t breaking laws lead to chaos?"},
      reply: "King: openly accepting the penalty shows the highest respect for law"}
  },
  wolf: {
    icon: "✨", short: "Wolf",
    big: "A meaningful life = being actively engaged in projects that are actually worth something.",
    scene: {ico: "🛋️", text: "The Blob watches TV all day, content but disengaged → not meaningful. Someone devoted to a worthwhile project → meaningful."},
    remember: ["Meaning needs BOTH active engagement AND objective value", "Blob (passive), useless and bankrupt lives lack meaning", "Meaning is different from happiness and from morality"],
    map: {stages: [{ps: ["Passive or worthless lives seem meaningless, even when pleasant", "Engaged lives in worthwhile projects seem meaningful"], c: "Meaning = active engagement + objective value (+ some success)"}],
      objection: {hits: "C", text: "Who decides what’s “objectively valuable”? Isn’t that elitist?"},
      reply: "Wolf: we can be unsure about many cases and still see that some projects clearly matter more than others"}
  },
  death: {
    icon: "🕯️", short: "Death",
    big: "Epicurus: death can’t hurt you — you aren’t there. Deprivation view: it’s bad because it takes away future goods.",
    scene: {ico: "⏳", text: "Two blank stretches: before you were born, and after you die. Lucretius: if the first doesn’t scare you, why the second?"},
    remember: ["Epicurus: once dead, there is no one left to be harmed", "Lucretius’ symmetry: before-birth and after-death are alike", "Deprivation view: death is bad because it takes away the good life you’d have had"],
    map: {stages: [{ps: ["Something is bad for you only if you can experience it", "When dead, you experience nothing"], c: "So being dead isn’t bad for you"}],
      objection: {hits: "P1", text: "Unexperienced harms exist — a betrayal you never find out about still harms you"},
      reply: "Deprivation view: death harms by taking away the goods you would have had"}
  }
};

/* The big questions of Exam III, with each thinker’s answer side by side. */
FHQ.philBigQuestions = [
  {q: "Who should rule?", ico: "🏛️", a: [["plato", "Experts with ruling skill — not the rich, not everyone"], ["dubois", "Everyone — each group knows its own needs"], ["mill", "The people, but the majority mustn’t control private lives"]]},
  {q: "When may society limit your freedom?", ico: "🔒", a: [["mill", "Only to prevent harm to others"], ["plato", "Too much freedom destroys a city — so freedom needs limits"]]},
  {q: "Must you always obey the law?", ico: "📜", a: [["crito", "Yes — persuade the city or obey; never do wrong"], ["mlk", "No — unjust laws don’t bind; break them openly and accept the penalty"]]},
  {q: "What makes an action right?", ico: "✅", a: [["util", "Utilitarian: the best consequences. Carritt: no — justice and rights matter too"], ["virtue", "What a wise, virtuous person would do (character first)"], ["crito", "Never doing wrong — even in return for wrong"]]},
  {q: "Is morality the same for everyone?", ico: "🌍", a: [["relativism", "Relativist: no, it depends on culture. Objectivist: yes, some truths hold for all"], ["mlk", "Yes — a moral law stands above human laws"]]},
  {q: "What makes life meaningful — and is death bad?", ico: "✨", a: [["wolf", "Active engagement in projects of real value"], ["death", "Epicurus: death isn’t bad for you. Deprivation view: it is — it takes away future goods"]]}
];

/* Concept map: four themes, ten thinkers, labelled links. */
FHQ.philMap = {
  groups: [["Who rules & how free?", 30, 20, 400, 230, "#3b82f6"], ["What is right?", 460, 20, 410, 230, "#8b5cf6"], ["Law & protest", 30, 280, 400, 220, "#ef4444"], ["Life, meaning & death", 460, 280, 410, 220, "#10b981", "br"]],
  nodes: {plato: [110, 140], dubois: [330, 90], mill: [330, 200], util: [580, 90], virtue: [790, 165], relativism: [600, 200], crito: [130, 400], mlk: [330, 400], wolf: [600, 400], death: [790, 400]},
  edges: [["dubois", "plato", "replies to"], ["mill", "plato", "both fear democracy"], ["mill", "util", "liberty from utility"], ["util", "virtue", "alternative"], ["crito", "mlk", "obey vs. disobey"], ["mlk", "relativism", "moral law above culture"], ["virtue", "relativism", "answers relativism"], ["wolf", "virtue", "meaning ≠ morality"], ["wolf", "death", "death ends projects"], ["crito", "death", "calm about death", 160]]
};

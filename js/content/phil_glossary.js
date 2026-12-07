/* Philosophy Exam III — every definition you may be asked for.
   exam  = a precise sentence you can write on the exam.
   plain = the same idea in everyday words.
   ex    = a quick example (optional).
   m     = other ways the term appears in the notes (for tap-to-explain).
   All wording is paraphrase of the class notes in philosophy.js — no quotations. */
window.FHQ = window.FHQ || {};
FHQ.philGlossary = [
  /* ---------- general toolkit (any essay or short answer) ---------- */
  {t: "Argument", who: "general", exam: "A set of claims (premises) given as reasons to accept another claim (the conclusion).", plain: "Reasons → a point you want people to accept.", ex: "All people die; Socrates is a person; so Socrates will die."},
  {t: "Premise", who: "general", exam: "A claim offered as a reason in support of a conclusion.", plain: "One of the reasons.", m: ["premises"]},
  {t: "Conclusion", who: "general", exam: "The claim an argument tries to establish, supported by the premises.", plain: "The point the reasons lead to."},
  {t: "Valid", who: "general", exam: "An argument is valid if, assuming the premises are true, the conclusion must be true.", plain: "The steps connect properly — IF the reasons were true, the point would have to be true.", m: ["validity"]},
  {t: "Sound", who: "general", exam: "An argument is sound if it is valid and all its premises are actually true.", plain: "Good logic + true reasons.", m: ["soundness"]},
  {t: "Objection", who: "general", exam: "A reason to think an argument’s premise or conclusion is false, or that the reasoning fails.", plain: "A “but wait…” that attacks the argument.", m: ["objections"]},
  {t: "Reply", who: "general", exam: "A defender’s answer to an objection, showing it fails or can be handled.", plain: "The comeback to the “but wait…”.", m: ["replies", "response"]},
  {t: "Counterexample", who: "general", exam: "A case that shows a general claim is false.", plain: "One example that breaks a rule.", ex: "“All swans are white” — one black swan is a counterexample.", m: ["counterexamples"]},
  {t: "Thought experiment", who: "general", exam: "An imagined scenario used to test a theory against our judgments.", plain: "A “what if…” story used to test an idea.", ex: "The sheriff who frames an innocent person to stop a riot.", m: ["thought experiments"]},
  {t: "Intrinsic value", who: "general", exam: "Value something has in itself, as an end, not as a means to something else.", plain: "Good for its own sake.", ex: "Happiness (for a hedonist).", m: ["intrinsic good", "intrinsically"]},
  {t: "Instrumental value", who: "general", exam: "Value something has because it helps produce something else of value.", plain: "Good because of what it gets you.", ex: "Money.", m: ["instrumentally"]},

  /* ---------- relativism ---------- */
  {t: "Cultural relativism", who: "relativism", exam: "The view that an action is right if and only if the agent’s culture approves of it.", plain: "Right and wrong = whatever your culture says.", m: ["relativism", "relativist", "relativists"]},
  {t: "Subjectivism", who: "relativism", exam: "The view that an action is right if and only if the individual approves of it.", plain: "Right and wrong = whatever I personally feel.", m: ["subjectivist"]},
  {t: "Moral objectivism", who: "relativism", exam: "The view that at least some moral claims are true regardless of what any person or culture believes.", plain: "Some things really are right or wrong, no matter who disagrees.", m: ["objectivism", "objectivist", "objectivists"]},
  {t: "Argument from disagreement", who: "relativism", exam: "Cultures disagree about morality, so there is no objective moral truth.", plain: "“People disagree, so nobody is right.” (Weak: disagreement doesn’t show there’s no answer.)", ex: "People once disagreed about the Earth’s shape — there was still a right answer."},
  {t: "Tolerance argument", who: "relativism", exam: "We should be tolerant, so relativism is true. It is self-undermining: under relativism, “be tolerant” only holds in tolerant cultures.", plain: "“Be tolerant, so accept relativism” — but relativism can’t say tolerance is right for everyone."},
  {t: "Reformer’s dilemma", who: "relativism", exam: "If relativism is true, moral reformers who oppose their society’s norms (e.g. King) are wrong by definition.", plain: "Relativism would make every reformer wrong — which seems crazy.", m: ["reformer's dilemma"]},
  {t: "Moral progress", who: "relativism", exam: "Objection to relativism: if right = what a culture approves, moral change can only be change, never improvement.", plain: "Relativism can’t say ending slavery made things better — only different."},
  {t: "Self-undermining", who: "general", exam: "A view is self-undermining if accepting it gives you reason to reject it.", plain: "An idea that defeats itself."},

  /* ---------- Plato, Republic VIII ---------- */
  {t: "Aristocracy", who: "plato", exam: "Plato’s best regime: rule by the wise (those with knowledge of the good).", plain: "Rule by the wisest people.", m: ["aristocratic"]},
  {t: "Timocracy", who: "plato", exam: "Rule driven by love of honour — the first step of decline from aristocracy.", plain: "Rule by people who want glory."},
  {t: "Oligarchy", who: "plato", exam: "Rule by the wealthy; office depends on a property qualification.", plain: "Rule by the rich.", m: ["oligarchic", "oligarchies"]},
  {t: "Democracy (Plato)", who: "plato", exam: "Regime that arises when the poor win; its defining good is freedom, and it gives equality to equals and unequals alike.", plain: "Everyone free and equal — Plato thinks too free.", m: ["democracy", "democratic"]},
  {t: "Tyranny", who: "plato", exam: "Rule by one person who seizes power as the people’s ‘champion’; the excess of freedom turns into an excess of slavery.", plain: "One strongman rules everyone.", m: ["tyrant", "tyrants"]},
  {t: "Property qualification", who: "plato", exam: "A wealth requirement for holding office, the defining rule of oligarchy.", plain: "You must be rich enough to be allowed to rule."},
  {t: "Pilot analogy", who: "plato", exam: "We would not choose a ship’s pilot for wealth instead of skill, so we should not choose rulers that way either.", plain: "Pick a captain who can sail, not a rich one — same for rulers.", m: ["ship's pilot", "ship’s pilot"]},
  {t: "Two cities", who: "plato", exam: "Oligarchy splits one city into two — rich and poor — plotting against each other.", plain: "Rich vs poor: the city is divided."},
  {t: "Drones", who: "plato", exam: "The idle, impoverished people an oligarchy produces — stingless beggars and stinging criminals.", plain: "Poor, idle people — some beg, some commit crimes.", m: ["drone"]},
  {t: "Oligarchic person", who: "plato", exam: "A miserly person ruled by the desire for money, holding back other desires out of greed rather than reason.", plain: "Someone who only cares about saving money."},
  {t: "Democratic person", who: "plato", exam: "A person who treats all desires as equally valid and follows whatever desire comes along.", plain: "Someone who does whatever they feel like at the moment."},
  {t: "Smoke into fire", who: "plato", exam: "Plato’s image for tyranny: fleeing the ‘smoke’ of being ruled by free men, the people fall into the ‘fire’ of slavery to a tyrant.", plain: "Running from a small problem into a much worse one."},

  /* ---------- Du Bois ---------- */
  {t: "Wisdom of all", who: "dubois", exam: "Du Bois’s claim that every group has unique knowledge of its own needs, grievances and capacities, which good government needs.", plain: "Everyone knows something the government needs to know — about their own life.", m: ["wisdom of the masses"]},
  {t: "Education reversal", who: "dubois", exam: "Du Bois’s claim that political power produces education, not the other way round — so “educate first, then give the vote” is backwards.", plain: "Give people power and they get schools — not the other way around."},
  {t: "Benevolent guardianship", who: "dubois", exam: "Ruling over a group supposedly for its own good; Du Bois argues it fails because rulers neglect or exploit those they govern.", plain: "“We’ll decide for you, it’s for your own good” — it never works out.", m: ["guardianship", "guardians"]},
  {t: "Industrial democracy", who: "dubois", exam: "Extending democratic control into economic life, so workers have a say in industry.", plain: "Democracy at work, not just at the ballot box."},
  {t: "Disenfranchise", who: "dubois", exam: "To take away (or deny) someone’s right to vote.", plain: "Not letting someone vote.", m: ["disenfranchised", "disenfranchisement", "enfranchise", "enfranchised", "enfranchisement"]},

  /* ---------- Mill ---------- */
  {t: "Tyranny of the majority", who: "mill", exam: "Oppression of individuals or minorities by the majority, through law or through social pressure.", plain: "When most people bully the few.", ex: "A majority voting to ban a minority religion."},
  {t: "Social tyranny", who: "mill", exam: "Coercion by custom, opinion and stigma rather than by law; Mill thinks it can be even more enslaving.", plain: "Being forced to fit in by what others think, not by laws.", ex: "Being shunned for an unpopular lifestyle."},
  {t: "Harm principle", who: "mill", exam: "The only purpose for which power can rightfully be used over someone against their will is to prevent harm to others.", plain: "You can only stop people if they’re hurting someone else.", ex: "Ban drunk driving (harms others) — not junk food (harms only you)."},
  {t: "Paternalism", who: "mill", exam: "Interfering with someone’s liberty for their own good; Mill rejects it for competent adults.", plain: "Forcing someone “for their own good”, like a parent.", m: ["paternalistic"]},
  {t: "Self-regarding action", who: "mill", exam: "An action that directly affects mainly the agent; protected from coercion by the harm principle.", plain: "Something that mostly affects only you.", m: ["self-regarding"]},
  {t: "Sovereignty of the individual", who: "mill", exam: "Over their own body and mind, the individual is sovereign — they have final say.", plain: "You are the boss of your own body and mind.", m: ["sovereign", "sovereignty"]},
  {t: "Regions of liberty", who: "mill", exam: "Mill’s three protected areas: (1) thought, feeling and expressing opinions; (2) tastes and life plans; (3) uniting with others for purposes that don’t harm others.", plain: "Free to think and speak, to live your way, and to team up with others."},
  {t: "Utility in the largest sense", who: "mill", exam: "Mill’s justification for liberty: not natural rights, but the long-term interests of people as beings who can grow and progress.", plain: "Freedom is good because it helps people and society improve over time."},
  {t: "Coercion", who: "general", exam: "Forcing someone to act (or not act) against their will, by law, punishment or pressure.", plain: "Forcing someone.", m: ["coerce", "coerced", "coercive"]},

  /* ---------- Utilitarianism & Carritt ---------- */
  {t: "Consequentialism", who: "util", exam: "The view that whether an act is right depends only on its consequences.", plain: "Only the results matter.", m: ["consequentialist"]},
  {t: "Utilitarianism", who: "util", exam: "The consequentialist view that the right act is the one that produces the greatest total happiness (utility).", plain: "Do whatever makes the most total happiness.", m: ["utilitarian", "utilitarians"]},
  {t: "Utility", who: "util", exam: "The total amount of good (for hedonists: pleasure minus pain) an action produces.", plain: "How much happiness something creates."},
  {t: "Hedonism", who: "util", exam: "The view that pleasure is the only intrinsic good (and pain the only intrinsic bad).", plain: "Only pleasure is good in itself.", m: ["hedonistic", "hedonist"]},
  {t: "Higher vs lower pleasures", who: "util", exam: "Mill’s claim that pleasures differ in quality, not just quantity; Carritt says this means something besides pleasure decides value.", plain: "Some pleasures (poetry) count more than others (games)?", m: ["qualities of pleasure", "higher pleasures"]},
  {t: "Act (extreme) utilitarianism", who: "util", exam: "Judge each individual act by its own consequences.", plain: "Check every single action: does THIS one make the most happiness?", m: ["act utilitarianism", "extreme utilitarianism"]},
  {t: "Rule (restricted) utilitarianism", who: "util", exam: "Follow the rules whose general acceptance would produce the most utility.", plain: "Follow the rules that make things best when everyone follows them.", m: ["rule utilitarianism", "restricted utilitarianism", "rule utilitarian"]},
  {t: "Rule-worship", who: "util", exam: "Smart’s charge against rule utilitarianism: sticking to a rule when breaking it would be better is irrational.", plain: "Following a rule even when it clearly makes things worse."},
  {t: "Desert", who: "util", exam: "What someone deserves because of what they did; Carritt says punishment is justified by desert (guilt), not by results.", plain: "What you’ve earned — like punishment only if you’re guilty."},
  {t: "Distribution objection", who: "util", exam: "Carritt’s fatal objection: utilitarianism cares only about the total amount of good, not about whether it is shared justly.", plain: "Utilitarianism doesn’t care who gets the happiness — only how much there is.", m: ["distribution", "just distribution"]},
  {t: "Promise objection", who: "util", exam: "We are bound to keep a promise (e.g. to a dying companion) even if breaking it would produce slightly more good; obligation looks back to the promise, not only forward to results.", plain: "A promise counts even when breaking it would help a bit more.", m: ["fidelity"]},
  {t: "Punishment objection", who: "util", exam: "If only consequences mattered, punishing an innocent person as an example could be right if it deterred crime — but it clearly isn’t.", plain: "Utilitarianism could allow framing an innocent person. That’s wrong.", m: ["punish the innocent", "punishing an innocent"]},
  {t: "Deterrence", who: "util", exam: "Preventing future wrongdoing by making people fear punishment.", plain: "Scaring people out of doing crimes.", m: ["deter", "deterred", "deterrent"]},

  /* ---------- Annas, virtue ethics ---------- */
  {t: "Virtue ethics", who: "virtue", exam: "An approach to ethics centred on character: it asks what kind of person to be, and treats right action as what a virtuous person would do.", plain: "Ethics about being a good person, not just doing good acts."},
  {t: "Virtue", who: "virtue", exam: "A lasting, reflective disposition to act, feel and reason well — not a mindless habit.", plain: "A good character trait you understand and choose (like courage).", m: ["virtues", "virtuous"]},
  {t: "Disposition", who: "virtue", exam: "A settled tendency to act, feel or react in certain ways.", plain: "A habit-like tendency.", m: ["dispositions"]},
  {t: "Practical wisdom (phronesis)", who: "virtue", exam: "The ability to reason well about how to act in particular situations.", plain: "Knowing what to do in real life.", m: ["practical wisdom", "phronesis", "practical reasoning"]},
  {t: "Skill analogy", who: "virtue", exam: "Annas: virtue is learned like a practical skill (e.g. piano) — first by imitation and rules, then by understanding the reasons and adapting.", plain: "Becoming good is like learning piano: practise, then understand."},
  {t: "Need to learn / drive to aspire", who: "virtue", exam: "The two features virtue shares with skill: you must learn it, and you keep trying to get better.", plain: "You have to learn it, and you want to keep improving."},
  {t: "Eudaimonia", who: "virtue", exam: "Flourishing, living well — the final end of a human life; for Annas the virtues are central to it.", plain: "A truly good, thriving life.", m: ["flourishing", "flourish"]},
  {t: "Continence", who: "virtue", exam: "Doing the right thing while struggling against contrary desires (self-control), as opposed to full virtue, which has no inner conflict.", plain: "Doing right but having to fight yourself to do it.", m: ["self-controlled", "continent"]},
  {t: "Right action (virtue ethics)", who: "virtue", exam: "What a virtuous person would characteristically do in the circumstances (Hursthouse’s formulation).", plain: "Do what a really good person would do."},
  {t: "Situationism", who: "virtue", exam: "The view (Doris, Harman) that situations, not stable character traits, explain how people behave.", plain: "People act based on their situation, not their character.", m: ["situationist"]},

  /* ---------- Crito ---------- */
  {t: "Non-retaliation", who: "crito", exam: "Socrates’ principle that one must never do wrong, so never return wrong for wrong or harm for harm.", plain: "Never get revenge — two wrongs don’t make a right.", m: ["retaliate", "retaliation"]},
  {t: "Living well", who: "crito", exam: "Socrates: what matters is not living but living well, and living well means living justly/honourably.", plain: "A good life matters more than a long one."},
  {t: "Opinion of the many", who: "crito", exam: "Socrates: ignore what most people think; follow the one who knows, as an athlete follows the trainer.", plain: "Listen to experts, not to the crowd.", m: ["the many"]},
  {t: "The Laws (personified)", who: "crito", exam: "Socrates imagines Athens’ Laws speaking: they are like his parents and educators, and escaping would try to destroy them.", plain: "The laws “talk” to Socrates like parents would.", m: ["the laws", "speech of the laws"]},
  {t: "Implicit (tacit) consent", who: "crito", exam: "Agreement shown by staying and accepting benefits, rather than by an explicit promise.", plain: "Agreeing without saying it — just by staying.", ex: "Socrates stayed in Athens ~70 years when he could have left.", m: ["implicit agreement", "tacit consent", "implicit consent", "tacit"]},
  {t: "Persuade or obey", who: "crito", exam: "A citizen must either persuade the city that a law or verdict is unjust, or obey it.", plain: "Change the law by convincing people — or follow it."},
  {t: "Exile", who: "crito", exam: "Being forced to leave one’s city; Socrates could have proposed it at his trial but chose death instead.", plain: "Being sent away from your home city."},

  /* ---------- King ---------- */
  {t: "Nonviolent direct action", who: "mlk", exam: "Peaceful public protest that creates tension so a community that refused to negotiate must face the issue.", plain: "Peaceful protest that forces people to deal with a problem.", m: ["direct action"]},
  {t: "Four steps of a nonviolent campaign", who: "mlk", exam: "(1) Collect the facts to show injustice, (2) negotiate, (3) self-purification, (4) direct action.", plain: "Check facts → talk → prepare yourself → protest.", m: ["four steps"]},
  {t: "Self-purification", who: "mlk", exam: "Step 3 of King’s campaign: protesters prepare themselves to accept blows without retaliating.", plain: "Getting ready to stay peaceful even if attacked."},
  {t: "Creative tension", who: "mlk", exam: "The crisis nonviolent action creates, which forces a community to confront an injustice and negotiate.", plain: "Good pressure that makes people finally talk."},
  {t: "Moral law", who: "mlk", exam: "A higher standard of right (King draws on Augustine and Aquinas) by which human laws are judged just or unjust.", plain: "The rules of right and wrong that are above government laws.", m: ["law of god", "natural law"]},
  {t: "Just law", who: "mlk", exam: "A human law that agrees with the moral law and uplifts human personality.", plain: "A law that is actually fair.", m: ["just laws"]},
  {t: "Unjust law", who: "mlk", exam: "A law out of harmony with the moral law: it degrades human personality, or a majority imposes it on a minority without binding itself, or the minority had no part in making it.", plain: "A law that’s unfair — it treats people as less than human, or the people it affects had no say.", ex: "Segregation laws.", m: ["unjust laws"]},
  {t: "Unjust in application", who: "mlk", exam: "A law that is fair as written but used unfairly.", plain: "A fair rule used in an unfair way.", ex: "A parade-permit rule used to block peaceful protest."},
  {t: "Civil disobedience", who: "mlk", exam: "Breaking an unjust law openly, lovingly and nonviolently, while accepting the penalty.", plain: "Peacefully breaking an unfair law in public and accepting jail.", m: ["disobedience"]},
  {t: "Negative vs positive peace", who: "mlk", exam: "Negative peace is the absence of tension; positive peace is the presence of justice.", plain: "“Quiet” isn’t the same as “fair”.", m: ["negative peace", "positive peace"]},
  {t: "White moderate", who: "mlk", exam: "King’s great disappointment: those who prefer order to justice and tell protesters to wait.", plain: "People who agree in theory but say “not now, calm down”.", m: ["white moderates"]},
  {t: "Extremist (King)", who: "mlk", exam: "King accepts the label but asks what kind: an extremist for love and justice, or for hate.", plain: "Being “extreme” is fine — if it’s for love and justice.", m: ["extremist", "extremism"]},
  {t: "Segregation", who: "mlk", exam: "Legally separating people by race; King’s central example of an unjust law.", plain: "Laws that kept Black and white people apart."},

  /* ---------- Wolf ---------- */
  {t: "Meaningful life (Wolf)", who: "wolf", exam: "A life actively engaged in projects of positive (objective) value, and at least somewhat successful in them.", plain: "Caring deeply about something that’s actually worth caring about.", m: ["meaningful life", "meaning in life"]},
  {t: "Active engagement", who: "wolf", exam: "Being gripped and involved in what you do — the subjective half of meaning.", plain: "Really caring and being into it.", m: ["engagement", "engaged"]},
  {t: "Objective value", who: "wolf", exam: "Value that does not reduce to the person’s own liking — the objective half of meaning.", plain: "Worth something even apart from whether you like it.", m: ["objectively valuable", "positive value"]},
  {t: "The Blob", who: "wolf", exam: "Wolf’s example of a passive, disengaged life (e.g. watching TV all day) — it lacks engagement, so it lacks meaning.", plain: "Someone who just sits around and isn’t into anything.", m: ["blob"]},
  {t: "Useless life", who: "wolf", exam: "An engaged life spent on projects of little or no value — it lacks value.", plain: "Super into something pointless.", ex: "Counting blades of grass.", m: ["useless lives"]},
  {t: "Bankrupt life", who: "wolf", exam: "A life devoted to a project that fails or turns out to be worthless or based on an illusion.", plain: "Everything put into something that falls apart.", m: ["bankrupt lives"]},
  {t: "Alienated life", who: "wolf", exam: "Doing something of value without feeling engaged with it — lacks engagement.", plain: "Doing something worthwhile but feeling nothing about it.", m: ["alienated"]},
  {t: "Practical solipsism", who: "wolf", exam: "Living as if one’s own point of view were the only one that mattered.", plain: "Acting like you’re the only person who matters.", m: ["solipsism"]},
  {t: "Fitting fulfillment", who: "wolf", exam: "Wolf’s slogan: meaning arises when subjective attraction meets objective attractiveness.", plain: "Loving something that is actually lovable."},
  {t: "Pessimists (about meaning)", who: "wolf", exam: "Thinkers (e.g. Camus, Tolstoy, Taylor) who say that from a cosmic view nothing matters, so life is absurd; Wolf replies that cosmic significance is the wrong standard.", plain: "People who say nothing matters in the big picture. Wolf: “get over it”.", m: ["pessimist", "pessimists", "absurd"]},

  /* ---------- Death ---------- */
  {t: "Epicurean argument", who: "death", exam: "Epicurus: something is bad for you only if you can experience it; when dead you experience nothing; so death is nothing to us.", plain: "You can’t be hurt by death because you’re not there to feel it.", m: ["epicurus"]},
  {t: "Experience requirement", who: "death", exam: "The premise that something can harm you only if you experience it.", plain: "It can only hurt you if you feel it."},
  {t: "Symmetry argument", who: "death", exam: "Lucretius: the time before birth is like the time after death; we don’t regret the first, so we shouldn’t fear the second.", plain: "You didn’t mind not existing before birth — so why mind it after death?", m: ["symmetry", "lucretius"]},
  {t: "Deprivation account", who: "death", exam: "Death is bad for the one who dies because it takes away the goods they would have had (Nagel).", plain: "Death is bad because it takes away the good life you’d still have had.", m: ["deprivation", "deprives", "deprived"]},
  {t: "Unexperienced harm", who: "death", exam: "A harm you never find out about, such as betrayal behind your back — used against the experience requirement.", plain: "Something bad for you even if you never know it happened."},
  {t: "Timing problem", who: "death", exam: "If death is bad for you, when is it bad — before, at, or after death?", plain: "WHEN is death bad for you?"},
  {t: "Subject problem", who: "death", exam: "If the dead person no longer exists, who is harmed by death?", plain: "WHO gets hurt if you no longer exist?"},
  {t: "Prenatal / posthumous", who: "death", exam: "Prenatal = before birth; posthumous = after death.", plain: "Before you’re born / after you die.", m: ["prenatal", "posthumous"]}
];

/* Hard everyday words that show up in the notes and readings: tap any of them to see this. */
FHQ.philHardWords = {
  "abide": "follow, obey", "absurd": "pointless, makes no sense", "agent": "the person doing the action", "aspire": "try hard to become better", "aspiration": "a goal you work toward",
  "asymmetric": "not the same on both sides", "asymmetrically": "unequally, differently", "autonomy": "running your own life", "binding": "something you must obey",
  "characteristically": "typically, normally", "compartment": "a separate section", "compel": "force", "compelled": "forced", "comply": "obey", "conformity": "fitting in, doing what everyone does",
  "consent": "agreement", "convention": "a custom or usual way of doing things", "conventions": "customs", "cosmic": "about the whole universe", "criterion": "a test or rule for judging",
  "despotism": "rule by one person with total power", "dogmatic": "refusing to consider you might be wrong", "entreat": "beg, plead", "explicit": "said out loud, clearly stated",
  "faculties": "mental abilities", "grievances": "complaints about unfair treatment", "imposed": "forced on someone", "impoverished": "very poor", "inconsistent": "contradicting itself",
  "insatiably": "never satisfied, always wanting more", "integrated": "fitting together as one", "irrational": "not reasonable", "justified": "has good reasons behind it", "justify": "give good reasons for",
  "maximize": "make as big as possible", "maximizes": "makes as big as possible", "miserly": "greedy, hates spending money", "normative": "about what SHOULD be", "norms": "a society’s rules and expectations",
  "oppress": "treat cruelly and unfairly", "oppressed": "treated cruelly and unfairly", "ordinance": "a local law", "personified": "imagined as a person", "plausible": "believable",
  "posthumous": "after death", "prenatal": "before birth", "privileges": "special advantages", "regime": "a type of government", "regimes": "types of government",
  "remonstrate": "argue against, protest", "repugnant": "disgusting, unacceptable", "stigma": "shame or disapproval from others", "sufficient": "enough", "verdict": "a court’s decision",
  "verdicts": "court decisions", "warrant": "good reason, justification", "intuition": "a gut sense that something is right or wrong", "intuitions": "gut senses of right and wrong",
  "degrades": "treats as less than human", "degrade": "treat as less than human", "harmony": "agreement, fitting together", "enacting": "making a law", "enact": "make into law"
};

/* Plain-language walkthrough of each thinker: short sentences, one idea each. */
FHQ.philPlain = {
  relativism: ["Relativists say right and wrong depend on your culture (or on you).", "Objectivists say some things are right or wrong for everyone.", "Main argument for relativism: cultures disagree, so there’s no single truth.", "Problem: disagreement doesn’t mean nobody is right.", "Big objection: then reformers like King were wrong just for going against their society.", "Also: we couldn’t call slavery elsewhere wrong, and nothing could ever get better — only different."],
  plato: ["Plato thinks ruling is a skill, like steering a ship.", "Cities get worse step by step: rule by the wise → by the honour-loving → by the rich → by everyone → by a tyrant.", "Oligarchy (rule by the rich) picks leaders by money, not skill.", "This splits the city into rich vs poor, and creates poor, idle “drones”.", "Democracy comes when the poor win. Its big value is freedom.", "But freedom keeps growing until nobody respects any authority.", "Then a popular leader promises to protect the people — and becomes a tyrant."],
  dubois: ["People are often kept from voting because they’re called ignorant or “not ready”.", "Du Bois: only people themselves really know their own needs and problems.", "So if a government leaves a group out, it loses that knowledge and governs badly.", "That’s the “wisdom of all” — democracy needs everyone.", "Critics say: educate them first, then let them vote.", "Du Bois: it’s the reverse — groups with power get schools; excluded groups are kept ignorant.", "Ruling a group “for its own good” never works; the rulers neglect or use them."],
  mill: ["In a democracy, the majority can still bully the minority.", "It can do this by laws — or just by social pressure and shame.", "Mill’s harm principle: you may force someone only to stop them harming others.", "“It’s for your own good” is NOT enough. You can argue with people, but not force them.", "Over your own body and mind, you are the boss.", "Mill bases this on what helps people grow and progress — not on natural rights."],
  util: ["Utilitarianism: the right act is the one that makes the most total happiness.", "Only results matter — nothing else.", "Carritt says this leaves out things we know matter.", "Fairness: it only cares how much happiness there is, not who gets it.", "Promises: we should keep a promise even if breaking it helps a little more.", "Punishment: it could allow punishing an innocent person to scare others. That’s clearly wrong.", "So utilitarianism “forgot rights”.", "Rule utilitarians reply: follow the best rules (like “don’t punish the innocent”)."],
  virtue: ["Virtue ethics asks: what kind of person should I be?", "A virtue (like courage) is a lasting part of your character.", "But it’s not a mindless habit — you think about it and understand why.", "You learn it like a skill, like piano: first copy others, then understand, then improve.", "A truly virtuous person does the right thing without fighting themselves.", "Being virtuous is a big part of living a flourishing life.", "To critics who say people just follow the situation: real virtue is the reflective kind, not the kind those tests measured."],
  crito: ["Socrates is in prison, sentenced to death. His friend Crito has an escape ready.", "Socrates asks only: would escaping be just?", "Rule 1: never do wrong — not even to get back at someone.", "Rule 2: keep fair agreements.", "The Laws of Athens “speak”: they raised him like parents, so he can’t attack them.", "By living in Athens for 70 years, he silently agreed to obey its laws.", "A citizen must either convince the city a law is wrong, or obey it.", "So Socrates stays."],
  mlk: ["King is in jail. Local clergy said his protests were “unwise and untimely”.", "He replies: injustice anywhere threatens justice everywhere.", "Talks had failed, so peaceful protest was needed to create tension and force talks.", "“Wait” has almost always meant “never”.", "A just law matches the moral law. An unjust law treats people as less than human, or is forced on people who had no say.", "Unjust laws aren’t true laws — but break them openly, peacefully, and accept jail.", "His biggest disappointment: moderates who care more about order than justice."],
  wolf: ["Meaning is not the same as happiness, and not the same as being moral.", "A meaningful life needs two things together.", "1) You’re actively engaged — you really care.", "2) What you care about has real value — not just because you like it.", "Missing #1: the Blob (passive) or the alienated person.", "Missing #2: a useless life (into something pointless) or a bankrupt one (it fails).", "To “nothing matters in the big picture”, Wolf says: that’s the wrong standard."],
  death: ["Is being dead bad for the person who dies?", "Epicurus: no. It can only hurt you if you feel it, and when dead you feel nothing.", "Lucretius: before birth and after death are the same. You don’t mind the first, so why the second?", "Deprivation view: yes, death is bad because it takes away the good life you would have had.", "You can be harmed without knowing it — like being betrayed behind your back.", "Puzzles: WHEN is death bad for you? And WHO is harmed if you no longer exist?"]
};

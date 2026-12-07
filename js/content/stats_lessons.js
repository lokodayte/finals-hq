/* MATH 130 learning library. "prof" = taken from the professor's study guide / practice test;
   "supp" = supplementary explanation written for this app (not claimed to be required). */
window.FHQ = window.FHQ || {};

FHQ.statsScope = {
  confirmed: [
    "Sampling & experimental design: population vs sample, biased samples (selection/undercoverage, voluntary response, nonresponse), random sampling / SRS",
    "Statistic vs parameter (practice test Q4–Q5)",
    "Descriptive statistics: sample mean, sample variance (n − 1), sample standard deviation — computed by hand with deviations",
    "Probability rules: valid probability, complement, general addition rule, disjoint events",
    "Normal distributions: z-scores; left-tail, right-tail and between areas from a cumulative z-table",
    "Confidence intervals: one-proportion z-interval (check np̂ ≥ 10, n(1 − p̂) ≥ 10), t-interval for μ (σ unknown, df = n − 1), z-interval for μ (σ known); interpretation; effect of confidence level and n",
    "One-sample hypothesis tests: hypotheses, one-proportion z-test (conditions use p₀), one-sample t-test (df = n − 1), p-values for left/right/two-tailed tests, decision vs α, conclusion in context, never 'accept H₀'"
  ],
  style: [
    "Multi-part free-response problems (a), (b), (c) — show work and state/verify conditions",
    "Rounding: probabilities to 4 decimals, test statistics and confidence intervals to 3 decimals (unless told otherwise)",
    "Critical values are sometimes GIVEN (e.g. 'use t* = 1.690 for df = 35', 'use z* = 1.96')",
    "A p-value may be given to you for a t-test (practice Q11c) — you still must make the decision and write the conclusion",
    "True/False conceptual items about interpretation of confidence intervals and hypothesis tests",
    "Short written explanations: identify bias and explain the distortion; interpret an interval; justify disjointness with probabilities"
  ],
  difficulty: "Computation is routine (one formula per part). Points are lost on: wrong tail/doubling for p-values, using p̂ instead of p₀ in a test, dividing by n instead of n − 1, misreading the z-table for right tails, and writing conclusions that are not in context or that 'accept H₀'.",
  unknown: [
    "Exact exam length and number of questions (your calendar shows MATH EXAM Thu Dec 17, 8:00–9:00 AM — confirm room and time)",
    "Whether a formula sheet / notes are allowed, and whether z- and t-tables are provided",
    "Whether a calculator is allowed (assume yes, but confirm)",
    "Whether topics after hypothesis testing (e.g. two-sample tests, Type I/II errors) appear — they are NOT in the study guide, so this app treats them as out of scope"
  ]
};

FHQ.statsLessons = [
{
  id: "sampling", subject: "stats", chapter: "1. Sampling & Design", title: "Populations, samples & bias", source: "prof",
  simple: "The **population** is everyone you want to learn about. The **sample** is the smaller group you actually measure. A sample is only useful if it *represents* the population — chance (random selection) is how we get that.",
  detailed: "Statistics uses a sample to make claims about a population. If the way the sample is chosen systematically favours some outcomes, the sample is **biased**, and no amount of computation fixes it — confidence intervals and tests assume a *random* sample.\n\nThree biases named in your study guide:\n\n- **Selection / undercoverage**: some groups cannot (or are unlikely to) be chosen. *Landline-only phone polls miss younger adults.*\n- **Voluntary response**: people choose themselves. Those with strong opinions respond most. *Call-in polls, website pop-ups, emailed links anyone may answer.*\n- **Nonresponse**: people who WERE selected cannot be reached or refuse, and they differ from those who answer.\n\nA **simple random sample (SRS)** of size n gives every group of n individuals the same chance of being selected. Random selection removes *systematic* favouritism (it does not remove ordinary chance variation — that is what the margin of error measures).",
  definitions: [["Population","The entire group of individuals or items of interest."],["Sample","A subset of the population that is actually measured."],["Bias","A sampling method that systematically favours certain outcomes."],["Undercoverage","Part of the population is left out of, or under-represented in, the sampling process."],["Voluntary response bias","Participants self-select; strong opinions are over-represented."],["Nonresponse bias","Selected individuals don't respond, and they differ from responders."],["Simple random sample (SRS)","Every possible group of size n has an equal chance of being chosen."]],
  formulas: [],
  examples: [{title:"Professor's practice test Q1 (structure)", body:"An administrator emails a survey link to every undergraduate; 410 choose to reply.\n\n- Population: all undergraduates at the university. Sample: the 410 who replied.\n- Bias: **voluntary response** (also nonresponse) — students who care about the issue (e.g. heavy weekend studiers) are more likely to answer, so support is probably **over**estimated."}],
  mistakes: ["Calling the sample 'everyone who received the email' — the sample is who actually responded / was measured.", "Naming a bias but not explaining the DIRECTION of the distortion (over- or under-estimate) and WHY.", "Thinking a huge sample fixes bias. A voluntary sample of 100,000 is still biased."],
  strategy: ["Ask: *who chose who is in the sample?* If the respondents chose → voluntary response. If some people couldn't be chosen → undercoverage. If chosen people didn't answer → nonresponse.", "In explanations use the template: 'Because ___ are more likely to ___, the sample probably over/under-estimates ___.'"],
  summary: ["Population = everyone of interest; sample = who you measured.", "Bias = systematic, not fixed by larger n.", "3 named biases: undercoverage, voluntary response, nonresponse.", "Random selection (SRS) removes systematic bias."],
  topics: ["sampling"]
},
{
  id: "param-stat", subject: "stats", chapter: "1. Sampling & Design", title: "Statistic vs parameter", source: "prof",
  simple: "A **parameter** describes a whole population (usually unknown). A **statistic** describes a sample (you calculate it). **S**tatistic ↔ **S**ample, **P**arameter ↔ **P**opulation.",
  detailed: "Symbols: population mean **μ**, population proportion **p**, population SD **σ** are parameters. Sample mean **x̄**, sample proportion **p̂**, sample SD **s** are statistics. Inference uses statistics to estimate or test parameters. Hypotheses are always about parameters.\n\nThe deciding question is: *was this number computed from everyone in the population of interest, or from a subset?* Official records, a census, or 'all enrolled students' → parameter. 'A random sample of 150 patients' → statistic.",
  definitions: [["Parameter","Number describing a population (μ, p, σ)."],["Statistic","Number computed from a sample (x̄, p̂, s)."]],
  formulas: [],
  examples: [{title:"Practice test Q4 & Q5", body:"'Registrar records for the entire university: 38% are first-generation' → **parameter** (p = 0.38, whole population).\n\n'Random sample of 150 ER patients, average wait 47 minutes' → **statistic** (x̄ = 47)."}],
  mistakes: ["Deciding based on whether the number is a percentage or an average — both kinds can be either.", "Forgetting to justify: always say *what population* or *what sample* it came from."],
  strategy: ["Underline the words 'all', 'entire', 'records', 'census' (→ parameter) vs 'sample', 'surveyed', 'selected' (→ statistic)."],
  summary: ["Parameter: population, fixed, usually unknown (μ, p, σ).", "Statistic: sample, varies sample to sample (x̄, p̂, s)."],
  topics: ["param-stat"]
},
{
  id: "descriptive", subject: "stats", chapter: "2. Descriptive Statistics", title: "Mean, variance & standard deviation", source: "prof",
  simple: "The **mean** is the balance point (average). The **standard deviation** is roughly the typical distance of the data from the mean, in the data's own units. Variance is the SD squared.",
  detailed: "For a sample x₁ … xₙ:\n\n1. x̄ = Σxᵢ / n\n2. deviations (xᵢ − x̄) — they always add to 0 (a good check!)\n3. square each deviation\n4. s² = Σ(xᵢ − x̄)² / (n − 1)\n5. s = √s²\n\nWhy **n − 1**? Deviations are measured from x̄, which was itself computed from the same data, so the squared deviations are a little too small; dividing by n − 1 (the *degrees of freedom*) corrects this so s² is an unbiased estimate of σ².\n\nProperties worth knowing: the mean is pulled by outliers; adding a constant to every value shifts the mean but not s; s = 0 only when all values are equal; s has the same units as the data, s² has squared units.",
  definitions: [["Sample mean x̄","Sum of the observations divided by n."],["Deviation","xᵢ − x̄: how far one value is from the mean."],["Sample variance s²","Sum of squared deviations divided by n − 1."],["Sample standard deviation s","√s²; typical distance from the mean, original units."]],
  formulas: [{name:"Sample mean", f:"x̄ = Σxᵢ / n", when:"Centre of quantitative sample data.", why:"Balance point of the data."},{name:"Sample variance", f:"s² = Σ(xᵢ − x̄)² / (n − 1)", when:"Spread of sample data (step before s).", why:"Average squared deviation, using df = n − 1."},{name:"Sample SD", f:"s = √[Σ(xᵢ − x̄)² / (n − 1)]", when:"Spread in original units; used in t procedures (s/√n).", why:"Undo the squaring so units match the data."}],
  examples: [{title:"Professor's Q2: 12, 18, 15, 27, 13", body:"x̄ = 85/5 = 17. Deviations: −5, 1, −2, 10, −4 (sum 0 ✓). Squares: 25, 1, 4, 100, 16 → 146. s² = 146/4 = **36.5** min². s = √36.5 ≈ **6.042** min."}],
  mistakes: ["Dividing by n instead of n − 1.", "Forgetting to square the deviations (then they sum to 0).", "Reporting s² when s was asked (or vice-versa).", "Rounding x̄ heavily before computing deviations — keep at least 3–4 decimals."],
  strategy: ["Make a 3-column table: xᵢ | xᵢ − x̄ | (xᵢ − x̄)². Check the middle column sums to 0.", "On a calculator, verify with the 1-Var Stats function (Sx is the sample SD) if calculators are allowed."],
  summary: ["x̄ = Σx/n", "s² = Σ(x − x̄)²/(n − 1)", "s = √s²", "Deviations sum to 0; s ≥ 0; outliers inflate s."],
  topics: ["descriptive"]
},
{
  id: "probability", subject: "stats", chapter: "3. Probability & Normal", title: "Probability rules", source: "prof",
  simple: "Probabilities are between 0 and 1. 'Not A' is 1 − P(A). 'A or B' is P(A) + P(B) minus the overlap, so the overlap is not counted twice.",
  detailed: "**Complement:** P(Aᶜ) = 1 − P(A).\n\n**General addition rule:** P(A ∪ B) = P(A) + P(B) − P(A ∩ B). The subtraction removes the double-counted overlap.\n\n**Disjoint (mutually exclusive):** A and B cannot happen together, so P(A ∩ B) = 0 and P(A ∪ B) = P(A) + P(B).\n\nUseful consequences: P(neither A nor B) = 1 − P(A ∪ B). The rule can be rearranged to find an unknown: P(A ∩ B) = P(A) + P(B) − P(A ∪ B).\n\n⚠️ *Disjoint* is not the same as *independent* (independence is not in your study guide).",
  definitions: [["Complement Aᶜ","The event that A does not happen."],["Union A ∪ B","A or B or both."],["Intersection A ∩ B","A and B both happen."],["Disjoint","P(A ∩ B) = 0; the events cannot occur together."]],
  formulas: [{name:"Complement rule", f:"P(Aᶜ) = 1 − P(A)", when:"'not', 'at least one' style questions.", why:"An event and its complement cover all outcomes."},{name:"General addition rule", f:"P(A ∪ B) = P(A) + P(B) − P(A ∩ B)", when:"'A or B' when events can overlap.", why:"Removes the overlap counted twice."},{name:"Disjoint addition", f:"P(A ∪ B) = P(A) + P(B)", when:"Only if the events cannot both happen.", why:"Overlap is 0."}],
  examples: [{title:"Practice Q3", body:"P(M) = 0.62, P(S) = 0.48, P(M ∩ S) = 0.30.\n\n(a) P(Mᶜ) = 0.38. (b) P(M ∪ S) = 0.62 + 0.48 − 0.30 = 0.80. (c) Not disjoint since P(M ∩ S) = 0.30 ≠ 0."}],
  mistakes: ["Adding P(A) + P(B) without subtracting the overlap (can exceed 1!).", "Justifying 'not disjoint' with words only — the professor wants the probability P(A ∩ B) ≠ 0."],
  strategy: ["Draw a quick Venn diagram: put the overlap in first, then A-only = P(A) − P(A∩B), B-only, and 'neither' outside."],
  summary: ["0 ≤ P ≤ 1", "P(not A) = 1 − P(A)", "P(A or B) = P(A) + P(B) − P(A and B)", "Disjoint ⇔ P(A and B) = 0"],
  topics: ["probability"]
},
{
  id: "normal", subject: "stats", chapter: "3. Probability & Normal", title: "Normal distributions & the z-table", source: "prof",
  simple: "Turn any Normal value into a **z-score** (how many SDs from the mean), then read the area to the LEFT of z from the table.",
  detailed: "z = (x − μ)/σ. The cumulative z-table gives **P(Z ≤ z)** — the area to the LEFT.\n\n- **Less than:** read the table.\n- **Greater than:** 1 − table value.\n- **Between:** larger cumulative area − smaller cumulative area.\n- **Percentile (reverse):** find the area inside the table, read off z, then x = μ + zσ.\n\nRound z to 2 decimals for the table and give probabilities to 4 decimals (professor's convention). The curve is symmetric: P(Z ≤ −a) = P(Z ≥ a).",
  definitions: [["z-score","Number of standard deviations an observation is from the mean."],["Cumulative area","Area under the curve to the left of a value = proportion below it."],["Percentile","Value with a given proportion of the distribution below it."]],
  formulas: [{name:"Standardize", f:"z = (x − μ) / σ", when:"Any Normal probability question.", why:"Converts to the standard Normal N(0,1) so one table works."},{name:"Un-standardize", f:"x = μ + zσ", when:"Percentile / cutoff (reverse) questions.", why:"Solve the z formula for x."},{name:"Right tail", f:"P(Z ≥ z) = 1 − P(Z ≤ z)", when:"'more than', 'at least', 'exceeds'.", why:"Table gives left areas; total area is 1."},{name:"Between", f:"P(z₁ ≤ Z ≤ z₂) = P(Z ≤ z₂) − P(Z ≤ z₁)", when:"'between' questions.", why:"Remove the area left of the smaller value."}],
  examples: [{title:"Practice Q6 (μ = 74, σ = 8)", body:"P(X < 68): z = −0.75 → 0.2266.\nP(X > 86): z = 1.50 → 1 − 0.9332 = 0.0668.\nP(70 < X < 82): z = −0.50, 1.00 → 0.8413 − 0.3085 = 0.5328."}],
  mistakes: ["Using the table value directly for a 'greater than' question.", "Subtracting z-scores instead of areas for 'between'.", "Forgetting a negative sign on z for values below the mean.", "Rounding z to 1 decimal."],
  strategy: ["ALWAYS sketch the curve and shade the region first — it tells you which rule to use and whether the answer should be bigger or smaller than 0.5."],
  summary: ["z = (x − μ)/σ", "Table = area LEFT of z", "Right = 1 − left", "Between = big − small", "Reverse: area → z → x = μ + zσ"],
  topics: ["normal"]
},
{
  id: "ci-prop", subject: "stats", chapter: "4. Confidence Intervals", title: "Confidence interval for a proportion", source: "prof",
  simple: "Estimate a population percentage with a range: **p̂ ± z*·√(p̂(1 − p̂)/n)**.",
  detailed: "**Structure:** point estimate ± (critical value) × (standard error).\n\n**Steps:**\n1. p̂ = x/n.\n2. Conditions: random sample; **np̂ ≥ 10 and n(1 − p̂) ≥ 10** (use p̂ here — there is no p₀ in an interval).\n3. SE = √(p̂(1 − p̂)/n).\n4. ME = z*·SE with z* = 1.645 (90%), 1.96 (95%), 2.576 (99%).\n5. Interval (p̂ − ME, p̂ + ME), rounded to 3 decimals.\n6. Interpret: 'We are C% confident that the true proportion of [population] who [variable] is between __ and __.'",
  definitions: [["p̂","Sample proportion x/n — the point estimate."],["Standard error","Estimated SD of the statistic: √(p̂(1 − p̂)/n)."],["Margin of error (ME)","Critical value × SE; half the interval width."],["z*","Critical value: middle C% of N(0,1) lies between −z* and z*."]],
  formulas: [{name:"One-proportion z-interval", f:"p̂ ± z*·√(p̂(1 − p̂)/n)", when:"Estimate an unknown population proportion from a random sample with np̂ ≥ 10 and n(1 − p̂) ≥ 10.", why:"p̂ is approximately Normal with SD √(p(1−p)/n); we estimate p by p̂."}],
  examples: [{title:"Practice Q7", body:"n = 250, x = 145 → p̂ = 0.58. Conditions: 145 ≥ 10, 105 ≥ 10. SE = √(0.58·0.42/250) = 0.0312. ME = 1.96(0.0312) = 0.061. CI (0.519, 0.641)."}],
  mistakes: ["Using p₀ in the SE (that's for TESTS).", "Checking 'n ≥ 30' instead of the large-counts condition.", "Interpreting as 'probability' or as describing the sample."],
  strategy: ["Write the four labelled lines: p̂, conditions, SE, interval — partial credit lives in those lines."],
  summary: ["p̂ ± z*√(p̂(1 − p̂)/n)", "Conditions: random, np̂ ≥ 10, n(1 − p̂) ≥ 10", "z*: 1.645 / 1.96 / 2.576"],
  topics: ["ci-prop"]
},
{
  id: "ci-mean", subject: "stats", chapter: "4. Confidence Intervals", title: "Confidence interval for a mean (t and z)", source: "prof",
  simple: "Estimate a population mean: **x̄ ± t*·s/√n** with df = n − 1. If σ (the population SD) is *known*, use z* and σ instead.",
  detailed: "**σ unknown (the usual case):** x̄ ± t*·(s/√n), df = n − 1, t* from the t-table.\n\n**σ known:** x̄ ± z*·(σ/√n).\n\n**Conditions:** random sample AND (n ≥ 30 OR population approximately Normal).\n\nThe t critical value is larger than z* for small df because estimating σ with s adds uncertainty. As df grows, t* → z*.\n\nInterpretation: 'We are C% confident that the true mean [variable] of all [population] is between __ and __ [units].'",
  definitions: [["t*","Critical value from the t-distribution with df = n − 1."],["Degrees of freedom","n − 1 for one-sample t procedures."],["Standard error of x̄","s/√n (or σ/√n if σ known)."]],
  formulas: [{name:"One-sample t-interval", f:"x̄ ± t*·{s/√n},  df = n − 1", when:"Estimate μ when σ is unknown (almost always).", why:"(x̄ − μ)/(s/√n) follows a t-distribution with n − 1 df."},{name:"z-interval for μ", f:"x̄ ± z*·{σ/√n}", when:"σ is known (stated as known from long experience/population).", why:"(x̄ − μ)/(σ/√n) is standard Normal."}],
  examples: [{title:"Practice Q8", body:"n = 36, x̄ = 42.5, s = 4.8, 90% with t* = 1.690 (df 35). SE = 4.8/6 = 0.80. ME = 1.690 × 0.80 = 1.352. CI (41.148, 43.852) hours."}],
  mistakes: ["Using df = n.", "Using z* when σ is unknown.", "Using s instead of s/√n.", "Forgetting units in the interpretation."],
  strategy: ["Look for the word *σ known* / *population standard deviation*. If you only have s from the sample → t."],
  summary: ["σ unknown: x̄ ± t*·s/√n, df = n − 1", "σ known: x̄ ± z*·σ/√n", "Conditions: random + (n ≥ 30 or Normal)"],
  topics: ["ci-mean","t-dist"]
},
{
  id: "ci-interp", subject: "stats", chapter: "4. Confidence Intervals", title: "Interpreting intervals & what changes their width", source: "prof",
  simple: "'95% confident' describes the **method**: about 95% of intervals built this way capture the true value. It is NOT a 95% probability for one computed interval.",
  detailed: "**Correct interpretation:** We are C% confident that the true [parameter in context] is between L and U.\n\n**Confidence level meaning:** If we repeated random sampling many times and built an interval each time, about C% of those intervals would contain the parameter. A computed interval either contains the parameter or not.\n\n**Width (margin of error) gets smaller when:**\n- n increases (SE has √n in the denominator — quadrupling n halves ME);\n- the confidence level decreases (smaller critical value).\n\n**Width gets larger when** confidence increases or there is more variability (bigger s).\n\nThe margin of error only covers *random sampling error* — not bias.",
  definitions: [["Confidence level","Long-run proportion of intervals that capture the parameter."],["Margin of error","Half-width of the interval."]],
  formulas: [{name:"Width", f:"width = 2 × ME", when:"Comparing intervals; working backwards.", why:"Interval is estimate ± ME."},{name:"Reverse", f:"estimate = (L + U)/2,  ME = (U − L)/2", when:"Given an interval, recover the pieces.", why:"Interval is symmetric around the estimate."}],
  examples: [{title:"Practice Q8(b), Q9", body:"Narrower interval without changing n → lower confidence (80%). 'A 95% CI means 0.95 probability μ is inside this interval' → False. 'Increasing n narrows the interval' → True."}],
  mistakes: ["Saying 'probability' about a computed interval.", "Interpreting the interval as a range for individual observations.", "Thinking higher confidence = more precise."],
  strategy: ["Memorize one perfect interpretation sentence and fill in the blanks every time."],
  summary: ["'C% confident' ≠ 'C% probability'", "↑n → narrower", "↑confidence → wider", "ME ignores bias"],
  topics: ["ci-interp"]
},
{
  id: "ht-setup", subject: "stats", chapter: "5. Hypothesis Testing", title: "Writing hypotheses & choosing the tail", source: "prof",
  simple: "**H₀** is the 'nothing changed / claim is right' statement and always has '='. **Hₐ** is what the researcher suspects (<, >, or ≠). Both are about the population parameter.",
  detailed: "1. Identify the parameter: μ (mean of a quantitative variable) or p (proportion of a categorical outcome). Define it in words.\n2. H₀: parameter = claimed/historical value.\n3. Hₐ direction from the research question:\n   - 'increased', 'more than', 'higher', 'exceeds' → **>** (right-tailed)\n   - 'decreased', 'less', 'fewer', 'underfilled', 'lower' → **<** (left-tailed)\n   - 'different', 'changed', 'not equal' → **≠** (two-tailed)\n\nThe direction must be decided from the question **before** looking at the data.",
  definitions: [["Null hypothesis H₀","Statement of no effect / status quo; contains '='."],["Alternative hypothesis Hₐ","What the researcher suspects: <, >, or ≠."],["One-tailed test","Hₐ uses < or >."],["Two-tailed test","Hₐ uses ≠."]],
  formulas: [],
  examples: [{title:"Practice Q10 & Q11", body:"Cold drinks 'increased' from 40% → H₀: p = 0.40, Hₐ: p > 0.40.\nCereal 'underfilled' from 16.0 oz → H₀: μ = 16.0, Hₐ: μ < 16.0."}],
  mistakes: ["Writing hypotheses with x̄ or p̂.", "Putting the inequality in H₀.", "Choosing the tail by looking at whether the sample came out above or below."],
  strategy: ["Circle the direction word in the question. Write 'where p is the true proportion of …' after your hypotheses for full credit."],
  summary: ["H₀ has =", "Hₐ: < / > / ≠ from wording", "Parameters only (μ, p)"],
  topics: ["ht-setup"]
},
{
  id: "ht-prop", subject: "stats", chapter: "5. Hypothesis Testing", title: "One-proportion z-test", source: "prof",
  simple: "Measure how many standard errors p̂ is from the claimed p₀: **z = (p̂ − p₀)/√(p₀(1 − p₀)/n)**, then find the tail area.",
  detailed: "**Four steps (study guide):**\n1. **State** H₀: p = p₀ and Hₐ.\n2. **Check & compute:** random sample, **np₀ ≥ 10 and n(1 − p₀) ≥ 10** (use p₀ — we assume H₀ true). z = (p̂ − p₀)/√(p₀(1 − p₀)/n).\n3. **p-value:** left-tailed = area left of z; right-tailed = area right of z; two-tailed = 2 × (one tail beyond |z|).\n4. **Decide & conclude:** p-value ≤ α → reject H₀: convincing evidence for Hₐ (in context). p-value > α → fail to reject H₀: not convincing evidence for Hₐ.",
  definitions: [["p₀","The hypothesized value of p in H₀."],["Test statistic","Standardized distance between the statistic and the null value."],["p-value","P(result at least as extreme as observed | H₀ true)."],["α","Significance level: the cutoff for 'rare enough', chosen in advance."]],
  formulas: [{name:"One-proportion z statistic", f:"z = (p̂ − p₀) / √(p₀(1 − p₀)/n)", when:"Testing a claim about a population proportion.", why:"Under H₀, p̂ is approximately Normal with mean p₀ and SD √(p₀(1 − p₀)/n)."}],
  examples: [{title:"Practice Q10", body:"p₀ = 0.40, n = 120, x = 57 → p̂ = 0.475. np₀ = 48, n(1−p₀) = 72 ✓. z = 0.075/0.04472 ≈ 1.677. Right-tailed: P(Z ≥ 1.68) = 0.0465 ≤ 0.05 → reject H₀: convincing evidence the proportion of cold-drink orders increased above 40%."}],
  mistakes: ["Using p̂ in the SE.", "Not doubling for two-tailed.", "For left-tailed with positive z, reporting a tiny p-value (it is actually > 0.5)."],
  strategy: ["Sketch the null curve, mark z, shade according to Hₐ — the shaded area IS the p-value."],
  summary: ["Conditions with p₀", "z = (p̂ − p₀)/√(p₀q₀/n)", "p-value by tail", "Compare with α; conclude in context"],
  topics: ["ht-prop"]
},
{
  id: "ht-mean", subject: "stats", chapter: "5. Hypothesis Testing", title: "One-sample t-test", source: "prof",
  simple: "**t = (x̄ − μ₀)/(s/√n)** with df = n − 1. Compare t with a critical value, or find the p-value range from the t-table.",
  detailed: "Conditions: random sample and (n ≥ 30 or Normal population). σ unknown → t.\n\n**Critical-value approach:** reject H₀ if t falls in the rejection region:\n- right-tailed: t > t* (area α in the upper tail)\n- left-tailed: t < −t*\n- two-tailed: |t| > t* (area α/2 in EACH tail)\n\n**p-value approach with a table:** find where |t| falls between two table values in the df row; the p-value lies between the corresponding tail areas (double them for two-tailed).\n\nBoth approaches always give the same decision.",
  definitions: [["μ₀","Hypothesized mean in H₀."],["Rejection region","Values of the test statistic that lead to rejecting H₀."],["Critical value","Boundary of the rejection region."]],
  formulas: [{name:"One-sample t statistic", f:"t = (x̄ − μ₀) / (s/√n),  df = n − 1", when:"Testing a claim about μ with σ unknown.", why:"Standardizes x̄ using the estimated standard error."}],
  examples: [{title:"Practice Q11", body:"μ₀ = 16.0, n = 32, x̄ = 15.65, s = 0.85. t = −0.35/0.15026 ≈ −2.329, df = 31. p ≈ 0.0133 > α = 0.01 → fail to reject H₀: not convincing evidence at the 1% level that the mean is below 16.0 oz. (At α = 0.05 we would reject — α matters!)"}],
  mistakes: ["df = n.", "Using α (not α/2) per tail in two-tailed tests.", "Concluding 'reject' just because x̄ ≠ μ₀."],
  strategy: ["When a p-value is given (like Q11c), skip straight to: compare with α → decision → context sentence."],
  summary: ["t = (x̄ − μ₀)/(s/√n)", "df = n − 1", "Two-tailed: α/2 each tail", "Same decision by p-value or critical value"],
  topics: ["ht-mean"]
},
{
  id: "ht-decision", subject: "stats", chapter: "5. Hypothesis Testing", title: "p-values, decisions & conclusions in context", source: "prof",
  simple: "Small p-value (≤ α) → the data would be surprising if H₀ were true → **reject H₀**. Large p-value → **fail to reject H₀** (not enough evidence). Never 'accept' H₀.",
  detailed: "**What a p-value is:** the probability, *assuming H₀ is true*, of getting a test statistic at least as extreme (in the direction of Hₐ) as the one observed.\n\n**What it is NOT:** the probability that H₀ is true; the probability the result is due to chance alone.\n\n**Decision rule:** p ≤ α → reject H₀. p > α → fail to reject H₀.\n\n**Conclusion template:**\n- Reject: 'Because the p-value (__) ≤ α = __, we reject H₀. There is convincing evidence that [Hₐ in context, about the population parameter].'\n- Fail: 'Because the p-value (__) > α = __, we fail to reject H₀. There is not convincing evidence that [Hₐ in context].'\n\nA two-tailed p-value is twice the one-tailed value for the same statistic. Rejecting at α = 0.01 implies rejecting at 0.05, not vice-versa.",
  definitions: [["Statistically significant","p-value ≤ α."],["Fail to reject H₀","Insufficient evidence for Hₐ — not proof of H₀."]],
  formulas: [{name:"p-value by tail", f:"Left-tailed: ⟪P(T ≤ t)⟫  ·  Right-tailed: ⟪P(T ≥ t)⟫  ·  Two-tailed: ⟪2·P(T ≥ |t|)⟫", when:"After computing z or t.", why:"Extreme means 'in the direction of Hₐ'."}],
  examples: [{title:"Practice Q12", body:"(a) Hypotheses about statistics → False. (b) Fail to reject proves H₀ → False. (c) Two-tailed p doubles one-tailed → True."}],
  mistakes: ["'Accept H₀' / 'proves H₀'.", "Conclusion without context or about the sample ('p̂ is greater…').", "Treating p as P(H₀ true)."],
  strategy: ["Every conclusion has 3 ingredients: comparison (p vs α), decision (reject / fail to reject), context about the PARAMETER (Hₐ wording)."],
  summary: ["p ≤ α → reject; p > α → fail to reject", "Never accept H₀", "Context + parameter in conclusion", "Two-tailed = 2 × one tail"],
  topics: ["ht-decision"]
},
{
  id: "t-dist", subject: "stats", chapter: "5. Hypothesis Testing", title: "t-distributions, df & reading tables", source: "mixed",
  simple: "The t-distribution looks like the Normal curve but with **thicker tails**; which t-curve you use depends on **df = n − 1**. More df → closer to Normal.",
  detailed: "We use t because σ is replaced by s. Every t-curve is symmetric about 0. Smaller df → heavier tails → larger critical values (e.g. 95%: df 5 → 2.571, df 30 → 2.042, ∞ → 1.960).\n\n**Reading a t-table (typical layout):** rows = df; columns = upper-tail area (0.10, 0.05, 0.025, 0.01, 0.005) and/or confidence level (80%, 90%, 95%, 98%, 99%).\n- For a C% interval: column with upper-tail area (1 − C)/2.\n- For a right/left-tailed test at α: column α.\n- For a two-tailed test at α: column α/2.\n\nIf your df is not in the table, the conservative choice is the next *smaller* df (larger t*). (The in-app table lists every df 1–100.)",
  definitions: [["t-distribution","Symmetric, bell-shaped, heavier tails than N(0,1); family indexed by df."],["Degrees of freedom","n − 1 for one-sample mean procedures."]],
  formulas: [{name:"df", f:"df = n − 1", when:"Any one-sample t procedure.", why:"One df is 'used up' estimating x̄."}],
  examples: [{title:"Bracketing a p-value", body:"t = 2.40, df = 15: the row shows 2.131 (0.025) and 2.602 (0.01). So 0.01 < p < 0.025 one-tailed, 0.02 < p < 0.05 two-tailed."}],
  mistakes: ["Reading the 95% column for a one-tailed α = 0.05 test (use upper-tail area 0.05 → 1.7xx, not 2.0xx).", "Not doubling the bracket for two-tailed tests."],
  strategy: ["Write the upper-tail area you need BEFORE opening the table."],
  summary: ["t has heavier tails", "df = n − 1", "↑df → t* ↓ → z*", "Two-tailed: α/2 column"],
  topics: ["t-dist"]
},
{
  id: "method-choice", subject: "stats", chapter: "6. Putting it together", title: "Choosing the right procedure", source: "supp",
  simple: "Ask three questions: **proportion or mean? estimate or test? is σ known?** That picks the method.",
  detailed: "| Situation | Procedure |\n|---|---|\n| Categorical outcome, estimate % | one-proportion z-interval |\n| Categorical outcome, test a claimed % | one-proportion z-test |\n| Quantitative, estimate mean, σ unknown | t-interval |\n| Quantitative, test claimed mean, σ unknown | t-test |\n| Quantitative, σ known | z-interval / z-test for μ |\n| Data on the whole population | no inference — just describe |\n\nClues: 'percent / proportion / fraction of' → p. 'average / mean amount' → μ. 'Estimate / range of plausible values' → interval. 'Is there evidence / claim / has it changed' → test.",
  definitions: [],
  formulas: [],
  examples: [{title:"Quick sort", body:"'Do more than half of voters favour…' → proportion + test. 'Estimate the average sugar content…' → mean + interval (σ unknown → t)."}],
  mistakes: ["Using a t procedure for a yes/no outcome.", "Doing inference on census data."],
  strategy: ["Before calculating anything, write: parameter = ___, procedure = ___."],
  summary: ["Proportion vs mean", "Interval vs test", "σ known? → z; else t", "Census → no inference"],
  topics: ["method-choice"]
}
];

FHQ.statsTopics = {
  "sampling": "Sampling & bias", "param-stat": "Statistic vs parameter", "descriptive": "Mean, variance, SD", "probability": "Probability rules",
  "normal": "Normal & z-table", "ci-prop": "CI for a proportion", "ci-mean": "CI for a mean", "ci-interp": "Interpreting CIs",
  "ht-setup": "Writing hypotheses", "ht-prop": "Proportion z-test", "ht-mean": "One-sample t-test", "ht-decision": "p-values & conclusions",
  "t-dist": "t-distribution & tables", "method-choice": "Choosing the method"
};
FHQ.statsWeakFocus = ["ht-setup","ht-prop","ht-mean","ht-decision","t-dist"];

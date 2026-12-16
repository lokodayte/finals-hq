/* Targeted Statistics Trials 1–3: the supplied statistics_trial_tests.json, unchanged, turned into
   Exam Center questions (ids "st-trial-T1Q01" …) and three timed simulations. Grading uses the existing
   number grader with each field's own absolute_tolerance; "probability" fields also accept 4.32%. */
(function () {
  var F = FHQ, SRC = {
 "schema_version": 1,
 "grading_notes": "Numeric absolute tolerance is per field; probability answers may also be entered as explicit percentages. Grade each field independently. Keep solutions hidden until submission.",
 "tests": [
  {
   "id": "stats-targeted-1",
   "title": "Targeted Statistics Trial 1",
   "questions": [
    {
     "id": "T1Q01",
     "prompt": "Individual scores are normally distributed with mean 75 and SD 10. Find the z-score and probability a randomly selected score exceeds 78.",
     "fields": [
      {
       "label": "z",
       "type": "number",
       "answer": 0.3,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.382088578,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "z=(78-75)/10=0.300000; P=1-Phi(z)=0.382089."
    },
    {
     "id": "T1Q02",
     "prompt": "From the same normal population (mean 75, SD 10), take a random sample of 25. Find the standard error and probability the sample average is below 78.",
     "fields": [
      {
       "label": "SE",
       "type": "number",
       "answer": 2.0,
       "absolute_tolerance": 0.01
      },
      {
       "label": "z",
       "type": "number",
       "answer": 1.5,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.933192799,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "SE=10/sqrt(25); z=(78-75)/SE=1.500000; Phi(z)=0.933193."
    },
    {
     "id": "T1Q03",
     "prompt": "A normal population has mean 75 and SD 10. Find the probability an individual value is between 70 and 85.",
     "fields": [
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.532807207,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "Lower z=-0.5; upper z=1; subtract the two left-tail probabilities."
    },
    {
     "id": "T1Q04",
     "prompt": "A population proportion is 0.5. A random sample of 250 is drawn independently. Find the standard error of the sample proportion and probability the sample proportion exceeds 0.580. Use the normal approximation without continuity correction.",
     "fields": [
      {
       "label": "SE",
       "type": "number",
       "answer": 0.031622777,
       "absolute_tolerance": 0.0005
      },
      {
       "label": "z",
       "type": "number",
       "answer": 2.529822128,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.005706018,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "SE=sqrt(p(1-p)/n)=0.031623; z=(0.580-0.5)/SE; use right tail."
    },
    {
     "id": "T1Q05",
     "prompt": "A random sample of 25 from a normal population has mean 78. Population SD is known to be 10. Construct a 95% confidence interval for the population mean.",
     "fields": [
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z interval",
        "t interval",
        "proportion interval"
       ],
       "answer": "z interval"
      },
      {
       "label": "Margin of error",
       "type": "number",
       "answer": 3.919927969,
       "absolute_tolerance": 0.03
      },
      {
       "label": "Lower",
       "type": "number",
       "answer": 74.080072031,
       "absolute_tolerance": 0.03
      },
      {
       "label": "Upper",
       "type": "number",
       "answer": 81.919927969,
       "absolute_tolerance": 0.03
      }
     ],
     "worked_solution": "z*=1.959964; ME=z*10/sqrt(25)=3.919928; interval=74.080072 to 81.919928."
    },
    {
     "id": "T1Q06",
     "prompt": "A random sample of 25 from a normal population has mean 78 and sample SD 10. Population SD is unknown. Construct a 95% confidence interval for the population mean.",
     "fields": [
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z interval",
        "t interval",
        "proportion interval"
       ],
       "answer": "t interval"
      },
      {
       "label": "df",
       "type": "number",
       "answer": 24.0,
       "absolute_tolerance": 0
      },
      {
       "label": "Lower",
       "type": "number",
       "answer": 73.872202877,
       "absolute_tolerance": 0.03
      },
      {
       "label": "Upper",
       "type": "number",
       "answer": 82.127797123,
       "absolute_tolerance": 0.03
      }
     ],
     "worked_solution": "df=24; t*=2.063899; ME=4.127797; interval=73.872203 to 82.127797."
    },
    {
     "id": "T1Q07",
     "prompt": "In a random sample of 250 residents from a town of 10000, 145 support a proposal. Check the success/failure counts and construct a 95% confidence interval for the population proportion.",
     "fields": [
      {
       "label": "Successes",
       "type": "number",
       "answer": 145.0,
       "absolute_tolerance": 0
      },
      {
       "label": "Failures",
       "type": "number",
       "answer": 105.0,
       "absolute_tolerance": 0
      },
      {
       "label": "Sample proportion",
       "type": "number",
       "answer": 0.58,
       "absolute_tolerance": 0.0005
      },
      {
       "label": "Lower",
       "type": "probability",
       "answer": 0.518818978,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Upper",
       "type": "probability",
       "answer": 0.641181022,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "Random; sample below 10% of population; both counts >=10. p-hat=0.58; ME=0.061181; interval=0.518819 to 0.641181."
    },
    {
     "id": "T1Q08",
     "prompt": "A random sample of 25 from a normal population has mean 78 and known population SD 10. Test the claim that the population mean differs from 75 at alpha=0.05.",
     "fields": [
      {
       "label": "Alternative",
       "type": "choice",
       "options": [
        "less than",
        "greater than",
        "not equal"
       ],
       "answer": "not equal"
      },
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z test",
        "t test"
       ],
       "answer": "z test"
      },
      {
       "label": "Test statistic",
       "type": "number",
       "answer": 1.5,
       "absolute_tolerance": 0.01
      },
      {
       "label": "p-value",
       "type": "probability",
       "answer": 0.133614403,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Decision",
       "type": "choice",
       "options": [
        "Reject H0",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "H0: mu=75; Ha: mu != 75; statistic=1.500000; two-sided p=0.133614; Fail to reject H0."
    },
    {
     "id": "T1Q09",
     "prompt": "A random sample of 25 from a normal population has mean 78 and sample SD 10. Test the claim that the population mean differs from 75 at alpha=0.05.",
     "fields": [
      {
       "label": "Alternative",
       "type": "choice",
       "options": [
        "less than",
        "greater than",
        "not equal"
       ],
       "answer": "not equal"
      },
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z test",
        "t test"
       ],
       "answer": "t test"
      },
      {
       "label": "Test statistic",
       "type": "number",
       "answer": 1.5,
       "absolute_tolerance": 0.01
      },
      {
       "label": "p-value",
       "type": "probability",
       "answer": 0.146655646,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Decision",
       "type": "choice",
       "options": [
        "Reject H0",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "H0: mu=75; Ha: mu != 75; statistic=1.500000; two-sided p=0.146656; Fail to reject H0."
    },
    {
     "id": "T1Q10",
     "prompt": "A random sample of 250 residents from a population of 10000 includes 145 supporters. Test whether the population support proportion exceeds 0.5 at alpha=0.05.",
     "fields": [
      {
       "label": "Expected successes",
       "type": "number",
       "answer": 125.0,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Expected failures",
       "type": "number",
       "answer": 125.0,
       "absolute_tolerance": 0.01
      },
      {
       "label": "z",
       "type": "number",
       "answer": 2.529822128,
       "absolute_tolerance": 0.01
      },
      {
       "label": "p-value",
       "type": "probability",
       "answer": 0.005706018,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Decision",
       "type": "choice",
       "options": [
        "Reject H0",
        "Fail to reject H0"
       ],
       "answer": "Reject H0"
      }
     ],
     "worked_solution": "H0: p=0.5; Ha: p>0.5; use null SE=0.031623; z=2.529822; right-tail p=0.005706; Reject H0."
    },
    {
     "id": "T1Q11",
     "prompt": "A 95% confidence interval for a population mean is (42, 48). Which interpretation is correct?",
     "fields": [
      {
       "label": "Interpretation",
       "type": "choice",
       "options": [
        "95% of individual observations lie between 42 and 48",
        "We are 95% confident the population mean lies between 42 and 48",
        "95% of sample means must lie between 42 and 48"
       ],
       "answer": "We are 95% confident the population mean lies between 42 and 48"
      }
     ],
     "worked_solution": "The interval estimates the population mean, not individual observations. In repeated sampling, 95% of intervals constructed by this method capture the true mean."
    },
    {
     "id": "T1Q12",
     "prompt": "A hypothesis test gives p-value 0.08 at alpha=0.05. What is the correct conclusion?",
     "fields": [
      {
       "label": "Conclusion",
       "type": "choice",
       "options": [
        "Reject H0",
        "Accept H0 as proven",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "0.08 > 0.05; insufficient evidence for the alternative; this does not prove H0."
    }
   ]
  },
  {
   "id": "stats-targeted-2",
   "title": "Targeted Statistics Trial 2",
   "questions": [
    {
     "id": "T2Q01",
     "prompt": "Individual scores are normally distributed with mean 120 and SD 18. Find the z-score and probability a randomly selected score exceeds 125.",
     "fields": [
      {
       "label": "z",
       "type": "number",
       "answer": 0.277777778,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.390591475,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "z=(125-120)/18=0.277778; P=1-Phi(z)=0.390591."
    },
    {
     "id": "T2Q02",
     "prompt": "From the same normal population (mean 120, SD 18), take a random sample of 36. Find the standard error and probability the sample average is below 125.",
     "fields": [
      {
       "label": "SE",
       "type": "number",
       "answer": 3.0,
       "absolute_tolerance": 0.01
      },
      {
       "label": "z",
       "type": "number",
       "answer": 1.666666667,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.952209648,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "SE=18/sqrt(36); z=(125-120)/SE=1.666667; Phi(z)=0.952210."
    },
    {
     "id": "T2Q03",
     "prompt": "A normal population has mean 120 and SD 18. Find the probability an individual value is between 111 and 138.",
     "fields": [
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.532807207,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "Lower z=-0.5; upper z=1; subtract the two left-tail probabilities."
    },
    {
     "id": "T2Q04",
     "prompt": "A population proportion is 0.6. A random sample of 200 is drawn independently. Find the standard error of the sample proportion and probability the sample proportion exceeds 0.560. Use the normal approximation without continuity correction.",
     "fields": [
      {
       "label": "SE",
       "type": "number",
       "answer": 0.034641016,
       "absolute_tolerance": 0.0005
      },
      {
       "label": "z",
       "type": "number",
       "answer": -1.154700538,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.875893461,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "SE=sqrt(p(1-p)/n)=0.034641; z=(0.560-0.6)/SE; use right tail."
    },
    {
     "id": "T2Q05",
     "prompt": "A random sample of 36 from a normal population has mean 125. Population SD is known to be 18. Construct a 90% confidence interval for the population mean.",
     "fields": [
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z interval",
        "t interval",
        "proportion interval"
       ],
       "answer": "z interval"
      },
      {
       "label": "Margin of error",
       "type": "number",
       "answer": 4.934560881,
       "absolute_tolerance": 0.03
      },
      {
       "label": "Lower",
       "type": "number",
       "answer": 120.065439119,
       "absolute_tolerance": 0.03
      },
      {
       "label": "Upper",
       "type": "number",
       "answer": 129.934560881,
       "absolute_tolerance": 0.03
      }
     ],
     "worked_solution": "z*=1.644854; ME=z*18/sqrt(36)=4.934561; interval=120.065439 to 129.934561."
    },
    {
     "id": "T2Q06",
     "prompt": "A random sample of 36 from a normal population has mean 125 and sample SD 18. Population SD is unknown. Construct a 90% confidence interval for the population mean.",
     "fields": [
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z interval",
        "t interval",
        "proportion interval"
       ],
       "answer": "t interval"
      },
      {
       "label": "df",
       "type": "number",
       "answer": 35.0,
       "absolute_tolerance": 0
      },
      {
       "label": "Lower",
       "type": "number",
       "answer": 119.931282627,
       "absolute_tolerance": 0.03
      },
      {
       "label": "Upper",
       "type": "number",
       "answer": 130.068717373,
       "absolute_tolerance": 0.03
      }
     ],
     "worked_solution": "df=35; t*=1.689572; ME=5.068717; interval=119.931283 to 130.068717."
    },
    {
     "id": "T2Q07",
     "prompt": "In a random sample of 200 residents from a town of 10000, 112 support a proposal. Check the success/failure counts and construct a 90% confidence interval for the population proportion.",
     "fields": [
      {
       "label": "Successes",
       "type": "number",
       "answer": 112.0,
       "absolute_tolerance": 0
      },
      {
       "label": "Failures",
       "type": "number",
       "answer": 88.0,
       "absolute_tolerance": 0
      },
      {
       "label": "Sample proportion",
       "type": "number",
       "answer": 0.56,
       "absolute_tolerance": 0.0005
      },
      {
       "label": "Lower",
       "type": "probability",
       "answer": 0.502265872,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Upper",
       "type": "probability",
       "answer": 0.617734128,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "Random; sample below 10% of population; both counts >=10. p-hat=0.56; ME=0.057734; interval=0.502266 to 0.617734."
    },
    {
     "id": "T2Q08",
     "prompt": "A random sample of 36 from a normal population has mean 125 and known population SD 18. Test the claim that the population mean differs from 120 at alpha=0.05.",
     "fields": [
      {
       "label": "Alternative",
       "type": "choice",
       "options": [
        "less than",
        "greater than",
        "not equal"
       ],
       "answer": "not equal"
      },
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z test",
        "t test"
       ],
       "answer": "z test"
      },
      {
       "label": "Test statistic",
       "type": "number",
       "answer": 1.666666667,
       "absolute_tolerance": 0.01
      },
      {
       "label": "p-value",
       "type": "probability",
       "answer": 0.095580705,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Decision",
       "type": "choice",
       "options": [
        "Reject H0",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "H0: mu=120; Ha: mu != 120; statistic=1.666667; two-sided p=0.095581; Fail to reject H0."
    },
    {
     "id": "T2Q09",
     "prompt": "A random sample of 36 from a normal population has mean 125 and sample SD 18. Test the claim that the population mean differs from 120 at alpha=0.05.",
     "fields": [
      {
       "label": "Alternative",
       "type": "choice",
       "options": [
        "less than",
        "greater than",
        "not equal"
       ],
       "answer": "not equal"
      },
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z test",
        "t test"
       ],
       "answer": "t test"
      },
      {
       "label": "Test statistic",
       "type": "number",
       "answer": 1.666666667,
       "absolute_tolerance": 0.01
      },
      {
       "label": "p-value",
       "type": "probability",
       "answer": 0.104506577,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Decision",
       "type": "choice",
       "options": [
        "Reject H0",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "H0: mu=120; Ha: mu != 120; statistic=1.666667; two-sided p=0.104507; Fail to reject H0."
    },
    {
     "id": "T2Q10",
     "prompt": "A random sample of 200 residents from a population of 10000 includes 112 supporters. Test whether the population support proportion exceeds 0.6 at alpha=0.05.",
     "fields": [
      {
       "label": "Expected successes",
       "type": "number",
       "answer": 120.0,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Expected failures",
       "type": "number",
       "answer": 80.0,
       "absolute_tolerance": 0.01
      },
      {
       "label": "z",
       "type": "number",
       "answer": -1.154700538,
       "absolute_tolerance": 0.01
      },
      {
       "label": "p-value",
       "type": "probability",
       "answer": 0.875893461,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Decision",
       "type": "choice",
       "options": [
        "Reject H0",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "H0: p=0.6; Ha: p>0.6; use null SE=0.034641; z=-1.154701; right-tail p=0.875893; Fail to reject H0."
    },
    {
     "id": "T2Q11",
     "prompt": "A 95% confidence interval for a population mean is (42, 48). Which interpretation is correct?",
     "fields": [
      {
       "label": "Interpretation",
       "type": "choice",
       "options": [
        "95% of individual observations lie between 42 and 48",
        "We are 95% confident the population mean lies between 42 and 48",
        "95% of sample means must lie between 42 and 48"
       ],
       "answer": "We are 95% confident the population mean lies between 42 and 48"
      }
     ],
     "worked_solution": "The interval estimates the population mean, not individual observations. In repeated sampling, 95% of intervals constructed by this method capture the true mean."
    },
    {
     "id": "T2Q12",
     "prompt": "A hypothesis test gives p-value 0.08 at alpha=0.05. What is the correct conclusion?",
     "fields": [
      {
       "label": "Conclusion",
       "type": "choice",
       "options": [
        "Reject H0",
        "Accept H0 as proven",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "0.08 > 0.05; insufficient evidence for the alternative; this does not prove H0."
    }
   ]
  },
  {
   "id": "stats-targeted-3",
   "title": "Targeted Statistics Trial 3",
   "questions": [
    {
     "id": "T3Q01",
     "prompt": "Individual scores are normally distributed with mean 68 and SD 12. Find the z-score and probability a randomly selected score exceeds 65.",
     "fields": [
      {
       "label": "z",
       "type": "number",
       "answer": -0.25,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.598706326,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "z=(65-68)/12=-0.250000; P=1-Phi(z)=0.598706."
    },
    {
     "id": "T3Q02",
     "prompt": "From the same normal population (mean 68, SD 12), take a random sample of 49. Find the standard error and probability the sample average is below 65.",
     "fields": [
      {
       "label": "SE",
       "type": "number",
       "answer": 1.714285714,
       "absolute_tolerance": 0.01
      },
      {
       "label": "z",
       "type": "number",
       "answer": -1.75,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.040059157,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "SE=12/sqrt(49); z=(65-68)/SE=-1.750000; Phi(z)=0.040059."
    },
    {
     "id": "T3Q03",
     "prompt": "A normal population has mean 68 and SD 12. Find the probability an individual value is between 62 and 80.",
     "fields": [
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.532807207,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "Lower z=-0.5; upper z=1; subtract the two left-tail probabilities."
    },
    {
     "id": "T3Q04",
     "prompt": "A population proportion is 0.55. A random sample of 160 is drawn independently. Find the standard error of the sample proportion and probability the sample proportion exceeds 0.575. Use the normal approximation without continuity correction.",
     "fields": [
      {
       "label": "SE",
       "type": "number",
       "answer": 0.039330332,
       "absolute_tolerance": 0.0005
      },
      {
       "label": "z",
       "type": "number",
       "answer": 0.635641726,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Probability",
       "type": "probability",
       "answer": 0.262504983,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "SE=sqrt(p(1-p)/n)=0.039330; z=(0.575-0.55)/SE; use right tail."
    },
    {
     "id": "T3Q05",
     "prompt": "A random sample of 49 from a normal population has mean 65. Population SD is known to be 12. Construct a 99% confidence interval for the population mean.",
     "fields": [
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z interval",
        "t interval",
        "proportion interval"
       ],
       "answer": "z interval"
      },
      {
       "label": "Margin of error",
       "type": "number",
       "answer": 4.415707378,
       "absolute_tolerance": 0.03
      },
      {
       "label": "Lower",
       "type": "number",
       "answer": 60.584292622,
       "absolute_tolerance": 0.03
      },
      {
       "label": "Upper",
       "type": "number",
       "answer": 69.415707378,
       "absolute_tolerance": 0.03
      }
     ],
     "worked_solution": "z*=2.575829; ME=z*12/sqrt(49)=4.415707; interval=60.584293 to 69.415707."
    },
    {
     "id": "T3Q06",
     "prompt": "A random sample of 49 from a normal population has mean 65 and sample SD 12. Population SD is unknown. Construct a 99% confidence interval for the population mean.",
     "fields": [
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z interval",
        "t interval",
        "proportion interval"
       ],
       "answer": "t interval"
      },
      {
       "label": "df",
       "type": "number",
       "answer": 48.0,
       "absolute_tolerance": 0
      },
      {
       "label": "Lower",
       "type": "number",
       "answer": 60.401935954,
       "absolute_tolerance": 0.03
      },
      {
       "label": "Upper",
       "type": "number",
       "answer": 69.598064046,
       "absolute_tolerance": 0.03
      }
     ],
     "worked_solution": "df=48; t*=2.682204; ME=4.598064; interval=60.401936 to 69.598064."
    },
    {
     "id": "T3Q07",
     "prompt": "In a random sample of 160 residents from a town of 10000, 92 support a proposal. Check the success/failure counts and construct a 99% confidence interval for the population proportion.",
     "fields": [
      {
       "label": "Successes",
       "type": "number",
       "answer": 92.0,
       "absolute_tolerance": 0
      },
      {
       "label": "Failures",
       "type": "number",
       "answer": 68.0,
       "absolute_tolerance": 0
      },
      {
       "label": "Sample proportion",
       "type": "number",
       "answer": 0.575,
       "absolute_tolerance": 0.0005
      },
      {
       "label": "Lower",
       "type": "probability",
       "answer": 0.474333383,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Upper",
       "type": "probability",
       "answer": 0.675666617,
       "absolute_tolerance": 0.001
      }
     ],
     "worked_solution": "Random; sample below 10% of population; both counts >=10. p-hat=0.575; ME=0.100667; interval=0.474333 to 0.675667."
    },
    {
     "id": "T3Q08",
     "prompt": "A random sample of 49 from a normal population has mean 65 and known population SD 12. Test the claim that the population mean differs from 68 at alpha=0.05.",
     "fields": [
      {
       "label": "Alternative",
       "type": "choice",
       "options": [
        "less than",
        "greater than",
        "not equal"
       ],
       "answer": "not equal"
      },
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z test",
        "t test"
       ],
       "answer": "z test"
      },
      {
       "label": "Test statistic",
       "type": "number",
       "answer": -1.75,
       "absolute_tolerance": 0.01
      },
      {
       "label": "p-value",
       "type": "probability",
       "answer": 0.080118314,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Decision",
       "type": "choice",
       "options": [
        "Reject H0",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "H0: mu=68; Ha: mu != 68; statistic=-1.750000; two-sided p=0.080118; Fail to reject H0."
    },
    {
     "id": "T3Q09",
     "prompt": "A random sample of 49 from a normal population has mean 65 and sample SD 12. Test the claim that the population mean differs from 68 at alpha=0.05.",
     "fields": [
      {
       "label": "Alternative",
       "type": "choice",
       "options": [
        "less than",
        "greater than",
        "not equal"
       ],
       "answer": "not equal"
      },
      {
       "label": "Method",
       "type": "choice",
       "options": [
        "z test",
        "t test"
       ],
       "answer": "t test"
      },
      {
       "label": "Test statistic",
       "type": "number",
       "answer": -1.75,
       "absolute_tolerance": 0.01
      },
      {
       "label": "p-value",
       "type": "probability",
       "answer": 0.086508866,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Decision",
       "type": "choice",
       "options": [
        "Reject H0",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "H0: mu=68; Ha: mu != 68; statistic=-1.750000; two-sided p=0.086509; Fail to reject H0."
    },
    {
     "id": "T3Q10",
     "prompt": "A random sample of 160 residents from a population of 10000 includes 92 supporters. Test whether the population support proportion exceeds 0.55 at alpha=0.05.",
     "fields": [
      {
       "label": "Expected successes",
       "type": "number",
       "answer": 88.0,
       "absolute_tolerance": 0.01
      },
      {
       "label": "Expected failures",
       "type": "number",
       "answer": 72.0,
       "absolute_tolerance": 0.01
      },
      {
       "label": "z",
       "type": "number",
       "answer": 0.635641726,
       "absolute_tolerance": 0.01
      },
      {
       "label": "p-value",
       "type": "probability",
       "answer": 0.262504983,
       "absolute_tolerance": 0.001
      },
      {
       "label": "Decision",
       "type": "choice",
       "options": [
        "Reject H0",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "H0: p=0.55; Ha: p>0.55; use null SE=0.039330; z=0.635642; right-tail p=0.262505; Fail to reject H0."
    },
    {
     "id": "T3Q11",
     "prompt": "A 95% confidence interval for a population mean is (42, 48). Which interpretation is correct?",
     "fields": [
      {
       "label": "Interpretation",
       "type": "choice",
       "options": [
        "95% of individual observations lie between 42 and 48",
        "We are 95% confident the population mean lies between 42 and 48",
        "95% of sample means must lie between 42 and 48"
       ],
       "answer": "We are 95% confident the population mean lies between 42 and 48"
      }
     ],
     "worked_solution": "The interval estimates the population mean, not individual observations. In repeated sampling, 95% of intervals constructed by this method capture the true mean."
    },
    {
     "id": "T3Q12",
     "prompt": "A hypothesis test gives p-value 0.08 at alpha=0.05. What is the correct conclusion?",
     "fields": [
      {
       "label": "Conclusion",
       "type": "choice",
       "options": [
        "Reject H0",
        "Accept H0 as proven",
        "Fail to reject H0"
       ],
       "answer": "Fail to reject H0"
      }
     ],
     "worked_solution": "0.08 > 0.05; insufficient evidence for the alternative; this does not prove H0."
    }
   ]
  }
 ]
};
  var TOPIC = ["normal", "sampling", "normal", "sampling", "ci-mean", "ci-mean", "ci-prop", "ht-mean", "ht-mean", "ht-prop", "ci-interp", "ht-decision"];
  SRC.tests.forEach(function (t) {
    var ids = t.questions.map(function (q, i) {
      var id = "st-trial-" + q.id, choice = q.fields.every(function (f) { return f.type === "choice"; });
      F.statsQuestions.push({id: id, subject: "stats", topic: TOPIC[i], diff: 2, kind: choice ? "concept" : "calc", trial: t.id, title: t.title + " · Q" + (i + 1), stem: q.prompt,
        parts: q.fields.map(function (f) {
          if (f.type === "choice") return {type: "mcq", prompt: f.label, choices: f.options.slice(), answer: f.options.indexOf(f.answer)};
          var lab = f.label === "Lower" ? "Lower bound" : f.label === "Upper" ? "Upper bound" : f.label;
          return {type: "num", prompt: lab, answer: f.answer, tol: f.absolute_tolerance, prob: f.type === "probability" || undefined};
        }),
        solution: q.worked_solution, source: "trial"});
      return id;
    });
    F.statsExams.push({id: t.id, title: t.title, minutes: 45, desc: "Targeted trial: normal, sampling, intervals and tests (12 questions, partial credit per field).", questions: ids, subject: "stats"});
  });
})();

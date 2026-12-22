# Economy links: test plan

Written and pushed before the final test was run.

Same groups as the [birth-rate test](birth-rate-test.md): learn from the learning countries, 1991-2010, then predict
2011-2023 in the unseen ones. Rules were chosen on 2001-2010 in learning countries (`npm run economy:choose`).

| System | Rule | Must beat |
|---|---|---|
| Growth in GDP per person | Own last 5 years + change in the working-age share | Own last 5 years continuing; everyone's average |
| Jobs (unemployment) | Last year + growth | No change; the same rule without growth |
| Budget balance | Last year + growth + growth the year before | No change; the same rule without growth |
| Debt | Last debt shrunk by growth and price rises, minus the balance, plus an average leak | Frozen; trend; the same without the leak |

- **Fed in from real history:** the working-age share (growth); growth (jobs, budget); growth, prices and balance (debt).
- **Scoring:** growth and debt run 13 years on their own predictions. Jobs and budget are tested one year at a time,
  because the question is how they react to growth. Growth is scored on where it leaves GDP per person.
- **Left out:** countries missing more than a quarter of the figures being scored, or any figure a rule needs.
- **Pass mark:** the average gain over a rival counts only if its 95% range is above zero. A rule is labelled **tested**
  if it beats every simple guess. A link to growth is **tested** if it beats the same rule without growth.
- Otherwise the label is **assumed**. Rules will not be changed afterwards to improve these scores.

What selection already showed: growth is close to unpredictable. The chosen rule missed by 11.4%, against 11.6% for everyone's average.
One idea was tried and dropped: measuring growth against what is usual for the country did not improve the jobs rule.

## Result

Added after the test was run once (`npm run economy:test`). Average miss in unseen countries, 2011-2023.

| System | Countries | Rule | Rival | Gain (95% range) | Result |
|---|---|---|---|---|---|
| Growth | 55 | 10.57% | Own last 5 years: 14.62% | 4.05 (-0.52 to 11.39) | Not proven |
| | | | Everyone's average: 12.96% | 2.38 (0.90 to 3.89) | Beats |
| Jobs | 33 | 0.98 points | No change: 0.96 | -0.02 (-0.09 to 0.05) | Not proven |
| | | | Without growth: 0.95 | -0.03 (-0.10 to 0.04) | Not proven |
| Budget balance | 60 | 2.07 points | No change: 2.32 | 0.25 (0.10 to 0.45) | Beats |
| | | | Without growth: 2.19 | 0.12 (0.03 to 0.26) | Beats |
| Debt | 59 | 10.86 points | Frozen: 14.12 | 3.26 (0.25 to 6.14) | Beats |
| | | | Trend: 31.42 | 20.56 (13.68 to 28.03) | Beats |
| | | | Without leak: 12.16 | 1.30 (-0.51 to 3.13) | Not proven |

- **Tested:** budget balance, its link to growth, and debt.
- **Assumed:** growth, which beat only one of its two rivals, and the size of the debt leak.
- **Jobs failed**, so the simulator does not use our learned rule. It uses a published Australian estimate instead.

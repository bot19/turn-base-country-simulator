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

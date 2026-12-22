# Birth-rate link: test plan

Written and pushed before the final test was run.

**Question:** can a country's conditions predict its birth rate better than simple guesses, in countries the rule never learned from?

| Group | Countries | Used for |
|---|---|---|
| Learning | 89 | Choosing the rule and learning its numbers, 1991-2010 only |
| Unseen | 67 | The final test, 2011-2023 |
| Presets | Australia, Saudi Arabia, Indonesia | Reported, but do not count. Australia's results were already seen |

Groups are fixed by a hash of the country code. Countries missing any needed figure are left out.

## Chosen rule

`next year's % change = current birth rate + 5-year momentum + wealth (GDP per person)`, each with a learned weight.

It was chosen by learning to 2000 and predicting 2001-2010 for learning countries left out in turn (`npm run birth-rate:choose`).
Average miss: wealth + momentum 7.96%, all five causes + momentum 7.95%, momentum alone 8.18%, frozen 9.15%, trend 8.87%.
The first two are effectively tied, so the simpler one was chosen. Women's higher education (10 countries) and
house prices compared with income (7 countries) did not help, but that is too few countries to rule them out.

## Pass mark

Learn from 1991-2010, predict 2011-2023 in unseen countries, feeding in real wealth. Score: average yearly miss, every country counting equally.

1. **The rule passes** if it beats both simple guesses: birth rate frozen at 2010, and the last 5 years' trend continuing.
2. **The wealth link passes** if the rule also beats the same rule without wealth, and the 95% range for that gain excludes zero.

Rich countries are reported separately, but do not decide the result. The rule will not be changed afterwards to improve this score.

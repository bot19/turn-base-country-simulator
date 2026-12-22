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

## Result

Added after the test was run once (`npm run birth-rate:test`). Learned from 85 countries, tested on 60 unseen ones (24 rich).

| Average yearly miss, 2011-2023 | All unseen | Rich | Not rich |
|---|---|---|---|
| **Wealth + momentum (chosen)** | **8.35%** | 12.73% | 5.42% |
| Momentum only | 8.75% | 14.71% | 4.77% |
| Guess: frozen | 11.72% | 12.84% | 10.98% |
| Guess: trend | 13.00% | 20.06% | 8.29% |

1. **The rule passes.** It gains 3.4 points on frozen (95% range 1.7 to 5.0) and 4.7 on trend (2.9 to 6.4).
2. **The wealth link does not pass.** It gains 0.40 points on momentum alone, but the range (-0.17 to 0.98) includes zero.

In rich countries the rule is only level with "frozen". It is a usable forecast, but not evidence that wealth causes the change.
These unseen countries have now been seen, so a new rule needs a new test.

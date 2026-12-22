# How sure are we about each link?

- **Tested:** beat simple guesses on data it had not seen. This shows it predicts, not that it is the cause.
- **Researched:** size taken from a published study.
- **Assumed:** our judgement, or a rule that did not pass its test. Easy to adjust.

| Link | Label | Evidence |
|---|---|---|
| Age mix, births, deaths, migration → population | Tested | Within 0.1% for Australia, given real birth and death rates |
| Past birth rates → birth rate | Tested | [Birth-rate test](birth-rate-test.md) |
| Wealth → birth rate | Assumed | Did not pass the same test |
| Past growth, working-age share → growth | Assumed | [Economy test](economy-test.md): beat one of two guesses |
| Growth → budget balance | Tested | Economy test |
| Balance, growth, prices → debt | Tested | Economy test; mostly arithmetic |
| Average yearly debt leak (1.83% of GDP) | Assumed | Did not clearly improve the debt rule |
| Growth → unemployment | Researched | Each point of growth below 2.94% adds 0.35 points. [Reserve Bank of Australia, RDP 2015-14](https://www.rba.gov.au/publications/rdp/2015/2015-14/estimation.html), table 1. Australia only |

## Known problems

- **Unemployment drifts up in long runs:** 13.6% by 2060 in a quiet run, starting in 2010. The 2.94% "steady growth" is fixed, but an ageing
  country slows down. It should follow the country's own normal growth.
- **Nothing pushes back yet:** the simulated government never reacts, and there are no shocks such as COVID.
- For other countries, the unemployment link needs its own figure. Studies find it is about half as strong in developing countries.

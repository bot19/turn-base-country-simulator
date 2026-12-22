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
| Growth → unemployment | Researched | Each point of growth below the country's own usual pace adds 0.35 points. [Reserve Bank of Australia, RDP 2015-14](https://www.rba.gov.au/publications/rdp/2015/2015-14/estimation.html), table 1 |
| Unemployment → back to usual | Assumed | A fifth of the gap closes each year |
| Shock → extra deficit | Assumed | About 1 point of GDP per point of growth lost, 2.5 for oil. Rough average of seven country cases in 2015-2020 |
| World event → growth | Assumed | See below |

## Uncertain numbers are ranges

Each version of the country draws its own values ([src/versions.ts](../src/versions.ts)). A lesson is worth trusting if it holds in most versions.

| Number | Low | Typical | High |
|---|---|---|---|
| Unemployment change per point of growth | -0.5 | -0.35 | -0.2 |
| Share of the unemployment gap closed each year | 0.1 | 0.2 | 0.35 |
| Shift in yearly growth per person (points) | -0.6 | 0 | 0.6 |
| Yearly debt leak (% of GDP) | 0 | 1.83 | 2.5 |
| Extra deficit per point of growth lost | 0.5 | 1 | 1.75 |
| Strength of shocks | 0.7 | 1 | 1.4 |

## World events

`damage = severity x exposure x (1 - resilience)`. Severity 100 is the size of the real event.

| Event | Modelled on | Chance a year | Evidence for how often |
|---|---|---|---|
| Financial crisis | 2008-09 | 5%, about 1.5% at full size | Assumed: two that size in about a century |
| Pandemic | COVID-19 | 5%, about 2% at full size | [Marani et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8536331); [Duke's summary](https://globalhealth.duke.edu/news/statistics-say-large-pandemics-are-more-likely-we-thought) gives about 2% a year |
| Oil price crash | 2014-16 | 10%, about 3% at full size; 4 times likelier alongside a big crisis | Assumed, from 2008 and 2020 |

Points of growth lost or gained, against each country's own earlier average (World Bank growth data):

| | Australia: model / real | Indonesia: model / real | Saudi Arabia: model / real |
|---|---|---|---|
| Financial crisis, 2009 | -1.9 / -1.5 | -1.6 / -0.8 | **-2.7 / -6.8** |
| Pandemic, 2020 | -2.6 / -2.5 | -7.3 / -7.1 | -3.9 / -6.3 |
| Pandemic, 2021 | 1.4 / -0.5 | **3.9 / -1.3** | 2.1 / 4.0 |
| Oil crash, 2016 | 0.0 / 0.0 | -0.6 / -0.8 | -4.3 / -4.2 |

Exposure and resilience were set by looking at these same events, so a match here shows the numbers are reasonable. It does not test them.

## Known problems

- **Shocks are too mild at home.** The worst unemployment in 50 years is typically 6.5%, yet Australia passed 10% in the early 1990s.
  There are no home-grown shocks yet, such as a housing crash.
- **Saudi Arabia in 2009 is too mild** because an oil crash hit at the same time. The dice can combine them; the table does not.
- **Indonesia recovers from a pandemic too fast.**
- **Oil price spikes** (as in the 1970s) are not modelled, only crashes.
- **Nothing pushes back:** the government never changes course, so debt climbs to about 105% of GDP in 50 years.
- Only Australia can be played so far. Other countries need their own population data.

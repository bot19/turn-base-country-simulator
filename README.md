# Turn-based country simulator

A sandbox country, loosely following real-world rules, for an AI to govern one year at a time.
Each system is tested alone against real history before it is linked to others.

**Status:** Australia runs one year at a time with six linked systems: population, birth rates, growth, jobs,
budget and debt. Random world events hit it. The first policy, tax, works.
There is no AI governor yet.

**Goal:** a believable country where choices have sensible consequences. It is not a forecast.

## Run it

Needs Node 24 or later.

```sh
npm install
npm test
npm run backtest         # population system alone, against real history
npm run birth-rate:test  # birth-rate rule, in countries it never learned from
npm run combine          # population and birth rates linked, for Australia
npm run data:economy     # needed once for the next two: downloads IMF budget data
npm run economy:test     # economy rules, in countries they never learned from
npm run australia        # all systems linked, 2010-2023, against real history
npm run sandbox -- 7     # 50 years with random world events; change 7 for a different future
npm run tax -- 7         # tax choices compared in the same futures
npm run data:australia   # download the source data again (also: data:birth-rate)
```

## Population system

`next year = this year + births - deaths + net migration`, by sex and single year of age.

| Part | Rule |
|---|---|
| Births | Women at each age x birth rate, held at the average of the last 5 learning years |
| Deaths | People at each age x death rate, which keeps falling at its past pace |
| Migration | Real totals are fed in. Age mix comes from the last 5 learning years |

### How accurate is it?

Learned from 1990-2010, then predicted 2011-2025. Average yearly miss:

| | Population | Births | Deaths |
|---|---|---|---|
| **Model** | 1.0% | 13.0% | 3.8% |
| Frozen rates (births and deaths per person stay put, same real migration) | **0.8%** | 11.4% | **2.1%** |
| Growth trend (knows nothing about migration) | 1.8% | **10.3%** | 2.6% |
| *Model given real birth and death rates* | *0.1%* | *2.0%* | *1.8%* |

- **It does not pass alone.** The target is to beat both simple guesses on population. It beats the
  growth trend but narrowly loses to frozen rates.
- **The ageing engine works.** Given real rates, it is within 0.1% on population.
- **The birth-rate assumption is the main problem.** Real birth rates fell well below the 2006-2010 level.
- **It does get ageing right.** It predicts 17.2% of people aged 65+ in 2025; the real figure is 17.5%.
- The 2011-2025 results have now been seen, so they are no longer a clean test for new rules.
  Check new rules on another country as well.

## Birth-rate system

`next year's % change = current birth rate + 5-year momentum + wealth`, learned from 85 other countries up to 2010.

- **The rule passes:** in 60 unseen countries its average miss was 8.4%, against 11.7% for frozen birth rates.
- **The wealth link does not pass:** most of the skill is momentum. In rich countries it is only level with frozen.

Method, pass mark and full results: [docs/birth-rate-test.md](docs/birth-rate-test.md).

## Population and birth rates linked

Australia, learned to 2010, predicted 2011-2023. Average yearly miss:

| | Population | Births | Deaths |
|---|---|---|---|
| Population alone | 0.8% | 10.6% | 3.1% |
| **Linked to birth rates** | **0.5%** | **5.4%** | 3.2% |
| Guess: frozen rates | 0.6% | 8.8% | **2.0%** |
| Guess: growth trend | 1.6% | 8.1% | 2.1% |

The linked model beats both guesses on population, narrowly. This is one country whose results had already been seen,
and it still misses the recent drop: it predicts 1.79 births per woman in 2023, and the real figure is 1.50.

## Everything linked: Australia from 2010

One turn is one year (`stepCountry` in [src/country.ts](src/country.ts)). Real history supplies migration, price rises,
and the fact that a pandemic began in 2020.

| Average miss, 2011-2023 | Model | Guess: nothing changes after 2010 |
|---|---|---|
| People | **0.13m** | 2.48m |
| GDP per person | **$690** | $4,140 |
| Unemployment | 0.63 points | **0.60** |
| Budget balance | **1.09 points of GDP** | 2.40 |
| Debt | **2.03 points of GDP** | 20.82 |

This is a check that nothing is wildly off, not proof of accuracy. It is one country, and the size of the pandemic
shock was set by looking at 2020. Adding the cost of debt in 0.9.0 improved debt (it missed by 4.48) and worsened GDP per person
(it missed by $290).

## World events and many versions

Financial crises, pandemics and oil crashes arrive by dice roll, sometimes together. How much they hurt depends on the country.
Because many numbers are uncertain, the sandbox also plays 100 versions of Australia, each with slightly different numbers.

Every link is labelled tested, researched or assumed in [docs/links.md](docs/links.md), with known problems.

## Policies: tax

A government can raise or cut tax each year. Every choice can be replayed against the same world events, so the difference comes
from the choice and not from luck. Middle of 100 versions after 50 years (`npm run tax`):

| Tax, changed once in 2024 | Debt (% of GDP) | GDP per person | Went broke |
|---|---|---|---|
| Cut by 1% of GDP | 256 | broke | 86 of 100 |
| No change | 217 | $106,100 | 46 of 100 |
| Raise by 1% of GDP | 112 | $123,500 | 5 of 100 |
| Raise by 2% of GDP | 45 | $125,300 | 0 of 100 |

High debt now does harm: it costs interest, slows income a little, and above 250% of GDP the country is broke and the game ends.
So a tax rise hurts at first and usually pays off later. Going broke counts as the worst income. The direction of each link is
built in, so these runs show the size of the trade-off and do not prove it.

## Data

[Australian Bureau of Statistics](https://www.abs.gov.au/) Data API, licensed CC BY 4.0. Years end 30 June.
Rates are calculated from the published counts. World Bank net migration is not used: for 2023 it says
about 140,000, while the ABS counted 538,300.

Birth-rate panel: [World Bank](https://data.worldbank.org/) World Development Indicators and
[OECD](https://www.oecd.org/) Analytical House Prices.

Economy panel: World Bank. Government balance and debt come from the [IMF](https://www.imf.org/external/datamapper/)
and are downloaded to `data/local/`, which git ignores, because we have not confirmed the terms for republishing.

## Versions

Every commit bumps the version: patch for small changes, minor for bigger ones, and 1.0.0 once
the simulator is functional. See [CHANGELOG.md](CHANGELOG.md).

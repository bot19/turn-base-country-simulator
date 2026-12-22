# Turn-based country simulator

A sandbox country, loosely following real-world rules, for an AI to govern one year at a time.
Each system is tested alone against real history before it is linked to others.

**Status:** Australia runs one year at a time with linked systems: population, birth rates, growth, jobs,
budget, debt, health, education, ageing, housing, crime and happiness. Random world events hit it. Tax, health, education, building, public homes and three types of migration can be changed.
There is no AI governor yet.

**Goal:** a believable country where choices have sensible consequences. It is not a forecast.
New systems are judged by common-sense tests, such as "do people die younger if health is cut?". Real history is an alarm for
anything wildly off, not a score to chase.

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
npm run policies -- 7    # tax and spending choices compared in the same futures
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
| GDP per person | **$530** | $4,140 |
| Unemployment | 0.63 points | **0.60** |
| Budget balance | **1.11 points of GDP** | 2.40 |
| Debt | **10.21 points of GDP** | 20.82 |

This is a check that nothing is wildly off, not proof of accuracy. It is one country, and the size of the pandemic
shock was set by looking at 2020. Version 0.9.0 missed debt by only 2.03, but partly by luck: it assumed debt grows
by an extra 1.83% of GDP a year, while Australia's own figure up to 2010 was 0.16. The honest figure does worse here. See [docs/links.md](docs/links.md).

## World events and many versions

Financial crises, pandemics, oil crashes and wars arrive by dice roll, sometimes together. Wars happen abroad and send refugees. How much they hurt depends on the country.
Because many numbers are uncertain, the sandbox also plays 100 versions of Australia, each with slightly different numbers.

Every link is labelled tested, researched or assumed in [docs/links.md](docs/links.md), with known problems.

## Policies: tax, health, education, building, homes and migration

A government can change tax, health, education, building (roads, rail, public buildings), public homes, skilled, family and refugee migration, and help for refugees. Every choice
can be replayed against the same world events, so the difference comes from the choice and not from luck. Middle of 100 versions
after 50 years (`npm run policies`, seed 1), for one change in 2024, of 1% of GDP unless noted. The migrant types and public homes change over two years:

| Choice | Debt (% of GDP) | Life expectancy | Education /100 | GDP per person | Crime /100 | Housing cost (start is 100) | Happiness /100 | Happy years | Went broke |
|---|---|---|---|---|---|---|---|---|---|
| No change | broke | - | - | - | - | 89 | - | - | 50 of 100 |
| Cut tax | broke | - | - | - | - | 88 | - | - | 89 |
| Raise tax | 130 | 89.6 | 86.0 | $129,400 | 50.9 | 89 | 73.4 | 65.7 | 3 |
| More health, borrowed | broke | - | - | - | - | 88 | - | - | 90 |
| More health, paid by tax | broke | - | - | - | - | 89 | - | - | 55 |
| Cut health | 126 | 89.2 | 86.0 | $130,300 | 50.9 | 89 | 73.2 | 65.3 | 3 |
| More education, borrowed | broke | - | - | - | - | 88 | - | - | 88 |
| More education, paid by tax | 235 | 89.5 | 88.0 | $113,700 | 50.9 | 89 | 71.9 | 64.4 | 46 |
| Cut education | 133 | 89.6 | 83.5 | $126,300 | 50.9 | 89 | 73.3 | 65.6 | 7 |
| More building, borrowed | broke | - | - | - | - | 88 | - | - | 88 |
| More building, paid by tax | 244 | 89.5 | 86.0 | $111,100 | 50.9 | 89 | 72.9 | 65.3 | 47 |
| Cut building | 133 | 89.6 | 86.0 | $127,000 | 50.9 | 89 | 71.9 | 64.4 | 5 |
| More public homes, borrowed | broke | - | - | - | - | 83 | - | - | 88 |
| More public homes, paid by tax | broke | - | - | - | - | 83 | - | - | 50 |
| 50,000 more migrants a year, usual mix | 208 | 89.5 | 85.9 | $123,800 | 51.2 | 89 | 72.3 | 64.7 | 38 |
| 50,000 fewer migrants a year, usual mix | broke | - | - | - | - | 88 | - | - | 66 |
| Migration set to the need each year | broke | - | - | - | - | 90 | - | - | 78 |
| 20,000 more skilled migrants a year | 226 | 89.5 | 86.0 | $115,200 | 50.8 | 89 | 72.0 | 64.5 | 43 |
| 100,000 more skilled migrants a year | 166 | 89.5 | 85.8 | $133,300 | 50.7 | 90 | 73.1 | 65.5 | 15 |
| 100,000 more skilled, with public homes paid by tax | 167 | 89.5 | 85.8 | $132,900 | 50.7 | 84 | 73.2 | 65.5 | 15 |
| 100,000 more skilled, with building paid by tax | 163 | 89.5 | 85.8 | $135,400 | 50.7 | 90 | 74.6 | 66.8 | 14 |
| 20,000 more family migrants a year | 235 | 89.5 | 86.0 | $108,100 | 51.0 | 89 | 71.6 | 64.1 | 47 |
| 20,000 more refugees a year | broke | - | - | - | - | 89 | - | - | 50 |
| 20,000 more refugees a year, with help | 248 | 89.5 | 86.0 | $99,700 | 51.7 | 89 | 71.2 | 63.8 | 49 |
| No refugees | 246 | 89.6 | 86.0 | $100,000 | 49.5 | 88 | 71.5 | 64.0 | 49 |

- **Doing nothing is no longer safe.** An older population costs more in pensions, health and aged care, and health care itself keeps getting dearer, so 50 of 100 versions go broke within 50 years.
  Raising tax by 1% of GDP cuts that to 3, and by 2% to none. "Broke" in the table means the middle version went broke.
- **The migration need is a minimum, not a target.** It is the number that keeps the number of people aged 15 to 64 from shrinking: about zero today, 140,000 a year by 2043 and 252,000 by 2063.
  Following it exactly means cutting migration now and raising it too late, and 78 of 100 versions go broke.
- Borrowing helps at first and hurts later. Building pays off if it is paid for.
- **Cutting health makes the country richer but costs lives.** Cutting 1% takes about five months off the average life.
- **Happy years** are length x quality of life: 80 years at 70 out of 100 is 56 happy years. They catch what income and happiness alone miss.
  Cutting health leaves people poorer in none of the 100 versions, but with fewer happy years in 50. Most of the rest are versions that would otherwise go broke.
- **Education is slow.** In one typical future, more education paid for by tax lowers income for over 10 years, then lifts it by about 0.7% after 25, once
  the children taught have become workers. Cutting it looks nearly free for 10 years.
- **Who migrates matters.** 20,000 more skilled migrants a year lower income in none of the 100 versions. The same number of refugees lowers it in 50 of 100, and raises
  crime by about 3% after 50 years. Helping refugees settle shrinks both effects.
- **Offering places is not the same as filling them.** Skilled people choose where to go. Australia fills its places unless jobs are scarce, so its results barely move.
  The same offer from a country with India's income would fill about 6% of them.
- **Where refugees come from matters.** Over 20 calm years, 20,000 more refugees a year raise crime by about 2%. If all refugees fled a long war (younger, little schooling) it is about 4%,
  and about 1% if they fled a sudden one from a well-schooled country. Wars decide which groups come.
- **Wars barely move Australia.** Unplanned arrivals come to about 190,000 people over 50 years in the middle version, raising crime by 0.4%. They push 1 more version of 100 broke. A country next door to a war would feel far more.
- **More people make housing dearer until builders catch up.** 100,000 more skilled migrants a year make it about 7% dearer after 10 to 20 calm years, then the gap shrinks to 2% by year 50.
  Spending 1% of GDP a year on public homes makes it 4% to 5% cheaper, enough to cancel that.
- **Housing gets cheaper on its own later** (about 11% by 2073 in the middle version), because ageing slows the growth in adults. This is a result of our assumptions, not a forecast.
- **Growth in people needs growth in services.** Extra migrants share the same roads, hospitals and schools until these catch up. 100,000 more a year in the usual mix makes people about 3% richer after 50 calm years, but slightly less happy throughout.
  For 100,000 more skilled migrants, happy years fall in 28 of the 100 versions (none before crowding was added). Adding 1% of GDP of building, paid for by tax, cuts that to none.
- **What refugees gain is not counted,** so happy years favour taking none. That is a gap in the goal, not a finding.
- Going broke (debt above 250% of GDP) counts as the worst income. The direction of each link is built in, so these runs show the size of
  the trade-offs and do not prove them.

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

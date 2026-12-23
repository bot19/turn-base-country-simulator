# Turn-based country simulator

A sandbox country, loosely following real-world rules, for an AI to govern one year at a time.
Each system is tested alone against real history before it is linked to others.

**Status:** Australia runs one year at a time with linked systems: population, birth rates, growth, jobs,
budget, debt, health, education, ageing, housing, industries, crime, happiness and approval. Random world events hit it. Tax, company tax, health, education, building, public homes, help for new industries and three types of migration can be changed.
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

Financial crises, pandemics, oil crashes, resource price booms and crashes, and wars arrive by dice roll, sometimes together. Wars happen abroad and send refugees. How much they hurt depends on the country.
Because many numbers are uncertain, the sandbox also plays 100 versions of Australia, each with slightly different numbers.

Every link is labelled tested, researched or assumed in [docs/links.md](docs/links.md), with known problems.

## Country character: mining and the range of industries

`range of industries → long-run growth` and `mining's share → how hard resource prices hit`

- **Mining** is 9.2% of Australia's output. A price crash costs about 2.6% of income after four years, about 0.7 points of unemployment and some tax, then passes. A boom does the opposite, and hurts when it ends.
- **Range of industries** starts at 0 (today) and moves over decades. A wider range raises growth a little and makes mining matter less.
- **Helping new industries is slow.** 1% of GDP a year, paid for by tax, lowers income for over 10 years and lifts it by about 1% after 25, in one typical future.

## Approval: nobody governs in a vacuum

`choice → what each group gains or loses → approval → how much can change next year`

Seven groups judge the government: low-income households, private workers, government workers, retirees, small business owners, big business bosses and non-citizens, who cannot vote but can protest. Owners and renters within each group see housing differently.

- **Approval starts at 50 out of 100.** At 50, two policies can move by their full yearly limit; at 25, only one. In the last year before an election, half as much gets through.
- **Asking for too much shrinks every part of the plan.** A plan worth eight full yearly steps takes 6 years with elections every 3 years, 9 with one every year and 5 with one every 10.
- **Raising company tax** by 1% of GDP: bosses fall to 9 and campaign, so approval drops about 5 points in the first year, then recovers over about 10. Businesses slowly invest less, which costs about 1% of income in the end, partly offset by lower debt. If the money goes to health, low-income households are happier with the government than before within 5 years.
- **One big step costs more than several small ones,** and losing something hurts more than gaining it pleases.
- **The popular choice can be the wrong one.** More health spending on borrowed money is the best-liked choice we test, and 89 of 100 versions go broke.
- **Approval only slows a government.** Nobody can vote it out until elections are added.

The term is a starting setting: `australiaIn(2023, undefined, 4)` gives four years between elections. Group tastes are assumed. See [docs/links.md](docs/links.md).

## Policies: tax, health, education, building, homes, industries and migration

A government can change tax, company tax, health, education, building (roads, rail, public buildings), public homes, help for new industries, skilled, family and refugee migration, and help for refugees. Every choice
can be replayed against the same world events, so the difference comes from the choice and not from luck. Middle of 100 versions
after 50 years (`npm run policies`, seed 1), for one lasting change of 1% of GDP unless noted. The government keeps asking until all of it gets through, usually in one or two years:

| Choice | Debt (% of GDP) | Life expectancy | Education /100 | GDP per person | Crime /100 | Housing cost (start is 100) | Happiness /100 | Happy years | Went broke |
|---|---|---|---|---|---|---|---|---|---|
| No change | 239 | 89.6 | 86.0 | $109,700 | 50.9 | 88 | 71.5 | 64.0 | 46 of 100 |
| Cut tax | broke | - | - | - | - | 88 | - | - | 89 |
| Raise tax | 127 | 89.6 | 86.0 | $128,200 | 51.0 | 89 | 73.3 | 65.7 | 7 |
| Cut company tax | broke | - | - | - | - | 88 | - | - | 89 |
| Raise company tax | 128 | 89.6 | 86.0 | $127,400 | 51.0 | 89 | 73.3 | 65.7 | 8 |
| More health, paid by company tax | broke | - | - | - | - | 88 | - | - | 51 |
| More health, borrowed | broke | - | - | - | - | 88 | - | - | 89 |
| More health, paid by tax | broke | - | - | - | - | 88 | - | - | 50 |
| Cut health | 120 | 89.2 | 86.0 | $129,200 | 51.0 | 89 | 73.3 | 65.5 | 4 |
| More education, borrowed | broke | - | - | - | - | 88 | - | - | 87 |
| More education, paid by tax | 234 | 89.6 | 88.1 | $118,000 | 50.9 | 88 | 71.8 | 64.3 | 44 |
| Cut education | 130 | 89.6 | 83.4 | $123,600 | 51.0 | 89 | 73.2 | 65.6 | 10 |
| More building, borrowed | broke | - | - | - | - | 88 | - | - | 88 |
| More building, paid by tax | 233 | 89.6 | 86.0 | $113,100 | 51.0 | 88 | 72.9 | 65.3 | 44 |
| Cut building | 129 | 89.6 | 86.0 | $125,400 | 51.0 | 89 | 71.9 | 64.4 | 8 |
| More public homes, borrowed | broke | - | - | - | - | 83 | - | - | 89 |
| More public homes, paid by tax | 238 | 89.6 | 86.0 | $108,800 | 50.9 | 83 | 71.5 | 64.0 | 46 |
| Help new industries, borrowed | broke | - | - | - | - | 88 | - | - | 85 |
| Help new industries, paid by tax | 219 | 89.6 | 86.0 | $123,300 | 51.0 | 89 | 72.4 | 64.9 | 41 |
| Cut help for industries by 0.5% | 180 | 89.6 | 86.0 | $120,200 | 51.0 | 89 | 72.8 | 65.2 | 26 |
| 50,000 more migrants a year, usual mix | 198 | 89.5 | 85.9 | $121,200 | 51.3 | 89 | 72.4 | 64.8 | 37 |
| 50,000 fewer migrants a year, usual mix | broke | - | - | - | - | 88 | - | - | 61 |
| Migration set to the need each year | broke | - | - | - | - | 90 | - | - | 79 |
| 20,000 more skilled migrants a year | 219 | 89.5 | 86.0 | $119,700 | 50.9 | 89 | 72.3 | 64.7 | 40 |
| 100,000 more skilled migrants a year | 158 | 89.5 | 85.9 | $131,100 | 50.8 | 90 | 73.0 | 65.4 | 17 |
| 100,000 more skilled, with public homes paid by tax | 159 | 89.5 | 85.9 | $130,200 | 50.8 | 84 | 73.1 | 65.4 | 17 |
| 100,000 more skilled, with building paid by tax | 155 | 89.5 | 85.9 | $133,200 | 50.8 | 90 | 74.4 | 66.6 | 16 |
| 20,000 more family migrants a year | 227 | 89.5 | 86.0 | $110,400 | 51.0 | 89 | 71.9 | 64.4 | 43 |
| 20,000 more refugees a year | 242 | 89.5 | 86.0 | $109,100 | 52.4 | 89 | 71.2 | 63.8 | 46 |
| 20,000 more refugees a year, with help | 235 | 89.5 | 86.0 | $109,700 | 51.6 | 89 | 71.7 | 64.2 | 44 |
| No refugees | 239 | 89.6 | 86.0 | $109,300 | 49.6 | 88 | 71.5 | 64.1 | 47 |

- **Doing nothing is no longer safe.** An older population costs more in pensions, health and aged care, and health care itself keeps getting dearer, so 46 of 100 versions go broke within 50 years.
  Raising tax by 1% of GDP cuts that to 7, and by 2% to none. Raising company tax by 1% cuts it to 8. "Broke" in the table means the middle version went broke.
- **The migration need is a minimum, not a target.** It is the number that keeps the number of people aged 15 to 64 from shrinking: about zero today, 140,000 a year by 2043 and 252,000 by 2063.
  Following it exactly means cutting migration now and raising it too late, and 79 of 100 versions go broke.
- Borrowing helps at first and hurts later. Building pays off if it is paid for.
- **Cutting health makes the country richer but costs lives.** Cutting 1% takes about five months off the average life.
- **Happy years** are length x quality of life: 80 years at 70 out of 100 is 56 happy years. They catch what income and happiness alone miss.
  Cutting health leaves people poorer in none of the 100 versions, but with fewer happy years in 54. Most of the rest are versions that would otherwise go broke.
- **Education is slow.** In one typical future, more education paid for by tax lowers income for over 10 years, then lifts it by about 0.7% after 25, once
  the children taught have become workers. Cutting it looks nearly free for 10 years.
- **Who migrates matters.** 20,000 more skilled migrants a year lower income in none of the 100 versions. The same number of refugees lowers it in 54 of 100, and raises
  crime by about 3% after 50 years. Helping refugees settle shrinks both effects.
- **Offering places is not the same as filling them.** Skilled people choose where to go. Australia fills its places unless jobs are scarce, so its results barely move.
  The same offer from a country with India's income would fill about 6% of them.
- **Where refugees come from matters.** Over 20 calm years, 20,000 more refugees a year raise crime by about 2%. If all refugees fled a long war (younger, little schooling) it is about 4%,
  and about 1% if they fled a sudden one from a well-schooled country. Wars decide which groups come.
- **Wars barely move Australia.** Unplanned arrivals come to about 190,000 people over 50 years in the middle version, raising crime by 0.4%. They pushed 1 more version of 100 broke when added in 0.20.0. A country next door to a war would feel far more.
- **More people make housing dearer until builders catch up.** 100,000 more skilled migrants a year make it about 7% dearer after 10 to 20 calm years, then the gap shrinks to 2% by year 50.
  Spending 1% of GDP a year on public homes makes it 4% to 5% cheaper, enough to cancel that.
- **Housing gets cheaper on its own later** (about 11% by 2073 in the middle version), because ageing slows the growth in adults. This is a result of our assumptions, not a forecast.
- **Growth in people needs growth in services.** Extra migrants share the same roads, hospitals and schools until these catch up. 100,000 more a year in the usual mix makes people about 3% richer after 50 calm years, but slightly less happy throughout.
  For 100,000 more skilled migrants, happy years fall in 31 of the 100 versions (none before crowding was added). Adding 1% of GDP of building, paid for by tax, cuts that to none.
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

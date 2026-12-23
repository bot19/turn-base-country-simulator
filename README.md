# Turn-based country simulator

A sandbox country, loosely following real-world rules, for an AI to govern one year at a time.
Each system is tested alone against real history before it is linked to others.

**Status:** Australia runs one year at a time with linked systems: population, birth rates, growth, jobs,
budget, debt, health, education, ageing, housing, industries, crime, happiness, approval, poverty and the wealth gap. If enough goes wrong at once, society breaks down. Random world events hit it. Tax, company tax, health, education, building, public homes, welfare, help for new industries and three types of migration can be changed.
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
npm run sandbox -- 7 health=1 tax=1   # the same, aiming for these policies, with a report card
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
- **Raising company tax** by 1% of GDP: bosses fall to 10 and campaign, so approval drops about 6 points in the first year, then recovers over about 10. Businesses slowly invest less, which costs about 1% of income in the end, partly offset by lower debt. If the money goes to health, low-income households are happier with the government than before within 5 years.
- **One big step costs more than several small ones,** and losing something hurts more than gaining it pleases.
- **The popular choice can be the wrong one.** More health spending on borrowed money is the best-liked choice we test, and 89 of 100 versions go broke.
- **Approval mostly just slows a government.** Nobody can vote it out until elections are added, but very low approval helps push society towards breakdown.

The term is a starting setting: `australiaIn(2023, undefined, 4)` gives four years between elections. Group tastes are assumed. See [docs/links.md](docs/links.md).

## Poverty, the wealth gap and breakdown

`jobs lost → worse pay, more poverty → crime, unhappiness, lost trust → breakdown → businesses leave → more jobs lost`

- **Poverty** starts at about one in eight people. It is measured against what a decent life costs, which rises slowly with incomes and does not fall in a recession.
- **Welfare** is a choice, up or down by 3% of GDP. In calm years, 1% of GDP cuts poverty by about 2 points and crime by about 5%. It costs money every year.
- **The wealth gap** starts at 0.61, where 0 is equal and 1 is one household owning everything. It moves over decades and does a little harm. Few choices shift it much.
- **Breakdown** runs from 0 (calm) to 100 (collapse). Joblessness, poverty, crime, lost trust and a broke government push it up, and several together push much harder. It rises fast and heals slowly. Above 30 it costs income, lives and safety, and keeps skilled migrants away.
- **No single problem reaches 100,** but one can set off the others. In a slump the size of Greece's, about a quarter of income, the score peaks at 32. It is 17 with 2% of GDP more welfare and 48 with 2% less.
- **Going broke no longer ends the game.** Past 250% of GDP, lenders refuse for 8 years, half the debt goes unpaid and up to 8% of GDP of spending is cut by force. Any gap left is filled by printing money, so prices soar and poverty rises.
- **At 100 the game pauses with a report card,** then can go on. `npm run sandbox` asks in a terminal, and carries on by itself otherwise.
- **The rating** compares happy years with a government that changed nothing and had the same luck. It counts the 20 years left behind, so living well on borrowed money does not score well. A is 2% better or more, C is about the same, E is over 2% worse.

Sizes are mostly assumed. See [docs/links.md](docs/links.md).

## Policies: tax, health, education, building, homes, welfare, industries and migration

A government can change tax, company tax, health, education, building (roads, rail, public buildings), public homes, welfare, help for new industries, skilled, family and refugee migration, and help for refugees. Every choice
can be replayed against the same world events, so the difference comes from the choice and not from luck. Middle of 100 versions
after 50 years (`npm run policies`, seed 1), for one lasting change of 1% of GDP unless noted. The government keeps asking until all of it gets through, usually in one or two years:

| Choice | Life expectancy | Education /100 | GDP per person | Poverty | Crime /100 | Worst breakdown /100 | Housing cost (start is 100) | Happiness /100 | Happy years | Went broke | Collapsed |
|---|---|---|---|---|---|---|---|---|---|---|---|
| No change | 89.6 | 86.0 | $120,400 | 12.5% | 51.6 | 11 | 88 | 72.4 | 64.7 | 46 of 100 | 2 |
| Cut tax | 87.8 | 85.8 | $101,300 | 25.7% | 79.6 | 76 | 86 | 61.0 | 53.3 | 89 | 6 |
| Raise tax | 89.6 | 86.0 | $128,100 | 11.4% | 49.6 | 0 | 89 | 73.5 | 65.9 | 7 | 0 |
| Cut company tax | 87.8 | 85.8 | $102,100 | 26.0% | 81.5 | 76 | 86 | 60.6 | 52.9 | 89 | 5 |
| Raise company tax | 89.6 | 86.0 | $127,400 | 11.4% | 49.6 | 0 | 89 | 73.7 | 66.0 | 8 | 0 |
| More health, paid by company tax | 89.8 | 86.0 | $117,700 | 13.0% | 52.5 | 14 | 88 | 72.0 | 64.8 | 51 | 2 |
| More health, borrowed | 88.1 | 85.8 | $99,500 | 24.9% | 80.5 | 76 | 85 | 61.4 | 54.1 | 89 | 8 |
| More health, paid by tax | 89.8 | 86.0 | $118,900 | 13.0% | 52.5 | 13 | 88 | 71.8 | 64.6 | 51 | 2 |
| Cut health | 89.2 | 86.0 | $129,100 | 11.4% | 49.6 | 0 | 89 | 73.4 | 65.5 | 4 | 0 |
| More education, borrowed | 87.9 | 88.0 | $105,200 | 25.0% | 80.5 | 76 | 86 | 61.3 | 53.6 | 88 | 5 |
| More education, paid by tax | 89.6 | 88.1 | $125,100 | 12.4% | 51.4 | 10 | 88 | 72.4 | 64.9 | 44 | 1 |
| Cut education | 89.6 | 83.4 | $123,600 | 11.6% | 49.8 | 0 | 88 | 73.4 | 65.8 | 11 | 0 |
| More building, borrowed | 87.8 | 85.9 | $103,800 | 25.4% | 78.8 | 76 | 86 | 62.8 | 55.0 | 88 | 5 |
| More building, paid by tax | 89.6 | 86.0 | $124,500 | 12.4% | 51.0 | 10 | 88 | 74.0 | 66.2 | 44 | 1 |
| Cut building | 89.6 | 86.0 | $125,300 | 11.5% | 49.7 | 0 | 89 | 72.2 | 64.7 | 8 | 0 |
| More public homes, borrowed | 87.9 | 85.8 | $101,000 | 24.1% | 77.3 | 73 | 81 | 62.0 | 54.3 | 89 | 5 |
| More public homes, paid by tax | 89.6 | 86.0 | $119,000 | 12.1% | 50.8 | 11 | 83 | 72.2 | 64.6 | 46 | 2 |
| More welfare, borrowed | 88.2 | 85.8 | $102,500 | 20.1% | 69.6 | 67 | 86 | 65.2 | 57.4 | 89 | 5 |
| More welfare, paid by tax | 89.6 | 86.0 | $118,600 | 11.0% | 49.3 | 12 | 88 | 72.0 | 64.4 | 49 | 1 |
| Cut welfare | 89.5 | 86.0 | $128,800 | 13.4% | 52.1 | 0 | 89 | 73.3 | 65.6 | 5 | 0 |
| Help new industries, borrowed | 88.0 | 85.9 | $107,000 | 24.1% | 74.3 | 71 | 86 | 62.9 | 55.2 | 85 | 5 |
| Help new industries, paid by tax | 89.6 | 86.0 | $129,200 | 12.0% | 50.2 | 7 | 88 | 72.9 | 65.3 | 41 | 1 |
| Cut help for industries by 0.5% | 89.6 | 86.0 | $121,700 | 12.0% | 50.2 | 2 | 88 | 73.2 | 65.6 | 26 | 1 |
| 50,000 more migrants a year, usual mix | 89.5 | 85.9 | $125,200 | 12.2% | 50.8 | 4 | 89 | 72.8 | 65.2 | 37 | 1 |
| 50,000 fewer migrants a year, usual mix | 89.2 | 86.0 | $114,000 | 16.0% | 59.6 | 34 | 87 | 69.4 | 61.9 | 61 | 2 |
| Migration set to the need each year | 88.5 | 86.1 | $102,800 | 23.6% | 70.3 | 56 | 88 | 66.6 | 59.1 | 79 | 4 |
| 20,000 more skilled migrants a year | 89.5 | 86.0 | $123,700 | 12.4% | 50.7 | 7 | 88 | 72.6 | 65.1 | 40 | 1 |
| 100,000 more skilled migrants a year | 89.5 | 85.8 | $131,100 | 11.8% | 49.9 | 0 | 89 | 73.3 | 65.6 | 17 | 0 |
| 100,000 more skilled, with public homes paid by tax | 89.5 | 85.8 | $130,500 | 11.2% | 49.1 | 1 | 83 | 73.6 | 65.8 | 17 | 1 |
| 100,000 more skilled, with building paid by tax | 89.5 | 85.8 | $133,700 | 11.8% | 49.9 | 1 | 89 | 74.7 | 66.9 | 16 | 0 |
| 20,000 more family migrants a year | 89.5 | 85.9 | $122,400 | 12.6% | 51.4 | 8 | 88 | 72.3 | 64.8 | 43 | 1 |
| 20,000 more refugees a year | 89.5 | 85.9 | $118,900 | 12.9% | 53.2 | 12 | 88 | 71.8 | 64.1 | 47 | 2 |
| 20,000 more refugees a year, with help | 89.5 | 85.9 | $121,400 | 12.6% | 52.8 | 10 | 88 | 72.0 | 64.3 | 45 | 2 |
| No refugees | 89.6 | 86.0 | $122,500 | 12.3% | 50.1 | 11 | 88 | 72.7 | 65.1 | 47 | 1 |

- **Doing nothing is no longer safe.** An older population costs more in pensions, health and aged care, and health care itself keeps getting dearer, so 46 of 100 versions go broke within 50 years.
  Raising tax by 1% of GDP cuts that to 7, and by 2% to none. Raising company tax by 1% cuts it to 8.
- **Going broke is a disaster people live through.** The table shows the middle version after 50 years. When most versions go broke, poverty rises to about 20% to 26% and people lose about 7 to 12 happy years. Even then society rarely collapses completely: in at most 8 of 100 versions here, and 18 with seed 7.
- **Welfare is worth it only if it is paid for.** Paid for by tax, it cuts poverty and crime but leaves happy years about level. Borrowed, it ends with *more* poverty in 49 of 100 versions, because the country goes broke. Cutting it saves the budget, but leaves fewer happy years in 56.
- **The migration need is a minimum, not a target.** It is the number that keeps the number of people aged 15 to 64 from shrinking: about zero today, 140,000 a year by 2043 and 252,000 by 2063.
  Following it exactly means cutting migration now and raising it too late, and 79 of 100 versions go broke.
- Borrowing helps at first and hurts later. Building pays off if it is paid for.
- **Cutting health makes the country richer but costs lives.** Cutting 1% takes about five months off the average life.
- **Happy years** are length x quality of life: 80 years at 70 out of 100 is 56 happy years. They catch what income and happiness alone miss.
  Cutting health leaves people poorer in only 1 of the 100 versions, but with fewer happy years in 61. Most of the rest are versions that would otherwise go broke.
- **Education is slow.** In one typical future, more education paid for by tax lowers income for over 10 years, then lifts it by about 0.7% after 25, once
  the children taught have become workers. Cutting it looks nearly free for 10 years.
- **Who migrates matters.** 20,000 more skilled migrants a year lower income in 5 of the 100 versions. The same number of refugees lowers it in 96 of 100 (by about 1%), and raises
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
  For 100,000 more skilled migrants, happy years fall in 43 of the 100 versions. Adding 1% of GDP of building, paid for by tax, cuts that to 4.
- **What refugees gain is not counted,** so happy years favour taking none. That is a gap in the goal, not a finding.
- The direction of each link is built in, so these runs show the size of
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

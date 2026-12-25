# Turn-based country simulator

A sandbox country, loosely following real-world rules, for an AI to govern one year at a time.
Each system is tested alone against real history before it is linked to others.

**Status:** Australia runs one year at a time with linked systems: population, birth rates, growth, jobs,
budget, debt, health, education, ageing, housing, industries, crime, happiness, approval, poverty, the wealth gap, state strength, scandals and pandemics. If enough goes wrong at once, society breaks down, and a corrupt state breaks far sooner. Random world events hit it. Tax, company tax, health, education, building, public homes, welfare, help for new industries, corruption, pandemic preparation and three types of migration can be changed.
There is no AI governor yet.

**Every aspect at a glance:** see [decisions](docs/decisions.md) for how each part works and who decided it.

**Next:** see the [roadmap](docs/roadmap.md) for what is still to be done.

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
npm run data:budget      # needed once for the next two: downloads IMF budget data (needs curl)
npm run economy:test     # economy rules, in countries they never learned from
npm run australia        # all systems linked, 2010-2023, against real history
npm run sandbox -- 7     # 50 years with random world events; change 7 for a different future
npm run sandbox -- 7 health=1 tax=1   # the same, aiming for these policies, with a report card
npm run sandbox -- 7 country=indonesia  # another country
npm run sandbox -- 7 pandemic=strict ask=yes  # asks people to vote on it first
npm run ai -- 7 10 "claude -p"  # lets an AI govern for 10 years. Each year is one request, which may cost money
npm run sandbox -- 7 pandemic=strict  # strict rules in every pandemic, instead of advice
npm run sandbox -- 7 pandemic=keepOut # tries to keep every pandemic out, then strict rules if it gets in
npm run policies -- 7    # tax and spending choices compared in the same futures
npm run data:australia   # download the source data again (also: data:birth-rate, data:economy)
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
and the facts that a pandemic began in 2020 and that Australia kept it out in 2020 and 2021.

| Average miss, 2011-2023 | Model | Guess: nothing changes after 2010 |
|---|---|---|
| People | **0.13m** | 2.48m |
| GDP per person | **$500** | $4,140 |
| Unemployment | 0.62 points | **0.60** |
| Budget balance | **1.07 points of GDP** | 2.40 |
| Debt | **10.00 points of GDP** | 20.82 |

**Deaths are closer, because we told it so.** That Australia kept the illness out is supplied, not predicted. The model gave it a 42% chance in 2020 and 71% in 2021.
It then has about 2,700 extra deaths in 2020 and 2,800 in 2021. Really there were 5,250 fewer than usual, then 2,751 more. It also has 10,100 on reopening in 2022, with no real figure here to compare.
With strict rules, as before 0.34.0, it had 13,300 and 16,000. The other misses grew a little: keeping it out costs less income and fewer lives than strict rules, and the model was already too rosy in those years. We did not change anything to fit.

This is a check that nothing is wildly off, not proof of accuracy. It is one country, and the size of the pandemic
shock was set by looking at 2020. Version 0.9.0 missed debt by only 2.03, but partly by luck: it assumed debt grows
by an extra 1.83% of GDP a year, while Australia's own figure up to 2010 was 0.16. The honest figure does worse here. See [docs/links.md](docs/links.md).

## World events and many versions

Financial crises, pandemics, oil crashes, resource price booms and crashes, and wars arrive by dice roll, sometimes together. Wars happen abroad and send refugees. How much they hurt depends on the country.
Because many numbers are uncertain, the sandbox also plays 100 versions of Australia, each with slightly different numbers.

Every link is labelled tested, researched or assumed in [docs/links.md](docs/links.md), with known problems.

## Pandemics: advice, strict rules or keeping it out

`sound advice x people follow it x people are able to = lives saved`

A pandemic costs lives as well as income. One the size of COVID-19 that nobody does anything about kills about 120 in every 100,000 people a year for two years, mostly older people.

- **The three parts multiply,** so one weak part ruins the rest. Sound advice needs ready plans, good ministers and some luck. Following it needs trust in government and in each other. Being able to needs enough money to stay home.
- **The governor sees that a pandemic has hit, then picks** advice, strict rules or keeping it out early. Strict rules win over half of those who would not follow, but tire people: used again the next year, they work half as well.
- **What it costs, for a pandemic the size of COVID-19 in 2024 with average luck:**

| | Lives lost over two years | Share saved | Income per person in the first year | Approval in the first year |
|---|---|---|---|---|
| Advice | 40,100 | 37% | 2.6% lower | 5 points lower |
| Strict rules | 33,300 | 47% | 3.3% lower | 9.5 points lower |
| Keep it out, average luck | 27,100 | 57% | 3.2% lower | 7.9 points lower |
| Keep it out, works both years | 18,000 | 72% | 3.0% lower | 5.8 points lower |
| Keep it out, fails at once | 33,300 | 47% | 3.3% lower | 9.5 points lower |

- **Keeping it out is a gamble.** Australia has a 43% chance in the first year, then 71% of holding it for a second. Preparation, an honest state and trust raise that, and full preparation makes it 78% and 88%. Tried late, or once the illness is in, it is only strict rules.
- **Reopening costs lives too.** A fifth of the deaths it avoided come the year after the illness ends. They are counted in the table.

- **Income comes back** when the rules or closed borders end, but about 1.6% of GDP of extra debt stays.
- **"Looking out for each other"** is a second part of culture, from 0 to 100. Australia starts at 48. It falls slowly as the wealth gap widens or society breaks down.
- **Preparation is a policy.** It starts at 50 out of 100. Spending 0.15% of GDP a year more lifts it towards 100, with about 85% of the way done in 5 years. It wears out as fast when the money stops, so it must be paid for in calm years.
- **What preparation buys:** if a pandemic the size of COVID-19 comes in 2034, after 10 years of paying, it saves about 3,100 of 48,800 lives with advice, 4,100 of 40,500 with strict rules, or 7,800 of 33,200 if it is kept out early. That is with average luck. Paying only once it has come saves almost nobody.
- **It works best with keeping it out.** Over 50 years, doing both cuts deaths from 163,000 to 103,000 on average across 100 versions (seed 1), and saves lives in all 91 that had a pandemic.
- **With advice alone, it is insurance that often pays nothing.** Over 50 years it saves about 8,000 of 163,000 lives on average across 100 versions (seed 1), but almost none in the middle version, because it only matters when it turns a failed roll into a good one. The studies disagree on whether it helps at all, so the range includes "not at all".
- **Happy years barely notice the dead,** so the rating now counts [avoidable deaths](#the-rating-four-grades-and-the-worst-one-limits-them) beside them. Life expectancy dips for two years, then recovers, so strict rules, preparation or keeping it out earn no more happy years, and slightly fewer over 50 years.
- **About 25,000 lives move the grade for deaths,** or half of what a COVID-sized pandemic costs with advice. But going broke kills far more, so what a response does to the budget can outweigh the lives it saves. Preparing and keeping pandemics out gets a B or better for deaths in 40 of 100 versions, a C in 40 and worse in 20. See [known problems](docs/links.md#known-problems).

Sizes are partly from studies and partly assumed. See [docs/links.md](docs/links.md#pandemics).

## Country character: mining and the range of industries

`range of industries → long-run growth` and `mining's share → how hard resource prices hit`

- **Mining** is 9.2% of Australia's output. A price crash costs about 2.6% of income after four years, about 0.7 points of unemployment and some tax, then passes. A boom does the opposite, and hurts when it ends.
- **Range of industries** starts at 0 (today) and moves over decades. A wider range raises growth a little and makes mining matter less.
- **Helping new industries is slow.** 1% of GDP a year, paid for by tax, lowers income for over 10 years and lifts it by about 1.2% after 25, in one typical future. Some years of it fail.

## Approval: nobody governs in a vacuum

`choice → what each group gains or loses → approval → how much can change next year`

Seven groups judge the government: low-income households, private workers, government workers, retirees, small business owners, big business bosses and non-citizens, who cannot vote but can protest. Owners and renters within each group see housing differently.

- **Approval starts at 50 out of 100.** At 50, two policies can move by their full yearly limit; at 25, only one. In the last year before an election, half as much gets through.
- **Asking for too much shrinks every part of the plan.** A plan worth eight full yearly steps takes 6 years with elections every 3 years, 9 with one every year and 5 with one every 10.
- **Raising company tax** by 1% of GDP: bosses fall to 10 and campaign, so approval drops about 6 points in the first year, then recovers over about 10. Businesses slowly invest less, which costs about 1% of income in the end, partly offset by lower debt. If the money goes to health, low-income households are happier with the government than before within 5 years.
- **One big step costs more than several small ones,** and losing something hurts more than gaining it pleases.
- **The popular choice can be the wrong one.** More health spending on borrowed money is the best-liked choice in its first year, and 89 of 100 versions go broke.
- **Elections can be lost.** A government is safe with approval above 43 and has an even chance at 33. Losing ends the game. Very low approval also helps push society towards breakdown.

The term is a starting setting: `australiaIn(2023, undefined, 4)` gives four years between elections. Group tastes are assumed. See [docs/links.md](docs/links.md).

## Poverty, the wealth gap and breakdown

`jobs lost → worse pay, more poverty → crime, unhappiness, lost trust → breakdown → businesses leave → more jobs lost`

- **Poverty** starts at about one in eight people. It is measured against what a decent life costs, which rises slowly with incomes and does not fall in a recession.
- **Welfare** is a choice, up or down by 3% of GDP. In calm years, 1% of GDP cuts poverty by about 2 points and crime by about 5%. It costs money every year.
- **The wealth gap** starts at 0.61, where 0 is equal and 1 is one household owning everything. It widens slowly and does a little harm. A tax on large fortunes narrows it.
- **Breakdown** runs from 0 (calm) to 100 (collapse). Joblessness, poverty, crime, lost trust and a broke government push it up, and several together push much harder. It rises fast and heals slowly. Above 30 it costs income, lives and safety, and keeps skilled migrants away.
- **No single problem reaches 100,** but one can set off the others. In a slump the size of Greece's, about a quarter of income, the score peaks near 12 in Australia. That is with a state as strong as Australia's: see below.
- **Going broke no longer ends the game.** Past 250% of GDP, lenders refuse for 8 years, half the debt goes unpaid and up to 8% of GDP of spending is cut by force. Any gap left is filled by printing money, so prices soar and poverty rises.
- **At 100 the game pauses with a report card,** then can go on. `npm run sandbox` asks in a terminal, and carries on by itself otherwise.
- **The rating** is four grades, below.

Sizes are mostly assumed. See [docs/links.md](docs/links.md).

## The rating: four grades, and the worst one limits them

A government is compared with one that changed nothing and had the same luck, which gets exactly C in all four.

| Judged on | A | B | C | D | Otherwise |
|---|---|---|---|---|---|
| **Happy years**: % more | 2 | 0.5 | -0.5 | -2 | E |
| **Avoidable deaths**, from any cause: % fewer among the same people | 0.44 | 0.11 | -0.11 | -0.44 | E |
| **Trust**: points more, in the government and in each other | 4 | 1 | -1 | -4 | E |
| **What is left behind** on the last day: debt, state strength and breakdown | 2 | 0.5 | -0.5 | -2 | E |

- **Overall** is the average, but at most one grade above the worst. So an E anywhere means D at best, and wealth cannot pay for deaths.
- **The first three count the 20 years left behind,** so living well on borrowed money does not score well.
- **What is left behind** is the average of three: 10% of GDP less debt, 5 points more state strength and 5 points less breakdown each count as 1. Going broke more often than if nothing had changed is an E.

The sizes are assumed. The report card shows all four grades and says which one held the overall grade down. See [docs/links.md](docs/links.md#known-problems) for what it gets wrong.

## State strength: why some countries collapse and others bend

`favours, long crises, crime → weaker courts and police → gangs, lost tax, less investment → the same problems do far more harm`

State strength runs from 0 to 100: honest courts, police and public service that do their job. It starts at 76, Australia's score in the 2025 Corruption Perceptions Index. Corruption is the rest.

- **It creeps down slowly by itself,** by about 10 points in 50 years. Crises, forced cuts and crime wear it down faster. It never heals by itself.
- **The government chooses** to fight corruption, or to do favours for donors, up to 2 steps either way. Favours make a government a little more popular while they stay hidden, and cost it about 8 points of strength in 10 years.
- **Fighting corruption can fail.** Each year rolls a number from 0 to 99, and the fight works if it is below `50 + experience/2 - corruption/2`. Experience means experience in catching corruption, and it grows with every year of trying. Australia starts with a 63% chance and reaches about 80% after 20 years. A state like Haiti's starts at about 13%. A failed year costs the same money.
- **Favours can come out.** One step has about a 15% chance each year in Australia, so a scandal within 5 years is slightly more likely than not. Two steps double the chance and the anger. A scandal costs about 6 points of approval for each step and fades over a few years.
- **Scandals have consequences where the law works.** Some favours stop, and someone can be forced out: about 1 in 9 for a first scandal in Australia, but over 1 in 3 for a second the next year. About 1 in 4 of those go to jail. In a state like Haiti's, usually nothing happens.
- **If the governor is to blame and forced out, the game is over.** A first scandal over one step of favours lands on the governor 1 time in 4, and on a minister otherwise. Bigger favours and repeated scandals reach the governor more often.
- **If a minister falls, the governor plays on** with lower approval, no favours for up to 5 years, and a replacement who is worse 4 times in 5. How much worse is rolled too. Poor ministers get less done and fail more often, but learn over several years.
- **Culture decides how risky that is.** "Speaking up", from 0 to 100, is how much people object to corruption and dare to say so. Australia starts at 75. It follows state strength, but over decades: people get used to corruption, go quiet, and make it safer still.
- **Below 60 the state starts to lose its grip.** Gangs recruit the poor and jobless, and the same problems do more harm.
- **The same slump, three countries.** A slump the size of Greece's takes breakdown to 12 in a state as strong as Australia's, 78 in one as weak as Greece's was (36), and 100 in one like Haiti's (16).
- **Unemployment matters less directly than before.** It does most of its harm by feeding poverty, crime and gangs.
- **A weak state barely recovers.** Rebuilding takes decades of effort: from 15, fighting corruption as hard as possible reaches about 30 after 50 years with average luck.
- **In Australia, collapse takes rot first.** Doing nothing never collapses in 100 versions, and reckless borrowing does in 2. With favours for donors, about 45 do, even though the governor is often thrown out along the way.

The direction comes from real collapses. Most sizes are assumed. See [docs/links.md](docs/links.md).

## Policies: tax, health, education, building, homes, welfare, corruption, industries and migration

A government can change tax, company tax, tax on large fortunes, policing, health, education, building (roads, rail, public buildings), public homes, welfare, corruption, help for new industries, pandemic preparation, skilled, family and refugee migration, and help for refugees. Every choice
can be replayed against the same world events, so the difference comes from the choice and not from luck. Middle of 100 versions
after 50 years (`npm run policies`, seed 1), for one lasting change of 1% of GDP unless noted. Happy years are averaged over all 50 years, not just the last. Lives saved is the average of the versions, against no change among the same people, and below zero is lives lost. The government keeps asking until all of it gets through, usually in one or two years:

| Choice | Life expectancy | Education /100 | GDP per person | Poverty | Crime /100 | State strength /100 | Worst breakdown /100 | Housing cost (start is 100) | Happiness /100 | Happy years, average of all 50 | Lives saved (000) | Went broke | Collapsed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| No change | 89.5 | 86.0 | $122,100 | 12.7% | 52.7 | 62 | 10 | 88 | 72.0 | 62.1 | 0 | 46 of 100 | 0 |
| Cut tax | 88.4 | 85.8 | $99,400 | 26.8% | 82.4 | 54 | 63 | 86 | 62.3 | 60.9 | -336 | 88 | 2 |
| Raise tax | 89.6 | 86.0 | $128,000 | 11.5% | 49.8 | 63 | 0 | 89 | 73.5 | 62.2 | 97 | 5 | 0 |
| Cut company tax | 88.4 | 85.8 | $100,200 | 26.8% | 82.3 | 54 | 63 | 86 | 62.3 | 60.7 | -330 | 88 | 2 |
| Raise company tax | 89.6 | 86.0 | $127,300 | 11.5% | 49.8 | 63 | 0 | 89 | 73.6 | 62.2 | 96 | 7 | 0 |
| More health, paid by company tax | 89.8 | 86.0 | $117,800 | 13.0% | 52.8 | 62 | 12 | 88 | 72.1 | 62.4 | 521 | 51 | 0 |
| More health, borrowed | 88.8 | 85.8 | $98,000 | 26.2% | 83.0 | 53 | 64 | 86 | 62.4 | 61.0 | 202 | 89 | 2 |
| More health, paid by tax | 89.8 | 86.0 | $118,300 | 13.1% | 53.1 | 62 | 11 | 88 | 71.8 | 62.3 | 526 | 50 | 0 |
| Cut health | 89.2 | 86.0 | $129,000 | 11.4% | 49.7 | 63 | 0 | 89 | 73.4 | 61.9 | -519 | 4 | 0 |
| More education, borrowed | 88.4 | 88.0 | $103,300 | 24.9% | 80.4 | 54 | 62 | 86 | 62.7 | 61.0 | -304 | 87 | 2 |
| More education, paid by tax | 89.5 | 88.1 | $125,700 | 12.7% | 52.4 | 62 | 8 | 88 | 72.4 | 62.1 | 16 | 44 | 0 |
| Cut education | 89.6 | 83.4 | $123,700 | 11.6% | 49.9 | 63 | 0 | 89 | 73.4 | 62.1 | 92 | 9 | 0 |
| More building, borrowed | 88.4 | 85.9 | $102,600 | 26.0% | 82.3 | 54 | 62 | 86 | 64.7 | 61.9 | -308 | 88 | 2 |
| More building, paid by tax | 89.5 | 86.0 | $124,600 | 12.7% | 52.5 | 62 | 8 | 88 | 73.6 | 62.9 | 12 | 44 | 0 |
| Cut building | 89.6 | 86.0 | $125,400 | 11.5% | 49.8 | 63 | 0 | 89 | 72.3 | 61.4 | 95 | 8 | 0 |
| More public homes, borrowed | 88.5 | 85.8 | $100,200 | 24.4% | 77.4 | 54 | 58 | 82 | 63.4 | 61.1 | -288 | 88 | 2 |
| More public homes, paid by tax | 89.6 | 86.0 | $121,200 | 12.1% | 51.7 | 62 | 10 | 83 | 72.1 | 62.3 | 33 | 46 | 0 |
| More welfare, borrowed | 88.7 | 85.8 | $102,200 | 20.8% | 71.1 | 56 | 52 | 87 | 66.0 | 61.3 | -209 | 89 | 2 |
| More welfare, paid by tax | 89.6 | 86.0 | $119,500 | 11.0% | 49.7 | 62 | 11 | 88 | 72.3 | 62.3 | 88 | 48 | 0 |
| Cut welfare | 89.5 | 86.0 | $128,300 | 13.5% | 52.5 | 63 | 0 | 89 | 73.2 | 62.0 | -4 | 6 | 0 |
| Fight corruption (1 step) | 89.6 | 86.0 | $133,800 | 12.0% | 50.1 | 81 | 4 | 88 | 73.2 | 62.2 | 47 | 36 | 0 |
| Favours for donors (1 step) | 88.1 | 85.9 | $82,400 | 35.0% | 100.0 | 28 | 95 | 86 | 52.8 | 59.4 | -482 | 82 | 45 |
| Favours for donors (2 steps) | 88.2 | 85.8 | $84,500 | 29.0% | 100.0 | 33 | 85 | 86 | 54.7 | 59.3 | -573 | 79 | 41 |
| Help new industries, borrowed | 88.6 | 85.9 | $109,700 | 25.0% | 74.6 | 55 | 56 | 86 | 64.3 | 61.2 | -249 | 84 | 2 |
| Help new industries, paid by tax | 89.6 | 86.0 | $130,300 | 12.0% | 50.7 | 62 | 5 | 88 | 73.0 | 62.1 | 44 | 39 | 0 |
| Cut help for industries by 0.5% | 89.6 | 86.0 | $121,800 | 11.9% | 50.5 | 63 | 1 | 88 | 73.2 | 62.1 | 55 | 25 | 0 |
| 50,000 more migrants a year, usual mix | 89.5 | 85.9 | $125,400 | 12.2% | 51.5 | 62 | 3 | 89 | 72.7 | 61.9 | -6 | 36 | 0 |
| 50,000 fewer migrants a year, usual mix | 89.1 | 86.0 | $113,900 | 18.5% | 59.2 | 60 | 30 | 87 | 69.9 | 62.1 | -22 | 61 | 0 |
| Migration set to the need each year | 88.6 | 86.1 | $103,600 | 25.5% | 70.6 | 57 | 47 | 88 | 66.4 | 61.8 | -108 | 79 | 1 |
| 20,000 more skilled migrants a year | 89.5 | 86.0 | $123,600 | 12.4% | 52.0 | 62 | 5 | 88 | 72.5 | 62.0 | 6 | 40 | 0 |
| 100,000 more skilled migrants a year | 89.5 | 85.8 | $131,100 | 11.8% | 50.1 | 63 | 0 | 89 | 73.3 | 62.0 | -6 | 16 | 0 |
| 100,000 more skilled, with public homes paid by tax | 89.5 | 85.8 | $130,500 | 11.2% | 49.3 | 63 | 1 | 84 | 73.6 | 62.2 | 26 | 16 | 0 |
| 100,000 more skilled, with building paid by tax | 89.5 | 85.8 | $133,400 | 11.8% | 50.0 | 63 | 1 | 89 | 74.6 | 62.9 | -2 | 16 | 0 |
| 20,000 more family migrants a year | 89.5 | 86.0 | $122,400 | 12.6% | 52.4 | 62 | 7 | 88 | 72.3 | 62.0 | -9 | 42 | 0 |
| 20,000 more refugees a year | 89.5 | 85.9 | $119,400 | 13.2% | 54.3 | 61 | 10 | 88 | 71.6 | 61.8 | -36 | 47 | 0 |
| 20,000 more refugees a year, with help | 89.5 | 85.9 | $121,600 | 12.7% | 53.7 | 62 | 8 | 88 | 71.9 | 61.9 | -19 | 45 | 0 |
| No refugees | 89.6 | 86.0 | $122,800 | 12.5% | 50.9 | 62 | 9 | 88 | 72.5 | 62.3 | 31 | 46 | 0 |
| Pandemic preparation of 0.15%, paid by tax | 89.5 | 86.0 | $122,000 | 12.7% | 52.7 | 62 | 10 | 88 | 72.0 | 62.1 | 8 | 46 | 0 |
| The same, and keep pandemics out | 89.5 | 86.0 | $118,700 | 13.3% | 54.2 | 62 | 12 | 88 | 71.4 | 62.0 | 33 | 50 | 0 |

- **Doing nothing is no longer safe.** An older population costs more in pensions, health and aged care, and health care itself keeps getting dearer, so 46 of 100 versions go broke within 50 years.
  Raising tax by 1% of GDP cuts that to 5, and by 2% to none. Raising company tax by 1% cuts it to 7.
- **Going broke is a disaster people live through.** The table shows the middle version after 50 years. When most versions go broke, poverty rises to about 21% to 27%. Averaged over all 50 years that costs about 0.25 to 1.3 happy years, but 6 to 9 in the 50th year, because most of the harm comes late. Even then society rarely collapses completely while the state is honest: in at most 2 of 100 versions here, and 5 with seed 7.
- **Favours for donors are the worst choice we test,** and the damage takes decades to show. Scandals make them a gamble for the government, and end the game for 28 of 100 governors who do one step of them, and 79 who do two. In this table the next governor changes nothing, which is why two steps look no worse than one: they are caught sooner. Fighting corruption still costs little over 50 years, which is probably too kind: nobody fights back except big business.
- **Welfare is worth it only if it is paid for.** Paid for by tax, it cuts poverty and crime and adds about 3 happy months (62.3 years against 62.1). Borrowed, it ends with *more* poverty in 48 of 100 versions, because the country goes broke. Cutting it saves the budget, but leaves fewer happy years in 68.
- **The migration need is a minimum, not a target.** It is the number that keeps the number of people aged 15 to 64 from shrinking: about zero today, 140,000 a year by 2043 and 252,000 by 2063.
  Following it exactly means cutting migration now and raising it too late, and 79 of 100 versions go broke.
- Borrowing helps at first and hurts later. Building pays off if it is paid for.
- **Extra building and help for new industries can fail.** Each year has its own roll, with the same chance as fighting corruption: 63% in Australia at first, and about 80% after decades of practice. The money is spent either way.
  A failed year of building loses a quarter of its value and the rest is late. A failed year of help for industries loses 60%. Corrupt states and poor ministers fail more often, so they get less from the same money.
- **Failure hardly changes these results,** because our sizes already allowed for ordinary failures and people learn by trying. Paid for by tax, help for new industries still leaves nobody poorer in 100 versions, which is probably too kind.
- **Cutting health makes the country richer but costs lives.** Cutting 1% takes two to three months off the average life.
- **Happy years** are length x quality of life: 80 years at 70 out of 100 is 56 happy years. They catch what income and happiness alone miss.
  Cutting health leaves people poorer in none of the 100 versions, but with fewer happy years in 70. Most of the rest are versions that would otherwise go broke. It costs 519,000 lives on average.
- **Education is slow.** In one typical future, more education paid for by tax lowers income for over 10 years, then lifts it by about 0.7% after 25, once
  the children taught have become workers. Cutting it looks nearly free for 10 years.
- **Who migrates matters.** 20,000 more skilled migrants a year lower income in 2 of the 100 versions. The same number of refugees lowers it in 98 of 100 (by about 1%), and raises
  crime by about 4% after 50 years. Helping refugees settle shrinks both effects.
- **Offering places is not the same as filling them.** Skilled people choose where to go. Australia fills its places unless jobs are scarce, so its results barely move.
  The same offer from a country with India's income would fill about 6% of them.
- **Where refugees come from matters.** Over 20 calm years, 20,000 more refugees a year raise crime by about 2%. If all refugees fled a long war (younger, little schooling) it is about 4%,
  and about 1% if they fled a sudden one from a well-schooled country. Wars decide which groups come.
- **Wars barely move Australia.** Unplanned arrivals come to about 190,000 people over 50 years in the middle version, raising crime by 0.4%. They pushed 1 more version of 100 broke when added in 0.20.0. A country next door to a war would feel far more.
- **More people make housing dearer until builders catch up.** 100,000 more skilled migrants a year make it about 7% dearer after 10 to 20 calm years, then the gap shrinks to 2% by year 50.
  Spending 1% of GDP a year on public homes makes it 4% to 5% cheaper, enough to cancel that.
- **Housing gets cheaper on its own later** (about 11% by 2073 in the middle version), because ageing slows the growth in adults. This is a result of our assumptions, not a forecast.
- **Growth in people needs growth in services.** Extra migrants share the same roads, hospitals and schools until these catch up. 100,000 more a year in the usual mix makes people about 3% richer after 50 calm years, but slightly less happy throughout.
  For 100,000 more skilled migrants, happy years fall in 65 of the 100 versions. Adding 1% of GDP of building, paid for by tax, cuts that to 1.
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

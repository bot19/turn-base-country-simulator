# Changelog

## 0.44.0

- A governor forced out over a scandal now gets a D at best. One jailed after 5 years could still get a C.
- The report card says how many refugees were given safety. It does not move the grade.
- The README policy table is measured again, with new rows for taxing fortunes, policing and doing everything at once, and a "Voted out" column. Every figure quoted around it is updated.
- The old history tests give exactly the same results as in 0.34.0.
- The four open questions are answered for now, in orange. All decisions to review are in `docs/review.md`.

## 0.43.0

- An AI can now govern: `npm run ai -- 7 10 "claude -p"` plays 10 years of future 7 with any command that reads a briefing and prints its choices. It is graded like a person, beside three simple governments in the same future.
- The briefing hides the country's name, the year and real sizes, so an AI cannot play from memory. The command runs in an empty folder, so it does not start beside the game's code.
- Answers that break the rules are explained and tried again twice. After that, nothing changes that year.
- Tested with a scripted player only, not yet with a real AI.

## 0.42.0

- Indonesia can now be played: `npm run sandbox -- 7 country=indonesia`. It has its own people, income, debt, state strength, death rates and exposure to shocks, and otherwise uses Australia's rules.
- Its ages are worked out from past birth and death rates, because this project has no count. They match the real share of working age within half a point.
- Poorer countries now win back less income after a pandemic. Australia is unchanged.
- A state that has long been weak now holds steady. It rots only if it gets weaker than its usual. Australia is unchanged.
- The report card only says a state is losing its grip if it was not that weak to begin with.

## 0.41.0

- The wealth gap now widens slowly by itself, from 0.61 to about 0.64 in 50 years.
- A new choice, `wealthTax`: a tax on inheritances and large fortunes, up to 1% of GDP. It narrows the gap and helps the budget. Business owners hate it, and it slows investment a little.
- A new choice, `policing`: police, courts and prisons, up or down by 0.5% of GDP. More of it cuts crime over a few years, less so in a corrupt state.
- Four new uncertain numbers, so the 100 versions are drawn afresh and results shift slightly.

## 0.40.0

- A new event: floods, fires and storms worse than an ordinary year's. They kill, destroy homes and cut income, and grow more common as the climate warms. A prepared country loses less. They have their own dice, so other events are unchanged.
- Deep slumps now cost jobs faster than mild ones, as in 23 rich countries. A slump with Greece's yearly falls takes unemployment to 24%, not 14%.
- The report card names big disasters and their deaths.
- The test slump "the size of Greece's" now costs a state like Greece's 27% of its income, as the real one did. It used to cost far more.
- Three new uncertain numbers.

## 0.39.0

- Governments can now lose elections, which ends the game. They are safe with approval above 43, have an even chance at 33 and always lose below 23. Comparisons carry on under a government that changes nothing, as after a scandal.
- Over 50 years, 13 of 100 governments that change nothing are voted out, 57 that cut health and 86 that do many favours for donors (seed 1).
- `npm run policies` shows how often each choice is voted out. It uses more of the computer's cores, and takes about 20 seconds.

## 0.38.0

- A government can ask people to share a cost: `ask` puts this year's changes and pandemic response to a vote. Trust in the government and each other, and danger, win votes. Cost loses them.
- If people say yes, all of it goes through, more people follow the rules and it costs less approval. If they say no, none of it happens, and only advice is left for that whole pandemic. They are asked at most once a term, and always when a pandemic arrives.
- A pandemic with few deaths now wins approval and brings people together for a while. Many deaths push them apart and lower happiness while they last. The first year of strict rules no longer costs approval by itself.
- Try it with `npm run sandbox -- 7 pandemic=strict ask=yes`. The report card shows each vote.
- Eight new uncertain numbers and one new roll.

## 0.37.0

- Neglect now costs approval: 5 points a year (0 to 12) for each extra death per 1,000 people that a government's own choices caused, more where people speak up. It fades by about a third a year.
- To know which deaths are its own, each game plays the same country and luck beside it, with nothing changed. Bad luck is never blamed, and neither is a new government for the last one's deaths.
- A health cut of 1% of GDP now costs about 4 points of approval for as long as it lasts, in one typical future, and its grade for trust falls from a B to a C.

## 0.36.0

- Every government now raises tax as debt climbs: 0.04% of GDP for each 1% of GDP of debt above 58%, at most 0.5% more a year. It costs growth and approval like any other tax, and nobody can switch it off.
- If nothing else changes, 6 of 100 versions go broke within 50 years, down from 46, and 81 within 75 years, down from all 100. The cause was a spiral of debt interest that no government ever reacted to.
- The `npm run australia` results are unchanged, because debt was below 58%. The README figures will be updated once the rest of the list is built.
- Three tests assumed runaway debt and now start from a worse position, or allow a few more unfilled places for skilled migrants.
- Decisions for the owner to review are now collected in [docs/review.md](docs/review.md).

## 0.35.3

- A complete breakdown of society now adds 10% more deaths, not 30%. Going broke was deadlier than real defaults: it now costs about 1.0 million lives over 16 years, not 1.5 million, and life expectancy falls by 1.6 years at worst, not 2.4.
- Cutting health looks worse, as it should: it gets an A in 14 of 100 versions, down from 34, because the bankruptcy it avoids is less deadly. Preparing and keeping pandemics out saves 33,000 lives on average, up from 22,000.
- How often the country goes broke is unchanged, and so are the `npm run australia` results. The README table and figures are updated.

## 0.35.2

- The grade for deaths is stricter: about 25,000 lives over 70 years now move it, not 56,000. That is half of a COVID-sized pandemic with advice, as first intended. The other three grades are unchanged.
- New known problems: going broke kills about 1.5 million people over 16 years, which looks too many, and every version goes broke within 75 years if nothing changes. Neither was changed.

## 0.35.1

- Agreed that deaths a government causes should change those left alive. The evidence, a proposed design and its sizes are in the [roadmap](docs/roadmap.md#4-deaths-change-the-living). Nothing is built yet.

## 0.35.0

- A government is now judged on four things, not happy years alone: happy years, avoidable deaths, trust and what is left behind. Each gets a grade against changing nothing with the same luck, and the overall grade is at most one above the worst. So wealth cannot pay for deaths.
- Avoidable deaths come from any cause. Each year both governments' death rates meet the same people, so migration and ageing do not count.
- The report card shows the four grades, the lives saved or lost, and which grade held the overall one down.
- `npm run policies` now averages happy years over all 50 years, not only the 50th, and shows the average number of deaths avoided. Preparing and keeping pandemics out costs 0.10 happy years on average, not 0.8 in the middle version's last year. The README table and figures are updated.
- One COVID-sized pandemic is 0.21% of all deaths over the 70 years counted, not the 0.5% first guessed, so alone it rarely moves a grade. Going broke matters far more. Both are in the [known problems](docs/links.md#known-problems). The sizes were not changed.
- The simulated futures are unchanged. The country now also remembers each year's death rates, for the rating.

## 0.34.1

- Agreed that the model should capture shared sacrifice: people choosing a cost together to protect each other. The evidence, proposed sizes and open questions are in the [roadmap](docs/roadmap.md#3-shared-sacrifice). Nothing is built yet.
- New known problem: the policy comparison reads only the 50th year. Averaged over all 50, preparing and keeping pandemics out costs about 0.1 happy years, not 0.5 to 0.9.

## 0.34.0

- A third choice when a pandemic hits: keep it out early, with `npm run sandbox -- 7 pandemic=keepOut`. Preparation, state strength and trust set the chance: 43% in Australia today and 78% when fully prepared, then 71% and 88% of holding it a second year.
- While it holds, 90% of deaths are avoided, at half the income cost of strict rules and with no lost approval. If the illness gets in, or it is tried late, it is strict rules. A fifth of the deaths avoided come the year after the illness ends.
- In a COVID-sized pandemic in 2034, with average luck, it loses 33,200 lives, against 40,500 with strict rules and 48,800 with advice. After 10 years of preparation it loses 25,400. The score still barely notices.
- `npm run australia` is now told that Australia kept the illness out in 2020-21. Extra deaths go from 13,300 and 16,000 to 2,700 and 2,800, against 5,250 fewer and 2,751 more really. The five average misses grow slightly (debt from 9.80 to 10.00), because keeping it out costs less than strict rules and the model was already too rosy.
- Four new uncertain numbers and one new roll. The report card and sandbox say whether it was kept out or got in, and how many died on reopening. `npm run policies` has a row for it.
- With advice or strict rules, single futures and the old rows of `npm run policies` are unchanged. The sandbox's 100 versions differ for the same seed, because the new uncertain numbers use up dice rolls.
- Corrected a rounding slip in the README: strict rules save 47%, not 48%.

## 0.33.1

- Agreed a third choice when a pandemic hits, keeping the illness out early. Its design, and how ten countries really did, are in the [roadmap](docs/roadmap.md#keep-it-out-early). No change to the simulator.

## 0.33.0

- Extra building and help for new industries can now fail. Each year of either gets a roll with the usual chance, 63% in Australia today, with experience of its own that grows by trying. The money is spent either way.
- A failed year of building loses a quarter of its value, and the rest arrives 1.75 years late on average. A failed year of help for industries loses 60% of its effect. Corrupt states and poor ministers get less from the same money.
- Average luck in Australia today gives the old result, apart from lateness. Experience then lifts the chance to over 80%, so after 50 years both policies look slightly better than before, not worse. Help for industries paid for by tax still leaves nobody poorer in 100 versions.
- Three new uncertain numbers: what a failed year of each loses, and how late building is.
- The report card counts the years that worked, and the sandbox table shows each year's result when the policy is aimed for.
- Without extra building or help for industries, single futures, `npm run policies` and `npm run australia` are unchanged. The sandbox's 100 versions differ for the same seed, because the new uncertain numbers use up dice rolls.

## 0.32.1

- Settled the design of dice for building projects and help for new industries in the [roadmap](docs/roadmap.md), with evidence.
- Explained why Indonesia recovers from a pandemic too fast, and why it is left alone. No change to the simulator.

## 0.32.0

- Pandemic preparation is now a policy, the 14th dial: `npm run sandbox -- 7 preparation=0.1`. Spending up to 0.2% of GDP a year more lifts it from 50 towards 100 over years, and it wears out as fast when the money stops.
- Being prepared makes sound advice likelier. After 10 years at 0.15% of GDP, a COVID-sized pandemic kills about 3,100 fewer people with advice (48,800 without) and 4,100 fewer with strict rules (40,500 without). It earns very slightly fewer happy years, because the score barely notices the deaths.
- Three new uncertain numbers: what it costs, how fast it builds and how much it helps, which may be not at all.
- `npm run policies` has a row for it. The report card names it, and the sandbox table shows its level when it is aimed for.
- With preparation untouched, single futures, `npm run policies` and `npm run australia` are unchanged. The sandbox's 100 versions differ for the same seed, because the new uncertain numbers use up dice rolls.

## 0.31.0

- Pandemics now kill. One like COVID-19 that nobody acts on kills about 120 in 100,000 people a year for two years, from age 15 up. Lives saved are sound advice x people who follow it x people who are able to.
- The governor sees that a pandemic has hit, then picks advice or strict rules: `npm run sandbox -- 7 pandemic=strict`. Strict rules save more lives, cost income and approval while they last, and work less well when used again soon.
- Added "looking out for each other", a second part of culture. It starts at 48 and moves slowly with the wealth gap and breakdown.
- The report card and sandbox table show lives lost, the share saved and how.
- The report card now compares with a government that had the same dice rolls, not average luck. It made no difference until doing nothing used a roll.
- `npm run australia` uses strict rules in 2020-21 and compares extra deaths. It fails badly: 13,300 and 16,000 more deaths, against 5,250 fewer and 2,751 more. Its other misses shrank slightly, because the cost of strict rules lands where the model was too rosy.
- Years without a pandemic are unchanged. Sandbox futures differ for the same seed, because new uncertain numbers use up dice rolls.

## 0.30.4

- Settled the rest of the pandemic design in the [roadmap](docs/roadmap.md), with a range and a reason for each number. Decisions made by Claude are tagged orange.
- Corrected the pandemic evidence after checking the papers: the world average of 120 extra deaths per 100,000 people is for each year, not for two years. Three links and one survey figure were also wrong. No change to the simulator.

## 0.30.3

- Fixed the IMF budget download, which failed because the IMF site refuses Node's own requests. It now uses `curl`.
- Added `npm run data:budget`, which downloads only the IMF data that a new copy of the repo is missing. `npm run data:economy` still downloads everything. No change to the simulator.

## 0.30.2

- Added [decisions](docs/decisions.md): every aspect of the simulator at a glance, with a coloured tag for who decided it. Four linked pages hold the key decisions. It replaces the planned numbers document. No change to the simulator.

## 0.30.1

- Added a [roadmap](docs/roadmap.md): what is still to be done, in order, with the pandemic design agreed so far. `AGENTS.md` and the README point to it. No change to the simulator.

## 0.30.0

- A scandal now lands on the governor or on a minister. Bigger favours and repeated scandals reach the governor more often.
- If the governor is forced out, the game is over and the report card says so. `play` can be given a successor to carry on, which the 100-version comparisons use so that every plan covers the same years.
- If a minister is forced out, the governor plays on with a replacement, picked by dice: worse 4 times in 5, by an amount that is also rolled. Poor ministers get less done and fail more often, then learn.
- Scandals now follow the government after a minister falls, instead of being wiped clean.
- `npm run policies` counts how often the governor was forced out.
- The 2011-2023 check is unchanged. Sandbox futures differ from 0.29.0 for the same seed, because new uncertain numbers use up dice rolls.

## 0.29.0

- Scandals now have consequences. Some favours stop, and the leader can be forced out or jailed. A second scandal soon after the first is far more dangerous than one alone.
- It depends on courts that work and people who speak up. In a corrupt state, usually nothing happens.
- After a leader falls the game goes on under the next one, who is watched too closely to do favours for up to 5 years. Asking for them then changes nothing.
- Voters reward a clean-up that works, more so where people speak up.
- With constant favours for donors, 55 of 100 versions of Australia collapse (was 63).
- The report card says when leaders fell. The 2011-2023 check is unchanged. Sandbox futures differ from 0.28.0 for the same seed, because new uncertain numbers use up dice rolls.

## 0.28.0

- Scandals: favours for donors can come out, about 15% a year for one step in Australia. That costs approval, which fades back over a few years.
- Speaking up: a new trait of the country, from 0 to 100. It is how much people object to corruption and dare to say so. Australia starts at 75. It follows state strength over decades, so corruption slowly makes itself safer.
- Favours are now a gamble rather than easy popularity. They still ruin the country if a government keeps going.
- The report card names the first scandal and how many there were. `npm run sandbox -- 7 integrity=-1` shows the chance each year.
- The 2011-2023 check is unchanged. Sandbox futures differ from 0.27.0 for the same seed, because new uncertain numbers use up dice rolls.

## 0.27.0

- Dice: fighting corruption can now fail. The chance is `50 + experience/2 - corruption/2`, where experience is in catching corruption and grows with every year of trying.
- Australia starts with a 63% chance. A state like Haiti's starts at about 13%, so rebuilding one is much slower.
- The report card counts how often the fight worked, and `npm run sandbox -- 7 integrity=1` shows the chance and result.
- Every plan still faces the same world events, and now the same luck. Results for all other plans, and the 2011-2023 check, are unchanged.

## 0.26.0

- State strength: how honest and capable courts, police and the public service are, from 0 to 100. Australia starts at 76. It creeps down slowly, and crises, forced cuts and crime wear it down faster.
- New choice: fight corruption, or do favours for donors in return for a little popularity.
- Breakdown now depends on it. The same problems strain a strong state and break a weak one, and a weak one barely recovers. Below 60, gangs recruit the poor and jobless.
- Unemployment pushes breakdown less directly. It mostly works through poverty, crime and gangs.
- Collapse in Australia now needs a weakened state: none of 100 versions if nobody acts (was 2), but 63 with favours for donors.
- The 2011-2023 check is unchanged. Sandbox futures differ from 0.25.0 for the same seed, because new uncertain numbers use up dice rolls.

## 0.25.0

- Poverty and the wealth gap. Job losses, lower pay and dearer housing raise poverty, which raises crime and lowers health and happiness.
- New choice: welfare, up or down by 3% of GDP.
- Breakdown score from 0 to 100. Several problems at once can bring society down. At 100 the game pauses with a report card and a rating, then can go on.
- The rating compares happy years with a government that changed nothing and had the same luck, including the 20 years left behind.
- Going broke no longer ends the game. Lenders refuse for 8 years, half the debt goes unpaid and spending is cut by force and money is printed to fill the gap. Policy results no longer count it as zero.
- Most of the effect of unemployment on crime now goes through poverty, so nothing is counted twice.
- `npm run sandbox -- 7 health=1` aims for policies you name.
- The 2011-2023 check is unchanged. Sandbox futures differ from 0.24.0 for the same seed, because new uncertain numbers use up dice rolls.

## 0.24.0

- Approval: seven groups of people judge every choice and how life changes. Low approval shrinks how much a government can change each year, and so does the last year before an election.
- Years between elections is a starting setting. Nobody can be voted out yet.
- New choice: company tax, up or down by 3% of GDP. Angry bosses campaign against a rise, and businesses slowly invest less.
- Very unpopular governments face strikes and protests, which cost growth and jobs.
- `npm run policies` now keeps asking for each choice until it gets through, and shows approval. Rows that used to change over two years move slightly.
- The 2011-2023 check is unchanged. Sandbox futures differ from 0.23.0 for the same seed, because new uncertain numbers use up dice rolls.

## 0.23.0

- Country character, part one: Australia now has a reliance on mining and a range of industries. Both move slowly.
- New world events: resource price booms and crashes, about one a decade, mostly small. A crash the size of 2012-16 costs about 2.6% of income and 0.7 points of unemployment, then passes.
- New choice: help for new industries, up to 1% of GDP a year. It costs money first and pays off after decades. It may look too good, because it never fails yet.
- The 2011-2023 check is unchanged. Adding a price crash to it improves unemployment, budget and debt but worsens GDP per person, so it is left out and noted.
- One education test now measures at year 40, not 50, because runaway debt can hide the lost learning by then.
- Sandbox and policy futures differ from 0.22.0 for the same seed, because price swings use up dice rolls.

## 0.22.0

- Crowded services: extra migrants share the same roads, hospitals and schools until these catch up. That costs some income, health, learning and happiness.
- Migration now has a real trade-off. 100,000 more skilled migrants a year lowers happy years in 28 of 100 versions, up from none. More building, paid for by tax, cuts that to none.
- Building now affects happiness directly, so cutting it no longer looks harmless.
- Sandbox futures differ from 0.21.0 for the same seed, because a new uncertain number uses up dice rolls.

## 0.21.0

- Housing: when adults arrive or grow up faster than builders expect, homes get scarce, housing gets dearer and people are less happy. Builders slowly catch up.
- New choice: public homes, up to 1% of GDP a year.
- 100,000 more skilled migrants a year make housing about 7% dearer after 10 to 20 years. That is not enough to stop skilled migration looking too good. Crowded services are still missing.
- `npm run policies` now uses four processor threads and takes about 11 seconds.
- Sandbox futures differ from 0.20.0 for the same seed, because new uncertain numbers use up dice rolls.

## 0.20.0

- Wars abroad are a new world event. Each sends refugees: most stay next door, a few arrive unplanned, and some fill planned places.
- Each war has its own size, distance and level of schooling, and long wars leave more people who grew up in one.
- Wars barely move Australia: 1 more version of 100 goes broke. New dice rolls change every seed's future, so 50 of 100 now go broke if nobody acts (47 before), mostly by luck.
- The check against the Productivity Commission now uses calm years. It shows less migration costs about twice what they found.
- Notes corrected: refugees with degrees do work, often in jobs below their skills.

## 0.19.0

- Source: each group of newcomers now carries its age, schooling and experience of war. These change how soon they find work, what they earn and their effect on crime.
- Refugees are now 3 years younger than other migrants, close to the real figure. Results for more or fewer refugees move slightly; with no policy change they stay the same.
- Nothing changes the groups yet. Wars will, in the next version.
- The sandbox's futures differ from 0.18.0 for the same seed, because new uncertain numbers use up dice rolls.

## 0.18.0

- Pull: skilled migration is now places *offered*. How many are filled depends on jobs, income against other rich countries, and crime.
- Australia still fills its places except when jobs are scarce, so its results barely change. A poor country offering the same places gets almost nobody.
- Ageing is now shown as working-age people per person over 65 (3.8 today), which is easier to read than its opposite.

## 0.17.0

- Migration uses the real ABS figures up to June 2026, then 235,000 a year (was 230,000 throughout, which missed about 330,000 people).
- Health care now gets dearer over time, on top of ageing. Half of Treasury's figure is charged in a typical version, because the budget rule already includes some of it.
- With no action, 47 of 100 versions go broke within 50 years, up from 35. Raising tax by 1% of GDP cuts that to 4.
- "Older per 100 workers" is now "over-65s per 100 aged 15-64", which is what it always measured.
- Australia 2011-2023: the average debt miss fell from 10.77 to 10.21 points of GDP, and GDP per person from $540 to $530.

## 0.16.0

- Ageing now costs the budget: more pensions, health and aged care, less any saving on schools. Superannuation shrinks the age pension over time.
- With no action, 35 of 100 versions go broke within 50 years, up from 3. Raising tax by 1% of GDP cuts that to 1.
- New advice for the governor: how many migrants a year would stop the workforce shrinking. It is a minimum; following it exactly does badly.
- Australia 2011-2023: the average debt miss fell from 11.30 to 10.77 points of GDP, and GDP per person from $550 to $540.

## 0.15.0

- Migration is now three policies: skilled, family and refugees. They differ in how soon they find work, what they earn and what they cost.
- New policy: help for refugees to settle and find work.
- When jobs are scarce, more newcomers are left without work.
- Crime is a new score. It rises with unemployment, and with refugees without work a year after they arrive. It lowers happiness.
- Results with no policy change are the same as in 0.14.0, apart from small changes in happiness.
- Recorded that happy years favour taking no refugees, because they leave out what refugees gain. This must be settled before an AI governs.

## 0.14.0

- Migration is a new policy: up to 50,000 more or fewer people a year, 150,000 in total.
- Fixed ageing hurting income about twice as much as it should: a change in the share of workers no longer builds momentum.
- Australia 2011-2023: average misses rose slightly, from $500 to $550 for GDP per person and from 10.65 to 11.30 points for debt.
- Recorded that more migration has almost no downside yet, which must be fixed before an AI governs.

## 0.13.0

- Happiness: income, length of life, jobs and falling income move it. Scored out of 100.
- Happy years (life expectancy x happiness) show the harm of cutting health, which income and happiness alone mostly miss.
- Recorded that these links have the wrong direction for Australia since 2011: real happiness fell while they say it should have risen.
- `npm run policies` now prints results and comparisons as two tables.

## 0.12.0

- Education is a new dial: money changes what 5 to 21 year olds learn, which changes income once they are workers. Each age group is followed.
- Education is scored out of 100 on the UN's scale.
- `npm run policies` compares twelve choices. Its other results moved slightly, because each version now draws two more numbers.

## 0.11.0

- Health replaces the vague "services" dial: spending changes death rates slowly, which changes life expectancy, population and income.
- Health is scored out of 100.
- The sandbox learns births, deaths and migrant ages up to its 2023 start. Life expectancy used to jump by 1.5 years in the first year.
- New systems are now judged by common-sense tests, with history as an alarm only.

## 0.10.0

- Public spending: services and building can be raised or cut each year. Building pays off slowly and wears out.
- `npm run policies` replaces `npm run tax` and compares nine choices.
- Unexplained debt growth now uses Australia's own history, not an average that included oil states. With no action, 5 of 100
  versions go broke, down from 46.
- Australia 2011-2023: the average debt miss rose from 2.03 to 10.65 points of GDP. GDP per person improved from $690 to $500.
- Recorded that cutting services looks free, which must be fixed before an AI governs.

## 0.9.0

- Debt now costs something: interest that rises with debt, and slightly lower income.
- A country whose debt passes 250% of GDP is broke, and the game ends.
- Australia 2011-2023: the average debt miss fell from 4.48 to 2.03 points of GDP. GDP per person got worse, from $290 to $690.

## 0.8.0

- First policy: tax can be raised or cut each year, with effects on growth, jobs, budget and debt.
- `play()` takes a governor that makes each year's choices. World events stay the same whatever it chooses.
- `npm run tax` compares tax choices in the same futures.
- Recorded that high debt does no harm yet, which must be fixed before an AI governs.

## 0.7.0

- World events: financial crises, pandemics and oil crashes, with chain reactions and a repeatable seed.
- Uncertain numbers are now ranges, and the sandbox plays 100 versions of the country.
- Fixed unemployment creeping up in long runs: growth is now compared with the country's own usual pace.
- Added the "believable, not a forecast" goal and method.

## 0.6.0

- `stepCountry`: six linked systems move Australia forward one year at a time.
- Final economy test recorded: budget and debt pass, growth passes in part, jobs does not.
- Unemployment uses a published Reserve Bank of Australia estimate instead.
- Every link is labelled tested, researched or assumed.

## 0.5.0

- Economy rules: growth, jobs, budget balance and debt, with World Bank data for 159 countries.
- IMF budget data is downloaded locally and not stored in the repo.
- Test plan and pass mark, fixed before the final test is run.

## 0.4.0

- Birth-rate system linked to Australia's population system. The linked model beats both simple guesses for 2011-2023.
- Final birth-rate test recorded: the rule passes, the wealth link does not.

## 0.3.0

- Birth-rate rule learned from other countries, with data for 159 countries.
- Test plan and pass mark, fixed before the final test is run.

## 0.2.0

- Population system for Australia: ageing, births, deaths and migration by single year of age.
- Backtest against real history, compared with two simple guesses. The model does not beat both yet.

## 0.1.0

- Project setup.
- Australian population, births, deaths and migration for 1989-2025, with the script that downloads them.

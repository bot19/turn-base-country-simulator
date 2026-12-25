# What is still to be done

Work from the top. **Agreed** means the owner said yes. **Proposed** means ask before building.
Every aspect and who decided it is in [decisions.md](decisions.md).
What is already built is in the [changelog](../CHANGELOG.md), and known weak spots are in [links.md](links.md#known-problems).

| Order | Step | Status |
|---|---|---|
| 1 | Pandemic response | ✅ Built. Keeping it out early came last, in 0.34.0 |
| 2 | Dice for building projects and help for new industries | ✅ Built in 0.33.0 |
| 3 | Shared sacrifice: people choose it together | ✅ Built in 0.38.0 |
| 4 | Deaths change the living | ✅ Neglect built in 0.37.0. Killing on purpose left out |
| 5 | Later list | Ideas, not designed, so ask before building |

## 1. Pandemic response

Built: deaths, the three parts, advice, strict rules or keeping it out early, looking out for each other, and preparation. How it works is in [links.md](links.md#pandemics).

### Agreed

**Pandemics cause deaths.** Start from the world average for COVID-19, for a COVID-sized pandemic in an unprepared country, mostly older people.
That was [about 120 extra deaths per 100,000 people a year](https://pmc.ncbi.nlm.nih.gov/articles/PMC8912932) in 2020-21, so about 230 over the two years. The US had about 179 a year, and 21 countries were above 300.
**Correction:** this page used to say 120 over two years. The paper's figure is for each year, and the owner confirmed 230.

**What saves lives:**

`sound advice x people follow it x people are able to = lives saved`

They multiply, so one weak part ruins the rest: advice to keep apart fails if everyone must pack into the same train.

| Part | Driven by |
|---|---|
| Sound advice | ministers, earlier preparation, a dice roll (`src/chance.ts`) |
| Follow it | trust in government (reuse approval and state strength) and trust in each other |
| Able to | money and rules that let people stay home |

**A second culture trait, "looking out for each other"** (0-100), beside "speaking up". It is separate from trust in government: Japan had [low trust in government](https://formative.jmir.org/2022/8/e34268), but people still followed the advice.

**The governor picks advise or strict rules when a pandemic hits:**

- Advising keeps trust and costs less income, but only works if people already trust the government.
- Strict rules win over about half of the people who would not follow, and cost more income.
- Used again soon, they work about half as well. They recover over about 10 years.
- They still fail if people cannot afford to stay home.

Example: if 60 in 100 would follow advice, strict rules get 80 the first time and 70 a year later.

### Settled by Claude

The owner can change any of these. Ranges are low / typical / high. **Assumed** unless a source is given.

| Question | Answer |
|---|---|
| Which shocks | Pandemics only. Floods and fires came later, in 0.40.0 |
| Deaths | 14 / 18 / 27% more deaths a year at ages 15 and over, for two years, times severity. That is 96, 120 and 179 per 100,000 against Australia's usual 660 or so. None under 15, where [no rise was seen](https://content.actuaries.asn.au/resources/resource-ce6yyqn64sx3-2093352434-53831) |
| Sound advice | A roll each pandemic year, with the usual chance: `50 + experience/2 - corruption/2`. Experience is preparation, plus or minus ministers. If the roll fails, plans or supplies were not ready, and advice is only 0.2 / 0.4 / 0.7 as good |
| Following advice | A mix of trust in government (average of approval and state strength) and looking out for each other. The second counts for 0.3 / 0.5 / 0.7 of it |
| Able to stay home | 94% of people with enough money, as in [an Israeli survey](https://doi.org/10.1377/hlthaff.2020.00382). People in poverty are 0.4 / 0.7 / 1 less able. The low end is from the same survey |
| Does welfare count | Yes, because it already lowers poverty. It is not counted twice |
| Strict rules, extra income lost | 10 / 30 / 100% more than the pandemic costs with advice alone. It comes back when the rules end. From [Denmark and Sweden](https://arxiv.org/abs/2005.04630) and [128 countries](https://www.imf.org/-/media/files/publications/weo/2020/october/english/ch2.pdf), which measured spending and movement, not income |
| Strict rules, lost approval | 0 / 3 / 8 points a year |
| Strict rules win over | 0.25 / 0.5 / 0.75 of those who would not follow. Used again at once, they lose 0.25 / 0.5 / 0.9 of that. They recover over 5 / 10 / 20 years |
| Looking out for each other, start | 48, between [surveys that say 42 to 55](https://ourworldindata.org/grapher/self-reported-trust-attitudes) |
| What moves it | Down with a wider wealth gap and with breakdown, up with less of them. Only a few points a decade, as in the surveys |
| Preparation, start | 50 out of 100 |
| Preparation, cost | A new policy. [0.1 / 0.15 / 0.2% of GDP a year](https://nam.edu/news-and-insights/high-level-independent-panel-calls-for-urgent-action-from-g20-and-other-nations-to-close-the-global-pandemic-financing-gap/) lifts it to 100 |
| Preparation, time | 3 / 5 / 10 years to get about 85% of the way (0.47 / 0.32 / 0.17 of the gap a year). It wears out as fast when the money stops, as supplies expire |
| Preparation, help | It counts for 0 / 0.6 / 1 of its points, because the studies disagree |

### Evidence

- More trust in government and in each other, and less corruption, went with fewer infections in [177 countries](https://pmc.ncbi.nlm.nih.gov/articles/PMC8806194). Preparedness scores did not. This is a link, not proof of cause, and trust was not reported as linked to the share of infected people who died.
- [Another study](https://pmc.ncbi.nlm.nih.gov/articles/PMC10335545) of 183 countries found that preparedness did go with fewer deaths, even allowing for income. The link vanished with other estimates of the deaths. So preparation's range includes "barely helps".
- An Israeli survey found [94% would isolate if paid, and under 57% if not](https://doi.org/10.1377/hlthaff.2020.00382). This is what people said they would do, early in 2020.
- Strict rules can work: Victoria reached [zero active cases](https://www1.racgp.org.au/newsgp/clinical/ending-the-second-wave-how-did-victoria-get-to-zer) after its long 2020 lockdown (search summary only). That wave [began with leaks from hotel quarantine](https://quarantineinquiry.archive.royalcommission.vic.gov.au/sites/default/files/0387_rc_covid-19-final-report_volume-1_2_digital.pdf).
- They cost trust: Australia's [COVID inquiry](https://pmc.gov.au/sites/default/files/resource/download/covid-response-inquiry-summary.pdf) says the public may not comply with similar restrictions next time.
- [Distancing slipped during 2020 while mask wearing rose](https://www.doi.org/10.1038/s41562-021-01181-x), in 14 countries (search summary only).
- Supplies wear out: Australia's stockpile must [throw out what expires](https://www.anao.gov.au/work/performance-audit/management-the-national-medical-stockpile). No source gives a speed for overall preparation.
- Australia's real extra deaths in 2020-21 were [close to zero](https://population.gov.au/sites/population.gov.au/files/2024-10/centre_for_population_-_submission_to_inquiry_into_excess_mortality.pdf): 5,250 fewer than usual in 2020 and 2,751 more in 2021. The model shows about 13,300 and 16,000 more with strict rules, and 2,700 and 2,800 more if told that it was kept out. Report that as it is, and do not bend the rule to fit.

### When building

Build in this order, one commit each:

1. ✅ Done in 0.31.0: deaths, the three parts, advise or strict, and the new trait. Preparation stays at 50.
2. ✅ Done in 0.32.0: preparation as a policy that builds up and wears out.
3. ✅ Looked at in 0.32.1: Indonesia recovers too fast because every country gets the same share back. Left as it is until a second country can be played. See [known problems](links.md#known-problems).

- Add new uncertain numbers at the end of `RANGES` (`src/versions.ts`) and new dice at the end of `Rolls` (`src/chance.ts`).
- Keep policy costs outside `underlying`, because the budget rule drifts back to its usual balance.
- Pandemic deaths must not count in `extraYears`, or a passing illness would cost income as if health care had got worse.
- Common-sense tests: a trusted government that advises loses fewer people than a distrusted one; good advice that nobody can afford to follow saves few; strict rules used twice work less well.

### Keep it out early

✅ Built in 0.34.0. How it works, its sizes and what it saves are in [links.md](links.md#pandemics).

**Agreed.** The owner found that preparation saved too few lives, and asked for a third choice beside advice and strict rules.
Preparation, state strength and trust decide how likely it is to work. If it works, most deaths are avoided. If it fails, the illness spreads. Some deaths come later, when borders reopen.

**What really happened.** Extra deaths as a % of one usual year ([The Economist](https://ourworldindata.org/grapher/excess-deaths-cumulative-per-100k-economist), against [usual deaths in 2019](https://ourworldindata.org/grapher/crude-death-rate)), beside the [2019 preparedness score](https://www.nti.org/wp-content/uploads/2019/10/GHS_Index.pdf):

| Country | Preparedness | 2020 | 2021 | 2022 | 2023 | Total |
|---|---|---|---|---|---|---|
| New Zealand | 54 | -6 | -1 | 7 | 3 | 2 |
| Japan | 60 | -1 | 2 | 10 | 9 | 20 |
| Australia | 76 | -2 | 3 | 13 | 7 | 21 |
| Malaysia | 62 | -8 | 24 | 10 | 0 | 24 |
| South Korea | 70 | 0 | 2 | 18 | 7 | 28 |
| Singapore | 59 | -1 | 7 | 15 | 13 | 33 |
| Thailand | 73 | 0 | 11 | 16 | 9 | 36 |
| Britain | 78 | 14 | 11 | 9 | 10 | 43 |
| Philippines | 48 | -1 | 36 | 5 | 4 | 44 |
| United States | 84 | 16 | 19 | 11 | 3 | 49 |

Laos (43) and Myanmar (43) are left out, because their deaths are rough model guesses.

- Those who kept it out for two years did far better in 2020-21. The lead shrank after they reopened, but did not vanish.
- The preparedness score does not explain it: the US came first. So preparation helps here by making it likelier that acting early works, not by itself.
- **The model beside this table:** a success ends at 10 and a failure at 18 (13 to 26). The gap between them is about right, but both are too mild.

## 2. Dice for building projects and help for new industries

Built: each year of extra building or help for new industries gets a roll with the agreed chance, `50 + experience/2 - corruption/2`. Experience is in that very job, and ministers count.
How it works is in [links.md](links.md#spending), and who decided what is in [money.md](decisions/money.md#tax-and-spending) and [game.md](decisions/game.md#dice).

- **A failed building year** loses 10 / 25 / 50% of its value, and the rest arrives 0.5 / 1.75 / 5 years late. **A failed industry year** loses 30 / 60 / 100% of its effect. The money is spent either way.
- **Average luck in Australia today** gives the same result as before, apart from lateness.
- **Weak support for one agreed rule:** a US study found that [competent offices had 29% smaller overruns](https://ftp.zew.de/pub/zew-docs/dp/dp19057.pdf), but experience made no clear difference. Another found no learning in 70 years. Kept as a choice for the game.
- **Because of that rule,** both policies end up slightly better than before the dice after 50 years, not worse. See [known problems](links.md#known-problems) and the question below.

## 3. Shared sacrifice

**Agreed:** the model must capture this. A government says "this protects people, and costs X, paid for like this". People vote on it, and if they choose it, they go through it together. How that turns out should depend on the country.

**What the evidence says,** gathered in December 2026:

| Question | Finding | Strength |
|---|---|---|
| Does choosing a sacrifice make people happier? | Nobody seems to have tested it. No reliable effect of voting on life satisfaction was found | None |
| Does protecting people win approval? | Yes, for a while. In [35 countries in 2020](https://www.kielinstitut.de/fileadmin/Dateiverwaltung/IfW-Publications/fis-import/b5b45079-c1ec-44c8-acf1-45dea0b58889-KWP_2165.pdf), governments with few cases were still about 7 points up at week 13, and those with many were back to the start | Mixed |
| Do strict rules always cost approval, as in our model? | Probably not the first time. In the same study, rising cases hurt only governments with loose rules | Mixed |
| Does it bring people together? | At first. Australia's index of trust, fairness and helpfulness went [from 5.53 to 6.19 out of 10, then 5.84](https://polis.cass.anu.edu.au/files/docs/2025/6/Tracking_paper_-_August_2022.pdf) by April 2022. [Norway](https://doi.org/10.3389/fpsyg.2021.698519) saw no change (abstract only) | Mixed |
| Do many deaths lower happiness beyond shorter lives? | [Yes, but it passes](https://pmc.ncbi.nlm.nih.gov/articles/PMC10175845). A [smaller study](https://pmc.ncbi.nlm.nih.gov/articles/PMC8661917) found no clear effect | Mixed |
| What if a chosen sacrifice fails? | Unknown | None |

Trust already decides how many people follow advice, so do not count it twice.

**Proposed by Claude.** Ranges are low / typical / high. Most typical values are guesses.

| Part | Size |
|---|---|
| First year of strict rules: approval lost (now 0 / 3 / 8) | -3 / 0 / 5 |
| Strict rules again soon after: approval lost | 0 / 3 / 8 |
| Few deaths, or kept out: approval gained, about half gone in a year | 0 / 4 / 7 |
| It works: looking out for each other rises, about half gone in 18 months | 0 / 3 / 7 |
| It spreads widely: looking out for each other falls | 0 / 1 / 3 |
| People voted yes: more follow the rules, briefly | 0 / 2 / 8 |
| People voted yes: share of the approval cost avoided | 0 / 0.2 / 0.5 |
| People voted yes: happiness, in points of 10 | 0 / 0 / 0.05 |
| Deaths: happiness lost while they last, in points of 10, for each extra death per 1,000 people | 0 / 0.05 / 0.3 |

**Settled:** what the score counts. Since 0.35.0 a government is [judged on four things](decisions/game.md#goal-and-rating): happy years, avoidable deaths, trust and what is left behind, and the worst limits the grade.

**Built** with the typical sizes above. How the vote works is in [society.md](decisions/society.md#shared-sacrifice).

Common-sense tests: of two countries with the same rules, the one with few deaths is more popular a year later, and the gap is nearly gone after three; a vote with no danger and no cost earns nothing; a distrusted government can lose the vote, and then nothing is bought or taxed; with every new number set to no effect, results match today.

## 4. Deaths change the living

**Agreed:** if a government lets people die, or kills them, those left alive are affected even if they keep their own health and wealth.

**What the evidence says,** gathered in December 2026. What changes is mostly trust, and the cause matters:

| Cause | Finding | Strength |
|---|---|---|
| Bad luck | Little or no blame. China's 2008 earthquake [did not cut trust](https://oliversundehua.com/files/Attribution_Safety_Crises.pdf) | Fair |
| Neglect | A 2011 train crash with 40 deaths did, in the same study. But Turkey's 2023 earthquake, with about 54,000, had [no significant effect](https://ideas.repec.org/a/kap/pubcho/v204y2025i3d10.1007_s11127-025-01260-x.html) on the ruling party's vote (abstract only) | Mixed |
| Deliberate killing | Less trust 40 to 80 years later, even in people born since, as near [Soviet camps](https://docs.iza.org/dp12326.pdf) and in [Cambodia](https://conference.nber.org/conf_papers/f119846/f119846.pdf). These compare areas within a country, not whole countries | Good on direction |
| Killing people approve of | In 2017, [78% of Filipinos](https://newsinfo.inquirer.net/890041/satisfaction-with-govt-war-on-drugs-falls-by-11-points-sws) were satisfied with a drug war that 73% feared would kill them or someone they knew | One survey |

No solid evidence was found that killing alone lowers a whole country's happiness for long. That is one more reason to grade deaths by themselves.

**Proposed by Claude: build neglect first.**

- **Bad luck** is deaths that a government that changed nothing would also have had. No blame.
- **Neglect** is deaths above that. It costs 0 / 5 / 12 points of approval for each extra death per 1,000 people, more where people speak up, fading by about a third a year. The size is partly a guess: the study measured trust, not approval.
- **A missed chance** is deaths that only a prepared government would have avoided. Show it, with no cost in approval.
- **Deliberate killing** never gets guessed from a death count. It would have to be a choice, and is left out unless the owner wants it.

Common-sense tests: of two countries with equal deaths, only the one that cut health loses extra approval; the same neglect costs more where people speak up; no killing ever improves the overall grade; with every new number at zero, results match today.

## 5. Later list

- Floods and fires: built in 0.40.0
- Other parts of culture, only when something needs them
- Tougher unemployment in a crisis: built in 0.40.0
- A wealth gap that moves: built in 0.41.0
- Elections: built in 0.39.0
- Policing and justice: built in 0.41.0
- A second country, which needs its own population data and culture values. How much of a pandemic's cost it gets back should depend on how rich it is
- An AI governor, scored on the four-part rating. Hide names and dates if it plays real countries

## Questions for the owner

- Should experience help building and new industries this much? Over 50 years it lifts their chance from 63% to over 80%, so they look a little better than before they could fail.
- Should a broke country keep playing? It does now.
- How should refugees' own gains count? Happy years currently favour taking none.
- How should happy years add up over 50 turns? A governor jailed after 5 years can still get a C, even with four grades: all 22 cases checked in typical futures did (6 with one step of favours, 16 with two). Most with two steps got a D for trust.

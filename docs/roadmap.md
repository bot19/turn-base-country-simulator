# What is still to be done

Work from the top. **Agreed** means the owner said yes. **Proposed** means ask before building.
Every aspect and who decided it is in [decisions.md](decisions.md).
What is already built is in the [changelog](../CHANGELOG.md), and known weak spots are in [links.md](links.md#known-problems).

| Order | Step | Status |
|---|---|---|
| 1 | Pandemic response | ✅ Built. One question for the owner below |
| 2 | Dice for building projects and help for new industries | ▶ Design settled, nothing built |
| 3 | Later list | Ideas, not designed |

## 1. Pandemic response

Built: deaths, the three parts, advice or strict rules, looking out for each other, and preparation. How it works is in [links.md](links.md#pandemics).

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
| Which shocks | Pandemics only. Floods and fires stay on the later list |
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
- Australia's real extra deaths in 2020-21 were [close to zero](https://population.gov.au/sites/population.gov.au/files/2024-10/centre_for_population_-_submission_to_inquiry_into_excess_mortality.pdf): 5,250 fewer than usual in 2020 and 2,751 more in 2021. The model shows about 13,300 and 16,000 more. Report that as it is, and do not bend the rule to fit.

### When building

Build in this order, one commit each:

1. ✅ Done in 0.31.0: deaths, the three parts, advise or strict, and the new trait. Preparation stays at 50.
2. ✅ Done in 0.32.0: preparation as a policy that builds up and wears out.
3. ✅ Looked at in 0.32.1: Indonesia recovers too fast because every country gets the same share back. Left as it is until a second country can be played. See [known problems](links.md#known-problems).

- Add new uncertain numbers at the end of `RANGES` (`src/versions.ts`) and new dice at the end of `Rolls` (`src/chance.ts`).
- Keep policy costs outside `underlying`, because the budget rule drifts back to its usual balance.
- Pandemic deaths must not count in `extraYears`, or a passing illness would cost income as if health care had got worse.
- Common-sense tests: a trusted government that advises loses fewer people than a distrusted one; good advice that nobody can afford to follow saves few; strict rules used twice work less well.

## 2. Dice for building projects and help for new industries

Both never fail or run late, so both may look too good. Use the agreed chance, `50 + experience/2 - corruption/2`, where experience is in that very job, and let `ministers` count.

### Settled by Claude

The owner agreed the chance. The rest is Claude's, and can be changed. Ranges are low / typical / high.

| Question | Answer |
|---|---|
| Which policies | Building and help for new industries, and only the part above today's level. Public homes stay as they are |
| When to roll | One roll each for every year of extra spending. Experience starts at 50 and grows with every year of trying, as it does for fighting corruption |
| A building year fails | 10 / 25 / 50% of its value is lost. The money is still spent. [21% over budget overall](https://grattan.edu.au/wp-content/uploads/2020/11/The-Rise-of-Megaprojects-Grattan-Report.pdf) in Australian transport, where a third of projects overran, and [28% on average](https://arxiv.org/pdf/1304.4476) in 20 countries |
| How late | What is left arrives over 0.5 / 1.75 / 5 years instead of at once. [16 of 20 big projects](https://audit.wa.gov.au/reports-and-publications/reports/2023-transparency-report-major-projects/) in Western Australia were late, by 21 months on average |
| An industry year fails | 30 / 60 / 100% of its effect is lost. Assumed: no general failure rate was found |
| Average result | The same as before for a country with Australia's usual chance (about 63%). The studies behind our building return measured real spending, so ordinary failures are already in it. Success does a little better than average, and failure worse |

- **Weak support for one agreed rule:** a US study found that [competent offices had 29% smaller overruns](https://ftp.zew.de/pub/zew-docs/dp/dp19057.pdf), but experience made no clear difference. Another found no learning in 70 years. Kept as a choice for the game.
- Corruption goes with less value from public works: about 13% is lost in rich countries and 40% in the poorest, says the [IMF](https://infrastructuregovern.imf.org/content/dam/PIMA/Forum/IGEUR/Resources/Making%20Public%20Investment%20More%20Efficient%202015.pdf).
- Common-sense tests: a corrupt state gets less from the same money; poor ministers do too; average luck in Australia gives the same result as before; failed works arrive late, not never.

## 3. Later list

- Floods and fires (proposed), a new kind of event
- Shutting the border to keep an illness out, as Australia did in 2020 (proposed). Without it, pandemics kill far too many in Australia
- Other parts of culture, only when something needs them
- Tougher unemployment in a crisis
- A wealth gap that moves
- Elections
- Policing and justice
- A second country, which needs its own population data and culture values. How much of a pandemic's cost it gets back should depend on how rich it is
- An AI governor, scored on happy years (life expectancy x happiness). Hide names and dates if it plays real countries

## Questions for the owner

- Should a broke country keep playing? It does now.
- How should refugees' own gains count? Happy years currently favour taking none.
- Should pandemic deaths count for more in the score? Strict rules save about 6,800 lives in a COVID-sized pandemic, but earn no more happy years than advice. Preparation earns very slightly fewer.
- How should happy years add up over 50 turns? A governor jailed after 5 years can still get a C.

# What is still to be done

Work from the top. **Agreed** means the owner said yes. **Proposed** means ask before building.
What is already built is in the [changelog](../CHANGELOG.md), and known weak spots are in [links.md](links.md#known-problems).

| Order | Step | Status |
|---|---|---|
| 1 | Pandemic response | ▶ Design part agreed, nothing built |
| 2 | Dice for building projects and help for new industries | Proposed |
| 3 | Numbers document | Agreed, not started |
| 4 | Later list | Ideas, not designed |

## 1. Pandemic response

Today a pandemic only cuts income and migration, and Australia gets most of the income back, so protection would save almost nothing.

### Agreed

**Pandemics cause deaths.** Start from about 120 extra deaths per 100,000 people over two years, for a COVID-sized pandemic in an unprepared country, mostly older people.
That was the [world average in 2020-21](https://pmc.ncbi.nlm.nih.gov/articles/PMC8912932). The US had about 179, and 21 countries were above 300.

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

### Evidence so far

Read in search summaries only. **Check the papers before relying on them.**

- Trust in government, trust in each other and low corruption went with fewer infections in [177 countries](https://pmc.ncbi.nlm.nih.gov/articles/PMC9009963). Preparedness scores did not. This is a link, not proof of cause.
- [Another study](https://www.cidrap.umn.edu/covid-19/study-finds-strong-link-between-pandemic-preparedness-and-fewer-covid-deaths) of 183 countries found that preparedness did go with fewer deaths, but critics say income explains most of it. So give preparation a range that includes "barely helps".
- An Israeli survey found 97% would isolate if paid, and [57% if not](https://www.nber.org/system/files/working_papers/w27138/revisions/w27138.rev0.pdf).
- Strict rules can work: Victoria reached [zero active cases](https://www1.racgp.org.au/newsgp/clinical/ending-the-second-wave-how-did-victoria-get-to-zer) after its long 2020 lockdown. That wave [began with leaks from hotel quarantine](https://apo.org.au/node/310216).
- They cost trust: Australia's [COVID inquiry](https://www.pmc.gov.au/resources/covid-19-response-inquiry-summary-report-lessons-next-crisis/conclusion) says the public may not comply with similar restrictions next time.
- [Distancing slipped during 2020 while mask wearing rose](https://www.doi.org/10.1038/s41562-021-01181-x), in 14 countries.
- The half, the half again and the 10 years are guesses. Label them assumed, with wide ranges.

### Still to agree, one at a time

1. **Which shocks are covered.** Proposed, waiting for an answer: pandemics only for now. The rule is about behaviour while an illness spreads, so it does not fit a bank crisis or a price crash. Floods and fires go on the later list.
2. **Cost, and years to build.** Lead: a G20 panel suggests [0.1% to 0.2% of GDP a year](https://nam.edu/news-and-insights/high-level-independent-panel-calls-for-urgent-action-from-g20-and-other-nations-to-close-the-global-pandemic-financing-gap/).
3. **What failure looks like, and how preparation wears out.** Lead: the US stockpile was [not ready for COVID-19](https://oig.hhs.gov/reports/all/2023/the-strategic-national-stockpile-was-not-positioned-to-respond-effectively-to-the-covid-19-pandemic), and some states received expired or poorly maintained supplies.

Also not decided: Australia's starting value for the new trait and what moves it, whether existing welfare counts towards "able to", and how much more income strict rules cost.

### When building

- `docs/links.md` says Indonesia recovers from a pandemic too fast. Look at it again here.
- Add new uncertain numbers at the end of `RANGES` (`src/versions.ts`) and new dice at the end of `Rolls` (`src/chance.ts`).
- Keep policy costs outside `underlying`, because the budget rule drifts back to its usual balance.
- Common-sense tests: a trusted government that advises loses fewer people than a distrusted one; good advice that nobody can afford to follow saves few; strict rules used twice work less well.
- Deaths in 2020-21 will now touch the 2011-2023 check. Australia's real toll was far from the world average, so look up ABS figures first and do not bend the rule to fit.

## 2. Dice for building projects and help for new industries

Both never fail or run late, so both may look too good. Use the agreed chance, `50 + experience/2 - corruption/2`, where experience is in that very job, and let `ministers` count.
Not designed yet: what failure costs, and how late a project can run.

## 3. Numbers document

A short reference with tables and diagrams, because `links.md` is long:

- the basic numbers, what each one directly affects, the reasoning and any evidence
- the ratios, such as how much education moves income
- how the 0-99 dice and outside events work

## 4. Later list

- Floods and fires (proposed), a new kind of event
- Other parts of culture, only when something needs them
- Tougher unemployment in a crisis
- A wealth gap that moves
- Elections
- Policing and justice
- A second country, which needs its own population data and culture values
- An AI governor, scored on happy years (life expectancy x happiness). Hide names and dates if it plays real countries

## Questions for the owner

- Should a broke country keep playing? It does now.
- How should refugees' own gains count? Happy years currently favour taking none.
- How should happy years add up over 50 turns? A governor jailed after 5 years can still get a C.

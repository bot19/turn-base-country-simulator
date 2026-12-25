# The game

What the governor can do, how luck works and how the game is scored. Tags and confidence labels are explained in the [overview](../decisions.md).

[Goal and rating](#goal-and-rating) · [Turns and endings](#turns-and-endings) · [Policies](#policies) · [Uncertainty](#uncertainty) · [Dice](#dice) · [World events](#world-events) · [Countries](#countries) · [AI governor](#ai-governor)

## Goal and rating

`overall grade = average of four grades, but at most one above the worst`

`happy years = life expectancy x happiness`

| Decision | Why | Decided by |
|---|---|---|
| Aim for a believable country, not a forecast | Choices should have sensible consequences. Real history is only an alarm for anything wildly off | ![Owner][owner] |
| Score happy years: 80 years at 70 out of 100 is 56 | Income and happiness alone both miss shorter lives | ![Owner][owner] |
| Judge a government on four things: happy years, avoidable deaths, trust and what is left behind | Happy years alone fail if they come at the cost of many deaths | ![Owner][owner] |
| Avoidable deaths count | If a government lets many people die, those left are not fine just because they keep their health and wealth | ![Owner][owner] |
| The worst of the four limits the overall grade | Wealth cannot pay for deaths | ![Owner][owner] |
| Compare with a governor who changed nothing and had the same luck | The grade reflects choices, not fortune | ![Owner][owner] |
| Count the 20 years left behind | Living well on borrowed money should not score well | ![Owner][owner] |
| Happy years: A is 2% better or more, B 0.5%, C about the same, D worse, E over 2% worse | Simple to read | ![Owner][owner] |
| Overall is the average, halves rounded down, and at most one grade above the worst. An E anywhere means D at best | A simple limit that still rewards doing well elsewhere | ![Claude][claude] |
| Deaths from every cause count, in the same years as happy years | A health cut or deep poverty kills too | ![Claude][claude] |
| Each year, both governments' death rates meet the same people: those in the country that changed nothing | Raw counts would blame a government for migration and ageing | ![Claude][claude] |
| About 25,000 lives over 70 years move the grade for deaths | Half of a COVID-sized pandemic with advice. A whole one must not still be a C | ![Owner][owner] |
| Deaths: so B is 0.11% fewer or better, C about the same, and D up to 0.44% more. A is four times B, about 100,000 lives | The same steps as for happy years | ![Claude][claude] |
| Trust is the average of voters' approval and looking out for each other, in the same years. A is 4 points up, B 1, C about the same, D up to 4 down | One is trust in government, the other in people | ![Claude][claude] |
| What is left behind is the average of debt (10% of GDP counts as 1), state strength (5 points) and breakdown (5 points), on the last day. A is 2, B 0.5, C about the same, D down to -2 | Three things the next government cannot quickly fix | ![Claude][claude] |
| Going broke more often than changing nothing is an E for what is left. Debt over 250% on the last day counts as broke | A default halves the debt, which must not look like a success | ![Claude][claude] |
| A governor forced out over a scandal gets a D at best | Little harm shows in a few years, so one jailed early could still get a C | ![Claude][claude] |
| Refugees given safety are shown beside the grades, not in them | Adding their gains would compare different people | ![Claude][claude] |
| Babies who die in their first year are left out of the deaths | Few, and the simplest to leave out | ![Claude][claude] |

**Correction:** 0.35.0 needed 0.25%, about 56,000 lives, because one COVID-sized pandemic was first guessed to be 0.5% of all deaths over 50 years and 20 more. It is 0.34% if nobody does anything, and 0.21% with advice, which is what changing nothing means.

[↑ Back to overview](../decisions.md#at-a-glance)

## Turns and endings

| Decision | Why | Decided by |
|---|---|---|
| One turn is one year. The sandbox starts from Australia in 2023 | It is the latest year with full data | ![Owner][owner] |
| Being forced out over a scandal ends the game | It is the one way a governor personally loses | ![Owner][owner] |
| Losing an election ends the game too | Being unpopular should matter, not only slow things down | ![Claude][claude] |
| Collapse pauses with a report card, then can go on | A country does not stop existing | ![Owner][owner] |
| Going broke does not end the game | People live through it, and it hurts | ![Owner][owner] |
| A broke country keeps playing for good | It follows from the line above | ![Claude][claude] |
| The government never changes course by itself | The governor's choices should be the only difference | ![Owner][owner] |
| One exception: every government raises tax as debt climbs. See [Budget and debt](money.md#budget-and-debt) | It treats every governor alike, so choices are still the only difference | ![Claude][claude] |

[↑ Back to overview](../decisions.md#at-a-glance)

## Policies

Each dial starts at 0, meaning Australia as it is. A change lasts until it is changed again.

| Dial | Most in a year | Most in total | Decided by |
|---|---|---|---|
| Tax on people | 2% of GDP | 10% up or down | ![Owner][owner] |
| Company tax | 1% of GDP | 3% up or down | ![Owner][owner] |
| Health | 1% of GDP | 3% up or down | ![Owner][owner] |
| Education | 1% of GDP | 2% up or down | ![Owner][owner] |
| Building (roads, rail, public buildings) | 1% of GDP | 2% up or down | ![Owner][owner] |
| Public homes | 0.5% of GDP | 1% up, no cuts | ![Owner][owner] |
| Welfare | 1% of GDP | 3% up or down | ![Owner][owner] |
| Help for new industries | 0.5% of GDP | 1% up, 0.5% down | ![Owner][owner] |
| Skilled migrants | 50,000 | 150,000 up or down | ![Owner][owner] |
| Family migrants | 20,000 | 50,000 up or down | ![Owner][owner] |
| Refugees | 10,000 | 20,000 up or down | ![Owner][owner] |
| Help for each refugee | 10% of GDP per person | 20% up or down | ![Owner][owner] |
| Fight corruption (+) or favours for donors (-) | 1 step | 2 steps either way | ![Owner][owner] |
| Pandemic preparation | 0.1% of GDP | 0.2% up, no cuts | ![Claude][claude] |
| Tax on inheritances and large fortunes | 0.25% of GDP | 1% up, no cuts | ![Claude][claude] |
| Police, courts and prisons | 0.25% of GDP | 0.5% up or down | ![Claude][claude] |

**Why limits?** The studies behind the numbers cover modest changes, so huge ones would be guesswork.

[↑ Back to overview](../decisions.md#at-a-glance)

## Uncertainty

| Decision | Why | Decided by |
|---|---|---|
| Each unsure number has a low, typical and high value | One exact figure would pretend to know too much | ![Owner][owner] |
| Play 100 versions of Australia, each with its own values | A lesson is worth trusting if it holds in most of them | ![Owner][owner] |
| Learn rules only from years before the ones predicted | Otherwise a good score proves nothing | ![Owner][owner] |
| Report failed tests as they are | A hidden failure would mislead every later choice | ![Owner][owner] |

All the ranges are listed in [links.md](../links.md#uncertain-numbers-are-ranges).

[↑ Back to overview](../decisions.md#at-a-glance)

## Dice

`chance out of 100 = 50 + experience/2 - corruption/2`

The game rolls 0 to 99. It works if the roll is below the chance.

| Decision | Why | Decided by |
|---|---|---|
| One formula for every hard thing | Easy to follow, and always between 0 and 100 | ![Owner][owner] |
| Experience means experience in that very job | Being good at one thing does not make you good at another | ![Owner][owner] |
| Experience grows by 5% of what is left to learn for each step of effort, even after a failure | People learn from trying | ![Owner][owner] |
| Fighting corruption, building and helping new industries each have their own experience, starting at 50 | They are different jobs | ![Claude][claude] |
| One year at half the most allowed teaches as much in each job: 1 step, 1% of GDP or 0.5% | Otherwise industries, with the smallest limit, would teach the least | ![Claude][claude] |
| Stopping building or help for industries loses no experience | The simplest assumption | ![Claude][claude] |
| Every governor meets the same events and the same luck | Differences then come from choices | ![Owner][owner] |

**Example:** Australia has 50 experience and 24 corruption, so its chance of catching corruption starts at 63%. So do its chances with extra building and help for new industries.

[↑ Back to overview](../decisions.md#at-a-glance)

## World events

`damage = severity x exposure x (1 - resilience)`

| Event | Modelled on | Chance a year | What it does |
|---|---|---|---|
| Financial crisis | 2008-09 | 5% | Cuts income |
| Pandemic | COVID-19 | 5% | Cuts income and migration, and kills. See [Pandemics](society.md#pandemics) |
| Oil price crash | 2014-16 | 10% | Nothing in Australia, which is not exposed |
| War abroad | Syria | 20% | Sends refugees |
| Resource price boom | Half of 2003-12 | 20%, if no swing is under way | Raises income, then hurts when it ends |
| Resource price crash | 2012-16 | 20%, if no swing is under way | Cuts income, then passes |
| Flood, fire or storm | 2019-20 fires | 12%, rising 2.2% a year | Kills, burns homes and cuts income, less if prepared |

| Decision | Why | Decided by |
|---|---|---|
| Severity 100 is the real event. Small ones are common, huge ones rare | It matches how real shocks are spread | ![Owner][owner] |
| Events can arrive together, and big slumps make oil and resource crashes likelier | That happened in 2008 and 2020 | ![Owner][owner] |
| Floods and fires grow more common as the climate warms, and preparation cuts their harm by a fifth | Australia's own reports expect it. The fifth is a guess | ![Claude][claude] |
| Australia absorbs half of any shock | Set by looking at 2009 and 2020 | ![Owner][owner] |

**Known gap:** there are no home-grown shocks yet, such as a housing crash, so bad years are too mild.

[↑ Back to overview](../decisions.md#at-a-glance)

## AI governor

`briefing -> any AI command -> choices -> next year -> report card`

| Decision | Why | Decided by |
|---|---|---|
| The game sends a briefing to any command you name and reads back its choices | It works with any AI, and this project never handles keys | ![Claude][claude] |
| The briefing hides the country's name and the year, and gives sizes against the start | An AI could otherwise play from memory | ![Claude][claude] |
| It remembers only its own note from last turn | Each year costs about the same, however long the game | ![Claude][claude] |
| An answer that breaks the rules is explained and tried again twice. Then nothing changes that year | Mistakes should cost something, but not end the game | ![Claude][claude] |
| It is graded like a person, beside three simple governments in the same future | A grade means little without a rival | ![Claude][claude] |

[↑ Back to overview](../decisions.md#at-a-glance)

## Countries

| Decision | Why | Decided by |
|---|---|---|
| Australia is the main country. Indonesia can be played too | It is young, poorer and has a weaker state, so it tests whether the model holds elsewhere | ![Claude][claude] |
| Indonesia uses Australia's rules, with its own people, income, debt, state strength and exposure to shocks | Only what we have evidence for should differ | ![Claude][claude] |
| How much income comes back after a pandemic depends on how rich the country is | Poor countries were still behind in 2023 | ![Claude][claude] |
| A state that has long been weak holds steady, and rots only if it gets weaker still | Indonesia's score has not been sliding for decades. Australia is unchanged | ![Claude][claude] |

[↑ Back to overview](../decisions.md#at-a-glance)

[owner]: ../tags/owner.svg
[claude]: ../tags/claude.svg

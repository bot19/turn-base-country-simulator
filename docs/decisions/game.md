# The game

What the governor can do, how luck works and how the game is scored. Tags and confidence labels are explained in the [overview](../decisions.md).

[Goal and rating](#goal-and-rating) · [Turns and endings](#turns-and-endings) · [Policies](#policies) · [Uncertainty](#uncertainty) · [Dice](#dice) · [World events](#world-events)

## Goal and rating

`happy years = life expectancy x happiness`

| Decision | Why | Decided by |
|---|---|---|
| Aim for a believable country, not a forecast | Choices should have sensible consequences. Real history is only an alarm for anything wildly off | ![Owner][owner] |
| Score happy years: 80 years at 70 out of 100 is 56 | Income and happiness alone both miss shorter lives | ![Owner][owner] |
| Compare with a governor who changed nothing and had the same luck | The grade reflects choices, not fortune | ![Owner][owner] |
| Count the 20 years left behind | Living well on borrowed money should not score well | ![Owner][owner] |
| A is 2% better or more, B 0.5%, C about the same, D worse, E over 2% worse | Simple to read | ![Owner][owner] |

[↑ Back to overview](../decisions.md#at-a-glance)

## Turns and endings

| Decision | Why | Decided by |
|---|---|---|
| One turn is one year. The sandbox starts from Australia in 2023 | It is the latest year with full data | ![Owner][owner] |
| Being forced out over a scandal ends the game | It is the one way a governor personally loses | ![Owner][owner] |
| Collapse pauses with a report card, then can go on | A country does not stop existing | ![Owner][owner] |
| Going broke does not end the game | People live through it, and it hurts | ![Owner][owner] |
| The government never changes course by itself | The governor's choices should be the only difference | ![Owner][owner] |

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

| Decision | Why | Decided by |
|---|---|---|
| Severity 100 is the real event. Small ones are common, huge ones rare | It matches how real shocks are spread | ![Owner][owner] |
| Events can arrive together, and big slumps make oil and resource crashes likelier | That happened in 2008 and 2020 | ![Owner][owner] |
| Australia absorbs half of any shock | Set by looking at 2009 and 2020 | ![Owner][owner] |

**Known gap:** there are no home-grown shocks yet, such as a housing crash, so bad years are too mild.

[↑ Back to overview](../decisions.md#at-a-glance)

[owner]: ../tags/owner.svg
[claude]: ../tags/claude.svg

# Every aspect and its key decisions

The whole simulator at a glance: how each part works, what was decided and who decided it.
Evidence and sources are in [links.md](links.md). What is still to be built is in the [roadmap](roadmap.md).

| Tag | Meaning |
|---|---|
| ![Owner][owner] | Decided or approved by the owner |
| ![Claude][claude] | Decided by Claude, and not yet approved |
| ![Unknown][unknown] | Not decided yet, or nobody knows who decided it |

Everything built up to version 0.30.1 has been approved by the owner.
In the table below, an aspect shows every tag found among its decisions, so an orange tag means there is something to review.

**How sure are we?** *Tested* means it beat simple guesses on data it had not seen. *Researched* means its size comes from a study.
*Assumed* means it is a judgement. Most numbers are the typical value of a range: see [Uncertainty](decisions/game.md#uncertainty).

## At a glance

| Aspect | In one line | How sure | Decided by |
|---|---|---|---|
| **[The game](decisions/game.md)** | | | |
| [Goal and rating](decisions/game.md#goal-and-rating) | Score happy years, not income | Assumed | ![Owner][owner] |
| [Turns and endings](decisions/game.md#turns-and-endings) | One turn is a year. Being forced out ends the game | Assumed | ![Owner][owner] |
| [Policies](decisions/game.md#policies) | 13 dials, each with a yearly and a total limit | Assumed | ![Owner][owner] |
| [Uncertainty](decisions/game.md#uncertainty) | Unsure numbers are ranges, played in 100 versions | Assumed | ![Owner][owner] |
| [Dice](decisions/game.md#dice) | Hard things can fail. Everyone faces the same luck | Assumed | ![Owner][owner] |
| [World events](decisions/game.md#world-events) | Six kinds of event, many small and few huge | Mostly assumed | ![Owner][owner] |
| **[People](decisions/people.md)** | | | |
| [Population](decisions/people.md#population) | Follows every age, one year at a time | Tested | ![Owner][owner] |
| [Birth rates](decisions/people.md#birth-rates) | Follow their recent path and wealth | Tested, except wealth | ![Owner][owner] |
| [Ageing](decisions/people.md#ageing) | Older people cost more to support | Mostly researched | ![Owner][owner] |
| [Migration](decisions/people.md#migration) | Who comes matters as much as how many | Mixed | ![Owner][owner] |
| [Refugees and wars](decisions/people.md#refugees-and-wars) | Wars abroad send some people unplanned | Mostly assumed | ![Owner][owner] |
| [Health](decisions/people.md#health) | Money slowly buys longer lives | Researched | ![Owner][owner] |
| [Education](decisions/people.md#education) | Pays off once children become workers | Mixed | ![Owner][owner] |
| [Happiness](decisions/people.md#happiness) | Moved by income, health, jobs, safety and more | Mixed | ![Owner][owner] |
| **[Money](decisions/money.md)** | | | |
| [Growth](decisions/money.md#growth) | Recent growth, plus the share of working age | Assumed | ![Owner][owner] |
| [Jobs and pay](decisions/money.md#jobs-and-pay) | Slow growth costs jobs, then they recover | Mostly researched | ![Owner][owner] |
| [Tax and spending](decisions/money.md#tax-and-spending) | Tax hurts first; spending helps, then fades | Mostly researched | ![Owner][owner] |
| [Budget and debt](decisions/money.md#budget-and-debt) | Debt costs interest and slows income | Tested, costs less sure | ![Owner][owner] |
| [Going broke](decisions/money.md#going-broke) | Lenders refuse at 250% of GDP | Assumed | ![Owner][owner] |
| [Industries and mining](decisions/money.md#industries-and-mining) | Mining brings booms and crashes | Mixed | ![Owner][owner] |
| [Housing](decisions/money.md#housing) | Dearer when adults outnumber new homes | Mostly researched | ![Owner][owner] |
| [Crowded services](decisions/money.md#crowded-services) | Extra people share the same roads and hospitals | Mixed | ![Owner][owner] |
| **[Society](decisions/society.md)** | | | |
| [Poverty and wealth gap](decisions/society.md#poverty-and-wealth-gap) | Job losses and dear housing push people under | Mostly assumed | ![Owner][owner] |
| [Crime](decisions/society.md#crime) | Grows with poverty, gangs and breakdown | Mostly assumed | ![Owner][owner] |
| [Approval](decisions/society.md#approval) | Seven groups decide how much can change | Assumed | ![Owner][owner] |
| [State strength](decisions/society.md#state-strength) | Honest courts and police hold it all together | Assumed | ![Owner][owner] |
| [Scandals](decisions/society.md#scandals) | Favours can come out and end the game | Assumed | ![Owner][owner] |
| [Ministers](decisions/society.md#ministers) | Replacements are usually worse, then learn | Assumed | ![Owner][owner] |
| [Breakdown](decisions/society.md#breakdown) | Several problems at once can end in collapse | Assumed | ![Owner][owner] |
| **Not built yet** | | | |
| [Pandemic response](#pandemic-response) | Advice only works if people can and will follow it | Mostly assumed | ![Owner][owner] ![Claude][claude] |
| [Open questions](#open-questions) | Choices nobody has made yet | | ![Unknown][unknown] |

## How it fits together

```mermaid
flowchart LR
  G[Governor's choices] --> A{Approval:<br>how much gets through?}
  A --> M[Money:<br>growth, jobs, budget, debt]
  A --> P[People:<br>health, education, migration]
  W[World events] --> M
  W --> P
  P <--> M
  M --> S[Society:<br>poverty, crime, breakdown]
  P --> S
  S --> A
  C[State strength] --> S
  S --> C
  S --> M
  M --> H[Happy years]
  P --> H
  S --> H
```

## Pandemic response

`sound advice x people follow it x people are able to = lives saved`

Details and evidence are in the [roadmap](roadmap.md#1-pandemic-response).

| Decision | Why | Decided by |
|---|---|---|
| An unprepared country loses as many people as the world average in 2020-21 | It is measured, not guessed | ![Owner][owner] |
| That is about 120 extra deaths per 100,000 people **a year**, or about 230 over two years. It was first written down as 120 over two years | The paper's figure is for each year | ![Claude][claude] |
| The three parts multiply | One weak part ruins the rest | ![Owner][owner] |
| Add a second culture trait, "looking out for each other" | It is separate from trust in government | ![Owner][owner] |
| The governor picks advice or strict rules | Advice is cheaper, but needs trust | ![Owner][owner] |
| Strict rules win over half of those who would not follow, and work half as well if used again soon | A guess, with a wide range | ![Owner][owner] |
| It covers pandemics only | The rule is about behaviour while an illness spreads | ![Claude][claude] |
| Strict rules cost about 30% more income than advice, and about 3 approval points a year | Studies of spending and movement in 2020 | ![Claude][claude] |
| Preparation costs about 0.15% of GDP a year, takes about 5 years to build, and wears out as fast | The cost is from a G20 panel. The time is a guess | ![Claude][claude] |
| When preparation fails, advice is less than half as good. The usual dice decide | Plans and supplies are not always ready | ![Claude][claude] |
| Australia starts at 48 out of 100 for looking out for each other. A wider wealth gap and breakdown lower it slowly | Surveys say 42 to 55, and move a few points a decade | ![Claude][claude] |
| Welfare helps people stay home, because it lowers poverty | People in poverty cannot stop working | ![Claude][claude] |

[↑ Back to overview](#at-a-glance)

## Open questions

| Question | Today | Decided by |
|---|---|---|
| Should a broke country keep playing for good? | It does | ![Unknown][unknown] |
| How should refugees' own gains count? | They do not, so the score favours taking none | ![Unknown][unknown] |
| How should happy years add up over 50 turns? | A governor jailed after 5 years can still get a C | ![Unknown][unknown] |
| What does it cost when building or new industries fail? | They never fail | ![Unknown][unknown] |

[↑ Back to overview](#at-a-glance)

[owner]: tags/owner.svg
[claude]: tags/claude.svg
[unknown]: tags/unknown.svg

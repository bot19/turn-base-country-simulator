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
| [Goal and rating](decisions/game.md#goal-and-rating) | Four grades: happy years, avoidable deaths, trust and what is left. The worst limits the rest | Assumed | ![Owner][owner] ![Claude][claude] |
| [Turns and endings](decisions/game.md#turns-and-endings) | One turn is a year. Being forced out ends the game | Assumed | ![Owner][owner] ![Claude][claude] |
| [Policies](decisions/game.md#policies) | 16 dials, each with a yearly and a total limit | Assumed | ![Owner][owner] ![Claude][claude] |
| [Uncertainty](decisions/game.md#uncertainty) | Unsure numbers are ranges, played in 100 versions | Assumed | ![Owner][owner] |
| [Dice](decisions/game.md#dice) | Hard things can fail. Everyone faces the same luck | Assumed | ![Owner][owner] ![Claude][claude] |
| [World events](decisions/game.md#world-events) | Seven kinds of event, many small and few huge | Mostly assumed | ![Owner][owner] ![Claude][claude] |
| [Countries](decisions/game.md#countries) | Australia, or Indonesia with its own people, income and state | Mostly assumed | ![Claude][claude] |
| [AI governor](decisions/game.md#ai-governor) | Any AI can govern, without being told which country it is | Not yet tried with a real AI | ![Claude][claude] |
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
| [Jobs and pay](decisions/money.md#jobs-and-pay) | Slow growth costs jobs, then they recover | Mostly researched | ![Owner][owner] ![Claude][claude] |
| [Tax and spending](decisions/money.md#tax-and-spending) | Tax hurts first; spending helps, then fades | Mostly researched | ![Owner][owner] ![Claude][claude] |
| [Budget and debt](decisions/money.md#budget-and-debt) | Debt costs interest and slows income | Tested, costs less sure | ![Owner][owner] ![Claude][claude] |
| [Going broke](decisions/money.md#going-broke) | Lenders refuse at 250% of GDP | Assumed | ![Owner][owner] |
| [Industries and mining](decisions/money.md#industries-and-mining) | Mining brings booms and crashes | Mixed | ![Owner][owner] ![Claude][claude] |
| [Housing](decisions/money.md#housing) | Dearer when adults outnumber new homes | Mostly researched | ![Owner][owner] |
| [Crowded services](decisions/money.md#crowded-services) | Extra people share the same roads and hospitals | Mixed | ![Owner][owner] |
| **[Society](decisions/society.md)** | | | |
| [Poverty and wealth gap](decisions/society.md#poverty-and-wealth-gap) | Job losses and dear housing push people under | Mostly assumed | ![Owner][owner] ![Claude][claude] |
| [Crime](decisions/society.md#crime) | Grows with poverty, gangs and breakdown | Mostly assumed | ![Owner][owner] ![Claude][claude] |
| [Approval](decisions/society.md#approval) | Seven groups decide how much can change | Assumed | ![Owner][owner] ![Claude][claude] |
| [State strength](decisions/society.md#state-strength) | Honest courts and police hold it all together | Assumed | ![Owner][owner] |
| [Scandals](decisions/society.md#scandals) | Favours can come out and end the game | Assumed | ![Owner][owner] |
| [Ministers](decisions/society.md#ministers) | Replacements are usually worse, then learn | Assumed | ![Owner][owner] |
| [Breakdown](decisions/society.md#breakdown) | Several problems at once can end in collapse | Assumed | ![Owner][owner] |
| [Pandemics](decisions/society.md#pandemics) | Keep it out early, or rely on people who can and will follow advice | Mostly assumed | ![Owner][owner] ![Claude][claude] |
| [Shared sacrifice](decisions/society.md#shared-sacrifice) | People can vote to share a cost, and trust decides if they will | Mostly assumed | ![Owner][owner] ![Claude][claude] |
| **Not built yet** | | | |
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
  M --> H[Rating: happy years, deaths,<br>trust, what is left]
  P --> H
  S --> H
```

## Open questions

| Question | Today | Decided by |
|---|---|---|
| Should a broke country keep playing for good? | It does | ![Unknown][unknown] |
| How should refugees' own gains count? | They do not, so the score favours taking none | ![Unknown][unknown] |
| How should happy years add up over 50 turns? | A governor jailed after 5 years can still get a C | ![Unknown][unknown] |

[↑ Back to overview](#at-a-glance)

[owner]: tags/owner.svg
[claude]: tags/claude.svg
[unknown]: tags/unknown.svg

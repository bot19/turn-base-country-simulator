# People

Who lives here, how long and how well. Tags and confidence labels are explained in the [overview](../decisions.md).

[Population](#population) · [Birth rates](#birth-rates) · [Ageing](#ageing) · [Migration](#migration) · [Refugees and wars](#refugees-and-wars) · [Health](#health) · [Education](#education) · [Happiness](#happiness)

## Population

`next year = this year + births - deaths + net migration`

| Decision | Why | Decided by |
|---|---|---|
| Follow women and men at every single age | Ageing then happens by itself | ![Owner][owner] |
| Death rates keep falling at their past pace | That is what they have done | ![Owner][owner] |
| Migrants have the same mix of ages as in the last 5 known years | It is the best recent guide | ![Owner][owner] |

**Known gap:** alone, it narrowly loses to a simple guess. With birth rates linked, it wins.

[↑ Back to overview](../decisions.md#at-a-glance)

## Birth rates

`recent path + current level + wealth -> next year's births`

| Decision | Why | Decided by |
|---|---|---|
| Learn from other countries, up to 2010 | Australia's own results had already been seen | ![Owner][owner] |
| Keep wealth in the rule although its own test failed | It was chosen before the test, and rules are not changed afterwards | ![Owner][owner] |

**Known gap:** it misses the recent drop, predicting 1.79 births per woman in 2023 against a real 1.50.

[↑ Back to overview](../decisions.md#at-a-glance)

## Ageing

`fewer births, longer lives -> more older people -> pensions, health and aged care -> bigger deficit`

| Decision | Why | Decided by |
|---|---|---|
| Charge only the change since the start | Today's costs are already in today's budget | ![Owner][owner] |
| The age pension shrinks by about 1.4% a year | Superannuation is replacing it | ![Owner][owner] |
| Health care gets 0.4% a year dearer, half the full trend | The budget rule already includes part of it | ![Owner][owner] |
| "Migration need" is only advice | It shows how many migrants keep the working-age population steady. Following it exactly does badly | ![Owner][owner] |

**Known gap:** nobody works longer as lives get longer.

[↑ Back to overview](../decisions.md#at-a-glance)

## Migration

`arrive -> find work, or wait -> income, tax, unemployment, happiness`

| | Skilled | Family | Refugees |
|---|---|---|---|
| Share of usual arrivals | 67% | 24% | 9% |
| Arrive without work, beyond the usual share | 4% | 20% | 55% |
| Share of that gap closed each year | 30% | 10% | 10% |
| Pay against the average migrant | 1.13 | 0.78 | 0.59 |

| Decision | Why | Decided by |
|---|---|---|
| 235,000 a year is usual, after real figures to 2026 | Treasury's long-run assumption | ![Owner][owner] |
| Use what a group brings, such as schooling and age, never nationality or culture | One country can send engineers one year and people fleeing war the next | ![Owner][owner] |
| Skilled people choose where to go | A poor or unsafe country cannot fill its places | ![Owner][owner] |
| 1 point more unemployment leaves about 18% of skilled places empty | Employers hire less | ![Owner][owner] |
| Beyond ages and pay, extra migrants neither raise nor lower income | Studies point both ways, so the range covers both | ![Owner][owner] |

**Known gap:** pay gaps never close, and refugees' children are not followed.

[↑ Back to overview](../decisions.md#at-a-glance)

## Refugees and wars

`war abroad -> people flee -> a few arrive unplanned`

| Decision | Why | Decided by |
|---|---|---|
| 0.3% of people fleeing a faraway war arrive unplanned, 1% from our region | Checked against boat arrivals | ![Owner][owner] |
| 1 war in 10 is in our region | A judgement | ![Owner][owner] |
| People fleeing a big war fill 30% of planned places | Governments make room in a crisis | ![Owner][owner] |
| Longer wars mean more people who grew up in one | That raises their risk of crime while they have no work | ![Owner][owner] |
| Help can get refugees into work sooner | One Finnish study. It may do nothing | ![Owner][owner] |

**Known gap:** what refugees themselves gain is not counted. See [Open questions](../decisions.md#open-questions).

[↑ Back to overview](../decisions.md#at-a-glance)

## Health

`money -> better care -> fewer deaths -> longer lives -> a little more income`

| Decision | Why | Decided by |
|---|---|---|
| 1% more health spending means 0.3% fewer deaths | From a study of 35 rich countries | ![Owner][owner] |
| Care closes a fifth of the gap each year | Hospitals and staff take time | ![Owner][owner] |
| Each extra year of life adds 0.4% to income | Studies disagree, so it may be nothing | ![Owner][owner] |
| Score: 0 is an average life of 50 years, 100 is 100 years | A simple scale | ![Owner][owner] |

[↑ Back to overview](../decisions.md#at-a-glance)

## Education

`money -> learning at ages 5 to 21 -> those people become workers -> income`

| Decision | Why | Decided by |
|---|---|---|
| Follow each age group as it grows up | The long delay then happens by itself | ![Owner][owner] |
| 1% more spending adds 0.027 years of schooling | A US study. In Australia it may do nothing | ![Owner][owner] |
| Each extra year of schooling adds 9% to income | World average | ![Owner][owner] |
| Score: 15 years of schooling is 100. Australia's 12.9 is 86 | The United Nations uses the same scale | ![Owner][owner] |

**Known gap:** education only affects income, not health, births, jobs or happiness.

[↑ Back to overview](../decisions.md#at-a-glance)

## Happiness

Australia starts at 6.97 out of 10, shown as 70 out of 100.

| What changes | Points out of 10 | Decided by |
|---|---|---|
| Income doubles | +0.23 | ![Owner][owner] |
| 1 more year of life | +0.027 | ![Owner][owner] |
| 1 point more unemployment | -0.035 | ![Owner][owner] |
| Income falls 1% in a year | -0.024 while it lasts | ![Owner][owner] |
| 1 point more poverty | -0.01 | ![Owner][owner] |
| Crime rises 10% | -0.01 | ![Owner][owner] |
| Housing gets 10% dearer | -0.01 | ![Owner][owner] |
| Society breaks down completely | -1.5 | ![Owner][owner] |

Newcomers without work, crowding and the wealth gap have small effects too.

**Known gap:** real happiness fell from 2011 to 2023 while this rule says it should have risen. Use it to compare choices, not to predict the score.

[↑ Back to overview](../decisions.md#at-a-glance)

[owner]: ../tags/owner.svg

import { attempt, chanceOf, type Attempt, type Rolls } from "./chance.ts";
import { experienceWith } from "./ministers.ts";
import { USUAL_STRENGTH, nextSkill, startingSkill } from "./strength.ts";

/** Extra building and help for new industries can fail. Only money above the starting level counts as trying: at or below it, nothing is rolled or learned.
 * This is the extra spending, in % of GDP, that teaches as much as one step of fighting corruption: half of the most allowed, as one step is. Assumed. */
const STEP = { building: 1, industry: 0.5 };
type Job = keyof typeof STEP;

/** This year's attempt, or nothing if no extra money is spent. */
export function tryJob(job: Job, spending: number, skill: number, now: { ministers: number; strength: number }, rolls?: Partial<Rolls>): Attempt | undefined {
  if (spending <= 0) return undefined;
  const chance = chanceOf(experienceWith(skill, now.ministers), 100 - now.strength);
  return { chance, worked: attempt(chance, rolls?.[job]) };
}
/** Experience in that job. It grows with every year of trying, whether it works or not, and is never lost. */
export const nextJobSkill = (job: Job, skill: number, spending: number) => nextSkill(skill, Math.max(spending, 0) / STEP[job]);

/** Share of years that fail in Australia at the start. The studies behind our returns measured real spending, so this much failure is already in them. */
const USUAL_FAILURE = 1 - chanceOf(startingSkill(USUAL_STRENGTH), 100 - USUAL_STRENGTH) / 100;
/** What each 1 of extra money is worth, where 1 is Australia's average at the start. `loss` is the share lost in a year that fails. */
export const worth = (worked: number, loss: number) => (1 - loss * (1 - worked)) / (1 - loss * USUAL_FAILURE);

/** Splits a year's extra public works into what is ready at once and what is late. Together they are `building` x `worth`. */
export function splitWorks(building: number, worked: number, loss: number) {
  const asPlanned = building / (1 - loss * USUAL_FAILURE);
  return { ready: asPlanned * worked, late: asPlanned * (1 - worked) * (1 - loss) };
}
/** Late works finished this year, and those still to come, in % of GDP. The same share of what is left is finished each year, from the year after,
 * so the average wait is `years`, or one year if that is longer. Like finished works, they shrink beside a growing economy. */
export function finishLate(late: number, added: number, growth: number, years: number) {
  const waiting = late / (1 + growth / 100), finished = waiting * Math.min(1 / years, 1);
  return { finished, late: waiting - finished + added };
}

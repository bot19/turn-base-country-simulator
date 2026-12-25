import { attempt, chanceOf, type Rolls } from "./chance.ts";
import { sum, type BySex } from "./history.ts";
import { experienceWith } from "./ministers.ts";
import type { Choices } from "./policies.ts";
import { ageOneYear } from "./population.ts";
import { USUAL_WEALTH_GAP, damageFrom } from "./society.ts";
import type { Shock } from "./world-events.ts";

/** What a government does when a pandemic hits: advise people, or make strict rules and enforce them. */
export const RESPONSES = ["advise", "strict"] as const;
export type Response = (typeof RESPONSES)[number];
/** Everything a governor decides for the coming year. `pandemic` is ignored when there is none, and left out means advise. */
export type Plan = Choices & { pandemic?: Response };
export function checkResponse(response: unknown): Response {
  if (!RESPONSES.includes(response as Response)) throw new RangeError(`A pandemic response must be ${RESPONSES.join(" or ")}, not ${response}`);
  return response as Response;
}

/** Looking out for each other, out of 100: how far people trust and protect strangers. Part of a country's culture, and separate from
 * trust in government: Japan's is low, yet people followed the advice. Between surveys of Australians that say 42 to 55, used for every start year. */
export const USUAL_LOOKING_OUT = 48;
/** How ready a country is for a pandemic, out of 100, when it spends what Australia does now. Used for every start year. Assumed. */
export const USUAL_PREPARATION = 50;
/** Share of people with enough money who stay home when asked, from an Israeli survey early in 2020. */
const STAY_HOME = 0.94;
/** Deaths rise only from this age. No rise was seen in younger people. */
const AT_RISK = 15;

export type PandemicRules = {
  /** % more deaths a year from age 15 up, in a pandemic the size of COVID-19 that nobody does anything about. */
  pandemicDeaths: number;
  /** How good advice is when plans or supplies turn out not to be ready, where 1 is sound. */
  poorAdvice: number;
  /** Share of following advice that comes from looking out for each other. The rest is trust in government. */
  eachOther: number;
  /** How much less able to stay home people in poverty are. 1 is not at all able. */
  cannotStay: number;
  /** Share of those who would not follow advice who are won over by strict rules. */
  strictWins: number;
  /** Share of that lost when strict rules are used again at once. */
  strictTires: number;
  /** Years until they work fully again. */
  strictRecovery: number;
  /** Extra income lost while strict rules last, as a share of what the pandemic takes in its first year. */
  strictCost: number;
  /** Approval points lost for each year of strict rules. */
  strictAnger: number;
  /** Points of looking out for each other lost, in the end, when the wealth gap widens by 0.01. */
  gapMistrust: number;
  /** The same when society has broken down completely. */
  fearMistrust: number;
  /** Extra spending each year that lifts preparation to 100 in the end, in % of GDP. */
  prepCost: number;
  /** Share of the gap closed each year, up or down. */
  prepSpeed: number;
  /** How much of each point of preparation above or below usual counts. 0 is no help at all. */
  prepHelp: number;
};

/** Share of the gap closed each year. Surveys move only a few points a decade. Assumed. */
const SPEED = 0.03;
export function nextLookingOut(now: number, { wealthGap, breakdown }: { wealthGap: number; breakdown: number }, rules: PandemicRules): number {
  const settled = USUAL_LOOKING_OUT - rules.gapMistrust * (wealthGap - USUAL_WEALTH_GAP) * 100 - rules.fearMistrust * damageFrom(breakdown);
  return now + SPEED * (Math.min(Math.max(settled, 0), 100) - now);
}

/** Plans, staff and supplies take years to build up. They wear out as fast when the money stops, because supplies expire and people forget. */
export function nextPreparation(now: number, spending: number, rules: PandemicRules): number {
  const paidFor = USUAL_PREPARATION + (100 - USUAL_PREPARATION) * Math.min(spending / rules.prepCost, 1);
  return now + rules.prepSpeed * (paidFor - now);
}

/** Share of people who follow good advice, from 0 to 1. */
export const followShare = (now: { approval: number; strength: number; lookingOut: number }, rules: PandemicRules) =>
  (rules.eachOther * now.lookingOut + ((1 - rules.eachOther) * (now.approval + now.strength)) / 2) / 100;
/** The same under strict rules. `tired` is 1 if they were used last year, and 0 if people have got over it. */
export const strictShare = (follow: number, tired: number, rules: PandemicRules) => follow + (1 - follow) * rules.strictWins * (1 - tired * rules.strictTires);
export const nextTired = (tired: number, strict: boolean, rules: PandemicRules) => (strict ? 1 : Math.max(tired - 1 / rules.strictRecovery, 0));
/** Share of people who can stay home if asked, from 0 to 1. `poverty` is in %. */
export const ableShare = (poverty: number, rules: PandemicRules) => STAY_HOME * (1 - (poverty / 100) * rules.cannotStay);

export type Outbreak = {
  response: Response;
  /** Chance out of 100 that plans and supplies were ready, and 1 if they were or 0 if not. */
  chance: number; ready: number;
  /** Sound advice, people who follow it and people who are able to, each from 0 to 1. Multiplied, they give the share of deaths avoided. */
  sound: number; follow: number; able: number; saved: number;
};
type Before = { politics: { approval: number }; strength: number; lookingOut: number; strictTired: number; poverty: number; ministers: number; preparation: number };
/** How a year of pandemic is handled. `before` is last year's country. Nothing if nobody is ill. */
export function outbreakIn(illness: number, response: Response, before: Before, rules: PandemicRules, rolls?: Rolls): Outbreak | undefined {
  if (illness === 0) return undefined;
  const experience = USUAL_PREPARATION + rules.prepHelp * (before.preparation - USUAL_PREPARATION);
  const chance = chanceOf(experienceWith(experience, before.ministers), 100 - before.strength), ready = attempt(chance, rolls?.advice);
  const sound = ready + (1 - ready) * rules.poorAdvice, willing = followShare({ ...before, approval: before.politics.approval }, rules);
  const follow = response === "strict" ? strictShare(willing, before.strictTired, rules) : willing, able = ableShare(before.poverty, rules);
  return { response, chance, ready, sound, follow, able, saved: sound * follow * able };
}
/** Death rates once the illness is added to the usual ones. */
export function withIllness(mortality: BySex, illness: number, saved: number, rules: PandemicRules): BySex {
  const more = 1 + (rules.pandemicDeaths / 100) * illness * (1 - saved), raise = (rates: number[]) => rates.map((rate, age) => (age < AT_RISK ? rate : rate * more));
  return { female: raise(mortality.female), male: raise(mortality.male) };
}
/** People who die in a year because of the illness. */
export const livesLost = (population: BySex, usual: BySex, ill: BySex) => ageOneYear(population, ill).deaths - ageOneYear(population, usual).deaths;
/** % of income that strict rules cost for as long as they last. */
export const strictLossFrom = (outbreak: Outbreak | undefined, shock: Shock, rules: PandemicRules) => (outbreak?.response === "strict" ? rules.strictCost * shock.illnessLoss : 0);

/** Lives lost and the share saved over one or more years of illness, in words. The share is of those who would have died with no response. */
export function tollIn(years: (Outbreak & { lost: number })[]): string {
  const lost = sum(years.map((y) => y.lost)), without = sum(years.map((y) => y.lost / (1 - y.saved)));
  const how = [...new Set(years.map((y) => (y.response === "strict" ? "strict rules" : "advice")))].join(", then ");
  return `${Math.round(lost).toLocaleString("en-AU")} lives lost, ${((1 - lost / without) * 100).toFixed(0)}% saved by ${how}`;
}

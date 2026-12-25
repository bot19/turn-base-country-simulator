import { attempt, chanceOf, type Attempt, type Rolls } from "./chance.ts";
import { sum, type BySex } from "./history.ts";
import { experienceWith } from "./ministers.ts";
import type { Choices } from "./policies.ts";
import { ageOneYear } from "./population.ts";
import { NEUTRAL } from "./approval.ts";
import { USUAL_WEALTH_GAP, damageFrom } from "./society.ts";
import { USUAL_STRENGTH } from "./strength.ts";
import type { Shock } from "./world-events.ts";

/** What a government does when a pandemic hits: advise people, make strict rules and enforce them, or act early to keep the illness out of the country. */
export const RESPONSES = ["advise", "strict", "keepOut"] as const;
export type Response = (typeof RESPONSES)[number];
/** Everything a governor decides for the coming year. `pandemic` is ignored when there is none, and left out means advise. */
export type Plan = Choices & {
  pandemic?: Response;
  /** Puts this year's changes and pandemic response to a vote, as a cost to share. Without it the government just goes ahead. */
  ask?: boolean;
};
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
  /** Points off the chance of keeping an illness out, at usual preparation. None at 100, and twice as many at 0. */
  keepOutHard: number;
  /** Share of a year's deaths avoided while it is kept out. */
  keptOut: number;
  /** Extra income lost while keeping it out, as a share of what the pandemic takes in its first year. */
  keepOutCost: number;
  /** Share of the deaths avoided by keeping it out that come the year after the illness ends, once borders reopen. */
  reopenDeaths: number;
};

/** Share of the gap closed each year. Surveys move only a few points a decade. Assumed. */
const SPEED = 0.03;
export function nextLookingOut(now: number, { wealthGap, breakdown }: { wealthGap: number; breakdown: number }, rules: PandemicRules, usual = USUAL_LOOKING_OUT): number {
  const settled = usual - rules.gapMistrust * (wealthGap - USUAL_WEALTH_GAP) * 100 - rules.fearMistrust * damageFrom(breakdown);
  return now + SPEED * (Math.min(Math.max(settled, 0), 100) - now);
}

/** Plans, staff and supplies take years to build up. They wear out as fast when the money stops, because supplies expire and people forget. */
export function nextPreparation(now: number, spending: number, rules: PandemicRules, usual = USUAL_PREPARATION): number {
  const paidFor = usual + (100 - usual) * Math.min(spending / rules.prepCost, 1);
  return now + rules.prepSpeed * (paidFor - now);
}

/** Share of people who follow good advice, from 0 to 1. */
export const followShare = (now: { approval: number; strength: number; lookingOut: number }, rules: PandemicRules) =>
  (rules.eachOther * now.lookingOut + ((1 - rules.eachOther) * (now.approval + now.strength)) / 2) / 100;
/** The same under strict rules. `tired` is 1 if they were used last year, and 0 if people have got over it. */
export const strictShare = (follow: number, tired: number, rules: PandemicRules) => follow + (1 - follow) * rules.strictWins * (1 - tired * rules.strictTires);
/** `strict` is the share of the year under strict rules. */
export const nextTired = (tired: number, strict: number, rules: PandemicRules) => strict + (1 - strict) * Math.max(tired - 1 / rules.strictRecovery, 0);
/** Share of people who can stay home if asked, from 0 to 1. `poverty` is in %. */
export const ableShare = (poverty: number, rules: PandemicRules) => STAY_HOME * (1 - (poverty / 100) * rules.cannotStay);

/** Chance out of 100 of keeping an illness out in its first year. `ready` is the chance that plans and supplies are ready.
 * Each point that following advice is above or below Australia's usual counts for half. */
export function keepOutChance(ready: number, preparation: number, follow: number, rules: PandemicRules): number {
  const usual = followShare({ approval: NEUTRAL, strength: USUAL_STRENGTH, lookingOut: USUAL_LOOKING_OUT }, rules);
  const hard = (rules.keepOutHard * (100 - preparation)) / (100 - USUAL_PREPARATION);
  return Math.min(Math.max(ready - hard + ((follow - usual) * 100) / 2, 0), 100);
}

export type Outbreak = {
  response: Response;
  /** Chance out of 100 that plans and supplies were ready, and 1 if they were or 0 if not. */
  chance: number; ready: number;
  /** Sound advice, people who follow it and people who are able to, each from 0 to 1. Multiplied, they give the share of deaths avoided while it spreads. */
  sound: number; follow: number; able: number;
  /** Share of deaths avoided this year, whatever the response. */
  saved: number;
  /** Trying to keep it out, if that was the response: its chance this year, and 1 if the country is still free of it or 0 if it got in.
   * With average luck, the share of cases still free of it, so a second year is never above the first. */
  keepOut?: Attempt;
  /** Share of the year under strict rules: 1, 0, or between them with average luck. */
  strict: number;
};
type Before = { pandemic?: { keepOut?: Attempt }; politics: { approval: number }; strength: number; lookingOut: number; strictTired: number; poverty: number; ministers: number; preparation: number };
/** How a year of pandemic is handled. `before` is last year's country. Nothing if nobody is ill.
 * `agreed` is points more people who follow the rules because they voted for them. An illness can only be kept out from its first year. Once it is spreading, trying means strict rules. */
export function outbreakIn(illness: number, wanted: Response, before: Before, rules: PandemicRules, rolls?: Partial<Rolls>, agreed = 0): Outbreak | undefined {
  if (illness === 0) return undefined;
  const isNew = !before.pandemic, free = isNew ? 1 : (before.pandemic!.keepOut?.worked ?? 0), response = wanted === "keepOut" && free === 0 ? "strict" : wanted;
  const experience = USUAL_PREPARATION + rules.prepHelp * (before.preparation - USUAL_PREPARATION);
  const chance = chanceOf(experienceWith(experience, before.ministers), 100 - before.strength), ready = attempt(chance, rolls?.advice);
  const sound = ready + (1 - ready) * rules.poorAdvice, willing = Math.min(followShare({ ...before, approval: before.politics.approval }, rules) + agreed / 100, 1);
  const follow = response === "advise" ? willing : strictShare(willing, before.strictTired, rules), able = ableShare(before.poverty, rules), saved = sound * follow * able;
  if (response !== "keepOut") return { response, chance, ready, sound, follow, able, saved, strict: Number(response === "strict") };
  const first = keepOutChance(chance, before.preparation, willing, rules), odds = isNew ? first : (first + 100) / 2, worked = free * attempt(odds, rolls?.keepOut);
  return { response, chance, ready, sound, follow, able, saved: worked * rules.keptOut + (1 - worked) * saved, keepOut: { chance: odds, worked }, strict: 1 - worked };
}
/** Death rates once the illness is added to the usual ones. */
export function withIllness(mortality: BySex, illness: number, saved: number, rules: PandemicRules): BySex {
  const more = 1 + (rules.pandemicDeaths / 100) * illness * (1 - saved), raise = (rates: number[]) => rates.map((rate, age) => (age < AT_RISK ? rate : rate * more));
  return { female: raise(mortality.female), male: raise(mortality.male) };
}
/** People who die in a year because of the illness. */
export const livesLost = (population: BySex, usual: BySex, ill: BySex) => ageOneYear(population, ill).deaths - ageOneYear(population, usual).deaths;
/** % of income that strict rules, or keeping the illness out, cost for as long as they last. */
export const strictLossFrom = (outbreak: Outbreak | undefined, shock: Shock, rules: PandemicRules) =>
  outbreak ? (rules.strictCost * outbreak.strict + rules.keepOutCost * (outbreak.keepOut?.worked ?? 0)) * shock.illnessLoss : 0;
/** Illness held back so far by keeping it out, where 1 is a full year of COVID-19. Forgotten once it is over, when some of its deaths come. */
export const nextHeldBack = (heldBack: number, illness: number, outbreak: Outbreak | undefined, rules: PandemicRules) =>
  outbreak ? heldBack + illness * rules.keptOut * (outbreak.keepOut?.worked ?? 0) : 0;

/** One year of an outbreak, how many died of it, and how many would have with no response. */
export type Toll = Outbreak & { lost: number; without: number };
const count = (people: number) => Math.round(people).toLocaleString("en-AU");
export const reopeningIn = (reopened: number) => `${count(reopened)} lives lost on reopening`;
/** Lives lost and the share saved over one or more years of illness, in words. The share is of those who would have died with no response. */
export function tollIn(years: Toll[], reopened = 0): string {
  const lost = sum(years.map((y) => y.lost)) + reopened, without = sum(years.map((y) => y.without)), tried = years.some((y) => y.keepOut);
  const steps = years.flatMap(({ response, keepOut }) => !keepOut ? [response === "strict" ? "strict rules" : "advice"]
    : keepOut.worked === 1 ? ["kept out"] : keepOut.worked === 0 ? ["got in", "strict rules"] : ["tried to keep it out"]);
  return `${count(lost)} lives lost${reopened ? ` (${count(reopened)} on reopening)` : ""}, ${((1 - lost / without) * 100).toFixed(0)}% saved${tried ? ":" : " by"} ${[...new Set(steps)].join(", then ")}`;
}

import { PUBLIC_WORKS } from "./crowding.ts";
import { damageFrom } from "./society.ts";

/** How strongly each part of life moves the average answer to "how good is your life, from 0 to 10?" */
export type HappinessRules = {
  /** Points for income growing about 2.7 times. Doubling income gives 0.7 of this. */
  incomeJoy: number;
  /** Points for each extra year of life. */
  lifeJoy: number;
  /** Points lost for each 1% of workers without a job. */
  joblessPain: number;
  /** Points lost for each 1% that income per person falls in a year. It passes once income stops falling. */
  slumpPain: number;
  /** Points lost when crime grows about 2.7 times. A 10% rise costs a tenth of this. */
  crimePain: number;
  /** Points lost for each 1% of the population who are newcomers yet to find work. Stands in for lower trust between people. */
  strainPain: number;
  /** Points lost when housing costs grow about 2.7 times against incomes. A 10% rise costs a tenth of this. */
  housingPain: number;
  /** Points lost when roads, rail and public places are 1% more crowded. */
  crowdPain: number;
  /** Points lost for each extra point of poverty, beyond the pain of losing a job. */
  povertyPain: number;
  /** Points lost when the wealth gap widens by 0.01. */
  gapPain: number;
  /** Points lost while a pandemic kills, for each death per 1,000 people. It passes when the deaths stop. */
  griefPain: number;
};
/** Points lost when society breaks down completely, from fear and lost freedom. Assumed. Lost income, jobs and health count separately. */
const BREAKDOWN_PAIN = 1.5;

export type LivingConditions = {
  wealth: number;
  lifeExpectancy: number;
  unemployment: number;
  /** % that income per person fell this year. 0 if it grew. */
  incomeDrop: number;
  /** Crime per person, where 1 is the starting level. */
  crime: number;
  /** % of the population who are newcomers yet to find work. */
  strain: number;
  /** Rents and prices compared with incomes, where 1 is the start. */
  housingCost: number;
  /** Public works beyond what the starting budget would have built for the usual number of people, in % of GDP. */
  works: number;
  /** % of people who cannot afford a decent life. */
  poverty: number;
  /** 0 is equal, 1 is one household owning everything. */
  wealthGap: number;
  /** 0 is calm, 100 is collapse. */
  breakdown: number;
  /** Deaths in a pandemic this year, per 1,000 people. */
  grief: number;
};

/** Happiness out of 10, moved by what changed since last year. */
export const nextHappiness = (happiness: number, before: LivingConditions, now: LivingConditions, rules: HappinessRules) =>
  happiness + rules.incomeJoy * Math.log(now.wealth / before.wealth)
  + rules.lifeJoy * (now.lifeExpectancy - before.lifeExpectancy)
  - rules.joblessPain * (now.unemployment - before.unemployment)
  - rules.slumpPain * (now.incomeDrop - before.incomeDrop)
  - rules.crimePain * Math.log(now.crime / before.crime)
  - rules.strainPain * (now.strain - before.strain)
  - rules.housingPain * Math.log(now.housingCost / before.housingCost)
  + rules.crowdPain * ((now.works - before.works) / PUBLIC_WORKS) * 100
  - rules.povertyPain * (now.poverty - before.poverty)
  - rules.gapPain * (now.wealthGap - before.wealthGap) * 100
  - rules.griefPain * (now.grief - before.grief)
  - BREAKDOWN_PAIN * (damageFrom(now.breakdown) - damageFrom(before.breakdown));

export const happinessScore = (happiness: number) => Math.min(Math.max(happiness * 10, 0), 100);

/** Length and quality of life in one number: 80 years at 7 out of 10 is 56 happy years. */
export const happyYears = (state: { happiness: number; lifeExpectancy: number }) =>
  (state.lifeExpectancy * happinessScore(state.happiness)) / 100;

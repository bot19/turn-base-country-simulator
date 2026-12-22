import { nextBirthRate, type BirthRateRule } from "./birth-rate.ts";
import type { PopulationRules } from "./calibrate.ts";
import { extraInterest, nextDebt, type DebtCosts } from "./economy.ts";
import { nextHappiness, type HappinessRules } from "./happiness.ts";
import { mean, sum, total, type BySex } from "./history.ts";
import { nextLessons, workersLessons, type Lessons } from "./education.ts";
import { applyRule, type LinearRule } from "./least-squares.ts";
import { lifeExpectancy, stepPopulation } from "./population.ts";
import {
  NO_CHANGE, POLICY_MEMORY, applyChanges, budgetEffect, checkChoices, demandGrowth, nextCare, nextWorks, type Choices, type Dials, type PolicyRules,
} from "./policies.ts";
import type { Shock } from "./world-events.ts";

/** Everything the simulator remembers about a country. Percentages unless noted. */
export type CountryState = {
  year: number;
  population: BySex;
  /** Births per woman, last 6 years, oldest first. */
  birthRates: number[];
  /** Growth in GDP per person, last 5 years, oldest first. Leaves out shocks, which run their own course,
   * and changes in the share of workers, which raise or lower income once and do not build momentum. */
  personGrowth: number[];
  /** Growth of the whole economy last year. */
  growth: number;
  /** GDP per person, 2021 international dollars. */
  wealth: number;
  unemployment: number;
  /** Where unemployment settles when nothing unusual is happening. */
  usualUnemployment: number;
  /** % of GDP; negative is a deficit. Includes crisis costs, policies and extra interest. */
  balance: number;
  /** The part of the deficit caused by shocks. It halves each year. */
  crisisCost: number;
  /** Tax, spending (% of GDP) and migration (thousands of people a year) compared with the starting year. */
  dials: Dials;
  /** Yearly changes to them whose effects are still arriving, oldest first. */
  dialChanges: Dials[];
  /** Public works beyond what the starting budget would have built, in % of GDP. */
  works: number;
  /** The same a year earlier. New works start paying off the year after they are built. */
  worksBefore: number;
  /** Quality of health care compared with the start. See `nextCare`. */
  care: number;
  /** Years a newborn can expect to live. */
  lifeExpectancy: number;
  /** The part of that which comes from health spending choices. */
  extraYears: number;
  /** Extra learning at each age from education spending choices. */
  lessons: Lessons;
  /** Average years of schooling of an adult at the start. */
  usualSchooling: number;
  /** The same now. The part above or below usual comes from education spending choices. */
  schooling: number;
  /** Average answer to "how good is your life, from 0 to 10?" Nothing depends on it yet. */
  happiness: number;
  /** % that income per person fell this year. 0 if it grew. */
  incomeDrop: number;
  debt: number;
  /** Debt a year earlier, which set this year's interest bill. */
  debtBefore: number;
};

/** What the world does to the country this year. */
export type Outside = { netMigration: number; prices: number; shock: Shock };

export type CountryRules = {
  population: PopulationRules;
  birthRate: BirthRateRule;
  /** Uses `recent` and `workers`. */
  growth: LinearRule;
  jobs: { perPointOfGrowth: number; recovery: number };
  /** Uses `level`, `growth` and `growthBefore`; gives the change in balance. */
  budget: LinearRule;
  debtLeak: number;
  /** Extra deficit for each point of growth lost to a shock. */
  crisisSpending: number;
  policies: PolicyRules;
  debtCosts: DebtCosts;
  happiness: HappinessRules;
};

/** Tested: learned from 1991-2010 in the learning countries. See docs/economy-test.md. */
export const BUDGET: LinearRule = { base: -1.042, weights: { level: -0.29, growth: 0.168, growthBefore: -0.046 } };

/** Share of people aged 15 to 64. */
export const workingAge = (p: BySex) => ((sum(p.female.slice(15, 65)) + sum(p.male.slice(15, 65))) / total(p)) * 100;

/** Moves the country forward one year. Pure: same inputs always give the same result. */
export function stepCountry(state: CountryState, outside: Outside, rules: CountryRules, choices: Choices = NO_CHANGE): CountryState {
  const changes = checkChoices(state.dials, choices);
  const dials = applyChanges(state.dials, changes);
  const year = state.year + 1;

  const care = nextCare(state.care, dials.health);
  const usualMortality = rules.population.mortalityIn(year);
  const deathRates = (rates: number[]) => rates.map((rate) => rate * Math.exp(-rules.policies.livesSaved * care));
  const mortality = { female: deathRates(usualMortality.female), male: deathRates(usualMortality.male) };
  const lives = lifeExpectancy(mortality), extraYears = lives - lifeExpectancy(usualMortality);

  const birthRate = nextBirthRate(rules.birthRate, state.birthRates, { wealth: state.wealth });
  const level = birthRate / sum(rules.population.fertility);
  const { migrationShare } = rules.population;
  // A closed border stops extra migrants too.
  const extraMigrants = dials.migration * 1000 * outside.shock.migration, netMigration = outside.netMigration + extraMigrants;
  const { population } = stepPopulation(state.population, {
    fertility: rules.population.fertility.map((rate) => rate * level),
    mortality,
    netMigration, migrationShare,
  });
  const arriving = (share: number[]) => share.map((s) => s * netMigration);
  const lessons = nextLessons(state.lessons, dials.education, rules.policies.schoolYears, population,
    { female: arriving(migrationShare.female), male: arriving(migrationShare.male) });
  const schooling = state.usualSchooling + workersLessons(lessons, population);

  const workers = workingAge(population) - workingAge(state.population);
  const usualPersonGrowth = applyRule(rules.growth, { recent: mean(state.personGrowth), workers });
  // Government borrowing uses up savings that would have built businesses. It is slow, so it costs income but not jobs.
  const crowdedOut = rules.debtCosts.crowding * (state.debt - state.debtBefore);
  // Better roads, and healthier and better taught people, make work go further. Also slow, so also not counted as jobs.
  const paidOff = rules.policies.buildingReturn * (state.works - state.worksBefore)
    + rules.policies.healthReturn * (extraYears - state.extraYears)
    + rules.policies.schoolReturn * (schooling - state.schooling)
    + rules.policies.newcomerReturn * (extraMigrants / total(state.population)) * 100;
  const usualGrowth = ((1 + usualPersonGrowth / 100) * (total(population) / total(state.population)) - 1) * 100 - crowdedOut + paidOff;
  const dialChanges = [...state.dialChanges, changes].slice(-POLICY_MEMORY);
  const growth = usualGrowth + outside.shock.growth + demandGrowth(dialChanges, rules.policies);
  const personGrowth = ((1 + growth / 100) / (total(population) / total(state.population)) - 1) * 100;

  // Growth below the country's own usual pace costs jobs; otherwise unemployment drifts back to normal.
  const jobless = state.unemployment + rules.jobs.perPointOfGrowth * (growth - usualGrowth)
    + rules.jobs.recovery * (state.usualUnemployment - state.unemployment);

  // Policies and interest are kept apart, or the budget rule would treat them as passing blips and undo them.
  const underlying = state.balance + state.crisisCost - budgetEffect(state.dials)
    + extraInterest(state.debtBefore, rules.debtCosts);
  const crisisCost = Math.max(-outside.shock.budget * rules.crisisSpending, state.crisisCost / 2);
  const balance = underlying + applyRule(rules.budget, { level: underlying, growth, growthBefore: state.growth }) - crisisCost
    + budgetEffect(dials) - extraInterest(state.debt, rules.debtCosts);

  const now = {
    wealth: state.wealth * (1 + personGrowth / 100), lifeExpectancy: lives,
    unemployment: Math.min(Math.max(jobless, 0), 100), incomeDrop: Math.max(-personGrowth, 0),
  };
  return {
    ...now, happiness: nextHappiness(state.happiness, state, now, rules.happiness),
    year, population, growth, balance, crisisCost, dials, dialChanges, debtBefore: state.debt,
    works: nextWorks(state.works, dials.building, growth), worksBefore: state.works,
    care, extraYears, lessons, schooling, usualSchooling: state.usualSchooling,
    usualUnemployment: state.usualUnemployment,
    birthRates: [...state.birthRates.slice(1), birthRate],
    personGrowth: [...state.personGrowth.slice(1), usualPersonGrowth - rules.growth.weights.workers * workers],
    debt: nextDebt(state.debt, balance, growth, outside.prices, rules.debtLeak),
  };
}

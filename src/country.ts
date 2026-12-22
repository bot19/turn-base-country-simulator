import { nextBirthRate, type BirthRateRule } from "./birth-rate.ts";
import type { PopulationRules } from "./calibrate.ts";
import { nextDebt } from "./economy.ts";
import { mean, sum, total, type BySex } from "./history.ts";
import { applyRule, type LinearRule } from "./least-squares.ts";
import { stepPopulation } from "./population.ts";
import type { Shock } from "./world-events.ts";

/** Everything the simulator remembers about a country. Percentages unless noted. */
export type CountryState = {
  year: number;
  population: BySex;
  /** Births per woman, last 6 years, oldest first. */
  birthRates: number[];
  /** Growth in GDP per person, last 5 years, oldest first. Leaves out shocks, which run their own course. */
  personGrowth: number[];
  /** Growth of the whole economy last year. */
  growth: number;
  /** GDP per person, 2021 international dollars. */
  wealth: number;
  unemployment: number;
  /** Where unemployment settles when nothing unusual is happening. */
  usualUnemployment: number;
  /** % of GDP; negative is a deficit. Includes crisis costs. */
  balance: number;
  /** The part of the deficit caused by shocks. It halves each year. */
  crisisCost: number;
  debt: number;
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
};

/** Tested: learned from 1991-2010 in the learning countries. See docs/economy-test.md. */
export const BUDGET: LinearRule = { base: -1.042, weights: { level: -0.29, growth: 0.168, growthBefore: -0.046 } };

/** Share of people aged 15 to 64. */
export const workingAge = (p: BySex) => ((sum(p.female.slice(15, 65)) + sum(p.male.slice(15, 65))) / total(p)) * 100;

/** Moves the country forward one year. Pure: same inputs always give the same result. */
export function stepCountry(state: CountryState, outside: Outside, rules: CountryRules): CountryState {
  const year = state.year + 1;

  const birthRate = nextBirthRate(rules.birthRate, state.birthRates, { wealth: state.wealth });
  const level = birthRate / sum(rules.population.fertility);
  const { population } = stepPopulation(state.population, {
    fertility: rules.population.fertility.map((rate) => rate * level),
    mortality: rules.population.mortalityIn(year),
    netMigration: outside.netMigration, migrationShare: rules.population.migrationShare,
  });

  const usualPersonGrowth = applyRule(rules.growth, {
    recent: mean(state.personGrowth), workers: workingAge(population) - workingAge(state.population),
  });
  const usualGrowth = ((1 + usualPersonGrowth / 100) * (total(population) / total(state.population)) - 1) * 100;
  const growth = usualGrowth + outside.shock.growth;
  const personGrowth = ((1 + growth / 100) / (total(population) / total(state.population)) - 1) * 100;

  // Growth below the country's own usual pace costs jobs; otherwise unemployment drifts back to normal.
  const jobless = state.unemployment + rules.jobs.perPointOfGrowth * (growth - usualGrowth)
    + rules.jobs.recovery * (state.usualUnemployment - state.unemployment);

  const underlying = state.balance + state.crisisCost;
  const crisisCost = Math.max(-outside.shock.budget * rules.crisisSpending, state.crisisCost / 2);
  const balance = underlying + applyRule(rules.budget, { level: underlying, growth, growthBefore: state.growth }) - crisisCost;

  return {
    year, population, growth, balance, crisisCost,
    usualUnemployment: state.usualUnemployment,
    birthRates: [...state.birthRates.slice(1), birthRate],
    personGrowth: [...state.personGrowth.slice(1), usualPersonGrowth],
    wealth: state.wealth * (1 + personGrowth / 100),
    unemployment: Math.min(Math.max(jobless, 0), 100),
    debt: nextDebt(state.debt, balance, growth, outside.prices, rules.debtLeak),
  };
}

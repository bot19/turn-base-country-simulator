import { nextBirthRate, type BirthRateRule } from "./birth-rate.ts";
import type { PopulationRules } from "./calibrate.ts";
import { nextDebt } from "./economy.ts";
import { mean, sum, total, type BySex } from "./history.ts";
import { applyRule, type LinearRule } from "./least-squares.ts";
import { stepPopulation } from "./population.ts";

/** Everything the simulator remembers about a country. Percentages unless noted. */
export type CountryState = {
  year: number;
  population: BySex;
  /** Births per woman, last 6 years, oldest first. */
  birthRates: number[];
  /** Growth in GDP per person, last 5 years, oldest first. */
  personGrowth: number[];
  /** Growth of the whole economy last year. */
  growth: number;
  /** GDP per person, 2021 international dollars. */
  wealth: number;
  unemployment: number;
  /** % of GDP; negative is a deficit. */
  balance: number;
  debt: number;
};

/** What the world does to the country this year. */
export type Outside = { netMigration: number; prices: number };

export type CountryRules = {
  population: PopulationRules;
  birthRate: BirthRateRule;
  /** Uses `recent` and `workers`. */
  growth: LinearRule;
  jobs: { perPointOfGrowth: number; steadyGrowth: number };
  /** Uses `level`, `growth` and `growthBefore`; gives the change in balance. */
  budget: LinearRule;
  debtLeak: number;
};

/** Researched: Lancaster & Tulip (2015), RBA RDP 2015-14, table 1, time-varying model at 2015:Q1. */
export const AUSTRALIA_JOBS = { perPointOfGrowth: -0.35, steadyGrowth: 2.94 };
/** Tested: learned from 1991-2010 in the learning countries. See docs/economy-test.md. */
export const BUDGET: LinearRule = { base: -1.042, weights: { level: -0.29, growth: 0.168, growthBefore: -0.046 } };
export const DEBT_LEAK = 1.83;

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

  const personGrowth = applyRule(rules.growth, {
    recent: mean(state.personGrowth), workers: workingAge(population) - workingAge(state.population),
  });
  const growth = ((1 + personGrowth / 100) * (total(population) / total(state.population)) - 1) * 100;

  const jobless = state.unemployment + rules.jobs.perPointOfGrowth * (growth - rules.jobs.steadyGrowth);
  const balance = state.balance + applyRule(rules.budget, { level: state.balance, growth, growthBefore: state.growth });

  return {
    year, population, growth, balance,
    birthRates: [...state.birthRates.slice(1), birthRate],
    personGrowth: [...state.personGrowth.slice(1), personGrowth],
    wealth: state.wealth * (1 + personGrowth / 100),
    unemployment: Math.min(Math.max(jobless, 0), 100),
    debt: nextDebt(state.debt, balance, growth, outside.prices, rules.debtLeak),
  };
}

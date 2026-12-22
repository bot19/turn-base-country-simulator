import { total, type BySex } from "./history.ts";

/** Skilled people who would come each year if they could, as a share of the population, when income and safety match a typical rich country's. */
const WILLING = 0.02;

export type PullRules = {
  /** Share by which fewer places are taken up for each point of unemployment above usual. */
  jobsPull: number;
  /** % fewer people want to come for each 1% that income falls behind rich countries. */
  incomePull: number;
  /** % fewer people want to come for each 1% more crime. */
  safetyPull: number;
};
type Place = { population: BySex; wealth: number; crime: number; unemployment: number; usualUnemployment: number };

/** Skilled people who want to come this year. A poor or unsafe country has few to choose from. */
export const wantToCome = (s: Place, rivalIncome: number, rules: PullRules) =>
  total(s.population) * WILLING * (s.wealth / rivalIncome) ** rules.incomePull * s.crime ** -rules.safetyPull;

/** Skilled people who arrive when `places` are offered. Employers fill fewer when jobs are scarce, and nobody can fill more than want to come. */
export const skilledArrivals = (places: number, s: Place, rivalIncome: number, rules: PullRules) =>
  Math.min(Math.max(places, 0) * Math.min(Math.exp(-rules.jobsPull * (s.unemployment - s.usualUnemployment)), 1), wantToCome(s, rivalIncome, rules));

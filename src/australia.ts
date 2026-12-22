import { groupOf, loadPanel } from "./birth-rate-panel.ts";
import { learnRule, recentRates } from "./birth-rate.ts";
import { usable } from "./birth-rate-score.ts";
import { calibrate } from "./calibrate.ts";
import { AUSTRALIA_JOBS, BUDGET, DEBT_LEAK, type CountryRules, type CountryState } from "./country.ts";
import { KINDS, learnEconomyRule, pastOf } from "./economy.ts";
import { figure, loadEconomy, type EconomySeries } from "./economy-panel.ts";
import { loadHistory, yearOf } from "./history.ts";

const births = loadPanel();
const economy = loadEconomy();
const learning = Object.keys(births.countries).filter((c) => groupOf(c) === "learning");

/** Real figure for Australia. Throws if missing. */
export function real(name: EconomySeries, year: number): number {
  const value = figure(economy, "AUS", name, year);
  if (value === undefined) throw new Error(`No ${name} for Australia in ${year}. Try: npm run data:economy`);
  return value;
}

/** Rules learned from 1990-2010 only, except jobs, which comes from a study using data to 2015. */
export const australiaRules = (): CountryRules => ({
  population: calibrate(loadHistory("australia"), 1990, 2010),
  birthRate: learnRule(births, usable(births, learning, ["wealth"], 1991, 2010), 1991, 2010, { causes: ["wealth"], momentum: true }),
  growth: learnEconomyRule(economy, learning, 1991, 2010, KINDS.growth, ["recent", "workers"]),
  jobs: AUSTRALIA_JOBS, budget: BUDGET, debtLeak: DEBT_LEAK,
});

/** Australia as it really was in `year`. The budget figures need the IMF download. */
export const australiaIn = (year: number, budget = { balance: real("balance", year), debt: real("debt", year) }): CountryState => ({
  year, population: yearOf(loadHistory("australia"), year).population,
  birthRates: recentRates(births, "AUS", year), personGrowth: pastOf(economy, "AUS", KINDS.growth, year)!,
  growth: real("growth", year), wealth: real("wealth", year), unemployment: real("unemployment", year), ...budget,
});

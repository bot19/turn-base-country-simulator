import { groupOf, loadPanel } from "./birth-rate-panel.ts";
import { learnRule, recentRates } from "./birth-rate.ts";
import { usable } from "./birth-rate-score.ts";
import { calibrate } from "./calibrate.ts";
import { BUDGET, type CountryRules, type CountryState } from "./country.ts";
import { KINDS, learnEconomyRule, pastOf } from "./economy.ts";
import { figure, loadEconomy, type EconomySeries } from "./economy-panel.ts";
import { loadHistory, mean, range, yearOf } from "./history.ts";
import { typical, withSettings, type Settings } from "./versions.ts";

const births = loadPanel();
const economy = loadEconomy();
const learning = Object.keys(births.countries).filter((c) => groupOf(c) === "learning");

/** Real figure for Australia. Throws if missing. */
export function real(name: EconomySeries, year: number): number {
  const value = figure(economy, "AUS", name, year);
  if (value === undefined) throw new Error(`No ${name} for Australia in ${year}. Try: npm run data:economy`);
  return value;
}

/** Learned parts use 1990-2010 only. The uncertain numbers come from `settings`. */
export function australiaRules(settings: Settings = typical): CountryRules {
  learned ??= {
    population: calibrate(loadHistory("australia"), 1990, 2010),
    birthRate: learnRule(births, usable(births, learning, ["wealth"], 1991, 2010), 1991, 2010, { causes: ["wealth"], momentum: true }),
    growth: learnEconomyRule(economy, learning, 1991, 2010, KINDS.growth, ["recent", "workers"]),
    budget: BUDGET, jobs: { perPointOfGrowth: 0, recovery: 0 }, debtLeak: 0, crisisSpending: 0, tax: { damage: 0, recovery: 0 },
    debtCosts: { interestRate: 0, riskPremium: 0, crowding: 0 },
  };
  return withSettings(learned, settings);
}
let learned: CountryRules | undefined;

/** Australia as it really was in `year`. The budget figures need the IMF download. */
export const australiaIn = (year: number, budget = { balance: real("balance", year), debt: real("debt", year), debtBefore: real("debt", year - 1) }): CountryState => ({
  year, population: yearOf(loadHistory("australia"), year).population,
  birthRates: recentRates(births, "AUS", year), personGrowth: pastOf(economy, "AUS", KINDS.growth, year)!,
  growth: real("growth", year), wealth: real("wealth", year), unemployment: real("unemployment", year),
  usualUnemployment: mean(range(year - 4, year).map((y) => real("unemployment", y))), crisisCost: 0, tax: 0, taxChanges: [], ...budget,
});

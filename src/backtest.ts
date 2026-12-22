import { calibrate } from "./calibrate.ts";
import { mean, range, sum, total, yearOf, type ByAge, type BySex, type History } from "./history.ts";
import { stepPopulation } from "./population.ts";

export type Row = { year: number; population: number; births: number; deaths: number; over65: number };
export type Backtest = { actual: Row[]; model: Row[]; frozenRates: Row[]; trend: Row[] };

const over65 = (p: BySex) => (sum(p.female.slice(65)) + sum(p.male.slice(65))) / total(p);

/** Learns from `from`-`to`, then predicts to `end`. Only net migration is fed in from real history. */
export function backtest(
  history: History, from: number, to: number, end: number,
  /** Diagnosis only: swap in real rates to see which assumption causes the error. */
  useReal: { fertility?: boolean; mortality?: boolean } = {},
  /** Births per woman for each predicted year, from the birth-rate system. Default: no change. */
  birthRates?: number[],
): Backtest {
  const rules = calibrate(history, from, to);
  const start = yearOf(history, to).population;
  const years = range(to + 1, end);
  const real = (year: number) => yearOf(history, year);

  const actual = years.map((year) => {
    const r = real(year);
    return { year, population: total(r.population), births: r.births, deaths: r.deaths, over65: over65(r.population) };
  });

  let population = start;
  const model = years.map((year, i) => {
    // The birth-rate system sets the level; the learned age pattern of mothers stays the same.
    const level = birthRates ? birthRates[i] / sum(rules.fertility) : 1;
    const fertility: ByAge = useReal.fertility ? real(year).fertility : rules.fertility.map((r) => r * level);
    const next = stepPopulation(population, {
      fertility, mortality: useReal.mortality ? real(year).mortality : rules.mortalityIn(year),
      netMigration: real(year).netMigration, migrationShare: rules.migrationShare,
    });
    population = next.population;
    return { year, population: total(population), births: next.births, deaths: next.deaths, over65: over65(population) };
  });

  // Rival 1: freeze births and deaths per person at their last 5-year average, same real migration.
  const lastFive = range(to - 4, to).map(real);
  const birthRate = mean(lastFive.map((r) => r.births / total(r.population)));
  const deathRate = mean(lastFive.map((r) => r.deaths / total(r.population)));
  let size = total(start);
  const frozenRates = years.map((year) => {
    const births = size * birthRate, deaths = size * deathRate;
    size += births - deaths + real(year).netMigration;
    return { year, population: size, births, deaths, over65: over65(start) };
  });

  // Rival 2: the total keeps growing at its average pace. Knows nothing about migration.
  const growth = (total(start) / total(real(from).population)) ** (1 / (to - from));
  const trend = years.map((year) => {
    const people = total(start) * growth ** (year - to);
    return { year, population: people, births: people * birthRate, deaths: people * deathRate, over65: over65(start) };
  });
  return { actual, model, frozenRates, trend };
}

/** Average size of the yearly miss, as a share of the real figure. */
export const averageMiss = (guess: Row[], actual: Row[], key: "population" | "births" | "deaths") =>
  mean(guess.map((row, i) => Math.abs(row[key] / actual[i][key] - 1)));

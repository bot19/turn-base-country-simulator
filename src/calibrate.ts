import {
  OLDEST, SEXES, mean, range, sum, total, yearOf,
  type ByAge, type BySex, type History,
} from "./history.ts";
import { ageOneYear } from "./population.ts";

export type PopulationRules = {
  fertility: ByAge;
  mortalityIn: (year: number) => BySex;
  migrationShare: BySex;
};

const averageByAge = (rows: ByAge[]): ByAge =>
  range(0, OLDEST).map((age) => mean(rows.map((row) => row[age])));

/**
 * Learns the population rules using only years from `from` to `to`:
 *  - birth rates stay at the average of the last 5 years
 *  - death rates keep falling at the pace seen across the window, per 10-year age band
 *  - migrants have the same age mix as in the last 5 years
 */
export function calibrate(history: History, from: number, to: number): PopulationRules {
  const record = (year: number) => yearOf(history, year);
  const lastFive = range(to - 4, to);

  const fertility = averageByAge(lastFive.map((y) => record(y).fertility));

  const level = {} as BySex;
  const trend = {} as BySex;
  for (const sex of SEXES) {
    const early = averageByAge(range(from, from + 2).map((y) => record(y).mortality[sex]));
    const late = averageByAge(range(to - 2, to).map((y) => record(y).mortality[sex]));
    const band = (rates: ByAge, age: number) => {
      const start = Math.min(Math.floor(age / 10) * 10, 90);
      return sum(rates.slice(start, start + 10));
    };
    level[sex] = late;
    trend[sex] = range(0, OLDEST).map(
      (age) => Math.log(band(late, age) / band(early, age)) / (to - from - 2),
    );
  }
  // `level` is a 3-year average, so it is centred on the year before `to`.
  const mortalityIn = (year: number): BySex => {
    const at = (sex: "female" | "male") =>
      level[sex].map((rate, age) => rate * Math.exp(trend[sex][age] * (year - (to - 1))));
    return { female: at("female"), male: at("male") };
  };

  // Migrants by age = who is actually here, minus who would be here with no migration.
  const share: BySex = { female: Array(OLDEST + 1).fill(0), male: Array(OLDEST + 1).fill(0) };
  for (const year of lastFive) {
    const actual = record(year).population;
    const stayed = ageOneYear(record(year - 1).population, record(year).mortality).population;
    for (const sex of SEXES)
      for (const age of range(1, OLDEST)) share[sex][age] += actual[sex][age] - stayed[sex][age];
  }
  const all = total(share);
  for (const sex of SEXES) share[sex] = share[sex].map((n) => n / all);

  return { fertility, mortalityIn, migrationShare: share };
}

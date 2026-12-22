import { OLDEST, SEXES, range, sum, type ByAge, type BySex } from "./history.ts";

/** Everything the population system needs from outside itself for one year. */
export type PopulationInputs = {
  fertility: ByAge;
  mortality: BySex;
  netMigration: number;
  /** Share of net migration by sex and age. Sums to 1; single ages can be negative. */
  migrationShare: BySex;
};

export type PopulationResult = { population: BySex; births: number; deaths: number };

/** About 105 boys are born for every 100 girls. */
const GIRL_SHARE = 100 / 205;

/** Turns a death rate (deaths per person-year) into the chance of dying within the year. */
const chanceOfDying = (rate: number) => rate / (1 + rate / 2);

/** Years a newborn would live if today's death rates never changed. Average of girls and boys. */
export function lifeExpectancy(mortality: BySex): number {
  const years = SEXES.map((sex) => {
    let alive = 1, lived = 0;
    for (const age of range(0, OLDEST - 1)) {
      const died = alive * chanceOfDying(mortality[sex][age]);
      lived += alive - died / 2;
      alive -= died;
    }
    return lived + alive / mortality[sex][OLDEST];
  });
  return sum(years) / years.length;
}

/** Ages everyone by one year, removing deaths. Newborns are added separately. */
export function ageOneYear(population: BySex, mortality: BySex) {
  const next: BySex = { female: Array(OLDEST + 1).fill(0), male: Array(OLDEST + 1).fill(0) };
  let deaths = 0;
  for (const sex of SEXES) {
    for (const age of range(0, OLDEST)) {
      const people = population[sex][age];
      // On average people have their birthday halfway through the year, so they spend half of it
      // at each age. Most infant deaths happen in the first weeks and are charged to newborns
      // below, so babies already here on 30 June face the age-1 rate instead.
      const rates = mortality[sex];
      const rate = (rates[Math.max(age, 1)] + rates[Math.min(age + 1, OLDEST)]) / 2;
      const died = people * chanceOfDying(rate);
      deaths += died;
      next[sex][Math.min(age + 1, OLDEST)] += people - died;
    }
  }
  return { population: next, deaths };
}

/** Advances the population one year. Pure: same inputs always give the same result. */
export function stepPopulation(current: BySex, inputs: PopulationInputs): PopulationResult {
  const aged = ageOneYear(current, inputs.mortality);
  const next = aged.population;

  for (const sex of SEXES)
    for (const age of range(0, OLDEST))
      next[sex][age] += inputs.netMigration * inputs.migrationShare[sex][age];

  // Women's numbers change over the year, so use the midpoint of start and end.
  const births = sum(
    inputs.fertility.map((rate, age) => (rate * (current.female[age] + next.female[age])) / 2),
  );
  let deaths = aged.deaths;
  for (const sex of SEXES) {
    const born = births * (sex === "female" ? GIRL_SHARE : 1 - GIRL_SHARE);
    const died = born * chanceOfDying(inputs.mortality[sex][0]);
    next[sex][0] += born - died;
    deaths += died;
  }
  return { population: next, births, deaths };
}

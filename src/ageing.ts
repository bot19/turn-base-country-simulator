import { OLDEST, SEXES, range, sum, total, type BySex } from "./history.ts";

/** What government spends on one person in a year, as a share of GDP per person, for each five years of age.
 * Schools, health, aged care, pensions and other payments. Read off Treasury's chart for 2023-24. */
const SPENDING_BY_AGE = [
  0.07, 0.22, 0.24, 0.22, 0.12, 0.14, 0.15, 0.15, 0.15, 0.14, 0.15, 0.15, 0.16, // up to 60-64
  0.25, 0.27, 0.34, 0.44, 0.57, 0.77, 0.77, // 65-69 up to 95-99
];
const spendingAt = (age: number) => SPENDING_BY_AGE[Math.min(Math.floor(age / 5), SPENDING_BY_AGE.length - 1)];

/** The part of that which is the age pension, for everyone from this age. */
const PENSION = 0.14, PENSION_AGE = 67;

/** What today's mix of ages costs the government, in % of GDP.
 * `pension` is how big the pension is against the start: it shrinks as more people retire on their own savings. */
export const ageSpending = (p: BySex, pension = 1) =>
  (sum(range(0, OLDEST).map((age) =>
    (spendingAt(age) - (age >= PENSION_AGE ? PENSION * (1 - pension) : 0)) * (p.female[age] + p.male[age]))) / total(p)) * 100;

/** What the federal government spends on health, in % of GDP. Treasury, 2025-26. */
const HEALTH = 4;
/** Extra cost of health care, in % of GDP, once care for a person of any given age costs `price` times what it did at the start, against GDP per person. */
export const dearerHealth = (price: number) => HEALTH * (price - 1);

const FIRST_WORKING = 15, LAST_WORKING = 64, YEARS_AHEAD = 10;
const between = (p: BySex, from: number, to: number) => sum(SEXES.map((sex) => sum(p[sex].slice(from, to + 1))));

/** People aged 65 and over for every 100 aged 15 to 64, whether or not they work. */
export const olderPerHundred = (p: BySex) => (between(p, LAST_WORKING + 1, OLDEST) / between(p, FIRST_WORKING, LAST_WORKING)) * 100;

/** The same thing the easy way round: people aged 15 to 64 for each person aged 65 and over. */
export const workingAgePerOlder = (p: BySex) => 100 / olderPerHundred(p);

/**
 * Migrants needed each year to stop the number of working-age people falling over the next ten years.
 * 0 if enough young people are growing up. Everyone who will be of working age by then is already born.
 */
export function migrationNeed(population: BySex, mortality: BySex, migrationShare: BySex): number {
  const later = sum(SEXES.map((sex) => sum(range(FIRST_WORKING - YEARS_AHEAD, LAST_WORKING - YEARS_AHEAD)
    .map((age) => population[sex][age] * Math.exp(-mortality[sex][age + YEARS_AHEAD / 2] * YEARS_AHEAD)))));
  const lost = (between(population, FIRST_WORKING, LAST_WORKING) - later) / YEARS_AHEAD;
  return Math.max(lost / between(migrationShare, FIRST_WORKING, LAST_WORKING), 0);
}

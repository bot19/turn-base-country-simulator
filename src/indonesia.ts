import { ageSpending, migrationNeed } from "./ageing.ts";
import { newGovernment } from "./approval.ts";
import { australiaIn, australiaRules, birthsIn, growthOf, realIn, recentBirths } from "./australia.ts";
import type { CountryRules, CountryState } from "./country.ts";
import { OLDEST, SEXES, loadHistory, mean, range, sum, total, yearOf, type ByAge, type BySex } from "./history.ts";
import { adults } from "./housing.ts";
import { shareOf, usualWaiting } from "./newcomers.ts";
import { lifeExpectancy, stepPopulation } from "./population.ts";
import { settledSpeakingUp } from "./scandal.ts";
import { decentIncomeAt, payFrom, povertyFrom } from "./society.ts";
import { startingSkill } from "./strength.ts";
import { typical, type Settings } from "./versions.ts";

/** People in 2023: 285.7 million in 2025 on UN figures, less two years of growth. */
const PEOPLE = 281_000_000;
/** Births per woman before our own data begins. UN, averages over five years; 1980-84 is read between its neighbours. */
const EARLY_BIRTHS: [from: number, births: number][] = [[1950, 5.49], [1955, 5.67], [1960, 5.62], [1965, 5.57], [1970, 5.3], [1975, 4.73], [1980, 4.1]];
/** Life expectancy. 1950, 1960 and 2023 are from the UN and World Bank; the rest are assumed. */
const LIFE: [year: number, years: number][] = [[1950, 40.2], [1960, 46.7], [1980, 58], [2000, 66], [2023, 71.1]];
/** Women have children about this many years younger than in Australia. Assumed. */
const YOUNGER_MOTHERS = 3;
/** Few settle in Indonesia, and more leave, but both are tiny beside its population. */
export const INDONESIA_MIGRATION = 5_000;
/** Of 100: Transparency International, 2023. */
const STRENGTH = 34;
/** What government spends there against what the model assumes for Australia. Health is all health spending, 2.7% of GDP against 10%. Older people get few pensions. The last is assumed. */
const HEALTH_SPENDING = 2.7, SCHOOL_SPENDING = 3, CARE_FOR_OLD = 0.3;

/** Points added to the shared growth rule. It fell 1.18 a year short of Indonesia's growth in 2001-19. Half is kept, because fast growers usually slow down. */
const CATCHING_UP = 0.6;
/** Indonesian law caps deficits at 3% of GDP, so its governments mend the budget harder. Assumed size. */
const DEFICIT_LAW = 2;

const australia = () => yearOf(loadHistory("australia"), 2023);
const between = (points: [number, number][], year: number) => {
  const after = points.findIndex(([y]) => y >= year);
  if (after <= 0) return points[Math.max(after, 0)][1];
  const [[y0, v0], [y1, v1]] = [points[after - 1], points[after]];
  return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
};

/** Australia's death rates, bent until people live `years` on average. The young gain and lose far more than the old, as in real life. */
export function deathRatesFor(years: number): BySex {
  const { mortality } = australia();
  const bent = (rates: ByAge, by: number): ByAge => {
    let alive = 1;
    const survivors = [1, ...rates.slice(0, OLDEST).map((rate) => (alive *= Math.exp(-rate)))];
    const moved = survivors.map((s) => (s >= 1 ? 1 : 1 / (1 + ((1 - s) / s) * Math.exp(by))));
    return rates.map((rate, age) => (age < OLDEST ? Math.log(moved[age] / moved[age + 1]) : rate * Math.exp(by / 4)));
  };
  const at = (by: number): BySex => ({ female: bent(mortality.female, by), male: bent(mortality.male, by) });
  let low = -3, high = 6;
  for (let i = 0; i < 40; i++) { const middle = (low + high) / 2; if (lifeExpectancy(at(middle)) > years) low = middle; else high = middle; }
  return at((low + high) / 2);
}

/** Share of births at each age of the mother, adding to 1. */
const motherhood = (): ByAge => {
  const { fertility } = australia(), all = sum(fertility);
  return range(0, OLDEST).map((age) => (fertility[age + YOUNGER_MOTHERS] ?? 0) / all);
};

/** No count by single year of age is in this project, so the ages are worked out: start in 1950 as a country that had always had that year's births and deaths, then live through every year since. */
export function indonesiansIn2023(): BySex {
  const ages = motherhood(), nobody = { female: Array(OLDEST + 1).fill(0), male: Array(OLDEST + 1).fill(0) };
  const births = (year: number) => birthsIn("IDN", year) ?? EARLY_BIRTHS.findLast(([from]) => from <= year)?.[1] ?? EARLY_BIRTHS[0][1];
  let people: BySex = { female: Array(OLDEST + 1).fill(1), male: Array(OLDEST + 1).fill(1) };
  const live = (year: number) => {
    const rate = births(year);
    people = stepPopulation(people, { fertility: ages.map((share) => share * rate), mortality: deathRatesFor(between(LIFE, Math.max(year, 1950))), netMigration: 0, migrationShare: nobody }).population;
    const all = total(people);
    people = { female: people.female.map((n) => n / all), male: people.male.map((n) => n / all) };
  };
  const settled = deathRatesFor(LIFE[0][1]);
  for (let i = 0; i < 200; i++) {
    people = stepPopulation(people, { fertility: ages.map((share) => share * EARLY_BIRTHS[0][1]), mortality: settled, netMigration: 0, migrationShare: nobody }).population;
    const all = total(people);
    people = { female: people.female.map((n) => n / all), male: people.male.map((n) => n / all) };
  }
  for (const year of range(1951, 2023)) live(year);
  return { female: people.female.map((n) => n * PEOPLE), male: people.male.map((n) => n * PEOPLE) };
}

let ageMix: BySex | undefined, deathRates: BySex | undefined;
/** Indonesia's rules: the same as Australia's, except births, deaths, and how much a given amount of money buys. */
export function indonesiaRules(settings: Settings = typical, knownTo = 2023): CountryRules {
  const rules = australiaRules(settings, knownTo), { population } = rules, now = (deathRates ??= deathRatesFor(71.1));
  const australianNow = population.mortalityIn(2023);
  // Death rates fall at Australia's pace.
  const mortalityIn = (year: number): BySex => {
    const later = population.mortalityIn(year), at = (sex: (typeof SEXES)[number]) => now[sex].map((rate, age) => (rate * later[sex][age]) / australianNow[sex][age]);
    return { female: at("female"), male: at("male") };
  };
  // 1% of GDP is a much bigger rise where little is spent. The model counts it as a share of Australia's spending, so the gain is scaled up.
  const goesFurther = (theirs: number, ours: number) => Math.log(1 + 1 / theirs) / Math.log(1 + 1 / ours);
  return {
    ...rules, growth: { ...rules.growth, base: rules.growth.base + CATCHING_UP }, repairEffort: rules.repairEffort * DEFICIT_LAW,
    population: { ...population, fertility: motherhood(), mortalityIn },
    ageCost: rules.ageCost * CARE_FOR_OLD, healthPriceRise: rules.healthPriceRise * (HEALTH_SPENDING / 10),
    policies: { ...rules.policies, livesSaved: rules.policies.livesSaved * goesFurther(HEALTH_SPENDING, 10), schoolYears: rules.policies.schoolYears * goesFurther(SCHOOL_SPENDING, 5.5) },
  };
}

/** Indonesia in 2023, with a new government. The budget figures need the IMF download. */
export function indonesiaIn(year = 2023): CountryState {
  if (year !== 2023) throw new RangeError("Indonesia can only start in 2023");
  const real = realIn("IDN"), rules = indonesiaRules(), wealth = real("wealth", year), population = (ageMix ??= indonesiansIn2023()), mortality = rules.population.mortalityIn(year);
  const unemployment = real("unemployment", year), usualUnemployment = mean(range(year - 4, year).map((y) => real("unemployment", y))), personGrowth = growthOf("IDN", year);
  const pay = payFrom(unemployment, usualUnemployment, rules.society), decentIncome = decentIncomeAt(wealth);
  const poverty = povertyFrom({ unemployment, usualUnemployment, wealth, decentIncome, pay, housingCost: 1, welfare: 0, printed: 0 }, rules.society);
  const waiting = usualWaiting(INDONESIA_MIGRATION), usual = { lookingOut: 48, preparation: 35 };
  const base = australiaIn(year, { balance: real("balance", year), debt: real("debt", year), debtBefore: real("debt", year - 1) });
  return {
    ...base, code: "IDN", population, mortality, birthRates: recentBirths("IDN", year), personGrowth, growth: real("growth", year), wealth, unemployment, usualUnemployment, pay, poverty, decentIncome,
    politics: newGovernment({ ...base.politics.usedTo, unemployment, incomeGrowth: personGrowth.at(-1)!, poverty, pay, strength: STRENGTH }, 5),
    strength: STRENGTH, usualStrength: STRENGTH, cleanUpSkill: startingSkill(STRENGTH), buildSkill: startingSkill(STRENGTH), industrySkill: startingSkill(STRENGTH), speakingUp: settledSpeakingUp(STRENGTH),
    ...usual, usual, usualMining: 10, mining: 10, schooling: 8.7, usualSchooling: 8.7, happiness: 5.56,
    usualAgeSpending: ageSpending(population), lifeExpectancy: lifeExpectancy(mortality), migrationNeed: migrationNeed(population, mortality, rules.population.migrationShare),
    waiting, usualWaiting: waiting, refugeesBefore: (waiting.refugees / total(population)) * 100, strain: shareOf(waiting, total(population)),
    homes: adults(population) / 2.6, builderPace: 1.3,
  };
}

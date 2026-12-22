import { OLDEST, range, sum, type BySex } from "./history.ts";

/** Everything Australia spends on education, public and private, in % of GDP. */
export const EDUCATION_SPENDING = 5.5;
/** Ages in school, training or university. */
const FIRST_AGE = 5, LAST_AGE = 21;
const OLDEST_WORKER = 64;

/** Extra learning at each age, counted as years of schooling. Better teaching counts as well as more time in class. */
export type Lessons = number[];
export const NO_LESSONS: Lessons = Array(OLDEST + 1).fill(0);

/**
 * Everyone gets a year older and keeps what they learned. Only those of school or university age gain from this year's budget.
 * New migrants went to school elsewhere, so they bring the average back towards the start.
 * `yearsPerPercent` is what a full education gains from each 1% more spent on it.
 */
export function nextLessons(lessons: Lessons, spending: number, yearsPerPercent: number, population: BySex, migrants: BySex): Lessons {
  const gain = (Math.log(1 + spending / EDUCATION_SPENDING) * 100 * yearsPerPercent) / (LAST_AGE - FIRST_AGE + 1);
  return range(0, OLDEST).map((age) => {
    if (age === 0) return 0;
    const learned = lessons[age - 1] + (age - 1 >= FIRST_AGE && age - 1 <= LAST_AGE ? gain : 0);
    const people = population.female[age] + population.male[age], arrived = migrants.female[age] + migrants.male[age];
    return people > 0 ? learned * (1 - Math.min(Math.max(arrived / people, 0), 1)) : learned;
  });
}

/** Average extra learning among people of working age who have finished their education. */
export function workersLessons(lessons: Lessons, population: BySex): number {
  const ages = range(LAST_AGE + 1, OLDEST_WORKER), people = ages.map((age) => population.female[age] + population.male[age]);
  return sum(ages.map((age, i) => lessons[age] * people[i])) / sum(people);
}

/** Education out of 100: the average adult's years of schooling, where 15 years is 100. The UN's human development index uses the same scale. */
export const educationScore = (schooling: number) => Math.min(Math.max((schooling / 15) * 100, 0), 100);

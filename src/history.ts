import { readFileSync } from "node:fs";

/** Counts by single year of age. Index 0-99 is that age; index 100 is "100 and over". */
export type ByAge = number[];
export type BySex = { female: ByAge; male: ByAge };

/** One year ending 30 June. Population is the count on 30 June. */
export type YearRecord = {
  population: BySex;
  births: number;
  deaths: number;
  netMigration: number;
  /** Births per woman at each age, calendar year. */
  fertility: ByAge;
  /** Deaths per person at each age, calendar year. */
  mortality: BySex;
};

export type History = { country: string; source: string; years: Record<string, YearRecord> };

export const OLDEST = 100;
export const SEXES = ["female", "male"] as const;

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const mean = (xs: number[]) => sum(xs) / xs.length;
export const total = (p: BySex) => sum(p.female) + sum(p.male);
export const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

export function yearOf(history: History, year: number): YearRecord {
  const record = history.years[year];
  if (!record) throw new Error(`No ${history.country} data for ${year}`);
  return record;
}

export function loadHistory(name: string): History {
  return JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
}

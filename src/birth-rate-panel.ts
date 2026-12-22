import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

export type SeriesName =
  | "birthRate" | "wealth" | "infantDeaths" | "cityShare"
  | "womenWorking" | "unemployment" | "womenStudying" | "houseCost";
export type CountrySeries = { name: string; rich: boolean } & Record<SeriesName, (number | null)[]>;
export type Panel = { source: string; firstYear: number; countries: Record<string, CountrySeries> };

export function loadPanel(): Panel {
  return JSON.parse(readFileSync(new URL("../data/birth-rate-panel.json", import.meta.url), "utf8"));
}

/** The simulator's own countries: never learned from, and reported separately. */
export const PRESETS = ["AUS", "SAU", "IDN"];

const bucket = (code: string, parts: number) =>
  createHash("sha256").update(`birth-rate:${code}`).digest().readUInt32BE(0) % parts;

/** Fixed by country code, so the split cannot be redrawn to get a nicer result. */
export const groupOf = (code: string): "preset" | "unseen" | "learning" =>
  PRESETS.includes(code) ? "preset" : bucket(code, 3) === 0 ? "unseen" : "learning";
/** Splits the learning countries into 5 for choosing between rules. */
export const foldOf = (code: string) => Math.floor(bucket(code, 15) / 3);

export function valueOf(panel: Panel, code: string, name: SeriesName, year: number): number {
  const value = panel.countries[code][name][year - panel.firstYear];
  if (value === null || value === undefined) throw new Error(`No ${name} for ${code} in ${year}`);
  return value;
}
export const hasAll = (panel: Panel, code: string, names: SeriesName[], from: number, to: number) =>
  names.every((name) =>
    panel.countries[code][name].slice(from - panel.firstYear, to - panel.firstYear + 1).every((v) => v !== null));

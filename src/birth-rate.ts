import { mean, range } from "./history.ts";
import { valueOf, type Panel, type SeriesName } from "./birth-rate-panel.ts";

/** Something outside the birth rate that can push it up or down. */
export type Cause = Exclude<SeriesName, "birthRate">;
export type RuleShape = { causes: Cause[]; momentum: boolean };
export type BirthRateRule = RuleShape & { intercept: number; weights: number[]; centre: number[]; spread: number[] };

/** Percentages are used as they are; quantities that grow by multiples are logged. */
const scale = (cause: Cause, value: number) =>
  cause === "wealth" || cause === "infantDeaths" || cause === "houseCost" ? Math.log(value) : value;

/** `recent` is the last 6 yearly birth rates, oldest first. */
function features(shape: RuleShape, recent: number[], causes: Partial<Record<Cause, number>>): number[] {
  const now = Math.log(recent.at(-1)!);
  return [
    now,
    ...(shape.momentum ? [(now - Math.log(recent[0])) / (recent.length - 1)] : []),
    ...shape.causes.map((cause) => scale(cause, causes[cause]!)),
  ];
}

export const causesIn = (panel: Panel, code: string, year: number, causes: Cause[]) =>
  Object.fromEntries(causes.map((c) => [c, valueOf(panel, code, c, year)])) as Partial<Record<Cause, number>>;
export const recentRates = (panel: Panel, code: string, year: number) =>
  range(year - 5, year).map((y) => valueOf(panel, code, "birthRate", y));

/** Learns how this year's conditions relate to next year's % change in birth rate (least squares). */
export function learnRule(panel: Panel, codes: string[], from: number, to: number, shape: RuleShape): BirthRateRule {
  const rows: number[][] = [];
  const changes: number[] = [];
  for (const code of codes)
    for (const year of range(from, to - 1)) {
      const recent = recentRates(panel, code, year);
      rows.push(features(shape, recent, causesIn(panel, code, year, shape.causes)));
      changes.push(Math.log(valueOf(panel, code, "birthRate", year + 1) / recent.at(-1)!));
    }
  const columns = rows[0].map((_, i) => rows.map((r) => r[i]));
  const centre = columns.map(mean);
  const spread = columns.map((c, i) => Math.sqrt(mean(c.map((v) => (v - centre[i]) ** 2))) || 1);
  const z = rows.map((r) => r.map((v, i) => (v - centre[i]) / spread[i]));
  const intercept = mean(changes);
  const n = centre.length;
  const left = range(0, n - 1).map((i) => range(0, n - 1).map((j) => mean(z.map((r) => r[i] * r[j]))));
  const right = range(0, n - 1).map((i) => mean(z.map((r, k) => r[i] * (changes[k] - intercept))));
  return { ...shape, intercept, weights: solve(left, right), centre, spread };
}

/** Next year's birth rate (births per woman). */
export function nextBirthRate(rule: BirthRateRule, recent: number[], causes: Partial<Record<Cause, number>>): number {
  const change = features(rule, recent, causes)
    .reduce((t, v, i) => t + rule.weights[i] * ((v - rule.centre[i]) / rule.spread[i]), rule.intercept);
  return recent.at(-1)! * Math.exp(change);
}

/** Predicts year by year from its own earlier predictions. Only the causes come from real history. */
export function predictBirthRates(rule: BirthRateRule, panel: Panel, code: string, start: number, end: number) {
  const rates = recentRates(panel, code, start);
  for (const year of range(start, end - 1))
    rates.push(nextBirthRate(rule, rates.slice(-6), causesIn(panel, code, year, rule.causes)));
  return rates.slice(6);
}

/** Gaussian elimination with row swaps. */
function solve(matrix: number[][], right: number[]): number[] {
  const m = matrix.map((row, i) => [...row, right[i]]);
  const n = m.length;
  for (let c = 0; c < n; c++) {
    const pivot = range(c, n - 1).reduce((a, b) => (Math.abs(m[b][c]) > Math.abs(m[a][c]) ? b : a));
    [m[c], m[pivot]] = [m[pivot], m[c]];
    if (Math.abs(m[c][c]) < 1e-10) throw new Error("Causes overlap completely; the rule cannot be learned");
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const factor = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= factor * m[c][k];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

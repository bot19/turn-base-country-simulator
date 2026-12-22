import { mean, range } from "./history.ts";

/** A learned rule in plain units: result = base + each weight x its input. */
export type LinearRule = { base: number; weights: Record<string, number> };
export type Inputs = Record<string, number>;

export const applyRule = (rule: LinearRule, inputs: Inputs) =>
  Object.entries(rule.weights).reduce((t, [name, weight]) => t + weight * inputs[name], rule.base);

/** Finds the weights that miss the results by the least (ordinary least squares). */
export function learnLinear(rows: Inputs[], results: number[], names: string[]): LinearRule {
  const centre = names.map((n) => mean(rows.map((r) => r[n])));
  const spread = names.map((n, i) => Math.sqrt(mean(rows.map((r) => (r[n] - centre[i]) ** 2))) || 1);
  const z = rows.map((r) => names.map((n, i) => (r[n] - centre[i]) / spread[i]));
  const average = mean(results);
  const left = names.map((_, i) => names.map((_, j) => mean(z.map((r) => r[i] * r[j]))));
  const right = names.map((_, i) => mean(z.map((r, k) => r[i] * (results[k] - average))));
  const weights = (names.length ? solve(left, right) : []).map((w, i) => w / spread[i]);
  return {
    base: average - weights.reduce((t, w, i) => t + w * centre[i], 0),
    weights: Object.fromEntries(names.map((n, i) => [n, weights[i]])),
  };
}

/** Gaussian elimination with row swaps. */
export function solve(matrix: number[][], right: number[]): number[] {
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

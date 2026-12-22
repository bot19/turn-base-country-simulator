import { mean, range, sum } from "./history.ts";
import { figure, type EconomyPanel } from "./economy-panel.ts";
import { KINDS, nextDebt, pastOf, predictEconomy, type RuleKind } from "./economy.ts";
import type { LinearRule } from "./least-squares.ts";

export type Guess = (code: string) => number[] | undefined;

/** Growth is scored on where it leaves GDP per person, because single years are mostly noise. */
const levels = (growth: number[]) => {
  let level = 100;
  return growth.map((g) => (level *= 1 + g / 100));
};

/** Average yearly miss: % of GDP per person for growth, percentage points for the rest. */
export function missOf(panel: EconomyPanel, code: string, name: "personGrowth" | "unemployment" | "balance" | "debt", start: number, guess: number[]) {
  const real = guess.map((_, i) => figure(panel, code, name, start + 1 + i));
  if (name === "personGrowth") {
    if (real.some((v) => v === undefined)) return undefined;
    const actual = levels(real as number[]);
    return mean(levels(guess).map((g, i) => Math.abs(g / actual[i] - 1) * 100));
  }
  const pairs = guess.flatMap((g, i) => (real[i] === undefined || Number.isNaN(g) ? [] : [Math.abs(g - real[i]!)]));
  return pairs.length >= 0.75 * guess.length ? mean(pairs) : undefined;
}

export const fromRule = (rule: LinearRule, kind: RuleKind, panel: EconomyPanel, start: number, end: number): Guess =>
  (code) => predictEconomy(rule, kind, panel, code, start, end);

/** Predicts each year from the real figure the year before, to test the yearly reaction by itself. */
export const yearByYear = (make: (start: number, end: number) => Guess, start: number, end: number): Guess => (code) =>
  range(start + 1, end).map((year) => make(year - 1, year)(code)?.[0] ?? NaN);

const flat = (value: number | undefined, start: number, end: number) =>
  value === undefined ? undefined : range(start + 1, end).map(() => value);

export function growthRivals(panel: EconomyPanel, learning: string[], from: number, start: number, end: number): Record<string, Guess> {
  const all = learning.flatMap((c) => range(from, start).flatMap((y) => figure(panel, c, "personGrowth", y) ?? []));
  return {
    "guess: own last 5 years": (c) => {
      const past = pastOf(panel, c, KINDS.growth, start);
      return past && flat(mean(past), start, end);
    },
    "guess: everyone's average": () => flat(mean(all), start, end),
  };
}
export const frozen = (panel: EconomyPanel, name: "unemployment" | "balance" | "debt", start: number, end: number): Guess =>
  (c) => flat(figure(panel, c, name, start), start, end);

/** Debt from the arithmetic, fed real balances, growth and prices. */
export const debtArithmetic = (panel: EconomyPanel, start: number, end: number, leak = 0): Guess => (code) => {
  let debt = figure(panel, code, "debt", start);
  const out: number[] = [];
  for (const year of range(start + 1, end)) {
    const [balance, growth, prices] = (["balance", "growth", "prices"] as const).map((n) => figure(panel, code, n, year));
    if (debt === undefined || balance === undefined || growth === undefined || prices === undefined) return undefined;
    out.push((debt = nextDebt(debt, balance, growth, prices, leak)));
  }
  return out;
};
export const debtTrend = (panel: EconomyPanel, start: number, end: number): Guess => (c) => {
  const now = figure(panel, c, "debt", start), then = figure(panel, c, "debt", start - 5);
  return now === undefined || then === undefined ? undefined : range(start + 1, end).map((y) => now + ((now - then) / 5) * (y - start));
};
/** Average yearly debt change the arithmetic does not explain (bailouts, currency moves, asset sales). */
export function averageLeak(panel: EconomyPanel, codes: string[], from: number, to: number) {
  const gaps = codes.flatMap((c) => range(from + 1, to).flatMap((y) => {
    const step = debtArithmetic(panel, y - 1, y)(c), real = figure(panel, c, "debt", y);
    return step && real !== undefined && Math.abs(step[0] - real) < 25 ? [real - step[0]] : [];
  }));
  return sum(gaps) / gaps.length;
}

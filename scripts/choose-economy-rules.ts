// Chooses the economy rules. Uses learning countries only, and nothing after 2010.
import { foldOf, groupOf } from "../src/birth-rate-panel.ts";
import { loadEconomy } from "../src/economy-panel.ts";
import { KINDS, learnEconomyRule, type RuleKind } from "../src/economy.ts";
import { averageLeak, debtArithmetic, debtTrend, fromRule, frozen, growthRivals, missOf, yearByYear, type Guess } from "../src/economy-score.ts";
import { mean } from "../src/history.ts";

const panel = loadEconomy();
const learning = Object.keys(panel.countries).filter((c) => groupOf(c) === "learning");
const FROM = 1991, SPLIT = 2000, END = 2010;
const median = (xs: number[]) => xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)];

function report(title: string, name: Parameters<typeof missOf>[2], guesses: Record<string, Guess>) {
  const scores = Object.entries(guesses).map(([label, guess]) =>
    [label, new Map(learning.map((c) => { const g = guess(c); return [c, g && missOf(panel, c, name, SPLIT, g)]; }))] as const);
  const codes = learning.filter((c) => scores.every(([, m]) => m.get(c) !== undefined));
  console.log(`\n${title}: ${codes.length} countries, average miss 2001-2010`);
  console.table(Object.fromEntries(scores.map(([label, m]) => {
    const values = codes.map((c) => m.get(c)!);
    return [label, { mean: mean(values).toFixed(2), median: median(values).toFixed(2) }];
  })));
}
/** Learns without the fold being predicted. */
const rotated = (kind: RuleKind, names: string[]) => {
  const rules = [0, 1, 2, 3, 4].map((fold) =>
    learnEconomyRule(panel, learning.filter((c) => foldOf(c) !== fold), FROM, SPLIT, kind, names));
  return (start: number, end: number): Guess => (code) => fromRule(rules[foldOf(code)], kind, panel, start, end)(code);
};
const options = (kind: RuleKind, sets: string[][]) =>
  Object.fromEntries(sets.map((names) => [names.join(" + ") || "constant", rotated(kind, names)(SPLIT, END)]));
const yearlyOptions = (kind: RuleKind, sets: string[][]) =>
  Object.fromEntries(sets.map((names) => [names.join(" + ") || "constant", yearByYear(rotated(kind, names), SPLIT, END)]));

report("Growth (GDP per person, %)", "personGrowth", {
  ...growthRivals(panel, learning, FROM, SPLIT, END),
  ...options(KINDS.growth, [["recent"], ["recent", "last"], ["recent", "wealth"], ["recent", "investment"], ["recent", "workers"],
    ["recent", "wealth", "investment"], ["recent", "wealth", "investment", "workers"]]),
});
const sets = [[], ["level"], ["growth"], ["surprise"], ["level", "growth"], ["level", "surprise"], ["level", "growth", "growthBefore"], ["level", "surprise", "growthBefore"]];
for (const [title, name, kind] of [["Jobs (unemployment, points)", "unemployment", KINDS.jobs], ["Budget balance (points of GDP)", "balance", KINDS.budget]] as const) {
  const same = (start: number, end: number) => frozen(panel, name, start, end);
  report(`${title}, year by year`, name, { "guess: no change": yearByYear(same, SPLIT, END), ...yearlyOptions(kind, sets) });
  report(`${title}, 10 years on its own`, name, { "guess: frozen": same(SPLIT, END), ...options(kind, sets) });
}
const leak = averageLeak(panel, learning, FROM, SPLIT);
report("Debt (points of GDP)", "debt", {
  "guess: frozen": frozen(panel, "debt", SPLIT, END), "guess: trend": debtTrend(panel, SPLIT, END),
  arithmetic: debtArithmetic(panel, SPLIT, END), [`arithmetic + leak (${leak.toFixed(2)})`]: debtArithmetic(panel, SPLIT, END, leak),
});

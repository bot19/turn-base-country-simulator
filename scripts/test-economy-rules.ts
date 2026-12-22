// The final test described in docs/economy-test.md.
import { groupOf } from "../src/birth-rate-panel.ts";
import { hasBudgetData, loadEconomy } from "../src/economy-panel.ts";
import { KINDS, learnEconomyRule, type RuleKind } from "../src/economy.ts";
import { averageLeak, debtArithmetic, debtTrend, fromRule, frozen, growthRivals, missOf, yearByYear, type Guess } from "../src/economy-score.ts";
import { mean, range } from "../src/history.ts";

if (!hasBudgetData()) throw new Error("Run `npm run data:economy` first to download the IMF budget data");
const panel = loadEconomy();
const FROM = 1991, SPLIT = 2010, END = 2023;
const all = Object.keys(panel.countries);
const learning = all.filter((c) => groupOf(c) === "learning");
const presets = all.filter((c) => groupOf(c) === "preset");

let seed = 1;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

/** The first guess is the chosen rule. Every other one is something it has to beat. */
function report(title: string, name: Parameters<typeof missOf>[2], guesses: Record<string, Guess>) {
  const score = (guess: Guess, c: string) => { const g = guess(c); return g && missOf(panel, c, name, SPLIT, g); };
  const codes = all.filter((c) => groupOf(c) === "unseen" && Object.values(guesses).every((g) => score(g, c) !== undefined));
  const table = Object.entries(guesses).map(([label, guess]) => [label, codes.map((c) => score(guess, c)!)] as const);
  console.log(`\n${title}: ${codes.length} unseen countries, average miss ${SPLIT + 1}-${END}`);
  const [[, own], ...others] = table;
  console.table(Object.fromEntries(table.map(([label, m]) => {
    const row: Record<string, string> = { unseen: mean(m).toFixed(2) };
    if (m !== own) {
      const gains = m.map((v, i) => v - own[i]);
      const draws = range(1, 10_000).map(() => mean(gains.map(() => gains[Math.floor(random() * gains.length)]))).sort((a, b) => a - b);
      row["rule gains"] = mean(gains).toFixed(2);
      row["95% range"] = `${draws[249].toFixed(2)} to ${draws[9749].toFixed(2)}`;
      row.result = draws[249] > 0 ? "beats" : "NOT PROVEN";
      row["better in"] = `${gains.filter((g) => g > 0).length}/${codes.length}`;
    }
    for (const c of presets) row[c] = score(guesses[label], c)?.toFixed(2) ?? "-";
    return [label, row];
  })));
}
function learned(kind: RuleKind, names: string[]) {
  const rule = learnEconomyRule(panel, learning, FROM, SPLIT, kind, names);
  const weights = Object.entries(rule.weights).map(([n, w]) => `${w >= 0 ? "+" : "-"} ${Math.abs(w).toFixed(3)} x ${n}`);
  console.log(`${kind.predicts}${kind.change ? " change" : ""} = ${rule.base.toFixed(3)} ${weights.join(" ")}`);
  return (start: number, end: number) => fromRule(rule, kind, panel, start, end);
}

report("Growth (GDP per person, %)", "personGrowth", {
  "rule: recent + workers": learned(KINDS.growth, ["recent", "workers"])(SPLIT, END),
  ...growthRivals(panel, learning, FROM, SPLIT, END),
});
report("Jobs (unemployment, points), year by year", "unemployment", {
  "rule: growth": yearByYear(learned(KINDS.jobs, ["growth"]), SPLIT, END),
  "guess: no change": yearByYear((s, e) => frozen(panel, "unemployment", s, e), SPLIT, END),
  "without growth": yearByYear(learned(KINDS.jobs, []), SPLIT, END),
});
report("Budget balance (points of GDP), year by year", "balance", {
  "rule: level + growth + growthBefore": yearByYear(learned(KINDS.budget, ["level", "growth", "growthBefore"]), SPLIT, END),
  "guess: no change": yearByYear((s, e) => frozen(panel, "balance", s, e), SPLIT, END),
  "without growth": yearByYear(learned(KINDS.budget, ["level"]), SPLIT, END),
});
const leak = averageLeak(panel, learning, FROM, SPLIT);
console.log(`debt = last debt / (1 + growth and price rises) - balance + ${leak.toFixed(2)}`);
report("Debt (points of GDP)", "debt", {
  "rule: arithmetic + leak": debtArithmetic(panel, SPLIT, END, leak),
  "guess: frozen": frozen(panel, "debt", SPLIT, END), "guess: trend": debtTrend(panel, SPLIT, END),
  "without leak": debtArithmetic(panel, SPLIT, END),
});

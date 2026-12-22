// Compares tax choices in the same futures, across 100 versions of the country.
// Usage: npm run tax -- 7   (any whole number picks different futures)
import { range } from "../src/history.ts";
import { doNothing, play, type Governor, type Turn } from "../src/sandbox.ts";
import { drawSettings, typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const seed = Number(process.argv[2] ?? 1);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");
const YEARS = 50, FIRST = 2023;
const once = (size: number): Governor => (s) => ({ taxChange: s.year === FIRST ? size : 0 });
const plans: Record<string, Governor> = { "cut 1%": once(-1), "no change": doNothing, "raise 1%": once(1), "raise 2%": once(2) };

const usual = play(YEARS, typical, dice(seed)), raised = play(YEARS, typical, dice(seed), once(1));
console.log("Raising tax by 1% of GDP: difference from no change, in one future");
console.table(Object.fromEntries([1, 2, 3, 6, 10, 25, 50].map((n) => {
  const a = usual[n - 1].state, b = raised[n - 1].state, gap = (x: number) => x.toFixed(2);
  return [`year ${n}`, {
    "GDP per person (%)": gap((b.wealth / a.wealth - 1) * 100), "unemployment (points)": gap(b.unemployment - a.unemployment),
    "balance (% GDP)": gap(b.balance - a.balance), "debt (% GDP)": gap(b.debt - a.debt),
  }];
})));

const futures = range(1, 100).map((i) => {
  const settings = drawSettings(dice(seed * 1000 + i));
  return Object.fromEntries(Object.entries(plans).map(([name, g]) => [name, play(YEARS, settings, dice(seed * 1000 + i + 500), g)]));
});
const middle = (values: number[]) => values.sort((a, b) => a - b)[49];
const end = (t: Turn[]) => t.at(-1)!.state;
console.log(`100 versions of the country after ${YEARS} years`);
console.table(Object.fromEntries(Object.keys(plans).map((name) => [name, {
  "debt, middle (% GDP)": middle(futures.map((f) => end(f[name]).debt)).toFixed(0),
  "GDP per person, middle ($000)": middle(futures.map((f) => end(f[name]).wealth / 1000)).toFixed(1),
  "versions with less debt than no change": futures.filter((f) => end(f[name]).debt < end(f["no change"]).debt).length,
  "versions poorer than no change": futures.filter((f) => end(f[name]).wealth < end(f["no change"]).wealth).length,
}])));

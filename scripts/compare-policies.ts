// Compares tax and spending choices, each made once and 1% of GDP unless noted, in the same futures, across 100 versions of the country.
// Usage: npm run policies -- 7   (any whole number picks different futures)
import { range, total } from "../src/history.ts";
import { doNothing, isBroke, play, type Governor, type Turn } from "../src/sandbox.ts";
import { educationScore } from "../src/education.ts";
import { healthScore, type Choices } from "../src/policies.ts";
import { drawSettings, typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const seed = Number(process.argv[2] ?? 1);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");
const YEARS = 50, FIRST = 2023;
const once = (choices: Choices): Governor => (s) => (s.year === FIRST ? choices : {});
const plans: Record<string, Governor> = {
  "no change": doNothing,
  "tax down 1%": once({ tax: -1 }), "tax up 1%": once({ tax: 1 }), "tax up 2%": once({ tax: 2 }),
  "health up, borrowed": once({ health: 1 }), "health up, taxed": once({ health: 1, tax: 1 }), "health cut": once({ health: -1 }),
  "education up, borrowed": once({ education: 1 }), "education up, taxed": once({ education: 1, tax: 1 }), "education cut": once({ education: -1 }),
  "building up, borrowed": once({ building: 1 }), "building up, taxed": once({ building: 1, tax: 1 }), "building cut": once({ building: -1 }),
};

console.log("Compared with no change, in one future: GDP per person (%), then people");
const usual = play(YEARS, typical, dice(seed));
console.table(Object.fromEntries(Object.entries(plans).slice(1).map(([name, g]) => {
  const turns = play(YEARS, typical, dice(seed), g);
  const last = usual.at(-1)!.state, end = turns.at(-1)!.state;
  return [name, { ...Object.fromEntries([1, 2, 6, 10, 25, 50].map((n) => {
    const a = usual[n - 1]?.state, b = turns[n - 1]?.state;
    return [`year ${n}`, a && b ? ((b.wealth / a.wealth - 1) * 100).toFixed(2) : "broke"];
  })), "people alive at the end (000)": end.year === last.year ? ((total(end.population) - total(last.population)) / 1000).toFixed(0) : "broke" }];
})));

const futures = range(1, 100).map((i) => {
  const settings = drawSettings(dice(seed * 1000 + i));
  return Object.fromEntries(Object.entries(plans).map(([name, g]) => [name, play(YEARS, settings, dice(seed * 1000 + i + 500), g)]));
});
const middle = (values: number[]) => values.sort((a, b) => a - b)[49];
const end = (t: Turn[]) => t.at(-1)!.state;
// Going broke counts as the worst income, and its last debt is above the limit.
const income = (t: Turn[]) => (isBroke(end(t)) ? 0 : end(t).wealth);
console.log(`100 versions of the country after ${YEARS} years. The last two columns count versions.`);
console.table(Object.fromEntries(Object.keys(plans).map((name) => [name, {
  "debt, middle (% GDP)": middle(futures.map((f) => end(f[name]).debt)).toFixed(0),
  "life expectancy, middle": middle(futures.map((f) => end(f[name]).lifeExpectancy)).toFixed(1),
  "health /100": healthScore(middle(futures.map((f) => end(f[name]).lifeExpectancy))).toFixed(1),
  "education /100": educationScore(middle(futures.map((f) => end(f[name]).schooling))).toFixed(1),
  "GDP per person, middle ($000)": middle(futures.map((f) => income(f[name]) / 1000)).toFixed(1),
  "went broke": futures.filter((f) => isBroke(end(f[name]))).length,
  "poorer than no change": futures.filter((f) => income(f[name]) < income(f["no change"])).length,
}])));

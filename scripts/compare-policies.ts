// Compares choices, each made in the first year or two and 1% of GDP unless noted, in the same futures, across 100 versions of the country.
// Usage: npm run policies -- 7   (any whole number picks different futures)
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { workingAgePerOlder } from "../src/ageing.ts";
import { range, total } from "../src/history.ts";
import { ordinaryMigration } from "../src/australia.ts";
import { doNothing, isBroke, play, type Governor, type Turn } from "../src/sandbox.ts";
import { educationScore } from "../src/education.ts";
import { happinessScore, happyYears } from "../src/happiness.ts";
import { MIX, byKind, crimeScore } from "../src/newcomers.ts";
import { healthScore, type Choices } from "../src/policies.ts";
import { drawSettings, typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const seed = Number(process.argv[2] ?? 1);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");
const YEARS = 50, FIRST = 2023;
const once = (choices: Choices): Governor => (s) => (s.year === FIRST ? choices : {});
const twice = (choices: Choices): Governor => (s) => (s.year < FIRST + 2 ? choices : {});
/** In the usual mix of skilled, family and refugees. */
const everyone = (thousands: number): Choices => byKind((kind) => thousands * MIX[kind]);
/** Moves total migration towards the number that keeps the workforce steady, in the usual mix. */
const followNeed: Governor = (s) => {
  const wanted = Math.min(Math.max((s.migrationNeed - ordinaryMigration(s.year + 1)) / 1000, -200), 200);
  const step = Math.min(Math.max(wanted - (s.dials.skilled + s.dials.family + s.dials.refugees), -50), 50);
  return everyone(step);
};
const plans: Record<string, Governor> = {
  "no change": doNothing,
  "tax down 1%": once({ tax: -1 }), "tax up 1%": once({ tax: 1 }), "tax up 2%": once({ tax: 2 }),
  "health up, borrowed": once({ health: 1 }), "health up, taxed": once({ health: 1, tax: 1 }), "health cut": once({ health: -1 }),
  "education up, borrowed": once({ education: 1 }), "education up, taxed": once({ education: 1, tax: 1 }), "education cut": once({ education: -1 }),
  "building up, borrowed": once({ building: 1 }), "building up, taxed": once({ building: 1, tax: 1 }), "building cut": once({ building: -1 }),
  "homes up, borrowed": twice({ homes: 0.5 }), "homes up, taxed": twice({ homes: 0.5, tax: 0.5 }),
  "new industries, borrowed": twice({ industry: 0.5 }), "new industries, taxed": twice({ industry: 0.5, tax: 0.5 }), "industry help cut": once({ industry: -0.5 }),
  "migration up 50,000": once(everyone(50)), "migration cut 50,000": once(everyone(-50)),
  "migration set to the need": followNeed,
  "skilled up 20,000": twice({ skilled: 10 }), "skilled up 100,000": twice({ skilled: 50 }), "skilled up 100,000, with taxed homes": twice({ skilled: 50, homes: 0.5, tax: 0.5 }), "skilled up 100,000, with taxed building": twice({ skilled: 50, building: 0.5, tax: 0.5 }), "family up 20,000": twice({ family: 10 }), "refugees up 20,000": twice({ refugees: 10 }),
  "refugees up 20,000, with help": twice({ refugees: 10, support: 10 }), "no refugees": twice({ refugees: -10 }),
};

const versions = (from: number, to: number) => range(from, to).map((i) => {
  const settings = drawSettings(dice(seed * 1000 + i));
  // Only the last year is needed, which keeps the copy between threads small.
  return Object.fromEntries(Object.entries(plans).map(([name, g]) => [name, play(YEARS, settings, dice(seed * 1000 + i + 500), g).slice(-1)]));
});
if (!isMainThread) {
  parentPort!.postMessage(versions(workerData.from, workerData.to));
  process.exit();
}
// The 100 versions do not depend on each other, so four threads share them.
const parts = range(0, 3).map((n) => new Promise<ReturnType<typeof versions>>((done, fail) =>
  new Worker(new URL(import.meta.url), { argv: [String(seed)], workerData: { from: n * 25 + 1, to: (n + 1) * 25 } }).once("message", done).once("error", fail)));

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

const futures = (await Promise.all(parts)).flat();
const middle = (values: number[]) => values.sort((a, b) => a - b)[49];
const end = (t: Turn[]) => t.at(-1)!.state;
// Going broke counts as the worst result for income and happiness.
const unlessBroke = (pick: (s: Turn["state"]) => number) => (t: Turn[]) => (isBroke(end(t)) ? 0 : pick(end(t)));
const income = unlessBroke((s) => s.wealth / 1000), happiness = unlessBroke((s) => happinessScore(s.happiness)), happy = unlessBroke(happyYears);
const crime = (t: Turn[]) => crimeScore(end(t).crime);
const lifeExpectancy = (t: Turn[]) => end(t).lifeExpectancy;
const middleOf = (name: string, pick: (t: Turn[]) => number, digits: number) => middle(futures.map((f) => pick(f[name]))).toFixed(digits);
const worse = (name: string, pick: (t: Turn[]) => number) => futures.filter((f) => pick(f[name]) < pick(f["no change"])).length;
const table = (row: (name: string) => object) => console.table(Object.fromEntries(Object.keys(plans).map((name) => [name, row(name)])));

console.log(`Middle of 100 versions of the country after ${YEARS} years. 0 means it went broke.`);
table((name) => ({
  "debt (% GDP)": middleOf(name, (t) => end(t).debt, 0),
  "life expectancy": middleOf(name, lifeExpectancy, 1),
  "health /100": healthScore(Number(middleOf(name, lifeExpectancy, 3))).toFixed(1),
  "education /100": middleOf(name, (t) => educationScore(end(t).schooling), 1),
  "GDP per person ($000)": middleOf(name, income, 1),
  "working-age people per person over 65": middleOf(name, (t) => workingAgePerOlder(end(t).population), 1),
  "crime /100": middleOf(name, crime, 1),
  "housing cost (start is 100)": middleOf(name, (t) => end(t).housingCost * 100, 0),
  "happiness /100": middleOf(name, happiness, 2),
  "people (m)": middleOf(name, (t) => total(end(t).population) / 1e6, 1),
  "happy years": middleOf(name, happy, 2),
}));
console.log("How many of the 100 versions went broke, or ended worse than with no change");
table((name) => ({
  "went broke": futures.filter((f) => isBroke(end(f[name]))).length,
  poorer: worse(name, income), "more crime (by over 0.1)": futures.filter((f) => crime(f[name]) > crime(f["no change"]) + 0.1).length, "dearer housing": futures.filter((f) => end(f[name]).housingCost > end(f["no change"]).housingCost + 0.001).length, "less happy": worse(name, happiness), "fewer happy years": worse(name, happy),
}));

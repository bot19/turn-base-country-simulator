// Compares choices, each asked for until it gets through and 1% of GDP unless noted, in the same futures, across 100 versions of the country.
// Usage: npm run policies -- 7   (any whole number picks different futures)
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { workingAgePerOlder } from "../src/ageing.ts";
import { mean, range, total } from "../src/history.ts";
import { australiaIn, ordinaryMigration } from "../src/australia.ts";
import { aimFor, doNothing, hasCollapsed, play as playUntilOut, wasForcedOut, wasVotedOut, wentBroke, type Governor, type Turn } from "../src/sandbox.ts";
import { educationScore } from "../src/education.ts";
import { happinessScore, happyYears } from "../src/happiness.ts";
import { MIX, byKind, crimeScore } from "../src/newcomers.ts";
import { healthScore, type Choices } from "../src/policies.ts";
import { deathsAvoided } from "../src/report.ts";
import { drawSettings, typical, type Settings } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const seed = Number(process.argv[2] ?? 1);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");
const YEARS = 50;
/** If the governor is forced out, the country goes on under one who changes nothing, so every plan covers the same years. */
const play = (years: number, settings: Settings, random: () => number, govern?: Governor) => playUntilOut(years, settings, random, govern, undefined, undefined, doNothing);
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
  "tax down 1%": aimFor({ tax: -1 }), "tax up 1%": aimFor({ tax: 1 }), "tax up 2%": aimFor({ tax: 2 }),
  "company tax up 1%": aimFor({ companyTax: 1 }), "company tax up 1%, for health": aimFor({ companyTax: 1, health: 1 }), "company tax down 1%": aimFor({ companyTax: -1 }),
  "tax on fortunes 0.5%": aimFor({ wealthTax: 0.5 }), "tax on fortunes 0.5%, for welfare": aimFor({ wealthTax: 0.5, welfare: 0.5 }),
  "policing up 0.25%, taxed": aimFor({ policing: 0.25, tax: 0.25 }), "policing cut 0.25%": aimFor({ policing: -0.25 }),
  "everything at once": aimFor({ tax: 2, companyTax: 2, health: 1, education: 1, building: 1, homes: 1 }),
  "health up, borrowed": aimFor({ health: 1 }), "health up, taxed": aimFor({ health: 1, tax: 1 }), "health cut": aimFor({ health: -1 }),
  "education up, borrowed": aimFor({ education: 1 }), "education up, taxed": aimFor({ education: 1, tax: 1 }), "education cut": aimFor({ education: -1 }),
  "building up, borrowed": aimFor({ building: 1 }), "building up, taxed": aimFor({ building: 1, tax: 1 }), "building cut": aimFor({ building: -1 }),
  "homes up, borrowed": aimFor({ homes: 1 }), "homes up, taxed": aimFor({ homes: 1, tax: 1 }),
  "welfare up, borrowed": aimFor({ welfare: 1 }), "welfare up, taxed": aimFor({ welfare: 1, tax: 1 }), "welfare cut": aimFor({ welfare: -1 }),
  "fight corruption": aimFor({ integrity: 1 }), "favours for donors": aimFor({ integrity: -1 }), "many favours for donors": aimFor({ integrity: -2 }),
  "new industries, borrowed": aimFor({ industry: 1 }), "new industries, taxed": aimFor({ industry: 1, tax: 1 }), "industry help cut": aimFor({ industry: -0.5 }),
  "migration up 50,000": aimFor(everyone(50)), "migration cut 50,000": aimFor(everyone(-50)),
  "migration set to the need": followNeed,
  "skilled up 20,000": aimFor({ skilled: 20 }), "skilled up 100,000": aimFor({ skilled: 100 }), "skilled up 100,000, with taxed homes": aimFor({ skilled: 100, homes: 1, tax: 1 }), "skilled up 100,000, with taxed building": aimFor({ skilled: 100, building: 1, tax: 1 }), "family up 20,000": aimFor({ family: 20 }), "refugees up 20,000": aimFor({ refugees: 20 }),
  "refugees up 20,000, with help": aimFor({ refugees: 20, support: 20 }), "no refugees": aimFor({ refugees: -20 }),
  "preparation up 0.15%, taxed": aimFor({ preparation: 0.15, tax: 0.15 }),
  "preparation up 0.15%, taxed, and keep pandemics out": aimFor({ preparation: 0.15, tax: 0.15, pandemic: "keepOut" }),
};

const start = australiaIn(2023), statesOf = (turns: Turn[]) => turns.map((t) => t.state);
const summary = (turns: Turn[], unchanged: Turn[]) => ({ end: turns.at(-1)!.state, happyYears: mean(statesOf(turns).map(happyYears)), avoided: deathsAvoided(statesOf(turns), statesOf(unchanged), start).avoided, collapsed: hasCollapsed(turns), out: wasForcedOut(turns), votedOut: wasVotedOut(turns), worst: Math.max(...turns.map((t) => t.state.breakdown)) });
type Summary = ReturnType<typeof summary>;
const versions = (from: number, to: number) => range(from, to).map((i) => {
  const settings = drawSettings(dice(seed * 1000 + i)), run = (g: Governor) => play(YEARS, settings, dice(seed * 1000 + i + 500), g), unchanged = run(doNothing);
  // Only a summary is needed, which keeps the copy between threads small.
  return Object.fromEntries(Object.entries(plans).map(([name, g]) => [name, summary(run(g), unchanged)]));
});
if (!isMainThread) {
  parentPort!.postMessage(versions(workerData.from, workerData.to));
  process.exit();
}
// The 100 versions do not depend on each other, so several threads share them. Two are left free for everything else.
const THREADS = Math.min(Math.max(availableParallelism() - 2, 1), 10), first = (n: number) => Math.round((n * 100) / THREADS) + 1;
const parts = range(0, THREADS - 1).map((n) => new Promise<ReturnType<typeof versions>>((done, fail) =>
  new Worker(new URL(import.meta.url), { argv: [String(seed)], workerData: { from: first(n), to: first(n + 1) - 1 } }).once("message", done).once("error", fail)));

console.log("Compared with no change, in one future: GDP per person (%), then people");
const usual = play(YEARS, typical, dice(seed));
console.table(Object.fromEntries(Object.entries(plans).slice(1).map(([name, g]) => {
  const turns = play(YEARS, typical, dice(seed), g);
  const last = usual.at(-1)!.state, end = turns.at(-1)!.state;
  return [name, { ...Object.fromEntries([1, 2, 6, 10, 25, 50].map((n) => {
    const a = usual[n - 1]?.state, b = turns[n - 1]?.state;
    return [`year ${n}`, a && b ? ((b.wealth / a.wealth - 1) * 100).toFixed(2) : ""];
  })), "people alive at the end (000)": ((total(end.population) - total(last.population)) / 1000).toFixed(0) }];
})));

console.log("Approval among voters out of 100, compared with no change, in the same future");
console.table(Object.fromEntries(Object.entries(plans).slice(1).map(([name, g]) => {
  const turns = play(12, typical, dice(seed), g);
  return [name, { ...Object.fromEntries([1, 2, 3, 5, 10].map((n) => [`year ${n}`, (turns[n - 1].state.politics.approval - usual[n - 1].state.politics.approval).toFixed(1)])),
    "lowest group in year 1": Object.entries(turns[0].state.politics.groups).sort((a, b) => a[1] - b[1]).slice(0, 1).map(([group, value]) => `${group} ${value.toFixed(0)}`)[0] }];
})));

const futures = (await Promise.all(parts)).flat();
const middle = (values: number[]) => values.sort((a, b) => a - b)[49];
const end = (t: Summary) => t.end;
const income = (t: Summary) => t.end.wealth / 1000, happiness = (t: Summary) => happinessScore(t.end.happiness), happy = (t: Summary) => t.happyYears;
const crime = (t: Summary) => crimeScore(end(t).crime);
const lifeExpectancy = (t: Summary) => end(t).lifeExpectancy;
const middleOf = (name: string, pick: (t: Summary) => number, digits: number) => middle(futures.map((f) => pick(f[name]))).toFixed(digits);
const worse = (name: string, pick: (t: Summary) => number) => futures.filter((f) => pick(f[name]) < pick(f["no change"])).length;
const table = (row: (name: string) => object) => console.table(Object.fromEntries(Object.keys(plans).map((name) => [name, row(name)])));

console.log(`Middle of 100 versions of the country after ${YEARS} years. A country that went broke lost half its debt, so look at the last table too. Happy years are the average over all ${YEARS} years, and "worst" is the worst year. The rest are the last year.`);
table((name) => ({
  "debt (% GDP)": middleOf(name, (t) => end(t).debt, 0),
  "life expectancy": middleOf(name, lifeExpectancy, 1),
  "health /100": healthScore(Number(middleOf(name, lifeExpectancy, 3))).toFixed(1),
  "education /100": middleOf(name, (t) => educationScore(end(t).schooling), 1),
  "GDP per person ($000)": middleOf(name, income, 1),
  "working-age people per person over 65": middleOf(name, (t) => workingAgePerOlder(end(t).population), 1),
  "crime /100": middleOf(name, crime, 1),
  "poverty (%)": middleOf(name, (t) => end(t).poverty, 1),
  "wealth gap": middleOf(name, (t) => end(t).wealthGap, 3),
  "state strength /100": middleOf(name, (t) => end(t).strength, 0),
  "worst breakdown /100": middleOf(name, (t) => t.worst, 0),
  "housing cost (start is 100)": middleOf(name, (t) => end(t).housingCost * 100, 0),
  "happiness /100": middleOf(name, happiness, 2),
  "people (m)": middleOf(name, (t) => total(end(t).population) / 1e6, 1),
  "happy years (average of all years)": middleOf(name, happy, 2),
  "happy years against no change (mean of versions)": mean(futures.map((f) => happy(f[name]) - happy(f["no change"]))).toFixed(2),
  "deaths avoided (000, mean of versions)": (mean(futures.map((f) => f[name].avoided)) / 1000).toFixed(1),
}));
console.log("How many of the 100 versions went broke, or ended worse than with no change. Fewer happy years counts the average of all years, not the last");
table((name) => ({
  "went broke": futures.filter((f) => wentBroke(end(f[name]))).length, collapsed: futures.filter((f) => f[name].collapsed).length, "governor forced out": futures.filter((f) => f[name].out).length, "voted out": futures.filter((f) => f[name].votedOut).length,
  "more poverty (by over 0.1)": futures.filter((f) => end(f[name]).poverty > end(f["no change"]).poverty + 0.1).length,
  poorer: worse(name, income), "more crime (by over 0.1)": futures.filter((f) => crime(f[name]) > crime(f["no change"]) + 0.1).length, "dearer housing": futures.filter((f) => end(f[name]).housingCost > end(f["no change"]).housingCost + 0.001).length, "less happy": worse(name, happiness), "fewer happy years (average of all years)": worse(name, happy),
}));

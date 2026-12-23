// Plays 50 years of Australia with random world events, then 100 different versions of the country.
// Usage: npm run sandbox -- 7   (any whole number picks a different future)
import { workingAgePerOlder } from "../src/ageing.ts";
import { happinessScore } from "../src/happiness.ts";
import { range, total } from "../src/history.ts";
import { BROKE, isBroke, play } from "../src/sandbox.ts";
import { crimeScore } from "../src/newcomers.ts";
import { drawSettings, typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const seed = Number(process.argv[2] ?? 1);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");
const YEARS = 50;
const turns = play(YEARS, typical, dice(seed));
console.log(`One future (seed ${seed}): years when something started, and every tenth year`);
console.table(Object.fromEntries(turns.filter((t) => t.state.year % 10 === 0 || t.events.some((e) => e.started === t.state.year)).map(({ state: s, events }) => [s.year, {
  "new events (severity)": events.filter((e) => e.started === s.year).map((e) => `${e.near ? "nearby " : ""}${e.kind} ${e.severity}`).join(", "),
  growth: s.growth.toFixed(1), unemployment: s.unemployment.toFixed(1), balance: s.balance.toFixed(1), debt: s.debt.toFixed(0), "approval /100": s.politics.approval.toFixed(0), "happiness /100": happinessScore(s.happiness).toFixed(1), "crime /100": crimeScore(s.crime).toFixed(1),
  "housing cost (start is 100)": (s.housingCost * 100).toFixed(0),
  "people (m)": (total(s.population) / 1e6).toFixed(1), "working-age people per person over 65": workingAgePerOlder(s.population).toFixed(1),
  "migrants needed (000)": (s.migrationNeed / 1000).toFixed(0), "refugees from wars, unplanned (000)": (s.unplanned / 1000).toFixed(1), "skilled places filled (%)": (s.placesFilled * 100).toFixed(0),
}])));

const versions = range(1, 100).map((i) => { const random = dice(seed * 1000 + i); return play(YEARS, drawSettings(random), random); });
const spread = (pick: (v: (typeof versions)[number]) => number, digits: number) => {
  const sorted = versions.map(pick).sort((a, b) => a - b);
  return { "low (1 in 10)": sorted[9].toFixed(digits), middle: sorted[49].toFixed(digits), "high (1 in 10)": sorted[90].toFixed(digits) };
};
console.log(`100 versions of the country, each with its own future, after ${YEARS} years or when it went broke`);
console.table({
  "people (m)": spread((v) => total(v.at(-1)!.state.population) / 1e6, 1),
  "GDP per person ($000)": spread((v) => v.at(-1)!.state.wealth / 1000, 0),
  "debt (% GDP)": spread((v) => v.at(-1)!.state.debt, 0),
  "worst unemployment (%)": spread((v) => Math.max(...v.map((t) => t.state.unemployment)), 1),
  "lowest approval": spread((v) => Math.min(...v.map((t) => t.state.politics.approval)), 0),
  "years played": spread((v) => v.length, 0),
  "years of recession": spread((v) => v.filter((t) => t.state.growth < 0).length, 0),
});
console.log(`Went broke (debt above ${BROKE}% of GDP): ${versions.filter((v) => isBroke(v.at(-1)!.state)).length} of 100`);

import assert from "node:assert/strict";
import { test } from "node:test";
import { ageSpending, migrationNeed, olderPerHundred } from "../src/ageing.ts";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { SEXES, sum, type BySex } from "../src/history.ts";
import { MIX, byKind } from "../src/newcomers.ts";
import { ageOneYear } from "../src/population.ts";
import { play } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023).population;
/** `change` thousand more migrants a year, in the usual mix. */
const run = (change = 0, settings = typical) =>
  play(43, settings, dice(7), (s) => (s.year === 2023 ? byKind((k) => change * MIX[k]) : {}), start).map((t) => t.state);
const workers = (p: BySex) => sum(SEXES.map((sex) => sum(p[sex].slice(15, 65))));

test("50,000 more or fewer migrants change ageing about as much as Treasury says", () => {
  // 2026 Intergenerational Report, table A4.2, 2065-66: 2.4 fewer older people per 100 workers, or 2.8 more.
  const usual = olderPerHundred(run().at(-1)!.population);
  const fewer = usual - olderPerHundred(run(50).at(-1)!.population), more = olderPerHundred(run(-50).at(-1)!.population) - usual;
  assert.ok(Math.abs(fewer - 2.4) < 0.7, `${fewer}`);
  assert.ok(Math.abs(more - 2.8) < 0.7, `${more}`);
});
test("ageing costs the budget more each decade, near Treasury's 1.5% of GDP after 40 years", () => {
  const costs = run().map((s) => s.ageingCost);
  assert.ok(costs[9] < costs[19] && costs[19] < costs[29] && costs[29] < costs[39]);
  assert.ok(costs[39] > 0.8 && costs[39] < 2.2, `${costs[39]}`);
});
test("ageing costs more if the age pension does not shrink", () => {
  assert.ok(run(0, { ...typical, pensionFade: 0 }).at(-1)!.ageingCost > run().at(-1)!.ageingCost + 0.5);
});
test("an old country costs more to run than one of working age, and so does one full of children", () => {
  const all = (age: number): BySex => ({ female: Array.from({ length: 101 }, (_, a) => (a === age ? 1 : 0)), male: Array(101).fill(0) });
  assert.ok(ageSpending(all(80)) > ageSpending(all(10)) && ageSpending(all(10)) > ageSpending(all(40)));
});
test("bringing in the number needed keeps the number of workers steady", () => {
  let people = run().at(-1)!.population;
  const mortality = rules.mortalityIn(2066), need = migrationNeed(people, mortality, rules.migrationShare), before = workers(people);
  assert.ok(need > 150_000 && need < 350_000, `${need}`);
  for (let i = 0; i < 10; i++) {
    people = ageOneYear(people, mortality).population;
    for (const sex of SEXES) people[sex] = people[sex].map((n, age) => n + need * rules.migrationShare[sex][age]);
  }
  assert.ok(Math.abs(workers(people) / before - 1) < 0.02, `${workers(people) / before}`);
});
test("Australia needs almost no migrants today to keep its number of workers, but many once births have been low for decades", () => {
  assert.ok(start.migrationNeed < 30_000);
  assert.ok(run()[19].migrationNeed > 100_000);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { sum, total } from "../src/history.ts";
import type { Choices } from "../src/policies.ts";
import { ORDINARY } from "../src/sandbox.ts";
import { USUAL_SOURCES, agesOf, type Source } from "../src/source.ts";
import { typical } from "../src/versions.ts";
import { CALM } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023), { migrationShare } = rules.population;
const LONG_WAR: Source = { younger: 8, schooling: 5, war: 1 }, SUDDEN_WAR: Source = { younger: 3, schooling: 13, war: 0 };
/** 20 calm years, taking 20,000 more refugees from the second year, all refugees being from one group. */
const run = (refugees?: Source, choices: Choices = { refugees: 10 }): CountryState[] => {
  const states = [start];
  for (let i = 0; i < 20; i++) states.push(stepCountry(states[i], { ...ORDINARY, shock: CALM, sources: refugees && { refugees } }, rules, i < 2 ? choices : {}));
  return states;
};
const under20 = (younger: number) => { const a = agesOf(migrationShare, younger); return sum(a.female.slice(0, 20)) + sum(a.male.slice(0, 20)); };

test("naming the usual group changes nothing", () => {
  assert.deepEqual(run(USUAL_SOURCES.refugees)[20], run()[20]);
});
test("refugees are younger than other migrants, near the real figure", () => {
  // ABS, 2011: 33% of refugees who had arrived since 2000 were under 20, against 24% of skilled migrants.
  assert.ok(Math.abs(under20(USUAL_SOURCES.refugees.younger) - 0.33) < 0.03, `${under20(3)}`);
  assert.ok(Math.abs(under20(0) - 0.24) < 0.03, `${under20(0)}`);
});
test("a younger group is the same number of people", () => {
  assert.ok(Math.abs(total(agesOf(migrationShare, 8)) - 1) < 1e-9);
  const people = (younger: number) => total(run({ ...USUAL_SOURCES.refugees, younger })[1].population);
  assert.ok(Math.abs(people(8) - people(3)) < 100);
});
test("the same number of refugees costs more after a long war than a sudden one", () => {
  const long = run(LONG_WAR)[20], sudden = run(SUDDEN_WAR)[20];
  assert.ok(long.crime > sudden.crime && long.waiting.refugees > sudden.waiting.refugees);
  assert.ok(long.wealth < sudden.wealth && long.debt > sudden.debt);
  // The group matters, but not more than taking them at all.
  assert.ok(long.crime / sudden.crime < 1.04, `${long.crime / sudden.crime}`);
});
test("each trait does its own job", () => {
  const usual = run()[20], change = (trait: Partial<Source>) => run({ ...USUAL_SOURCES.refugees, ...trait })[20];
  assert.ok(change({ war: 1 }).crime > usual.crime);
  assert.ok(Math.abs(change({ war: 1 }).waiting.refugees / usual.waiting.refugees - 1) < 1e-6); // more crime wears the state down a hair
  assert.ok(change({ schooling: 5 }).waiting.refugees > usual.waiting.refugees);
  assert.ok(change({ schooling: 5 }).wealth < usual.wealth);
  assert.ok(change({ younger: 8 }).crime > usual.crime);
});
test("a new group changes the average slowly, because earlier arrivals are still here", () => {
  const war = run(LONG_WAR).map((s) => s.sources.refugees.war);
  assert.ok(war[1] > 0.5 && war[1] < 0.75 && war[20] > 0.9, `${war[1]}, ${war[20]}`);
});
test("better-schooled skilled migrants raise income", () => {
  const step = (schooling: number) => stepCountry(start, { ...ORDINARY, shock: CALM, sources: { skilled: { ...USUAL_SOURCES.skilled, schooling } } }, rules).wealth;
  assert.ok(step(18) > step(16) && step(16) > step(12));
});

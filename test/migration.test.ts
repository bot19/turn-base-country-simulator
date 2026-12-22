import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, workingAge } from "../src/country.ts";
import { total } from "../src/history.ts";
import { MIX } from "../src/newcomers.ts";
import { ORDINARY, play } from "../src/sandbox.ts";
import { UNTOUCHED } from "../src/policies.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023);
/** Moves 50,000 a year, twice, in the usual mix, so the change is 100,000 from the second year. */
const run = (step: number) => play(50, typical, dice(7), (s) => (s.year < 2025 ? { skilled: step * MIX.skilled, family: step * MIX.family, refugees: step * MIX.refugees } : {}), start).map((t) => t.state);

test("less migration for 20 years means fewer, older and slightly poorer people", () => {
  const usual = run(0)[19], less = run(-50)[19];
  const fewer = (total(usual.population) - total(less.population)) / 1e6;
  assert.ok(fewer > 1.7 && fewer < 2.8, `${fewer}m fewer`);
  assert.ok(workingAge(less.population) < workingAge(usual.population));
  const poorer = 1 - less.wealth / usual.wealth;
  assert.ok(poorer > 0.005 && poorer < 0.04, `${poorer}`);
  assert.ok(less.debt > usual.debt);
});
test("the effect after 50 years is near the Productivity Commission's 3%", () => {
  // Calm years, like theirs, so that bad luck cannot end a run early.
  const calm = (step: number) => {
    let s = start;
    for (let i = 0; i < 50; i++) s = stepCountry(s, { ...ORDINARY, shock: CALM }, rules, i < 2 ? { skilled: step * MIX.skilled, family: step * MIX.family, refugees: step * MIX.refugees } : {});
    return s.wealth;
  };
  for (const step of [-50, 50]) {
    const gap = Math.abs(calm(step) / calm(0) - 1);
    assert.ok(gap > 0.015 && gap < 0.07, `${step}: ${gap}`);
  }
});
test("skilled migration barely moves jobs", () => {
  const [usual, more] = [0, 50].map((skilled) => stepCountry(start, { ...ORDINARY, shock: CALM }, rules, { skilled }));
  assert.ok(Math.abs(usual.unemployment - more.unemployment) < 0.05);
});
test("closed borders stop extra migrants too", () => {
  const closed = { netMigration: 0, prices: 2.5, shock: { ...CALM, migration: 0 } };
  const chosen = { ...start, dials: { ...UNTOUCHED, skilled: 100, refugees: 20 } };
  assert.equal(total(stepCountry(chosen, closed, rules).population), total(stepCountry(start, closed, rules).population));
});
test("a rise in the share of workers lifts income once, without building momentum", () => {
  const next = stepCountry(start, { ...ORDINARY, shock: CALM }, rules);
  const change = workingAge(next.population) - workingAge(start.population);
  const recent = start.personGrowth.reduce((a, b) => a + b) / 5;
  assert.ok(Math.abs(next.personGrowth.at(-1)! - (rules.growth.base + rules.growth.weights.recent * recent)) < 1e-9);
  assert.ok(change !== 0);
});

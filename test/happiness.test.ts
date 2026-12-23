import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry } from "../src/country.ts";
import { happinessScore, happyYears, nextHappiness } from "../src/happiness.ts";
import type { Dials } from "../src/policies.ts";
import { ORDINARY, play } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023);
const end = (choices: Partial<Dials>) => play(50, typical, dice(7), (s) => (s.year === 2023 ? choices : {}), start).at(-1)!.state;

test("richer, longer lives and more jobs each raise happiness by the stated amount", () => {
  const life = { wealth: 50_000, lifeExpectancy: 80, unemployment: 5, incomeDrop: 0, crime: 1, strain: 0, housingCost: 1, works: 0, poverty: 12.5, wealthGap: 0.61, breakdown: 0 };
  const gain = (change: Partial<typeof life>) => nextHappiness(7, life, { ...life, ...change }, rules.happiness) - 7;
  assert.equal(gain({}), 0);
  assert.ok(Math.abs(gain({ wealth: 100_000 }) - 0.229) < 0.001);
  assert.ok(Math.abs(gain({ lifeExpectancy: 81 }) - 0.027) < 1e-9);
  assert.ok(Math.abs(gain({ unemployment: 6 }) + 0.035) < 1e-9);
  assert.ok(Math.abs(gain({ incomeDrop: 1 }) + 0.024) < 1e-9);
  assert.ok(Math.abs(gain({ housingCost: 1.1 }) + 0.0095) < 0.0001);
  assert.ok(Math.abs(gain({ crime: 1.1 }) + 0.0095) < 0.0001);
});
test("a deep recession hurts at once, and most of it heals within ten years", () => {
  const slump = { growth: -8, budget: -8, migration: 1, resources: 0 };
  const years = (first: typeof slump) => {
    const states = [stepCountry(start, { ...ORDINARY, shock: first }, rules)];
    while (states.length < 10) states.push(stepCountry(states.at(-1)!, { ...ORDINARY, shock: CALM }, rules));
    return states;
  };
  const usual = years(CALM), bad = years(slump), lost = bad.map((s, i) => usual[i].happiness - s.happiness);
  assert.ok(lost[0] > 0.2 && lost[0] < 0.5, `first year ${lost[0]}`);
  assert.ok(lost[9] > 0 && lost[9] < lost[0] / 3, `tenth year ${lost[9]}`);
});
test("better health paid for by tax makes people poorer but gives them more happy years", () => {
  const usual = end({}), healthy = end({ health: 1, tax: 1 });
  assert.ok(healthy.wealth < usual.wealth && happyYears(healthy) > happyYears(usual));
});
test("cutting health makes people richer but costs happy years", () => {
  const usual = end({}), cut = end({ health: -1 });
  assert.ok(cut.wealth > usual.wealth && happyYears(cut) < happyYears(usual));
});
test("scores stay within bounds", () => {
  assert.equal(Math.round(happinessScore(start.happiness)), 70);
  assert.equal(happinessScore(11), 100);
  assert.equal(happyYears({ happiness: 7, lifeExpectancy: 80 }), 56);
});

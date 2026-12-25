import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import type { Choices } from "../src/policies.ts";
import { ORDINARY, aimFor } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM } from "../src/world-events.ts";

const start = australiaIn(2023);
const run = (target: Choices, years = 30, settings = typical, from: CountryState = start) => {
  const rules = australiaRules(settings, 2023); let s = from;
  for (let i = 0; i < years; i++) s = stepCountry(s, { ...ORDINARY, shock: CALM }, rules, aimFor(target)(s));
  return s;
};

test("left alone the wealth gap widens slowly, and with no drift it stays put", () => {
  const gap = run({}).wealthGap;
  assert.ok(gap > 0.625 && gap < 0.66, `${gap}`);
  assert.ok(Math.abs(run({}, 30, { ...typical, fortunesGrow: 0 }).wealthGap - 0.61) < 0.01);
});
test("a tax on fortunes narrows the gap, helps the budget and costs a little income", () => {
  const taxed = run({ wealthTax: 1 }), usual = run({});
  assert.ok(taxed.wealthGap < usual.wealthGap - 0.015 && taxed.debt < usual.debt - 10 && taxed.investment < usual.investment);
});
test("the rich mind it far more than anyone else, and it cannot go below none", () => {
  const { groups } = run({ wealthTax: 0.25 }, 1).politics;
  assert.ok(groups.bosses < groups.workers - 15 && groups.bosses < groups.lowIncome - 15);
  assert.throws(() => stepCountry(start, { ...ORDINARY, shock: CALM }, australiaRules(typical, 2023), { wealthTax: -0.1 }), RangeError);
});
test("more policing cuts crime a little, over a few years, and costs money", () => {
  const more = run({ policing: 0.5 }), usual = run({}), less = run({ policing: -0.5 });
  assert.ok(more.crime < usual.crime * 0.97 && more.crime > usual.crime * 0.85 && less.crime > usual.crime * 1.03 && more.debt > usual.debt);
  assert.ok(run({ policing: 0.25 }, 1).crime > run({ policing: 0.25 }, 8).crime / run({}, 8).crime * run({}, 1).crime);
});
test("police do less in a corrupt state, and nothing if that link is off", () => {
  const weak = { ...start, strength: 30, usualStrength: 30 }, effect = (from: CountryState) => 1 - run({ policing: 0.5 }, 10, typical, from).crime / run({}, 10, typical, from).crime;
  assert.ok(effect(weak) < effect(start) * 0.7, `${effect(weak)} ${effect(start)}`);
  assert.ok(Math.abs(run({ policing: 0.5 }, 5, { ...typical, policeHelp: 0 }).crime / run({}, 5, { ...typical, policeHelp: 0 }).crime - 1) < 0.02);
});

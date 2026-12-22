import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { loadHistory, range, total, yearOf, type BySex } from "../src/history.ts";
import { adults, nextHousing, type Housing } from "../src/housing.ts";
import type { Choices } from "../src/policies.ts";
import { ORDINARY } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023);
/** 50 calm years, with the choices made in each of the first two. */
const run = (choices: Choices, from = start) => {
  const states: CountryState[] = [];
  for (let s = from, i = 0; i < 50; i++) states.push(s = stepCountry(s, { ...ORDINARY, shock: CALM }, rules, i < 2 ? choices : {}));
  return states;
};
const usual = run({});
/** % dearer than with no change, after `years`. */
const dearer = (states: CountryState[], years: number) => (states[years - 1].housingCost / usual[years - 1].housingCost - 1) * 100;

test("more migrants make housing dearer for decades, then builders catch up", () => {
  const more = run({ skilled: 50 });
  assert.ok(dearer(more, 10) > 3 && dearer(more, 10) < 12, `${dearer(more, 10)}`);
  assert.ok(dearer(more, 50) < dearer(more, 20) && more[49].homes > usual[49].homes);
});
test("fewer migrants make it cheaper", () => assert.ok(dearer(run({ skilled: -50 }), 10) < -3));
test("public homes make housing cheaper, slowly, and cost money", () => {
  const built = run({ homes: 0.5 });
  assert.ok(dearer(built, 1) > -1 && dearer(built, 10) < -2 && dearer(built, 10) > -10, `${dearer(built, 10)}`);
  assert.ok(built[49].debt > usual[49].debt);
});
test("public homes replace some private ones", () => {
  const extra = run({ homes: 0.5 })[1].homes - usual[1].homes;
  // About 24,000 homes for 0.5% of GDP and 48,000 for 1%, half of which would have been built anyway.
  assert.ok(extra > 30_000 && extra < 42_000, `${extra}`);
});
test("public homes cannot be cut below the start", () => assert.throws(() => stepCountry(start, { ...ORDINARY, shock: CALM }, rules, { homes: -0.5 }), RangeError));
test("dearer housing lowers happiness and nothing else", () => {
  const next = (scarcityPrice: number) => stepCountry(start, { ...ORDINARY, shock: CALM }, { ...rules, housing: { ...rules.housing, scarcityPrice } }, { skilled: 50 });
  const mild = next(1.5), sharp = next(3.6);
  assert.ok(sharp.housingCost > mild.housingCost && sharp.happiness < mild.happiness);
  assert.equal(sharp.wealth, mild.wealth);
});
test("housing never does anything impossible when people leave in large numbers", () => {
  let s = start;
  for (let i = 0; i < 30; i++) {
    const next = stepCountry(s, { ...ORDINARY, netMigration: -300_000, shock: CALM }, rules);
    assert.ok(next.homes >= s.homes * 0.998 - 1 && next.housingCost > 0);
    s = next;
  }
  assert.ok(s.housingCost < 0.8);
});
test("the 2006-2009 migration surge lifts rents, in the direction and rough size the Reserve Bank found", () => {
  const history = loadHistory("australia"), people = (year: number) => yearOf(history, year).population;
  const grown = (p: BySex, by: number): BySex => ({ female: p.female.map((n) => n * by), male: p.male.map((n) => n * by) });
  const at = (follow: boolean) => {
    let s: Housing = { homes: adults(people(2005)) / 2, housingCost: 1, builderPace: 1.5 }, now = people(2005);
    for (const year of range(2006, 2018)) {
      const next = follow ? people(year) : grown(now, 1.015);
      s = nextHousing(s, now, next, total(next), 0, rules.housing);
      now = next;
    }
    return s.housingCost;
  };
  // They found 9%. Ours is lower, partly because our population data shows a smaller surge.
  const gap = (at(true) / at(false) - 1) * 100;
  assert.ok(gap > 2 && gap < 9, `${gap}`);
});

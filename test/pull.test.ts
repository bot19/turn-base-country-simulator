import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { total } from "../src/history.ts";
import { ORDINARY, play, rivalIncome } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023);
const step = (change: Partial<CountryState> = {}, skilled = 50) =>
  stepCountry({ ...start, ...change }, { ...ORDINARY, shock: CALM, rivalIncome: rivalIncome(2024) }, rules, { skilled });
/** How many more people there are because 50,000 more skilled places were offered. */
const came = (change: Partial<CountryState> = {}) => total(step(change).population) - total(step(change, 0).population);

test("rich, safe Australia fills all the skilled places it offers", () => {
  assert.equal(step().placesFilled, 1);
  // A few more than 50,000, because some have babies that year.
  assert.ok(Math.abs(came() - 50_000) < 1_000, `${came()}`);
});
test("a poor country offering the same places gets almost nobody extra", () => {
  // About the income of India.
  const poor = step({ wealth: 9_000 });
  assert.ok(poor.placesFilled < 0.1, `${poor.placesFilled}`);
  assert.ok(came({ wealth: 9_000 }) < 1_000);
});
test("a middle-income country fills more than a poor one and fewer than a rich one", () => {
  const filled = [9_000, 25_000, 60_000].map((wealth) => step({ wealth }).placesFilled);
  assert.ok(filled[0] < filled[1] && filled[1] < filled[2], `${filled}`);
});
test("a jobs slump cuts skilled arrivals, about as much as in Australia's past", () => {
  const filled = step({ unemployment: start.usualUnemployment + 3 }).placesFilled;
  assert.ok(filled > 0.3 && filled < 0.75, `${filled}`);
});
test("crime puts skilled people off", () => {
  const poorer = { wealth: 25_000 };
  assert.ok(step({ ...poorer, crime: 2 }).placesFilled < step(poorer).placesFilled);
});
test("fewer places offered never means more people", () => {
  assert.ok(came({ wealth: 9_000 }) >= 0 && total(step({}, -50).population) < total(step({}, 0).population));
});
test("without a rival income, real migration is used as it is", () => {
  const at = (unemployment: number) => stepCountry({ ...start, unemployment }, { ...ORDINARY, shock: CALM }, rules);
  assert.equal(total(at(4).population), total(at(12).population));
});
test("in an ordinary future Australia keeps filling its places", () => {
  const filled = play(50, typical, dice(7), undefined, start).map((t) => t.state.placesFilled);
  assert.ok(Math.min(...filled) > 0.5 && filled.at(-1)! > 0.9, `${filled}`);
});

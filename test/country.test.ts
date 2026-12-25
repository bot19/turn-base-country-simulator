import assert from "node:assert/strict";
import { test } from "node:test";
import { groupOf } from "../src/birth-rate-panel.ts";
import { LEAK_TO_2010, australiaIn, australiaRules } from "../src/australia.ts";
import { BUDGET, stepCountry, type CountryState } from "../src/country.ts";
import { RANGES, typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";
import { KINDS, USUAL_DEBT, extraInterest, learnEconomyRule, nextRepair } from "../src/economy.ts";
import { figure, hasBudgetData, loadEconomy } from "../src/economy-panel.ts";
import { doNothing, play } from "../src/sandbox.ts";
import { BROKE, YEARS_REFUSED } from "../src/society.ts";
import { averageLeak } from "../src/economy-score.ts";

const rules = australiaRules();
const start = australiaIn(2010, { balance: -4, debt: 20, debtBefore: 17 });
const outside = { netMigration: 180_000, prices: 2.5, shock: CALM };

test("a turn repeats exactly and leaves the old state alone", () => {
  const copy = structuredClone(start);
  assert.deepEqual(stepCountry(start, outside, rules), stepCountry(start, outside, rules));
  assert.deepEqual(start, copy);
});

test("weaker growth means more unemployment, a bigger deficit and more debt", () => {
  const slump = { ...outside, shock: { ...CALM, growth: -5, budget: -5 } };
  const usual = stepCountry(start, outside, rules), bad = stepCountry(start, slump, rules);
  assert.ok(bad.unemployment > usual.unemployment && bad.balance < usual.balance && bad.debt > usual.debt);
});

test("interest is only charged beyond what the budget rule already includes, and dearer debt costs more", () => {
  const costs = { interestRate: 4, riskPremium: 0.025, crowding: 0 };
  assert.equal(extraInterest(USUAL_DEBT, costs), 0);
  assert.ok(extraInterest(20, costs) < 0);
  assert.ok(extraInterest(150, costs) > 2 * extraInterest(100, costs));
});
test("rising debt lowers income but not jobs", () => {
  const rising = stepCountry({ ...start, debtBefore: 0 }, outside, rules), steady = stepCountry({ ...start, debtBefore: 20 }, outside, rules);
  assert.ok(rising.wealth < steady.wealth);
  assert.equal(rising.unemployment, steady.unemployment);
});
test("a country that goes broke stops paying, is forced to cut, and plays on", () => {
  const turns = play(50, typical, dice(7), undefined, { ...start, debt: 240, debtBefore: 235 }, undefined, doNothing);
  const broke = turns.findIndex((t) => t.state.debt > BROKE), [last, next, later] = [0, 1, 2].map((n) => turns[broke + n].state);
  assert.equal(turns.length, 50);
  assert.ok(next.defaults === 1 && next.lockedOut === YEARS_REFUSED && next.debt < last.debt * 0.7);
  assert.ok(next.forcedCuts > 0 && next.growth < 0 && later.poverty > last.poverty + 3 && later.care < last.care);
});
test("50 quiet years stay within believable limits", () => {
  let state = start;
  for (let i = 0; i < 50; i++) state = stepCountry(state, outside, rules);
  assert.equal(state.year, 2060);
  assert.ok(Math.abs(state.unemployment - state.usualUnemployment) < 0.5, `unemployment ${state.unemployment}`);
  assert.ok(state.birthRates.at(-1)! > 0.8 && state.birthRates.at(-1)! < 3, `births per woman ${state.birthRates.at(-1)}`);
  assert.ok(state.balance > -10 && state.balance < 10, `balance ${state.balance}`);
  assert.ok(state.debt > 0 && state.debt < 200, `debt ${state.debt}`);
});

test("stored budget numbers match what the data gives", { skip: !hasBudgetData() && "needs npm run data:budget" }, () => {
  const panel = loadEconomy();
  const learning = Object.keys(panel.countries).filter((c) => groupOf(c) === "learning");
  const rule = learnEconomyRule(panel, learning, 1991, 2010, KINDS.budget, ["level", "growth", "growthBefore"]);
  for (const [n, w] of Object.entries(BUDGET.weights)) assert.ok(Math.abs(rule.weights[n] - w) < 0.001);
  assert.ok(Math.abs(rule.base - BUDGET.base) < 0.001);
  const debts = learning.flatMap((c) => Array.from({ length: 20 }, (_, i) => 1991 + i)
    .filter((y) => figure(panel, c, "balance", y) !== undefined).map((y) => figure(panel, c, "debt", y)).filter((d) => d !== undefined));
  assert.ok(Math.abs(debts.reduce((a, b) => a + b) / debts.length - USUAL_DEBT) < 0.01);
  assert.ok(Math.abs(averageLeak(panel, ["AUS"], 1990, 2010) - LEAK_TO_2010) < 0.01);
  // The range runs from Australia's best decade to its worst.
  for (const [i, from, to] of [[0, 1990, 2000], [1, 1990, 2023], [2, 2010, 2019]] as const)
    assert.ok(Math.abs(averageLeak(panel, ["AUS"], from, to) - RANGES.debtLeak[i]) < 0.01);
});
test("governments raise tax as debt climbs past the usual level, slowly, and hand it back when debt falls", () => {
  const indebted = (repairEffort: number) => { let s: CountryState = { ...start, debt: 120, debtBefore: 118 }; const states = [s]; for (let i = 0; i < 20; i++) states.push(s = stepCountry(s, outside, { ...rules, repairEffort })); return states; };
  const mending = indebted(0.04), careless = indebted(0);
  assert.ok(mending[1].repair === 0.5 && mending[8].repair > 2 && careless[20].repair === 0);
  assert.ok(mending[20].debt < careless[20].debt - 20, `${mending[20].debt} ${careless[20].debt}`);
  assert.ok(mending[1].wealth < careless[1].wealth && mending[1].politics.approval < careless[1].politics.approval, "tax hurts");
  assert.equal(stepCountry(start, outside, rules).repair, 0);
  assert.ok(nextRepair(2, 60, 0.04) === 1.5);
});

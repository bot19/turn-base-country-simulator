import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry } from "../src/country.ts";
import { sum } from "../src/history.ts";
import { TAX_MEMORY, taxGrowth } from "../src/policies.ts";
import { play, type Governor } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2010, { balance: -4, debt: 20, debtBefore: 17 });
const outside = { netMigration: 180_000, prices: 2.5, shock: CALM };
const rules = australiaRules();
const raiseOnce = (size: number): Governor => (s) => ({ taxChange: s.year === 2010 ? size : 0 });
const run = (govern?: Governor) => play(20, typical, dice(7), govern, start);

test("a tax rise slows growth for two years, then part of the loss comes back", () => {
  const yearly = Array.from({ length: TAX_MEMORY + 1 }, (_, age) => taxGrowth([1, ...Array(age).fill(0)], { damage: 1, recovery: 0.5 }));
  assert.deepEqual(yearly, [-0.5, -0.5, 0.125, 0.125, 0.125, 0.125, 0]);
  assert.equal(sum(yearly), -0.5);
});
test("raising tax first costs growth and jobs, but shrinks the deficit and debt", () => {
  const usual = run(), taxed = run(raiseOnce(1));
  assert.ok(taxed[1].state.growth < usual[1].state.growth);
  assert.ok(taxed[1].state.unemployment > usual[1].state.unemployment);
  assert.ok(taxed[1].state.balance > usual[1].state.balance);
  assert.ok(taxed.at(-1)!.state.debt < usual.at(-1)!.state.debt);
});
test("the extra money keeps coming, and saved interest adds to it", () => {
  const usual = run(), taxed = run(raiseOnce(1));
  const gain = taxed.map((t, i) => t.state.balance - usual[i].state.balance);
  assert.ok(gain[1] > 0.7 && gain[1] < 1, `second year ${gain[1]}`);
  assert.ok(gain.at(-1)! > 1 && gain.at(-1)! < 3, `last year ${gain.at(-1)}`);
});
test("a tax cut does the opposite", () => {
  const usual = run(), cut = run(raiseOnce(-1));
  assert.ok(cut[1].state.growth > usual[1].state.growth && cut.at(-1)!.state.debt > usual.at(-1)!.state.debt);
});
test("different choices face the same world events", () => {
  assert.deepEqual(run(raiseOnce(2)).map((t) => t.events), run().map((t) => t.events));
});
test("impossible tax changes are refused", () => {
  for (const taxChange of [3, -3, NaN]) assert.throws(() => stepCountry(start, outside, rules, { taxChange }), RangeError);
  assert.throws(() => stepCountry({ ...start, tax: 9.5 }, outside, rules, { taxChange: 1 }), RangeError);
});

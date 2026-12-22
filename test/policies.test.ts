import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry } from "../src/country.ts";
import { sum, total } from "../src/history.ts";
import { POLICY_MEMORY, UNTOUCHED, pulse, type Dials } from "../src/policies.ts";
import { lifeExpectancy } from "../src/population.ts";
import { play, type Governor } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2010, { balance: -4, debt: 20, debtBefore: 17 });
const outside = { netMigration: 180_000, prices: 2.5, shock: CALM };
const rules = australiaRules();
const once = (choices: Partial<Dials>): Governor => (s) => (s.year === 2010 ? choices : {});
const raiseOnce = (tax: number) => once({ tax });
const run = (govern?: Governor) => play(20, typical, dice(7), govern, start);

test("a tax rise slows growth for two years, then part of the loss comes back", () => {
  const yearly = Array.from({ length: POLICY_MEMORY + 1 }, (_, age) => pulse([1, ...Array(age).fill(0)], -1, 0.5));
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
test("extra spending helps growth and jobs at first, and adds to debt", () => {
  for (const choice of [{ health: 1 }, { education: 1 }, { building: 1 }]) {
    const usual = run(), spent = run(once(choice));
    assert.ok(spent[1].state.wealth > usual[1].state.wealth && spent[1].state.unemployment < usual[1].state.unemployment);
    assert.ok(spent.at(-1)!.state.debt > usual.at(-1)!.state.debt);
  }
});
test("health does not lift income for long, but building keeps paying", () => {
  const usual = run().at(-1)!.state.wealth, after = (c: Partial<Dials>) => run(once(c)).at(-1)!.state.wealth;
  assert.ok(after({ health: 1 }) < usual);
  assert.ok(after({ building: 1 }) > usual * 1.005 && after({ building: 1 }) < usual * 1.03);
});
test("roads wear out: income slides if building is cut", () => {
  const gap = run(once({ building: -1 })).map((t, i) => t.state.works - run()[i].state.works);
  assert.ok(gap[0] === -1 && gap.at(-1)! < -8 && gap.at(-1)! > -17, `${gap.at(-1)}`);
});
test("spending paid for by tax leaves debt almost unchanged", () => {
  const usual = run().at(-1)!.state.debt, paid = run(once({ health: 1, tax: 1 })).at(-1)!.state.debt;
  assert.ok(Math.abs(paid - usual) < 2, `${paid - usual}`);
});
test("impossible choices are refused", () => {
  const refuse = (choices: object, from = start) => assert.throws(() => stepCountry(from, outside, rules, choices), RangeError);
  for (const size of [3, -3, NaN]) for (const name of ["tax", "health", "education", "building"]) refuse({ [name]: size });
  refuse({ tax: 1 }, { ...start, dials: { ...UNTOUCHED, tax: 9.5 } });
  refuse({ taxes: 1 });
  refuse({ migration: 60 });
  refuse({ migration: 50 }, { ...start, dials: { ...UNTOUCHED, migration: 120 } });
});

test("cutting health for 20 years means shorter lives, and the harm builds slowly", () => {
  const usual = run(), cut = run(once({ health: -1 })), more = run(once({ health: 1 }));
  const lost = cut.map((t, i) => usual[i].state.lifeExpectancy - t.state.lifeExpectancy);
  assert.ok(lost[0] > 0 && lost[0] < lost.at(-1)! / 3, `${lost[0]}`);
  assert.ok(lost.at(-1)! > 0.15 && lost.at(-1)! < 0.6, `years of life lost ${lost.at(-1)}`);
  assert.ok(more.at(-1)!.state.lifeExpectancy > usual.at(-1)!.state.lifeExpectancy);
  assert.ok(total(cut.at(-1)!.state.population) < total(usual.at(-1)!.state.population));
});
test("life expectancy starts near the official figure", () => {
  // ABS life tables for 2021-2023: 81.1 for men, 85.1 for women.
  assert.ok(Math.abs(australiaIn(2023, { balance: 0, debt: 0, debtBefore: 0 }).lifeExpectancy - 83.1) < 0.6);
  assert.equal(Math.round(lifeExpectancy({ female: Array(101).fill(0.02), male: Array(101).fill(0.02) })), 50);
});
test("life expectancy carries on smoothly from the last real year", () => {
  const before = australiaIn(2023, { balance: 0, debt: 0, debtBefore: 0 }), after = play(1, typical, dice(7), undefined, before)[0].state;
  assert.ok(Math.abs(after.lifeExpectancy - before.lifeExpectancy) < 0.5, `${before.lifeExpectancy} to ${after.lifeExpectancy}`);
});

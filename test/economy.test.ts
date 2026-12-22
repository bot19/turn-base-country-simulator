import assert from "node:assert/strict";
import { test } from "node:test";
import { groupOf } from "../src/birth-rate-panel.ts";
import { KINDS, learnEconomyRule, nextDebt, nominalGrowth, predictEconomy } from "../src/economy.ts";
import { loadEconomy, type EconomySeries } from "../src/economy-panel.ts";
import { applyRule, learnLinear } from "../src/least-squares.ts";
import { range } from "../src/history.ts";

const panel = loadEconomy();
const learning = Object.keys(panel.countries).filter((c) => groupOf(c) === "learning");
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test("debt arithmetic: growth shrinks debt, deficits add to it", () => {
  near(nominalGrowth(0, 0), 0);
  near(nominalGrowth(10, 10), 21);
  near(nextDebt(60, 0, 0, 0), 60);
  near(nextDebt(60, -3, 0, 0), 63);
  near(nextDebt(121, 0, 10, 10), 100);
});

test("the learner recovers a known rule", () => {
  const rows = range(1, 30).map((i) => ({ a: Math.sin(i), b: (i * 7) % 5 }));
  const rule = learnLinear(rows, rows.map((r) => 2 + 3 * r.a - 0.5 * r.b), ["a", "b"]);
  near(rule.base, 2); near(rule.weights.a, 3); near(rule.weights.b, -0.5);
  near(applyRule(learnLinear(rows, rows.map(() => 4), []), {}), 4);
});

test("learning never peeks past its last year", () => {
  const changed = structuredClone(panel);
  for (const country of Object.values(changed.countries))
    for (const name of Object.keys(country) as EconomySeries[])
      for (const year of range(2011, 2023)) country[name]![year - 1985] = 5;
  for (const [kind, names] of [[KINDS.growth, ["recent", "workers"]], [KINDS.jobs, ["growth"]]] as const)
    assert.deepEqual(learnEconomyRule(changed, learning, 1991, 2010, kind, [...names]), learnEconomyRule(panel, learning, 1991, 2010, kind, [...names]));
});

test("growth predictions use no real growth or wealth after the start year", () => {
  const rule = learnEconomyRule(panel, learning, 1991, 2010, KINDS.growth, ["recent", "workers", "wealth"]);
  const changed = structuredClone(panel);
  for (const name of ["personGrowth", "wealth", "growth"] as const)
    for (const year of range(2011, 2023)) changed.countries.AUS[name]![year - 1985] = 99;
  const predict = (p: typeof panel) => predictEconomy(rule, KINDS.growth, p, "AUS", 2010, 2023);
  assert.equal(predict(panel)!.length, 13);
  assert.deepEqual(predict(changed), predict(panel));
});

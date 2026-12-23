import assert from "node:assert/strict";
import { test } from "node:test";
import { USUAL_MIGRATION, australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry } from "../src/country.ts";
import { total } from "../src/history.ts";
import { MIX, byKind, crimeScore, nextWaiting, usualWaiting } from "../src/newcomers.ts";
import type { Choices } from "../src/policies.ts";
import { ORDINARY, play } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023);
/** The same choice two years running, then 20 years of play in all. */
const run = (choices: Choices = {}, settings = typical) =>
  play(20, settings, dice(7), (s) => (s.year < 2025 ? choices : {}), start).map((t) => t.state);
const none = { skilled: 0, family: 0, refugees: 0 };

test("the numbers without work hold steady when arrivals are usual", () => {
  const steady = usualWaiting(USUAL_MIGRATION), next = nextWaiting(steady, byKind((k) => MIX[k] * USUAL_MIGRATION), 1);
  for (const kind of ["skilled", "family", "refugees"] as const) assert.ok(Math.abs(next[kind] - steady[kind]) < 1e-6);
});
test("refugees find work slowly, near the real figures", () => {
  // ABS: 76% of all adults earn an income. Refugees: 26% within 5 years of arriving, 57% after more than 10.
  const adults = 80, working = (years: number) => {
    let left = { ...none, refugees: 55 };
    for (let i = 0; i < years; i++) left = nextWaiting(left, none, 1);
    return 76 - (left.refugees / adults) * 100;
  };
  assert.ok(Math.abs(working(3) - 26) < 5, `${working(3)}`);
  assert.ok(Math.abs(working(12) - 57) < 5, `${working(12)}`);
});
test("the same number of extra people helps most if skilled, least if refugees", () => {
  const [skilled, family, refugees] = [{ skilled: 10 }, { family: 10 }, { refugees: 10 }].map((c) => run(c)[19]);
  assert.ok(skilled.wealth > family.wealth && family.wealth > refugees.wealth);
  assert.ok(skilled.debt < family.debt && family.debt < refugees.debt);
});
test("doubling refugees raises crime a little, from the year after they arrive", () => {
  const usual = run(), more = run({ refugees: 10 }), rise = more.map((s, i) => s.crime / usual[i].crime - 1);
  assert.ok(rise[0] < 0.0005 && rise[1] > rise[0], `${rise.slice(0, 2)}`);
  assert.ok(rise[19] > 0.005 && rise[19] < 0.04, `${rise[19]}`);
  assert.ok(more[19].happiness < usual[19].happiness);
});
test("skilled migrants barely move crime", () => {
  assert.ok(Math.abs(run({ skilled: 10 })[19].crime / run()[19].crime - 1) < 0.003);
});
test("helping refugees settle shrinks the rise in crime", () => {
  assert.ok(run({ refugees: 10, support: 10 })[19].crime < run({ refugees: 10 })[19].crime);
});
test("when jobs are scarce, more newcomers are left without work", () => {
  const added = (unemployment: number) => {
    const from = { ...start, unemployment }, step = (c: Choices) => stepCountry(from, { ...ORDINARY, shock: CALM }, rules, c);
    return step({ skilled: 50 }).waiting.skilled - step({}).waiting.skilled;
  };
  assert.ok(added(9) > added(start.usualUnemployment) * 2);
});
test("a recession raises crime without any change in migration", () => {
  const slump = stepCountry(start, { ...ORDINARY, shock: { growth: -8, budget: -8, migration: 1, resources: 0 } }, rules);
  assert.ok(slump.crime > 1.01 && slump.crime < 1.15, `${slump.crime}`);
});
test("if refugees have no effect of their own, only their joblessness counts", () => {
  const settings = { ...typical, refugeeCrime: 0 };
  assert.ok(run({ refugees: 10 }, settings)[19].crime / run({}, settings)[19].crime - 1 < 0.01);
});
test("no refugees means none arrive, not fewer than none", () => {
  const s = run({ refugees: -10 })[19];
  assert.ok(s.waiting.refugees >= 0 && total(s.population) > 0);
  assert.equal(crimeScore(1), 50);
});

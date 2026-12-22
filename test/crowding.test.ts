import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { PUBLIC_WORKS, nextCrowding, worksShared } from "../src/crowding.ts";
import { MIX, byKind } from "../src/newcomers.ts";
import type { Choices } from "../src/policies.ts";
import { ORDINARY } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023);
/** 50 calm years, with the choices made in each of the first two. */
const run = (choices: Choices) => {
  const states: CountryState[] = [];
  for (let s = start, i = 0; i < 50; i++) states.push(s = stepCountry(s, { ...ORDINARY, shock: CALM }, rules, i < 2 ? choices : {}));
  return states;
};
const usual = run({}), mix = (thousands: number) => byKind((kind) => thousands * MIX[kind]);

test("1% more people leaves 1% less public works for each", () => assert.equal(worksShared(1), PUBLIC_WORKS / 100));
test("hospitals and schools catch up after a one-off arrival", () => {
  let crowding = nextCrowding(0, 1);
  for (let i = 0; i < 10; i++) crowding = nextCrowding(crowding, 0);
  assert.ok(crowding > 0 && crowding < 0.15, `${crowding}`);
});
test("nothing is crowded if migration never changes", () => assert.ok(usual.every((s) => s.crowding === 0 && s.works === 0)));
test("many more migrants of the usual mix make people richer but less happy", () => {
  const more = run(mix(50));
  for (const i of [9, 19, 49]) assert.ok(more[i].wealth > usual[i].wealth && more[i].happiness < usual[i].happiness, `year ${i + 1}`);
  assert.ok(more[19].works < -1 && more[19].works > -3, `${more[19].works}`);
});
test("crowded hospitals cost weeks of life, not years", () => {
  const lost = usual[19].lifeExpectancy - run(mix(50))[19].lifeExpectancy;
  assert.ok(lost > 0.01 && lost < 0.15, `${lost}`);
});
test("fewer migrants leave more room", () => {
  const fewer = run(mix(-50));
  assert.ok(fewer[9].works > 0 && fewer[9].crowding < 0 && fewer[9].happiness > usual[9].happiness);
});
test("paying for more building with tax makes up for the crowding", () => {
  const plain = run({ skilled: 50 }), built = run({ skilled: 50, building: 0.5, tax: 0.5 });
  assert.ok(plain[9].works < 0 && built[9].works > 0);
  assert.ok(plain[9].happiness < usual[9].happiness && built[9].happiness > usual[9].happiness);
});

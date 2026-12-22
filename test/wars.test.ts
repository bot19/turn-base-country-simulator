import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { range, sum, total } from "../src/history.ts";
import type { Choices } from "../src/policies.ts";
import { ORDINARY } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { warRefugees } from "../src/wars.ts";
import { CALM, dice, rollEvents, type WorldEvent } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023);
const war = (more: Partial<WorldEvent> = {}): WorldEvent => ({ kind: "war", severity: 100, started: 2024, near: false, schooling: 9, ...more });
/** 10 calm years apart from these wars. */
const run = (events: WorldEvent[], choices: Choices = {}, shock = CALM): CountryState[] => {
  const states = [start];
  for (const year of range(2024, 2033))
    states.push(stepCountry(states.at(-1)!, { ...ORDINARY, shock, wars: warRefugees(events, year, typical) }, rules, year < 2026 ? choices : {}));
  return states;
};
const unplanned = (states: CountryState[]) => states.map((s) => s.unplanned);

test("a faraway war sends a trickle, near the busiest real years at most", () => {
  // 17,202 people came by boat in 2012, the most ever, and almost none in most years.
  const peak = (farArrivals: number) => Math.max(...range(2024, 2029).map((y) => warRefugees([war()], y, { ...typical, farArrivals }).people));
  assert.ok(peak(typical.farArrivals) > 2_000 && peak(typical.farArrivals) < 10_000);
  assert.ok(peak(0.008) < 17_202);
});
test("a nearby war sends several times as many", () => {
  const far = sum(unplanned(run([war()]))), near = sum(unplanned(run([war({ near: true })])));
  assert.ok(near / far > 2 && near / far < 6, `${near / far}`);
  assert.ok(near > 30_000 && near < 100_000, `${near}`);
});
test("no war means nothing changes", () => {
  assert.equal(total(run([])[10].population), total(stepCountryOnly()[10].population));
});
const stepCountryOnly = () => { const s = [start]; for (let i = 0; i < 10; i++) s.push(stepCountry(s[i], { ...ORDINARY, shock: CALM }, rules)); return s; };
test("arrivals stop when the war ends, but the effects last longer", () => {
  const calm = run([]), after = run([war({ near: true })]);
  assert.equal(after[7].unplanned, 0);
  assert.ok(after[10].crime > calm[10].crime * 1.002 && after[10].crime < calm[10].crime * 1.06, `${after[10].crime / calm[10].crime}`);
  assert.ok(after[10].wealth < calm[10].wealth && after[10].debt > calm[10].debt);
});
test("people fleeing a badly schooled country cost more", () => {
  const poor = run([war({ near: true, schooling: 5 })])[10], good = run([war({ near: true, schooling: 13 })])[10];
  assert.ok(poor.waiting.refugees > good.waiting.refugees && poor.crime > good.crime);
});
test("a faraway war changes who fills the planned places", () => {
  assert.ok(run([war({ schooling: 5 })])[6].sources.refugees.schooling < 9);
});
test("closed borders stop people fleeing, and planning fewer offsets them", () => {
  assert.equal(sum(unplanned(run([war({ near: true })], {}, { ...CALM, migration: 0 }))), 0);
  assert.ok(run([war({ near: true })], { refugees: -10 })[6].waiting.refugees < run([war({ near: true })])[6].waiting.refugees);
});
test("over 100,000 years wars are as common as intended, and one in ten is nearby", () => {
  const random = dice(1), wars: WorldEvent[] = []; let active: WorldEvent[] = [];
  for (const year of range(1, 100_000)) { active = rollEvents(active, year, random); wars.push(...active.filter((e) => e.kind === "war" && e.started === year)); }
  assert.ok(Math.abs(wars.length / 100_000 - 0.2) < 0.01);
  assert.ok(Math.abs(wars.filter((w) => w.near).length / wars.length - 0.1) < 0.01);
  assert.ok(Math.abs(wars.filter((w) => w.severity >= 100).length / 100_000 - 0.06) < 0.01);
});

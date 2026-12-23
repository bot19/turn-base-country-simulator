import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { mean } from "../src/history.ts";
import type { Choices } from "../src/policies.ts";
import { whatLedHere } from "../src/report.ts";
import { ORDINARY, aimFor, play } from "../src/sandbox.ts";
import { USUAL_STRENGTH, brittleness, gangsFrom, nextStrength, taxLost } from "../src/strength.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023), { strength } = rules;
const run = (target: Choices = {}, from: CountryState = start, years = 20, growth = (_: number) => 0) => {
  const states = [from];
  for (let i = 0; i < years; i++) states.push(stepCountry(states.at(-1)!, { ...ORDINARY, shock: { ...CALM, growth: growth(i) } }, rules, aimFor(target)(states.at(-1)!)));
  return states;
};
const withStrength = (points: number, change: Partial<CountryState> = {}): CountryState => ({ ...start, strength: points, usualStrength: points, ...change });
const usual = run(), fought = run({ integrity: 1 }), favours = run({ integrity: -1 });
const calm = { integrity: 0, damage: 0, forcedCuts: 0, crime: 1 };

test("corruption creeps in slowly by itself, and costs nothing beyond what past growth already includes", () => {
  assert.ok(usual[20].strength < USUAL_STRENGTH - 2 && usual[20].strength > USUAL_STRENGTH - 8, `${usual[20].strength}`);
  const none = stepCountry(start, { ...ORDINARY, shock: CALM }, { ...rules, strength: { ...strength, creep: 0 } });
  assert.ok(Math.abs(usual[1].balance - none.balance) < 1e-9 && taxLost(usual[20], strength) < 0.05);
});
test("fighting corruption strengthens the state and pays off slowly", () => {
  assert.ok(fought[20].strength > USUAL_STRENGTH + 2 && fought[1].balance < usual[1].balance);
  assert.ok(fought[2].wealth < usual[2].wealth * 1.002 && fought[20].wealth > usual[20].wealth * 1.005);
});
test("favours for donors buy popularity now and weaken the state later", () => {
  const approval = (states: CountryState[]) => mean(states.slice(1, 11).map((s) => s.politics.approval));
  assert.ok(approval(favours) > approval(usual) + 1);
  assert.ok(favours[20].strength < usual[20].strength - 10 && favours[20].wealth < usual[20].wealth * 0.99 && favours[20].debt > usual[20].debt);
  const { groups } = favours[1].politics;
  assert.ok(groups.bosses > groups.workers);
});
test("crises wear the state down, and it does not heal by itself", () => {
  for (const worse of [{ damage: 0.5 }, { forcedCuts: 4 }, { crime: 2 }]) assert.ok(nextStrength(60, { ...calm, ...worse }, strength) < nextStrength(60, calm, strength) - 0.2);
  assert.ok(nextStrength(20, calm, strength) < 20 && nextStrength(20, { ...calm, integrity: 2 }, strength) > 20, "but hard work can turn it around, as in Georgia");
  for (const extreme of [0, 1, 99.9, 100]) for (const integrity of [-2, 2]) { const s = nextStrength(extreme, { integrity, damage: 1, forcedCuts: 8, crime: 9 }, strength); assert.ok(s >= 0 && s <= 100); }
});
test("gangs need a weak state, and recruit the poor and jobless", () => {
  const gangs = (points: number, poverty = 12.5, unemployment = 4.5) => gangsFrom({ strength: points, poverty, unemployment }, strength);
  assert.equal(gangs(70, 40, 25), 0);
  assert.ok(gangs(20) > 0 && gangs(20, 25) > gangs(20) && gangs(20, 12.5, 15) > gangs(20) && gangs(0, 100, 100) <= 2 * strength.gangCrime);
});
test("a state in control bends, and brittleness rises fastest once it is weak", () => {
  assert.equal(brittleness(90), brittleness(65));
  assert.ok(brittleness(36) < 1.2 && brittleness(10) > 1.6);
});

const slump = (from: CountryState) => Math.max(...run({}, from, 15, (i) => (i < 6 ? -7 : 0)).map((s) => s.breakdown));
test("a slump the size of Greece's strains Australia, strains a state like Greece's more, and breaks one like Haiti's", () => {
  const [australia, greece, haiti] = [76, 36, 16].map((points) => slump(withStrength(points)));
  assert.ok(australia < 40 && greece > australia + 5 && greece < 85 && haiti > 95, `${[australia, greece, haiti]}`);
});
test("a poor country with a weak state collapses without going broke, and stays down for decades", () => {
  const haiti = run({}, withStrength(20, { poverty: 45, unemployment: 15, usualUnemployment: 15, wealth: start.wealth * 0.6, crime: 1.6, breakdown: 40, breakdownBefore: 40, debt: 40, debtBefore: 40 }), 25);
  assert.ok(Math.max(...haiti.map((s) => s.breakdown)) > 95 && haiti[25].breakdown > 70 && haiti[25].defaults === 0, `${haiti.map((s) => s.breakdown.toFixed(0))}`);
});
test("the report names favours and a failing state", () => {
  const found = whatLedHere(play(40, typical, dice(1), aimFor({ integrity: -2 }))).map((e) => e.what);
  assert.ok(found.some((w) => w.includes("favours for donors, now 2.0 of 2 steps")) && found.some((w) => w.startsWith("the state loses its grip")), found.join("\n"));
});

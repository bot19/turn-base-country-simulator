import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { attempt, chanceOf, rollsAfter } from "../src/chance.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { mean } from "../src/history.ts";
import type { Choices } from "../src/policies.ts";
import { whatLedHere } from "../src/report.ts";
import { ORDINARY, aimFor, doNothing, play } from "../src/sandbox.ts";
import { settledSpeakingUp } from "../src/scandal.ts";
import { USUAL_STRENGTH, brittleness, gangsFrom, nextSkill, nextStrength, startingSkill, taxLost } from "../src/strength.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023), { strength } = rules;
const run = (target: Choices = {}, from: CountryState = start, years = 20, growth = (_: number) => 0) => {
  const states = [from];
  for (let i = 0; i < years; i++) states.push(stepCountry(states.at(-1)!, { ...ORDINARY, shock: { ...CALM, growth: growth(i) } }, rules, aimFor(target)(states.at(-1)!)));
  return states;
};
const withStrength = (points: number, change: Partial<CountryState> = {}): CountryState => ({ ...start, strength: points, usualStrength: points, cleanUpSkill: startingSkill(points), speakingUp: settledSpeakingUp(points), ...change });
const usual = run(), fought = run({ integrity: 1 }), favours = run({ integrity: -1 });
const calm = { integrity: 0, worked: 1, damage: 0, forcedCuts: 0, crime: 1 };

test("corruption creeps in slowly by itself, and costs nothing beyond what past growth already includes", () => {
  assert.ok(usual[20].strength < USUAL_STRENGTH - 2 && usual[20].strength > USUAL_STRENGTH - 8, `${usual[20].strength}`);
  const none = stepCountry(start, { ...ORDINARY, shock: CALM }, { ...rules, strength: { ...strength, creep: 0 } });
  assert.ok(Math.abs(usual[1].balance - none.balance) < 1e-9 && taxLost(usual[20], strength) < 0.05);
});
test("fighting corruption strengthens the state and pays off slowly", () => {
  assert.ok(fought[20].strength > USUAL_STRENGTH + 2 && fought[1].balance < usual[1].balance);
  assert.ok(fought[2].wealth < usual[2].wealth * 1.002 && fought[20].wealth > usual[20].wealth * 1.005);
});
test("favours for donors buy popularity while they stay hidden, and weaken the state later", () => {
  const approval = (states: CountryState[]) => mean(states.slice(1, 11).map((s) => s.politics.approval));
  const hidden = [start];
  for (let i = 0; i < 20; i++) hidden.push(stepCountry(hidden[i], { ...ORDINARY, shock: CALM, rolls: { cleanUp: 99, scandal: 99, forcedOut: 99, jailed: 99, blamed: 99, better: 99, howMuch: 50, advice: 50, building: 50, industry: 50, keepOut: 50 } }, rules, aimFor({ integrity: -1 })(hidden[i])));
  assert.ok(approval(hidden) > approval(usual) + 1);
  assert.ok(hidden[20].strength < usual[20].strength - 10 && hidden[20].wealth < usual[20].wealth * 0.99 && hidden[20].debt > usual[20].debt);
  const { groups } = favours[1].politics;
  assert.ok(groups.bosses > groups.workers);
});
test("crises wear the state down, and it does not heal by itself", () => {
  for (const worse of [{ damage: 0.5 }, { forcedCuts: 4 }, { crime: 2 }]) assert.ok(nextStrength(60, { ...calm, ...worse }, strength) < nextStrength(60, calm, strength) - 0.2);
  assert.ok(nextStrength(20, calm, strength) < 20 && nextStrength(20, { ...calm, integrity: 2 }, strength) > 20, "but hard work can turn it around, as in Georgia");
  for (const extreme of [0, 1, 99.9, 100]) for (const integrity of [-2, 2]) { const s = nextStrength(extreme, { integrity, worked: 1, damage: 1, forcedCuts: 8, crime: 9 }, strength); assert.ok(s >= 0 && s <= 100); }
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
  const plan = aimFor({ integrity: -2 }); // every later governor goes on with it too
  const found = whatLedHere(play(40, typical, dice(1), plan, undefined, undefined, plan)).map((e) => e.what);
  assert.ok(found.some((w) => w.includes("favours for donors, now 2.0 of 2 steps")) && found.some((w) => w.startsWith("the state loses its grip")), found.join("\n"));
});

test("the chance of success weighs experience and corruption equally, and stays between 0 and 100", () => {
  assert.deepEqual([chanceOf(100, 0), chanceOf(0, 100), chanceOf(90, 24), chanceOf(10, 24)], [100, 0, 83, 43]);
  assert.deepEqual([attempt(43, 42), attempt(43, 43), attempt(0, 0), attempt(100, 99), attempt(43)], [1, 0, 0, 1, 0.43]);
});
test("rolls are repeatable, fair, and not tied to the world event they come from", () => {
  assert.deepEqual(rollsAfter(0.123), rollsAfter(0.123));
  const random = dice(3), pairs = Array.from({ length: 20_000 }, () => { const u = random(); return [u, rollsAfter(u).cleanUp]; }), rolls = pairs.map((p) => p[1]);
  assert.ok(rolls.every((r) => Number.isInteger(r) && r >= 0 && r <= 99) && Math.abs(mean(rolls) - 49.5) < 1);
  assert.ok(Math.abs(mean(pairs.map(([u, r]) => (u - 0.5) * (r - 49.5)))) < 0.3, "no link between the two");
});
test("fighting corruption can fail: the money is spent and nothing improves, but people learn", () => {
  const from = { ...start, dials: { ...start.dials, integrity: 1 } };
  const [won, lost] = [0, 99].map((cleanUp) => stepCountry(from, { ...ORDINARY, shock: CALM, rolls: { cleanUp, scandal: 99, forcedOut: 99, jailed: 99, blamed: 99, better: 99, howMuch: 50, advice: 50, building: 50, industry: 50, keepOut: 50 } }, rules));
  assert.ok(won.strength > lost.strength && lost.strength < start.strength && won.cleanUp!.worked === 1 && lost.cleanUp!.worked === 0);
  assert.ok(lost.cleanUpSkill > start.cleanUpSkill && lost.cleanUpSkill === won.cleanUpSkill && Math.abs(lost.balance - won.balance) < 0.1);
  assert.equal(stepCountry(start, { ...ORDINARY, shock: CALM, rolls: { cleanUp: 99, scandal: 99, forcedOut: 99, jailed: 99, blamed: 99, better: 99, howMuch: 50, advice: 50, building: 50, industry: 50, keepOut: 50 } }, rules).cleanUp, undefined);
});
test("corrupt states fail more often, persistence pays off, and favours lose the skill", () => {
  const [australia, haiti] = [76, 16].map((points) => run({ integrity: 1 }, withStrength(points), 20).slice(1).map((s) => s.cleanUp!.chance));
  assert.ok(australia[0] > 60 && australia[0] < 66 && haiti[0] < 20 && haiti[0] > 5 && haiti[19] > haiti[0] + 15 && australia[19] > australia[0] + 8, `${[australia[0], australia[19], haiti[0], haiti[19]]}`);
  assert.ok(nextSkill(50, -1) < 50 && nextSkill(50, 0) === 50);
  for (const skill of [0, 100]) for (const integrity of [-2, 2]) assert.ok(nextSkill(skill, integrity) >= 0 && nextSkill(skill, integrity) <= 100);
});
test("every government meets the same world events, whatever it tries, and the report counts what worked", () => {
  const events = (target: Choices) => play(20, typical, dice(7), aimFor(target)).map((t) => t.events);
  assert.deepEqual(events({ integrity: 1 }), events({}));
  assert.deepEqual(events({}), play(20, typical, dice(7), doNothing).map((t) => t.events));
  const turns = play(20, typical, dice(7), aimFor({ integrity: 1 })), worked = turns.filter((t) => t.state.cleanUp?.worked === 1).length;
  assert.ok(worked > 0 && worked < 20 && whatLedHere(turns).some((e) => e.what.endsWith(`the fight worked in ${worked} of 20 years`)));
});

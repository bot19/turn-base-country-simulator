import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { rollsAfter, type Rolls } from "../src/chance.ts";
import { stepCountry, type CountryRules, type CountryState } from "../src/country.ts";
import { nextIndustries } from "../src/industry.ts";
import { nextWorks, type Choices } from "../src/policies.ts";
import { finishLate, nextJobSkill, splitWorks, tryJob, worth } from "../src/projects.ts";
import { whatLedHere } from "../src/report.ts";
import { ORDINARY, aimFor, play } from "../src/sandbox.ts";
import { startingSkill } from "../src/strength.ts";
import { RANGES, typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023);
const { buildLoss, buildLate } = rules.policies, { industryLoss } = rules.industry;
const rolls = (building: number, industry = building): Rolls => ({ ...rollsAfter(0.5), building, industry });
const near = (a: number, b: number, by = 1e-9) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
/** Calm years aiming for these policies, with average luck unless each year's roll is given. */
const run = (target: Choices, from: CountryState = start, years = 20, roll?: (year: number) => number, by: CountryRules = rules) => {
  const states = [from];
  for (let i = 0; i < years; i++) states.push(stepCountry(states[i], { ...ORDINARY, shock: CALM, rolls: roll && rolls(roll(i)) }, by, aimFor(target)(states[i])));
  return states;
};
const withStrength = (points: number): CountryState => ({ ...start, strength: points, usualStrength: points, buildSkill: startingSkill(points), industrySkill: startingSkill(points) });
const both = { building: 1, industry: 0.5 };

test("average luck in Australia is worth what it was before there were dice, apart from lateness", () => {
  const [, first] = run(both), { ready, late } = splitWorks(first.dials.building, first.buildTry!.worked, buildLoss);
  near(first.buildTry!.chance, 63);
  near(ready + late, first.dials.building);
  near(first.works, ready);
  near(first.lateWorks, late);
  near(first.industries, nextIndustries(0, first.dials.industry, rules.industry));
});
test("a year that works does a little better than average, and one that fails does worse", () => {
  const [won, lost] = [0, 99].map((roll) => run(both, start, 1, () => roll)[1]);
  assert.ok(won.works > won.dials.building && won.works < won.dials.building * 1.15 && won.lateWorks === 0 && lost.works === 0);
  near(lost.lateWorks / won.works, 1 - buildLoss);
  near(lost.industries / won.industries, 1 - industryLoss);
  assert.equal(won.balance, lost.balance, "the money is spent either way");
  assert.equal(won.growth, lost.growth);
});
test("a corrupt state gets less from the same money, and so do poor ministers", () => {
  const poor = { ...start, ministers: 20 }, got = (from: CountryState) => { const [, s] = run(both, { ...from, dials: { ...start.dials, ...both } }, 1); return [s.works + s.lateWorks, s.industries]; };
  const usual = got(start);
  for (const worse of [got(withStrength(16)), got(withStrength(40)), got(poor)]) assert.ok(worse.every((x, i) => x > 0 && x < usual[i] * 0.97), `${worse} against ${usual}`);
});
test("failed works arrive late, not never, and add up to what was left", () => {
  let late = 10, arrived = 0;
  const waits: number[] = [];
  for (let year = 1; year <= 60; year++) { const now = finishLate(late, 0, 0, buildLate); late = now.late; arrived += now.finished; waits.push((year * now.finished) / 10); }
  near(arrived, 10);
  near(waits.reduce((a, b) => a + b), buildLate, 1e-6);
  assert.deepEqual(finishLate(0, 3, 0, buildLate), { finished: 0, late: 3 }, "nothing is finished in the year it failed");
  assert.deepEqual(finishLate(4, 0, 0, 0.5), { finished: 4, late: 0 }, "a short delay is still a year, because a turn is a year");
  // In the country, after one failed year and then no more building.
  const failed = run({ building: 1 }, start, 1, () => 99)[1], after = run({ building: 0 }, failed, 15, () => 99);
  assert.ok(after[1].works > 0 && after[3].works > after[1].works && after[15].lateWorks < 1e-4 && after.slice(1).every((s) => s.buildTry === undefined));
});
test("people learn each job by trying, whether it works or not, and lose nothing by stopping", () => {
  const [won, lost] = [0, 99].map((roll) => run({ building: 1 }, start, 5, () => roll)[5]);
  assert.ok(lost.buildSkill > start.buildSkill && lost.buildSkill === won.buildSkill && lost.industrySkill === start.industrySkill && lost.cleanUpSkill === start.cleanUpSkill);
  assert.equal(nextJobSkill("building", 70, -2), 70);
  assert.equal(nextJobSkill("building", 100, 2), 100);
  assert.equal(nextJobSkill("building", 50, 1), nextJobSkill("industry", 50, 0.5));
  const chances = run(both).slice(1).map((s) => s.buildTry!.chance);
  assert.ok(chances[19] > chances[0] + 8 && chances[19] < 90, `${chances[0]} to ${chances[19]}`);
});
test("at or below today's level nothing is tried, and the roll changes nothing", () => {
  for (const target of [{}, { building: -1, industry: -0.5 }]) {
    const [won, lost] = [0, 99].map((roll) => run(target, start, 10, () => roll));
    assert.deepEqual(won, lost);
    for (const [i, s] of won.entries()) assert.ok(s.buildTry === undefined && s.industryTry === undefined && s.lateWorks === 0 && s.buildSkill === start.buildSkill && (i === 0 || s.works === nextWorks(won[i - 1].works, s.dials.building, s.growth)));
  }
});
test("chance and value stay sensible at the extremes", () => {
  for (const strength of [0, 100]) for (const ministers of [0, 100]) for (const skill of [0, 100]) {
    const { chance, worked } = tryJob("building", 2, skill, { ministers, strength })!;
    assert.ok(chance >= 0 && chance <= 100 && worked >= 0 && worked <= 1);
  }
  for (const loss of [...RANGES.buildLoss, ...RANGES.industryLoss]) for (const worked of [0, 0.5, 1]) {
    const value = worth(worked, loss), { ready, late } = splitWorks(2, worked, loss);
    assert.ok(value >= 0 && value < 1.6 && ready >= 0 && late >= 0);
    near(ready + late, 2 * value);
  }
});
test("the report counts the years that worked", () => {
  const turns = play(20, typical, dice(7), aimFor(both)), found = whatLedHere(turns).map((e) => e.what);
  const count = (pick: (s: CountryState) => number | undefined) => turns.filter((t) => pick(t.state) === 1).length;
  assert.ok(found.some((w) => w.endsWith(`projects worked in ${count((s) => s.buildTry?.worked)} of 20 years`)), found.join("\n"));
  assert.ok(found.some((w) => w.endsWith(`the help worked in ${count((s) => s.industryTry?.worked)} of 20 years`)), found.join("\n"));
});

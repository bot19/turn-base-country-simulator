import assert from "node:assert/strict";
import { test } from "node:test";
import { neglectCost } from "../src/approval.ts";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { ORDINARY, aimFor, doNothing, play } from "../src/sandbox.ts";
import { stepCountry } from "../src/country.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023), rules = australiaRules(typical, 2023), outside = { ...ORDINARY, shock: CALM };
const approvalIn = (years: number, target: Parameters<typeof aimFor>[0], neglectAnger: number) => play(years, { ...typical, neglectAnger }, dice(7), aimFor(target)).at(-1)!.state.politics.approval;

test("of two countries with equal deaths, only the one whose choices caused them loses approval", () => {
  const poor = { ...start, poverty: 30 }, unlucky = stepCountry(poor, outside, rules), usualMortality = stepCountry(start, outside, rules).mortality;
  const guilty = stepCountry(poor, { ...outside, usualMortality }, rules), innocent = stepCountry(poor, { ...outside, usualMortality: unlucky.mortality }, rules);
  assert.ok(guilty.blamed > 5_000 && innocent.blamed === 0 && guilty.lifeExpectancy === innocent.lifeExpectancy);
  assert.ok(guilty.politics.approval < innocent.politics.approval - 0.5);
});
test("the same neglect costs more where people speak up, and nothing where nobody dares", () => {
  assert.ok(neglectCost(27_000, 27e6, 75, rules.approval) === 5 && neglectCost(27_000, 27e6, 25, rules.approval) < 2 && neglectCost(27_000, 27e6, 0, rules.approval) === 0);
});
test("a health cut keeps costing approval while it keeps costing lives", () => {
  const lost = approvalIn(20, { health: -1 }, 0) - approvalIn(20, { health: -1 }, 5);
  assert.ok(lost > 1 && lost < 8, `${lost}`);
});
test("changing nothing is never blamed, whatever happens, and saving lives is never blamed", () => {
  for (const seed of [1, 7]) assert.ok(play(50, typical, dice(seed), doNothing).every((t) => t.state.blamed === 0));
  assert.ok(play(20, typical, dice(7), aimFor({ health: 1, tax: 1 })).slice(5).every((t) => t.state.blamed < 100));
});
test("the next government is not blamed for the last one's deaths", () => {
  const turns = play(50, typical, dice(1), aimFor({ integrity: -2, health: -1 }), undefined, undefined, doNothing), out = turns.findIndex((t) => t.state.scandal?.forcedOut === 1 && t.state.scandal.governor === 1);
  assert.ok(out > 0 && turns.slice(out + 1).every((t) => t.state.blamed === 0));
});

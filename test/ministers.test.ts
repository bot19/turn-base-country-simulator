import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import type { Rolls } from "../src/chance.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { USUAL_MINISTERS, nextMinisters } from "../src/ministers.ts";
import { whatLedHere } from "../src/report.ts";
import { ORDINARY } from "../src/sandbox.ts";
import type { Choices } from "../src/policies.ts";
import { typical } from "../src/versions.ts";
import { CALM } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023);
const rolls = (change: Partial<Rolls>): Rolls => ({ cleanUp: 99, scandal: 99, forcedOut: 99, jailed: 99, blamed: 99, better: 99, howMuch: 50, advice: 50, building: 50, industry: 50, keepOut: 50, vote: 50, election: 0, ...change });
const step = (from: CountryState, luck: Rolls, choices: Choices = {}) => stepCountry(from, { ...ORDINARY, shock: CALM, rolls: luck }, rules, choices);
const every = Array.from({ length: 100 }, (_, i) => i);
const picks = every.flatMap((better) => every.map((howMuch) => nextMinisters(USUAL_MINISTERS, 1, rules.ministers, rolls({ better, howMuch }))));

test("a replacement is usually worse, sometimes better, and by a different amount each time", () => {
  const better = picks.filter((p) => p > USUAL_MINISTERS).length / picks.length;
  assert.ok(better > 0.15 && better < 0.25 && Math.min(...picks) < 30 && Math.max(...picks) > 60 && new Set(picks).size > 100, `${better}`);
  const average = picks.reduce((a, b) => a + b) / picks.length;
  assert.ok(Math.abs(average - nextMinisters(USUAL_MINISTERS, 1, rules.ministers)) < 0.1 && average < 45, "average luck matches the average roll");
});
test("ministers learn the job over several years, and nothing changes if nobody falls", () => {
  assert.equal(nextMinisters(USUAL_MINISTERS, 0, rules.ministers, rolls({})), USUAL_MINISTERS);
  let s = 30;
  for (let i = 0; i < 5; i++) s = nextMinisters(s, 0, rules.ministers);
  assert.ok(s > 38 && s < 45);
  for (const now of [0, 100]) for (const better of [0, 99]) { const next = nextMinisters(now, 1, rules.ministers, rolls({ better, howMuch: 99 })); assert.ok(next >= 0 && next <= 100); }
});
test("only a scandal that brings down a minister changes the team", () => {
  const corrupt = { ...start, dials: { ...start.dials, integrity: -1 } };
  assert.ok(step(corrupt, rolls({ scandal: 0, forcedOut: 0 })).ministers < 45);
  assert.equal(step(corrupt, rolls({ scandal: 0 })).ministers, USUAL_MINISTERS);
});
test("the report says whether the replacement is better or worse, even if the team was still learning", () => {
  const corrupt = { ...start, dials: { ...start.dials, integrity: -1 } }, fall = (from: CountryState, better: number) => ({ state: step(from, rolls({ scandal: 0, forcedOut: 0, better, howMuch: 5 })), events: [] });
  const said = (from: CountryState, better: number) => whatLedHere([fall(from, better)], from).find((e) => e.what.startsWith("a minister"))!.what;
  assert.match(said(corrupt, 0), /replacement is better/);
  assert.match(said({ ...corrupt, ministers: 20 }, 99), /replacement is worse/);
});
test("poor ministers get less done and fail more often", () => {
  const poor = { ...start, ministers: 30 }, big = { tax: 2, health: 1, education: 1 };
  assert.ok(step(poor, rolls({}), big).dials.health < step(start, rolls({}), big).dials.health * 0.7);
  assert.ok(step(poor, rolls({}), { integrity: 1 }).cleanUp!.chance === step(start, rolls({}), { integrity: 1 }).cleanUp!.chance - 10);
});

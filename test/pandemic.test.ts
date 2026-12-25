import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import type { Rolls } from "../src/chance.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { total } from "../src/history.ts";
import { USUAL_LOOKING_OUT, ableShare, followShare, livesLost, nextLookingOut, nextTired, outbreakIn, strictShare, withIllness, type Plan, type Response } from "../src/pandemic.ts";
import { rate, whatLedHere } from "../src/report.ts";
import { ORDINARY, aimFor, doNothing, play, playYear, type Governor } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM, VULNERABILITY, dice, shockOn, type WorldEvent } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023), { pandemic } = rules;
const covid: WorldEvent[] = [{ kind: "pandemic", severity: 100, started: 2024 }];
/** Average luck, with a COVID-sized pandemic in the first two years. */
const run = (response: Response, from: CountryState = start, years = 5, events = covid) => {
  const states: CountryState[] = [];
  for (let s = from; states.length < years; states.push(s)) s = playYear(s, events, typical, rules, { pandemic: response });
  return states;
};
const rolls = (advice: number): Rolls => ({ cleanUp: 99, scandal: 99, forcedOut: 99, jailed: 99, blamed: 99, better: 99, howMuch: 50, advice });
const near = (a: number, b: number, by = 1e-9) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
const advised = run("advise"), strict = run("strict"), calm = run("advise", start, 5, []);

test("with nothing saved, Australia loses about the world average: 120 in 100,000 people a year", () => {
  const usual = rules.population.mortalityIn(2024), toll = livesLost(start.population, usual, withIllness(usual, 1, 0, pandemic));
  near((toll / total(start.population)) * 100_000, 120, 10);
});
test("illness lasts two years, follows severity, and does not depend on how exposed the economy is", () => {
  const illness = (year: number, severity = 100, country = VULNERABILITY.AUS) => shockOn(country, [{ kind: "pandemic", severity, started: 2024 }], year, 1.4).illness;
  assert.deepEqual([2024, 2025, 2026, 2027].map((y) => illness(y)), [1, 1, 0, 0]);
  assert.ok(illness(2024, 50) === 0.5 && illness(2024, 100, VULNERABILITY.IDN) === 1);
  assert.equal(shockOn(VULNERABILITY.AUS, [{ kind: "war", severity: 100, started: 2024 }], 2024).illness, 0);
});
test("a trusted government that advises loses fewer people than a distrusted one", () => {
  const lost = (approval: number, strength: number) => run("advise", { ...start, strength, politics: { ...start.politics, approval } })[0].pandemic!.lost;
  assert.ok(lost(70, 85) < lost(20, 50) * 0.8, `${lost(70, 85)} ${lost(20, 50)}`);
  assert.ok(run("advise", { ...start, lookingOut: 80 })[0].pandemic!.lost < advised[0].pandemic!.lost, "and so does a country where people look out for each other");
});
test("good advice that nobody can afford to follow saves few, and strict rules do not fix that", () => {
  const cannot = { ...pandemic, cannotStay: 1 }, trusted = { ...start, politics: { ...start.politics, approval: 90 }, lookingOut: 90 };
  const saved = (poverty: number, response: Response) => outbreakIn(1, response, { ...trusted, poverty }, cannot, rolls(0))!.saved;
  assert.ok(saved(5, "advise") > 0.7 && saved(90, "advise") < 0.1 && saved(90, "strict") < 0.1);
  assert.ok(ableShare(0, pandemic) === 0.94 && ableShare(50, pandemic) < 0.94);
});
test("if 60 in 100 would follow advice, strict rules get 80, then 70 the next year, and all 80 again ten years later", () => {
  near(strictShare(0.6, 0, pandemic), 0.8);
  let tired = nextTired(0, true, pandemic);
  near(strictShare(0.6, tired, pandemic), 0.7);
  for (let i = 0; i < 5; i++) tired = nextTired(tired, false, pandemic);
  near(strictShare(0.6, tired, pandemic), 0.75);
  for (let i = 0; i < 6; i++) tired = nextTired(tired, false, pandemic);
  near(strictShare(0.6, tired, pandemic), 0.8);
});
test("strict rules save more lives than advice, but less the second time", () => {
  assert.ok(strict[0].pandemic!.lost < advised[0].pandemic!.lost && strict[1].pandemic!.saved < strict[0].pandemic!.saved - 0.03);
  const extra = (i: number) => strict[i].pandemic!.follow - followShare({ ...(i ? strict[0] : start), approval: (i ? strict[0] : start).politics.approval }, pandemic);
  assert.ok(extra(1) < extra(0) * 0.7);
});
test("nobody under 15 dies of it, and deaths return to normal afterwards", () => {
  const usual = rules.population.mortalityIn(2024), ill = withIllness(usual, 2, 0, pandemic);
  assert.deepEqual(ill.female.slice(0, 15), usual.female.slice(0, 15));
  assert.ok(ill.female[15] > usual.female[15] && ill.male[80] > usual.male[80]);
  assert.ok(advised[0].lifeExpectancy < calm[0].lifeExpectancy - 0.5 && advised[1].pandemic && !advised[2].pandemic);
  near(advised[2].lifeExpectancy, calm[2].lifeExpectancy, 0.05);
});
test("the illness does not count as worse health care, and barely moves happiness by itself", () => {
  const ill = { ...ORDINARY, shock: { ...CALM, illness: 1 } }, sick = stepCountry(start, ill, rules), well = stepCountry(start, { ...ORDINARY, shock: CALM }, rules);
  assert.equal(sick.extraYears, well.extraYears);
  assert.ok(total(sick.population) < total(well.population) - 10_000 && sick.happiness < well.happiness && sick.happiness > well.happiness - 0.05);
});
test("strict rules cost income, jobs, budget and approval while they last, and the income comes back", () => {
  const behind = (i: number) => (1 - strict[i].wealth / advised[i].wealth) * 100;
  near(strict[0].strictLoss, 0.78, 0.001);
  near(behind(0), 0.78, 0.1);
  near(behind(1), behind(0), 0.15); // a second year does not cost another fall
  assert.ok(behind(2) < 0.2 && strict[2].strictLoss === 0, `${behind(2)}`);
  assert.ok(strict[0].unemployment > advised[0].unemployment && strict[0].balance < advised[0].balance && strict[0].politics.approval < advised[0].politics.approval - 2);
});
test("when plans turn out not to be ready, more people die", () => {
  const outcome = (roll: number) => outbreakIn(1, "advise", start, pandemic, rolls(roll))!;
  assert.ok(outcome(0).sound === 1 && outcome(99).sound === pandemic.poorAdvice && outcome(99).saved < outcome(0).saved / 2);
  assert.equal(outcome(0).chance, 63);
});
test("people look out for each other less as the wealth gap widens and society breaks down, over decades", () => {
  const after = (now: { wealthGap: number; breakdown: number }, years: number) => { let s = USUAL_LOOKING_OUT; for (let i = 0; i < years; i++) s = nextLookingOut(s, now, pandemic); return s; };
  assert.equal(after({ wealthGap: 0.61, breakdown: 0 }, 50), USUAL_LOOKING_OUT);
  assert.ok(after({ wealthGap: 0.75, breakdown: 0 }, 30) < USUAL_LOOKING_OUT - 1 && after({ wealthGap: 0.5, breakdown: 0 }, 30) > USUAL_LOOKING_OUT);
  const broken = after({ wealthGap: 0.61, breakdown: 100 }, 10);
  assert.ok(broken < USUAL_LOOKING_OUT - 3 && broken > USUAL_LOOKING_OUT - 10, `${broken}`);
});
test("any other response is rejected, and without a pandemic the choice changes nothing", () => {
  for (const pandemic of ["lockdown", "", null, 1]) assert.throws(() => stepCountry(start, { ...ORDINARY, shock: CALM }, rules, { pandemic } as unknown as Plan), RangeError);
  assert.deepEqual(run("strict", start, 5, []), calm);
  assert.deepEqual(aimFor({ tax: 1, pandemic: "strict" })(start), { pandemic: "strict", ...aimFor({ tax: 1 })(start) });
});
test("the governor sees a pandemic before choosing, and the report gives the toll", () => {
  const isIll = (events: WorldEvent[]) => events.some((e) => e.kind === "pandemic");
  const seed = Array.from({ length: 50 }, (_, i) => i + 1).find((i) => play(20, typical, dice(i)).some((t) => t.events.some((e) => e.kind === "pandemic" && e.severity >= 50 && e.started < 2040)))!;
  const alert: Governor = (_, events) => (isIll(events) ? { pandemic: "strict" } : {}), turns = play(20, typical, dice(seed), alert);
  assert.ok(turns.some((t) => t.state.pandemic) && turns.every((t) => (t.state.pandemic?.response ?? "strict") === "strict"));
  assert.match(whatLedHere(turns).find((e) => e.what.startsWith("world event: pandemic"))!.what, /severity \d+; [\d,]+ lives lost, \d+% saved by strict rules$/);
  assert.equal(rate(play(20, typical, dice(seed), doNothing)).gain, 0, "doing nothing is compared with the same luck");
});

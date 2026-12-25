import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import type { Rolls } from "../src/chance.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { total } from "../src/history.ts";
import { USUAL_LOOKING_OUT, USUAL_PREPARATION, ableShare, followShare, keepOutChance, livesLost, nextLookingOut, nextPreparation, nextTired, outbreakIn, strictShare, tollIn, withIllness, type Plan, type Response } from "../src/pandemic.ts";
import { UNTOUCHED, budgetEffect, demandGrowth, type Choices } from "../src/policies.ts";
import { rate, whatLedHere } from "../src/report.ts";
import { ORDINARY, aimFor, doNothing, play, playYear, type Governor } from "../src/sandbox.ts";
import { afterCuts } from "../src/society.ts";
import { RANGES, typical } from "../src/versions.ts";
import { CALM, VULNERABILITY, dice, shockOn, type WorldEvent } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023), { pandemic } = rules;
const covid: WorldEvent[] = [{ kind: "pandemic", severity: 100, started: 2024 }];
/** Average luck, with a COVID-sized pandemic in the first two years. */
const run = (response: Response, from: CountryState = start, years = 5, events = covid, luck: Rolls[] = []) => {
  const states: CountryState[] = [];
  for (let s = from; states.length < years; states.push(s)) s = playYear(s, events, typical, rules, { pandemic: response }, luck[states.length]);
  return states;
};
const rolls = (advice: number, keepOut = 50): Rolls => ({ cleanUp: 99, scandal: 99, forcedOut: 99, jailed: 99, blamed: 99, better: 99, howMuch: 50, advice, building: 50, industry: 50, keepOut, vote: 50, election: 0 });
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
  let tired = nextTired(0, 1, pandemic);
  near(strictShare(0.6, tired, pandemic), 0.7);
  for (let i = 0; i < 5; i++) tired = nextTired(tired, 0, pandemic);
  near(strictShare(0.6, tired, pandemic), 0.75);
  for (let i = 0; i < 6; i++) tired = nextTired(tired, 0, pandemic);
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
test("the illness does not count as worse health care, and moves happiness only a little", () => {
  const ill = { ...ORDINARY, shock: { ...CALM, illness: 1 } }, sick = stepCountry(start, ill, rules), well = stepCountry(start, { ...ORDINARY, shock: CALM }, rules);
  assert.equal(sick.extraYears, well.extraYears);
  assert.ok(total(sick.population) < total(well.population) - 10_000 && sick.happiness < well.happiness && sick.happiness > well.happiness - 0.15);
});
test("strict rules cost income, jobs and budget while they last, the income comes back, and approval is only lost once people are tired of them", () => {
  const behind = (i: number) => (1 - strict[i].wealth / advised[i].wealth) * 100;
  near(strict[0].strictLoss, 0.78, 0.001);
  near(behind(0), 0.78, 0.1);
  near(behind(1), behind(0), 0.15); // a second year does not cost another fall
  assert.ok(behind(2) < 0.2 && strict[2].strictLoss === 0, `${behind(2)}`);
  assert.ok(strict[0].unemployment > advised[0].unemployment && strict[0].balance < advised[0].balance && strict[0].politics.approval < advised[0].politics.approval);
  const lost = (i: number) => advised[i].politics.approval - strict[i].politics.approval;
  assert.ok(lost(0) < 2.5 && lost(1) > lost(0) + 1, `${lost(0)} ${lost(1)}`);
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

/** Average luck, aiming for a policy. Pays for preparation from 2024 unless `target` changes by year. */
const prepare = (target: (year: number) => Choices, years: number, events: WorldEvent[] = [], given = rules, from = start) => {
  const states: CountryState[] = [];
  for (let s = from; states.length < years; states.push(s)) s = playYear(s, events, typical, given, aimFor(target(s.year + 1))(s));
  return states;
};
const PAID = { preparation: 0.15, tax: 0.15 };
test("preparation builds up over years, and wears out as fast when the money stops", () => {
  const states = prepare((year) => ({ preparation: year <= 2033 ? 0.15 : 0 }), 20), level = (year: number) => states[year - 2024].preparation;
  assert.ok(level(2024) < 65 && level(2029) > 85 && level(2033) > 95 && level(2033) <= 100, `${states.map((s) => s.preparation.toFixed(0))}`);
  assert.ok(level(2035) > 60 && level(2038) < 65 && level(2043) > 50 && level(2043) < 52);
  // Low, typical and high speeds build about 85% of the way in 10, 5 and 3 years.
  [10, 5, 3].forEach((years, i) => {
    let now = USUAL_PREPARATION;
    for (let n = 0; n < years; n++) now = nextPreparation(now, 1, { ...pandemic, prepSpeed: RANGES.prepSpeed[i] });
    near(now, 50 + 50 * 0.85, 0.5);
  });
});
test("half the money buys half the preparation, and more than enough buys no more", () => {
  const settled = (spending: number) => { let now = USUAL_PREPARATION; for (let n = 0; n < 60; n++) now = nextPreparation(now, spending, pandemic); return now; };
  near(settled(0), 50); near(settled(0.075), 75, 1e-6); near(settled(0.15), 100, 1e-6); near(settled(0.2), 100, 1e-6);
});
test("a prepared country loses fewer people in a pandemic, but only if it prepared before", () => {
  const lost = (target: Choices, started: number, help: number = typical.prepHelp) =>
    prepare(() => target, started - 2022, [{ kind: "pandemic", severity: 100, started }], { ...rules, pandemic: { ...pandemic, prepHelp: help } }).slice(-2).map((s) => s.pandemic!.lost);
  const saved = (started: number, help?: number) => { const [without, ready] = [lost({}, started, help), lost(PAID, started, help)]; return 1 - (ready[0] + ready[1]) / (without[0] + without[1]); };
  assert.ok(saved(2034) > 0.04 && saved(2034) < 0.15, `${saved(2034)}`);
  assert.ok(Math.abs(lost(PAID, 2024)[0] / lost({}, 2024)[0] - 1) < 0.01, "too late to prepare for one that has already come");
  assert.ok(Math.abs(saved(2034, 0)) < 0.002, "no help means no help");
  assert.ok(saved(2034, 1) > saved(2034));
});
test("preparation costs its share of GDP, gives the usual spending boost, and lenders do not cut it", () => {
  near(budgetEffect({ ...UNTOUCHED, preparation: 0.15 }), -0.15);
  assert.equal(demandGrowth([{ ...UNTOUCHED, preparation: 0.1 }], rules.policies), demandGrowth([{ ...UNTOUCHED, health: 0.1 }], rules.policies));
  assert.equal(afterCuts({ ...UNTOUCHED, preparation: 0.15 }, 8).preparation, 0.15);
  const paid = prepare(() => ({ preparation: 0.15 }), 3), free = prepare(() => ({}), 3), gap = free[2].balance - paid[2].balance;
  assert.ok(gap > 0.12 && gap < 0.18, `${gap}`);
  assert.ok(Math.abs(prepare(() => PAID, 3)[2].balance - free[2].balance) < 0.05, "tax pays for it");
});
test("preparation takes two years to reach 0.15%, cannot fall below today, and shows in the report", () => {
  const states = prepare(() => ({ preparation: 0.15 }), 3);
  [0.1, 0.15, 0.15].forEach((size, i) => near(states[i].dials.preparation, size));
  const refuse = (preparation: number, from = start) => assert.throws(() => stepCountry(from, { ...ORDINARY, shock: CALM }, rules, { preparation }), RangeError);
  refuse(-0.05); refuse(0.11); refuse(0.1, { ...start, dials: { ...UNTOUCHED, preparation: 0.15 } });
  assert.ok(whatLedHere(play(5, typical, dice(7), aimFor(PAID))).some((e) => e.what === "government starts moving preparation, now 0.15% of GDP above the start"));
});
test("if nobody touches it, preparation stays where it is and its settings change nothing", () => {
  const odd = { ...rules, pandemic: { ...pandemic, prepCost: 0.2, prepSpeed: 0.47, prepHelp: 0 } };
  assert.ok(advised.every((s) => s.preparation === USUAL_PREPARATION));
  assert.deepEqual(prepare(() => ({}), 5, covid, odd), advised);
});

/** Luck in the two years of illness: 0 works and 99 fails. Plans are ready either way. */
const luck = (...keepOut: number[]) => keepOut.map((roll) => rolls(0, roll));
const kept = run("keepOut", start, 5, covid, luck(0, 0)), gotIn = run("keepOut", start, 5, covid, luck(99, 0)), held = run("keepOut", start, 5, covid, luck(0, 99));
const enforced = run("strict", start, 5, covid, luck(0, 0)), told = run("advise", start, 5, covid, luck(0, 0));
const tollOf = (states: CountryState[]) => states.reduce((all, s) => all + (s.pandemic?.lost ?? 0) + s.reopened, 0);
/** The same country, leaving out how its response is described. */
const bare = (s: CountryState) => ({ ...s, pandemic: s.pandemic && { ...s.pandemic, response: "", keepOut: undefined } });
test("Australia has about a 4 in 10 chance of keeping an illness out. Preparation, trust and an honest state raise it", () => {
  const chance = (from: Partial<CountryState>) => outbreakIn(1, "keepOut", { ...start, ...from }, pandemic)!.keepOut!.chance;
  near(chance({}), 43, 0.5);
  near(chance({ preparation: 100 }), 78, 0.5); // 15 from being ready, 20 because it is no longer hard
  near(chance({ preparation: 0 }), 8, 0.5);
  assert.ok(chance({ lookingOut: 90 }) > 50 && chance({ politics: { ...start.politics, approval: 10 } }) < 40 && chance({ strength: 30 }) < 20);
  assert.ok(keepOutChance(10, 0, 0, pandemic) === 0 && keepOutChance(100, 100, 1, pandemic) === 100);
});
test("a prepared country loses far fewer people on average by keeping it out, and so does a trusted one", () => {
  const average = (from: Partial<CountryState>) => tollOf(run("keepOut", { ...start, ...from }));
  assert.ok(average({ preparation: 100 }) < average({}) * 0.9 && average({}) < average({ preparation: 0 }));
  assert.ok(average({ lookingOut: 80 }) < average({}) && average({}) < tollOf(strict) && tollOf(strict) < tollOf(advised));
});
test("a second year is easier to hold, halfway from the first chance to 100", () => {
  const year = (state: CountryState) => { const { chance, preparation, follow } = { ...state, ...outbreakIn(1, "advise", state, pandemic)! }; return keepOutChance(chance, preparation, follow, pandemic); };
  near(kept[1].pandemic!.keepOut!.chance, (year(kept[0]) + 100) / 2);
  assert.ok(kept[1].pandemic!.keepOut!.chance > 70);
  const lucky = run("keepOut"), [first, second] = lucky.map((s) => s.pandemic?.keepOut);
  near(second!.worked, (first!.worked * second!.chance) / 100); // average luck: never freer of it than the year before
  assert.ok(lucky[0].pandemic!.lost > kept[0].pandemic!.lost && lucky[0].pandemic!.lost < strict[0].pandemic!.lost);
});
test("while it is kept out few die, whatever the advice, and it costs less than strict rules, and people are grateful", () => {
  const share = (s: CountryState) => s.pandemic!.lost / s.pandemic!.without;
  near(share(kept[0]), 0.1); near(share(kept[1]), 0.1);
  near(run("keepOut", start, 1, covid, [rolls(99, 0)])[0].pandemic!.lost, kept[0].pandemic!.lost);
  assert.ok(kept[0].politics.approval > told[0].politics.approval + 1 && kept[0].politics.approval < told[0].politics.approval + 6);
  assert.ok(kept[1].strictTired === 0 && kept[0].strictLoss < enforced[0].strictLoss);
  near(kept[0].strictLoss, 0.39, 0.001);
});
test("the income it costs comes back when it ends", () => {
  const behind = (i: number) => (1 - kept[i].wealth / told[i].wealth) * 100;
  near(behind(0), 0.39, 0.1); near(behind(1), behind(0), 0.15);
  assert.ok(kept[2].strictLoss === 0 && Math.abs(behind(2)) < 0.2, `${behind(2)}`);
});
test("if it gets in, everything is exactly as under strict rules, and no luck later helps", () => {
  assert.deepEqual(gotIn.map(bare), enforced.map(bare));
  assert.equal(held[1].pandemic!.keepOut!.worked, 0);
  assert.ok(held[1].pandemic!.lost > kept[1].pandemic!.lost * 3 && held[1].strictTired === 1);
  near(held[1].strictLoss, enforced[1].strictLoss, 0.01);
});
test("choosing it in the second year is only strict rules, but dropping it does not undo the first", () => {
  const after = (first: Response, second: Response) => [first, second].reduce((s, pandemic, i) => playYear(s, covid, typical, rules, { pandemic }, luck(0, 0)[i]), start);
  assert.deepEqual(after("advise", "keepOut"), after("advise", "strict"));
  assert.deepEqual(after("strict", "keepOut"), after("strict", "strict"));
  near(after("keepOut", "advise").heldBack, pandemic.keptOut);
});
test("some of the deaths it avoided come once, the year after it ends, and then all is normal", () => {
  assert.ok(kept[2].reopened > 5000 && !kept[2].pandemic && kept[2].lifeExpectancy < told[2].lifeExpectancy - 0.2);
  assert.ok(kept[0].reopened === 0 && kept[1].reopened === 0 && kept[3].reopened === 0 && kept[3].heldBack === 0);
  near(kept[3].lifeExpectancy, told[3].lifeExpectancy, 0.05);
  near(kept[2].reopened / (kept[1].pandemic!.without * 1.8 * 0.2), 1, 0.05);
  assert.ok([...enforced, ...told, ...gotIn].every((s) => s.reopened === 0 && s.heldBack === 0));
  assert.ok(tollOf(kept) < tollOf(held) && tollOf(held) < tollOf(gotIn), "still worth it after reopening");
  const back = { ...ORDINARY, shock: CALM }, some = stepCountry({ ...start, heldBack: 1.8 }, back, rules), none = stepCountry(start, back, rules);
  assert.ok(some.extraYears === none.extraYears && total(some.population) < total(none.population));
  near(some.migrationNeed, none.migrationNeed, 200);
});
test("a later pandemic is a new chance to keep it out", () => {
  const again: WorldEvent[] = [...covid, { kind: "pandemic", severity: 200, started: 2027 }];
  const states = run("keepOut", start, 7, again, [99, 0, 0, 0, 0, 0, 0].map((roll) => rolls(0, roll)));
  assert.deepEqual(states.map((s) => s.pandemic?.keepOut?.worked), [0, undefined, undefined, 1, 1, undefined, undefined]);
  near(states[4].heldBack, 3.6); // twice the size, for two years
  assert.ok(states[5].reopened > kept[2].reopened * 1.7 && states[6].reopened === 0);
});
test("the toll says how it went, and counts deaths on reopening", () => {
  const words = (states: CountryState[]) => tollIn(states.flatMap((s) => s.pandemic ?? []), states[2].reopened);
  assert.match(words(kept), /^[\d,]+ lives lost \([\d,]+ on reopening\), \d+% saved: kept out$/);
  assert.match(words(held), /on reopening\), \d+% saved: kept out, then got in, then strict rules$/);
  assert.match(words(gotIn), /^[\d,]+ lives lost, \d+% saved: got in, then strict rules$/);
  assert.match(words(told), /saved by advice$/);
  const sure = { ...rules, pandemic: { ...pandemic, keptOut: 1 } }, s = playYear(start, covid, typical, sure, { pandemic: "keepOut" }, rolls(0, 0));
  assert.match(tollIn([s.pandemic!]), /^0 lives lost, 100% saved: kept out$/);
});
test("giving one roll leaves the rest at average luck", () => {
  const step = (rolls?: Partial<Rolls>) => stepCountry(start, { ...ORDINARY, shock: shockOn(VULNERABILITY.AUS, covid, 2024), rolls }, rules, { pandemic: "strict", integrity: 1, building: 0.5 });
  assert.deepEqual(step({ keepOut: 0, vote: 49, election: 0 }), step());
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { nextPolitics } from "../src/approval.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { sum } from "../src/history.ts";
import { UNTOUCHED, type Choices } from "../src/policies.ts";
import { gradeOf, rate, reportCard, whatLedHere } from "../src/report.ts";
import { ORDINARY, aimFor, collapsesIn, doNothing, hasCollapsed, play, type Governor, type Turn } from "../src/sandbox.ts";
import {
  COLLAPSE, PRESSURES, USUAL_POVERTY, afterCuts, breakdownTarget, damageFrom, decentIncomeAt, lend, nextBreakdown, nextDecentIncome, payFrom, povertyFrom, type Pressures,
} from "../src/society.ts";
import { USUAL_STRENGTH } from "../src/strength.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023), { society } = rules;
const run = (target: Choices = {}, from: CountryState = start, years = 12, govern: Governor = aimFor(target)) => {
  const states = [from];
  for (let i = 0; i < years; i++) states.push(stepCountry(states.at(-1)!, { ...ORDINARY, shock: CALM }, rules, govern(states.at(-1)!, [])));
  return states;
};
const life = { unemployment: 5, usualUnemployment: 5, wealth: 60_000, decentIncome: decentIncomeAt(60_000), pay: 0, housingCost: 1, welfare: 0, printed: 0 };
const poor = (change: Partial<typeof life> = {}) => povertyFrom({ ...life, ...change }, society);

test("one in eight people are poor when life is as usual", () => assert.ok(Math.abs(poor() - USUAL_POVERTY) < 1e-9));
test("job losses, dearer housing, lower pay and lower income raise poverty; welfare cuts it", () => {
  for (const worse of [{ unemployment: 8 }, { housingCost: 1.2 }, { pay: -5 }, { wealth: 54_000 }, { welfare: -1 }, { printed: 3 }]) assert.ok(poor(worse) > USUAL_POVERTY + 0.5, JSON.stringify(worse));
  assert.ok(poor({ welfare: 1 }) < USUAL_POVERTY - 1);
  for (const extreme of [{ welfare: 50 }, { unemployment: 100, wealth: 5_000 }]) assert.ok(poor(extreme) >= 0 && poor(extreme) <= 100);
});
test("the cost of a decent life follows incomes up slowly and does not fall in a recession", () => {
  const now = nextDecentIncome(50_000, 60_000);
  assert.ok(now > 50_000 && now < 54_000);
  assert.equal(nextDecentIncome(50_000, 40_000), 50_000);
});
test("pay falls by a few per cent when unemployment doubles", () => {
  const pay = payFrom(8, 4, society);
  assert.ok(pay < -2 && pay > -7, `${pay}`);
  assert.ok(Math.abs(payFrom(5, 5, society)) < 1e-9);
});
test("in calm years poverty stays near one in eight and society stays calm", () => {
  for (const s of run({}, start, 25)) assert.ok(s.poverty > 9 && s.poverty < 15 && s.breakdown < 1 && s.wealthGap > 0.59 && s.wealthGap < 0.65, `${s.year}: ${s.poverty} ${s.wealthGap}`);
});

test("welfare softens a jobs slump: less poverty and less crime", () => {
  const slump = { ...start, unemployment: 12 };
  const [cut, usual, raised] = [-1, 0, 1].map((welfare) => run({ welfare }, slump, 2)[2]);
  assert.ok(cut.poverty > usual.poverty + 1 && usual.poverty > raised.poverty + 1);
  assert.ok(cut.crime > usual.crime && usual.crime > raised.crime);
  assert.ok(raised.balance < usual.balance && usual.balance < cut.balance);
});
test("a point of unemployment raises crime by about as much as before poverty was added, mostly through poverty", () => {
  const points = poor({ unemployment: 6, pay: payFrom(6, 5, society) }) - poor();
  const total = rules.crime.joblessCrime + rules.crime.povertyCrime * Math.log(1 + points / USUAL_POVERTY) * 100;
  assert.ok(total > 1.1 && total < 2.2 && rules.crime.joblessCrime < total / 3, `${total}`);
});
test("company tax narrows the wealth gap, slowly", () => {
  const usual = run({}, start, 30), taxed = run({ companyTax: 2 }, start, 30);
  assert.ok(taxed[2].wealthGap > usual[2].wealthGap - 0.003 && taxed[30].wealthGap < usual[30].wealthGap - 0.005);
});
test("low-income households like welfare more than bosses do", () => {
  const { groups } = run({ welfare: 1 })[1].politics, usual = run()[1].politics.groups;
  assert.ok(groups.lowIncome > usual.lowIncome + 3 && groups.bosses < usual.bosses);
});

const NONE = Object.fromEntries(Object.keys(PRESSURES).map((name) => [name, 0])) as Pressures;
const WEAK = 15;
const heading = (strength: number, ...full: (keyof Pressures)[]) => breakdownTarget({ ...NONE, ...Object.fromEntries(full.map((name) => [name, 1])) }, strength, society);
test("no single problem can bring society down, but any can start to push", () => {
  for (const name of Object.keys(PRESSURES) as (keyof Pressures)[]) assert.ok(heading(USUAL_STRENGTH, name) > 0 && heading(WEAK, name) * 1.3 < 50, `${name}: ${heading(WEAK, name)}`);
});
test("problems together do more harm than the same ones apart, and several mean collapse", () => {
  assert.ok(heading(WEAK, "joblessness", "poverty") > heading(WEAK, "joblessness") + heading(WEAK, "poverty"));
  assert.ok(heading(WEAK, "joblessness", "poverty") < COLLAPSE);
  assert.ok(heading(WEAK, "joblessness", "poverty", "crime", "distrust") > COLLAPSE);
});
test("a strong state bends where a weak one breaks", () => {
  const worst = Object.keys(PRESSURES) as (keyof Pressures)[];
  assert.ok(heading(USUAL_STRENGTH, ...worst) <= COLLAPSE + 1 && heading(WEAK, ...worst) > 1.5 * COLLAPSE, `${heading(USUAL_STRENGTH, ...worst)}`);
});
test("society breaks quickly and heals slowly", () => {
  const worst = { joblessness: 1, poverty: 1, crime: 1, distrust: 1, broke: 1, wealthGap: 1 };
  const [up, down] = [nextBreakdown(50, worst, USUAL_STRENGTH, society) - 50, 50 - nextBreakdown(50, NONE, USUAL_STRENGTH, society)];
  assert.ok(up > 3 * down && down > 0);
  assert.equal(nextBreakdown(99, worst, WEAK, society), 100);
  assert.ok(50 - nextBreakdown(50, NONE, WEAK, society) < down / 3, "a weak state barely heals");
});
test("ordinary grumbling does no harm", () => assert.ok(damageFrom(30) === 0 && damageFrom(65) === 0.5 && damageFrom(100) === 1));
test("a breakdown costs income, jobs, lives, safety and happiness, and drives skilled people away", () => {
  const outside = { ...ORDINARY, shock: CALM, rivalIncome: 60_000 };
  const calm = stepCountry(start, outside, rules), broken = stepCountry({ ...start, breakdown: 90 }, outside, rules);
  assert.ok(broken.wealth < calm.wealth * 0.9 && broken.unemployment > calm.unemployment + 2);
  assert.ok(broken.lifeExpectancy < calm.lifeExpectancy - 0.5 && broken.lifeExpectancy > calm.lifeExpectancy - 1.5 && broken.crime > calm.crime * 1.2 && broken.poverty > calm.poverty + 2);
  assert.ok(broken.placesFilled < 0.5);
});

test("lenders refuse a broke government, which must cut until it stops borrowing", () => {
  const broke = lend({ debt: 260, balance: -10, lockedOut: 0, forcedCuts: 0 });
  assert.ok(broke.defaults && broke.debt === 130 && broke.forcedCuts === 4);
  assert.equal(lend({ debt: 130, balance: -10, lockedOut: 5, forcedCuts: 4 }).forcedCuts, 8);
  assert.equal(lend({ debt: 130, balance: 3, lockedOut: 5, forcedCuts: 4 }).forcedCuts, 1);
  assert.deepEqual(lend({ debt: 60, balance: -10, lockedOut: 0, forcedCuts: 0 }), { defaults: false, lockedOut: 0, debt: 60, forcedCuts: 0 });
});
test("with no lenders, a gap that cuts cannot close is printed, not borrowed", () => {
  const next = run({}, { ...start, debt: 260, debtBefore: 240, balance: -25 }, 1)[1];
  assert.ok(next.printed > 5 && Math.abs(next.printed + next.balance) < 1e-9 && next.debt < 140);
  assert.equal(run({}, start, 1)[1].printed, 0);
});
test("people do not get used to riots", () => {
  const { politics } = start, before = { ...politics.usedTo, breakdown: 80 };
  let p = politics;
  for (let i = 0; i < 20; i++) p = nextPolitics(p, UNTOUCHED, before, rules.approval);
  assert.ok(p.approval < 35, `${p.approval}`);
});
test("forced cuts fall on services and welfare, and save exactly what they cut", () => {
  const cut = afterCuts(UNTOUCHED, 4);
  assert.ok(Math.abs(sum([cut.health, cut.education, cut.building, cut.welfare]) + 4) < 1e-9 && cut.tax === 0);
  assert.equal(afterCuts(UNTOUCHED, 0), UNTOUCHED);
});

test("a slump the size of Greece's strains society without bringing it down, and welfare decides how badly", () => {
  const worst = [-2, 0, 2].map((welfare) => {
    let s = start, peak = 0, poorest = Infinity;
    for (let i = 0; i < 12; i++) {
      s = stepCountry(s, { ...ORDINARY, shock: { ...CALM, growth: i < 6 ? -7 : 0 } }, rules, aimFor({ welfare })(s));
      peak = Math.max(peak, s.breakdown); poorest = Math.min(poorest, s.wealth);
    }
    assert.ok(poorest < start.wealth * 0.8);
    return peak;
  });
  assert.ok(worst[0] < 60 && worst[0] > worst[1] + 5 && worst[1] > worst[2] + 5, `${worst}`);
});

/** A weak country with every problem at once, facing nothing worse than bad luck. */
const crisis: CountryState = { ...start, debt: 260, debtBefore: 240, balance: -20, unemployment: 25, crime: 1.7, strength: 30, usualStrength: 30, breakdown: 80, breakdownBefore: 70 };
const spiral = play(20, typical, dice(1), doNothing, crisis, undefined, doNothing);
test("many problems at once can bring society down, and the game goes on", () => {
  assert.ok(hasCollapsed(spiral) && spiral.length === 20);
});
test("the game pauses once for each collapse, and can end there", () => {
  let pauses = 0;
  const ended = play(20, typical, dice(1), doNothing, crisis, () => { pauses++; return "end"; });
  assert.equal(pauses, 1);
  assert.equal(ended.at(-1)!.state.year, collapsesIn(spiral)[0]);
});
test("a score that stays high is one collapse, and a new one needs a recovery first", () => {
  const scores = (...values: number[]) => collapsesIn(values.map((breakdown, i) => ({ state: { ...start, year: 2024 + i, breakdown }, events: [] }) as Turn));
  assert.deepEqual(scores(80, 100, 100, 70, 100), [2025]);
  assert.deepEqual(scores(100, 40, 100), [2024, 2026]);
});

test("changing nothing rates as exactly average", () => {
  const { gain, grade } = rate(play(20, typical, dice(3)), typical);
  assert.ok(Math.abs(gain) < 1e-9 && grade === "C");
});
test("borrowing for a good time is rated on what it leaves behind", () => {
  const turns = play(35, typical, dice(1), aimFor({ health: 1, education: 1, tax: -2 }));
  assert.ok(rate(turns).gain < -0.5, `${rate(turns).gain}`);
  assert.ok(rate(play(35, typical, dice(1), aimFor({ building: 1, tax: 1 }))).gain > 0);
});
test("happy years run from A to E", () => assert.deepEqual([5, 1, 0, -1, -9].map((gain) => gradeOf(gain)), ["A", "B", "C", "D", "E"]));
test("the report says what led to a collapse", () => {
  const card = reportCard(spiral.slice(0, spiral.findIndex((t) => t.state.year === collapsesIn(spiral)[0]) + 1), typical, crisis);
  for (const part of ["SOCIETY HAS COLLAPSED", "broke:", "deep poverty", "Your rating:"]) assert.ok(card.includes(part), card);
  assert.deepEqual(whatLedHere(play(5, typical, dice(2), aimFor({ tax: 2 }))).map((e) => e.what).filter((w) => w.startsWith("government")), ["government starts moving tax, now 2.0% of GDP above the start"]);
});

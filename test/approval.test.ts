import assert from "node:assert/strict";
import { test } from "node:test";
import { GROUPS, PEOPLE, getThrough, newGovernment, nextPolitics, roomFor, sizeOf, type ByGroup, type Politics } from "../src/approval.ts";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { sum } from "../src/history.ts";
import { UNTOUCHED, type Choices } from "../src/policies.ts";
import { ORDINARY, aimFor, type Governor } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM } from "../src/world-events.ts";

const budget = { balance: -1, debt: 49, debtBefore: 50 };
const start = australiaIn(2023, budget), rules = australiaRules(typical, 2023);
/** Calm years under a governor that keeps asking for `target`. */
const run = (target: Choices = {}, from: CountryState = start, years = 12, govern: Governor = aimFor(target)) => {
  const states = [from];
  for (let i = 0; i < years; i++) states.push(stepCountry(states.at(-1)!, { ...ORDINARY, shock: CALM }, rules, govern(states.at(-1)!, [])));
  return states;
};
const approval = (s: CountryState) => s.politics.approval;
const feeling = (s: CountryState, group: keyof ByGroup) => s.politics.groups[group];
const calm = run();

test("the groups cover every adult, and only non-citizens cannot vote", () => {
  assert.equal(sum(GROUPS.map((g) => PEOPLE[g].size)), 100);
  assert.deepEqual(GROUPS.filter((g) => !PEOPLE[g].votes), ["nonCitizens"]);
});
test("about two in three adults live in a home that is owned, as in the 2021 census", () => {
  const owners = sum(GROUPS.map((g) => (PEOPLE[g].size * PEOPLE[g].owners) / 100));
  assert.ok(Math.abs(owners - 0.66) < 0.03, `${owners}`);
});
test("a government that changes nothing in calm years keeps its approval", () => {
  for (const s of calm) assert.ok(Math.abs(approval(s) - 50) < 2, `${s.year}: ${approval(s)}`);
});

test("raising company tax: bosses campaign, everyone cools on the government, then it recovers", () => {
  const raised = run({ companyTax: 1 });
  assert.ok(feeling(raised[1], "bosses") < 15 && raised[1].politics.campaign > 2);
  assert.ok(feeling(raised[1], "workers") < feeling(calm[1], "workers"), "the campaign works on people who are not taxed");
  assert.ok(approval(raised[1]) < approval(calm[1]) - 3 && approval(raised[12]) > approval(calm[12]) - 1);
});
test("without campaigns, workers and low-income households do not mind a higher company tax as much", () => {
  const quiet = { ...rules, approval: { ...rules.approval, campaignPower: 0 } };
  const next = (r: typeof rules) => stepCountry(start, { ...ORDINARY, shock: CALM }, r, { companyTax: 1 });
  for (const group of ["lowIncome", "workers"] as const) assert.ok(feeling(next(quiet), group) > feeling(next(rules), group) + 2);
});
test("spending company tax on health wins low-income households over after a few years", () => {
  const spent = run({ companyTax: 1, health: 1 });
  assert.ok(feeling(spent[1], "lowIncome") < feeling(calm[1], "lowIncome"));
  assert.ok(feeling(spent[5], "lowIncome") > feeling(calm[5], "lowIncome"));
});
test("company tax slowly drives investment away, which costs income", () => {
  const raised = run({ companyTax: 1 }, start, 30);
  assert.ok(raised[1].investment > -0.15 && raised[30].investment < -0.9 && raised[30].investment > -1);
  assert.ok(raised[10].wealth < run({}, start, 10)[10].wealth && raised[10].debt < calm[10].debt);
});

test("who a change hurts decides who turns", () => {
  const cut = run({ health: -1 })[1], taxed = run({ tax: 1 })[1];
  assert.ok(feeling(cut, "publicStaff") < 40 && feeling(cut, "retirees") < 40 && feeling(cut, "bosses") > 45);
  assert.ok(feeling(taxed, "workers") < feeling(taxed, "retirees"));
});
test("public homes please low-income renters more than retired owners", () => {
  const built = run({ homes: 0.5 })[1];
  assert.ok(feeling(built, "lowIncome") > feeling(built, "retirees") + 1);
});
test("losing something hurts more than gaining it pleases", () => {
  assert.ok(50 - approval(run({ health: -1 })[1]) > 1.5 * (approval(run({ health: 1 })[1]) - 50));
});
test("one big step costs more approval than the same change over four years", () => {
  const lowest = (states: CountryState[]) => Math.min(...states.map(approval));
  const slowly: Governor = (s) => (s.year < 2027 ? { tax: 0.5 } : {});
  const slow = run({}, start, 12, slowly), fast = run({ tax: 2 });
  assert.ok(Math.abs(slow.at(-1)!.dials.tax - 2) < 1e-9 && fast.at(-1)!.dials.tax === 2);
  assert.ok(lowest(slow) > lowest(fast) + 4, `${lowest(slow)} against ${lowest(fast)}`);
});

const politics = (changes: Partial<Politics>): Politics => ({ ...start.politics, ...changes });
test("low approval, and the last year before an election, shrink what can change", () => {
  assert.equal(roomFor(politics({ approval: 50 })), 2);
  assert.equal(roomFor(politics({ approval: 25 })), 1);
  assert.equal(roomFor(politics({ approval: 50, served: 2 })), 1);
});
test("asking for too much shrinks every part equally, and modest requests get through whole", () => {
  const big = { ...UNTOUCHED, tax: 2, health: 1, education: 1, building: 1 }, got = getThrough(big, start.politics);
  assert.ok(Math.abs(sizeOf(got) - 2) < 1e-9 && Math.abs(got.tax - 1) < 1e-9 && Math.abs(got.health - 0.5) < 1e-9);
  const small = { ...UNTOUCHED, tax: 1 };
  assert.equal(getThrough(small, start.politics), small);
});
test("a sweeping plan takes years, and longer with short terms", () => {
  const plan = { tax: 2, companyTax: 2, health: 2, education: 2, building: 2 };
  const yearsNeeded = (term: number) => run(plan, australiaIn(2023, budget, term), 30).findIndex((s) => sizeOf({ ...UNTOUCHED, ...plan }) - sizeOf(s.dials) < 1e-6);
  assert.ok(yearsNeeded(10) > 3, `${yearsNeeded(10)}`);
  assert.ok(yearsNeeded(2) > yearsNeeded(10), `${yearsNeeded(2)} against ${yearsNeeded(10)}`);
});
test("a government hated by everyone faces strikes that cost growth and jobs", () => {
  const furious = GROUPS.reduce((all, g) => ({ ...all, [g]: -40 }), {} as ByGroup), before = politics({ reactions: furious });
  const hated = nextPolitics(before, UNTOUCHED, before.usedTo, rules.approval);
  assert.ok(hated.unrest > 0.1 && hated.unrest <= 1);
  const next = (p: Politics) => stepCountry({ ...start, politics: p }, { ...ORDINARY, shock: CALM }, rules);
  assert.ok(next(hated).growth < next(start.politics).growth && next(hated).unemployment > next(start.politics).unemployment);
});
test("people get used to a new normal", () => {
  let p = start.politics; const worse = { ...p.usedTo, unemployment: p.usedTo.unemployment + 3 };
  p = nextPolitics(p, UNTOUCHED, worse, rules.approval);
  assert.ok(p.approval < 47, `${p.approval}`);
  for (let i = 0; i < 20; i++) p = nextPolitics(p, UNTOUCHED, worse, rules.approval);
  assert.ok(Math.abs(p.approval - 50) < 0.5);
});
test("impossible terms are refused", () => {
  for (const term of [0, 2.5, -1, NaN]) assert.throws(() => newGovernment(start.politics.usedTo, term), RangeError);
});

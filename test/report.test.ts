import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import type { CountryState } from "../src/country.ts";
import { total, sum } from "../src/history.ts";
import { deathsAvoided, gradeOf, overall, rate, reportCard, type Dimension, type Grade } from "../src/report.ts";
import { aimFor, doNothing, play, playYear, type Governor, type Turn } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { dice, type WorldEvent } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023);
/** Average luck, with only the world events given. */
const govern = (governor: Governor, years = 20, events: WorldEvent[] = [], from = start) => {
  const turns: Turn[] = [];
  for (let s = from; turns.length < years; turns.push({ state: s, events })) s = playYear(s, events, typical, rules, governor(s, events));
  return turns;
};
const rated = (...run: Parameters<typeof govern>) => rate(govern(...run), typical, run[3] ?? start);
const gradesOf = (happyYears: Grade, deaths: Grade, trust: Grade, left: Grade): Record<Dimension, Grade> => ({ happyYears, deaths, trust, left });

test("changing nothing is exactly average in all four, in any future and after any number of years", () => {
  for (const [seed, years] of [[1, 50], [7, 50], [3, 20], [5, 1]]) {
    const { parts, grade, livesSaved, heldBy } = rate(play(years, typical, dice(seed)));
    for (const { grade, change } of Object.values(parts)) assert.ok(grade === "C" && Math.abs(change) < 1e-9);
    assert.ok(grade === "C" && livesSaved === 0 && heldBy.length === 0);
  }
});
test("each dimension runs from A to E at its own sizes, and just reaching a size earns the better grade", () => {
  const grades = (dimension: Dimension, ...changes: number[]) => changes.map((change) => gradeOf(change, dimension)).join("");
  assert.equal(grades("happyYears", 2, 1.9, 0.5, 0.4, -0.5, -0.6, -2, -2.1), "ABBCCDDE");
  assert.equal(grades("deaths", 0.44, 0.4, 0.11, 0.1, -0.11, -0.12, -0.44, -0.5), "ABBCCDDE");
  assert.equal(grades("trust", 4, 3.9, 1, 0.9, -1, -1.1, -4, -4.1), "ABBCCDDE");
  assert.equal(grades("left", 2, 1.9, 0.5, 0.4, -0.5, -0.6, -2, -2.1), "ABBCCDDE");
});

test("the overall grade is the average, with halves rounded down", () => {
  assert.equal(overall(gradesOf("A", "A", "A", "A")).grade, "A");
  assert.equal(overall(gradesOf("A", "A", "B", "B")).grade, "B");
  assert.equal(overall(gradesOf("A", "B", "B", "B")).grade, "B");
  assert.equal(overall(gradesOf("C", "C", "B", "B")).grade, "C");
});
test("the worst dimension limits it to one grade higher, so an E anywhere means D at best", () => {
  for (const grades of [gradesOf("E", "A", "A", "A"), gradesOf("A", "E", "A", "A"), gradesOf("A", "A", "E", "A"), gradesOf("A", "A", "A", "E")]) assert.equal(overall(grades).grade, "D");
  assert.deepEqual(overall(gradesOf("A", "E", "A", "A")), { grade: "D", average: "B", heldBy: ["deaths"] });
  assert.deepEqual(overall(gradesOf("A", "D", "A", "A")), { grade: "C", average: "B", heldBy: ["deaths"] });
  assert.deepEqual(overall(gradesOf("C", "D", "C", "C")).heldBy, [], "the average alone already gives this");
  assert.equal(overall(gradesOf("E", "E", "E", "E")).grade, "E");
});

test("big health cuts cost lives, and money cannot make up for it", () => {
  const { parts, livesSaved, grade } = rated(aimFor({ health: -3 }), 30);
  assert.ok(parts.deaths.grade === "E" && livesSaved < -50_000 && "DE".includes(grade), `${parts.deaths.change} ${grade}`);
  assert.ok(rated(aimFor({ health: 1, tax: 1 }), 30).livesSaved > 0);
});
test("preparing and keeping pandemics out saves lives when one comes, and neither does without one", () => {
  const covid: WorldEvent[] = [{ kind: "pandemic", severity: 100, started: 2034 }], plan = aimFor({ preparation: 0.15, tax: 0.15, pandemic: "keepOut" });
  const { livesSaved } = rated(plan, 20, covid), calm = rated(plan, 20).livesSaved;
  assert.ok(livesSaved > 10_000 && livesSaved < 48_800, `${livesSaved}`);
  assert.ok(Math.abs(calm) < livesSaved / 10, `${calm}`);
});
test("deaths compare the same people, so more people, older or younger, are not more deaths", () => {
  const usual = govern(doNothing, 10).map((t) => t.state);
  const crowded = usual.map((s): CountryState => ({ ...s, population: { female: s.population.female.map((n) => n * 2), male: s.population.male.map((n, age) => n * (age > 60 ? 3 : 1)) } }));
  assert.equal(deathsAvoided(crowded, usual, start).avoided, 0);
});
test("more migration alone does not count as deaths", () => {
  // Far more than this does count a little, because it really does crowd hospitals until they catch up.
  const turns = govern(aimFor({ skilled: 20 })), usual = govern(doNothing), deathsIn = (run: Turn[]) => sum(run.map(({ state: { population, mortality } }) => sum(population.female.map((n, age) => n * mortality.female[age]))));
  assert.ok(total(turns.at(-1)!.state.population) > total(usual.at(-1)!.state.population) + 200_000 && deathsIn(turns) > deathsIn(usual));
  assert.equal(rate(turns, typical, start).parts.deaths.grade, "C");
});
test("doing favours for donors costs trust in the end", () => assert.ok(rate(play(50, typical, dice(7), aimFor({ integrity: -2 }))).parts.trust.change < -1));

test("borrowing heavily leaves a bad legacy, even before going broke", () => {
  const { parts, left } = rated(aimFor({ health: 1, education: 1, tax: -2 }), 20);
  assert.ok(left.broke === 0 && left.debt > 40 && "DE".includes(parts.left.grade), `${left.debt} ${parts.left.change}`);
});
test("going broke is an E for what is left, although it halves the debt", () => {
  const from = { ...start, debt: 244, debtBefore: 241, repair: 7, balance: -6 }, r = rated(aimFor({ tax: -2 }), 10, [], from);
  assert.ok(r.left.broke === 1 && r.left.debt < -100, JSON.stringify(r.left));
  assert.ok(r.parts.left.grade === "E" && "DE".includes(r.grade));
});

test("the report card has a line for each dimension and says which one held the grade down", () => {
  const card = reportCard(govern(aimFor({ health: -1 }), 30), typical, start);
  for (const part of [/Your rating: D/, /Happy years +[A-E] /, /Avoidable deaths +E +about [\d,]+ lives lost/, /Trust +[A-E] /, /What is left behind +[A-E] /, /Held down by avoidable deaths/]) assert.match(card, part);
  assert.ok(!reportCard(govern(doNothing, 5), typical, start).includes("Held down"));
});
test("a governor forced out over a scandal gets a D at best, and one who only loses office does not", () => {
  let seen = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const turns = play(10, typical, dice(seed), aimFor({ integrity: -2 })), { grade, disgraced } = rate(turns), out = turns.at(-1)!.state.scandal?.forcedOut === 1 && turns.at(-1)!.state.scandal!.governor === 1;
    if (out) { seen++; assert.ok(grade === "D" || grade === "E"); } else assert.equal(disgraced, false);
  }
  assert.ok(seen > 3, `${seen}`);
});
test("the report card says how many refugees were given safety, without grading it", () => {
  assert.match(reportCard(play(5, typical, dice(7), aimFor({ refugees: 20 }))), /safety for about \d+,000 more refugees/);
  assert.doesNotMatch(reportCard(play(5, typical, dice(7), doNothing)), /refugees than/);
});

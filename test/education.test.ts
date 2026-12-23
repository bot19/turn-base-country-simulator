import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn } from "../src/australia.ts";
import { NO_LESSONS, educationScore, nextLessons } from "../src/education.ts";
import type { Dials } from "../src/policies.ts";
import { play } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const run = (choices: Partial<Dials>, years: number) =>
  play(years, typical, dice(7), (s) => (s.year === 2023 ? choices : {}), start).map((t) => t.state);
const everyone = { female: Array(101).fill(10), male: Array(101).fill(10) }, nobody = { female: Array(101).fill(0), male: Array(101).fill(0) };

test("only people of school or university age learn from this year's budget, and they keep it", () => {
  const once = nextLessons(NO_LESSONS, 1, 0.027, everyone, nobody);
  assert.ok(once[5] === 0 && once[6] > 0 && once[22] > 0 && once[23] === 0 && once[60] === 0);
  assert.equal(nextLessons(once, 0, 0.027, everyone, nobody)[23], once[22]);
});
test("a full education at 10% more money adds about a quarter of a year of schooling", () => {
  let lessons = NO_LESSONS;
  for (let i = 0; i < 30; i++) lessons = nextLessons(lessons, 0.55, 0.027, everyone, nobody);
  assert.ok(Math.abs(lessons[30] - 0.257) < 0.001, `${lessons[30]}`);
});
test("migrants schooled elsewhere dilute the effect", () => {
  const taught = Array(101).fill(1), arrivals = { female: Array(101).fill(5), male: Array(101).fill(5) };
  assert.equal(nextLessons(taught, 0, 0.027, everyone, arrivals)[40], 0.5);
});
test("cutting education for 20 years hurts little at first, and much more as those children grow up", () => {
  const usual = run({}, 50), cut = run({ education: -1 }, 50);
  const lost = cut.map((s, i) => usual[i].schooling - s.schooling);
  assert.ok(lost[0] > 0 && lost[4] < lost[19] / 5 && lost[19] < lost[49] / 2, `${[lost[0], lost[4], lost[19], lost[49]]}`);
  assert.ok(lost[49] > 0.2 && lost[49] < 0.6, `${lost[49]}`);
  // Measured at year 40: later, runaway debt in the uncut future can outweigh the lost learning.
  assert.ok(cut[39].wealth < usual[39].wealth);
});
test("education paid for by tax costs income for years, then pays off", () => {
  const usual = run({}, 50), more = run({ education: 1, tax: 1 }, 50);
  const gain = more.map((s, i) => s.wealth / usual[i].wealth - 1);
  assert.ok(gain[5] < 0 && gain[49] > 0.01 && gain[49] < 0.05, `${gain[5]}, ${gain[49]}`);
});
test("the education score uses the UN scale", () => {
  assert.equal(Math.round(educationScore(start.schooling)), 86);
  assert.equal(educationScore(16), 100);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { averageMiss, backtest } from "../src/backtest.ts";
import { calibrate } from "../src/calibrate.ts";
import { OLDEST, loadHistory, range, sum, total, yearOf } from "../src/history.ts";
import { stepPopulation } from "../src/population.ts";

const history = loadHistory("australia");
const near = (a: number, b: number, tolerance: number) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);

test("the source data adds up: births - deaths + migration explains each year's change", () => {
  for (const year of range(1990, 2025)) {
    const now = yearOf(history, year);
    const change = total(now.population) - total(yearOf(history, year - 1).population);
    // The leftover is the ABS's own census revisions, at most 28k people a year.
    near(now.births - now.deaths + now.netMigration, change, 30_000);
  }
});

test("nobody appears or vanishes: every change is a birth, death or migrant", () => {
  const rules = calibrate(history, 1990, 2010);
  const before = yearOf(history, 2010).population;
  const after = stepPopulation(before, { ...rules, mortality: rules.mortalityIn(2011), netMigration: 180_000 });
  near(total(after.population), total(before) + after.births - after.deaths + 180_000, 0.01);
});

test("people get exactly one year older", () => {
  const none = () => Array<number>(OLDEST + 1).fill(0);
  const before = { female: none(), male: none() };
  before.female[30] = 1000;
  before.male[OLDEST] = 10;
  const { population } = stepPopulation(before, {
    fertility: none(), mortality: { female: none(), male: none() }, netMigration: 0,
    migrationShare: { female: none(), male: none() },
  });
  assert.equal(population.female[31], 1000);
  assert.equal(population.male[OLDEST], 10);
  assert.equal(total(population), 1010);
});

test("stepping does not change its input, and repeats exactly", () => {
  const rules = calibrate(history, 1990, 2010);
  const before = yearOf(history, 2010).population;
  const copy = structuredClone(before);
  const inputs = { ...rules, mortality: rules.mortalityIn(2011), netMigration: 180_000 };
  assert.deepEqual(stepPopulation(before, inputs), stepPopulation(before, inputs));
  assert.deepEqual(before, copy);
});

test("learning never peeks at the years being predicted", () => {
  const cut = structuredClone(history);
  for (const year of range(2011, 2025)) delete cut.years[year];
  const full = calibrate(history, 1990, 2010);
  const blind = calibrate(cut, 1990, 2010);
  assert.deepEqual(blind.fertility, full.fertility);
  assert.deepEqual(blind.migrationShare, full.migrationShare);
  assert.deepEqual(blind.mortalityIn(2025), full.mortalityIn(2025));
});

test("migration shares sum to 1", () => {
  const { migrationShare } = calibrate(history, 1990, 2010);
  near(sum(migrationShare.female) + sum(migrationShare.male), 1, 1e-9);
});

test("given real birth and death rates, the ageing engine tracks Australia 2011-2025", () => {
  const run = backtest(history, 1990, 2010, 2025, { fertility: true, mortality: true });
  assert.ok(averageMiss(run.model, run.actual, "population") < 0.01);
  assert.ok(averageMiss(run.model, run.actual, "births") < 0.03);
  assert.ok(averageMiss(run.model, run.actual, "deaths") < 0.03);
});

test("one year at a time, real rates give the real deaths and births (1990-2010, within 1% on average)", () => {
  const { migrationShare } = calibrate(history, 1990, 2010);
  const ratios = range(1990, 2010).map((year) => {
    const real = yearOf(history, year);
    const got = stepPopulation(yearOf(history, year - 1).population, { ...real, migrationShare });
    return { deaths: got.deaths / real.deaths, births: got.births / real.births };
  });
  near(sum(ratios.map((r) => r.deaths)) / ratios.length, 1, 0.01);
  near(sum(ratios.map((r) => r.births)) / ratios.length, 1, 0.01);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { range } from "../src/history.ts";
import { MINING } from "../src/industry.ts";
import type { Choices } from "../src/policies.ts";
import { ORDINARY } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { VULNERABILITY, dice, rollEvents, shockOn, withMining, type EventKind, type WorldEvent } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 });
const rules = australiaRules(typical, 2023);
const swing = (kind: EventKind, severity = 100, started = 2024): WorldEvent[] => [{ kind, severity, started }];
/** Calm years apart from these events, with the choices made in each of the first two. */
const run = (events: WorldEvent[] = [], choices: Choices = {}, from: CountryState = start, years = 30) => {
  const states = [from];
  for (const year of range(from.year + 1, from.year + years)) {
    const shock = shockOn(withMining(VULNERABILITY.AUS, states.at(-1)!.mining), events, year);
    states.push(stepCountry(states.at(-1)!, { ...ORDINARY, shock }, rules, year <= from.year + 2 ? choices : {}));
  }
  return states;
};
const calm = run();
/** % richer than in calm years. */
const richer = (states: CountryState[], year: number) => (states[year].wealth / calm[year].wealth - 1) * 100;

test("a price crash costs income, jobs and tax, then passes", () => {
  const crash = run(swing("resourceCrash"));
  assert.ok(richer(crash, 4) < -1.5 && richer(crash, 4) > -4, `${richer(crash, 4)}`);
  assert.ok(crash[4].unemployment > calm[4].unemployment + 0.3 && crash[4].balance < calm[4].balance - 0.3);
  assert.ok(Math.abs(richer(crash, 20)) < 0.3, `${richer(crash, 20)}`);
  assert.equal(crash[10].resourceTax, 0);
});
test("a boom twice as big does about what the Reserve Bank found for 2003-12, then fades", () => {
  // It found GDP 6% higher and unemployment 1.25 points lower.
  const boom = run(swing("resourceBoom", 200));
  assert.ok(richer(boom, 3) > 4 && richer(boom, 3) < 8, `${richer(boom, 3)}`);
  const jobs = calm[3].unemployment - boom[3].unemployment;
  assert.ok(jobs > 0.8 && jobs < 2, `${jobs}`);
  assert.ok(boom[3].balance > calm[3].balance && Math.abs(richer(boom, 20)) < 0.6);
  assert.ok(boom[7].unemployment > calm[7].unemployment, "the end of a boom costs jobs");
});
test("the more a country relies on mining, the harder a crash hits, and with none it does nothing", () => {
  const relying = (mining: number) => { const from = { ...start, mining, usualMining: mining }; return run(swing("resourceCrash"), {}, from)[4].wealth; };
  assert.ok(relying(20) < relying(MINING) && relying(MINING) < relying(0));
  assert.equal(relying(0), calm[4].wealth);
});
test("new industries grow slowly, cost money first, and then raise growth", () => {
  const more = run([], { industry: 0.5, tax: 0.5 }, start, 50), usual = run([], {}, start, 50);
  assert.ok(more[5].industries < 0.1 && more[50].industries > 0.2 && more[50].industries < 0.35);
  assert.ok(more[3].wealth < usual[3].wealth, "it hurts first");
  const gain = (more[50].wealth / usual[50].wealth - 1) * 100;
  assert.ok(gain > 1 && gain < 8, `${gain}`);
});
test("a wider range of industries softens a crash", () => {
  const late = swing("resourceCrash", 200, 2050), wide = { industry: 0.5, tax: 0.5 };
  const lost = (choices: Choices) => 1 - run(late, choices)[30].wealth / run([], choices)[30].wealth;
  assert.ok(lost(wide) < lost({}) && lost(wide) > lost({}) * 0.8, `${lost(wide)} against ${lost({})}`);
});
test("cutting industry help narrows the range, saves money and lowers growth", () => {
  const cut = run([], { industry: -0.25 });
  assert.ok(cut[30].industries < 0 && cut[30].mining > MINING && cut[30].debt < calm[30].debt);
});
test("over 100,000 years prices swing about once a decade, up as often as down, one at a time", () => {
  const random = dice(1), counts = { resourceBoom: 0, resourceCrash: 0 }; let active: WorldEvent[] = [];
  for (const year of range(1, 100_000)) {
    active = rollEvents(active, year, random);
    const swings = active.filter((e) => e.kind === "resourceBoom" || e.kind === "resourceCrash");
    assert.ok(swings.length <= 1);
    for (const e of swings) if (e.started === year) counts[e.kind as keyof typeof counts]++;
  }
  const every = 100_000 / (counts.resourceBoom + counts.resourceCrash);
  assert.ok(every > 8 && every < 11, `${every}`);
  assert.ok(Math.abs(counts.resourceBoom / counts.resourceCrash - 1) < 0.15, JSON.stringify(counts));
});

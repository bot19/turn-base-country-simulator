import assert from "node:assert/strict";
import { test } from "node:test";
import { range } from "../src/history.ts";
import { RANGES, drawSettings, typical } from "../src/versions.ts";
import { CALM, EVENTS, VULNERABILITY, dice, rollEvents, shockOn, type EventKind, type WorldEvent } from "../src/world-events.ts";

const event = (kind: EventKind, severity = 100): WorldEvent[] => [{ kind, severity, started: 2030 }];
const first = (c: keyof typeof VULNERABILITY, kind: EventKind, severity?: number) =>
  shockOn(VULNERABILITY[c], event(kind, severity), 2030);

test("an oil crash hurts Saudi Arabia far more than Australia", () => {
  assert.ok(first("SAU", "oilCrash").growth < -1);
  assert.equal(Math.abs(first("AUS", "oilCrash").growth), 0);
});
test("damage scales with severity, and preparation reduces it", () => {
  assert.equal(first("AUS", "pandemic", 50).growth * 2, first("AUS", "pandemic").growth);
  const ready = { ...VULNERABILITY.AUS, resilience: 0.8 };
  assert.ok(shockOn(ready, event("pandemic"), 2030).growth > first("AUS", "pandemic").growth);
});
test("events end", () => assert.deepEqual(shockOn(VULNERABILITY.SAU, event("oilCrash"), 2034), CALM));

function centuries(seed: number, years: number) {
  const random = dice(seed), started: WorldEvent[] = [];
  let active: WorldEvent[] = [];
  for (const year of range(1, years)) {
    active = rollEvents(active, year, random);
    const others = active.filter((e) => e.kind !== "war");
    assert.equal(new Set(others.map((e) => e.kind)).size, others.length);
    started.push(...active.filter((e) => e.started === year));
  }
  return started;
}
test("the same seed replays the same history", () => {
  assert.deepEqual(centuries(7, 500), centuries(7, 500));
  assert.notDeepEqual(centuries(7, 500), centuries(8, 500));
});
test("over 100,000 years events are as common as intended, mostly small, and linked", () => {
  const all = centuries(1, 100_000);
  const rate = (kind: EventKind, min = 0) => all.filter((e) => e.kind === kind && e.severity >= min).length / 100_000;
  assert.ok(rate("pandemic", 100) > 0.015 && rate("pandemic", 100) < 0.025, `COVID-sized ${rate("pandemic", 100)}`);
  assert.ok(rate("financialCrisis", 100) < rate("financialCrisis") / 2);
  const crises = new Set(all.filter((e) => (e.kind === "financialCrisis" || e.kind === "pandemic") && e.severity >= 50).map((e) => e.started));
  const together = all.filter((e) => e.kind === "oilCrash" && crises.has(e.started)).length / crises.size;
  assert.ok(together > 2 * EVENTS.oilCrash.chance, `oil crash alongside a crisis ${together}`);
});
test("drawn settings stay inside their ranges", () => {
  const random = dice(3);
  for (let i = 0; i < 1000; i++)
    for (const [k, v] of Object.entries(drawSettings(random))) {
      const [low, , high] = RANGES[k as keyof typeof RANGES];
      assert.ok(v >= low && v <= high);
    }
  assert.equal(typical.jobsRecovery, 0.2);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { slumpFelt, stepCountry } from "../src/country.ts";
import { range } from "../src/history.ts";
import { whatLedHere } from "../src/report.ts";
import { ORDINARY, play } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { CALM, VULNERABILITY, dice, rollDisaster, shockOn, type WorldEvent } from "../src/world-events.ts";

const start = australiaIn(2023), rules = australiaRules(typical, 2023);
const fires = shockOn(VULNERABILITY.AUS, [{ kind: "disaster", severity: 100, started: 2024 }], 2024);
const year = (preparation = start.preparation, shock = fires, its = rules) => stepCountry({ ...start, preparation }, { ...ORDINARY, shock }, its);

test("fires the size of 2019-20 kill about as many as they did, and cost homes and income", () => {
  const burnt = year(), quiet = year(undefined, CALM);
  assert.ok(burnt.disasterLost > 400 && burnt.disasterLost < 600, `${burnt.disasterLost}`);
  assert.ok(burnt.homes < quiet.homes && burnt.wealth < quiet.wealth && burnt.wealth > quiet.wealth * 0.99 && quiet.disasterLost === 0);
});
test("a prepared country loses less to them, and preparing does nothing for them if that link is off", () => {
  const ready = year(100), caught = year();
  assert.ok(ready.disasterLost < caught.disasterLost * 0.85 && ready.homes > caught.homes);
  const off = { ...rules, disasterReady: 0 };
  assert.equal(year(100, fires, off).disasterLost, year(undefined, fires, off).disasterLost);
});
test("they grow more common as the climate warms, and never change any other event", () => {
  const count = (from: number) => range(1, 4000).filter((i) => rollDisaster([], from, dice(i), 0.022).length).length;
  assert.ok(count(2073) > count(2023) * 2);
  const others = (growing: number) => play(40, { ...typical, disasterGrowth: growing }, dice(7)).map((t) => t.events.filter((e: WorldEvent) => e.kind !== "disaster"));
  assert.deepEqual(others(-1), others(0.03));
});
test("the report names big ones and their deaths", () => {
  const found = range(1, 20).flatMap((i) => whatLedHere(play(50, typical, dice(i))).map((e) => e.what)).filter((w) => w.includes("disaster"));
  assert.ok(found.length > 0 && found.every((w) => /people died/.test(w)), found[0]);
});
test("a mild slump costs jobs as before, and a deep one costs them faster", () => {
  assert.ok(slumpFelt(-3, 1) === -3 && slumpFelt(2, 1) === 2 && slumpFelt(-7, 1) === -11 && slumpFelt(-7, 0) === -7);
});

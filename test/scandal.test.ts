import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { mean } from "../src/history.ts";
import { whatLedHere } from "../src/report.ts";
import { ORDINARY, aimFor, play } from "../src/sandbox.ts";
import { USUAL_SPEAKING_UP, exposureChance, nextSpeakingUp, scandalSize, settledSpeakingUp } from "../src/scandal.ts";
import { USUAL_STRENGTH } from "../src/strength.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023), { scandal } = rules;
const corrupt: CountryState = { ...start, dials: { ...start.dials, integrity: -1 } };
/** `roll` 0 always brings a scandal, 99 never does. */
const step = (from: CountryState, roll?: number) => stepCountry(from, { ...ORDINARY, shock: CALM, rolls: roll === undefined ? undefined : { cleanUp: 50, scandal: roll } }, rules);

test("favours are riskier where people speak up and watchdogs are honest", () => {
  const chance = (speakingUp: number, strength: number, favours = 1) => exposureChance(favours, { speakingUp, strength }, scandal);
  assert.ok(chance(75, 76) > 13 && chance(75, 76) < 17, "about 1 in 7 each year in Australia");
  assert.ok(chance(50, 16) < chance(75, 76) / 2, "and far less in a state like Haiti's");
  assert.ok(chance(45, 84) < chance(75, 84), "an honest but quiet country hides more");
  assert.ok(chance(75, 76, 2) > chance(75, 76) && chance(75, 76, 0) === 0 && chance(100, 100, 100) === 100 && chance(0, 0) === 0);
});
test("a scandal costs approval, but not among the bosses who got the favours, and is slowly forgiven", () => {
  const caught = step(corrupt, 0), hidden = step(corrupt, 99), gap = (a: CountryState, b: CountryState) => b.politics.approval - a.politics.approval;
  assert.ok(gap(caught, hidden) > 4 && gap(caught, hidden) < 10, `${gap(caught, hidden)}`);
  assert.equal(caught.politics.groups.bosses, hidden.politics.groups.bosses);
  let a = caught, b = hidden;
  for (let i = 0; i < 5; i++) [a, b] = [step(a, 99), step(b, 99)];
  assert.ok(gap(a, b) < gap(caught, hidden) / 3 && gap(a, b) > 0);
  assert.ok(caught.scandal!.exposed === 1 && hidden.scandal!.exposed === 0 && scandalSize(1, 30, scandal) < scandalSize(1, 75, scandal));
});
test("a government that does no favours never has a scandal, whatever the roll", () => {
  assert.deepEqual(step(start, 0), step(start, 99));
  assert.equal(step(start, 0).scandal, undefined);
});
test("people go quiet over decades in a corrupt state, and find their voice again in an honest one", () => {
  const after = (from: number, strength: number, years: number) => { let s = from; for (let i = 0; i < years; i++) s = nextSpeakingUp(s, strength, scandal); return s; };
  assert.equal(after(USUAL_SPEAKING_UP, USUAL_STRENGTH, 50), USUAL_SPEAKING_UP);
  assert.ok(after(75, 20, 5) > 68 && after(75, 20, 40) < 60 && after(40, 80, 40) > 60);
  for (const strength of [0, 100]) assert.ok(settledSpeakingUp(strength) >= 0 && settledSpeakingUp(strength) <= 100);
});
test("favours still tempt a government in most years, and the report names the scandals", () => {
  const usual = play(30, typical, dice(1)), favours = play(30, typical, dice(1), aimFor({ integrity: -1 }));
  const ahead = favours.map((t, i) => t.state.politics.approval - usual[i].state.politics.approval).slice(0, 15), exposed = favours.filter((t) => t.state.scandal?.exposed === 1).length;
  assert.ok(mean(ahead) > 0 && exposed > 0 && exposed < 12, `${ahead.map((a) => a.toFixed(1))} ${exposed}`);
  assert.ok(whatLedHere(favours).some((e) => e.what.startsWith("scandal: favours for donors come out")) && !whatLedHere(usual).some((e) => e.what.startsWith("scandal")));
  assert.ok(favours.at(-1)!.state.speakingUp < usual.at(-1)!.state.speakingUp - 3);
});

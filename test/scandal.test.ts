import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import type { Rolls } from "../src/chance.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { mean } from "../src/history.ts";
import { reportCard, whatLedHere } from "../src/report.ts";
import { ORDINARY, aimFor, doNothing, play, wasForcedOut } from "../src/sandbox.ts";
import { USUAL_SPEAKING_UP, exposureChance, governorOut, nextSpeakingUp, scandalFrom, scandalSize, settledSpeakingUp } from "../src/scandal.ts";
import { USUAL_STRENGTH } from "../src/strength.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023), { scandal } = rules;
const corrupt: CountryState = { ...start, dials: { ...start.dials, integrity: -1 } };
/** `roll` 0 always brings a scandal, 99 never does. */
const step = (from: CountryState, roll?: number) => stepCountry(from, { ...ORDINARY, shock: CALM, rolls: roll === undefined ? undefined : { cleanUp: 50, scandal: roll, forcedOut: 99, jailed: 99, blamed: 99, better: 99, howMuch: 50, advice: 50, building: 50, industry: 50, keepOut: 50, vote: 49, election: 0 } }, rules);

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
  for (let i = 0; i < 5; i++) [a, b] = [a, b].map((s) => year(s, rolls({ scandal: 99 }), aimFor({ integrity: -1 })(s).integrity)); // the favours start again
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

const rolls = (change: Partial<Rolls>): Rolls => ({ cleanUp: 99, scandal: 0, forcedOut: 99, jailed: 99, blamed: 99, better: 99, howMuch: 50, advice: 50, building: 50, industry: 50, keepOut: 50, vote: 50, election: 0, ...change });
const year = (from: CountryState, luck: Rolls, integrity = 0) => stepCountry(from, { ...ORDINARY, shock: CALM, rolls: luck }, rules, { integrity });
/** Chance out of 100 that a scandal brings the leader down, found by trying every roll. */
const outChance = (now: { speakingUp: number; strength: number; recentScandals: number }) =>
  Array.from({ length: 100 }, (_, i) => scandalFrom(1, now, scandal, rolls({ forcedOut: i })).forcedOut).reduce((a, b) => a + b);
const australia = { speakingUp: 75, strength: 76 }, haiti = { speakingUp: 50, strength: 16 };
test("one scandal rarely ends a leader, a second soon after often does, and where law is weak usually nothing happens", () => {
  const [first, second] = [0, 1].map((recentScandals) => outChance({ ...australia, recentScandals }));
  assert.ok(first > 5 && first < 20 && second > 2.5 * first && second < 60, `${first} ${second}`);
  assert.ok(outChance({ ...haiti, recentScandals: 0 }) <= 5 && outChance({ ...haiti, recentScandals: 1 }) < second / 2);
  const jailed = (now: typeof haiti) => Array.from({ length: 100 }, (_, i) => scandalFrom(1, { ...now, recentScandals: 0 }, scandal, rolls({ forcedOut: 0, jailed: i })).jailed).reduce((a, b) => a + b);
  assert.ok(jailed(australia) > 15 && jailed(australia) < 30 && jailed(haiti) <= 5);
  assert.equal(scandalFrom(0, { ...australia, recentScandals: 5 }, scandal, rolls({ forcedOut: 0, jailed: 0 })).forcedOut, 0);
});
test("a scandal stops most favours in Australia and few in a country like Haiti, and the government can start again", () => {
  const caught = year(corrupt, rolls({})), next = year(caught, rolls({ scandal: 99 }));
  assert.ok(next.dials.integrity > -0.4 && next.dials.integrity < 0, `${next.dials.integrity}`);
  assert.ok(year(next, rolls({ scandal: 99 }), -0.5).dials.integrity < next.dials.integrity);
  const weak = year({ ...corrupt, ...haiti }, rolls({}));
  assert.ok(year(weak, rolls({ scandal: 99 })).dials.integrity < -0.6);
});
test("after a minister falls the government cannot do favours for a while, for less time where the state is weak, and a jailing strengthens the state", () => {
  const out = year(corrupt, rolls({ forcedOut: 0 })), jailed = year(corrupt, rolls({ forcedOut: 0, jailed: 0 }));
  assert.ok(jailed.strength > out.strength + 0.5 && jailed.scandal!.jailed === 1 && out.scandal!.jailed === 0);
  let s = out, blocked = 0;
  while (s.watched > 0) { s = year(s, rolls({ forcedOut: 0 }), -0.5 + 0.5 * Number(s === out)); blocked++; assert.equal(s.dials.integrity, 0); }
  assert.ok(blocked === 5 && year(s, rolls({ scandal: 99 }), -0.5).dials.integrity < 0);
  assert.equal(year({ ...corrupt, ...haiti }, rolls({ forcedOut: 0 })).watched, 1);
});
test("stopping favours saves their cost and nothing else in the budget moves by surprise", () => {
  const out = year(corrupt, rolls({ forcedOut: 0 })), next = year(out, rolls({ scandal: 99 })), kept = year(year(corrupt, rolls({ scandal: 99 })), rolls({ scandal: 99 }));
  assert.ok(Math.abs(next.balance - kept.balance - 0.2) < 0.05, `${next.balance - kept.balance}`);
});
test("voters reward a clean-up that works, more so where people speak up", () => {
  const fighter = { ...start, dials: { ...start.dials, integrity: 1 } };
  const reward = (speakingUp: number) => year({ ...fighter, speakingUp }, rolls({ cleanUp: 0 })).politics.approval - year({ ...fighter, speakingUp }, rolls({ cleanUp: 99 })).politics.approval;
  assert.ok(reward(75) > reward(40) && reward(40) > 0 && reward(75) < 3);
});
test("a first scandal usually lands on a minister; bigger favours and repeats reach the governor", () => {
  const blamed = (favours: number, recentScandals: number) => Array.from({ length: 100 }, (_, i) => scandalFrom(favours, { ...australia, recentScandals }, scandal, rolls({ blamed: i })).governor).reduce((a, b) => a + b);
  assert.ok(blamed(1, 0) === 25 && blamed(2, 0) > blamed(1, 0) && blamed(1, 1) > blamed(1, 0) && blamed(2, 5) === 100);
  const minister = year(corrupt, rolls({ forcedOut: 0 })), governor = year(corrupt, rolls({ forcedOut: 0, blamed: 0 }));
  assert.ok(!governorOut(minister) && governorOut(governor) && !governorOut(year(corrupt, rolls({ blamed: 0 }))), "blamed but not forced out plays on");
  assert.ok(minister.politics.approval < year(corrupt, rolls({ scandal: 99 })).politics.approval - 4, "a minister's scandal still costs the governor approval");
});
test("the game ends when the governor is forced out, unless a successor plays on", () => {
  const plan = aimFor({ integrity: -2 }), seed = Array.from({ length: 50 }, (_, i) => i + 1).find((i) => wasForcedOut(play(30, typical, dice(i), plan)))!;
  const ended = play(30, typical, dice(seed), plan), wentOn = play(30, typical, dice(seed), plan, undefined, undefined, doNothing);
  assert.ok(ended.length < 30 && governorOut(ended.at(-1)!.state) && wentOn.length === 30);
  assert.deepEqual(wentOn.slice(0, ended.length), ended);
  assert.ok(wentOn.slice(ended.length).every((t) => t.state.dials.integrity === 0), "the next governor starts clean");
  assert.match(reportCard(ended), /^GAME OVER, YOU WERE FORCED OUT[^]*you are forced out over the scandal/);
  assert.ok(play(30, typical, dice(seed)).length === 30);
});

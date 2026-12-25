import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn, australiaRules } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { UNTOUCHED } from "../src/policies.ts";
import type { Plan } from "../src/pandemic.ts";
import type { Rolls } from "../src/chance.ts";
import { ORDINARY, aimFor, play, playYear } from "../src/sandbox.ts";
import { voteOn } from "../src/sacrifice.ts";
import { typical } from "../src/versions.ts";
import { CALM, dice, type WorldEvent } from "../src/world-events.ts";

const start = australiaIn(2023, { balance: -1, debt: 49, debtBefore: 50 }), rules = australiaRules(typical, 2023);
const covid: WorldEvent[] = [{ kind: "pandemic", severity: 100, started: 2024 }];
const live = (plan: Plan, years = 6, from: CountryState = start, events = covid, settings = typical, rolls?: Rolls) => {
  const states: CountryState[] = [], its = australiaRules(settings, 2023);
  for (let s = from; states.length < years; states.push(s)) s = playYear(s, events, settings, its, plan, rolls);
  return states;
};
const distrusted: CountryState = { ...start, strength: 35, usualStrength: 35, lookingOut: 30, politics: { ...start.politics, approval: 25 } };

test("a vote passes at about the 60% to 62% the Swiss gave their COVID law, and fails where nobody trusts anyone", () => {
  const swiss = voteOn(UNTOUCHED, 1, { politics: { approval: 50 }, strength: 82, lookingOut: 55 }, rules.pandemic);
  assert.ok(swiss.yes > 58 && swiss.yes < 70 && swiss.worked === 1, `${swiss.yes}`);
  const refused = voteOn(UNTOUCHED, 1, distrusted, rules.pandemic);
  assert.ok(refused.yes < 45 && refused.worked === 0, `${refused.yes}`);
});
test("the more it costs, and the less the danger, the fewer say yes", () => {
  const yes = (tax: number, illness: number) => voteOn({ ...UNTOUCHED, tax }, illness, start, rules.pandemic).yes;
  assert.ok(yes(0, 1) > yes(1, 1) && yes(1, 1) > yes(2, 1) && yes(1, 1) > yes(1, 0));
});
test("a refused government does nothing: no tax, no spending and only advice for the whole pandemic", () => {
  const states = live({ ask: true, pandemic: "strict" }, 3, distrusted), advised = live({}, 3, distrusted);
  assert.ok(states[0].vote?.worked === 0 && states.slice(0, 2).every((s) => s.pandemic!.response === "advise"));
  assert.ok(states[0].politics.approval < advised[0].politics.approval, "asking and losing costs a little");
  const [calm] = live({ ask: true, preparation: 0.1, tax: 0.15 }, 1, distrusted, []);
  assert.deepEqual(calm.dials, UNTOUCHED);
});
test("people who voted for a cost follow the rules better and mind it less", () => {
  const settings = { ...typical, strictFirst: 3 }, [asked] = live({ ask: true, pandemic: "strict" }, 1, start, covid, settings), [told] = live({ pandemic: "strict" }, 1, start, covid, settings);
  assert.ok(asked.vote?.worked === 1 && asked.pandemic!.lost < told.pandemic!.lost && asked.politics.approval > told.politics.approval);
});
test("what people vote for goes through in full, however unpopular the government is", () => {
  const weak = { ...start, politics: { ...start.politics, approval: 45 } }, plan = { tax: 2, health: 1, welfare: 1 };
  const agreed = stepCountry(weak, { ...ORDINARY, shock: CALM, rolls: { vote: 0 } }, rules, { ...plan, ask: true }), pushed = stepCountry(weak, { ...ORDINARY, shock: CALM }, rules, plan);
  assert.ok(agreed.vote!.chance < 50 || agreed.dials.tax === 2);
  if (agreed.vote!.worked) assert.ok(agreed.dials.tax > pushed.dials.tax);
});
test("a vote with nothing to share is no vote, and people are asked once a term", () => {
  assert.equal(live({ ask: true }, 1)[0].vote, undefined);
  const asked = play(9, typical, dice(7), aimFor({ ask: true, tax: 10 }), start).flatMap((t, i) => (t.state.vote ? [i] : []));
  assert.ok(asked.every((year, i) => i === 0 || year - asked[i - 1] >= 3), `${asked}`);
  assert.throws(() => live({ ask: true, integrity: -1 }, 1), /cannot be put to a vote/);
});
test("the country that loses few people is more popular a year later, and the gap is nearly gone after five", () => {
  const lucky: Rolls = { cleanUp: 50, scandal: 50, forcedOut: 50, jailed: 50, blamed: 50, better: 50, howMuch: 50, advice: 0, building: 50, industry: 50, keepOut: 0, vote: 0, election: 0 };
  const few = live({ pandemic: "keepOut" }, 8, start, covid, typical, lucky), many = live({}, 8, start, covid, typical, { ...lucky, advice: 99 }), gap = (i: number) => few[i].politics.approval - many[i].politics.approval;
  assert.ok(gap(1) > 1 && Math.abs(gap(7)) < gap(1) / 2, `${gap(1)} ${gap(7)}`);
  assert.ok(few[1].lookingOut > many[1].lookingOut + 1 && few[7].lookingOut - many[7].lookingOut < 0.5);
});
test("many deaths lower happiness while they last", () => {
  const griefless = live({}, 5, start, covid, { ...typical, griefPain: 0 }), usual = live({}, 5);
  assert.ok(usual[0].happiness < griefless[0].happiness - 0.03 && Math.abs(usual[4].happiness - griefless[4].happiness) < 0.02);
});

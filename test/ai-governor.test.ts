import assert from "node:assert/strict";
import { test } from "node:test";
import { briefingOn, commandPlayer, governWith, readAnswer, type Decision } from "../src/ai-governor.ts";
import { australiaIn } from "../src/australia.ts";
import { indonesiaIn } from "../src/indonesia.ts";
import { aimFor, play } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const start = australiaIn(2023);

test("the briefing gives away neither the country nor the year, for any country, all game long", () => {
  for (const from of [start, indonesiaIn()]) {
    const seen: string[] = [];
    play(12, typical, dice(7), governWith((briefing) => { seen.push(briefing); return "{}"; }, from, 12), from);
    assert.equal(seen.length, 12);
    for (const text of seen) assert.doesNotMatch(text, /australia|indonesia|\b20[2-9]\d\b|AUS|IDN|covid|syria/i);
    assert.doesNotMatch(seen[0], new RegExp(String(Math.round(from.wealth))));
  }
});
test("a player gets exactly what the same choices would by hand", () => {
  const byHand = aimFor({ health: 1, tax: 1 }), first = { health: 1, tax: 1 };
  let year = 0;
  const played = play(6, typical, dice(7), governWith(() => JSON.stringify(year++ === 0 ? first : {}), start, 6));
  assert.equal(played[0].state.wealth, play(1, typical, dice(7), byHand)[0].state.wealth);
});
test("answers can come with words around them, and notes come back next turn", () => {
  const { plan, note } = readAnswer('Here is my plan:\n```json\n{"health": 0.5, "note": "save up"}\n```', start);
  assert.ok(plan.health === 0.5 && note === "save up");
  const seen: string[] = [];
  play(2, typical, dice(7), governWith((b) => { seen.push(b); return '{"note": "remember the reef"}'; }, start, 2));
  assert.ok(!seen[0].includes("remember the reef") && seen[1].includes("remember the reef"));
});
test("rule breaking is explained and tried again, then nothing changes", () => {
  for (const [bad, why] of [['{"tax": 50}', /at most/], ['{"magic": 1}', /no policy/], ['{"tax": "lots"}', /number/], ["no idea", /JSON/], ['{"pandemic": "panic"}', /./], ['{"ask": true, "integrity": -1}', /vote/]] as const) assert.throws(() => readAnswer(bad, start), why);
  const log: Decision[] = [], seen: string[] = [];
  play(1, typical, dice(7), governWith((b) => { seen.push(b); return '{"tax": 50}'; }, start, 1, log));
  assert.ok(seen.length === 3 && seen[1].includes("could not be used") && log[0].mistakes.length === 3 && !Object.keys(log[0].plan).length);
});
test("any command can play, and a broken one stops the game with its reason", () => {
  assert.match(commandPlayer(`node -e 'process.stdin.resume().on("end", () => console.log("{}"))'`)("hello"), /\{\}/);
  assert.throws(() => commandPlayer(`node -e 'console.error("out of credit"); process.exit(2)'`)("hello"), /out of credit/);
});

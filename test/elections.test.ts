import assert from "node:assert/strict";
import { test } from "node:test";
import { electionIn, winningChance } from "../src/approval.ts";
import { australiaIn } from "../src/australia.ts";
import { reportCard } from "../src/report.ts";
import { aimFor, doNothing, play, wasVotedOut } from "../src/sandbox.ts";
import { drawSettings, typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const start = australiaIn(2023), at = (approval: number, served = 0) => ({ ...start.politics, approval, served });
const votedOut = (govern: Parameters<typeof play>[3]) => Array.from({ length: 40 }, (_, i) => play(50, drawSettings(dice(1001 + i)), dice(1501 + i), govern)).filter(wasVotedOut).length;

test("a popular government is safe, an unpopular one loses, and it is even in between", () => {
  assert.ok(winningChance(50) === 100 && winningChance(33) === 50 && winningChance(20) === 0);
  assert.ok(electionIn(at(40), 99)!.worked === 0 && electionIn(at(40), 0)!.worked === 1 && electionIn(at(34))!.worked === 1);
});
test("elections come only at the end of a term", () => {
  assert.equal(electionIn(at(10, 1)), undefined);
  assert.deepEqual(play(12, typical, dice(7), undefined, australiaIn(2023, undefined, 4)).flatMap((t, i) => (t.state.election ? [i + 1] : [])), [4, 8, 12]);
});
test("losing ends the game and says so, unless someone else plays on", () => {
  const hated = { ...start, politics: at(5, 2) }, plan = aimFor({ tax: 10, welfare: -3 });
  const ended = play(20, typical, dice(7), plan, hated), wentOn = play(20, typical, dice(7), plan, hated, undefined, doNothing);
  assert.ok(ended.length < 20 && wasVotedOut(ended) && wentOn.length === 20);
  assert.match(reportCard(ended), /YOU LOST THE ELECTION[\s\S]*election lost: approval/);
});
test("most quiet governments keep power for 50 years, and most that cut health do not", () => {
  const quiet = votedOut(doNothing), cutters = votedOut(aimFor({ health: -1 }));
  assert.ok(quiet < 12 && cutters > quiet + 6, `${quiet} ${cutters}`);
});

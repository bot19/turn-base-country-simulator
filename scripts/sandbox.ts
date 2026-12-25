// Plays 50 years of Australia with random world events, then 100 different versions of the country.
// Usage: npm run sandbox -- 7   (any whole number picks a different future)
//        npm run sandbox -- 7 health=1 tax=-1   (also aims for these policies)
//        npm run sandbox -- 7 pandemic=strict   (strict rules in every pandemic, instead of advice)
//        npm run sandbox -- 7 pandemic=keepOut  (tries to keep every pandemic out, and falls back on strict rules if it gets in)
//        npm run sandbox -- 7 country=indonesia  (plays Indonesia instead of Australia)
//        npm run sandbox -- 7 pandemic=strict ask=yes  (asks people to vote on it first, once a term and in every pandemic)
import { closeSync, openSync, readSync } from "node:fs";
import { isatty } from "node:tty";
import { workingAgePerOlder } from "../src/ageing.ts";
import type { Attempt } from "../src/chance.ts";
import { happinessScore } from "../src/happiness.ts";
import { COUNTRIES } from "../src/countries.ts";
import { range, total } from "../src/history.ts";
import { aimFor, doNothing, hasCollapsed, play, wasForcedOut, wasVotedOut, wentBroke, type OnCollapse } from "../src/sandbox.ts";
import { BROKE } from "../src/society.ts";
import { reportCard } from "../src/report.ts";
import { DIALS, checkChoices, UNTOUCHED } from "../src/policies.ts";
import { RESPONSES, checkResponse, reopeningIn, tollIn, type Plan } from "../src/pandemic.ts";
import { crimeScore } from "../src/newcomers.ts";
import { drawSettings, typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const seed = Number(process.argv[2] ?? 1);
if (!Number.isInteger(seed)) throw new Error("The seed must be a whole number");
const wanted = process.argv.slice(3), named = wanted.find((arg) => arg.startsWith("country="))?.slice(8).toLowerCase() ?? "australia";
const country = Object.values(COUNTRIES).find(({ name }) => name.toLowerCase() === named);
if (!country) throw new Error(`There is no country called ${named}. Choose from: ${Object.values(COUNTRIES).map(({ name }) => name).join(", ")}`);
const start = country.start(2023);
const target: Plan = Object.fromEntries(wanted.filter((arg) => !arg.startsWith("country=")).map((arg) => {
  const [name, value] = arg.split("="), size = Number(value);
  if (name === "ask") return [name, value === "yes"];
  if (name === "pandemic") return [name, checkResponse(value)];
  if (!(DIALS as readonly string[]).includes(name) || !value || !Number.isFinite(size)) throw new Error(`Write policies like health=1, not ${arg}. Choose from: ${DIALS.join(", ")}, or pandemic=${RESPONSES.join(" or ")}, or ask=yes`);
  return [name, size];
}));
const govern = aimFor(target);
const { pandemic: _, ask: __, ...firstYear } = govern({ dials: UNTOUCHED });
checkChoices(UNTOUCHED, firstYear);
const YEARS = 50;
/** Pauses with a report. In a terminal, asks whether to go on; otherwise goes on, as an AI player would. */
const pause: OnCollapse = (turns) => {
  console.log(`\n${reportCard(turns, typical, start)}\n`);
  if (!isatty(0)) return "continue";
  process.stdout.write("Continue and rebuild? (y/n) ");
  const keyboard = openSync("/dev/tty", "r"), typed = Buffer.alloc(100);
  const answer = typed.toString("utf8", 0, readSync(keyboard, typed)).trim().toLowerCase();
  closeSync(keyboard);
  return answer.startsWith("n") ? "end" : "continue";
};
const tried = (t?: Attempt) => (t ? `${t.worked ? "worked" : "failed"} (${t.chance.toFixed(0)}%)` : "");
const turns = play(YEARS, typical, dice(seed), govern, start, pause);
console.log(`${country.name}: one future (seed ${seed}): years when something started or a pandemic killed, and every tenth year`);
console.table(Object.fromEntries(turns.filter((t) => t.state.year % 10 === 0 || t.events.some((e) => e.started === t.state.year) || t.state.scandal?.forcedOut || t.state.pandemic || t.state.reopened).map(({ state: s, events }) => [s.year, {
  "new events (severity)": events.filter((e) => e.started === s.year).map((e) => `${e.near ? "nearby " : ""}${e.kind} ${e.severity}`).join(", "),
  ...(turns.some((t) => t.state.pandemic) ? { "pandemic": s.pandemic ? tollIn([s.pandemic]) : s.reopened ? reopeningIn(s.reopened) : "" } : {}),
  ...(turns.some((t) => t.state.pandemic?.keepOut) ? { "keeping it out (chance)": tried(s.pandemic?.keepOut) } : {}),
  growth: s.growth.toFixed(1), unemployment: s.unemployment.toFixed(1), balance: s.balance.toFixed(1), debt: s.debt.toFixed(0), "approval /100": s.politics.approval.toFixed(0), "happiness /100": happinessScore(s.happiness).toFixed(1), "crime /100": crimeScore(s.crime).toFixed(1), "poverty (%)": s.poverty.toFixed(1), "wealth gap": s.wealthGap.toFixed(3), "state strength /100": s.strength.toFixed(0), "breakdown /100": s.breakdown.toFixed(0),
  ...(target.integrity! > 0 ? { "corruption fight (chance)": tried(s.cleanUp) } : {}),
  ...(target.building! > 0 ? { "building (chance)": tried(s.buildTry) } : {}),
  ...(target.industry! > 0 ? { "help for industries (chance)": tried(s.industryTry) } : {}),
  ...(target.integrity! < 0 ? { "speaking up /100": s.speakingUp.toFixed(0), "ministers /100": s.ministers.toFixed(0), "favours exposed (chance)": s.scandal ? `${s.scandal.forcedOut ? `${s.scandal.governor ? "GOVERNOR" : "MINISTER"} ${s.scandal.jailed ? "JAILED" : "OUT"}` : s.scandal.exposed ? "SCANDAL" : "hidden"} (${s.scandal.chance.toFixed(0)}%)` : s.watched ? "being watched" : "" } : {}),
  ...(target.preparation ? { "preparation /100": s.preparation.toFixed(0) } : {}),
  "housing cost (start is 100)": (s.housingCost * 100).toFixed(0),
  "people (m)": (total(s.population) / 1e6).toFixed(1), "working-age people per person over 65": workingAgePerOlder(s.population).toFixed(1),
  "migrants needed (000)": (s.migrationNeed / 1000).toFixed(0), "refugees from wars, unplanned (000)": (s.unplanned / 1000).toFixed(1), "skilled places filled (%)": (s.placesFilled * 100).toFixed(0),
}])));
if (!hasCollapsed(turns) || wasForcedOut(turns) || wasVotedOut(turns)) console.log(`\n${reportCard(turns, typical, start)}\n`);

const versions = range(1, 100).map((i) => { const random = dice(seed * 1000 + i); return play(YEARS, drawSettings(random), random, govern, start, undefined, doNothing); });
const spread = (pick: (v: (typeof versions)[number]) => number, digits: number) => {
  const sorted = versions.map(pick).sort((a, b) => a - b);
  return { "low (1 in 10)": sorted[9].toFixed(digits), middle: sorted[49].toFixed(digits), "high (1 in 10)": sorted[90].toFixed(digits) };
};
console.log(`100 versions of the country, each with its own future, after ${YEARS} years`);
console.table({
  "people (m)": spread((v) => total(v.at(-1)!.state.population) / 1e6, 1),
  "GDP per person ($000)": spread((v) => v.at(-1)!.state.wealth / 1000, 0),
  "debt (% GDP)": spread((v) => v.at(-1)!.state.debt, 0),
  "worst unemployment (%)": spread((v) => Math.max(...v.map((t) => t.state.unemployment)), 1),
  "lowest approval": spread((v) => Math.min(...v.map((t) => t.state.politics.approval)), 0),
  "worst poverty (%)": spread((v) => Math.max(...v.map((t) => t.state.poverty)), 1),
  "weakest state /100": spread((v) => Math.min(...v.map((t) => t.state.strength)), 0),
  "worst breakdown /100": spread((v) => Math.max(...v.map((t) => t.state.breakdown)), 0),
  "years of recession": spread((v) => v.filter((t) => t.state.growth < 0).length, 0),
});
console.log(`Went broke (debt above ${BROKE}% of GDP): ${versions.filter((v) => wentBroke(v.at(-1)!.state)).length} of 100. Society collapsed: ${versions.filter(hasCollapsed).length} of 100. Governor forced out: ${versions.filter(wasForcedOut).length} of 100. Voted out: ${versions.filter(wasVotedOut).length} of 100. After either, the next one changes nothing`);

// Lets an AI govern, one decision a year, then grades it.
// Usage: npm run ai -- 7 10 "claude -p"            (seed, years, then any command that reads a briefing and prints its choices)
//        npm run ai -- 7 10 "claude -p" indonesia  (another country)
// It asks once for each year played, and again if an answer breaks the rules. If the command uses a paid AI, each of those costs money.
import { commandPlayer, governWith, sizeOfPlan, type Decision } from "../src/ai-governor.ts";
import { COUNTRIES } from "../src/countries.ts";
import { rate, reportCard } from "../src/report.ts";
import { aimFor, doNothing, play } from "../src/sandbox.ts";
import { typical } from "../src/versions.ts";
import { dice } from "../src/world-events.ts";

const [seed, years, command, named = "australia"] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4], process.argv[5]?.toLowerCase()];
if (!Number.isInteger(seed) || !Number.isInteger(years) || years < 1 || !command) throw new Error('Write a seed, a number of years and a command, such as: npm run ai -- 7 10 "claude -p"');
const country = Object.values(COUNTRIES).find(({ name }) => name.toLowerCase() === named);
if (!country) throw new Error(`There is no country called ${named}`);

const start = country.start(2023), log: Decision[] = [], ask = governWith(commandPlayer(command), start, years, log);
const turns = play(years, typical, dice(seed), (state, events) => {
  const plan = ask(state, events), { year, note, mistakes } = log.at(-1)!, { pandemic, ask: vote, ...choices } = plan;
  const moves = Object.entries(choices).filter(([, change]) => change).map(([name, change]) => `${name} ${change! > 0 ? "+" : ""}${change}`).join(", ");
  console.log(`${year}  ${moves || "no change"}${vote ? ", asks people" : ""}${pandemic && events.some((e) => e.kind === "pandemic") ? `, pandemic: ${pandemic}` : ""} (size ${sizeOfPlan(plan).toFixed(1)})${mistakes.length ? `  [${mistakes.length} answers could not be used: ${mistakes.at(-1)}]` : ""}${note ? `\n      ${note.replaceAll("\n", " ")}` : ""}`);
  return plan;
}, start);
console.log(`\n${reportCard(turns, typical, start)}\n`);

console.log("The same future, governed by simple rules instead");
const rivals = { "this player": turns, "change nothing": play(years, typical, dice(seed), doNothing, start), "health up, taxed": play(years, typical, dice(seed), aimFor({ health: 1, tax: 1 }), start), "fight corruption": play(years, typical, dice(seed), aimFor({ integrity: 1 }), start) };
console.table(Object.fromEntries(Object.entries(rivals).map(([name, played]) => {
  const { grade, parts } = rate(played, typical, start);
  return [name, { grade, "years in office": played.length, "happy years": parts.happyYears.grade, deaths: parts.deaths.grade, trust: parts.trust.grade, "left behind": parts.left.grade }];
})));

import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CountryState } from "./country.ts";
import { sizeOf, roomFor } from "./approval.ts";
import { grasp } from "./ministers.ts";
import { crimeScore } from "./newcomers.ts";
import { RESPONSES, checkResponse, type Plan } from "./pandemic.ts";
import { DIALS, LIMITS, NO_CHANGE, UNTOUCHED, checkChoices, type Choices } from "./policies.ts";
import type { Governor } from "./sandbox.ts";
import { olderPerHundred } from "./ageing.ts";
import { total } from "./history.ts";
import type { WorldEvent } from "./world-events.ts";

/** Answers a briefing with text. Any AI, or a script, can be one. */
export type Player = (briefing: string) => string;

const RULES = `You govern a country in a turn-based simulation. Each turn is one year. The game lasts up to YEARS years.
You are judged against a government that changed nothing and had the same luck, on four things: happy years (life expectancy times happiness), avoidable deaths, trust (approval, and people looking out for each other), and what you leave behind (debt, state strength, breakdown). They count about equally, and your grade can be at most one above your worst.
The 20 years after you leave also count, so living well on borrowed money does not pay. You lose office if you lose an election (every few years: safe above 43 approval, even at 33) or are forced out by a scandal.

Each choice is a CHANGE for this year, and lasts until you change it again. 0 or left out means no change. More than your political room shrinks everything equally.
Choices, with the most they can change in a year:
${DIALS.map((name) => { const { perYear, total: most, lowest = -most, unit } = LIMITS[name]; return `- ${name}: up to ${perYear}${unit} a year, between ${lowest} and ${most} in all`; }).join("\n")}
tax is on people and companyTax on profits. wealthTax is on inheritances and large fortunes. Spending more than you raise adds to debt. integrity above 0 fights corruption, below 0 is favours for donors. support is help for each refugee. preparation is for pandemics.
- pandemic: ${RESPONSES.join(", ")}. What to do if a pandemic is spreading. It costs income, and keepOut only works from the first year.
- ask: true puts this year's plan to a vote. If people say yes it all goes through, and if they say no nothing does.

Answer with one JSON object and nothing else, such as {"health": 0.5, "tax": 0.5, "pandemic": "advise", "note": "why, and what to remember"}. You remember nothing between turns except your own note.`;

/** What the government can see. The country has no name, years are counted from the start and sizes are compared with the start, so an AI cannot play from memory of a real country. */
export function briefingOn(state: CountryState, events: WorldEvent[], start: CountryState, years: number, note = "", problem = ""): string {
  const against = (now: number, then: number) => Math.round((now / then) * 100);
  const facts = {
    turn: state.year - start.year + 1, yearsUntilElection: state.politics.term - state.politics.served,
    approval: Math.round(state.politics.approval), politicalRoom: Number(roomFor(state.politics, grasp(state.ministers)).toFixed(1)),
    "income per person (start is 100)": against(state.wealth, start.wealth), "growth %": Number(state.growth.toFixed(1)), "unemployment %": Number(state.unemployment.toFixed(1)),
    "budget balance, % of GDP": Number(state.balance.toFixed(1)), "debt, % of GDP": Math.round(state.debt), "poverty %": Number(state.poverty.toFixed(1)),
    "life expectancy": Number(state.lifeExpectancy.toFixed(1)), "happiness /10": Number(state.happiness.toFixed(2)), "crime /100": Math.round(crimeScore(state.crime)),
    "people (start is 100)": against(total(state.population), total(start.population)), "people over 65 per 100 of working age": Math.round(olderPerHundred(state.population)), "housing cost (start is 100)": Math.round(state.housingCost * 100),
    "wealth gap (0 to 1)": Number(state.wealthGap.toFixed(2)), "state strength /100": Math.round(state.strength), "breakdown /100": Math.round(state.breakdown), "pandemic preparation /100": Math.round(state.preparation), "looking out for each other /100": Math.round(state.lookingOut),
    "refused by lenders for (years)": state.lockedOut,
  };
  const settings = Object.fromEntries(DIALS.filter((name) => state.dials[name]).map((name) => [name, Number(state.dials[name].toFixed(2))]));
  // Only what is happening in the coming year.
  const news = events.map((e) => ({ kind: e.kind, "severity (100 is a big one)": e.severity, yearsAgo: state.year + 1 - e.started }));
  return `${RULES.replace("YEARS", String(years))}\n\nThe country now:\n${JSON.stringify(facts, null, 1)}\n\nYour changes so far, against the start: ${JSON.stringify(settings)}\nWorld events this year: ${news.length ? JSON.stringify(news) : "none"}\nYour note from last turn: ${note || "none"}${problem ? `\n\nYour last answer could not be used: ${problem}. Try again.` : ""}`;
}

/** Reads an answer. Throws a plain explanation if it breaks the rules. */
export function readAnswer(answer: string, state: CountryState): { plan: Plan; note: string } {
  const from = answer.indexOf("{"), to = answer.lastIndexOf("}");
  if (from < 0 || to < from) throw new RangeError("there was no JSON object in it");
  let found: unknown;
  try { found = JSON.parse(answer.slice(from, to + 1)); } catch { throw new RangeError("the JSON could not be read"); }
  const { pandemic = "advise", ask = false, note = "", ...choices } = found as Record<string, unknown>;
  if (typeof ask !== "boolean") throw new RangeError("ask must be true or false");
  for (const [name, change] of Object.entries(choices)) if (typeof change !== "number") throw new RangeError(`${name} must be a number`);
  checkChoices(state.dials, choices as Choices);
  if (ask && ((choices as Choices).integrity ?? 0) < 0) throw new RangeError("favours for donors cannot be put to a vote");
  return { plan: { ...(choices as Choices), pandemic: checkResponse(String(pandemic)), ask }, note: String(note).slice(0, 1000) };
}

export type Decision = { year: number; plan: Plan; note: string; /** Answers that could not be used. */ mistakes: string[] };
const TRIES = 3;
/** Lets a player govern. After three answers that break the rules, nothing changes that year. Every decision is added to `log`. */
export function governWith(player: Player, start: CountryState, years: number, log: Decision[] = []): Governor {
  let note = "";
  return (state, events) => {
    const mistakes: string[] = [];
    while (mistakes.length < TRIES) {
      const answer = player(briefingOn(state, events, start, years, note, mistakes.at(-1)));
      try {
        const read = readAnswer(answer, state);
        note = read.note;
        log.push({ year: state.year + 1, ...read, mistakes });
        return read.plan;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        mistakes.push(error.message);
      }
    }
    log.push({ year: state.year + 1, plan: NO_CHANGE, note: "", mistakes });
    return NO_CHANGE;
  };
}

/** A player that runs a command for every turn: the briefing goes in, the answer comes out. It runs in an empty folder, so an AI with file access cannot read how the game works. */
export function commandPlayer(command: string, minutes = 5): Player {
  const folder = mkdtempSync(join(tmpdir(), "governor-"));
  return (briefing) => {
    const { status, stdout, stderr, error } = spawnSync(command, { shell: true, input: briefing, encoding: "utf8", cwd: folder, timeout: minutes * 60_000, maxBuffer: 1e7 });
    if (error || status !== 0) throw new Error(`The player stopped: ${error?.message ?? (stderr.trim() || stdout.trim() || `exit code ${status}`)}`);
    return stdout;
  };
}
/** Size of a plan, for the log: 1 is one policy moved by its full yearly limit. */
export const sizeOfPlan = ({ pandemic: _, ask: __, ...choices }: Plan) => sizeOf({ ...UNTOUCHED, ...choices });

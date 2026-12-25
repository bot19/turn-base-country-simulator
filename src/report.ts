import { australiaIn, australiaRules } from "./australia.ts";
import type { Attempt } from "./chance.ts";
import type { CountryState } from "./country.ts";
import { happyYears } from "./happiness.ts";
import { mean, sum } from "./history.ts";
import { tollIn } from "./pandemic.ts";
import { DIALS, LIMITS, NO_CHANGE, type Dials } from "./policies.ts";
import { playYear, type Turn } from "./sandbox.ts";
import { nextMinisters } from "./ministers.ts";
import { governorOut } from "./scandal.ts";
import { COLLAPSE, PRESSURES, YEARS_REFUSED, pressuresOn, type Pressures } from "./society.ts";
import { typical, type Settings } from "./versions.ts";
import { VULNERABILITY } from "./world-events.ts";

/** Years of calm after the report in which nobody changes anything. They show what a government leaves behind, so living well on borrowed money does not look good. */
const LEGACY = 20;
/** Lowest % more (or fewer) happy years than changing nothing that earns each grade. Assumed. */
const GRADES = [["A", 2], ["B", 0.5], ["C", -0.5], ["D", -2]] as const;
export const gradeOf = (gain: number) => GRADES.find(([, least]) => gain >= least)?.[0] ?? "E";

export type Rating = {
  grade: string;
  /** % more happy years than a government that changed nothing, with the same luck. */
  gain: number;
  happyYears: number;
  ifNothingChanged: number;
};

/** Average happy years so far and over the calm years that follow. */
function lifeUnder(states: CountryState[], settings: Settings, start: CountryState) {
  const rules = australiaRules(settings, start.year), after: CountryState[] = [];
  for (let state = states.at(-1)!; after.length < LEGACY; after.push(state)) state = playYear(state, [], settings, rules, NO_CHANGE);
  return mean([...states, ...after].map(happyYears));
}

/** Compares a government with one that changes nothing and meets the same world events. */
export function rate(turns: Turn[], settings: Settings = typical, start = australiaIn(2023)): Rating {
  const rules = australiaRules(settings, start.year), nothing: CountryState[] = [];
  let state = start;
  for (const { events, rolls } of turns) nothing.push(state = playYear(state, events, settings, rules, NO_CHANGE, rolls));
  const happy = lifeUnder(turns.map((t) => t.state), settings, start), ifNothingChanged = lifeUnder(nothing, settings, start);
  const gain = (happy / ifNothingChanged - 1) * 100;
  return { grade: gradeOf(gain), gain, happyYears: happy, ifNothingChanged };
}

const WORRIES: Record<keyof Pressures, (s: CountryState) => string> = {
  joblessness: (s) => `mass unemployment: ${s.unemployment.toFixed(0)}% out of work`,
  poverty: (s) => `deep poverty: ${s.poverty.toFixed(0)}% cannot afford a decent life`,
  crime: (s) => `crime ${((s.crime - 1) * 100).toFixed(0)}% above the start`,
  distrust: (s) => `trust runs out: approval ${s.politics.approval.toFixed(0)}`,
  broke: (s) => `lenders lose faith: debt ${s.debt.toFixed(0)}% of GDP`,
  wealthGap: (s) => `wealth gap reaches ${s.wealthGap.toFixed(2)}`,
};
/** A pressure is worth reporting once it is this strong. */
const STRONG = 0.4;
/** World events at least this severe are worth reporting, if they hurt this country at all. */
const SEVERE = 50;
/** Below this, the state is losing its grip, which is worth reporting. */
const WEAK = 50;
const pressures = (s: CountryState) => pressuresOn({ ...s, approval: s.politics.approval });

/** What happened along the way, in order: big choices, world shocks, each problem as it turned serious, and going broke. */
export function whatLedHere(turns: Turn[], start = australiaIn(2023)): { year: number; what: string }[] {
  const found: { year: number; what: string }[] = [], seen = new Set<string>();
  const note = (key: string, year: number, what: string) => { if (!seen.has(key)) { seen.add(key); found.push({ year, what }); } };
  const scandals = turns.filter((t) => t.state.scandal?.exposed === 1).length;
  let ministers = start.ministers;
  for (const { state, events } of turns) {
    const { year } = state;
    for (const name of DIALS) if (Math.abs(state.dials[name]) >= LIMITS[name].perYear / 2 - 1e-9) note(name, year, describe(name, turns.at(-1)!.state.dials) + triesIn(turns, name));
    for (const e of events) if (e.started === year && VULNERABILITY.AUS.exposure[e.kind] > 0 && e.kind !== "resourceBoom" && e.severity >= SEVERE) note(`${e.kind}${year}`, year, `world event: ${e.kind.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`)}, severity ${e.severity}${e.kind === "pandemic" ? tollFrom(turns, year) : ""}`);
    if (state.lockedOut === YEARS_REFUSED) note(`default${year}`, year, "broke: lenders refuse, debts go unpaid, spending is cut by force");
    if (state.scandal?.exposed === 1) note("scandal", year, `scandal: favours for donors come out, ${scandals === 1 ? "the only time" : `the first of ${scandals} times`}`);
    if (state.scandal?.forcedOut === 1) note(`out${year}`, year, `${governorOut(state) ? "you are" : "a minister is"} forced out over the scandal${state.scandal.jailed === 1 ? " and jailed" : ""}${governorOut(state) ? "" : `; the replacement is ${state.ministers > nextMinisters(ministers, 0) ? "better" : "worse"}`}`);
    ministers = state.ministers;
    if (state.strength < WEAK) note("weak", year, `the state loses its grip: strength ${state.strength.toFixed(0)}, down from ${start.strength.toFixed(0)}`);
    for (const name of Object.keys(PRESSURES) as (keyof Pressures)[]) if (pressures(state)[name] >= STRONG) note(`worry ${name}`, year, WORRIES[name](state));
  }
  return found;
}
/** What the pandemic that began in `year` did, over all the years it killed, and on reopening. */
const tollFrom = (turns: Turn[], year: number) => {
  const states = turns.filter((t) => t.state.year >= year && t.events.some((e) => e.kind === "pandemic" && e.started === year)).map((t) => t.state), years = states.flatMap((s) => s.pandemic ?? []);
  return years.length ? `; ${tollIn(years, sum(states.map((s) => s.reopened)))}` : "";
};
/** How often each hard thing worked. */
const TRIES: Partial<Record<keyof Dials, { what: string; in: (s: CountryState) => Attempt | undefined }>> = {
  integrity: { what: "the fight", in: (s) => s.cleanUp }, building: { what: "projects", in: (s) => s.buildTry }, industry: { what: "the help", in: (s) => s.industryTry },
};
const triesIn = (turns: Turn[], name: keyof Dials) => {
  const kind = TRIES[name], tried = turns.flatMap(({ state }) => kind?.in(state) ?? []);
  return tried.length ? `; ${kind!.what} worked in ${tried.filter((t) => t.worked === 1).length} of ${tried.length} years` : "";
};
const describe = (name: keyof Dials, dials: Dials) => name === "integrity"
  ? `government starts ${dials.integrity < 0 ? "doing favours for donors" : "fighting corruption"}, now ${Math.abs(dials.integrity).toFixed(1)} of ${LIMITS.integrity.total} steps`
  : `government starts moving ${name}, now ${Math.abs(dials[name]).toFixed(LIMITS[name].perYear < 0.5 ? 2 : 1)}${LIMITS[name].unit} ${dials[name] < 0 ? "below" : "above"} the start`;

/** The report card shown when society collapses, the governor is forced out, or the game ends. */
export function reportCard(turns: Turn[], settings: Settings = typical, start = australiaIn(2023)): string {
  const { state } = turns.at(-1)!, { grade, gain } = rate(turns, settings, start), down = state.breakdown >= COLLAPSE;
  return [
    `${governorOut(state) ? "GAME OVER, YOU WERE FORCED OUT" : down ? "SOCIETY HAS COLLAPSED" : "HOW YOU GOVERNED"}: ${state.year}, year ${turns.length}`, "",
    "What led here", ...whatLedHere(turns, start).map(({ year, what }) => `  ${year}  ${what}`), "",
    `Your rating: ${grade}. People had ${Math.abs(gain).toFixed(1)}% ${gain < 0 ? "fewer" : "more"} happy years than if you had changed nothing,`,
    `counting the ${LEGACY} years you leave behind.`,
  ].join("\n");
}

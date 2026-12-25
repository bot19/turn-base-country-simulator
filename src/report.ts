import { australiaIn } from "./australia.ts";
import { COUNTRIES } from "./countries.ts";
import type { Attempt } from "./chance.ts";
import type { CountryState } from "./country.ts";
import { happyYears } from "./happiness.ts";
import { mean, sum } from "./history.ts";
import { tollIn } from "./pandemic.ts";
import { ageOneYear } from "./population.ts";
import { DIALS, LIMITS, NO_CHANGE, type Dials } from "./policies.ts";
import { lostElection, playYear, type Turn } from "./sandbox.ts";
import { nextMinisters } from "./ministers.ts";
import { governorOut } from "./scandal.ts";
import { BROKE, COLLAPSE, PRESSURES, YEARS_REFUSED, pressuresOn, type Pressures } from "./society.ts";
import { typical, type Settings } from "./versions.ts";

/** Years of calm after the report in which nobody changes anything. They show what a government leaves behind, so living well on borrowed money does not look good. */
const LEGACY = 20;
/** Worst first, so a grade's place in the list is what it is worth: E is 0, A is 4. */
const GRADES = ["E", "D", "C", "B", "A"] as const;
export type Grade = (typeof GRADES)[number];
/** The four things a government is judged on, and the lowest change against changing nothing that earns an A, B, C and D. Assumed. */
export const DIMENSIONS = {
  /** % more happy years. */
  happyYears: { name: "Happy years", least: [2, 0.5, -0.5, -2] },
  /** % fewer deaths among the same people. */
  deaths: { name: "Avoidable deaths", least: [0.44, 0.11, -0.11, -0.44] },
  /** Points out of 100. */
  trust: { name: "Trust", least: [4, 1, -1, -4] },
  /** Average of debt, state strength and breakdown on the last day, each counted in `STEP`s. */
  left: { name: "What is left behind", least: [2, 0.5, -0.5, -2] },
} as const;
export type Dimension = keyof typeof DIMENSIONS;
const NAMES = Object.keys(DIMENSIONS) as Dimension[];
/** How much better each must be to count as 1: % of GDP for debt, points for the others. Assumed. */
const STEP = { debt: 10, strength: 5, breakdown: 5 };
export const gradeOf = (change: number, dimension: Dimension = "happyYears"): Grade => GRADES[4 - DIMENSIONS[dimension].least.filter((least) => change < least).length];
/** The average grade with halves rounded down, but never more than one above the worst, so nothing can pay for a failure.
 * `heldBy` is the worst dimensions, if they are what stopped it being higher, and `average` is what it would have been. */
export function overall(grades: Record<Dimension, Grade>): { grade: Grade; average: Grade; heldBy: Dimension[] } {
  const worth = (name: Dimension) => GRADES.indexOf(grades[name]), worst = Math.min(...NAMES.map(worth));
  const average = Math.ceil(mean(NAMES.map(worth)) - 0.5), most = worst + 1;
  return { grade: GRADES[Math.min(average, most)], average: GRADES[average], heldBy: average > most ? NAMES.filter((name) => worth(name) === worst) : [] };
}

/** The best overall grade for a governor who was forced out over a scandal, however well the rest went. */
const DISGRACED = "D";

export type Rating = {
  /** Overall. */
  grade: Grade;
  /** The average of the four grades, before the worst one limits it, and what limited it, if anything did. */
  average: Grade;
  heldBy: Dimension[];
  /** Grade in each dimension, and the change against changing nothing in the units of `DIMENSIONS`. */
  parts: Record<Dimension, { grade: Grade; change: number }>;
  /** People saved, over the same years as happy years. Below zero if lost. */
  livesSaved: number;
  /** Last day compared with changing nothing. Above zero is more. `broke` is how many more times it went broke. */
  left: { debt: number; strength: number; breakdown: number; broke: number };
  /** % more happy years than a government that changed nothing, with the same luck. */
  gain: number;
  happyYears: number;
  ifNothingChanged: number;
  /** Whether being forced out over a scandal lowered the overall grade. */
  disgraced: boolean;
};

/** The years so far and the calm years that follow. */
function withLegacy(states: CountryState[], settings: Settings, start: CountryState) {
  const rules = COUNTRIES[start.code].rules(settings, start.year), after: CountryState[] = [];
  for (let state = states.at(-1)!; after.length < LEGACY; after.push(state)) state = playYear(state, [], settings, rules, NO_CHANGE);
  return [...states, ...after];
}

/** Deaths avoided by one government against another over the same years, and the other's deaths. Each year both governments' death rates
 * meet the same people, those in the other's country, so migration and ageing do not count. Leaves out babies born that year. */
export function deathsAvoided(states: CountryState[], other: CountryState[], start: CountryState): { avoided: number; deaths: number } {
  const dying = (rates: CountryState[]) => sum(rates.map((s, i) => ageOneYear((other[i - 1] ?? start).population, s.mortality).deaths)), deaths = dying(other);
  return { avoided: deaths - dying(states), deaths };
}
/** How often it went broke by the end of this year, counting debt that lenders will refuse next year. */
const timesBroke = (s: CountryState) => s.defaults + Number(s.debt > BROKE);
/** How far people trust the government and each other, out of 100. */
const trust = (s: CountryState) => (s.politics.approval + s.lookingOut) / 2;

/** Compares a government with one that changes nothing and meets the same world events. */
export function rate(turns: Turn[], settings: Settings = typical, start = australiaIn(2023)): Rating {
  const rules = COUNTRIES[start.code].rules(settings, start.year), nothing: CountryState[] = [];
  let state = start;
  for (const { events, rolls } of turns) nothing.push(state = playYear(state, events, settings, rules, NO_CHANGE, rolls));
  const ours = withLegacy(turns.map((t) => t.state), settings, start), theirs = withLegacy(nothing, settings, start);
  const average = (pick: (s: CountryState) => number) => [ours, theirs].map((states) => mean(states.map(pick)));
  const [happy, ifNothingChanged] = average(happyYears), gain = (happy / ifNothingChanged - 1) * 100;
  const { avoided, deaths } = deathsAvoided(ours, theirs, start), [trusted, usualTrust] = average(trust);
  const end = turns.at(-1)!.state, usual = nothing.at(-1)!;
  const left = { debt: end.debt - usual.debt, strength: end.strength - usual.strength, breakdown: end.breakdown - usual.breakdown, broke: timesBroke(end) - timesBroke(usual) };
  const changes: Record<Dimension, number> = {
    happyYears: gain, deaths: (avoided / deaths) * 100, trust: trusted - usualTrust,
    left: mean([-left.debt / STEP.debt, left.strength / STEP.strength, -left.breakdown / STEP.breakdown]),
  };
  // Going broke halves the debt, which must not look like a success.
  const grades = Object.fromEntries(NAMES.map((name) => [name, name === "left" && left.broke > 0 ? "E" : gradeOf(changes[name], name)])) as Record<Dimension, Grade>;
  const parts = Object.fromEntries(NAMES.map((name) => [name, { grade: grades[name], change: changes[name] }])) as Rating["parts"];
  const all = overall(grades), disgraced = governorOut(end) && GRADES.indexOf(all.grade) > GRADES.indexOf(DISGRACED);
  return { ...all, grade: disgraced ? DISGRACED : all.grade, disgraced, parts, livesSaved: avoided, left, gain, happyYears: happy, ifNothingChanged };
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
/** Points a state that was already weak must lose before it is news. Assumed. */
const LOST = 5;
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
    for (const e of events) if (e.started === year && COUNTRIES[state.code].vulnerability.exposure[e.kind] > 0 && e.kind !== "resourceBoom" && e.severity >= SEVERE) note(`${e.kind}${year}`, year, `world event: ${e.kind.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`)}, severity ${e.severity}${e.kind === "pandemic" ? tollFrom(turns, year) : e.kind === "disaster" ? `; ${Math.round(state.disasterLost).toLocaleString("en-AU")} people died, smoke included` : ""}`);
    if (lostElection(state)) note(`election${year}`, year, `election lost: approval ${state.politics.approval.toFixed(0)}, with a ${state.election!.chance.toFixed(0)}% chance of winning`);
    if (state.vote) note(`vote${year}`, year, `people vote ${state.vote.worked ? "to share the cost" : "no, so nothing changes"}: ${voteShare(state)}% yes`);
    if (state.lockedOut === YEARS_REFUSED) note(`default${year}`, year, "broke: lenders refuse, debts go unpaid, spending is cut by force");
    if (state.scandal?.exposed === 1) note("scandal", year, `scandal: favours for donors come out, ${scandals === 1 ? "the only time" : `the first of ${scandals} times`}`);
    if (state.scandal?.forcedOut === 1) note(`out${year}`, year, `${governorOut(state) ? "you are" : "a minister is"} forced out over the scandal${state.scandal.jailed === 1 ? " and jailed" : ""}${governorOut(state) ? "" : `; the replacement is ${state.ministers > nextMinisters(ministers, 0) ? "better" : "worse"}`}`);
    ministers = state.ministers;
    if (state.strength < Math.min(WEAK, start.strength - LOST)) note("weak", year, `the state loses its grip: strength ${state.strength.toFixed(0)}, down from ${start.strength.toFixed(0)}`);
    for (const name of Object.keys(PRESSURES) as (keyof Pressures)[]) if (pressures(state)[name] >= STRONG) note(`worry ${name}`, year, WORRIES[name](state));
  }
  return found;
}
/** Share who said yes. The campaign can move it, so it always agrees with the result. */
const voteShare = ({ vote }: CountryState) => (vote!.worked ? Math.max(vote!.yes, 50.1) : Math.min(vote!.yes, 49.9)).toFixed(0);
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

/** "3.0% of GDP more debt", or "the same debt" if the difference would round to nothing. */
const compared = (change: number, unit: string, what: string, [more, less] = ["more", "less"], digits = 1) =>
  Number(Math.abs(change).toFixed(digits)) === 0 ? `the same ${what}` : `${Math.abs(change).toFixed(digits)}${unit} ${change < 0 ? less : more} ${what}`;
/** What each grade is for, in plain words. */
function reasons({ parts, livesSaved, left }: Rating): Record<Dimension, string> {
  const lives = Math.round(Math.abs(livesSaved) / 100) * 100;
  return {
    happyYears: compared(parts.happyYears.change, "%", "happy years", ["more", "fewer"]),
    deaths: lives === 0 ? "about as many deaths" : `about ${lives.toLocaleString("en-AU")} lives ${livesSaved < 0 ? "lost" : "saved"}: ${compared(-parts.deaths.change, "%", "deaths", ["more", "fewer"], 2)}`,
    trust: compared(parts.trust.change, " points", "trust in government and each other"),
    left: `${left.broke > 0 ? "went broke more often; " : ""}${[compared(left.debt, "% of GDP", "debt", undefined, 0), compared(left.strength, " points", "state strength", undefined, 0), compared(left.breakdown, " points", "breakdown", undefined, 0)].join(", ")}`,
  };
}
/** The four grades as a small table, then what held the overall grade down, if anything did. */
function ratingLines(rating: Rating): string[] {
  const why = reasons(rating), { grade, average, heldBy, parts } = rating, wide = Math.max(...NAMES.map((name) => DIMENSIONS[name].name.length));
  const held = heldBy.map((name) => DIMENSIONS[name].name.toLowerCase()).join(" and ");
  return [
    `Your rating: ${grade}, compared with changing nothing and having the same luck`,
    ...NAMES.map((name) => `  ${DIMENSIONS[name].name.padEnd(wide)}  ${parts[name].grade}  ${why[name]}`),
    ...(rating.disgraced ? [`You were forced out over a scandal, so the overall grade is ${DISGRACED} at best.`] : []),
    ...(held && !rating.disgraced ? [`Held down by ${held}: the four average ${average}, but the overall grade is at most one above the worst.`] : []),
    `The first three count the ${LEGACY} years you leave behind. The last is your final day.`,
  ];
}

/** What the grades miss: people from elsewhere who were given safety, or not, because of the governor. */
function refuge(turns: Turn[]): string[] {
  const people = Math.round(sum(turns.map(({ state }) => state.dials.refugees))) * 1000;
  return people ? [`Not in the grades: safety for about ${Math.abs(people).toLocaleString("en-AU")} ${people > 0 ? "more" : "fewer"} refugees than if nothing had changed.`] : [];
}

/** The report card shown when society collapses, the governor is forced out, or the game ends. */
export function reportCard(turns: Turn[], settings: Settings = typical, start = australiaIn(2023)): string {
  const { state } = turns.at(-1)!, down = state.breakdown >= COLLAPSE;
  return [
    `${governorOut(state) ? "GAME OVER, YOU WERE FORCED OUT" : lostElection(state) ? "GAME OVER, YOU LOST THE ELECTION" : down ? "SOCIETY HAS COLLAPSED" : "HOW YOU GOVERNED"}: ${state.year}, year ${turns.length}`, "",
    "What led here", ...whatLedHere(turns, start).map(({ year, what }) => `  ${year}  ${what}`), "",
    ...ratingLines(rate(turns, settings, start)), ...refuge(turns),
  ].join("\n");
}

import { USUAL_MIGRATION, australiaIn } from "./australia.ts";
import { COUNTRIES } from "./countries.ts";
import { rollsAfter, type Rolls } from "./chance.ts";
import { stepCountry, type CountryRules, type CountryState } from "./country.ts";
import { governorOut } from "./scandal.ts";
import type { Plan } from "./pandemic.ts";
import { BROKE, COLLAPSE } from "./society.ts";
import { DIALS, LIMITS, NO_CHANGE } from "./policies.ts";
import type { Settings } from "./versions.ts";
import type { BySex } from "./history.ts";
import { warRefugees } from "./wars.ts";
import { dice, rollDisaster, rollEvents, shareRegained, shockOn, withMining, type WorldEvent } from "./world-events.ts";

/** Migration and price rises in an ordinary year, in the long run. The price rise is assumed. */
export const ORDINARY = { netMigration: USUAL_MIGRATION, prices: 2.5 };

/** GDP per person in a typical rich country: the United States, Canada, Britain, New Zealand and Germany in 2023, growing as they did from 2010. */
export const rivalIncome = (year: number) => 59_900 * 1.012 ** (year - 2023);

/** `rolls` is the year's luck, kept so that another government can be compared fairly. */
export type Turn = { state: CountryState; events: WorldEvent[]; rolls?: Rolls };

/** Whoever runs the country: sees it as it stands and the coming year's world events, such as a pandemic, then chooses. */
export type Governor = (state: CountryState, events: WorldEvent[]) => Plan;
export const doNothing: Governor = () => NO_CHANGE;
const isNothing = ({ pandemic = "advise", ask: _, ...choices }: Plan) => pandemic === "advise" && Object.values(choices).every((change) => !change);
/** Keeps asking until every policy named is where it wants it, however long that takes. Meets every pandemic with the same response. With `ask`, puts it to a vote whenever people can be asked. */
export const aimFor = (target: Plan) => ({ dials }: Pick<CountryState, "dials">): Plan => ({ ...(target.pandemic && { pandemic: target.pandemic }), ...(target.ask && { ask: true }), ...Object.fromEntries(DIALS.filter((name) => name in target).map((name) => {
  const gap = target[name]! - dials[name], { perYear } = LIMITS[name];
  return [name, Math.abs(gap) < 1e-9 ? 0 : Math.min(Math.max(gap, -perYear), perYear)];
})) });

/** Whether the country has ever run out of lenders. The game goes on: see `lend` in society.ts. */
export const wentBroke = (state: CountryState) => state.defaults > 0 || state.debt > BROKE;

/** After a collapse, the score must fall below this before another can count as a new one. */
const RECOVERED = 50;
/** The years in which society collapsed. */
export const collapsesIn = (turns: Turn[]): number[] => {
  let down = false;
  return turns.flatMap(({ state: { breakdown, year } }) => {
    if (down) { down = breakdown >= RECOVERED; return []; }
    down = breakdown >= COLLAPSE;
    return down ? [year] : [];
  });
};
export const hasCollapsed = (turns: Turn[]) => collapsesIn(turns).length > 0;

/** Plays one year with the world events given, and average luck unless `rolls` are given too. `usualMortality` is the year's death rates had the government changed nothing. */
export function playYear(state: CountryState, events: WorldEvent[], settings: Settings, rules: CountryRules, plan: Plan, rolls?: Rolls, usualMortality?: BySex): CountryState {
  const year = state.year + 1, { vulnerability, migration, takesRefugees } = COUNTRIES[state.code];
  const shock = shockOn(withMining(vulnerability, state.mining), events, year, settings.shockStrength, shareRegained(state.wealth));
  return stepCountry(state, { netMigration: migration(year) * shock.migration, prices: ORDINARY.prices, shock, rivalIncome: rivalIncome(year), wars: takesRefugees ? warRefugees(events, year, settings) : undefined, rolls, usualMortality }, rules, plan);
}

/** Whether the governor was forced out over a scandal. */
export const wasForcedOut = (turns: Turn[]) => turns.some((t) => governorOut(t.state));

/** Whether the government lost an election this year. */
export const lostElection = (state: CountryState) => state.election?.worked === 0;
/** Whether it ever lost one. */
export const wasVotedOut = (turns: Turn[]) => turns.some((t) => lostElection(t.state));

/** Whoever watches the game decides what happens when society collapses. */
export type OnCollapse = (turns: Turn[]) => "continue" | "end";

/** Plays a country forward, Australia from 2023 unless `start` says otherwise. `random` is for world events, which also settle each year's luck, so every governor can face the same future. The game pauses for `onCollapse` when society collapses.
 * It ends when a scandal forces the governor out or an election is lost, unless there is a `successor` to play on. */
export function play(
  years: number, settings: Settings, random: () => number, govern: Governor = doNothing, start = australiaIn(2023), onCollapse: OnCollapse = () => "continue", successor?: Governor,
): Turn[] {
  const rules = COUNTRIES[start.code].rules(settings, start.year);
  const turns: Turn[] = [];
  let state = start, governor = govern, events: WorldEvent[] = [], last = 0;
  // The same country and luck, had this government changed nothing. Only needed once it changes something.
  let unchanged: CountryState | undefined;
  const next = () => (last = random());
  for (let i = 0; i < years; i++) {
    events = rollEvents(events, state.year + 1, next);
    const rolls = rollsAfter(last);
    events = rollDisaster(events, state.year + 1, dice(last * 2 ** 32 + 1), settings.disasterGrowth);
    const plan = governor(state, events);
    if (unchanged || !isNothing(plan)) unchanged = playYear(unchanged ?? state, events, settings, rules, NO_CHANGE, rolls);
    state = playYear(state, events, settings, rules, plan, rolls, unchanged?.mortality);
    turns.push({ state, events, rolls });
    if (collapsesIn(turns).at(-1) === state.year && onCollapse(turns) === "end") break;
    if (governorOut(state) || lostElection(state)) {
      if (!successor) break;
      governor = successor;
      unchanged = undefined; // the next one is not blamed for this one's deaths
    }
  }
  return turns;
}

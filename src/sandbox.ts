import { USUAL_MIGRATION, australiaIn, australiaRules, ordinaryMigration } from "./australia.ts";
import { stepCountry, type CountryState } from "./country.ts";
import { DIALS, LIMITS, NO_CHANGE, type Choices } from "./policies.ts";
import type { Settings } from "./versions.ts";
import { warRefugees } from "./wars.ts";
import { VULNERABILITY, rollEvents, shockOn, withMining, type WorldEvent } from "./world-events.ts";

/** Migration and price rises in an ordinary year, in the long run. The price rise is assumed. */
export const ORDINARY = { netMigration: USUAL_MIGRATION, prices: 2.5 };

/** GDP per person in a typical rich country: the United States, Canada, Britain, New Zealand and Germany in 2023, growing as they did from 2010. */
export const rivalIncome = (year: number) => 59_900 * 1.012 ** (year - 2023);

/** Debt (% of GDP) at which nobody will lend any more and the game ends. Assumed: a little above Japan, the most indebted rich country. */
export const BROKE = 250;
export const isBroke = (state: CountryState) => state.debt > BROKE;

export type Turn = { state: CountryState; events: WorldEvent[] };

/** Whoever runs the country: sees it as it stands, then chooses for the coming year. */
export type Governor = (state: CountryState) => Choices;
export const doNothing: Governor = () => NO_CHANGE;
/** Keeps asking until every policy named is where it wants it, however long that takes. */
export const aimFor = (target: Choices): Governor => ({ dials }) => Object.fromEntries(DIALS.filter((name) => name in target).map((name) => {
  const gap = target[name]! - dials[name], { perYear } = LIMITS[name];
  return [name, Math.abs(gap) < 1e-9 ? 0 : Math.min(Math.max(gap, -perYear), perYear)];
}));

/** Plays Australia forward from 2023, stopping early if it goes broke. `random` is for world events only, so every governor can face the same future. */
export function play(
  years: number, settings: Settings, random: () => number, govern: Governor = doNothing, start = australiaIn(2023),
): Turn[] {
  const rules = australiaRules(settings, start.year);
  const turns: Turn[] = [];
  let state = start, events: WorldEvent[] = [];
  for (let i = 0; i < years; i++) {
    const year = state.year + 1;
    events = rollEvents(events, year, random);
    const shock = shockOn(withMining(VULNERABILITY.AUS, state.mining), events, year, settings.shockStrength);
    state = stepCountry(state, { netMigration: ordinaryMigration(year) * shock.migration, prices: ORDINARY.prices, shock, rivalIncome: rivalIncome(year), wars: warRefugees(events, year, settings) }, rules, govern(state));
    turns.push({ state, events });
    if (isBroke(state)) break;
  }
  return turns;
}

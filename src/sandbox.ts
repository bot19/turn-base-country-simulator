import { australiaIn, australiaRules } from "./australia.ts";
import { stepCountry, type CountryState } from "./country.ts";
import type { Settings } from "./versions.ts";
import { VULNERABILITY, rollEvents, shockOn, type WorldEvent } from "./world-events.ts";

/** Migration and price rises in an ordinary year. Assumed. */
export const ORDINARY = { netMigration: 230_000, prices: 2.5 };

export type Turn = { state: CountryState; events: WorldEvent[] };

/** Plays Australia forward from 2023 with random world events. */
export function play(years: number, settings: Settings, random: () => number, start = australiaIn(2023)): Turn[] {
  const rules = australiaRules(settings);
  const turns: Turn[] = [];
  let state = start, events: WorldEvent[] = [];
  for (let i = 0; i < years; i++) {
    const year = state.year + 1;
    events = rollEvents(events, year, random);
    const shock = shockOn(VULNERABILITY.AUS, events, year, settings.shockStrength);
    state = stepCountry(state, { netMigration: ORDINARY.netMigration * shock.migration, prices: ORDINARY.prices, shock }, rules);
    turns.push({ state, events });
  }
  return turns;
}

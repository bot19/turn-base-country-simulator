import { chanceOf } from "./chance.ts";
import { USUAL_STRENGTH } from "./strength.ts";

/** Speaking up, out of 100: how much people object to corruption and how safe it is to say so. Part of a country's culture, and separate from
 * state strength: Singapore is honest but quiet. Australia's score in the 2026 World Press Freedom Index, used for every start year. */
export const USUAL_SPEAKING_UP = 75;
/** Points of it that go with each point of state strength, judged by eye from seven countries. See docs/links.md. */
const HAND_IN_HAND = 0.55;
/** Where people settle in the end, living with a state this honest. */
export const settledSpeakingUp = (strength: number) => Math.min(Math.max(USUAL_SPEAKING_UP + HAND_IN_HAND * (strength - USUAL_STRENGTH), 0), 100);

export type ScandalRules = {
  /** Favours are easier to hide than to find: the usual chance is multiplied by this for each step of them. */
  exposure: number;
  /** Approval points lost by one scandal over one step of favours, where people speak up as much as in Australia. */
  scandalCost: number;
  /** Share of the gap closed each year as people get used to corruption, or find their voice again. */
  habit: number;
};

export const nextSpeakingUp = (now: number, strength: number, rules: ScandalRules) => now + rules.habit * (settledSpeakingUp(strength) - now);

/** Chance out of 100 that favours come out this year. Outspoken people and honest watchdogs both raise it. `favours` is in steps. */
export const exposureChance = (favours: number, now: { speakingUp: number; strength: number }, rules: ScandalRules) =>
  Math.min(rules.exposure * favours * chanceOf(now.speakingUp, 100 - now.strength), 100);
/** Approval points a scandal costs. A free press spreads the news further, and bigger favours cause more anger. */
export const scandalSize = (favours: number, speakingUp: number, rules: ScandalRules) => (rules.scandalCost * favours * speakingUp) / USUAL_SPEAKING_UP;

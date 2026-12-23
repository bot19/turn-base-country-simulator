import { attempt, chanceOf, type Rolls } from "./chance.ts";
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
  /** How readily leaders are forced out: the usual chance is multiplied by this for a first scandal, and by four times this for a second soon after. */
  forceOut: number;
  /** Chance that a leader who is forced out also goes to jail, in a state of full strength. */
  jail: number;
  /** Points of state strength won when a leader is jailed, because everyone sees that the law applies to them. */
  jailLesson: number;
  /** Approval points won by one step of fighting corruption in a year when it works, where people speak up as much as in Australia. */
  cleanUpPride: number;
  /** Share of the gap closed each year as people get used to corruption, or find their voice again. */
  habit: number;
};

export const nextSpeakingUp = (now: number, strength: number, rules: ScandalRules) => now + rules.habit * (settledSpeakingUp(strength) - now);

/** Chance out of 100 that favours come out this year. Outspoken people and honest watchdogs both raise it. `favours` is in steps. */
export const exposureChance = (favours: number, now: { speakingUp: number; strength: number }, rules: ScandalRules) =>
  Math.min(rules.exposure * favours * chanceOf(now.speakingUp, 100 - now.strength), 100);
/** Approval points a scandal costs. A free press spreads the news further, and bigger favours cause more anger. */
export const scandalSize = (favours: number, speakingUp: number, rules: ScandalRules) => (rules.scandalCost * favours * speakingUp) / USUAL_SPEAKING_UP;
/** Approval points won by a year of fighting corruption that worked. */
export const prideIn = (effort: number, speakingUp: number, rules: ScandalRules) => (rules.cleanUpPride * effort * speakingUp) / USUAL_SPEAKING_UP;

/** Share of old scandals people stop holding against a leader each year. Assumed. */
const FORGETTING = 0.2;
/** Years a new leader in a state like Australia's is watched too closely to do favours. Fewer where the state is weak. Assumed. */
const WATCHED = 5;
export type Scandal = {
  /** Chance out of 100 that favours came out this year, and 1 if they did or 0 if not. */
  chance: number; exposed: number;
  /** Share of the favours that stop next year because of it. */
  stopped: number;
  /** 1 if it brought down the leader, and 1 if they went to jail. The game goes on under the next leader. */
  forcedOut: number; jailed: number;
};
/** What this year's favours lead to. Everything after the first step needs people who object and courts that work, so in a corrupt state often nothing happens. */
export function scandalFrom(favours: number, now: { speakingUp: number; strength: number; recentScandals: number }, rules: ScandalRules, rolls?: Rolls): Scandal & { recentScandals: number; watched: number } {
  const chance = exposureChance(favours, now, rules), exposed = attempt(chance, rolls?.scandal), recentScandals = now.recentScandals * (1 - FORGETTING) + exposed;
  const justice = chanceOf(now.speakingUp, 100 - now.strength);
  const forcedOut = exposed * attempt(Math.min(rules.forceOut * recentScandals ** 2 * justice, 100), rolls?.forcedOut);
  const jailed = forcedOut * attempt(rules.jail * now.strength, rolls?.jailed);
  const fresh = forcedOut === 1; // a new leader does not carry the old one's scandals
  return { chance, exposed, stopped: exposed * (forcedOut + (1 - forcedOut) * (justice / 100)), forcedOut, jailed,
    recentScandals: fresh ? 0 : recentScandals, watched: fresh ? Math.max(Math.round((WATCHED * now.strength) / USUAL_STRENGTH), 1) : 0 };
}
/** The most favours a government can do this year, in steps, after last year's scandal. */
export const favoursLeft = (before: { favours: number; stopped: number; watched: number }) =>
  before.watched > 0 ? 0 : before.stopped > 0 ? before.favours * (1 - before.stopped) : Infinity;

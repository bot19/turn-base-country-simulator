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
  /** Chance that a first scandal over one step of favours lands on the governor, not a minister. It grows with the favours and with recent scandals. */
  blameTop: number;
  /** How readily whoever is blamed is forced out: the usual chance is multiplied by this for a first scandal, and by four times this for a second soon after. */
  forceOut: number;
  /** Chance that someone who is forced out also goes to jail, in a state of full strength. */
  jail: number;
  /** Points of state strength won when someone powerful is jailed, because everyone sees that the law applies to them. */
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

/** Share of old scandals people stop holding against a government each year. Assumed. */
const FORGETTING = 0.2;
/** Years after someone falls that a government in a state like Australia's is watched too closely to do favours. Fewer where the state is weak. Assumed. */
const WATCHED = 5;
export type Scandal = {
  /** Chance out of 100 that favours came out this year, and 1 if they did or 0 if not. */
  chance: number; exposed: number;
  /** Share of the favours that stop next year because of it. */
  stopped: number;
  /** 1 if the governor is blamed, 0 if it is a minister. */
  governor: number;
  /** 1 if whoever is blamed is forced out, and 1 if they go to jail. If it is the governor, the game is over: see `play`. */
  forcedOut: number; jailed: number;
};
/** What this year's favours lead to. Everything after the first step needs people who object and courts that work, so in a corrupt state often nothing happens. */
export function scandalFrom(favours: number, now: { speakingUp: number; strength: number; recentScandals: number }, rules: ScandalRules, rolls?: Partial<Rolls>): Scandal & { recentScandals: number; watched: number } {
  const chance = exposureChance(favours, now, rules), exposed = attempt(chance, rolls?.scandal), recentScandals = now.recentScandals * (1 - FORGETTING) + exposed;
  const justice = chanceOf(now.speakingUp, 100 - now.strength);
  const forcedOut = exposed * attempt(Math.min(rules.forceOut * recentScandals ** 2 * justice, 100), rolls?.forcedOut);
  const governor = exposed * attempt(Math.min(rules.blameTop * favours * recentScandals * 100, 100), rolls?.blamed);
  const jailed = forcedOut * attempt(rules.jail * now.strength, rolls?.jailed);
  return { chance, exposed, stopped: exposed * (forcedOut + (1 - forcedOut) * (justice / 100)), governor, forcedOut, jailed,
    recentScandals, watched: forcedOut === 1 ? Math.max(Math.round((WATCHED * now.strength) / USUAL_STRENGTH), 1) : 0 };
}
/** The most favours a government can do this year, in steps, after last year's scandal. */
export const favoursLeft = (before: { favours: number; stopped: number; watched: number }) =>
  before.watched > 0 ? 0 : before.stopped > 0 ? before.favours * (1 - before.stopped) : Infinity;
/** Whether the governor was forced out this year. */
export const governorOut = ({ scandal }: { scandal?: Scandal }) => scandal?.forcedOut === 1 && scandal.governor === 1;

import { dice } from "./world-events.ts";

/** Chance out of 100 that something hard works. `experience` and `corruption` count equally, and halving them keeps the chance between 0 and 100.
 * `experience` is in that very job, out of 100. `corruption` is 100 less state strength. */
export const chanceOf = (experience: number, corruption: number) => 50 + experience / 2 - corruption / 2;

/** One roll from 0 to 99 for each kind of attempt. */
export type Rolls = { cleanUp: number; scandal: number; forcedOut: number; jailed: number; blamed: number; better: number; howMuch: number; advice: number; building: number; industry: number; keepOut: number; vote: number; election: number };
/** One year of trying something hard: its chance out of 100, and 1 if it worked or 0 if it failed. */
export type Attempt = { chance: number; worked: number };
/** 1 if it happened, 0 if not. Without a roll it gives average luck: a 60% chance is worth 0.6. */
export const attempt = (chance: number, roll?: number) => (roll === undefined ? chance / 100 : Number(roll < Math.round(chance)));

/** This year's rolls. `last` is the year's final world-event number, scrambled into dice of their own:
 * every government with the same future gets the same luck, and new kinds of roll (added at the end) never change world events. */
export function rollsAfter(last: number): Rolls {
  const random = dice(last * 2 ** 32), roll = () => Math.floor(random() * 100);
  return { cleanUp: roll(), scandal: roll(), forcedOut: roll(), jailed: roll(), blamed: roll(), better: roll(), howMuch: roll(), advice: roll(), building: roll(), industry: roll(), keepOut: roll(), vote: roll(), election: roll() };
}

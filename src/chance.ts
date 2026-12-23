import { dice } from "./world-events.ts";

/** Chance out of 100 that something hard works. Both count equally, and halving them keeps the chance between 0 and 100.
 * `experience` is in that very job, out of 100. `corruption` is 100 less state strength. */
export const chanceOf = (experience: number, corruption: number) => 50 + experience / 2 - corruption / 2;

/** One roll from 0 to 99 for each kind of attempt. */
export type Rolls = { cleanUp: number };
/** 1 if it worked, 0 if it failed. Without a roll it gives average luck: a 60% chance is worth 0.6. */
export const attempt = (chance: number, roll?: number) => (roll === undefined ? chance / 100 : Number(roll < chance));

/** This year's rolls. `last` is the year's final world-event number, scrambled into dice of their own:
 * every government with the same future gets the same luck, and new kinds of roll (added at the end) never change world events. */
export function rollsAfter(last: number): Rolls {
  const random = dice(last * 2 ** 32), roll = () => Math.floor(random() * 100);
  return { cleanUp: roll() };
}

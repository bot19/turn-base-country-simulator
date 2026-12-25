import { attempt, type Rolls } from "./chance.ts";

/** How good the governor's ministers are, out of 100. Everyone starts in the middle. */
export const USUAL_MINISTERS = 50;

export type MinisterRules = {
  /** Chance out of 100 that a replacement is better than the minister who fell. The best people were usually picked first. */
  betterChance: number;
  /** Most points the whole team can lose to a worse replacement. A better one adds up to half as much. */
  worstPick: number;
};
/** Share of the gap back to the middle closed each year: a poor replacement learns the job, and a star moves on. Assumed. */
const SETTLING = 0.15;

/** `fell` is 1 if a minister was forced out this year. One roll decides whether the replacement is better, another by how much. */
export function nextMinisters(now: number, fell: number, rules: MinisterRules = { betterChance: 0, worstPick: 0 }, rolls?: Partial<Rolls>): number {
  const settled = now + SETTLING * (USUAL_MINISTERS - now), better = attempt(rules.betterChance, rolls?.better), size = ((rolls?.howMuch ?? 49.5) + 0.5) / 100;
  return Math.min(Math.max(settled + fell * size * rules.worstPick * (better / 2 - (1 - better)), 0), 100);
}
/** Ministers add to, or take from, experience whenever something hard is tried. */
export const experienceWith = (experience: number, ministers: number) => Math.min(Math.max(experience + ministers - USUAL_MINISTERS, 0), 100);
/** How much the government gets done, where 1 is usual. */
export const grasp = (ministers: number) => ministers / USUAL_MINISTERS;

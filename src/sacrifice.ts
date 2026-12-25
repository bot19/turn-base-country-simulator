import { sizeOf } from "./approval.ts";
import { attempt, type Attempt } from "./chance.ts";
import { followShare, type Outbreak, type PandemicRules, type Response } from "./pandemic.ts";
import type { Dials } from "./policies.ts";

/** What people do when a government asks them to share a cost, and what living through a pandemic together does to them. */
export type SacrificeRules = {
  /** Approval points lost in the first year of strict rules, if none were used lately. Below zero is gained. Later years use `strictAnger`. */
  strictFirst: number;
  /** Approval points gained when few people die in a pandemic. */
  rallyApproval: number;
  /** Points of looking out for each other gained while few die, and lost while many do. */
  togetherness: number;
  splitApart: number;
  /** Points out of 100 more people follow the rules if they voted for them. */
  voteFollow: number;
  /** Share of the approval cost avoided if people voted for it. */
  voteEases: number;
  /** Approval points lost by a government that asks and is refused. */
  voteLost: number;
};

/** Points of yes vote for danger the size of COVID-19, and lost for each full yearly step of tax or other change asked for. Assumed. */
const DANGER = 6, COST = 2.5;
/** Points of chance for each point of yes vote above half: campaigns and polls are uncertain by several points. Assumed. */
const SWING = 5;

/** A vote: the share expected to say yes, the chance that it passes, and 1 if it did or 0 if not. */
export type Vote = Attempt & { yes: number };
type Voters = { politics: { approval: number }; strength: number; lookingOut: number };
/** People say yes if they trust the government and each other, more so in danger and less the more it costs. `roll` is luck; without one, the likelier result happens. */
export function voteOn(changes: Dials, illness: number, now: Voters, rules: PandemicRules, roll?: number): Vote {
  const trust = followShare({ approval: now.politics.approval, strength: now.strength, lookingOut: now.lookingOut }, rules) * 100;
  const yes = Math.min(Math.max(trust + DANGER * Math.min(illness, 1.5) - COST * sizeOf(changes), 0), 100);
  const chance = Math.min(Math.max(50 + SWING * (yes - 50), 0), 100);
  return { yes, chance, worked: roll === undefined ? Number(chance >= 50) : attempt(chance, roll) };
}

/** What people settled about this pandemic: 1 agreed to share the cost, -1 refused, 0 never asked. It lasts until the pandemic ends. */
export type Mandate = -1 | 0 | 1;
/** Without the people, nothing but advice is possible. */
export const allowed = (wanted: Response, mandate: Mandate): Response => (mandate === -1 ? "advise" : wanted);

/** Share of deaths avoided that people take as ordinary, and how much more counts as a full success. Assumed: advice in Australia avoids about a third, and keeping it out 90%. */
const EXPECTED = 0.4, FULL_SUCCESS = 0.5;
/** How well a pandemic year went, from 1 (nearly everyone was protected) to -1 (nobody was), less for a milder illness. 0 with none. */
export const howItWent = (outbreak: Outbreak | undefined, illness: number) => {
  if (!outbreak) return 0;
  const { saved } = outbreak, size = Math.min(illness, 1);
  return size * (saved >= EXPECTED ? Math.min((saved - EXPECTED) / FULL_SUCCESS, 1) : -(EXPECTED - saved) / EXPECTED);
};
/** Share of the good feeling still there a year later: about half goes in 18 months. */
const LASTS = 0.63;
/** Points of looking out for each other above or below usual because of how a pandemic went. */
export const nextRally = (rally: number, went: number, happening: boolean, rules: SacrificeRules) =>
  happening ? (went > 0 ? rules.togetherness : rules.splitApart) * went : rally * LASTS;
/** Approval points gained this year because few died. A later year only tops up what was forgotten. */
export const thanks = (went: number, isNew: boolean, rules: SacrificeRules) => rules.rallyApproval * Math.max(went, 0) * (isNew ? 1 : 0.35);
/** Approval points lost to strict rules this year. */
export const strictCostIn = (strict: number, tired: number, isNew: boolean, mandate: Mandate, strictAnger: number, rules: SacrificeRules) => {
  const anger = strict * (isNew && tired === 0 ? rules.strictFirst : strictAnger);
  return anger > 0 && mandate === 1 ? anger * (1 - rules.voteEases) : anger;
};

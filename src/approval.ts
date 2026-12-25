import { attempt, type Attempt } from "./chance.ts";
import { sum } from "./history.ts";
import { USUAL_SPEAKING_UP } from "./scandal.ts";
import { DIALS, LIMITS, UNTOUCHED, type Dials } from "./policies.ts";

/** People who react differently to the same choice. */
export const GROUPS = ["lowIncome", "workers", "publicStaff", "retirees", "smallBusiness", "bosses", "nonCitizens"] as const;
export type ByGroup = Record<(typeof GROUPS)[number], number>;
const byGroup = (value: (group: keyof ByGroup) => number) => Object.fromEntries(GROUPS.map((g) => [g, value(g)])) as ByGroup;

type Group = {
  /** % of adults. */
  size: number;
  votes: boolean;
  /** Share who own their home, or are paying one off. */
  owners: number;
  /** How much it can disrupt the country by striking or protesting, from 0 to 1. */
  disruption: number;
  /** Approval points lost when each policy moves a full yearly step (`LIMITS`) the wrong way. Below zero means it dislikes increases. Public homes are in `homesTaste`.
   * Voters barely notice preparation until a pandemic comes, so it is 0. */
  likes: Omit<Dials, "homes">;
  /** Approval points for 1 more point of unemployment, 1 more point of income growth, 1% better health care, 1 more point of poverty and 1% better pay than people are used to. */
  feels: { unemployment: number; growth: number; care: number; poverty: number; pay: number };
};

/** Sizes are partly from official counts. Tastes and disruption are assumed. See docs/links.md. */
export const PEOPLE: Record<keyof ByGroup, Group> = {
  lowIncome: {
    size: 14, votes: true, owners: 0.4, disruption: 1, feels: { unemployment: -2, growth: 1, care: 0.4, poverty: -2, pay: 0.5 },
    likes: { tax: -8, companyTax: 6, health: 12, education: 8, building: 4, industry: 0, skilled: -4, family: -2, refugees: -3, support: -1, welfare: 14, integrity: 2, preparation: 0, wealthTax: 4, policing: 2 },
  },
  workers: {
    size: 38.5, votes: true, owners: 0.72, disruption: 1, feels: { unemployment: -2, growth: 1, care: 0.2, poverty: -0.3, pay: 0.5 },
    likes: { tax: -14, companyTax: 2, health: 6, education: 8, building: 6, industry: 2, skilled: -4, family: -2, refugees: -2, support: -1, welfare: -1, integrity: 3, preparation: 0, wealthTax: 1, policing: 2 },
  },
  publicStaff: {
    size: 11, votes: true, owners: 0.72, disruption: 1, feels: { unemployment: -1, growth: 0.7, care: 0.3, poverty: -0.3, pay: 0.2 },
    likes: { tax: -12, companyTax: 4, health: 14, education: 14, building: 4, industry: 1, skilled: -1, family: 0, refugees: 0, support: 1, welfare: 4, integrity: 1, preparation: 0, wealthTax: 3, policing: 2 },
  },
  retirees: {
    size: 19, votes: true, owners: 0.84, disruption: 0.2, feels: { unemployment: -0.5, growth: 0.5, care: 0.6, poverty: -0.3, pay: 0 },
    likes: { tax: -8, companyTax: -2, health: 16, education: 0, building: 2, industry: 0, skilled: -3, family: -2, refugees: -3, support: -1, welfare: 1, integrity: 3, preparation: 0, wealthTax: -8, policing: 5 },
  },
  smallBusiness: {
    size: 6, votes: true, owners: 0.75, disruption: 0.2, feels: { unemployment: -2, growth: 1.5, care: 0.2, poverty: -0.3, pay: 0 },
    likes: { tax: -16, companyTax: -4, health: 2, education: 2, building: 8, industry: 2, skilled: 3, family: 0, refugees: 0, support: 0, welfare: -4, integrity: 2, preparation: 0, wealthTax: -8, policing: 4 },
  },
  // Their power is campaigning and investing less, not striking.
  bosses: {
    size: 0.5, votes: true, owners: 0.95, disruption: 0, feels: { unemployment: -1, growth: 1.5, care: 0, poverty: 0, pay: -0.2 },
    likes: { tax: -12, companyTax: -40, health: 0, education: 2, building: 8, industry: 8, skilled: 8, family: 2, refugees: 0, support: 0, welfare: -4, integrity: -12, preparation: 0, wealthTax: -25, policing: 2 },
  },
  nonCitizens: {
    size: 11, votes: false, owners: 0.3, disruption: 1, feels: { unemployment: -3, growth: 1, care: 0.2, poverty: -1, pay: 0.5 },
    likes: { tax: -10, companyTax: 0, health: 4, education: 4, building: 4, industry: 0, skilled: 6, family: 14, refugees: 8, support: 6, welfare: 3, integrity: 1, preparation: 0, wealthTax: 0, policing: -1 },
  },
};
/** Cheaper housing helps renters and costs owners. Points for a full step of public homes, and for housing 1% dearer than people are used to. */
const homesTaste = (owners: number) => 10 * (1 - owners) - 3 * owners;
const dearerHousing = (owners: number) => -0.4 * (1 - owners) + 0.15 * owners;
/** Points for crime 1% higher than people are used to. */
const CRIME_FEAR = -0.1;
/** Points for a state 1 point weaker or stronger than people are used to. */
const TRUST_IN_STATE = 0.5;
/** Points for a wealth gap 0.01 wider, and for a breakdown score 1 higher, than people are used to. */
const GAP_ANGER = -0.5, BREAKDOWN_FEAR = -0.3;

export type ApprovalRules = {
  /** How strongly people react to a choice when it is made. 1 is as in `PEOPLE`. */
  reactionSize: number;
  /** The same for how life has changed since. */
  resultSize: number;
  /** Points every other group loses for each point of anger among big business bosses, through advertising and the media. */
  campaignPower: number;
  /** Points of growth lost in a year if everyone who can strike or protest does. */
  strikeCost: number;
  /** Points lost for each extra death a year per 1,000 people that the government's own choices caused, where people speak up as much as Australians do. */
  neglectAnger: number;
};

/** What people judge a government on, once its choices have had time to work. */
export type Results = { unemployment: number; incomeGrowth: number; care: number; housingCost: number; crime: number; poverty: number; pay: number; wealthGap: number; breakdown: number; strength: number };

export type Politics = {
  /** Approval out of 100 in each group. */
  groups: ByGroup;
  /** Approval among voters, out of 100. */
  approval: number;
  /** How each group still feels about recent choices, in points. */
  reactions: ByGroup;
  /** The life people are used to. They judge results against this. */
  usedTo: Results;
  /** Points other groups lost this year to campaigns by big business. */
  campaign: number;
  /** 0 is calm, 1 is everyone on strike or protesting. */
  unrest: number;
  /** Years between elections, chosen at the start. */
  term: number;
  /** Years served since the last one. */
  served: number;
};

/** Approval of a government nobody has strong feelings about yet. Assumed. */
export const NEUTRAL = 50;
/** Share of a reaction forgotten each year, and of the way people get used to a new normal. Assumed. */
const FORGIVING = 0.35, GETTING_USED = 0.25;
/** Points every group gains for each step of favours, for as long as they last: donors pay for campaigns and friendly media. Assumed. */
const DONORS_HELP = 5;
/** Good news counts for less than bad news. */
const GOOD_NEWS = 0.5;
/** Points every group loses for one full step of change, whatever it is. It grows with the square, so two steps at once cost four times as much. */
const UPHEAVAL = 1.5;
/** Beyond this many steps, more change adds no more upheaval. Only cuts forced by lenders get that far. */
const MOST_UPHEAVAL = 3;
/** Approval below this starts strikes and protests. */
const PATIENCE = 30;
/** Full yearly steps a government can push through for each point of approval: 2 at 50. */
const STEPS_PER_POINT = 1 / 25;
/** Share of that left in the last year before an election. */
const ELECTION_NERVES = 0.5;

export const newGovernment = (now: Results, term: number): Politics => {
  if (!Number.isInteger(term) || term < 1) throw new RangeError(`A term must be a whole number of years, not ${term}`);
  return { groups: byGroup(() => NEUTRAL), approval: NEUTRAL, reactions: byGroup(() => 0), usedTo: now, campaign: 0, unrest: 0, term, served: 0 };
};

/** Points a government loses because its choices cost lives. `blamed` is deaths beyond those a government that changed nothing would have had with the same luck, so bad luck costs nothing. People who dare not speak up do not punish it. */
export const neglectCost = (blamed: number, people: number, speakingUp: number, rules: ApprovalRules) =>
  (rules.neglectAnger * (blamed / people) * 1000 * speakingUp) / USUAL_SPEAKING_UP;

/** How much a set of changes asks for: 1 is one policy moved by its full yearly limit. */
export const sizeOf = (changes: Dials) => sum(DIALS.map((name) => Math.abs(changes[name]) / LIMITS[name].perYear));
/** How much can change in the coming year, in the same units. `grasp` is how good the ministers are, where 1 is usual. */
export const roomFor = ({ approval, term, served }: Politics, grasp = 1) => grasp * approval * STEPS_PER_POINT * (served === term - 1 ? ELECTION_NERVES : 1);
/** What gets through. Asking for too much shrinks every part of it equally. */
export function getThrough(wanted: Dials, politics: Politics, grasp = 1): Dials {
  const size = sizeOf(wanted), room = roomFor(politics, grasp);
  if (size <= room) return wanted;
  return DIALS.reduce((all, name) => ({ ...all, [name]: (wanted[name] * room) / size }), UNTOUCHED);
}

/** Points a group gives or takes the moment a choice is made. */
const reactionTo = (group: Group, changes: Dials) => {
  const likes: Dials = { ...group.likes, homes: homesTaste(group.owners) };
  return sum(DIALS.map((name) => {
    const points = (likes[name] * changes[name]) / LIMITS[name].perYear;
    return points > 0 ? points * GOOD_NEWS : points;
  })) - UPHEAVAL * Math.min(sizeOf(changes), MOST_UPHEAVAL) ** 2;
};
const judge = ({ feels, owners }: Group, now: Results, usedTo: Results) =>
  feels.unemployment * (now.unemployment - usedTo.unemployment) + feels.growth * (now.incomeGrowth - usedTo.incomeGrowth)
  + feels.care * (now.care - usedTo.care) * 100 + feels.poverty * (now.poverty - usedTo.poverty) + feels.pay * (now.pay - usedTo.pay)
  + GAP_ANGER * (now.wealthGap - usedTo.wealthGap) * 100 + TRUST_IN_STATE * (now.strength - usedTo.strength) + BREAKDOWN_FEAR * (now.breakdown - usedTo.breakdown)
  + (dearerHousing(owners) * Math.log(now.housingCost / usedTo.housingCost) + CRIME_FEAR * Math.log(now.crime / usedTo.crime)) * 100;

/** Approval at which an election is even, and points of chance for each point of approval above it. So a government is safe above 43 and lost below 23. Assumed: kinder than real life, or nobody would govern for 50 years. */
const EVEN = 33, SURE = 5;
/** Chance out of 100 that a government wins an election. */
export const winningChance = (approval: number) => Math.min(Math.max(50 + SURE * (approval - EVEN), 0), 100);
/** The election at the end of a term, if this was the year. `roll` is luck; without one, the likelier result happens. */
export const electionIn = ({ approval, served }: Politics, roll?: number): Attempt | undefined => {
  if (served !== 0) return undefined;
  const chance = winningChance(approval);
  return { chance, worked: roll === undefined ? Number(chance >= 50) : attempt(chance, roll) };
};

/** Anger is smaller if people voted for the change. */
const ease = (reaction: number, eased: number) => (reaction < 0 ? reaction * (1 - eased) : reaction);

/** One year of politics: people react to the changes, bosses campaign if they are angry, and everyone judges the results. `favours` is steps of favours for donors, and `scandal` is points lost because they came out, or won (below zero) by catching crooks, plus points lost to strict rules in a pandemic. `eased` is the share of anger avoided because people voted for the changes. Bosses are not moved: they were in on the favours. */
export function nextPolitics(before: Politics, changes: Dials, now: Results, rules: ApprovalRules, favours = 0, scandal = 0, eased = 0): Politics {
  const reactions = byGroup((g) => before.reactions[g] * (1 - FORGIVING) + rules.reactionSize * ease(reactionTo(PEOPLE[g], changes), eased) - (g === "bosses" ? 0 : scandal));
  const campaign = rules.campaignPower * Math.max(-reactions.bosses, 0);
  const groups = byGroup((g) => Math.min(Math.max(
    NEUTRAL + reactions[g] + rules.resultSize * judge(PEOPLE[g], now, before.usedTo) - (g === "bosses" ? 0 : campaign) + DONORS_HELP * favours, 0), 100));
  const voters = GROUPS.filter((g) => PEOPLE[g].votes);
  const drift = (name: keyof Results) => before.usedTo[name] + GETTING_USED * (now[name] - before.usedTo[name]);
  return {
    groups, reactions, campaign,
    approval: sum(voters.map((g) => PEOPLE[g].size * groups[g])) / sum(voters.map((g) => PEOPLE[g].size)),
    usedTo: { unemployment: drift("unemployment"), incomeGrowth: drift("incomeGrowth"), care: drift("care"), housingCost: drift("housingCost"), crime: drift("crime"),
      poverty: drift("poverty"), pay: drift("pay"), wealthGap: drift("wealthGap"), strength: drift("strength"),
      breakdown: before.usedTo.breakdown }, // nobody gets used to riots
    unrest: sum(GROUPS.map((g) => PEOPLE[g].size * PEOPLE[g].disruption * Math.max(1 - groups[g] / PATIENCE, 0))) / sum(GROUPS.map((g) => PEOPLE[g].size * PEOPLE[g].disruption)),
    term: before.term, served: (before.served + 1) % before.term,
  };
}

/** Share of the gap closed each year: mines and factories already built stay, but new ones go elsewhere. */
const INVESTMENT_SPEED = 0.1;
/** % of income gained or lost because businesses invest more or less, moving slowly to what taxes on profits and fortunes lead to. */
export const nextInvestment = (investment: number, { companyTax, wealthTax }: Pick<Dials, "companyTax" | "wealthTax">, rules: { companyTaxDamage: number; wealthTaxDamage: number }) =>
  investment + INVESTMENT_SPEED * (-rules.companyTaxDamage * companyTax - rules.wealthTaxDamage * wealthTax - investment);

import { sum } from "./history.ts";
import { brittleness, healingPower } from "./strength.ts";
import { applyChanges, UNTOUCHED, type Dials } from "./policies.ts";

/** % of people who cannot afford a decent life when jobs, incomes and housing are as usual. About one in eight. */
export const USUAL_POVERTY = 12.5;
/** How unevenly wealth is shared: 0 is equal, 1 is one household owning everything. ABS, 2019-20. */
export const USUAL_WEALTH_GAP = 0.61;

export type SocietyRules = {
  /** Points of poverty for each point of unemployment above usual. */
  joblessPoverty: number;
  /** Points of poverty for each 1% that incomes fall behind what a decent life costs. */
  incomePoverty: number;
  /** Points of poverty for each 1% that housing gets dearer. */
  housingPoverty: number;
  /** Points of poverty removed by each 1% of GDP of extra welfare. */
  welfareHelp: number;
  /** Points of unemployment added by each 1% of GDP of extra welfare, as some people look for work less. */
  welfareIdle: number;
  /** % that pay falls when unemployment is 1% higher than usual (5% to 5.05%), because workers have less choice. */
  payCurve: number;
  /** Rise in the wealth gap, in the end, if housing gets about 2.7 times dearer. */
  houseGap: number;
  /** Rise in the wealth gap, in the end, for each 1% of GDP a year that moves from workers or taxes to business owners. */
  ownerGap: number;
  /** Rise in the wealth gap, in the end, if nothing else changes, as fortunes grow faster than savings. */
  fortunesGrow: number;
  /** Fall in the wealth gap, in the end, for each 1% of GDP of tax on inheritances and large fortunes. */
  fortunesTaxed: number;
  /** % more deaths at every age for each extra point of poverty. */
  povertyDeaths: number;
  /** How hard problems push the breakdown score. 1 is as in `PRESSURES`. */
  breakdownForce: number;
  /** Share of the way down the score moves each year once things improve. */
  healSpeed: number;
  /** % of income lost when society has broken down completely. */
  breakdownCost: number;
  /** % of income lost when the government stops paying its debts. */
  defaultCost: number;
};

/** Pay against the usual, in %. Below zero when jobs are scarce. */
export const payFrom = (unemployment: number, usual: number, rules: SocietyRules) =>
  -rules.payCurve * Math.log(Math.max(unemployment, 2) / Math.max(usual, 2)) * 100;

/** Share of a rise in income that expectations take in each year. */
const EXPECTATIONS_RISE = 0.25;
/** How far income runs ahead of the cost of a decent life in ordinary times: about 3.6%, if it grows 1.2% a year. */
const USUAL_HEADROOM = (0.012 * (1 - EXPECTATIONS_RISE)) / EXPECTATIONS_RISE;
export const decentIncomeAt = (wealth: number) => wealth / Math.exp(USUAL_HEADROOM);
/** The income that pays for a decent life. It follows incomes up slowly, and does not fall in a recession. */
export const nextDecentIncome = (decentIncome: number, wealth: number) =>
  decentIncome * Math.max(wealth / decentIncome, 1) ** EXPECTATIONS_RISE;

/** % that living costs outrun incomes for each 1% of GDP a government prints because nobody will lend to it. Assumed. */
const PRICES_SOAR = 2;
/** Share of people near the poverty line whose money comes from wages. */
const LIVE_ON_WAGES = 0.5;
type PovertyCauses = { unemployment: number; usualUnemployment: number; wealth: number; decentIncome: number; pay: number; housingCost: number; welfare: number; printed: number };
/** % of people who cannot afford a decent life. Each cause adds points, fewer as poverty nears nobody or everybody. */
export function povertyFrom(now: PovertyCauses, rules: SocietyRules): number {
  const behind = (USUAL_HEADROOM - Math.log(now.wealth / now.decentIncome)) * 100 - LIVE_ON_WAGES * now.pay + PRICES_SOAR * now.printed;
  const points = rules.joblessPoverty * (now.unemployment - now.usualUnemployment) + rules.incomePoverty * behind
    + rules.housingPoverty * Math.log(now.housingCost) * 100 - rules.welfareHelp * now.welfare;
  const usual = USUAL_POVERTY / 100, odds = (usual / (1 - usual)) * Math.exp(points / 100 / (usual * (1 - usual)));
  return (100 * odds) / (1 + odds);
}

/** Share of the economy that is paid out as wages. */
const WAGES = 0.6;
/** Wealth takes decades to shift. */
const GAP_SPEED = 0.05;
export const nextWealthGap = (gap: number, now: { housingCost: number; pay: number; companyTax: number; wealthTax: number }, rules: SocietyRules) =>
  Math.min(Math.max(gap + GAP_SPEED * (USUAL_WEALTH_GAP + rules.fortunesGrow - rules.fortunesTaxed * now.wealthTax + rules.houseGap * Math.log(now.housingCost) - rules.ownerGap * (WAGES * now.pay + now.companyTax) - gap), 0), 1);

/** What strains society. Each starts to push at `from`, slowly, and pushes fully at `to`. Weights are shares of a full breakdown. Assumed. */
export const PRESSURES = {
  /** Mostly does its harm by feeding poverty, crime and gangs. */
  joblessness: { from: 8, to: 25, weight: 0.2 },
  poverty: { from: 16, to: 35, weight: 0.25 },
  crime: { from: 1.15, to: 1.8, weight: 0.2 },
  /** Approval, so lower is worse. */
  distrust: { from: 35, to: 10, weight: 0.2 },
  /** Debt. A government that lenders refuse counts in full. */
  broke: { from: 150, to: 250, weight: 0.25 },
  wealthGap: { from: 0.62, to: 0.8, weight: 0.05 },
} as const;
export type Pressures = Record<keyof typeof PRESSURES, number>;
/** Each pressure from 0 (none) to 1 (full), speeding up as it grows. */
export const pressuresOn = (now: { unemployment: number; poverty: number; crime: number; approval: number; debt: number; lockedOut: number; wealthGap: number }): Pressures => {
  const push = (name: keyof Pressures, value: number) => {
    const { from, to } = PRESSURES[name];
    return Math.min(Math.max((value - from) / (to - from), 0), 1) ** 1.5;
  };
  return {
    joblessness: push("joblessness", now.unemployment), poverty: push("poverty", now.poverty), crime: push("crime", now.crime),
    distrust: push("distrust", now.approval), broke: now.lockedOut > 0 ? 1 : push("broke", now.debt), wealthGap: push("wealthGap", now.wealthGap),
  };
};

/** Above 1, several problems together do more harm than the same problems one at a time. */
const TOGETHER = 1.2;
/** Share of the way up the score moves each year. Trust breaks faster than it heals. */
const BREAK_SPEED = 0.5;
/** Where the score is heading. The same problems hit a weak state harder. It can point past 100, which only means it gets there sooner. */
export const breakdownTarget = (pressures: Pressures, strength: number, rules: SocietyRules) =>
  100 * brittleness(strength) * rules.breakdownForce * sum(Object.entries(PRESSURES).map(([name, { weight }]) => weight * pressures[name as keyof Pressures])) ** TOGETHER;
export function nextBreakdown(score: number, pressures: Pressures, strength: number, rules: SocietyRules): number {
  const target = breakdownTarget(pressures, strength, rules);
  return Math.min(Math.max(score + (target > score ? BREAK_SPEED : rules.healSpeed * healingPower(strength)) * (target - score), 0), 100);
}
/** The score at which society has collapsed. */
export const COLLAPSE = 100;
/** Harm from the score: none up to 30, which is ordinary grumbling, then rising evenly to 1 at 100. */
export const damageFrom = (score: number) => Math.max((score - 30) / 70, 0);

/** Debt (% of GDP) at which nobody will lend any more. Assumed: a little above Japan, the most indebted rich country. */
export const BROKE = 250;
/** Share of its debt a broke government never pays back, and the years before anyone lends to it again. Assumed. */
const WRITTEN_OFF = 0.5;
export const YEARS_REFUSED = 8;
/** Most that can be cut from spending, in total and in one year, in % of GDP, and the share of cuts undone each year once lenders return. Assumed. */
const MOST_CUT = 8, CUT_A_YEAR = 4, CUTS_UNDONE = 0.2;
/** Where the cuts fall. */
const CUTS = { health: 0.25, education: 0.2, building: 0.2, welfare: 0.35 };

/** What lenders do this year. A broke government stops paying, then can only spend what it collects. */
export function lend(before: { debt: number; balance: number; lockedOut: number; forcedCuts: number }) {
  const defaults = before.debt > BROKE, lockedOut = defaults ? YEARS_REFUSED : Math.max(before.lockedOut - 1, 0);
  return {
    defaults, lockedOut, debt: defaults ? before.debt * (1 - WRITTEN_OFF) : before.debt,
    forcedCuts: lockedOut > 0 ? Math.min(Math.max(before.forcedCuts - before.balance, 0), before.forcedCuts + CUT_A_YEAR, MOST_CUT) : before.forcedCuts > 0.1 ? before.forcedCuts * (1 - CUTS_UNDONE) : 0,
  };
}
/** What the policies come to once the forced cuts are taken out. */
export const afterCuts = (dials: Dials, forcedCuts: number): Dials => forcedCuts === 0 ? dials : applyChanges(dials, {
  ...UNTOUCHED, health: -CUTS.health * forcedCuts, education: -CUTS.education * forcedCuts, building: -CUTS.building * forcedCuts, welfare: -CUTS.welfare * forcedCuts,
});

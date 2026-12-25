import { applyRule, learnLinear, type Inputs, type LinearRule } from "./least-squares.ts";
import { mean, range } from "./history.ts";
import { figure, type EconomyPanel, type EconomySeries } from "./economy-panel.ts";

// Units: growth, unemployment and shares are percentages. Balance and debt are % of GDP;
// a negative balance is a deficit.

/** Total growth including price rises, which is what shrinks old debt. */
export const nominalGrowth = (growth: number, prices: number) => ((1 + growth / 100) * (1 + prices / 100) - 1) * 100;

/** Arithmetic, not a guess: old debt shrinks as the economy grows, and deficits add to it. */
export const nextDebt = (debt: number, balance: number, growth: number, prices: number, leak = 0) =>
  debt / (1 + nominalGrowth(growth, prices) / 100) - balance + leak;

/** Average debt (% of GDP) in the learning countries, 1991-2010. The budget rule already includes interest on this much. */
export const USUAL_DEBT = 58.14;

export type DebtCosts = {
  /** % a year paid on borrowing when debt is at its usual level. */
  interestRate: number;
  /** Points added to that rate for each extra 1% of GDP of debt. */
  riskPremium: number;
  /** % of GDP lost for each extra 1% of GDP of debt. */
  crowding: number;
};

/** Most that governments raise or hand back in one year to mend the budget, in % of GDP. Assumed. */
const REPAIR_A_YEAR = 0.5;
/** Extra tax every government ends up raising because debt is high, in % of GDP. The budget rule already includes how governments behave at the usual level of debt, so only debt above that counts. */
export const nextRepair = (repair: number, debt: number, effort: number) =>
  repair + Math.min(Math.max(effort * Math.max(debt - USUAL_DEBT, 0) - repair, -REPAIR_A_YEAR), REPAIR_A_YEAR);

/** Interest beyond what the budget rule already includes, in % of GDP. Negative when debt is low. */
export const extraInterest = (debt: number, { interestRate, riskPremium }: DebtCosts) =>
  ((interestRate + riskPremium * (debt - USUAL_DEBT)) * debt - interestRate * USUAL_DEBT) / 100;

/** One of the yearly rules. `state` carries its own past predictions, oldest first. */
export type RuleKind = {
  predicts: EconomySeries;
  /** Years of its own past needed. */
  memory: number;
  /** Outside figures needed for the year being predicted. */
  needs: EconomySeries[];
  /** Outside figures needed for the year before. */
  needsBefore: EconomySeries[];
  inputs: (past: number[], now: Inputs, before: Inputs) => Inputs;
  /** The rule learns the change since last year, not the level. */
  change: boolean;
};

export const KINDS = {
  /** Growth in GDP per person. */
  growth: {
    predicts: "personGrowth", memory: 5, needs: ["workingAge"], needsBefore: ["wealth", "investment", "workingAge"],
    change: false,
    inputs: (past, now, before) => ({
      recent: mean(past), last: past.at(-1)!, wealth: Math.log(before.wealth), investment: before.investment,
      workers: now.workingAge - before.workingAge,
    }),
  },
  /** Unemployment, which falls when the economy grows (Okun's law). */
  jobs: {
    predicts: "unemployment", memory: 1, needs: ["growth"], needsBefore: ["growth"], change: true,
    inputs: (past, now, before) => ({ level: past.at(-1)!, growth: now.growth, growthBefore: before.growth, surprise: now.growth - before.usualGrowth }),
  },
  /** Government budget balance, which worsens in a slump. */
  budget: {
    predicts: "balance", memory: 1, needs: ["growth"], needsBefore: ["growth"], change: true,
    inputs: (past, now, before) => ({ level: past.at(-1)!, growth: now.growth, growthBefore: before.growth, surprise: now.growth - before.usualGrowth }),
  },
} satisfies Record<string, RuleKind>;

function gather(panel: EconomyPanel, code: string, names: EconomySeries[], year: number): Inputs | undefined {
  const found = names.map((n) => [n, figure(panel, code, n, year)] as const);
  return found.some(([, v]) => v === undefined) ? undefined : (Object.fromEntries(found) as Inputs);
}
/** The year before, plus what growth was usual there over the last 5 years. */
function gatherBefore(panel: EconomyPanel, code: string, names: EconomySeries[], year: number): Inputs | undefined {
  const found = gather(panel, code, names, year);
  if (!found || !names.includes("growth")) return found;
  const recent = range(year - 4, year).map((y) => figure(panel, code, "growth", y));
  return recent.some((v) => v === undefined) ? undefined : { ...found, usualGrowth: mean(recent as number[]) };
}
export function pastOf(panel: EconomyPanel, code: string, kind: RuleKind, year: number): number[] | undefined {
  const past = range(year - kind.memory + 1, year).map((y) => figure(panel, code, kind.predicts, y));
  return past.some((v) => v === undefined) ? undefined : (past as number[]);
}

/** Wars and collapses would swamp the everyday pattern. They belong to the world-events system. */
const EXTREME = 15;

export function learnEconomyRule(
  panel: EconomyPanel, codes: string[], from: number, to: number, kind: RuleKind, names: string[],
): LinearRule {
  const rows: Inputs[] = [];
  const results: number[] = [];
  for (const code of codes)
    for (const year of range(from + 1, to)) {
      const past = pastOf(panel, code, kind, year - 1);
      const now = gather(panel, code, kind.needs, year);
      const before = gatherBefore(panel, code, kind.needsBefore, year - 1);
      const result = figure(panel, code, kind.predicts, year);
      if (!past || !now || !before || result === undefined) continue;
      const growths = [now.growth, before.growth, ...(kind.predicts === "personGrowth" ? [...past, result] : [])];
      if (growths.some((g) => Math.abs(g ?? 0) > EXTREME)) continue;
      rows.push(kind.inputs(past, now, before));
      results.push(result - (kind.change ? past.at(-1)! : 0));
    }
  return learnLinear(rows, results, names);
}

export const nextValue = (rule: LinearRule, kind: RuleKind, past: number[], now: Inputs, before: Inputs) =>
  applyRule(rule, kind.inputs(past, now, before)) + (kind.change ? past.at(-1)! : 0);

/** Predicts year by year from its own earlier predictions, with real history for outside figures. */
export function predictEconomy(
  rule: LinearRule, kind: RuleKind, panel: EconomyPanel, code: string, start: number, end: number,
): number[] | undefined {
  const values = pastOf(panel, code, kind, start);
  if (!values) return undefined;
  let wealth = figure(panel, code, "wealth", start);
  for (const year of range(start + 1, end)) {
    const now = gather(panel, code, kind.needs, year);
    // Wealth follows from predicted growth, so real wealth after the start year must not leak in.
    const before = gatherBefore(panel, code, kind.needsBefore.filter((n) => n !== "wealth"), year - 1);
    if (!now || !before || (kind.needsBefore.includes("wealth") && wealth === undefined)) return undefined;
    const next = nextValue(rule, kind, values.slice(-kind.memory), now, { ...before, wealth: wealth ?? 0 });
    if (kind.predicts === "personGrowth") wealth = wealth! * (1 + next / 100);
    values.push(next);
  }
  return values.slice(kind.memory);
}

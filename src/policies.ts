import { sum } from "./history.ts";

/** What a government can turn up or down. Building is roads, rail and hospitals; services is everyday spending such as health and welfare. */
export const DIALS = ["tax", "services", "building"] as const;
export type Dials = Record<(typeof DIALS)[number], number>;

/** This year's changes, in % of GDP. Each stays until changed again. Anything left out is unchanged. */
export type Choices = Partial<Dials>;
export const NO_CHANGE: Choices = {};
export const UNTOUCHED: Dials = { tax: 0, services: 0, building: 0 };

/** Assumed limits. The evidence comes from modest changes, and rich countries spend only about 3% of GDP on building. */
export const LIMITS: Record<keyof Dials, { perYear: number; total: number }> = {
  tax: { perYear: 2, total: 10 }, services: { perYear: 2, total: 10 }, building: { perYear: 1, total: 2 },
};

/** Checks the choices and fills in the ones left out. */
export function checkChoices(now: Dials, choices: Choices): Dials {
  for (const name of Object.keys(choices)) if (!(name in LIMITS)) throw new RangeError(`There is no policy called ${name}`);
  const changes = { ...UNTOUCHED, ...choices };
  for (const name of DIALS) {
    const { perYear, total } = LIMITS[name], change = changes[name];
    if (!Number.isFinite(change) || Math.abs(change) > perYear)
      throw new RangeError(`${name} can change by at most ${perYear}% of GDP a year, not ${change}`);
    if (Math.abs(now[name] + change) > total + 1e-9)
      throw new RangeError(`${name} can move at most ${total}% of GDP from where it started`);
  }
  return changes;
}
export const applyChanges = (now: Dials, change: Dials): Dials =>
  ({ tax: now.tax + change.tax, services: now.services + change.services, building: now.building + change.building });

/** What the dials add to the budget balance, before any effect on growth. */
export const budgetEffect = ({ tax, services, building }: Dials) => tax - services - building;

export type PolicyRules = {
  /** % of GDP lost by the second year, for each 1% of GDP of extra tax. */
  taxDamage: number;
  /** Share of that loss won back over the following four years. */
  taxRecovery: number;
  /** % of GDP gained by the second year, for each 1% of GDP of extra spending. It fades over the following four. */
  spendingBoost: number;
  /** Yearly income from each 1 of extra roads, rail and hospitals. */
  buildingReturn: number;
};

const HIT_YEARS = 2, FADE_YEARS = 4;
export const POLICY_MEMORY = HIT_YEARS + FADE_YEARS;

/** Points of growth this year from past changes, the last of which is this year's: `size` arrives first, then a share of it fades. */
export const pulse = (changes: number[], size: number, fades: number): number =>
  sum(changes.map((change, i) => {
    const age = changes.length - 1 - i;
    if (age < HIT_YEARS) return (change * size) / HIT_YEARS;
    return age < POLICY_MEMORY ? (-change * size * fades) / FADE_YEARS : 0;
  }));

/** Points of growth from people and businesses having more or less to spend. This part moves jobs. */
export const demandGrowth = (changes: Dials[], rules: PolicyRules) =>
  pulse(changes.map((c) => c.tax), -rules.taxDamage, rules.taxRecovery)
  + pulse(changes.map((c) => c.services + c.building), rules.spendingBoost, 1);

/** Share of public buildings, roads and rail that wears out each year. */
const WEAR = 0.045;
/** Extra public works in % of GDP. They wear out, shrink beside a growing economy, and need steady spending to keep. */
export const nextWorks = (works: number, building: number, growth: number) => (works * (1 - WEAR)) / (1 + growth / 100) + building;

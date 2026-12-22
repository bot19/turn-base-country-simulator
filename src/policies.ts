import { sum } from "./history.ts";

/** What the government decides for one year. */
export type Choices = {
  /** Tax rise (or cut, if negative), in % of GDP. It stays until changed again. */
  taxChange: number;
};
export const NO_CHANGE: Choices = { taxChange: 0 };

/** Assumed limits. The evidence comes from modest changes, so bigger ones would be guesswork. */
export const TAX_LIMITS = { perYear: 2, total: 10 };

export function checkChoices(tax: number, { taxChange }: Choices): void {
  if (!Number.isFinite(taxChange) || Math.abs(taxChange) > TAX_LIMITS.perYear)
    throw new RangeError(`Tax can change by at most ${TAX_LIMITS.perYear}% of GDP a year, not ${taxChange}`);
  if (Math.abs(tax + taxChange) > TAX_LIMITS.total + 1e-9)
    throw new RangeError(`Tax can move at most ${TAX_LIMITS.total}% of GDP from where it started`);
}

export type TaxRules = {
  /** % of GDP lost by the second year, for each 1% of GDP of extra tax. */
  damage: number;
  /** Share of that loss won back over the following four years. */
  recovery: number;
};

const HIT_YEARS = 2, RECOVERY_YEARS = 4;
export const TAX_MEMORY = HIT_YEARS + RECOVERY_YEARS;

/** Points of growth lost or gained this year from recent tax changes, the last of which is this year's. */
export const taxGrowth = (changes: number[], { damage, recovery }: TaxRules): number =>
  sum(changes.map((change, i) => {
    const age = changes.length - 1 - i;
    if (age < HIT_YEARS) return (-change * damage) / HIT_YEARS;
    return age < TAX_MEMORY ? (change * damage * recovery) / RECOVERY_YEARS : 0;
  }));

import { sum } from "./history.ts";

/**
 * What a government can turn up or down. Tax is what people pay; company tax is on profits. Health is running hospitals, doctors and medicines; education is
 * running schools, training and universities; building is roads, rail and public buildings; homes is building public homes;
 * industry is helping new industries start, such as research, training and early customers.
 * integrity is fighting corruption (above zero: watchdogs, courts, police paid properly) or doing favours for donors who help the government stay popular (below zero).
 * welfare is payments to working-age people with little income. preparation is getting ready for a pandemic: supplies, plans and practice.
 * wealthTax is on inheritances and large fortunes, which Australia does not have. policing is police, courts and prisons.
 * Family and refugees are how many of each arrive each year. Skilled is how many places are offered: fewer come if the country is poor, unsafe or short of jobs. Support is help for each refugee to settle and find work.
 */
export const DIALS = ["tax", "companyTax", "health", "education", "building", "homes", "industry", "skilled", "family", "refugees", "support", "welfare", "integrity", "preparation", "wealthTax", "policing"] as const;
export type Dials = Record<(typeof DIALS)[number], number>;

/** This year's changes, in % of GDP unless `LIMITS` gives another unit. Each stays until changed again. Anything left out is unchanged. */
export type Choices = Partial<Dials>;
export const NO_CHANGE: Choices = {};
export const UNTOUCHED: Dials = { tax: 0, companyTax: 0, health: 0, education: 0, building: 0, homes: 0, industry: 0, skilled: 0, family: 0, refugees: 0, support: 0, welfare: 0, integrity: 0, preparation: 0, wealthTax: 0, policing: 0 };

/** Assumed limits. The evidence comes from modest changes, and rich countries spend only about 3% of GDP on building.
 * Governments steer migration but cannot set it exactly. No kind can fall below zero arrivals.
 * Australia builds few public homes, so there is nothing to cut: `lowest` is 0. The same goes for preparation, because we do not know what it spends now. It has a little industry support to cut. */
export const LIMITS: Record<keyof Dials, { perYear: number; total: number; lowest?: number; unit: string }> = {
  tax: { perYear: 2, total: 10, unit: "% of GDP" }, companyTax: { perYear: 1, total: 3, unit: "% of GDP" }, health: { perYear: 1, total: 3, unit: "% of GDP" },
  education: { perYear: 1, total: 2, unit: "% of GDP" }, building: { perYear: 1, total: 2, unit: "% of GDP" },
  homes: { perYear: 0.5, total: 1, lowest: 0, unit: "% of GDP" }, industry: { perYear: 0.5, total: 1, lowest: -0.5, unit: "% of GDP" },
  skilled: { perYear: 50, total: 150, unit: " thousand people" }, family: { perYear: 20, total: 50, unit: " thousand people" },
  refugees: { perYear: 10, total: 20, unit: " thousand people" }, support: { perYear: 10, total: 20, unit: "% of GDP per person" },
  welfare: { perYear: 1, total: 3, unit: "% of GDP" }, integrity: { perYear: 1, total: 2, unit: " steps" },
  preparation: { perYear: 0.1, total: 0.2, lowest: 0, unit: "% of GDP" }, wealthTax: { perYear: 0.25, total: 1, lowest: 0, unit: "% of GDP" },
  policing: { perYear: 0.25, total: 0.5, unit: "% of GDP" },
};

/** Checks the choices and fills in the ones left out. */
export function checkChoices(now: Dials, choices: Choices): Dials {
  for (const name of Object.keys(choices)) if (!(name in LIMITS)) throw new RangeError(`There is no policy called ${name}`);
  const changes = { ...UNTOUCHED, ...choices };
  for (const name of DIALS) {
    const { perYear, total, lowest = -total, unit } = LIMITS[name], change = changes[name];
    if (!Number.isFinite(change) || Math.abs(change) > perYear)
      throw new RangeError(`${name} can change by at most ${perYear}${unit} a year, not ${change}`);
    if (Math.abs(now[name] + change) > total + 1e-9)
      throw new RangeError(`${name} can move at most ${total}${unit} from where it started`);
    if (now[name] + change < lowest - 1e-9) throw new RangeError(`${name} cannot go below ${lowest}${unit}`);
  }
  return changes;
}
export const applyChanges = (now: Dials, change: Dials): Dials =>
  ({
    tax: now.tax + change.tax, companyTax: now.companyTax + change.companyTax, health: now.health + change.health,
    education: now.education + change.education, building: now.building + change.building, homes: now.homes + change.homes, industry: now.industry + change.industry,
    skilled: now.skilled + change.skilled, family: now.family + change.family,
    refugees: now.refugees + change.refugees, support: now.support + change.support, welfare: now.welfare + change.welfare,
    integrity: now.integrity + change.integrity, preparation: now.preparation + change.preparation,
    wealthTax: now.wealthTax + change.wealthTax, policing: now.policing + change.policing,
  });

export const changesBetween = (before: Dials, now: Dials): Dials => DIALS.reduce((all, name) => ({ ...all, [name]: now[name] - before[name] }), UNTOUCHED);

/** Yearly cost of one step, in % of GDP: watchdogs, courts and police, or public money handed to friends. Assumed. */
const CLEAN_UP_COST = 0.2, FAVOURS_COST = 0.2;
/** What the dials add to the budget balance, before any effect on growth. Newcomers are counted separately. */
export const budgetEffect = ({ tax, companyTax, health, education, building, homes, industry, welfare, integrity, preparation, wealthTax, policing }: Dials) =>
  tax + companyTax + wealthTax - policing - health - education - building - homes - industry - welfare - preparation - (integrity > 0 ? CLEAN_UP_COST : -FAVOURS_COST) * integrity;

export type PolicyRules = {
  /** % of income lost in the end, as businesses invest less, for each 1% of GDP of extra company tax. */
  companyTaxDamage: number;
  /** The same for each 1% of GDP of tax on inheritances and large fortunes. */
  wealthTaxDamage: number;
  /** % of GDP lost by the second year, for each 1% of GDP of extra tax on people. */
  taxDamage: number;
  /** Share of that loss won back over the following four years. */
  taxRecovery: number;
  /** % of GDP gained by the second year, for each 1% of GDP of extra spending. It fades over the following four. */
  spendingBoost: number;
  /** Yearly income from each 1 of extra public works. */
  buildingReturn: number;
  /** % fewer deaths at every age, for each 1% more spent on health. */
  livesSaved: number;
  /** % more income for each extra year of life. */
  healthReturn: number;
  /** Extra years of schooling, or learning worth as much, from a full education with 1% more spent on it. */
  schoolYears: number;
  /** % more income for each extra year of schooling the average worker has. */
  schoolReturn: number;
  /** % change in income per person for each 1% that chosen extra migration adds to the population, beyond its effect on the mix of ages. */
  newcomerReturn: number;
  /** Share of a year's extra building that is lost if it fails. The money is spent all the same. */
  buildLoss: number;
  /** Average years until the rest of it is finished. */
  buildLate: number;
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
  + pulse(changes.map((c) => c.health + c.education + c.building + c.homes + c.industry + c.welfare + c.preparation + c.policing), rules.spendingBoost, 1);

/** Share of public buildings, roads and rail that wears out each year. */
const WEAR = 0.045;
/** Extra public works in % of GDP. They wear out, shrink beside a growing economy, and need steady spending to keep. */
export const nextWorks = (works: number, building: number, growth: number) => (works * (1 - WEAR)) / (1 + growth / 100) + building;

/** Everything Australia spends on health, public and private, in % of GDP. */
const HEALTH_SPENDING = 10;
/** Share of the gap closed each year: hospitals and staff take time to build up or run down. */
const CARE_SPEED = 0.2;
/** Quality of care compared with the start (0 is the same, 0.1 is about 10% more), moving slowly to what the budget pays for. */
export const nextCare = (care: number, health: number) => care + CARE_SPEED * (Math.log(1 + health / HEALTH_SPENDING) - care);

/** Health out of 100: 0 is an average life of 50 years, 100 is a life of 100 years. */
export const healthScore = (lifeExpectancy: number) => Math.min(Math.max((lifeExpectancy - 50) * 2, 0), 100);

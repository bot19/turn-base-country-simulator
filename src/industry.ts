/** How a country earns its living. Both traits move slowly. */
export type IndustryRules = {
  /** How much wider the range of industries ends up, in standard deviations between countries, for each 1% of GDP a year spent helping new ones start. */
  newIndustries: number;
  /** Points of yearly growth from a range one standard deviation wider than at the start. */
  industryGrowth: number;
  /** Share by which mining shrinks beside the rest of the economy when the range is one standard deviation wider. */
  miningShrink: number;
  /** % of GDP the budget gains or loses while resource prices leave the economy 1% bigger or smaller. */
  resourceTaxShare: number;
  /** Share of a year's extra help for new industries that is lost if it fails. */
  industryLoss: number;
};

/** Mining as a % of Australia's output, Reserve Bank snapshot, December 2026. Used for every start year. */
export const MINING = 9.2;
/** Share of the gap closed each year: new industries take about 20 years to grow. */
const INDUSTRY_SPEED = 0.05;
/** Mining or oil as a % of the economy at which a country is fully exposed to world prices. Assumed, close to an oil state. */
const FULLY_EXPOSED = 40;

/** Range of industries compared with the start (0 is the same, 1 is one standard deviation wider), moving slowly to what the spending supports. `spending` counts extra money at what it turned out to be worth. */
export const nextIndustries = (industries: number, spending: number, rules: IndustryRules) =>
  industries + INDUSTRY_SPEED * (rules.newIndustries * spending - industries);

/** Mining as a % of the economy. A wider range of industries makes it matter less. */
export const miningShare = (start: number, industries: number, rules: IndustryRules) => start * Math.exp(-rules.miningShrink * industries);

/** 0 is untouched by resource prices, 1 is fully exposed. */
export const resourceExposure = (mining: number) => Math.min(mining / FULLY_EXPOSED, 1);

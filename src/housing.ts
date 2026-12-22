import { sum, type BySex } from "./history.ts";

/** What each public home costs, land included, in years of GDP per person. About $500,000. */
const HOME_PRICE = 5;
/** Share of homes knocked down each year. If nobody builds, the number of homes shrinks by this. */
const DEMOLISHED = 0.2;
/** Most homes that can be added in a year, as a % of all homes. There are only so many builders. */
const MOST_BUILT = 2;
/** Share of a surplus closed each year. Builders stop quickly when homes are hard to sell. */
const SURPLUS_SPEED = 0.1;

export type HousingRules = {
  /** % that housing gets dearer for each 1% more adults per home. */
  scarcityPrice: number;
  /** How fast builders react: the share of a shortage they close each year, and how quickly they notice a change in demand. */
  builderSpeed: number;
  /** Public homes that add to the total, as a share of those built. The rest replace homes that private builders would have built. */
  publicKept: number;
};

export type Housing = {
  homes: number;
  /** Rents and prices compared with incomes, where 1 is the start. */
  housingCost: number;
  /** Growth in the number of adults that builders are used to and plan for. % a year. */
  builderPace: number;
};

export const adults = (p: BySex) => sum(p.female.slice(15)) + sum(p.male.slice(15));

/**
 * People arrive or grow up faster than builders are used to, so homes get scarce and dear, and building slowly catches up.
 * `spending` is on public homes, in % of GDP.
 */
export function nextHousing(now: Housing, before: BySex, after: BySex, people: number, spending: number, rules: HousingRules): Housing {
  // % more adults per home than at the start. Below zero is a surplus.
  const shortage = (Math.log(now.housingCost) / rules.scarcityPrice) * 100;
  const publicHomes = (spending * people) / HOME_PRICE / now.homes; // % of all homes
  const wanted = now.builderPace + (shortage > 0 ? rules.builderSpeed : SURPLUS_SPEED) * shortage + rules.publicKept * publicHomes;
  const homes = now.homes * (1 + Math.min(Math.max(wanted, -DEMOLISHED), MOST_BUILT) / 100);
  const demand = (adults(after) / adults(before) - 1) * 100;
  return {
    homes, housingCost: now.housingCost * (adults(after) / homes / (adults(before) / now.homes)) ** rules.scarcityPrice,
    builderPace: now.builderPace + rules.builderSpeed * (demand - now.builderPace),
  };
}

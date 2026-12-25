import { newGovernment } from "./approval.ts";
import { ageSpending, migrationNeed } from "./ageing.ts";
import { groupOf, loadPanel } from "./birth-rate-panel.ts";
import { learnRule, recentRates } from "./birth-rate.ts";
import { usable } from "./birth-rate-score.ts";
import { calibrate } from "./calibrate.ts";
import { BUDGET, type CountryRules, type CountryState } from "./country.ts";
import { KINDS, learnEconomyRule, pastOf } from "./economy.ts";
import { NO_LESSONS } from "./education.ts";
import { figure, loadEconomy, type EconomySeries } from "./economy-panel.ts";
import { adults } from "./housing.ts";
import { loadHistory, mean, range, total, yearOf } from "./history.ts";
import { MINING } from "./industry.ts";
import { USUAL_MINISTERS } from "./ministers.ts";
import { shareOf, usualWaiting } from "./newcomers.ts";
import { USUAL_LOOKING_OUT, USUAL_PREPARATION } from "./pandemic.ts";
import { lifeExpectancy } from "./population.ts";
import { UNTOUCHED } from "./policies.ts";
import { USUAL_WEALTH_GAP, decentIncomeAt, payFrom, povertyFrom } from "./society.ts";
import { USUAL_SPEAKING_UP } from "./scandal.ts";
import { USUAL_STRENGTH, startingSkill } from "./strength.ts";
import { USUAL_SOURCES } from "./source.ts";
import { typical, withSettings, type Settings } from "./versions.ts";

const births = loadPanel();
const economy = loadEconomy();
const learning = Object.keys(births.countries).filter((c) => groupOf(c) === "learning");

/** Real figures for a country. Throws if one is missing. */
export const realIn = (code: string) => (name: EconomySeries, year: number): number => {
  const value = figure(economy, code, name, year);
  if (value === undefined) throw new Error(`No ${name} for ${code} in ${year}. Try: npm run data:budget`);
  return value;
};
export const real = realIn("AUS");
/** Births per woman, if recorded. */
export const birthsIn = (code: string, year: number): number | undefined => births.countries[code].birthRate[year - births.firstYear] ?? undefined;
export const recentBirths = (code: string, year: number) => recentRates(births, code, year);
/** Growth per person over the last five years. */
export const growthOf = (code: string, year: number) => pastOf(economy, code, KINDS.growth, year)!;

/**
 * Births, deaths and migrant ages are learned from 1990 up to `knownTo`, the year the run starts from.
 * Other learned parts use 1990-2010 only. The uncertain numbers come from `settings`.
 */
export function australiaRules(settings: Settings = typical, knownTo = 2010): CountryRules {
  learned ??= {
    birthRate: learnRule(births, usable(births, learning, ["wealth"], 1991, 2010), 1991, 2010, { causes: ["wealth"], momentum: true }),
    growth: learnEconomyRule(economy, learning, 1991, 2010, KINDS.growth, ["recent", "workers"]),
    budget: BUDGET, jobs: { perPointOfGrowth: 0, recovery: 0, deepSlump: 0 }, disasterReady: 0, debtLeak: 0, ageCost: 0, pensionFade: 0, healthPriceRise: 0, crisisSpending: 0, 
    policies: { companyTaxDamage: 0, wealthTaxDamage: 0, taxDamage: 0, taxRecovery: 0, spendingBoost: 0, buildingReturn: 0, livesSaved: 0, healthReturn: 0, schoolYears: 0, schoolReturn: 0, newcomerReturn: 0, buildLoss: 0, buildLate: 1 },
    debtCosts: { interestRate: 0, riskPremium: 0, crowding: 0 }, repairEffort: 0,
    sacrifice: { strictFirst: 0, rallyApproval: 0, togetherness: 0, splitApart: 0, voteFollow: 0, voteEases: 0, voteLost: 0 },
    happiness: { incomeJoy: 0, lifeJoy: 0, joblessPain: 0, slumpPain: 0, crimePain: 0, strainPain: 0, housingPain: 0, crowdPain: 0, povertyPain: 0, gapPain: 0, griefPain: 0 },
    newcomers: { jobScarcity: 0, supportBoost: 0 }, pull: { jobsPull: 0, incomePull: 0, safetyPull: 0 }, source: { schoolWork: 0, schoolPay: 0, warCrime: 0, youthCrime: 0 }, crime: { joblessCrime: 0, refugeeCrime: 0, povertyCrime: 0, policeHelp: 0 }, housing: { scarcityPrice: 0, builderSpeed: 0, publicKept: 0 },
    industry: { newIndustries: 0, industryGrowth: 0, miningShrink: 0, resourceTaxShare: 0, industryLoss: 0 },
    approval: { reactionSize: 0, resultSize: 0, campaignPower: 0, strikeCost: 0, neglectAnger: 0 },
    society: { joblessPoverty: 0, incomePoverty: 0, housingPoverty: 0, welfareHelp: 0, welfareIdle: 0, payCurve: 0, houseGap: 0, ownerGap: 0, fortunesGrow: 0, fortunesTaxed: 0, povertyDeaths: 0, breakdownForce: 0, healSpeed: 0, breakdownCost: 0, defaultCost: 0 },
    strength: { creep: 0, cleanUp: 0, favourHarm: 0, crisisWear: 0, corruptionCost: 0, taxLeak: 0, gangCrime: 0 },
    scandal: { exposure: 0, scandalCost: 0, habit: 0, forceOut: 0, jail: 0, jailLesson: 0, cleanUpPride: 0, blameTop: 0 },
    ministers: { betterChance: 0, worstPick: 0 },
    pandemic: { pandemicDeaths: 0, poorAdvice: 0, eachOther: 0, cannotStay: 0, strictWins: 0, strictTires: 0, strictRecovery: 0, strictCost: 0, strictAnger: 0, gapMistrust: 0, fearMistrust: 0, prepCost: 1, prepSpeed: 0, prepHelp: 0, keepOutHard: 0, keptOut: 0, keepOutCost: 0, reopenDeaths: 0 },
  };
  const population = populationRules.get(knownTo) ?? calibrate(loadHistory("australia"), 1990, knownTo);
  populationRules.set(knownTo, population);
  return withSettings({ ...learned, population }, settings);
}
const populationRules = new Map<number, CountryRules["population"]>();
let learned: Omit<CountryRules, "population"> | undefined;

/** Australia's own average debt leak in 1991-2010, for checks against later history. The sandbox starts in 2023, so it uses 1991-2023. */
export const LEAK_TO_2010 = 0.16;

/** Average years of schooling of an adult in 2023, from the UN. Used for every start year. */
const SCHOOLING = 12.9;
/** Average answer in 2022-2024, World Happiness Report. Used for every start year. */
const HAPPINESS = 6.97;

/** Homes in December 2023, ABS. Earlier start years are assumed to have had as many adults per home. */
const HOMES = 11_134_600;
const adultsIn = (year: number) => adults(yearOf(loadHistory("australia"), year).population);

/** Long-run yearly migration. Treasury's assumption in its 2026 Intergenerational Report, close to the 20-year average of 242,000. */
export const USUAL_MIGRATION = 235_000;
/** What really happened after the sandbox's starting year, in years to 30 June. ABS Overseas Migration, 2025-26 release. */
const RECENT_MIGRATION: Record<number, number> = { 2024: 429_160, 2025: 301_480, 2026: 286_410 };
/** Migration in `year` if nothing unusual happens and no policy changes. */
export const ordinaryMigration = (year: number) => RECENT_MIGRATION[year] ?? USUAL_MIGRATION;

/** Years between federal elections. */
const TERM = 3;

const usualJobless = (year: number) => mean(range(year - 4, year).map((y) => real("unemployment", y)));
/** Pay and poverty, worked out from that year's jobs. */
const societyIn = (year: number) => {
  const { society } = australiaRules(typical, year), wealth = real("wealth", year), jobs = { unemployment: real("unemployment", year), usualUnemployment: usualJobless(year) };
  const pay = payFrom(jobs.unemployment, jobs.usualUnemployment, society);
  return { pay, poverty: povertyFrom({ ...jobs, wealth, decentIncome: decentIncomeAt(wealth), pay, housingCost: 1, welfare: 0, printed: 0 }, society) };
};

/** Australia as it really was in `year`, with a new government. The budget figures need the IMF download. `term` is the years between elections. */
export const australiaIn = (year: number, budget = { balance: real("balance", year), debt: real("debt", year), debtBefore: real("debt", year - 1) }, term = TERM): CountryState => ({
  code: "AUS", usual: { lookingOut: USUAL_LOOKING_OUT, preparation: USUAL_PREPARATION },
  year, population: yearOf(loadHistory("australia"), year).population, mortality: yearOf(loadHistory("australia"), year).mortality,
  birthRates: recentRates(births, "AUS", year), personGrowth: pastOf(economy, "AUS", KINDS.growth, year)!,
  growth: real("growth", year), wealth: real("wealth", year), unemployment: real("unemployment", year),
  usualUnemployment: usualJobless(year), crisisCost: 0,
  dials: UNTOUCHED, dialChanges: [], works: 0, worksBefore: 0, lateWorks: 0, buildSkill: startingSkill(USUAL_STRENGTH), industrySkill: startingSkill(USUAL_STRENGTH), crowding: 0, industries: 0, usualMining: MINING, mining: MINING, resourceTax: 0, investment: 0,
  politics: newGovernment({ unemployment: real("unemployment", year), incomeGrowth: pastOf(economy, "AUS", KINDS.growth, year)!.at(-1)!, care: 0, housingCost: 1, crime: 1, breakdown: 0, wealthGap: USUAL_WEALTH_GAP, strength: USUAL_STRENGTH, ...societyIn(year) }, term),
  repair: 0, ...societyIn(year), wealthGap: USUAL_WEALTH_GAP, strength: USUAL_STRENGTH, usualStrength: USUAL_STRENGTH, cleanUpSkill: startingSkill(USUAL_STRENGTH), speakingUp: USUAL_SPEAKING_UP, recentScandals: 0, watched: 0, ministers: USUAL_MINISTERS, lookingOut: USUAL_LOOKING_OUT, preparation: USUAL_PREPARATION, strictTired: 0, strictLoss: 0, heldBack: 0, reopened: 0, blamed: 0, disasterLost: 0, policing: 0, voteWait: 0, mandate: 0, rally: 0, grief: 0, strengthGapBefore: 0, decentIncome: decentIncomeAt(real("wealth", year)), breakdown: 0, breakdownBefore: 0, forcedCuts: 0, printed: 0, lockedOut: 0, defaults: 0,
  care: 0, extraYears: 0, lifeExpectancy: lifeExpectancy(yearOf(loadHistory("australia"), year).mortality),
  lessons: NO_LESSONS, schooling: SCHOOLING, usualSchooling: SCHOOLING, happiness: HAPPINESS, incomeDrop: 0,
  usualAgeSpending: ageSpending(yearOf(loadHistory("australia"), year).population), ageingCost: 0, pension: 1, healthPrice: 1,
  migrationNeed: migrationNeed(yearOf(loadHistory("australia"), year).population, yearOf(loadHistory("australia"), year).mortality, australiaRules(typical, year).population.migrationShare),
  sources: USUAL_SOURCES, waiting: usualWaiting(USUAL_MIGRATION), usualWaiting: usualWaiting(USUAL_MIGRATION), newcomerJobless: 0, newcomerCost: 0, crime: 1, placesFilled: 1, unplanned: 0,
  refugeesBefore: (usualWaiting(USUAL_MIGRATION).refugees / total(yearOf(loadHistory("australia"), year).population)) * 100,
  strain: shareOf(usualWaiting(USUAL_MIGRATION), total(yearOf(loadHistory("australia"), year).population)), 
  homes: (HOMES * adultsIn(year)) / adultsIn(2023), housingCost: 1, builderPace: ((adultsIn(year) / adultsIn(year - 10)) ** 0.1 - 1) * 100, ...budget,
});

import type { Code } from "./countries.ts";
import { allowed, howItWent, nextRally, strictCostIn, thanks, voteOn, type Mandate, type SacrificeRules, type Vote } from "./sacrifice.ts";
import { electionIn, getThrough, sizeOf, nextInvestment, neglectCost, nextPolitics, type ApprovalRules, type Politics } from "./approval.ts";
import { ageSpending, dearerHealth, migrationNeed } from "./ageing.ts";
import { attempt, chanceOf, type Attempt, type Rolls } from "./chance.ts";
import { nextBirthRate, type BirthRateRule } from "./birth-rate.ts";
import type { PopulationRules } from "./calibrate.ts";
import { lessonsShared, nextCrowding, worksShared } from "./crowding.ts";
import { extraInterest, nextDebt, nextRepair, type DebtCosts } from "./economy.ts";
import { nextHappiness, type HappinessRules } from "./happiness.ts";
import { miningShare, nextIndustries, type IndustryRules } from "./industry.ts";
import { experienceWith, grasp, nextMinisters, type MinisterRules } from "./ministers.ts";
import { nextHousing, type Housing, type HousingRules } from "./housing.ts";
import { mean, sum, total, type BySex } from "./history.ts";
import { EDUCATION_SPENDING, nextLessons, workersLessons, type Lessons } from "./education.ts";
import { applyRule, type LinearRule } from "./least-squares.ts";
import {
  MIX, addKinds, budgetCostOf, byKind, helpFrom, jobDemand, joblessFrom, joinWaiting, nextCrime, nextPolicing, policeWork, nextWaiting, payEffect, shareOf, stillWaiting, type ByKind, type CrimeRules, type NewcomerRules,
} from "./newcomers.ts";
import { USUAL_PREPARATION, checkResponse, livesLost, nextHeldBack, nextLookingOut, nextPreparation, nextTired, outbreakIn, strictLossFrom, withIllness, type PandemicRules, type Plan, type Toll } from "./pandemic.ts";
import { lifeExpectancy, stepPopulation } from "./population.ts";
import { finishLate, nextJobSkill, splitWorks, tryJob, worth } from "./projects.ts";
import { skilledArrivals, type PullRules } from "./pull.ts";
import {
  NO_CHANGE, POLICY_MEMORY, applyChanges, budgetEffect, changesBetween, checkChoices, demandGrowth, nextCare, nextWorks, type Dials, type PolicyRules, UNTOUCHED,
} from "./policies.ts";
import {
  USUAL_POVERTY, afterCuts, damageFrom, lend, nextBreakdown, nextDecentIncome, nextWealthGap, payFrom, povertyFrom, pressuresOn, type SocietyRules,
} from "./society.ts";
import { gangsFrom, nextSkill, nextStrength, nextUsualStrength, taxLost, type StrengthRules } from "./strength.ts";
import { favoursLeft, nextSpeakingUp, prideIn, scandalFrom, scandalSize, type Scandal, type ScandalRules } from "./scandal.ts";
import { USUAL_SOURCES, blend, crimeRisk, easeOf, migrantsByAge, payOf, type SourceRules, type Sources } from "./source.ts";
import { withWar, type WarRefugees } from "./wars.ts";
import type { Shock } from "./world-events.ts";

/** % more deaths at every age, a year later, when society has broken down completely. Assumed. */
const BREAKDOWN_DEATHS = 10;

/** Everything the simulator remembers about a country. Percentages unless noted. */
export type CountryState = Housing & {
  code: Code;
  /** Where looking out for each other and readiness for a pandemic sit in this country if nothing changes. */
  usual: { lookingOut: number; preparation: number };
  year: number;
  population: BySex;
  /** Births per woman, last 6 years, oldest first. */
  birthRates: number[];
  /** Growth in GDP per person, last 5 years, oldest first. Leaves out shocks, which run their own course,
   * and changes in the share of workers, which raise or lower income once and do not build momentum. */
  personGrowth: number[];
  /** Growth of the whole economy last year. */
  growth: number;
  /** GDP per person, 2021 international dollars. */
  wealth: number;
  unemployment: number;
  /** Where unemployment settles when nothing unusual is happening. */
  usualUnemployment: number;
  /** % of GDP; negative is a deficit. Includes crisis costs, policies and extra interest. */
  balance: number;
  /** The part of the deficit caused by shocks. It halves each year. */
  crisisCost: number;
  /** Every policy compared with the starting year. Units are in `LIMITS`. */
  dials: Dials;
  /** Yearly changes to them whose effects are still arriving, oldest first. */
  dialChanges: Dials[];
  /** Public works beyond what the starting budget would have built for the usual number of people, in % of GDP. Extra migrants share what is there, which lowers it. */
  works: number;
  /** The same a year earlier. New works start paying off the year after they are built. */
  worksBefore: number;
  /** Extra works that are paid for but running late, in % of GDP. */
  lateWorks: number;
  /** Experience in building projects and in helping new industries, out of 100. Each grows with every year of trying. */
  buildSkill: number;
  industrySkill: number;
  /** How this year's extra building, and extra help for new industries, turned out, if there was any. */
  buildTry?: Attempt;
  industryTry?: Attempt;
  /** % more people than hospitals and schools have staff for, because of extra migrants. Below zero if there are fewer than usual. */
  crowding: number;
  /** Quality of health care, once staff have caught up, compared with the start. See `nextCare`. */
  care: number;
  /** Range of industries compared with the start. 0 is the same, 1 is one standard deviation between countries wider. */
  industries: number;
  /** Mining as a % of the economy at the start. */
  usualMining: number;
  /** The same now. The bigger it is, the more resource prices matter. */
  mining: number;
  /** What high (+) or low (-) resource prices do to the budget this year. % of GDP. */
  resourceTax: number;
  /** % of income gained or lost because businesses invest more or less than at the start. */
  investment: number;
  politics: Politics;
  /** % that pay is above (+) or below (-) usual, because jobs are easy or hard to find. */
  pay: number;
  /** % of people who cannot afford a decent life. */
  poverty: number;
  /** GDP per person at which incomes just pay for a decent life. */
  decentIncome: number;
  /** How unevenly wealth is shared: 0 is equal, 1 is one household owning everything. */
  wealthGap: number;
  /** How well courts, police and the public service work, and how honest they are, out of 100. */
  strength: number;
  /** Experience in catching corruption, out of 100. It grows with every year of trying. */
  cleanUpSkill: number;
  /** This year's fight against corruption, if there was one. */
  cleanUp?: Attempt;
  /** How much people object to corruption and dare to say so, out of 100. It follows state strength, over decades. */
  speakingUp: number;
  /** What came of this year's favours for donors, if there were any. */
  scandal?: Scandal;
  /** How good the ministers are, out of 100. Poor ones get less done and fail more often. A replacement is usually worse, then learns. */
  ministers: number;
  /** How far people trust and protect each other, out of 100. It moves slowly, down with a wider wealth gap and with breakdown. */
  lookingOut: number;
  /** How ready the country is for a pandemic, out of 100: plans, staff and supplies. It builds up over years of paying for it, and wears out as fast when the money stops. */
  preparation: number;
  /** How this year's pandemic was handled and how many people died of it, if there was one. */
  pandemic?: Toll;
  /** This year's election, if there was one: the chance of winning, and 1 if the government won or 0 if it lost. */
  election?: Attempt;
  /** This year's vote on sharing a cost, if there was one, and years until people will be asked again. A new pandemic is always reason enough. */
  vote?: Vote;
  voteWait: number;
  /** What people settled about the pandemic under way. */
  mandate: Mandate;
  /** The part of `lookingOut` that comes from how the last pandemic went. It fades. */
  rally: number;
  /** Extra police, courts and prisons that are working, in % of the usual. */
  policing: number;
  /** People killed by floods and fires this year, smoke included. */
  disasterLost: number;
  /** Deaths in a pandemic this year, per 1,000 people. */
  grief: number;
  /** Illness kept out so far in this pandemic, where 1 is a full year of COVID-19. Some of its deaths come the year after it ends. */
  heldBack: number;
  /** People who died this year because borders reopened after an illness was kept out. */
  reopened: number;
  /** People who died this year because of what this government chose: more than would have if it had changed nothing. Never below zero. */
  blamed: number;
  /** How tired people are of strict rules: 1 the year after they were used, 0 once they have got over it. */
  strictTired: number;
  /** % of income strict rules, or keeping an illness out, are costing this year. It comes back when they end. */
  strictLoss: number;
  /** Scandals people still hold against the government. They fade. */
  recentScandals: number;
  /** Years left in which the government is watched too closely to do favours, because someone fell. Asking for them changes nothing. */
  watched: number;
  /** Where it would be if only the usual slow creep of corruption had happened. */
  usualStrength: number;
  /** The difference between those two a year earlier. It takes a year to cost income. */
  strengthGapBefore: number;
  /** 0 is calm, 100 is collapse. */
  breakdown: number;
  /** The same a year earlier. Its harm takes a year. */
  breakdownBefore: number;
  /** Spending cuts forced on a government nobody will lend to, in % of GDP. On top of `dials`. */
  forcedCuts: number;
  /** Money printed this year because nobody would lend, in % of GDP. */
  printed: number;
  /** Years left before anyone lends to it again. */
  lockedOut: number;
  /** How many times it has gone broke and stopped paying its debts. */
  defaults: number;
  /** Years a newborn can expect to live, if this year's death rates never changed. A pandemic lowers it while it lasts. */
  lifeExpectancy: number;
  /** Deaths per person at each age this year, with any pandemic. Only the rating uses it. */
  mortality: BySex;
  /** The part of life expectancy which comes from health spending choices. */
  extraYears: number;
  /** Extra learning at each age from education spending choices. */
  lessons: Lessons;
  /** Average years of schooling of an adult at the start. */
  usualSchooling: number;
  /** The same now. The part above or below usual comes from education spending choices. */
  schooling: number;
  /** Average answer to "how good is your life, from 0 to 10?" Nothing depends on it yet. */
  happiness: number;
  /** % that income per person fell this year. 0 if it grew. */
  incomeDrop: number;
  /** Newcomers who would be working if they worked as much as other Australians, but are not yet. */
  waiting: ByKind;
  /** Where the people in `waiting` came from, on average. */
  sources: Sources;
  /** The number waiting if migration policy and the groups who come had never changed. Growth and jobs already allow for these people. */
  usualWaiting: ByKind;
  /** Points of unemployment caused by the difference between those two. */
  newcomerJobless: number;
  /** What that difference, and extra help for refugees, costs the budget. % of GDP. */
  newcomerCost: number;
  /** Refugees in `waiting` a year earlier, as a % of the population, counted by how much each adds to crime. Their effect takes a year. */
  refugeesBefore: number;
  /** What the mix of ages cost the government at the start. % of GDP. */
  usualAgeSpending: number;
  /** Size of the age pension against GDP per person, where 1 is the start. */
  pension: number;
  /** Extra cost since then: more pensions, health and aged care, less any saving on schools. % of GDP. */
  ageingCost: number;
  /** Cost of health care for a person of any given age, against GDP per person, where 1 is the start. */
  healthPrice: number;
  /** Migrants needed each year to stop the number of working-age people falling. Advice only: nothing follows it by itself. */
  migrationNeed: number;
  /** Refugees who came this year without being invited. A government can offset them by planning fewer. */
  unplanned: number;
  /** Share of the skilled places offered this year that were filled. */
  placesFilled: number;
  /** `waiting` as a % of the population. */
  strain: number;
  /** Crime per person, where 1 is the starting level. */
  crime: number;
  debt: number;
  /** Debt a year earlier, which set this year's interest bill. */
  debtBefore: number;
  /** Extra tax raised because debt is high, in % of GDP. Every government does it, on top of `dials`. */
  repair: number;
};

/**
 * What the world does to the country this year. `rivalIncome` is GDP per person in a typical rich country, which competes for skilled migrants.
 * Leave it out when replaying history: real migration already shows how many came. `sources` is who comes this year, if not the usual groups. `wars` is who comes because of wars.
 * `usualMortality` is this year's death rates had the government changed nothing, with the same luck. Without it nobody is blamed for deaths. `rolls` decides whether hard things work. Leave it, or any one roll, out for average luck.
 */
export type Outside = { netMigration: number; prices: number; shock: Shock; rivalIncome?: number; sources?: Partial<Sources>; wars?: WarRefugees; rolls?: Partial<Rolls>; usualMortality?: BySex };

export type CountryRules = {
  population: PopulationRules;
  birthRate: BirthRateRule;
  /** Uses `recent` and `workers`. */
  growth: LinearRule;
  jobs: { perPointOfGrowth: number; recovery: number; deepSlump: number };
  /** Share of the harm from a flood or fire that being fully prepared avoids. */
  disasterReady: number;
  /** Uses `level`, `growth` and `growthBefore`; gives the change in balance. */
  budget: LinearRule;
  debtLeak: number;
  /** How much of the extra cost of an older population reaches the budget. 1 is all of it. */
  ageCost: number;
  /** Share by which the age pension shrinks each year, against GDP per person, as superannuation replaces it. */
  pensionFade: number;
  /** Share by which health care gets dearer each year, faster than incomes: new treatments, better care, wages.
   * Only the part the budget rule does not already allow for: it was learned from years when health care was getting dearer too. */
  healthPriceRise: number;
  /** Extra deficit for each point of growth lost to a shock. */
  crisisSpending: number;
  policies: PolicyRules;
  debtCosts: DebtCosts;
  /** Extra tax governments raise for each 1% of GDP of debt above the usual level, in % of GDP. */
  repairEffort: number;
  happiness: HappinessRules;
  newcomers: NewcomerRules;
  pull: PullRules;
  source: SourceRules;
  crime: CrimeRules;
  housing: HousingRules;
  industry: IndustryRules;
  approval: ApprovalRules;
  society: SocietyRules;
  strength: StrengthRules;
  scandal: ScandalRules;
  ministers: MinisterRules;
  pandemic: PandemicRules;
  sacrifice: SacrificeRules;
};

/** Tested: learned from 1991-2010 in the learning countries. See docs/economy-test.md. */
export const BUDGET: LinearRule = { base: -1.042, weights: { level: -0.29, growth: 0.168, growthBefore: -0.046 } };

/** Share of people aged 15 to 64. */
export const workingAge = (p: BySex) => ((sum(p.female.slice(15, 65)) + sum(p.male.slice(15, 65))) / total(p)) * 100;

/** % of the population who are out of work because migration policy changed. Below zero if there are fewer than usual. */
const extraWaiting = (s: { population: BySex; waiting: ByKind; usualWaiting: ByKind }) =>
  shareOf(byKind((kind) => s.waiting[kind] - s.usualWaiting[kind]), total(s.population));

/** % more deaths in the year of a disaster the size of the 2019-20 fires, and % of homes lost. */
const DISASTER_DEATHS = 0.28, HOMES_LOST = 0.03;
const moreDeaths = ({ female, male }: BySex, percent: number): BySex => ({ female: female.map((rate) => rate * (1 + percent / 100)), male: male.map((rate) => rate * (1 + percent / 100)) });

/** Points of growth below usual in a year that businesses ride out by cutting hours, not people. Beyond it, they close and jobs go much faster. */
const RIDDEN_OUT = 3;
/** Growth above or below usual as workers feel it: each point past what can be ridden out counts for more. */
export const slumpFelt = (gap: number, deepSlump: number) => gap - deepSlump * Math.max(-gap - RIDDEN_OUT, 0);

/** Moves the country forward one year. Pure: same inputs always give the same result. An unpopular government gets only part of `plan` through, but its response to a pandemic always happens. */
export function stepCountry(state: CountryState, outside: Outside, rules: CountryRules, plan: Plan = NO_CHANGE): CountryState {
  const { pandemic: response = "advise", ask = false, ...choices } = plan, { illness } = outside.shock;
  const wanted = checkChoices(state.dials, choices), isNew = illness > 0 && !state.pandemic;
  // People can only share a real cost, and tire of being asked: once a term, or when a pandemic arrives.
  const costs = sizeOf(wanted) > 0 || (isNew && checkResponse(response) !== "advise");
  if (ask && wanted.integrity < 0) throw new RangeError("Favours for donors cannot be put to a vote");
  const vote = ask && costs && (isNew || state.voteWait === 0) ? voteOn(wanted, illness, state, rules.pandemic, outside.rolls?.vote) : undefined;
  const mandate: Mandate = !illness ? 0 : vote && isNew ? (vote.worked ? 1 : -1) : state.mandate;
  const outbreak = outbreakIn(illness, allowed(checkResponse(response), mandate), state, rules.pandemic, outside.rolls, mandate === 1 ? rules.sacrifice.voteFollow : 0);
  // What people voted for goes through in full. If they refuse, none of it does.
  const passed = vote ? (vote.worked ? wanted : UNTOUCHED) : getThrough(wanted, state.politics, grasp(state.ministers));
  const chosen = applyChanges(state.dials, passed);
  // After a scandal some favours stop, whatever the government wants. It can start again later.
  chosen.integrity = Math.max(chosen.integrity, 0 - favoursLeft({ favours: Math.max(-state.dials.integrity, 0), stopped: state.scandal?.stopped ?? 0, watched: state.watched }));
  const { defaults, lockedOut, forcedCuts, debt } = lend(state);
  // What really happens is what was chosen, less any cuts lenders force.
  const dialsBefore = afterCuts(state.dials, state.forcedCuts), dials = afterCuts(chosen, forcedCuts), chosenChanges = changesBetween(dialsBefore, dials);
  // Governments raise tax as debt climbs, whoever is in charge. It hurts like any other tax.
  const repair = nextRepair(state.repair, debt, rules.repairEffort), changes = { ...chosenChanges, tax: chosenChanges.tax + repair - state.repair };
  const damage = damageFrom(state.breakdown), damageBefore = damageFrom(state.breakdownBefore);
  const year = state.year + 1;

  const chance = chanceOf(experienceWith(state.cleanUpSkill, state.ministers), 100 - state.strength), worked = attempt(chance, outside.rolls?.cleanUp);
  const favours = Math.max(-dials.integrity, 0), { recentScandals, watched, ...scandal } = scandalFrom(favours, state, rules.scandal, outside.rolls);
  const strength = nextStrength(Math.min(state.strength + rules.scandal.jailLesson * scandal.jailed, 100), { integrity: dials.integrity, worked, damage, forcedCuts, crime: state.crime }, rules.strength, state.usualStrength), usualStrength = nextUsualStrength(state.usualStrength, rules.strength);

  const care = nextCare(state.care, dials.health);
  const usualMortality = rules.population.mortalityIn(year);
  const extraDeaths = Math.exp(-rules.policies.livesSaved * (care - state.crowding / 100)
    + (rules.society.povertyDeaths * (state.poverty - USUAL_POVERTY) + BREAKDOWN_DEATHS * damage) / 100);
  const deathRates = (rates: number[]) => rates.map((rate) => rate * extraDeaths);
  const mortality = { female: deathRates(usualMortality.female), male: deathRates(usualMortality.male) };
  // A pandemic passes, so it is left out of `extraYears`, which lasting income depends on, and of the migration need.
  const extraYears = lifeExpectancy(mortality) - lifeExpectancy(usualMortality);
  const withPandemic = (size: number, saved = 0) => withIllness(mortality, size, saved, rules.pandemic);
  // Once borders reopen, some of those who were protected die of it after all.
  const returning = outbreak ? 0 : rules.pandemic.reopenDeaths * state.heldBack;
  const deadlier = outbreak ? withPandemic(illness, outbreak.saved) : returning ? withPandemic(returning) : mortality;
  const lost = deadlier === mortality ? 0 : livesLost(state.population, mortality, deadlier);

  // Floods and fires: being ready means fewer deaths, homes and businesses lost.
  const hit = 1 - rules.disasterReady * ((state.preparation - USUAL_PREPARATION) / (100 - USUAL_PREPARATION)), disasterDeaths = outside.shock.disaster * hit * DISASTER_DEATHS;
  const deadliest = disasterDeaths ? moreDeaths(deadlier, disasterDeaths) : deadlier;
  const disasterLost = disasterDeaths ? livesLost(state.population, deadlier, deadliest) : 0;

  const blamed = outside.usualMortality ? Math.max(livesLost(state.population, outside.usualMortality, deadliest), 0) : 0;

  const birthRate = nextBirthRate(rules.birthRate, state.birthRates, { wealth: state.wealth });
  const level = birthRate / sum(rules.population.fertility);
  const { migrationShare } = rules.population;
  // A closed border stops extra migrants too.
  const offered = byKind((kind) => dials[kind] * 1000 * outside.shock.migration), { rivalIncome } = outside;
  const come = (places: number) => rivalIncome === undefined ? places : skilledArrivals(places, state, rivalIncome, rules.pull) * (1 - damage);
  const usualPlaces = MIX.skilled * outside.netMigration, usualSkilled = come(usualPlaces);
  const places = usualPlaces + offered.skilled, skilled = come(places);
  const wars = outside.wars && { ...outside.wars, people: outside.wars.people * outside.shock.migration }, unplanned = wars?.people ?? 0;
  const extra = { ...offered, skilled: skilled - usualSkilled, refugees: offered.refugees + unplanned }, extraMigrants = extra.skilled + extra.family + extra.refugees;
  const extraPeople = (extraMigrants / total(state.population)) * 100;
  const usualMigration = outside.netMigration - usualPlaces + usualSkilled;
  const usualArrivals = { ...byKind((kind) => MIX[kind] * outside.netMigration), skilled: usualSkilled }, coming = addKinds(usualArrivals, extra);
  const from: Sources = { ...USUAL_SOURCES, ...outside.sources };
  if (wars) from.refugees = withWar(from.refugees, Math.max(coming.refugees - unplanned, 0), wars);
  const migrants = migrantsByAge(usualMigration, migrationShare, usualArrivals, coming, from);
  const { population } = stepPopulation(state.population, {
    fertility: rules.population.fertility.map((rate) => rate * level),
    mortality: deadliest,
    netMigration: 1, migrationShare: migrants, // already people, not shares
  });
  const lessons = nextLessons(state.lessons, dials.education - lessonsShared(state.crowding, EDUCATION_SPENDING), rules.policies.schoolYears, population, migrants);
  const schooling = state.usualSchooling + workersLessons(lessons, population);

  const arrivals = byKind((kind) => Math.max(coming[kind], 0));
  const demand = jobDemand(state.unemployment, state.usualUnemployment, rules.newcomers);
  const waited = stillWaiting(state.waiting, demand, helpFrom(dials.support, rules.newcomers), easeOf(state.sources, rules.source));
  const joined = joinWaiting(arrivals, demand, easeOf(from, rules.source));
  const waiting = addKinds(waited, joined), sources = blend(state.sources, waited, from, joined);
  const usualWaiting = nextWaiting(state.usualWaiting, usualArrivals, demand);
  const waitingBefore = extraWaiting(state), waitingNow = extraWaiting({ population, waiting, usualWaiting });

  const industryTry = tryJob("industry", dials.industry, state.industrySkill, state, outside.rolls);
  const industries = nextIndustries(state.industries, dials.industry * (industryTry ? worth(industryTry.worked, rules.industry.industryLoss) : 1), rules.industry);
  const workers = workingAge(population) - workingAge(state.population);
  const usualPersonGrowth = applyRule(rules.growth, { recent: mean(state.personGrowth), workers });
  // Government borrowing uses up savings that would have built businesses. It is slow, so it costs income but not jobs.
  const crowdedOut = rules.debtCosts.crowding * (state.debt - state.debtBefore);
  // Better roads, and healthier and better taught people, make work go further. Also slow, so also not counted as jobs.
  const paidOff = rules.policies.buildingReturn * (state.works - state.worksBefore)
    + rules.policies.healthReturn * (extraYears - state.extraYears)
    + rules.policies.schoolReturn * (schooling - state.schooling)
    + rules.policies.newcomerReturn * extraPeople
    + rules.industry.industryGrowth * state.industries
    + (rules.strength.corruptionCost * (state.strength - state.usualStrength - state.strengthGapBefore)) / 10
    + payEffect(extra, coming, payOf(from, rules.source), total(state.population)) - (waitingNow - waitingBefore);
  const usualGrowth = ((1 + usualPersonGrowth / 100) * (total(population) / total(state.population)) - 1) * 100 - crowdedOut + paidOff;
  const dialChanges = [...state.dialChanges, changes].slice(-POLICY_MEMORY);
  // Less investment and strikes cost jobs as well as income.
  const investment = nextInvestment(state.investment, dials, rules.policies);
  const strictLoss = strictLossFrom(outbreak, outside.shock, rules.pandemic), strictFall = strictLoss - state.strictLoss;
  const growth = usualGrowth + outside.shock.growth - outside.shock.disasterGrowth * (1 - hit) + demandGrowth(dialChanges, rules.policies)
    + investment - state.investment - strictFall - rules.approval.strikeCost * state.politics.unrest
    - rules.society.breakdownCost * (damage - damageBefore) - (defaults ? rules.society.defaultCost : 0);
  const personGrowth = ((1 + growth / 100) / (total(population) / total(state.population)) - 1) * 100;

  // Growth below the country's own usual pace costs jobs; otherwise unemployment drifts back to normal.
  const othersJobless = state.unemployment - state.newcomerJobless, newcomerJobless = joblessFrom(waitingNow);
  const jobless = othersJobless + rules.jobs.perPointOfGrowth * slumpFelt(growth - usualGrowth, rules.jobs.deepSlump)
    + rules.jobs.recovery * (state.usualUnemployment + rules.society.welfareIdle * dials.welfare - othersJobless) + newcomerJobless;

  // Policies, ageing, dearer health care, resource prices, lost tax and interest are kept apart, or the budget rule would treat them as passing blips and undo them.
  const underlying = state.balance + state.crisisCost - budgetEffect(dialsBefore) - state.repair + state.newcomerCost + state.ageingCost - state.resourceTax
    + dearerHealth(state.healthPrice) + taxLost(state, rules.strength) + extraInterest(state.debtBefore, rules.debtCosts);
  const crisisCost = Math.max((Math.max(strictFall, 0) - outside.shock.budget) * rules.crisisSpending, state.crisisCost / 2);
  const newcomerCost = budgetCostOf(waitingNow) + (arrivals.refugees / total(population)) * dials.support;
  const resourceTax = rules.industry.resourceTaxShare * outside.shock.resources;
  const pension = state.pension * (1 - rules.pensionFade);
  const ageingCost = rules.ageCost * (ageSpending(population, pension) - state.usualAgeSpending);
  const healthPrice = state.healthPrice * (1 + rules.healthPriceRise);
  const balance = underlying + applyRule(rules.budget, { level: underlying, growth, growthBefore: state.growth }) - crisisCost
    + budgetEffect(dials) + repair + resourceTax - newcomerCost - ageingCost - dearerHealth(healthPrice) - taxLost({ strength, usualStrength }, rules.strength) - extraInterest(debt, rules.debtCosts);

  const unemployment = Math.min(Math.max(jobless, 0), 100);
  const housing = nextHousing({ ...state, homes: state.homes * (1 - (HOMES_LOST * outside.shock.disaster * hit) / 100) }, state.population, population, total(population), dials.homes, rules.housing);
  const wealth = state.wealth * (1 + personGrowth / 100), decentIncome = nextDecentIncome(state.decentIncome, wealth);
  const pay = payFrom(unemployment, state.usualUnemployment, rules.society);
  // With no lenders, any gap that forced cuts leave is filled by printing money, which makes everything dearer.
  const printed = lockedOut > 0 ? Math.max(-balance, 0) : 0;
  const poverty = povertyFrom({ unemployment, usualUnemployment: state.usualUnemployment, wealth, decentIncome, pay, housingCost: housing.housingCost, welfare: dials.welfare, printed }, rules.society);
  const wealthGap = nextWealthGap(state.wealthGap, { housingCost: housing.housingCost, pay, companyTax: dials.companyTax, wealthTax: dials.wealthTax }, rules.society);
  const policing = nextPolicing(state.policing, dials.policing);
  // Crime follows this year's jobs and poverty, but refugees who were already here last year.
  const refugeeShare = (s: CountryState) => (s.waiting.refugees / total(s.population)) * 100 * crimeRisk(s.sources.refugees, rules.source);
  const crime = nextCrime(state.crime, { unemployment: state.unemployment, refugeesWaiting: state.refugeesBefore, poverty: state.poverty, damage: damageBefore, gangs: gangsFrom(state, rules.strength), policing: policeWork(state.policing, state.strength) },
    { unemployment, refugeesWaiting: refugeeShare(state), poverty, damage, gangs: gangsFrom({ strength, poverty, unemployment }, rules.strength), policing: policeWork(policing, strength) }, rules.crime);
  const debtNow = nextDebt(debt, balance + printed, growth, outside.prices, rules.debtLeak);
  const breakdown = nextBreakdown(state.breakdown,
    pressuresOn({ unemployment, poverty, crime, approval: state.politics.approval, debt: debtNow, lockedOut, wealthGap }), strength, rules.society);
  // The money is spent either way, so the boost to spending and the cost to the budget do not depend on the roll.
  const buildTry = tryJob("building", dials.building, state.buildSkill, state, outside.rolls);
  const built = buildTry ? splitWorks(dials.building, buildTry.worked, rules.policies.buildLoss) : { ready: dials.building, late: 0 };
  const { finished, late: lateWorks } = finishLate(state.lateWorks, built.late, growth, rules.policies.buildLate);
  const now = {
    wealth, lifeExpectancy: lifeExpectancy(deadliest), poverty, wealthGap, breakdown,
    unemployment, incomeDrop: Math.max(-personGrowth, 0),
    crime, strain: shareOf(waiting, total(population)), housingCost: housing.housingCost,
    grief: (lost / total(state.population)) * 1000,
    works: nextWorks(state.works, built.ready + finished, growth) - worksShared(extraPeople),
  };
  const went = howItWent(outbreak, illness), rally = nextRally(state.rally, went, !!outbreak, rules.sacrifice);
  const politics = nextPolitics(state.politics, changes,
    { unemployment, incomeGrowth: personGrowth, care: care - state.crowding / 100, housingCost: housing.housingCost, crime, poverty, pay, wealthGap, breakdown, strength }, rules.approval, favours,
    scandal.exposed * scandalSize(favours, state.speakingUp, rules.scandal) - worked * prideIn(Math.max(dials.integrity, 0), state.speakingUp, rules.scandal)
    + strictCostIn(outbreak?.strict ?? 0, state.strictTired, isNew, mandate, rules.pandemic.strictAnger, rules.sacrifice) - thanks(went, isNew, rules.sacrifice)
    + (vote && !vote.worked ? rules.sacrifice.voteLost : 0) + neglectCost(blamed, total(state.population), state.speakingUp, rules.approval), vote?.worked ? rules.sacrifice.voteEases : 0);
  return {
    code: state.code, usual: state.usual, ...now, ...housing, politics, investment, happiness: nextHappiness(state.happiness, state, now, rules.happiness),
    year, population, mortality: deadliest, disasterLost, policing, growth, balance, crisisCost, dials: chosen, dialChanges, debtBefore: debt,
    pay, decentIncome, strength, cleanUpSkill: nextSkill(state.cleanUpSkill, dials.integrity), cleanUp: dials.integrity > 0 ? { chance, worked } : undefined,
    speakingUp: nextSpeakingUp(state.speakingUp, strength, rules.scandal), scandal: favours > 0 ? scandal : undefined, recentScandals, ministers: nextMinisters(state.ministers, scandal.forcedOut * (1 - scandal.governor), rules.ministers, outside.rolls), watched: Math.max(watched, state.watched - 1, 0), usualStrength, strengthGapBefore: state.strength - state.usualStrength, breakdownBefore: state.breakdown, forcedCuts, printed, lockedOut, defaults: state.defaults + Number(defaults),
    lookingOut: nextLookingOut(state.lookingOut - state.rally, { wealthGap, breakdown }, rules.pandemic, state.usual.lookingOut) + rally, rally, election: electionIn(politics, outside.rolls?.election), vote, voteWait: vote ? state.politics.term - 1 : Math.max(state.voteWait - 1, 0), mandate, preparation: nextPreparation(state.preparation, dials.preparation, rules.pandemic, state.usual.preparation), strictTired: nextTired(state.strictTired, outbreak?.strict ?? 0, rules.pandemic), strictLoss,
    pandemic: outbreak && { ...outbreak, lost, without: outbreak.saved < 1 ? lost / (1 - outbreak.saved) : livesLost(state.population, mortality, withPandemic(illness)) },
    heldBack: nextHeldBack(state.heldBack, illness, outbreak, rules.pandemic), reopened: outbreak ? 0 : lost, blamed,
    crowding: nextCrowding(state.crowding, extraPeople), worksBefore: state.works, lateWorks,
    buildSkill: nextJobSkill("building", state.buildSkill, dials.building), industrySkill: nextJobSkill("industry", state.industrySkill, dials.industry), buildTry, industryTry,
    industries, usualMining: state.usualMining, mining: miningShare(state.usualMining, industries, rules.industry), resourceTax,
    ageingCost, healthPrice, pension, usualAgeSpending: state.usualAgeSpending, migrationNeed: migrationNeed(population, mortality, migrationShare),
    unplanned, placesFilled: places > 0 ? skilled / places : 1, waiting, sources, usualWaiting, newcomerJobless, newcomerCost, refugeesBefore: refugeeShare(state),
    care, extraYears, lessons, schooling, usualSchooling: state.usualSchooling,
    usualUnemployment: state.usualUnemployment,
    birthRates: [...state.birthRates.slice(1), birthRate],
    personGrowth: [...state.personGrowth.slice(1), usualPersonGrowth - rules.growth.weights.workers * workers],
    debt: debtNow, repair,
  };
}

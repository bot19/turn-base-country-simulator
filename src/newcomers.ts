import { USUAL_STRENGTH } from "./strength.ts";
/** Why people came. Where they lived before can change how each group does: see `source.ts`. */
export const KINDS_OF_NEWCOMER = ["skilled", "family", "refugees"] as const;
export type ByKind = Record<(typeof KINDS_OF_NEWCOMER)[number], number>;

export const byKind = (value: (kind: keyof ByKind) => number): ByKind =>
  ({ skilled: value("skilled"), family: value("family"), refugees: value("refugees") });

/** Share of ordinary migration, from the 2023-24 permanent places. Students and others here for a time are counted in these shares. */
export const MIX: ByKind = { skilled: 0.67, family: 0.24, refugees: 0.09 };
/** Share of all arrivals who would be working if they worked as much as other Australians, but are not yet. */
const WITHOUT_WORK: ByKind = { skilled: 0.04, family: 0.2, refugees: 0.55 };
/** Share of that gap closed each year. */
const SETTLING_SPEED: ByKind = { skilled: 0.3, family: 0.1, refugees: 0.1 };
/** Pay compared with the average migrant. */
const PAY: ByKind = { skilled: 1.13, family: 0.78, refugees: 0.59 };
/** Share of the economy that is paid out as wages. */
const WAGES = 0.6;
/** Share of those without work who are looking for it, and so count as unemployed. */
const LOOKING = 0.4;
/** Share of people who are working or looking for work. */
const WORKFORCE = 0.55;
/** Budget cost of one person without work, as a share of GDP per person: 0.2 in payments and 0.3 in tax not collected. */
const BUDGET_COST = 0.5;

export type NewcomerRules = {
  /** Share by which finding work gets harder for each point of unemployment above usual. */
  jobScarcity: number;
  /** Share by which refugees find work sooner, for each 10% of GDP per person spent on helping each one. */
  supportBoost: number;
};
export type CrimeRules = {
  /** % more crime for each extra point of unemployment, whatever it does to poverty. */
  joblessCrime: number;
  /** % more crime, a year later, for each 1% of the population who are refugees without work. */
  refugeeCrime: number;
  /** % more crime when poverty is 1% higher (12.5% to 12.6%). Doubling poverty does less than twice as much. */
  povertyCrime: number;
  /** % less crime for each 1% more spent on police, courts and prisons. */
  policeHelp: number;
};
/** What Australia spends on police, courts and prisons, in % of GDP. Assumed. */
const POLICE_SPENDING = 2;
/** Share of the gap closed each year: officers take time to hire and train. */
const POLICE_SPEED = 0.3;
/** Extra police, courts and prisons that are working, in % of the usual, moving slowly to what the budget pays for. */
export const nextPolicing = (policing: number, spending: number) => policing + POLICE_SPEED * (Math.log(1 + spending / POLICE_SPENDING) * 100 - policing);
/** What they achieve. Police who take bribes catch fewer crooks. */
export const policeWork = (policing: number, strength: number) => (policing * strength) / USUAL_STRENGTH;
/** % more crime, a year later, when society has broken down completely. Assumed. */
const LAWLESS = 50;

/** How easy it is to find work: 1 in a usual year, less when jobs are scarce. */
export const jobDemand = (unemployment: number, usual: number, rules: NewcomerRules) =>
  Math.min(Math.max(1 - rules.jobScarcity * (unemployment - usual), 0.2), 1.3);

const EVEN: ByKind = { skilled: 1, family: 1, refugees: 1 };
/** Those of last year's people without work who still have none. `ease` is how easily each group finds it, where 1 is usual. */
export const stillWaiting = (waiting: ByKind, demand: number, help = 1, ease = EVEN): ByKind =>
  byKind((kind) => waiting[kind] * (1 - Math.min(SETTLING_SPEED[kind] * ease[kind] * demand * (kind === "refugees" ? help : 1), 1)));
/** This year's arrivals who do not find work straight away. */
export const joinWaiting = (arrivals: ByKind, demand: number, ease = EVEN): ByKind =>
  byKind((kind) => Math.max(arrivals[kind], 0) * (1 - Math.min((1 - Math.min(WITHOUT_WORK[kind] / ease[kind], 1)) * demand, 1)));
export const addKinds = (a: ByKind, b: ByKind): ByKind => byKind((kind) => a[kind] + b[kind]);
/** People still without work, after this year's arrivals join and some of last year's find jobs. */
export const nextWaiting = (waiting: ByKind, arrivals: ByKind, demand: number, help = 1): ByKind =>
  addKinds(stillWaiting(waiting, demand, help), joinWaiting(arrivals, demand));

/** Where the number without work settles if arrivals and jobs stay as usual. */
export const usualWaiting = (netMigration: number): ByKind =>
  byKind((kind) => (netMigration * MIX[kind] * WITHOUT_WORK[kind]) / SETTLING_SPEED[kind]);

export const helpFrom = (support: number, rules: NewcomerRules) => Math.max(1 + (rules.supportBoost * support) / 10, 0);

/** % of the population. */
export const shareOf = (people: ByKind, population: number) => ((people.skilled + people.family + people.refugees) / population) * 100;

/** % change in income because of who came: more or fewer than usual of each kind, or a group that earns more or less than usual (`pay`, where 1 is usual). */
export const payEffect = (extra: ByKind, coming: ByKind, pay: ByKind, population: number) =>
  shareOf(byKind((kind) => extra[kind] * (PAY[kind] - 1) + coming[kind] * PAY[kind] * (pay[kind] - 1)), population) * WAGES;

/** Points of unemployment, and % of GDP, for each 1% of the population who are newcomers without work. */
export const joblessFrom = (share: number) => (share * LOOKING) / WORKFORCE;
export const budgetCostOf = (share: number) => share * BUDGET_COST;

/** `damage` is from last year's breakdown score: 0 is none, 1 is collapse. `gangs` is the % more crime they add. */
type CrimeCauses = { unemployment: number; refugeesWaiting: number; poverty: number; damage: number; gangs: number; policing: number };
/** Crime per person, where 1 is the starting level, moved by what changed since last year. */
export const nextCrime = (crime: number, before: CrimeCauses, now: CrimeCauses, rules: CrimeRules) =>
  crime * Math.exp((rules.joblessCrime * (now.unemployment - before.unemployment)
    + rules.refugeeCrime * (now.refugeesWaiting - before.refugeesWaiting)
    + rules.povertyCrime * Math.log(now.poverty / before.poverty) * 100 + LAWLESS * (now.damage - before.damage) + now.gangs - before.gangs
    - rules.policeHelp * (now.policing - before.policing)) / 100);

/** Crime out of 100: 50 is the level at the start, 100 is twice that. */
export const crimeScore = (crime: number) => Math.min(crime * 50, 100);

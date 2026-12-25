/** State strength out of 100: honest courts, police and public service that do their job. 100 less this is corruption.
 * Australia's score in the 2025 Corruption Perceptions Index, used for every start year. */
export const USUAL_STRENGTH = 76;

export type StrengthRules = {
  /** Points lost each year if nobody pays attention. */
  creep: number;
  /** Points gained for each step of fighting corruption, in a year when it works. */
  cleanUp: number;
  /** Points lost each year for each step of favours for donors. */
  favourHarm: number;
  /** How hard crises wear the state down. 1 is as in `WEAR`. */
  crisisWear: number;
  /** % of income lost for each 10 points of strength lost, beyond the usual creep. */
  corruptionCost: number;
  /** % of GDP in tax that goes uncollected or stolen for each 10 points lost, beyond the usual creep. */
  taxLeak: number;
  /** % more crime if the state has no control at all, with as many poor and jobless people to recruit as usual. */
  gangCrime: number;
};

/** Points lost in a year: when society has broken down completely, for each 1% of GDP of forced cuts (police and courts go unpaid), and when crime has doubled. Assumed. */
const WEAR = { damage: 2, forcedCuts: 0.1, crime: 0.4 };
/** Below this, gangs and crooked officials start to feed themselves. Assumed. */
const LOSING_GRIP = 60;
/** Points lost each year to that when the state has no strength left. Assumed. */
const ROT = 1;
/** 0 while the state is in control, 1 when it has lost it completely. */
export const gripLost = (strength: number) => Math.min(Math.max((LOSING_GRIP - strength) / LOSING_GRIP, 0), 1);

/** Experience in catching corruption, out of 100: investigators, courts and watchdogs who know the job. A state like Australia's starts halfway, a weaker one with less. Assumed. */
export const startingSkill = (strength: number) => Math.min((50 * strength) / USUAL_STRENGTH, 100);
/** Share of what is left to learn that each step of effort teaches in a year, whether it works or not. Each step of favours loses the same share of what is known. Assumed. */
const LEARNING = 0.05;
export const nextSkill = (skill: number, integrity: number) => skill + LEARNING * (integrity > 0 ? integrity * (100 - skill) : integrity * skill);

/** `integrity` is the choice: above zero fights corruption, below zero is favours for donors. `worked` is 1 if this year's fight worked and 0 if it failed. Nothing heals by itself. The last points are the hardest to win, and a state with little left has less to lose. A state that has long been weak, at its `usual`, is holding steady, so only weakness beyond that rots it. */
export function nextStrength(strength: number, now: { integrity: number; worked: number; damage: number; forcedCuts: number; crime: number }, rules: StrengthRules, usual = USUAL_STRENGTH): number {
  const won = rules.cleanUp * Math.max(now.integrity, 0) * now.worked * Math.min((100 - strength) / (100 - USUAL_STRENGTH), 1);
  const worn = WEAR.damage * now.damage + WEAR.forcedCuts * now.forcedCuts + WEAR.crime * Math.min(Math.max(now.crime - 1, 0), 2);
  const lost = rules.creep + rules.favourHarm * Math.max(-now.integrity, 0) + rules.crisisWear * worn + ROT * Math.max(gripLost(strength) - gripLost(usual), 0);
  return Math.min(Math.max(strength + won - lost * Math.min(strength / USUAL_STRENGTH, 1), 0), 100);
}
/** Where strength would be if nothing but the usual creep had happened. Past growth and debt already include that much, so only the difference is charged. */
export const nextUsualStrength = (usual: number, rules: StrengthRules) => usual - (rules.creep * usual) / USUAL_STRENGTH;

/** Tax that never arrives, compared with a country where only the usual creep happened. % of GDP; below zero is a gain.
 * A state stronger than today's collects no more: Australia already collects most of what it is owed. */
export const taxLost = (now: { strength: number; usualStrength: number }, rules: StrengthRules) => (rules.taxLeak * (now.usualStrength - Math.min(now.strength, USUAL_STRENGTH))) / 10;

/** Usual % of people who are poor plus % out of work. Gangs recruit from both. */
const USUAL_RECRUITS = 17;
/** Gangs stop growing once there are this many times the usual recruits. */
const ENOUGH = 2;
/** % more crime from gangs. They need a weak state and people with little to lose. */
export const gangsFrom = (now: { strength: number; poverty: number; unemployment: number }, rules: StrengthRules) =>
  rules.gangCrime * gripLost(now.strength) * Math.min((now.poverty + now.unemployment) / USUAL_RECRUITS, ENOUGH);

/** How much harder the same problems hit a weak state. One in control bends (0.85), one with no strength breaks (2). Assumed.
 * Greece scored 36 in 2012 and came through a huge slump, so the middle is only a little brittle. */
export const brittleness = (strength: number) => 0.85 + 1.15 * gripLost(strength) ** 1.5;
/** Speed of recovery from a breakdown, against the usual. A country without working courts or police barely heals. */
export const healingPower = (strength: number) => Math.min(Math.max(strength / USUAL_STRENGTH, 0.1), 1);

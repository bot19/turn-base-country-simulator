import type { CountryRules } from "./country.ts";

/** Numbers we are unsure about: [low, typical, high]. Reasons are in docs/links.md. */
export const RANGES = {
  joblessPerPoint: [-0.5, -0.35, -0.2],
  jobsRecovery: [0.1, 0.2, 0.35],
  growthShift: [-0.6, 0, 0.6],
  debtLeak: [-0.3, 0.43, 1.4],
  crisisSpending: [0.5, 1, 1.75],
  shockStrength: [0.7, 1, 1.4],
  taxDamage: [0.3, 1, 2],
  taxRecovery: [0, 0.5, 1],
  spendingBoost: [0.1, 0.5, 1],
  buildingReturn: [0.04, 0.16, 0.22],
  livesSaved: [0.1, 0.3, 1],
  healthReturn: [0, 0.4, 2],
  schoolYears: [0, 0.027, 0.07],
  schoolReturn: [5, 9, 13],
  interestRate: [2.2, 4, 4.8],
  riskPremium: [0.02, 0.025, 0.03],
  crowding: [0, 0.033, 0.066],
  incomeJoy: [0, 0.33, 0.6],
  lifeJoy: [0.01, 0.027, 0.045],
  joblessPain: [0.005, 0.04, 0.054],
  slumpPain: [0.01, 0.024, 0.03],
  newcomerReturn: [-0.1, 0, 0.1],
  jobScarcity: [0.02, 0.06, 0.12],
  supportBoost: [0, 0.1, 0.3],
  joblessCrime: [0, 1.5, 4],
  refugeeCrime: [0, 6, 20],
  crimePain: [0.01, 0.1, 0.3],
  strainPain: [0, 0.02, 0.06],
  ageCost: [0.7, 1, 1.2],
  pensionFade: [0.005, 0.014, 0.018],
  healthPriceRise: [0, 0.004, 0.008],
  jobsPull: [0.1, 0.2, 0.36],
  incomePull: [0.76, 2, 3],
  safetyPull: [0, 0.3, 1],
  schoolWork: [0, 0.03, 0.08],
  schoolPay: [1, 4, 6],
  warCrime: [0, 0.2, 0.35],
  youthCrime: [0, 0.03, 0.05],
  farArrivals: [0, 0.003, 0.008],
  nearArrivals: [0.002, 0.01, 0.04],
  scarcityPrice: [1.5, 2.5, 3.6],
  builderSpeed: [0.02, 0.03, 0.06],
  publicKept: [0.33, 0.5, 1],
  housingPain: [0, 0.1, 0.3],
  crowdPain: [0, 0.002, 0.01],
  newIndustries: [0, 0.3, 0.8],
  industryGrowth: [0, 0.4, 1.4],
  miningShrink: [0, 0.3, 0.6],
  resourceTaxShare: [0.1, 0.2, 0.35],
  companyTaxDamage: [0.2, 1, 1.5],
  reactionSize: [0.5, 1, 1.8],
  resultSize: [0.4, 1, 1.6],
  campaignPower: [0, 0.1, 0.3],
  strikeCost: [0, 0.5, 1.5],
} as const;
export type Settings = Record<keyof typeof RANGES, number>;

export const typical = Object.fromEntries(Object.entries(RANGES).map(([k, r]) => [k, r[1]])) as Settings;

/** Draws one believable version of the country. Values near typical come up most often. */
export function drawSettings(random: () => number): Settings {
  return Object.fromEntries(Object.entries(RANGES).map(([k, [low, mid, high]]) => {
    const u = random(), split = (mid - low) / (high - low);
    return [k, u < split ? low + Math.sqrt(u * (high - low) * (mid - low)) : high - Math.sqrt((1 - u) * (high - low) * (high - mid))];
  })) as Settings;
}

export const withSettings = (rules: CountryRules, s: Settings): CountryRules => ({
  ...rules,
  growth: { ...rules.growth, base: rules.growth.base + s.growthShift },
  jobs: { perPointOfGrowth: s.joblessPerPoint, recovery: s.jobsRecovery },
  ageCost: s.ageCost, pensionFade: s.pensionFade, healthPriceRise: s.healthPriceRise, debtLeak: s.debtLeak, crisisSpending: s.crisisSpending,
  policies: {
    companyTaxDamage: s.companyTaxDamage, taxDamage: s.taxDamage, taxRecovery: s.taxRecovery, spendingBoost: s.spendingBoost, buildingReturn: s.buildingReturn,
    livesSaved: s.livesSaved, healthReturn: s.healthReturn, schoolYears: s.schoolYears, schoolReturn: s.schoolReturn, newcomerReturn: s.newcomerReturn,
  },
  debtCosts: { interestRate: s.interestRate, riskPremium: s.riskPremium, crowding: s.crowding },
  happiness: { incomeJoy: s.incomeJoy, lifeJoy: s.lifeJoy, joblessPain: s.joblessPain, slumpPain: s.slumpPain, crimePain: s.crimePain, strainPain: s.strainPain, housingPain: s.housingPain, crowdPain: s.crowdPain },
  newcomers: { jobScarcity: s.jobScarcity, supportBoost: s.supportBoost },
  pull: { jobsPull: s.jobsPull, incomePull: s.incomePull, safetyPull: s.safetyPull },
  source: { schoolWork: s.schoolWork, schoolPay: s.schoolPay, warCrime: s.warCrime, youthCrime: s.youthCrime },
  housing: { scarcityPrice: s.scarcityPrice, builderSpeed: s.builderSpeed, publicKept: s.publicKept },
  industry: { newIndustries: s.newIndustries, industryGrowth: s.industryGrowth, miningShrink: s.miningShrink, resourceTaxShare: s.resourceTaxShare },
  approval: { reactionSize: s.reactionSize, resultSize: s.resultSize, campaignPower: s.campaignPower, strikeCost: s.strikeCost },
  crime: { joblessCrime: s.joblessCrime, refugeeCrime: s.refugeeCrime },
});

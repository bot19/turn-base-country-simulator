import { OLDEST, SEXES, range, sum, total, type BySex } from "./history.ts";
import { byKind, type ByKind, type KINDS_OF_NEWCOMER } from "./newcomers.ts";

/** What a group of newcomers brings from where they lived. It describes the group, not the country: one country can send engineers one year and people fleeing war the next. */
export type Source = {
  /** Years younger, on average, than the usual migrant, who is about 27. */
  younger: number;
  /** Average years of schooling of an adult. */
  schooling: number;
  /** Share who lived through war as children, from 0 to 1. */
  war: number;
};
export type Sources = Record<(typeof KINDS_OF_NEWCOMER)[number], Source>;

/** The groups Australia usually gets. Only differences from these change anything, because the other numbers already describe them. */
export const USUAL_SOURCES: Sources = {
  skilled: { younger: 0, schooling: 16, war: 0 },
  family: { younger: 0, schooling: 13, war: 0 },
  refugees: { younger: 3, schooling: 9, war: 0.5 },
};

export type SourceRules = {
  /** Share by which people find work sooner for each extra year of schooling. */
  schoolWork: number;
  /** % more pay for each extra year of schooling. */
  schoolPay: number;
  /** Share by which those who lived through war as children add more to crime. */
  warCrime: number;
  /** Share by which refugees add more to crime for each year younger they are. */
  youthCrime: number;
};

/** The usual ages of migrants, moved towards the young. Still sums to 1. */
export function agesOf(usual: BySex, younger: number): BySex {
  if (younger === 0) return usual;
  const ages = range(0, OLDEST), at = ages.map((age) => usual.female[age] + usual.male[age]);
  const average = sum(ages.map((age) => age * at[age])), spread = sum(ages.map((age) => (age - average) ** 2 * at[age]));
  const tilted = (sex: "female" | "male") => usual[sex].map((share, age) => share * Math.exp((-younger / spread) * (age - average)));
  const moved = { female: tilted("female"), male: tilted("male") }, all = total(moved);
  return { female: moved.female.map((n) => n / all), male: moved.male.map((n) => n / all) };
}

/** Migrants of each sex and age: the usual intake, changed by who comes instead or as well. */
export function migrantsByAge(netMigration: number, share: BySex, usual: ByKind, coming: ByKind, sources: Sources): BySex {
  const parts = (Object.keys(usual) as (keyof ByKind)[]).flatMap((kind) => [
    { people: coming[kind], ages: agesOf(share, sources[kind].younger) },
    { people: -usual[kind], ages: agesOf(share, USUAL_SOURCES[kind].younger) },
  ]);
  const result = { female: share.female.map((s) => s * netMigration), male: share.male.map((s) => s * netMigration) };
  for (const sex of SEXES) for (const { people, ages } of parts) if (people !== 0) for (const age of range(0, OLDEST)) result[sex][age] += people * ages[sex][age];
  return result;
}

/** The average person still without work, after new arrivals join those already waiting. */
export const blend = (before: Sources, waited: ByKind, arriving: Sources, joined: ByKind): Sources => {
  const mix = (kind: keyof ByKind): Source => {
    const all = waited[kind] + joined[kind], part = all > 0 ? joined[kind] / all : 0;
    const between = (trait: keyof Source) => before[kind][trait] + part * (arriving[kind][trait] - before[kind][trait]);
    return { younger: between("younger"), schooling: between("schooling"), war: between("war") };
  };
  return { skilled: mix("skilled"), family: mix("family"), refugees: mix("refugees") };
};

const moreSchooling = (sources: Sources, kind: keyof ByKind) => sources[kind].schooling - USUAL_SOURCES[kind].schooling;
/** How easily each group finds work: 1 is the usual group. */
export const easeOf = (sources: Sources, rules: SourceRules) => byKind((kind) => Math.exp(rules.schoolWork * moreSchooling(sources, kind)));
/** What each group earns: 1 is the usual group. */
export const payOf = (sources: Sources, rules: SourceRules) => byKind((kind) => Math.exp((rules.schoolPay / 100) * moreSchooling(sources, kind)));
/** How much each refugee without work adds to crime: 1 is the usual group. */
export const crimeRisk = ({ war, younger }: Source, rules: SourceRules) =>
  ((1 + rules.warCrime * war) / (1 + rules.warCrime * USUAL_SOURCES.refugees.war)) * Math.exp(rules.youthCrime * (younger - USUAL_SOURCES.refugees.younger));

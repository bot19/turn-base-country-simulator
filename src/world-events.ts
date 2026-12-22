/** Severity 100 is the size of the real event each kind is modelled on. Rarely, it can be worse. */
export type EventKind = "financialCrisis" | "pandemic" | "oilCrash" | "war";
export type WorldEvent = {
  kind: EventKind; severity: number; started: number;
  /** Wars only: whether it is in the country's own region, and the average years of schooling of those who flee. */
  near?: boolean; schooling?: number;
};

type EventRules = {
  modelledOn: string;
  /** Points of growth lost or regained each year by a fully exposed country with no resilience, at severity 100. */
  growth: number[];
  /** Share of normal migration that still happens each year, at severity 100. */
  migration?: number[];
  /** How much more the budget suffers per point of growth lost, compared with other shocks. */
  budgetCost: number;
  /** Chance per year of starting, at severity 30 or more. */
  chance: number;
  /** Lower means giant events are less rare. */
  tail: number;
};

export const EVENTS: Record<EventKind, EventRules> = {
  financialCrisis: { modelledOn: "2008-09 crisis", growth: [-15, -2, -2], budgetCost: 1, chance: 0.05, tail: 1 },
  pandemic: { modelledOn: "COVID-19", growth: [-13, 7, 3], migration: [0.8, 0, 0.9], budgetCost: 1, chance: 0.05, tail: 0.71 },
  oilCrash: { modelledOn: "2014-16 oil price fall", growth: [-3, -8, -8, -4], budgetCost: 2.5, chance: 0.1, tail: 1 },
  // Wars only send refugees so far (see wars.ts). Lost trade and dearer oil are not modelled.
  war: { modelledOn: "Syria, 2012-17", growth: [0, 0, 0, 0, 0, 0], budgetCost: 0, chance: 0.2, tail: 1 },
};
/** A financial crisis or pandemic cuts demand for oil, as in 2008 and 2020. */
const OIL_CRASH_MORE_LIKELY = 4;
/** Share of wars that are in the country's own region. */
const NEAR = 0.1;

/** 0 is untouched, 1 is fully exposed. Resilience is the share of damage a country can absorb. */
export type Vulnerability = { exposure: Record<EventKind, number>; resilience: number };
export const VULNERABILITY: Record<"AUS" | "IDN" | "SAU", Vulnerability> = {
  AUS: { exposure: { financialCrisis: 0.25, pandemic: 0.4, oilCrash: 0, war: 0 }, resilience: 0.5 },
  IDN: { exposure: { financialCrisis: 0.15, pandemic: 0.8, oilCrash: 0.1, war: 0 }, resilience: 0.3 },
  SAU: { exposure: { financialCrisis: 0.3, pandemic: 0.5, oilCrash: 0.9, war: 0 }, resilience: 0.4 },
};

export type Shock = { growth: number; budget: number; migration: number };
export const CALM: Shock = { growth: 0, budget: 0, migration: 1 };

/** Damage = severity x exposure x (1 - resilience), spread over the years of each event. */
export function shockOn(country: Vulnerability, events: WorldEvent[], year: number, strength = 1): Shock {
  const shock = { ...CALM };
  for (const event of events) {
    const rules = EVENTS[event.kind], age = year - event.started;
    const growth = (rules.growth[age] ?? 0) * (event.severity / 100) * strength
      * country.exposure[event.kind] * (1 - country.resilience);
    shock.growth += growth;
    shock.budget += Math.min(growth, 0) * rules.budgetCost;
    shock.migration *= 1 - (1 - (rules.migration?.[age] ?? 1)) * Math.min(event.severity / 100, 1);
  }
  return shock;
}

/** Many small events, few huge ones. */
const severityOf = (kind: EventKind, size: number) => Math.round(Math.min(30 * (1 - size) ** (-1 / EVENTS[kind].tail), 200));

/** Rolls the dice for one year and returns every event still under way. Never two of a kind at once, except wars. */
export function rollEvents(active: WorldEvent[], year: number, random: () => number): WorldEvent[] {
  const events = active.filter((e) => year - e.started < EVENTS[e.kind].growth.length);
  for (const kind of ["financialCrisis", "pandemic", "oilCrash"] as const) {
    const roll = random(), size = random();
    if (events.some((e) => e.kind === kind)) continue;
    const linked = kind === "oilCrash" && events.some((e) => e.started === year && e.severity >= 50);
    if (roll >= EVENTS[kind].chance * (linked ? OIL_CRASH_MORE_LIKELY : 1)) continue;
    events.push({ kind, started: year, severity: severityOf(kind, size) });
  }
  // Always four rolls, so a war never changes the dice for anything else.
  const roll = random(), size = random(), place = random(), schooling = random();
  if (roll < EVENTS.war.chance) events.push({ kind: "war", started: year, severity: severityOf("war", size), near: place < NEAR, schooling: 5 + 8 * schooling });
  return events;
}

/** Repeatable dice: the same seed always gives the same rolls. */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

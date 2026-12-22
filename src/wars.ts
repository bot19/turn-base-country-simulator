import { sum } from "./history.ts";
import { USUAL_SOURCES, type Source } from "./source.ts";
import type { WorldEvent } from "./world-events.ts";

/** People who flee abroad in each year of a war as big as Syria's (severity 100). About 5.8 million in all. */
export const FLEEING = [700_000, 1_700_000, 1_400_000, 1_000_000, 600_000, 400_000];
/** Share of planned refugee places that go to people from a war that big, while it lasts. */
const PLACES = 0.3;

export type WarRules = {
  /** Share of those fleeing a faraway war who reach the country without being invited. */
  farArrivals: number;
  /** The same for a war in its own region. Most still go to the countries next door. */
  nearArrivals: number;
};
/** What wars send this year: `people` who arrive unplanned, the share of planned `places` that go to people fleeing, and who they are. */
export type WarRefugees = { people: number; places: number; source: Source };

/** Children who grow up during a war are a bigger share of those who leave it later. */
const livedThrough = (yearsOfWar: number) => Math.min(0.2 + 0.15 * yearsOfWar, 1);

export function warRefugees(events: WorldEvent[], year: number, rules: WarRules): WarRefugees {
  const wars = events.filter((e) => e.kind === "war").map((war) => {
    const age = year - war.started, size = war.severity / 100;
    const people = (FLEEING[age] ?? 0) * size * (war.near ? rules.nearArrivals : rules.farArrivals);
    const places = age < FLEEING.length ? PLACES * Math.min(size, 1) : 0;
    return { people, places, schooling: war.schooling ?? USUAL_SOURCES.refugees.schooling, war: livedThrough(age), size: (FLEEING[age] ?? 0) * size };
  });
  const all = sum(wars.map((w) => w.size));
  const average = (trait: "schooling" | "war") => all > 0 ? sum(wars.map((w) => w[trait] * w.size)) / all : USUAL_SOURCES.refugees[trait];
  return {
    people: sum(wars.map((w) => w.people)), places: Math.min(sum(wars.map((w) => w.places)), 1),
    source: { younger: USUAL_SOURCES.refugees.younger, schooling: average("schooling"), war: average("war") },
  };
}

/** The average refugee arriving, once people fleeing wars take some of the `planned` places and others come unplanned. */
export function withWar(usual: Source, planned: number, wars: WarRefugees): Source {
  const all = planned + wars.people, part = all > 0 ? (planned * wars.places + wars.people) / all : 0;
  const between = (trait: keyof Source) => usual[trait] + part * (wars.source[trait] - usual[trait]);
  return { younger: between("younger"), schooling: between("schooling"), war: between("war") };
}

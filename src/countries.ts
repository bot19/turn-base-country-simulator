import { australiaIn, australiaRules, ordinaryMigration } from "./australia.ts";
import type { CountryRules, CountryState } from "./country.ts";
import { INDONESIA_MIGRATION, indonesiaIn, indonesiaRules } from "./indonesia.ts";
import type { Settings } from "./versions.ts";
import { VULNERABILITY, type Vulnerability } from "./world-events.ts";

export type Code = "AUS" | "IDN";
/** What makes one country differ from another, beyond its starting state. */
export type Country = {
  name: string;
  start: (year: number) => CountryState;
  rules: (settings: Settings, knownTo: number) => CountryRules;
  vulnerability: Vulnerability;
  /** Net migration in a year if nothing unusual happens. */
  migration: (year: number) => number;
  /** Whether refugees from wars come to stay. */
  takesRefugees: boolean;
};
export const COUNTRIES: Record<Code, Country> = {
  AUS: { name: "Australia", start: (year) => australiaIn(year), rules: australiaRules, vulnerability: VULNERABILITY.AUS, migration: ordinaryMigration, takesRefugees: true },
  IDN: { name: "Indonesia", start: indonesiaIn, rules: indonesiaRules, vulnerability: VULNERABILITY.IDN, migration: () => INDONESIA_MIGRATION, takesRefugees: false },
};

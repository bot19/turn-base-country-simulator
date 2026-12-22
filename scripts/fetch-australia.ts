// Downloads Australian Bureau of Statistics data and writes data/australia.json.
import { writeFileSync } from "node:fs";
import { OLDEST, range, type ByAge, type History, type YearRecord } from "../src/history.ts";

const FIRST = 1989;
const LAST = 2025;

async function fetchRows(path: string): Promise<Record<string, string>[]> {
  const url = `https://data.api.abs.gov.au/rest/data/ABS,${path}`;
  const response = await fetch(url, {
    headers: { Accept: "application/vnd.sdmx.data+csv" }, signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  const [header, ...lines] = (await response.text()).trim().split(/\r?\n/);
  const names = header.split(",");
  return lines.map((line) => Object.fromEntries(line.split(",").map((v, i) => [names[i], v])));
}

const [flows, people, births, deaths] = await Promise.all([
  fetchRows(`ERP_COMP_Q/1+2+9.AUS.Q?startPeriod=${FIRST - 1}-Q3`),
  fetchRows(`ERP_Q/1.1+2..AUS.Q?startPeriod=${FIRST}-Q2`),
  fetchRows(`FERTILITY_AGE_STATE/1+2..AUS.A?startPeriod=${FIRST}`),
  fetchRows(`DEATHS_AGESPECIFIC_REGISTRATIONYEAR/4.1+2..AUS.A?startPeriod=${FIRST}`),
]);

const singleAge = (code: string) => {
  if (code === "10599") return OLDEST; // 105 and over
  return /^\d{1,3}$/.test(code) && Number(code) <= 104 ? Math.min(Number(code), OLDEST) : undefined;
};
const blank = (): ByAge => Array(OLDEST + 1).fill(0);
const sexOf = (code: string) => (code === "2" ? "female" : "male");

/** Adds up one measure by age (and sex) for a period. */
function byAge(rows: Record<string, string>[], period: string, filter: Record<string, string>): ByAge {
  const out = blank();
  for (const row of rows) {
    const age = singleAge(row.AGE);
    if (row.TIME_PERIOD !== period || age === undefined) continue;
    if (Object.entries(filter).every(([k, v]) => row[k] === v)) out[age] += Number(row.OBS_VALUE);
  }
  return out;
}

function yearToJune(measure: string, year: number): number {
  const quarters = [`${year - 1}-Q3`, `${year - 1}-Q4`, `${year}-Q1`, `${year}-Q2`];
  const found = flows.filter((r) => r.MEASURE === measure && quarters.includes(r.TIME_PERIOD));
  if (found.length !== 4) throw new Error(`Expected 4 quarters of measure ${measure} for ${year}, got ${found.length}`);
  return Math.round(found.reduce((t, r) => t + Number(r.OBS_VALUE) * 10 ** Number(r.UNIT_MULT), 0));
}

const years: Record<string, YearRecord> = {};
for (const year of range(FIRST, LAST)) {
  const population = {
    female: byAge(people, `${year}-Q2`, { SEX: "2" }), male: byAge(people, `${year}-Q2`, { SEX: "1" }),
  };
  const mothers = byAge(births, `${year}`, { MEASURE: "1" });
  const women = byAge(births, `${year}`, { MEASURE: "2" });
  const rate = (sex: string) =>
    byAge(deaths, `${year}`, { SEX: sex }).map((n, age) => round(n / population[sexOf(sex)][age]));
  years[year] = {
    population,
    births: yearToJune("1", year), deaths: yearToJune("2", year), netMigration: yearToJune("9", year),
    fertility: mothers.map((n, age) => (women[age] ? round(n / women[age]) : 0)),
    mortality: { female: rate("2"), male: rate("1") },
  };
}
function round(n: number) { return Number(n.toFixed(6)); }

const history: History = {
  country: "Australia",
  source: "Australian Bureau of Statistics Data API: ERP_COMP_Q, ERP_Q, FERTILITY_AGE_STATE, DEATHS_AGESPECIFIC_REGISTRATIONYEAR",
  years,
};
writeFileSync(new URL("../data/australia.json", import.meta.url), JSON.stringify(history) + "\n");
console.log(`Wrote ${FIRST}-${LAST}`);

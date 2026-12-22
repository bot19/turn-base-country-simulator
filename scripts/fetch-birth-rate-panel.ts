// Downloads World Bank and OECD data and writes data/birth-rate-panel.json.
import { writeFileSync } from "node:fs";
import type { CountrySeries, Panel, SeriesName } from "../src/birth-rate-panel.ts";
import { range } from "../src/history.ts";

const FIRST = 1985;
const LAST = 2023;
const INDICATORS: Record<Exclude<SeriesName, "houseCost">, string> = {
  birthRate: "SP.DYN.TFRT.IN",
  wealth: "NY.GDP.PCAP.PP.KD",
  infantDeaths: "SP.DYN.IMRT.IN",
  cityShare: "SP.URB.TOTL.IN.ZS",
  womenWorking: "SL.TLF.CACT.FE.ZS",
  unemployment: "SL.UEM.TOTL.ZS",
  womenStudying: "SE.TER.ENRR.FE",
};

async function get(url: string, accept = "application/json") {
  const response = await fetch(url, { headers: { Accept: accept }, signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  return response;
}
type Row = { countryiso3code: string; date: string; value: number | null };
async function worldBank(indicator: string, dates = `${FIRST}:${LAST}`): Promise<Row[]> {
  const url = `https://api.worldbank.org/v2/country/all/indicator/${indicator}?format=json&date=${dates}&per_page=20000`;
  const [page, rows] = await (await get(url)).json();
  if (page.pages !== 1) throw new Error(`${indicator} did not fit on one page`);
  return rows;
}

const names = Object.keys(INDICATORS) as (keyof typeof INDICATORS)[];
const [list, people, houses, ...tables] = await Promise.all([
  get("https://api.worldbank.org/v2/country?format=json&per_page=400").then((r) => r.json()),
  worldBank("SP.POP.TOTL", "2010"),
  get(`https://sdmx.oecd.org/public/rest/data/OECD.ECO.MPD,DSD_AN_HOUSE_PRICES@DF_HOUSE_PRICES,1.0/.A..?startPeriod=${FIRST}`,
    "application/vnd.sdmx.data+csv").then((r) => r.text()),
  ...names.map((name) => worldBank(INDICATORS[name])),
]);

const large = new Set(people.filter((r) => (r.value ?? 0) > 1e6).map((r) => r.countryiso3code));
const years = range(FIRST, LAST);
const countries: Record<string, CountrySeries> = {};
for (const c of list[1]) {
  if (c.region.id === "NA" || !large.has(c.id)) continue; // "NA" marks groups such as "World"
  const empty = () => years.map(() => null as number | null);
  countries[c.id] = {
    name: c.name, rich: c.incomeLevel.id === "HIC",
    birthRate: empty(), wealth: empty(), infantDeaths: empty(), cityShare: empty(),
    womenWorking: empty(), unemployment: empty(), womenStudying: empty(), houseCost: empty(),
  };
}
const put = (code: string, name: SeriesName, year: number, value: number | null) => {
  if (countries[code] && value !== null && year >= FIRST && year <= LAST)
    countries[code][name][year - FIRST] = Number(value.toPrecision(6));
};
names.forEach((name, i) => tables[i].forEach((r) => put(r.countryiso3code, name, Number(r.date), r.value)));
const [header, ...lines] = houses.trim().split(/\r?\n/);
const column = (name: string) => header.split(",").indexOf(name);
for (const line of lines) {
  const cells = line.split(",");
  if (cells[column("MEASURE")] !== "HPI_YDH") continue; // house prices compared with income
  put(cells[column("REF_AREA")], "houseCost", Number(cells[column("TIME_PERIOD")]), Number(cells[column("OBS_VALUE")]));
}

const panel: Panel = {
  source: "World Bank World Development Indicators; OECD Analytical House Prices (price-to-income ratio)",
  firstYear: FIRST, countries,
};
writeFileSync(new URL("../data/birth-rate-panel.json", import.meta.url), JSON.stringify(panel) + "\n");
console.log(`Wrote ${Object.keys(countries).length} countries, ${FIRST}-${LAST}`);

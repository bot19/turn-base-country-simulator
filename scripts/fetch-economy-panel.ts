// Downloads World Bank data to data/economy-panel.json, and IMF budget data to data/local/imf.json.
// The IMF file is ignored by git, because its terms for republishing have not been confirmed.
// With --budget-only, downloads the IMF file alone.
import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { loadPanel } from "../src/birth-rate-panel.ts";
import type { EconomyPanel, EconomySeries } from "../src/economy-panel.ts";
import { range } from "../src/history.ts";

const FIRST = 1985, LAST = 2023;
const WORLD_BANK: Partial<Record<EconomySeries, string>> = {
  growth: "NY.GDP.MKTP.KD.ZG", personGrowth: "NY.GDP.PCAP.KD.ZG", wealth: "NY.GDP.PCAP.PP.KD",
  unemployment: "SL.UEM.TOTL.NE.ZS", // reported by each country, not the ILO's modelled estimate
  investment: "NE.GDI.FTOT.ZS", workingAge: "SP.POP.1564.TO.ZS", prices: "NY.GDP.DEFL.KD.ZG",
};
const IMF: Partial<Record<EconomySeries, string>> = { balance: "GGXCNL_NGDP", debt: "GGXWDG_NGDP" };
const codes = Object.keys(loadPanel().countries);

async function get(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  return response.json();
}
// www.imf.org refuses Node's fetch (403) but answers curl, so curl makes these requests, under its own user agent.
async function getWithCurl(url: string) {
  try {
    const { stdout } = await promisify(execFile)("curl", ["--fail", "--silent", "--show-error", "--location", url],
      { timeout: 90_000, maxBuffer: 64 * 1024 * 1024 });
    return JSON.parse(stdout);
  } catch (error: any) {
    if (error.code === "ENOENT") throw new Error("curl is needed to download the IMF data. Install it, then try again.");
    const reason = error.killed ? "timed out after 90 seconds" : error.stderr?.trim() || error.message;
    throw new Error(`Could not download ${url} with curl: ${reason}`);
  }
}
type Table = (code: string, year: number) => number | null | undefined;
async function worldBank(indicator: string): Promise<Table> {
  const [page, rows] = await get(`https://api.worldbank.org/v2/country/all/indicator/${indicator}?format=json&date=${FIRST}:${LAST}&per_page=20000`);
  if (page.pages !== 1) throw new Error(`${indicator} did not fit on one page`);
  const map = new Map(rows.map((r: any) => [r.countryiso3code + r.date, r.value]));
  return (code, year) => map.get(code + year) as number | null;
}
async function imf(indicator: string): Promise<Table> {
  const table = (await getWithCurl(`https://www.imf.org/external/datamapper/api/v1/${indicator}`)).values[indicator];
  return (code, year) => table[code]?.[year];
}
async function build(names: Partial<Record<EconomySeries, string>>, from: (indicator: string) => Promise<Table>): Promise<EconomyPanel> {
  const tables = await Promise.all(Object.entries(names).map(async ([name, id]) => [name, await from(id)] as const));
  const series = (code: string) => Object.fromEntries(tables.map(([name, table]) => [name, range(FIRST, LAST).map((year) => {
    const value = table(code, year);
    return value === null || value === undefined ? null : Number(value.toPrecision(6));
  })]));
  return { firstYear: FIRST, countries: Object.fromEntries(codes.map((c) => [c, series(c)])) };
}
const budgetOnly = process.argv.includes("--budget-only");
const [main, budget] = await Promise.all([budgetOnly ? undefined : build(WORLD_BANK, worldBank), build(IMF, imf)]);
const at = (path: string) => new URL(`../data/${path}`, import.meta.url);
mkdirSync(at("local"), { recursive: true });
if (main) writeFileSync(at("economy-panel.json"), JSON.stringify(main) + "\n");
writeFileSync(at("local/imf.json"), JSON.stringify(budget) + "\n");
console.log(`Wrote ${budgetOnly ? "IMF budget data for " : ""}${codes.length} countries, ${FIRST}-${LAST}`);

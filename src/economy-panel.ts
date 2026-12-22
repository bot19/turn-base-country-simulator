import { existsSync, readFileSync } from "node:fs";

export type EconomySeries =
  | "growth" | "personGrowth" | "wealth" | "unemployment" | "investment" | "workingAge" | "prices"
  | "balance" | "debt";
export type EconomyPanel = {
  firstYear: number;
  countries: Record<string, Partial<Record<EconomySeries, (number | null)[]>>>;
};

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as EconomyPanel;
const IMF = "../data/local/imf.json";
/** IMF budget figures are downloaded, not stored in the repo. Run `npm run data:economy` to get them. */
export const hasBudgetData = () => existsSync(new URL(IMF, import.meta.url));

export function loadEconomy(): EconomyPanel {
  const panel = read("../data/economy-panel.json");
  if (hasBudgetData())
    for (const [code, series] of Object.entries(read(IMF).countries)) Object.assign(panel.countries[code], series);
  return panel;
}

/** The figure, or undefined where the country did not report one. */
export const figure = (panel: EconomyPanel, code: string, name: EconomySeries, year: number): number | undefined =>
  panel.countries[code][name]?.[year - panel.firstYear] ?? undefined;

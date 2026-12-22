import { mean, range } from "./history.ts";
import { hasAll, valueOf, type Panel } from "./birth-rate-panel.ts";
import { recentRates, type Cause } from "./birth-rate.ts";

/** Countries with every needed figure. Birth rates need 5 extra years of run-up. */
export const usable = (panel: Panel, codes: string[], causes: Cause[], from: number, to: number) =>
  codes.filter((c) => hasAll(panel, c, ["birthRate"], from - 5, to) && hasAll(panel, c, causes, from, to));

/** Average yearly miss for one country, as a share of the real birth rate. */
export const missFor = (panel: Panel, code: string, start: number, guess: number[]) =>
  mean(guess.map((g, i) => Math.abs(g / valueOf(panel, code, "birthRate", start + 1 + i) - 1)));

/** Simple guesses that any useful rule should beat. */
export const rivals = {
  frozen: (panel: Panel, code: string, start: number, end: number) =>
    range(start + 1, end).map(() => valueOf(panel, code, "birthRate", start)),
  trend: (panel: Panel, code: string, start: number, end: number) => {
    const recent = recentRates(panel, code, start);
    const pace = (recent.at(-1)! / recent[0]) ** (1 / 5);
    return range(start + 1, end).map((year) => recent.at(-1)! * pace ** (year - start));
  },
};

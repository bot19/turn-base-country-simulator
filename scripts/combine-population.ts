// Links the birth-rate system to Australia's population system. Learned to 2010, predicts 2011-2023.
import { averageMiss, backtest } from "../src/backtest.ts";
import { groupOf, loadPanel } from "../src/birth-rate-panel.ts";
import { learnRule, predictBirthRates } from "../src/birth-rate.ts";
import { usable } from "../src/birth-rate-score.ts";
import { loadHistory } from "../src/history.ts";

const panel = loadPanel();
const learning = usable(panel, Object.keys(panel.countries).filter((c) => groupOf(c) === "learning"), ["wealth"], 1991, 2010);
const rule = learnRule(panel, learning, 1991, 2010, { causes: ["wealth"], momentum: true });
const birthRates = predictBirthRates(rule, panel, "AUS", 2010, 2023);

const history = loadHistory("australia");
const before = backtest(history, 1990, 2010, 2023);
const linked = backtest(history, 1990, 2010, 2023, {}, birthRates);
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const rows = { "population alone": before.model, "linked to birth rates": linked.model, "guess: frozen rates": before.frozenRates, "guess: trend": before.trend };
console.log("Australia, average yearly miss 2011-2023");
console.table(Object.fromEntries(Object.entries(rows).map(([name, guess]) => [name, {
  population: pct(averageMiss(guess, before.actual, "population")),
  births: pct(averageMiss(guess, before.actual, "births")),
  deaths: pct(averageMiss(guess, before.actual, "deaths")),
  "population in 2023": pct(guess.at(-1)!.population / before.actual.at(-1)!.population - 1),
}])));
console.log(`Births per woman in 2023: predicted ${birthRates.at(-1)!.toFixed(2)}, real ${panel.countries.AUS.birthRate.at(-1)!.toFixed(2)}`);

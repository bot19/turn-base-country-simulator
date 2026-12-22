import { averageMiss, backtest } from "../src/backtest.ts";
import { loadHistory } from "../src/history.ts";

const history = loadHistory("australia");
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const millions = (n: number) => `${(n / 1e6).toFixed(2)}m`;
const END = 2025;

for (const to of [2010, 2005, 2000]) {
  const run = backtest(history, 1990, to, END);
  const last = run.actual.at(-1)!;
  console.log(`\nLearned 1990-${to}, predicted ${to + 1}-${END}. Real ${END} population: ${millions(last.population)}`);
  console.table(Object.fromEntries((["model", "frozenRates", "trend"] as const).map((name) => {
    const end = run[name].at(-1)!;
    return [name, {
      [`${END}`]: millions(end.population), "end miss": pct(end.population / last.population - 1),
      "avg miss": pct(averageMiss(run[name], run.actual, "population")),
      "births avg miss": pct(averageMiss(run[name], run.actual, "births")),
      "deaths avg miss": pct(averageMiss(run[name], run.actual, "deaths")),
      "65+ share (real)": `${pct(end.over65)} (${pct(last.over65)})`,
    }];
  })));
  const score = averageMiss(run.model, run.actual, "population");
  const beats = (["frozenRates", "trend"] as const).map((rival) =>
    `${score < averageMiss(run[rival], run.actual, "population") ? "beats" : "LOSES TO"} ${rival}`);
  console.log(`Population: model ${beats.join(", ")}`);
  console.log("Which assumption is wrong? Same model, with real rates swapped in:");
  console.table(Object.fromEntries(([
    ["as predicted", {}],
    ["real birth rates", { fertility: true }],
    ["real death rates", { mortality: true }],
    ["both real", { fertility: true, mortality: true }],
  ] as const).map(([name, useReal]) => {
    const check = backtest(history, 1990, to, END, useReal);
    const miss = (key: "population" | "births" | "deaths") => pct(averageMiss(check.model, check.actual, key));
    const deathsEnd = check.model.at(-1)!.deaths / last.deaths - 1;
    return [name, {
      population: miss("population"), births: miss("births"), deaths: miss("deaths"), [`deaths in ${END}`]: pct(deathsEnd),
    }];
  })));
}

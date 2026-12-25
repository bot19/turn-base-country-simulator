// Runs all linked systems for Australia from 2010. Real history supplies migration, price rises,
// and the facts that a COVID-sized pandemic began in 2020 and that Australia kept it out until it reopened.
import { LEAK_TO_2010, australiaIn, australiaRules, real } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { CALM, VULNERABILITY, shockOn } from "../src/world-events.ts";
import { typical } from "../src/versions.ts";
import { loadHistory, mean, total, yearOf } from "../src/history.ts";

const history = loadHistory("australia");
const rules = australiaRules({ ...typical, debtLeak: LEAK_TO_2010 });
const start = australiaIn(2010);
const covid = [{ kind: "pandemic", severity: 100, started: 2020 }] as const;
const states: CountryState[] = [];
for (let state = start; state.year < 2023; states.push(state)) {
  const year = state.year + 1;
  // Australia really kept it out in 2020 and 2021, so the roll is one that works. Everything else has average luck. Both are ignored in years without a pandemic.
  // Real migration already includes the border closures.
  const shock = { ...shockOn(VULNERABILITY.AUS, [...covid], year), migration: CALM.migration };
  state = stepCountry(state, { netMigration: yearOf(history, year).netMigration, prices: real("prices", year), shock, rolls: { keepOut: 0 } }, rules, { pandemic: "keepOut" });
}

const actual = (y: number) => ({
  people: total(yearOf(history, y).population) / 1e6, wealth: real("wealth", y) / 1000,
  unemployment: real("unemployment", y), balance: real("balance", y), debt: real("debt", y),
});
const guess = (s: CountryState) => ({
  people: total(s.population) / 1e6, wealth: s.wealth / 1000, unemployment: s.unemployment, balance: s.balance, debt: s.debt,
});
const names = { people: "People (m)", wealth: "GDP per person ($000)", unemployment: "Unemployment (%)", balance: "Budget balance (% GDP)", debt: "Debt (% GDP)" };
const show = (n: number) => n.toFixed(1);
console.log("Australia: predicted / real");
console.table(Object.fromEntries(states.filter((s) => [2011, 2015, 2019, 2020, 2021, 2023].includes(s.year)).map((s) =>
  [s.year, Object.fromEntries(Object.entries(names).map(([k, label]) =>
    [label, `${show(guess(s)[k as keyof typeof names])} / ${show(actual(s.year)[k as keyof typeof names])}`]))])));
const miss = (years: CountryState[], pick: (s: CountryState) => number, k: keyof typeof names) =>
  mean(years.map((s) => Math.abs(pick(s) - actual(s.year)[k]))).toFixed(2);
console.log("Average miss, against a guess that nothing changes after 2010");
console.table(Object.fromEntries(Object.entries(names).map(([key, label]) => {
  const k = key as keyof typeof names, before = states.filter((s) => s.year < 2020);
  return [label, {
    "model 2011-23": miss(states, (s) => guess(s)[k], k), "no change 2011-23": miss(states, () => guess(start)[k], k),
    "model 2011-19": miss(before, (s) => guess(s)[k], k), "no change 2011-19": miss(before, () => guess(start)[k], k),
  }];
})));

/** Deaths above usual, or below if negative. ABS, in Treasury's submission to the excess deaths inquiry. */
const REAL_EXTRA_DEATHS: Record<number, number> = { 2020: -5250, 2021: 2751 };
const ill = states.filter((s) => s.pandemic);
console.log(`Extra deaths in the pandemic. That Australia kept it out in 2020 and 2021 is supplied by history, not predicted: the model gave it a ${ill.map((s) => `${s.pandemic!.keepOut!.chance.toFixed(0)}%`).join(" chance, then ")}`);
console.table(Object.fromEntries(states.filter((s) => s.pandemic || s.reopened).map(({ year, pandemic, reopened }) => [year, {
  model: Math.round(pandemic?.lost ?? reopened), real: REAL_EXTRA_DEATHS[year] ?? "no figure here", how: pandemic ? "kept out" : "reopening, model only",
}])));

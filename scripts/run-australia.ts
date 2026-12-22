// Runs all linked systems for Australia from 2010. Only migration and price rises come from real history.
import { australiaIn, australiaRules, real } from "../src/australia.ts";
import { stepCountry, type CountryState } from "../src/country.ts";
import { loadHistory, mean, total, yearOf } from "../src/history.ts";

const history = loadHistory("australia");
const rules = australiaRules();
const start = australiaIn(2010);
const states: CountryState[] = [];
for (let state = start; state.year < 2023; states.push(state))
  state = stepCountry(state, { netMigration: yearOf(history, state.year + 1).netMigration, prices: real("prices", state.year + 1) }, rules);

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

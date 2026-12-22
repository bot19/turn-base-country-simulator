import assert from "node:assert/strict";
import { test } from "node:test";
import { groupOf, loadPanel, type Panel } from "../src/birth-rate-panel.ts";
import { learnRule, nextBirthRate, predictBirthRates, type RuleShape } from "../src/birth-rate.ts";
import { usable } from "../src/birth-rate-score.ts";
import { range } from "../src/history.ts";

const panel = loadPanel();
const shape: RuleShape = { causes: ["wealth"], momentum: true };
const learning = usable(panel, Object.keys(panel.countries).filter((c) => groupOf(c) === "learning"), ["wealth"], 1991, 2010);

test("recovers a made-up rule exactly", () => {
  const years = range(1985, 2023);
  const country = (start: number, wealth: number) => {
    const wealths = years.map((_, i) => wealth * 1.02 ** i * (1 + 0.1 * Math.sin(i)));
    const rates = [start];
    for (let i = 1; i < years.length; i++)
      rates.push(rates[i - 1] * Math.exp(0.3 - 0.02 * Math.log(rates[i - 1]) - 0.03 * Math.log(wealths[i - 1])));
    const blank = years.map(() => null);
    return { name: "", rich: false, birthRate: rates, wealth: wealths, infantDeaths: blank, cityShare: blank,
      womenWorking: blank, unemployment: blank, womenStudying: blank, houseCost: blank };
  };
  const fake: Panel = { source: "", firstYear: 1985, countries: { A: country(5, 2000), B: country(2, 30000), C: country(3, 9000) } };
  const rule = learnRule(fake, ["A", "B"], 1991, 2010, { causes: ["wealth"], momentum: false });
  predictBirthRates(rule, fake, "C", 2010, 2023).forEach((rate, i) =>
    assert.ok(Math.abs(rate / fake.countries.C.birthRate[26 + i]! - 1) < 1e-6));
});

test("learning never peeks past its last year", () => {
  const changed = structuredClone(panel);
  for (const c of Object.values(changed.countries))
    for (const year of range(2011, 2023)) { c.birthRate[year - 1985] = 99; c.wealth[year - 1985] = 99; }
  assert.deepEqual(learnRule(changed, learning, 1991, 2010, shape), learnRule(panel, learning, 1991, 2010, shape));
});

test("predictions use no real birth rates after the start year", () => {
  const rule = learnRule(panel, learning, 1991, 2010, shape);
  const changed = structuredClone(panel);
  for (const year of range(2011, 2023)) changed.countries.AUS.birthRate[year - 1985] = 99;
  assert.deepEqual(predictBirthRates(rule, changed, "AUS", 2010, 2023), predictBirthRates(rule, panel, "AUS", 2010, 2023));
});

test("the same conditions always give the same positive birth rate", () => {
  const rule = learnRule(panel, learning, 1991, 2010, shape);
  const next = () => nextBirthRate(rule, [2, 2, 1.9, 1.9, 1.8, 1.8], { wealth: 40_000 });
  assert.equal(next(), next());
  assert.ok(next() > 1 && next() < 3);
});

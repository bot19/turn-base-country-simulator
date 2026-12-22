// The final test described in docs/birth-rate-test.md.
import { groupOf, loadPanel } from "../src/birth-rate-panel.ts";
import { learnRule, predictBirthRates, type RuleShape } from "../src/birth-rate.ts";
import { missFor, rivals, usable } from "../src/birth-rate-score.ts";
import { mean, range } from "../src/history.ts";

const panel = loadPanel();
const FROM = 1991, SPLIT = 2010, END = 2023;
const chosen: RuleShape = { causes: ["wealth"], momentum: true };
const control: RuleShape = { causes: [], momentum: true };
const all = Object.keys(panel.countries);
const group = (name: ReturnType<typeof groupOf>) => all.filter((c) => groupOf(c) === name);

const learning = usable(panel, group("learning"), chosen.causes, FROM, SPLIT);
const unseen = usable(panel, group("unseen"), chosen.causes, FROM, END);
const rule = learnRule(panel, learning, FROM, SPLIT, chosen);
const noWealth = learnRule(panel, learning, FROM, SPLIT, control);
const guesses: Record<string, (code: string) => number[]> = {
  "wealth + momentum (chosen)": (c) => predictBirthRates(rule, panel, c, SPLIT, END),
  "momentum only": (c) => predictBirthRates(noWealth, panel, c, SPLIT, END),
  "guess: frozen": (c) => rivals.frozen(panel, c, SPLIT, END),
  "guess: trend": (c) => rivals.trend(panel, c, SPLIT, END),
};
const pct = (n: number) => (n * 100).toFixed(2) + "%";
const misses = (name: string, codes: string[]) => codes.map((c) => missFor(panel, c, SPLIT, guesses[name](c)));
const rich = unseen.filter((c) => panel.countries[c].rich);

console.log(`Learned from ${learning.length} countries, tested on ${unseen.length} unseen (${rich.length} rich), ${SPLIT + 1}-${END}`);
console.table(Object.fromEntries(Object.keys(guesses).map((n) => [n, {
  unseen: pct(mean(misses(n, unseen))), "unseen, rich": pct(mean(misses(n, rich))),
  "unseen, not rich": pct(mean(misses(n, unseen.filter((c) => !rich.includes(c))))),
  ...Object.fromEntries(group("preset").map((c) => [c, pct(misses(n, [c])[0])])),
}])));

/** Redraws the unseen countries 10,000 times to see how much the gain depends on which ones we got. */
let seed = 1;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const [mine, ...others] = Object.keys(guesses);
const own = misses(mine, unseen);
for (const other of others) {
  const gains = misses(other, unseen).map((m, i) => m - own[i]);
  const draws = range(1, 10_000).map(() => mean(gains.map(() => gains[Math.floor(random() * gains.length)]))).sort((a, b) => a - b);
  console.log(`Gain over ${other}: ${pct(mean(gains))} points (95% range ${pct(draws[249])} to ${pct(draws[9749])}), better in ${gains.filter((g) => g > 0).length}/${gains.length}`);
}

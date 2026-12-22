// Chooses the birth-rate rule. Uses learning countries only, and nothing after 2010.
// Learns to 2000 on four-fifths of them, predicts 2001-2010 for the rest, and rotates.
import { foldOf, groupOf, loadPanel } from "../src/birth-rate-panel.ts";
import { learnRule, predictBirthRates, type Cause, type RuleShape } from "../src/birth-rate.ts";
import { missFor, rivals, usable } from "../src/birth-rate-score.ts";
import { mean, range } from "../src/history.ts";

const panel = loadPanel();
const learning = Object.keys(panel.countries).filter((c) => groupOf(c) === "learning");
const FROM = 1991, SPLIT = 2000, END = 2010;
const core: Cause[] = ["wealth", "infantDeaths", "cityShare"];
const work: Cause[] = ["womenWorking", "unemployment"];
const pct = (n: number) => (n * 100).toFixed(2) + "%";

function score(codes: string[], shape: RuleShape) {
  return Object.fromEntries(range(0, 4).flatMap((fold) => {
    const rule = learnRule(panel, codes.filter((c) => foldOf(c) !== fold), FROM, SPLIT, shape);
    return codes.filter((c) => foldOf(c) === fold)
      .map((c) => [c, missFor(panel, c, SPLIT, predictBirthRates(rule, panel, c, SPLIT, END))]);
  })) as Record<string, number>;
}
function report(title: string, codes: string[], shapes: Record<string, RuleShape>) {
  const rows = {
    ...Object.fromEntries(Object.entries(rivals).map(([n, f]) =>
      [`guess: ${n}`, Object.fromEntries(codes.map((c) => [c, missFor(panel, c, SPLIT, f(panel, c, SPLIT, END))]))])),
    ...Object.fromEntries(Object.entries(shapes).map(([n, s]) => [n, score(codes, s)])),
  };
  console.log(`\n${title}: ${codes.length} countries, average miss 2001-2010`);
  console.table(Object.fromEntries(Object.entries(rows).map(([n, m]) => [n, {
    all: pct(mean(codes.map((c) => m[c]))),
    rich: pct(mean(codes.filter((c) => panel.countries[c].rich).map((c) => m[c]))),
  }])));
}
const variants = (sets: Record<string, Cause[]>) => Object.fromEntries(Object.entries(sets).flatMap(([n, causes]) =>
  [false, true].map((momentum) => [`${n}${momentum ? " + momentum" : ""}`, { causes, momentum }])));

report("Main choice", usable(panel, learning, [...core, ...work], FROM, END), variants({
  "no causes": [], wealth: ["wealth"], core, "core + work": [...core, ...work],
}));
for (const extra of ["womenStudying", "houseCost"] as const)
  report(`Does ${extra} help?`, usable(panel, learning, [...core, extra], FROM, END), variants({
    core, [`core + ${extra}`]: [...core, extra],
  }));

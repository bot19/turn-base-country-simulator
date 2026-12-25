import assert from "node:assert/strict";
import { test } from "node:test";
import { australiaIn } from "../src/australia.ts";
import { COUNTRIES } from "../src/countries.ts";
import { workingAge } from "../src/country.ts";
import { mean, total } from "../src/history.ts";
import { deathRatesFor, indonesiaIn, indonesiansIn2023 } from "../src/indonesia.ts";
import { lifeExpectancy } from "../src/population.ts";
import { rate, reportCard } from "../src/report.ts";
import { aimFor, doNothing, hasCollapsed, play } from "../src/sandbox.ts";
import { drawSettings, typical } from "../src/versions.ts";
import { dice, shareRegained, shockOn } from "../src/world-events.ts";

const start = indonesiaIn();

test("the worked-out ages match the real share of working age, and the death rates match real infant deaths", () => {
  assert.ok(Math.abs(workingAge(indonesiansIn2023()) - 68.0) < 1);
  assert.ok(Math.abs(total(start.population) - 281e6) < 1e6 && Math.abs(deathRatesFor(71.1).male[0] * 1000 - 15.7) < 3);
  for (const years of [40, 60, 71.1, 80]) assert.ok(Math.abs(lifeExpectancy(deathRatesFor(years)) - years) < 0.05);
});
test("it is younger, poorer and has a weaker state than Australia, and grows faster", () => {
  const ours = australiaIn(2023), theirs = play(20, typical, dice(2), doNothing, start, undefined, doNothing), growth = (turns: typeof theirs) => mean(turns.map((t) => t.state.growth));
  assert.ok(start.wealth < ours.wealth / 3 && start.strength < ours.strength && start.lifeExpectancy < ours.lifeExpectancy - 10);
  assert.ok(theirs.at(-1)!.state.wealth / start.wealth > play(20, typical, dice(2), doNothing, undefined, undefined, doNothing).at(-1)!.state.wealth / ours.wealth && growth(theirs) < 6);
});
test("left alone, most futures neither collapse nor empty the country", () => {
  const futures = Array.from({ length: 30 }, (_, i) => play(50, drawSettings(dice(1001 + i)), dice(1501 + i), doNothing, start, undefined, doNothing));
  assert.ok(futures.filter(hasCollapsed).length <= 4);
  for (const f of futures) { const people = total(f.at(-1)!.state.population); assert.ok(people > 300e6 && people < 400e6, `${people}`); }
});
test("the same money for health saves a bigger share of lives where little is spent", () => {
  const saved = (from: typeof start) => rate(play(20, typical, dice(2), aimFor({ health: 1, tax: 1 }), from), typical, from).parts.deaths.change;
  assert.ok(saved(start) > saved(australiaIn(2023)) * 2);
});
test("poorer countries win back less income after a pandemic, and rich ones are unchanged", () => {
  assert.ok(shareRegained(60_000) === 1 && shareRegained(4_000) === 0 && shareRegained(13_900) > 0.3 && shareRegained(13_900) < 0.6);
  const ill = [{ kind: "pandemic" as const, severity: 100, started: 2030 }], { vulnerability } = COUNTRIES.IDN;
  assert.ok(shockOn(vulnerability, ill, 2031, 1, 0.4).growth < shockOn(vulnerability, ill, 2031).growth && shockOn(vulnerability, ill, 2030, 1, 0.4).growth === shockOn(vulnerability, ill, 2030).growth);
});
test("the report does not blame a government for a state that was always weak", () => {
  assert.doesNotMatch(reportCard(play(5, typical, dice(2), doNothing, start), typical, start), /loses its grip/);
});

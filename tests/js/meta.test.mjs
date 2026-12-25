import test from "node:test";
import assert from "node:assert/strict";
import { t, setLang, I18N } from "../../site/js/i18n.js";
import { monthName, leaders, steps, shareBar, pct, nerfOdds, watchState } from "../../site/js/meta.js";

const cars = (...shares) => shares.map((share, i) => ({ id: `c${i}`, name: `Car ${i}`, share }));
const NERF = { threshold: 10, updates: 4, cases: 20, slower: 8, all_cases: 352, all_slower: 43 };

test("month names in both languages, from a month or a date", () => {
  assert.equal(monthName("2026-12", "en"), "December 2026");
  assert.equal(monthName("2025-10-27", "pt"), "outubro de 2025");
});
test("a tie on the share shown has more than one leader", () => {
  assert.deepEqual(leaders(cars(31, 26)).map((c) => c.id), ["c0"]);
  assert.deepEqual(leaders(cars(34, 34, 22)).map((c) => c.id), ["c0", "c1"]);
});
test("purple only for the leaders, one neutral step per place after them", () => {
  assert.deepEqual(steps(cars(31, 26, 20, 7, 6)).map((c) => c.cls), ["n0", "n1", "n2", "n3", "n4"]);
  assert.deepEqual(steps(cars(34, 34, 22)).map((c) => c.cls), ["n0", "n0", "n2"]);
});
test("bar widths are shares of the whole, hidden from screen readers (the text has the numbers)", () => {
  const out = String(shareBar(cars(60, 15)));
  assert.match(out, /^<div class="share-bar" aria-hidden="true"><i class="n0" style="width:60%"><\/i><i class="n1" style="width:15%"><\/i><\/div>$/);
});
test("nerf rates come from the counts; nothing without cases", () => {
  assert.deepEqual(nerfOdds(NERF), { top: 40, all: 12 });
  assert.equal(pct(0, 5), 0);
  for (const n of [undefined, {}, { ...NERF, cases: 0 }, { ...NERF, all_cases: 0 }]) assert.equal(nerfOdds(n), null);
});
test("a class since the last BoP: its cars, none over the threshold, or too early", () => {
  const w = { since: "1.73", groups: { gr3: { races: 2, cars: cars(48) }, gr4: { races: 2, cars: [] } } };
  assert.equal(watchState(w, "gr3"), "cars");
  assert.equal(watchState(w, "gr4"), "none");
  assert.equal(watchState({ since: "1.73", groups: {} }, "gr3"), "early");
  assert.equal(watchState(undefined, "gr3"), "early");
});
test("nerf copy: measured, small sample, a risk and never a prediction", () => {
  setLang("en");
  assert.equal(t("nerf_found", NERF, nerfOdds(NERF)), "Cars that set 10% or more of the laps in the top 100 were made slower by the next BoP in 8 of 20 cases (40%). For all cars it was 12%.");
  assert.equal(t("nerf_sample", 4), "Only 4 updates so far, so read it as a risk, not a forecast.");
  setLang("pt");
  assert.match(t("nerf_found", NERF, nerfOdds(NERF)), /em 8 de 20 casos \(40%\)/);
  assert.match(t("nerf_sample", 1), /^Foi só 1 atualização até agora, .*um risco, não como uma previsão\.$/);
  setLang("en");
});
test("the lead counts the leaders, in singular and plural", () => {
  assert.match(I18N.en.meta_lead(9, "Gr.3", "October 2025"), /^9 different cars have led Gr\.3 since October 2025\./);
  assert.match(I18N.en.meta_lead(1, "Gr.3", "October 2025"), /^One car has led Gr\.3 every month since October 2025\./);
  assert.match(I18N.pt.meta_lead(9, "Gr.3", "outubro de 2025"), /^9 carros diferentes lideraram a classe Gr\.3 desde outubro de 2025\./);
  assert.equal(I18N.en.meta_races(1, true), "1 race so far");
  assert.equal(I18N.pt.meta_races(2), "2 corridas");
});

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { I18N } from "../../site/js/i18n.js";
import { brandSlug, pickMaker, roundName, leftOut, extremes, evidence } from "../../site/js/series.js";

const at = (...pos) => pos.map((p) => ({ pos: p, real: false }));
const makers = [{ maker: "Toyota", rounds: at(1, 2) }, { maker: "Mercedes-AMG", rounds: at(2, 1) }, { maker: "Citroën", rounds: at(3, 3) }];

test("brand in the link: plain slugs, any spelling, unknown = first in the table", () => {
  assert.equal(brandSlug("Citroën"), "citroen");
  assert.equal(brandSlug("Alfa Romeo"), "alfa-romeo");
  assert.equal(pickMaker(makers, "?brand=mercedes-amg").maker, "Mercedes-AMG");
  assert.equal(pickMaker(makers, "?brand=Citro%C3%ABn").maker, "Citroën");
  for (const s of ["", "?brand=", "?brand=lada", "?x=1"]) assert.equal(pickMaker(makers, s).maker, "Toyota");
});
test("round names: the short one when there is one", () => {
  assert.equal(roundName({ track: "Circuit de Spa-Francorchamps", short: "Spa" }), "Spa");
  assert.equal(roundName({ track: "Nürburgring 24h" }), "Nürburgring 24h");
});
test("the average leaves out the worst round; of two equal ones, the later", () => {
  assert.deepEqual([...leftOut(at(3, 8, 3, 8, 1, 4), 5)], [3]);
  assert.deepEqual([...leftOut(at(9, 1, 1, 1, 1, 1), 5)], [0]);
  assert.deepEqual([...leftOut(at(1, 2), 5)], []);
  assert.deepEqual([...leftOut(at(1, 2), undefined)], []); // data without best_of
});
test("strongest and weakest tracks, with every track that shares the position", () => {
  const x = extremes([{ pos: 3, real: true }, { pos: 8, real: false }, { pos: 8, real: false }, { pos: 1, real: true }]);
  assert.deepEqual(x, { best: { pos: 1, at: [3], real: true }, worst: { pos: 8, at: [1, 2], real: false } });
  assert.equal(extremes([{ pos: 5, real: true }, { pos: 5, real: false }]).worst.real, false); // one estimate makes it an estimate
});
test("how many positions rest on race laps, and how many of those on an older BoP", () => {
  const m = [{ rounds: [{ real: true }, { real: true, old_bop: true }] }, { rounds: [{ real: false }, { real: false }] }];
  assert.deepEqual(evidence(m), { total: 4, real: 2, old: 1 });
});
test("world series strings exist in EN and PT", () => {
  const src = readFileSync(new URL("../../site/js/pages/series.js", import.meta.url), "utf8");
  const keys = new Set([...src.matchAll(/\bt\("(\w+)"/g)].map((m) => m[1]));
  assert.ok(keys.size > 10);
  for (const k of keys) for (const l of ["en", "pt"]) assert.ok(I18N[l][k], `${l}.${k}`);
});
const file = new URL("../../site/data/series.json", import.meta.url);
test("committed series.json: brand slugs are unique", { skip: !existsSync(file) }, () => {
  const s = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(new Set(s.makers.map((m) => brandSlug(m.maker))).size, s.makers.length);
  for (const m of s.makers) assert.equal(m.rounds.length, s.rounds.length);
});

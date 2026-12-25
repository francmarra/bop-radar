import test from "node:test";
import assert from "node:assert/strict";
import { langOf, langBase, inLang, compareLink, pathOf, rootPath } from "../../site/js/router.js";

const R = "/bop-radar/";
test("the address decides the language", () => {
  assert.equal(langOf("/bop-radar/", R), "en");
  assert.equal(langOf("/bop-radar/car/x/", R), "en");
  assert.equal(langOf("/bop-radar/pt/", R), "pt");
  assert.equal(langOf("/bop-radar/pt", R), "pt");
  assert.equal(langOf("/bop-radar/pt/car/x/", R), "pt");
  assert.equal(langOf("/bop-radar/ptx/", R), "en");
  assert.equal(langOf("/pt/week/", "/"), "pt");
});
test("the same page in the other language, there and back", () => {
  for (const p of ["", "week/", "car/genesis-gr-3/", "track/red-bull-ring/gr4/"]) {
    assert.equal(inLang(R + p, "pt", R), R + "pt/" + p);
    assert.equal(inLang(R + "pt/" + p, "en", R), R + p);
    assert.equal(inLang(R + "pt/" + p, "pt", R), R + "pt/" + p);
    assert.equal(inLang(R + p, "en", R), R + p);
  }
  assert.equal(inLang(R + "pt", "en", R), R);
});
test("pages resolve the same under both bases", () => {
  assert.deepEqual(pathOf("/bop-radar/pt/car/x/", langBase("pt", R)), ["car", "x"]);
  assert.deepEqual(pathOf("/bop-radar/car/x/", langBase("en", R)), ["car", "x"]);
  assert.equal(rootPath("/bop-radar/pt/week/", R), "pt/week/"); // main.js drops the pt/
});
test("the comparator lives at the root and gets the language in the query", () => {
  assert.equal(compareLink("en", [], R), "/bop-radar/compare/?lang=en");
  assert.equal(compareLink("pt", [], R), "/bop-radar/compare/?lang=pt");
  assert.equal(compareLink("en", ["a", "b"], R), "/bop-radar/compare/?ids=a,b&lang=en");
  assert.equal(compareLink("pt", ["a"], R), "/bop-radar/compare/?ids=a&lang=pt");
});

import test from "node:test";
import assert from "node:assert/strict";
import { t, setLang, I18N } from "../../site/js/i18n.js";
import { sourceText } from "../../site/js/format.js";

test("source of a class rank EN/PT", () => {
  setLang("en");
  assert.equal(sourceText({ source: "real", tracks: 6 }, t), "Real pace, 6 tracks");
  assert.equal(sourceText({ source: "estimate", tracks: 1 }, t), "Estimate");
  assert.equal(sourceText({ source: '"><img>' }, t), "Estimate");
  assert.equal(sourceText(undefined, t), "");
  setLang("pt");
  assert.equal(sourceText({ source: "real", tracks: 1 }, t), "Ritmo real, 1 pista");
  setLang("en");
});
test("method copy mentions real pace in both languages", () => {
  assert.match(I18N.en.rank_note, /real/i);
  assert.match(I18N.pt.rank_note, /real/i);
  assert.match(I18N.en.help_level, /lap times|pace/i);
});

test("topCar picks the class leader on a track type", async () => {
  globalThis.document ??= { getElementById: () => null };
  const { topCar } = await import("../../site/js/pages/ranking.js");
  const g = { cars: [{ id: "a", sets: { m: { rank: 2 }, h: { rank: 1 } } }, { id: "b", sets: { m: { rank: 1 }, h: { rank: 3 } } }] };
  assert.equal(topCar(g, "m").id, "b");
  assert.equal(topCar(g, "h").id, "a");
  assert.equal(topCar({ cars: [] }, "m"), undefined);
});

test("rankRow: numbers of the chosen track type; a BoP that left it alone names the one it changed", async () => {
  const { rankRow } = await import("../../site/js/pages/ranking.js");
  const c = { id: "x", name: "<X>", maker: "M", bop: { h: [302, 1190], m: [309, 1130] }, last_change: { v: "1.72", verdict: "nerf", d: { h: [-7, 60] } },
    sets: { h: { rank: 2, tier: "A", source: "estimate", acc_1000: 23.1, straight_rank: 1 }, m: { rank: 1, tier: "S", source: "real", tracks: 3, acc_1000: 23, straight_rank: 4 } } };
  const m = String(rankRow(c, "m", false, "/x/")), h = String(rankRow(c, "h", true, "/x/"));
  assert.ok(m.includes("309") && m.includes("273.5") && m.includes("fast tracks") && m.includes("&lt;X&gt;"), m);
  assert.ok(h.includes("302") && !h.includes("fast tracks</small>") && h.includes('class="pos S">1<'), h);
  assert.ok(String(rankRow({ ...c, last_change: null }, "m", false, "/x/")).includes("Never changed"));
});

test("source says when races were run on an older BoP", () => {
  setLang("en");
  assert.equal(sourceText({ source: "real", tracks: 3, old_bop: 2 }, t), "Real pace, 3 tracks (2 on an older BoP)");
  setLang("pt");
  assert.equal(sourceText({ source: "real", tracks: 3, old_bop: 3 }, t), "Ritmo real, 3 pistas (todas com BoP antiga)");
  setLang("en");
});

test("laneOf: fastest at 0, slowest at 1, by score or by 0-1000 m time", async () => {
  const { laneOf } = await import("../../site/js/pages/ranking.js");
  const cars = [[90, 24], [70, 23], [80, undefined]].map(([score, acc_1000]) => ({ sets: { m: { score, acc_1000 } } }));
  assert.deepEqual(cars.map(laneOf(cars, "m", false)), [0, 1, 0.5]);
  assert.deepEqual(cars.map(laneOf(cars, "m", true)), [1, 0, undefined]);
  assert.deepEqual(cars.slice(0, 1).map(laneOf(cars.slice(0, 1), "m", false)), [0]); // one car: no division by zero
});
test("rankRow: grey only for estimates in the pace order", async () => {
  const { rankRow } = await import("../../site/js/pages/ranking.js");
  const c = { id: "x", name: "X", maker: "M", bop: { m: [309, 1130] }, sets: { m: { rank: 1, tier: "S", source: "estimate", acc_1000: 23, straight_rank: 4 } } };
  assert.ok(String(rankRow(c, "m", false, "/x/", 0.25)).includes('class="lane is-est" style="--x:0.250"'));
  assert.ok(!String(rankRow(c, "m", true, "/x/", 0.25)).includes("is-est"));
  assert.ok(!String(rankRow(c, "m", false, "/x/")).includes("--x")); // no value: an empty lane, not a car at the front
});
test("topBoard: the race one car owns the most; none before a board is full", async () => {
  const { topBoard } = await import("../../site/js/pages/home.js");
  const races = [{ race: "A", cars: [] }, { race: "B", board: [{ share: 48 }] }, { race: "C", board: [{ share: 99 }] }];
  assert.equal(topBoard(races).race, "C");
  assert.equal(topBoard(races.slice(0, 1)), undefined);
  assert.equal(topBoard([{ race: "D", board: [] }]), undefined);
});

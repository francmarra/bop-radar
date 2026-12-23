import test from "node:test";
import assert from "node:assert/strict";
import { bopMap, classChange, shift, ticks, nearest } from "../../site/js/bopmap.js";

const car = (id, bop, last_change = null) => ({ id, name: id, bop: { h: bop, m: bop, l: bop }, last_change });
const lc = (v, verdict, d) => ({ v, verdict, d });
const text = { label: "L", power: "P", weight: "W" };

test("classChange: newest version of the class, on the track type it changed most", () => {
  const cars = [car("a", [300, 1200], lc("1.72", "nerf", { h: [-7, 60], l: [-7, 60] })), car("b", [310, 1250], lc("1.72", "buff", { h: [0, -10] })), car("c", [310, 1300], lc("1.70", "buff", { m: [5, 0] }))];
  const updates = [{ version: "1.73", counts: { gr3: {} } }, { version: "1.72", counts: { gr4: {} } }];
  assert.deepEqual(classChange(cars, updates, "gr4"), { v: "1.72", set: "h" });
  assert.deepEqual(classChange(cars, updates, "gr1"), { v: undefined, set: "m" }); // never changed
});
test("shift: PS per tonne gained, falling back to the track type that changed", () => {
  assert.ok(Math.abs(shift(car("a", [500, 1000], lc("1", "buff", { m: [0, -250] })), "m") - 100) < 1e-9);
  assert.ok(shift(car("a", [500, 1000], lc("1", "buff", { h: [10, 0] })), "m") > 0);
  assert.equal(shift(car("a", [500, 1000]), "m"), 0);
});
test("bopMap: one mark per car, a trail only for cars that moved on this track type", () => {
  const cars = [car("a", [500, 1300], lc("1.73", "buff", { m: [0, -30] })), car("b", [480, 1250], lc("1.73", "nerf", { h: [-6, 0] })), car("c", [470, 1200], lc("1.70", "buff", { m: [9, 9] })), car("<x>", [460, 1220])];
  const { svg, points } = bopMap(cars, { v: "1.73", set: "m" }, 700, 400, text);
  const s = String(svg);
  assert.equal(s.match(/class="mark"/g).length, 4);
  assert.equal(s.match(/class="trail"/g).length, 1);
  assert.ok(s.includes('class="buff" data-id="a"') && s.includes('class="nerf" data-id="b"') && s.includes('class="same" data-id="c"'));
  assert.ok(!s.includes("<x>") && !/NaN|undefined/.test(s));
  assert.ok(points.every((p) => p.x >= 46 && p.x <= 688 && p.y >= 10 && p.y <= 358));
});
test("bopMap survives a class where every car has the same BoP", () => {
  assert.ok(!/NaN|Infinity/.test(String(bopMap([car("a", [500, 1300]), car("b", [500, 1300])], { v: undefined, set: "m" }, 340, 330, text).svg)));
});
test("ticks are round and inside the range; nearest respects its radius", () => {
  assert.deepEqual(ticks(983, 1372, 4), [1000, 1100, 1200, 1300]);
  const pts = [{ id: "a", x: 10, y: 10 }, { id: "b", x: 100, y: 10 }];
  assert.equal(nearest(pts, 90, 12), "b");
  assert.equal(nearest(pts, 55, 200), undefined);
});

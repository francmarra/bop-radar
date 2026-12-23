import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { runner, versions, results, parseCars, carsQuery } from "../../site/js/drag.js";

const dir = new URL("../../site/data/cars/", import.meta.url);
const cars = readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")));

test("every car and BoP version passes through its two measured times and never rolls back", () => {
  for (const c of cars) for (const h of versions(c.history)) {
    const { acc_400: a, acc_1000: b } = h.sets.m, at = runner(a, b);
    assert.ok(Math.abs(at(a) - 400) < 0.5, `${c.id} ${h.v}: ${at(a)} m at ${a} s`);
    assert.ok(Math.abs(at(b) - 1000) < 0.5, `${c.id} ${h.v}: ${at(b)} m at ${b} s`);
    for (let t = 0, last = 0; t <= b; t += 0.5) { assert.ok(at(t) >= last, `${c.id} ${h.v}`); last = at(t); }
  }
});

test("a run starts at 0 and stops at the line", () => {
  const at = runner(12.58, 22.24);
  assert.equal(at(0), 0);
  assert.equal(at(-1), 0);
  assert.equal(at(99), 1000);
});

const h = (v, changed, acc_1000, power_ps = 500) => ({ v, changed, sets: { m: { power_ps, weight_kg: 1300, acc_400: 12, acc_1000 } } });
const names = (hist) => versions(hist).map((x) => x.v);
test("versions: current first, then the ones that changed the car; untimed ones left out", () => {
  assert.deepEqual(names([h("1.1", false, 22), h("1.2", true, 23), h("1.3", false, 23.5), h("1.4", false, 24)]), ["1.4", "1.2", "1.1"]);
  assert.deepEqual(names([h("1.1", false, 22), h("1.2", true, null), h("1.3", true, 24)]), ["1.3", "1.1"]);
  assert.deepEqual(names([h("1.1", false, 22), h("1.2", true, 23), h("1.3", false, 23)]), ["1.3", "1.1"]); // 1.2 is still the current BoP
});

test("results: fastest first, gaps in seconds and metres", () => {
  const r = results([{ id: "slow", t400: 13, t1000: 23 }, { id: "fast", t400: 12.5, t1000: 22 }]);
  assert.deepEqual(r.map((x) => x.id), ["fast", "slow"]);
  assert.equal(r[0].gap, 0);
  assert.equal(r[0].behind, 0);
  assert.ok(Math.abs(r[1].gap - 1) < 1e-9);
  assert.ok(r[1].behind > 50 && r[1].behind < 90, String(r[1].behind));
});

test("the link round-trips, drops repeats and stops at four", () => {
  const picks = [{ id: "296-gt3-23" }, { id: "296-gt3-23", v: "1.72" }];
  assert.equal(carsQuery(picks), "?cars=296-gt3-23,296-gt3-23@1.72");
  assert.deepEqual(parseCars(carsQuery(picks)), picks);
  assert.deepEqual(parseCars("?cars=a,a,b,,c,d,e").map((p) => p.id), ["a", "b", "c", "d"]);
  assert.deepEqual(parseCars(""), []);
});

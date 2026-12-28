import test from "node:test";
import assert from "node:assert/strict";
import { moves, driven, place } from "../../site/js/startline.js";

const car = (id, bop, v, d) => ({ id, bop: { m: bop }, last_change: v && { v, d } });
const cars = [car("up", [500, 1000], "1.73", { m: [0, -250] }), car("small", [500, 1000], "1.73", { m: [1, 0] }), car("down", [500, 1000], "1.73", { m: [-50, 0] }),
  car("old", [500, 1000], "1.72", { m: [9, 0] }), car("other", [500, 1000], "1.73", { h: [9, 0] }), car("never", [500, 1000])];

test("moves: only this version and track type, biggest change first on each side", () => {
  const m = moves(cars, "1.73", "m");
  assert.deepEqual([m.gains.map((x) => x.c.id), m.losses.map((x) => x.c.id)], [["up", "small"], ["down"]]);
  assert.deepEqual([Math.round(m.gain), Math.round(m.loss)], [100, 50]);
  assert.deepEqual(moves(cars, undefined, "m"), { gains: [], losses: [], gain: 0, loss: 0 });
  assert.equal(moves(cars, "1.73", "m", 1).gains.length, 1);
});
test("place: gains end left of the line, losses right of it, the biggest ones on the lane's edges", () => {
  const s = { gain: 100, loss: 50 }, end = driven(1, s);
  assert.deepEqual(place(100, end, s, 300), { x: 0, trail: 200, from: 0, done: true });
  assert.deepEqual(place(-50, end, s, 300), { x: 300, trail: 100, from: 200, done: true });
  assert.deepEqual(place(100, 0, s, 300), { x: 200, trail: 0, from: 200, done: false });
  assert.equal(place(1, 0, { gain: 0, loss: 0 }, 300).x, 0); // nothing moved: no NaN
});
test("all cars drive at the same speed and the small changes stop first", () => {
  const s = { gain: 100, loss: 50 }, half = driven(0.45, s);
  assert.equal(driven(0.05, s), 0);
  assert.equal(driven(0.9, s), 100);
  assert.equal(place(100, half, s, 300).trail, place(-50, half, s, 300).trail);
  assert.ok(place(-50, half, s, 300).done && !place(100, half, s, 300).done);
});

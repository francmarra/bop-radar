/* Start line: the cars a BoP changed all leave one line at the same speed, and each stops where its own change in PS per tonne ends.
   Left of the line = gained (the official pictures face left). DOM-free. */
import { changedIn, shift } from "./bopmap.js";

// the cars that moved on this track type, biggest change first on each side
export function moves(cars, v, set, max = 6) {
  const all = cars.filter((c) => changedIn(c, v) && c.last_change.d[set]).map((c) => ({ c, k: shift(c, set) })).sort((a, b) => Math.abs(b.k) - Math.abs(a.k));
  const gains = all.filter((m) => m.k > 0).slice(0, max), losses = all.filter((m) => m.k < 0).slice(0, max);
  return { gains, losses, gain: gains[0]?.k ?? 0, loss: Math.abs(losses[0]?.k ?? 0) };
}

// scroll progress 0..1 -> PS per tonne driven: a moment on the line, the drive, then a hold on the result
export const driven = (p, { gain, loss }) => Math.min(1, Math.max(0, (p - 0.1) / 0.7)) * Math.max(gain, loss);

// a car with change k after `run` PS per tonne, on a lane its nose can use W pixels of
export function place(k, run, { gain, loss }, W) {
  const unit = W / (gain + loss || 1), line = gain * unit, trail = Math.min(Math.abs(k), run) * unit;
  return { x: k > 0 ? line - trail : line + trail, trail, from: k > 0 ? line - trail : line, done: run >= Math.abs(k) };
}

/* Drag race: position over time from the 0-400 m and 0-1000 m times, and the race in the link. DOM-free. */
export const FINISH = 1000, MAX_CARS = 4;

const timed = (h) => h.sets.m.acc_400 > 0 && h.sets.m.acc_1000 > h.sets.m.acc_400;

// v = V(1 - e^(-t/T)): starts at rest, pulls less and less, and passes exactly through both measured times
export function runner(t400, t1000) {
  const g = (t, T) => t + T * Math.expm1(-t / T); // distance / V
  let lo = 0.01, hi = 1000;
  for (let i = 0; i < 60; i++) {
    const T = (lo + hi) / 2;
    if (g(t1000, T) / g(t400, T) < FINISH / 400) lo = T; else hi = T;
  }
  const V = FINISH / g(t1000, hi);
  return (t) => (t <= 0 ? 0 : Math.min(FINISH, V * g(t, hi)));
}

// BoP versions worth racing, newest first: the current one, then every older one that changed the car
export const versions = (history) => history.filter((h, i) => (i === 0 || h.changed || i === history.length - 1) && timed(h))
  .filter((h, i, all) => i === all.length - 1 || !same(h, all.at(-1))).reverse();
const same = (a, b) => ["power_ps", "weight_kg", "acc_400", "acc_1000"].every((k) => a.sets.m[k] === b.sets.m[k]);

// finishing order, with the gap in seconds and in metres when the winner crosses the line
export function results(lanes) {
  const win = Math.min(...lanes.map((l) => l.t1000));
  return lanes.map((l) => ({ ...l, gap: l.t1000 - win, behind: Math.round(FINISH - runner(l.t400, l.t1000)(win)) })).sort((a, b) => a.t1000 - b.t1000);
}

// "?cars=a,b@1.72" <-> [{ id: "a" }, { id: "b", v: "1.72" }]; no version = the current BoP
export function parseCars(search) {
  const seen = new Set();
  return (new URLSearchParams(search).get("cars") ?? "").split(",").filter((s) => s && !seen.has(s) && seen.add(s))
    .slice(0, MAX_CARS).map((s) => { const [id, v] = s.split("@"); return v ? { id, v } : { id }; });
}
export const carsQuery = (picks) => "?cars=" + picks.map((p) => encodeURIComponent(p.id) + (p.v ? "@" + encodeURIComponent(p.v) : "")).join(",");

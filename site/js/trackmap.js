/* Our own track map: the driven line of the fastest recorded lap (gt7-telemetry), coloured by speed. */
import { html } from "./format.js";

export const BANDS = 5;

// points [x, z, km/h] -> SVG. Screen y = world z keeps GT7's driving direction (checked on Spa: clockwise).
// Consecutive points of one speed band share a polyline, so a 7 km lap is ~100 elements, not ~700.
export function mapSvg(points, label) {
  if (points.length < 3) return "";
  const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]), vs = points.map((p) => p[2]);
  const x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, h = Math.max(...zs) - z0, pad = Math.max(w, h) * 0.04;
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const band = (v) => Math.min(BANDS - 1, Math.floor(((v - lo) / (hi - lo || 1)) * BANDS));
  const xy = (p) => `${(p[0] - x0).toFixed(1)},${(p[1] - z0).toFixed(1)}`;
  const lines = [];
  let cur = band(vs[0]), run = [xy(points[0])];
  for (let i = 1; i <= points.length; i++) {
    const p = points[i % points.length], b = band(p[2]);
    run.push(xy(p));
    if (b !== cur || i === points.length) { lines.push(html`<polyline class="b${cur}" points="${run.join(" ")}"/>`); cur = b; run = [xy(p)]; }
  }
  const [sx, sy] = xy(points[0]).split(",");
  return html`<svg class="tmap" viewBox="${(-pad).toFixed(1)} ${(-pad).toFixed(1)} ${(w + 2 * pad).toFixed(1)} ${(h + 2 * pad).toFixed(1)}" role="img" aria-label="${label}">${lines}<circle class="start" cx="${sx}" cy="${sy}" r="${(pad / 2).toFixed(1)}"/></svg>`;
}

export const lapTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, "0")}`;

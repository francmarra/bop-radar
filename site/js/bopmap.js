/* BoP map: every car of a class by weight (x) and power (y), with a trail from where its last BoP moved it. DOM-free. */
import { html } from "./format.js";

const SETS = ["m", "h", "l"]; // ties go to medium tracks, the site's reference
export const changedIn = (c, v) => Boolean(v) && c.last_change?.v === v;

// the newest version that changed a class, and the track type where it changed most cars (1.72 left Gr.4 alone on medium tracks)
export function classChange(cars, updates, group) {
  const v = updates.find((u) => u.counts?.[group])?.version;
  const n = (s) => cars.filter((c) => changedIn(c, v) && c.last_change.d[s]).length;
  return { v, set: SETS.reduce((best, s) => (n(s) > n(best) ? s : best), "m") };
}

// how much a BoP moved a car, in PS per tonne, on that track type (or the one it changed, if it left that one alone)
export function shift(c, set) {
  const d = c.last_change?.d ?? {}, s = d[set] ? set : SETS.find((x) => d[x]);
  if (!s) return 0;
  const [p, w] = c.bop[s], [dp, dw] = d[s];
  return (1000 * p) / w - (1000 * (p - dp)) / (w - dw);
}

// round tick values between a and b, about n of them
export function ticks(a, b, n) {
  const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].find((k) => k * p >= raw) * p;
  const out = [];
  for (let v = Math.ceil(a / step) * step; v <= b; v += step) out.push(+v.toFixed(6));
  return out;
}

const SHAPE = { buff: "M0-6.5l6 11h-12z", nerf: "M0 6.5l6-11h-12z", mixed: "M0-7l7 7-7 7-7-7z" };

// W x H in CSS pixels, so the text keeps its size; points give each mark's position for the pointer
export function bopMap(cars, { v, set }, W, H, { label, power, weight }) {
  const P = { l: 46, r: 12, t: 10, b: 42 }, narrow = W < 560;
  const at = cars.map((c) => { const [p, w] = c.bop[set], [dp, dw] = (changedIn(c, v) && c.last_change.d[set]) || [0, 0]; return { c, p, w, p0: p - dp, w0: w - dw }; });
  const range = (vals, pad, min) => { const lo = Math.min(...vals), hi = Math.max(...vals), m = (hi - lo) * pad + min; return [lo - m, hi + m]; };
  const [x0, x1] = range(at.flatMap((a) => [a.w, a.w0]), 0.05, 6), [y0, y1] = range(at.flatMap((a) => [a.p, a.p0]), 0.08, 4);
  const X = (w) => +(P.l + ((w - x0) / (x1 - x0)) * (W - P.l - P.r)).toFixed(1), Y = (p) => +(H - P.b - ((p - y0) / (y1 - y0)) * (H - P.t - P.b)).toFixed(1);

  // lines of equal PS per tonne; each is labelled where it leaves the plot, clear of the axis title
  let unit = " PS/t";
  const lines = ticks((1000 * y0) / x1, (1000 * y1) / x0, narrow ? 5 : 8).map((k) => {
    const from = Math.max(x0, (1000 * y0) / k), to = Math.min(x1, (1000 * y1) / k), top = to < x1;
    if (from >= to) return "";
    const lx = X(to), ly = Y((k * to) / 1000), show = top ? lx > P.l + 190 && lx < W - P.r - 30 : ly > P.t + 24 && ly < H - P.b - 14;
    const text = show ? html`<text x="${top ? lx - 10 : lx - 4}" y="${top ? P.t + 16 : ly - 5}" text-anchor="end">${k}${unit}</text>` : "";
    if (show) unit = "";
    return html`<path class="grid" d="M${X(from)} ${Y((k * from) / 1000)}L${lx} ${ly}"/>${text}`;
  });
  const xt = ticks(x0, x1, narrow ? 4 : 7).map((w) => html`<text x="${X(w)}" y="${H - 22}" text-anchor="middle">${w}</text>`);
  const yt = ticks(y0, y1, 5).map((p) => html`<text x="${P.l - 8}" y="${Y(p) + 5}" text-anchor="end">${p}</text>`);
  // unchanged cars first, so the changed ones sit on top
  const kind = (c) => (changedIn(c, v) ? c.last_change.verdict : "same");
  const marks = at.slice().sort((a, b) => (kind(a.c) === "same" ? 0 : 1) - (kind(b.c) === "same" ? 0 : 1)).map(({ c, p, w, p0, w0 }) => html`<g class="${kind(c)}" data-id="${c.id}">${p !== p0 || w !== w0
    ? html`<path class="trail" d="M${X(w0)} ${Y(p0)}L${X(w)} ${Y(p)}"/>` : ""}${SHAPE[kind(c)]
    ? html`<path class="mark" transform="translate(${X(w)} ${Y(p)})" d="${SHAPE[kind(c)]}"/>` : html`<circle class="mark" cx="${X(w)}" cy="${Y(p)}" r="4"/>`}</g>`);
  return {
    svg: html`<svg class="bopmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${lines}${xt}${yt}<path class="axis" d="M${P.l} ${P.t}V${H - P.b}H${W - P.r}"/><text class="ax" x="${P.l + 8}" y="${P.t + 16}">${power}</text><text class="ax" x="${W - P.r}" y="${H - 3}" text-anchor="end">${weight}</text>${marks}</svg>`,
    points: at.map(({ c, p, w }) => ({ id: c.id, x: X(w), y: Y(p) })),
  };
}

// the car under the pointer, within r pixels
export const nearest = (points, x, y, r = 40) => points.reduce((best, p) => { const d = Math.hypot(p.x - x, p.y - y); return d < (best?.d ?? r) ? { id: p.id, d } : best; }, null)?.id;

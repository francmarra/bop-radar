/* Plain-language summaries of a BoP update. DOM-free. */
// one-line totals across classes for the "latest BoP" card and the updates list
export const updateTotals = (counts) => Object.values(counts ?? {}).reduce((a, c) => ({ buff: a.buff + (c.buff ?? 0), nerf: a.nerf + (c.nerf ?? 0), mixed: a.mixed + (c.mixed ?? 0) }), { buff: 0, nerf: 0, mixed: 0 });

const newer = (a, b) => { const [x, y] = [a, b].map((r) => r.version.split(".").map(Number)); return y[0] - x[0] || y[1] - x[1]; };
// BoP updates plus the versions that only brought new cars (no counts, so no update page), newest first; added: group id -> its new cars
export function withNewCars(updates, newCars) {
  const news = new Map((newCars ?? []).map((n) => [n.version, n]));
  const rows = updates.map((u) => { const added = news.get(u.version)?.groups; news.delete(u.version); return { ...u, added }; });
  return [...rows, ...[...news.values()].map(({ version, date, groups }) => ({ version, date, added: groups }))].sort(newer);
}

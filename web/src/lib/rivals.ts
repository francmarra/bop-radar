import type { CarSummaryDto } from "../api/client";

/** The `n` cars closest to `id` in a ranking (ties: the better one), best first; the top of the class when `id` isn't ranked. */
export function nearest(ranking: CarSummaryDto[], id: string, n = 4): CarSummaryDto[] {
  const at = ranking.findIndex((c) => c.id === id);
  return ranking
    .map((car, i) => ({ car, i, gap: at < 0 ? i : Math.abs(i - at) }))
    .filter((x) => x.i !== at)
    .sort((a, b) => a.gap - b.gap || a.i - b.i)
    .slice(0, n)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.car);
}

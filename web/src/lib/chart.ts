import type { HistoryPointDto } from "../api/client";

export function buildSeries(series: { id: string; points: HistoryPointDto[] }[]) {
  const dates = new Map<string, string>();
  for (const s of series) for (const p of s.points) dates.set(p.version, p.date);
  const versions = [...dates.keys()].sort((a, b) => dates.get(a)!.localeCompare(dates.get(b)!) || a.localeCompare(b));
  const lines = series.map((s) => {
    const byVersion = new Map(s.points.map((p) => [p.version, p.pp]));
    return { id: s.id, values: versions.map((v) => byVersion.get(v) ?? null) };
  });
  return { versions, lines };
}

/** A step per version: a BoP holds until the next one. `x(i)` is where version i starts; gaps break the line. */
export function toPath(values: (number | null)[], x: (i: number) => number, y: (v: number) => number): string {
  let pen = false;
  return values
    .map((v, i) => {
      const start = pen ? "V" : `M${x(i)} `;
      pen = v !== null;
      return v === null ? "" : `${start}${y(v)}H${x(i + 1)}`;
    })
    .filter(Boolean)
    .join(" ");
}

/** Indices of X labels: first, every `step`, and always the last; at most `max`. */
export function labelIndices(n: number, max = 8): number[] {
  const step = Math.ceil(n / Math.max(2, max));
  const last = n - 1;
  return Array.from({ length: n }, (_, i) => i).filter((i) => i === last || (i % step === 0 && last - i >= step));
}

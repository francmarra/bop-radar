import { useState } from "react";
import type { HistoryPointDto } from "../api/client";
import { useWidth } from "../hooks/useWidth";
import { buildSeries, labelIndices, toPath } from "../lib/chart";
import { num } from "../lib/i18n";
import { useLang } from "../state/lang";
import "./PpChart.css";

type Props = {
  series: { id: string; name: string; points: HistoryPointDto[] }[];
  /** The version in the table: what the legend shows until the pointer picks another one. */
  shown?: string;
};

const H = 280, L = 56, R = 12, T = 12, B = 30;
/* A line style besides the colour. Checked with a palette validator for colour-blind separation on both themes;
   purple, green and amber are left out because they mean fastest, gained and lost on this site. */
const DASH = [undefined, "9 5", "2 4", "12 4 2 4"];

export function PpChart({ series, shown }: Props) {
  const { t, lang } = useLang();
  const [box, W] = useWidth<HTMLDivElement>(640);
  const [at, setAt] = useState<number | null>(null);
  const { versions, lines } = buildSeries(series);
  const all = lines.flatMap((l) => l.values).filter((v): v is number => v !== null);
  if (!all.length) return null;
  const min = Math.min(...all), max = Math.max(...all);
  const pad = (max - min || 2) * 0.06;
  const lo = min - pad, hi = max + pad;
  const last = versions.length - 1;
  const step = (W - L - R) / versions.length;
  const x = (i: number) => Math.round((L + i * step) * 10) / 10;
  const y = (v: number) => Math.round((T + ((hi - v) * (H - T - B)) / (hi - lo)) * 10) / 10;
  const labelled = new Set(labelIndices(versions.length, Math.min(8, Math.floor((W - L - R) / 56))));
  const stroke = (i: number) => ({ stroke: `var(--car-${(i % 4) + 1})`, strokeDasharray: DASH[i % 4], strokeWidth: 2, fill: "none" });
  const start = shown ? versions.indexOf(shown) : -1;
  const picked = Math.min(at ?? (start < 0 ? last : start), last);

  const track = (e: React.PointerEvent<SVGSVGElement>) => {
    const i = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - L) / step);
    setAt(Math.max(0, Math.min(last, i)));
  };

  return (
    <figure className="pp-chart" ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={t.chartAlt(series.map((s) => s.name))} onPointerMove={track} onPointerDown={track} onPointerLeave={() => setAt(null)}>
        {[max, (min + max) / 2, min].map((v, i) => (
          <g key={i}>
            <line className="grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
            <text x={L - 8} y={y(v) + 5} textAnchor="end">{num(v, 1, lang)}</text>
          </g>
        ))}
        {versions.map((v, i) => labelled.has(i) && <text key={v} x={x(i + 0.5)} y={H - 8} textAnchor="middle">{v}</text>)}
        {at !== null && <line className="cursor" x1={x(picked + 0.5)} x2={x(picked + 0.5)} y1={T} y2={H - B} />}
        {lines.map((l, i) => <path key={l.id} data-car={l.id} d={toPath(l.values, x, y)} {...stroke(i)} />)}
        {lines.map((l, i) => {
          const v = l.values[picked];
          return v == null ? null : <circle key={l.id} data-car={l.id} cx={x(picked + 0.5)} cy={y(v)} r={4.5} fill={`var(--car-${(i % 4) + 1})`} />;
        })}
      </svg>
      <figcaption>
        <b>{t.chartAt(versions[picked]!)}</b>
        <ul>
          {lines.map((l, i) => (
            <li key={l.id}>
              <svg width="26" height="8" aria-hidden="true"><path d="M0 4H26" {...stroke(i)} /></svg>
              <span>{series[i]!.name}</span>
              <span className="num">{num(l.values[picked], 2, lang)}</span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

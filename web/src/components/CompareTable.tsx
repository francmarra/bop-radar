import type { CompareCar, CompareResult } from "../api/client";
import type { SetCode } from "../api/queries";
import { bestIndexes, METRIC_DIRECTION, type Metric } from "../lib/best";
import { num, type Dict, type Lang } from "../lib/i18n";
import { classLabel, isStatic, pageHref } from "../lib/site";
import { useLang } from "../state/lang";
import { CarImg } from "./CarImg";
import { Tier } from "./Tier";
import "./CompareTable.css";

type Row = {
  label: string;
  cell(c: CompareCar): React.ReactNode;
  /** The number behind the cell, when one of them can be the best of the row. */
  best?: { metric: Metric; value(c: CompareCar): number | null | undefined };
};
type Section = { title: string; rows: Row[] };

/** Ranks are per class: only comparable when every car is in the same one. */
const PER_CLASS: Metric[] = ["rank", "position"];

function sections(data: CompareResult, t: Dict, lang: Lang): Section[] {
  const stat = (metric: Exclude<Metric, "position" | "rank">, label: string, digits: number): Row => ({
    label,
    cell: (c) => num(c.stats[metric], digits, lang),
    best: { metric, value: (c) => c.stats[metric] },
  });
  const names = (list?: string[]) => {
    if (!list) return "—";
    const text = list.map((s) => t.traits[s] ?? s).join(", ");
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : t.none;
  };
  const hasPace = data.cars.some((c) => c.pace);
  const out: Section[] = [];

  if (hasPace)
    out.push({
      title: t.secPace,
      rows: [
        {
          label: t.position,
          cell: ({ pace: p }) => p && <><span className={`pos ${p.tier}`}>{p.rank}</span>{p.of && <small className="muted"> {t.of(p.of)}</small>}</>,
          best: { metric: "position", value: (c) => c.pace?.rank },
        },
        { label: t.level, cell: ({ pace: p }) => p && <Tier tier={p.tier} /> },
        { label: t.basis, cell: ({ pace: p }) => p && <span className="txt">{p.source === "real" ? t.real(p.tracks, p.oldBop) : t.estimate}</span> },
      ],
    });
  out.push({
    title: t.secBop,
    rows: [
      stat("pp", t.pp, 2),
      { label: t.ppRank, cell: (c) => c.stats.rank, best: { metric: "rank", value: (c) => c.stats.rank } },
      // one level at a time: the one by pace when we have it
      ...(hasPace ? [] : [{ label: t.ppLevel, cell: (c: CompareCar) => <Tier tier={c.stats.tier} /> }]),
      stat("powerPs", t.power, 0),
      stat("torqueKgfm", t.torque, 1),
      stat("weightKg", t.weight, 0),
      stat("psPerT", t.psPerT, 1),
      { label: t.balance, cell: (c) => c.stats.balance },
    ],
  });
  if (data.cars.some((c) => c.traits))
    out.push({
      title: t.secTraits,
      rows: [
        { label: t.strengths, cell: (c) => <span className="txt">{names(c.traits?.strengths)}</span> },
        { label: t.weaknesses, cell: (c) => <span className="txt">{names(c.traits?.weaknesses)}</span> },
        { label: t.tyres, cell: (c) => t.amounts[c.traits?.tyreWear ?? ""] },
        { label: t.fuel, cell: (c) => t.amounts[c.traits?.fuelUse ?? ""] },
      ],
    });
  return out;
}

export function CompareTable({ data }: { data: CompareResult }) {
  const { t, lang } = useLang();
  const { cars } = data;
  const sameClass = cars.every((c) => c.group === cars[0]!.group);
  const caption = t.caption(data.version, t.setTracks[data.set as SetCode] ?? data.set);

  const bestOf = (row: Row) => {
    if (!row.best || (!sameClass && PER_CLASS.includes(row.best.metric))) return new Set<number>();
    const best = bestIndexes(cars.map(row.best.value), METRIC_DIRECTION[row.best.metric]);
    return best.size === cars.length ? new Set<number>() : best; // all equal: nobody is best
  };

  return (
    <>
      {/* focusable so a table wider than the phone can be scrolled with the keyboard */}
      <div className="compare-wrap" role="region" aria-label={t.title} tabIndex={0}>
        <table className={cars.length > 2 ? "compare many" : "compare"} style={{ "--cars": cars.length } as React.CSSProperties}>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <td />
              {cars.map((c) => (
                <th key={c.id} scope="col">
                  <a href={pageHref(`car/${encodeURIComponent(c.id)}/`, lang)}>
                    <CarImg id={c.id} />
                    <b>{c.name}</b>
                  </a>
                  <small className="muted">{classLabel(c.group)}</small>
                </th>
              ))}
            </tr>
          </thead>
          {sections(data, t, lang).map((s) => (
            <tbody key={s.title}>
              <tr className="group">
                <th scope="rowgroup" colSpan={cars.length + 1}><span>{s.title}</span></th>
              </tr>
              {s.rows.map((row) => {
                const best = bestOf(row);
                return (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {cars.map((c, i) => (
                      <td key={c.id} className={best.has(i) ? "best" : undefined}>
                        {row.cell(c) ?? "—"}
                        {best.has(i) && (
                          <>
                            <span className="star" aria-hidden="true"> ★</span>
                            <span className="sr"> {t.best}</span>
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
      <Notes data={data} sameClass={sameClass} />
    </>
  );
}

function Notes({ data, sameClass }: { data: CompareResult; sameClass: boolean }) {
  const { t, lang } = useLang();
  const older = data.cars.filter((c) => c.latest && c.latest !== data.version);
  const notes = [
    older.length > 0 && (older.length === data.cars.length ? t.paceOld : t.newer(older.map((c) => c.name), data.version)),
    !sameClass && t.classes,
    data.cars.some((c) => c.pace) && t.paceNote,
    t.starNote,
  ].filter((n) => n !== false);
  return (
    <div className="notes">
      {notes.map((n) => <p key={n}>{n}</p>)}
      {isStatic() && <p><a className="link-more" href={pageHref("help/", lang)}>{t.glossary}</a></p>}
    </div>
  );
}

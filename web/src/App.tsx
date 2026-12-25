import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ApiError, type CarSummaryDto } from "./api/client";
import { useCars, useCompare, useHistories } from "./api/queries";
import { CarPicker } from "./components/CarPicker";
import { Footer, Header } from "./components/Chrome";
import { CompareTable } from "./components/CompareTable";
import { Controls } from "./components/Controls";
import { PpChart } from "./components/PpChart";
import { Rivals, StartTop } from "./components/Start";
import { Status } from "./components/Status";
import { useLang } from "./state/lang";
import { useCompareParams } from "./state/useCompareParams";

type Car = Pick<CarSummaryDto, "id" | "name" | "group">;

export default function App() {
  const { t } = useLang();
  const [params, update] = useCompareParams();
  const { ids, set, version } = params;
  // Cars picked on this page, so chips show names (not ids) while the compare data loads.
  const [picked, setPicked] = useState<Record<string, Car>>({});
  const compare = useCompare(ids, set, version);
  const histories = useHistories(ids, set);
  const queryClient = useQueryClient();
  const several = ids.length >= 2;
  const failed = compare.error instanceof ApiError ? compare.error : undefined;
  // The compare result names the cars; without one (a single car, or nothing found) ask for those that came from the URL.
  const cars = useCars(!several || failed?.status === 404 ? ids.filter((id) => !picked[id]) : []);

  const known = (id: string): Car | undefined =>
    compare.data?.cars.find((c) => c.id === id) ?? picked[id] ?? cars.find((c) => c.data?.id === id)?.data;
  const label = (id: string) => known(id)?.name ?? id;
  const add = (more: Car[]) => {
    setPicked((p) => ({ ...p, ...Object.fromEntries(more.map((c) => [c.id, c])) }));
    update({ ids: [...ids, ...more.map((c) => c.id)] });
  };

  // The button that starts a comparison disappears with it: keep the keyboard at the result instead of the top of the page.
  const result = useRef<HTMLElement>(null);
  const jump = useRef(false);
  const start = (more: Car[]) => {
    jump.current = true;
    add(more);
  };
  useEffect(() => {
    if (!jump.current || !several) return;
    jump.current = false;
    result.current?.focus({ preventScroll: true });
  }, [several]);

  const title = several ? ids.map(label).join(" vs ") : t.title;
  useEffect(() => {
    document.title = `${title} — GT7 BoP Radar`;
  }, [title]);

  const points = several && histories.every((h) => h.data) ? histories.map((h) => h.data!) : undefined;
  const common = points?.[0]!.map((p) => p.version).filter((v) => points.every((list) => list.some((p) => p.version === v)));
  const latest = compare.data && {
    version: compare.data.version,
    shared: compare.data.cars.some((c) => c.latest !== undefined && c.latest !== compare.data.version),
  };
  const only = ids.length === 1 ? known(ids[0]!) : undefined;

  return (
    <>
      <Header />
      <main id="app" tabIndex={-1}>
        <h1>{t.title}</h1>
        {!several && <p className="lead">{t.lead}</p>}
        <CarPicker
          selected={ids.map((id) => ({ id, label: label(id) }))}
          onAdd={(car) => add([car])}
          onRemove={(id) => update({ ids: ids.filter((x) => x !== id) })}
        />
        <Controls set={set} version={version} withVersion={several} common={common} latest={latest} onChange={update} />

        {ids.length === 0 && <StartTop set={set} onPick={start} />}
        {ids.length === 1 && (
          <Status isLoading={cars[0]?.isLoading ?? false} error={only ? null : cars[0]?.error} onRetry={() => void cars[0]?.refetch()} label={t.loading}>
            {only && <Rivals car={only} set={set} onAdd={(car) => start([car])} />}
          </Status>
        )}
        {several && (
          <section className="sec" ref={result} tabIndex={-1} aria-label={title}>
            <Status
              isLoading={compare.isLoading}
              error={compare.error}
              onRetry={() => void compare.refetch()}
              action={
                failed?.info?.code === "no_entry" && (
                  <button type="button" className="btn" onClick={() => update({ version: undefined })}>
                    {t.useLatest}
                  </button>
                )
              }
            >
              {compare.data && <CompareTable data={compare.data} />}
            </Status>
          </section>
        )}
        {several && compare.data && (
          <section className="sec">
            <h2>{t.chartTitle}</h2>
            <Status
              label={t.loadingHistory}
              isLoading={histories.some((h) => h.isLoading)}
              error={histories.find((h) => h.error)?.error}
              onRetry={() => void queryClient.refetchQueries({ queryKey: ["history"], predicate: (q) => q.state.status === "error" })}
            >
              {points && <PpChart shown={compare.data.version} series={histories.map((h) => ({ id: h.id, name: label(h.id), points: h.data! }))} />}
            </Status>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}

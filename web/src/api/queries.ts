import { keepPreviousData, useQueries, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useMemo } from "react";
import { isStatic } from "../lib/site";
import {
  apiGet,
  type CarDetailDto,
  type CarSummaryDto,
  type CompareResult,
  type HistoryPointDto,
  type PageOfCars,
  type UpdateSummaryDto,
} from "./client";
import { loadImages, type SiteImages } from "./static";

export type SetCode = "h" | "m" | "l";

export function useCarSearch(q: string) {
  return useQuery({
    queryKey: ["cars", q],
    enabled: q.trim().length >= 2,
    queryFn: async ({ signal }): Promise<CarSummaryDto[]> =>
      (await apiGet<PageOfCars>("/api/v1/cars", { q, pageSize: 10 }, signal)).items,
  });
}

/** A whole class, best first. The API always answers for medium tracks: it has no `set` here and ignores it. */
export function useClassRanking(group: string | undefined, set: SetCode) {
  return useQuery({
    queryKey: ["class", group, set],
    enabled: group !== undefined,
    queryFn: async ({ signal }): Promise<CarSummaryDto[]> =>
      (await apiGet<PageOfCars>("/api/v1/cars", { group, set, pageSize: 100 }, signal)).items,
  });
}

/** Name and class of cars that no other answer brought. */
export function useCars(ids: string[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ["car", id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        apiGet<CarDetailDto>(`/api/v1/cars/${encodeURIComponent(id)}`, undefined, signal),
    })),
  });
}

/** Which cars have a picture; undefined with the API, which has none. */
export function useImages(): SiteImages | undefined {
  return useQuery({ queryKey: ["images"], enabled: isStatic(), staleTime: Infinity, queryFn: loadImages }).data;
}

export function useUpdates() {
  return useQuery({
    queryKey: ["updates"],
    staleTime: Infinity,
    queryFn: ({ signal }) => apiGet<UpdateSummaryDto[]>("/api/v1/updates", undefined, signal),
  });
}

export function useCompare(ids: string[], set: SetCode, version?: string) {
  return useQuery({
    queryKey: ["compare", ids, set, version ?? null],
    enabled: ids.length >= 2,
    placeholderData: keepPreviousData, // no jump to "Loading…" when the track type or version changes
    queryFn: ({ signal }) =>
      apiGet<CompareResult>("/api/v1/compare", { ids: ids.join(","), set, version }, signal),
  });
}

const combineHistories = (results: UseQueryResult<HistoryPointDto[]>[]) =>
  results.map((r) => ({ data: r.data, isLoading: r.isLoading, error: r.error as unknown }));

export function useHistories(ids: string[], set: SetCode) {
  const combined = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["history", id, set],
      enabled: ids.length >= 2,
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        apiGet<HistoryPointDto[]>(`/api/v1/cars/${encodeURIComponent(id)}/history`, { set }, signal),
    })),
    combine: combineHistories,
  });
  return useMemo(() => combined.map((r, i) => ({ id: ids[i]!, ...r })), [combined, ids]);
}

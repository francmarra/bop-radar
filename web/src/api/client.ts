import { isStatic } from "../lib/site";
import { ApiError } from "./errors";
import type { components } from "./schema";
import { staticGet } from "./static";

export { ApiError };

type Schemas = components["schemas"];
export type CarSummaryDto = Schemas["CarSummaryDto"];
export type CarDetailDto = Schemas["CarDetailDto"];
export type CompareDto = Schemas["CompareDto"];
export type CompareCarDto = Schemas["CompareCarDto"];
export type BopStatsDto = Schemas["BopStatsDto"];
export type HistoryPointDto = Schemas["HistoryPointDto"];
export type UpdateSummaryDto = Schemas["UpdateSummaryDto"];
export type PageOfCars = Schemas["PageOfCarSummaryDto"];

export const API_BASE: string = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

/** Where a car stands in its class right now. Only the static site knows it. */
export type Pace = {
  rank: number;
  of?: number;
  tier: string;
  /** "real" = Daily Race lap pace, "estimate" = our model. */
  source: "real" | "estimate";
  tracks?: number;
  /** How many of those tracks were only raced on an older BoP. */
  oldBop?: number;
};
export type Traits = { strengths: string[]; weaknesses: string[]; tyreWear?: string; fuelUse?: string };

/** The API's compare result plus what the static site adds. The extras are optional: the API sends none of them. */
export type CompareCar = CompareCarDto & {
  /** The car's newest BoP version. */
  latest?: string;
  /** Only when the version shown is the car's newest one. */
  pace?: Pace;
  traits?: Traits;
};
export type CompareResult = Omit<CompareDto, "cars"> & { cars: CompareCar[] };

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | undefined>,
  signal?: AbortSignal,
): Promise<T> {
  if (isStatic()) return staticGet<T>(path, params, signal);
  const url = new URL(path, API_BASE);
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v !== undefined) url.searchParams.set(k, String(v));
  }
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (e) {
    if ((e as { name?: string }).name === "AbortError" || signal?.aborted) throw e;
    throw new ApiError(null, e instanceof Error ? e.message : "Network error");
  }
  if (!res.ok) {
    const problem = (await res.json().catch(() => null)) as Schemas["HttpValidationProblemDetails"] | null;
    throw new ApiError(res.status, problem?.detail ?? problem?.title ?? res.statusText);
  }
  return (await res.json()) as T;
}

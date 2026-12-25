import { classLabel, siteFile } from "../lib/site";
import type {
  BopStatsDto,
  CarDetailDto,
  CarSummaryDto,
  CompareCar,
  CompareResult,
  HistoryPointDto,
  Pace,
  PageOfCars,
  Traits,
  UpdateSummaryDto,
} from "./client";
import { ApiError } from "./errors";

/* The site's JSON files answering the API's requests, with the API's rules (see api/src/BopRadar.Api/Endpoints).
   Search and class order differ on purpose: they follow the site (maker and class match too, order = race pace). */

type Params = Record<string, string | number | undefined>;
type SetStats = {
  rank: number;
  tier: string;
  pp: number;
  power_ps: number;
  torque_kgfm: number;
  weight_kg: number;
  ps_per_t?: number | null;
  balance?: string;
};
type SiteContext = { strengths?: string[]; weaknesses?: string[]; tyre_wear?: string; fuel_use?: string };
type SiteEntry = {
  v: string;
  date: string;
  changed: boolean;
  of?: number;
  sets: Record<string, SetStats | undefined>;
  context?: SiteContext;
  summary?: string;
};
export type SiteCar = {
  id: string;
  name: string;
  maker: string;
  drivetrain: string;
  group: string;
  history: SiteEntry[];
  now?: Record<string, { rank: number; tier: string; source?: string; tracks?: number; old_bop?: number } | undefined>;
};
export type SiteIndex = {
  groups: {
    id: string;
    label?: string;
    cars: { id: string; name: string; maker: string; sets?: Record<string, { rank: number; tier: string; pp: number } | undefined> }[];
  }[];
  updates: { version: string; date: string; counts: Record<string, Record<string, number>> }[];
};
/** Car id -> size of the large picture. */
export type SiteImages = Record<string, [number, number]>;

const cache = new Map<string, Promise<unknown>>();
export const clearSiteCache = () => cache.clear();

function load<T>(path: string): Promise<T> {
  const hit = cache.get(path) as Promise<T> | undefined;
  if (hit) return hit;
  const file = fetch(siteFile(`data/${path}`)).then(
    async (res) => {
      if (!res.ok) throw new ApiError(res.status === 404 ? 404 : null, `${path}: ${res.status}`);
      return (await res.json().catch(() => {
        throw new ApiError(null, `${path}: not JSON`); // an empty or cut file can be retried
      })) as T;
    },
    (e: unknown) => {
      throw new ApiError(null, e instanceof Error ? e.message : "Network error");
    },
  );
  cache.set(path, file);
  file.catch(() => cache.delete(path)); // forget failures so "Try again" fetches again
  return file;
}

/** A missing file that must exist is a loading problem, not "not found". */
const loadIndex = () =>
  load<SiteIndex>("index.json").catch((e: ApiError) => {
    throw new ApiError(null, e.detail);
  });
const loadCar = (id: string) =>
  load<SiteCar>(`cars/${encodeURIComponent(id)}.json`).catch((e: ApiError) => {
    if (e.status === 404) return null;
    throw e;
  });
export const loadImages = () => load<SiteImages>("images.json").catch(() => ({}) as SiteImages); // pictures are optional

const notFound = (cars: string[]) => new ApiError(404, `Car(s) not found: ${cars.join(", ")}`, { code: "unknown_cars", cars });
const byDate = (a: { date: string; v: string }, b: { date: string; v: string }) =>
  a.date.localeCompare(b.date) || (a.v < b.v ? -1 : a.v > b.v ? 1 : 0);
const newest = (car: SiteCar): SiteEntry | undefined => [...car.history].sort(byDate).at(-1);

/** A car's BoP over time, oldest first. Its history ends at the last update that touched its class (1.73 left Gr.4 alone), but a car
    still in the class races on with that BoP. The API stops there; here the last entry is carried forward, so cars of two classes
    compare as they are now. */
function timeline(car: SiteCar, index: SiteIndex): SiteEntry[] {
  const own = [...car.history].sort(byDate);
  const last = own.at(-1);
  if (!last || !index.groups.some((g) => g.cars.some((c) => c.id === car.id))) return own;
  const later = index.updates.filter((u) => u.date > last.date).map((u) => ({ ...last, v: u.version, date: u.date, changed: false }));
  return [...own, ...later.sort(byDate)];
}
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const toStats = (s: SetStats): BopStatsDto => ({
  rank: s.rank,
  tier: s.tier,
  pp: s.pp,
  powerPs: s.power_ps,
  torqueKgfm: s.torque_kgfm,
  weightKg: s.weight_kg,
  psPerT: s.ps_per_t ?? null, // absent before 1.19
  balance: s.balance ?? "—",
});

function toPace(car: SiteCar, entry: SiteEntry, latest: string, set: string): Pace | undefined {
  const now = car.now?.[set];
  if (!now || latest !== entry.v) return undefined;
  return {
    rank: now.rank,
    of: entry.of,
    tier: now.tier,
    source: now.source === "real" ? "real" : "estimate",
    tracks: now.tracks,
    oldBop: now.old_bop,
  };
}

const toTraits = (c?: SiteContext): Traits | undefined =>
  c && { strengths: c.strengths ?? [], weaknesses: c.weaknesses ?? [], tyreWear: c.tyre_wear, fuelUse: c.fuel_use };

async function cars({ q, group, maker, set = "m", page = 1, pageSize = 20 }: Params): Promise<PageOfCars> {
  const index = await loadIndex();
  const words = fold(String(q ?? "")).split(/\s+/).filter(Boolean);
  const found = index.groups.flatMap((g) => {
    if (group && g.id !== group) return [];
    const cls = fold(g.label ?? classLabel(g.id));
    return g.cars
      .filter((c) => !maker || fold(c.maker) === fold(String(maker)))
      .filter((c) => {
        const text = `${fold(c.name)} ${fold(c.maker)} ${cls} ${cls.replace(".", "")}`;
        return words.every((w) => text.includes(w));
      })
      .map((c): CarSummaryDto => {
        const s = c.sets?.[String(set)];
        return { id: c.id, name: c.name, maker: c.maker, group: g.id, rank: s?.rank ?? null, tier: s?.tier ?? null, pp: s?.pp ?? null };
      });
  });
  const starts = (c: CarSummaryDto) => (words.length > 0 && fold(c.name).startsWith(words[0]!) ? 0 : 1);
  found.sort(
    (a, b) =>
      starts(a) - starts(b) ||
      a.group.localeCompare(b.group) ||
      (a.rank ?? Infinity) - (b.rank ?? Infinity) || // NaN (both missing) falls through
      a.name.localeCompare(b.name),
  );
  const from = (Number(page) - 1) * Number(pageSize);
  return { items: found.slice(from, from + Number(pageSize)), page: Number(page), pageSize: Number(pageSize), total: found.length };
}

async function carDetail(id: string): Promise<CarDetailDto> {
  const car = await loadCar(id);
  const last = car && newest(car);
  if (!car || !last) throw notFound([id]);
  return {
    id: car.id,
    name: car.name,
    maker: car.maker,
    drivetrain: car.drivetrain,
    group: car.group,
    latestVersion: last.v,
    sets: Object.fromEntries(Object.entries(last.sets).flatMap(([s, v]) => (v ? [[s, toStats(v)]] : []))),
    note: { version: last.v, classSize: last.of ?? 0, summary: last.summary ?? "", context: last.context ?? null },
  };
}

async function history(id: string, set: string): Promise<HistoryPointDto[]> {
  const [index, car] = await Promise.all([loadIndex(), loadCar(id)]);
  if (!car) throw notFound([id]);
  return timeline(car, index).flatMap((h) => {
    const s = h.sets[set];
    return s
      ? [{ version: h.v, date: h.date, changed: h.changed, pp: s.pp, powerPs: s.power_ps, weightKg: s.weight_kg, rank: s.rank, tier: s.tier }]
      : [];
  });
}

async function updates(): Promise<UpdateSummaryDto[]> {
  const index = await loadIndex();
  const sum = (c: Record<string, number>) => Object.values(c).reduce((a, b) => a + b, 0);
  return index.updates.map((u) => ({
    version: u.version,
    date: u.date,
    changesByGroup: Object.fromEntries(Object.entries(u.counts).map(([g, c]) => [g, sum(c)])),
  }));
}

async function compare({ ids, set = "m", version }: Params): Promise<CompareResult> {
  const s = String(set);
  if (!["h", "m", "l"].includes(s)) throw new ApiError(400, "set must be one of: h, m, l");
  const parsed = String(ids ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  if (parsed.length < 2 || parsed.length > 4) throw new ApiError(400, "ids must contain 2 to 4 comma-separated car ids");
  if (new Set(parsed).size !== parsed.length) throw new ApiError(400, "ids must be distinct");

  const [index, ...files] = await Promise.all([loadIndex(), ...parsed.map(loadCar)]);
  const missing = parsed.filter((_, i) => !files[i]);
  if (missing.length) throw notFound(missing);
  const found = files as SiteCar[];

  const lines = new Map(found.map((c) => [c.id, timeline(c, index)]));
  const at = (car: SiteCar, v: string) => lines.get(car.id)!.find((h) => h.v === v && h.sets[s]);
  const shown =
    version !== undefined ? String(version) : lines.get(found[0]!.id)!.findLast((h) => found.every((c) => at(c, h.v)))?.v;
  if (shown === undefined) throw new ApiError(404, "The cars share no BoP version for this set", { code: "no_common_version" });

  const none = found.filter((c) => !at(c, shown));
  if (none.length)
    throw new ApiError(404, `No BoP entry for version '${shown}', set '${s}': ${none.map((c) => c.id).join(", ")}`, {
      code: "no_entry",
      version: shown,
      cars: none.map((c) => c.name),
    });

  return {
    version: shown,
    set: s,
    cars: found.map((c): CompareCar => {
      const entry = at(c, shown)!;
      const latest = lines.get(c.id)!.at(-1)!.v;
      return {
        id: c.id,
        name: c.name,
        maker: c.maker,
        group: c.group,
        stats: toStats(entry.sets[s]!),
        latest,
        pace: toPace(c, entry, latest, s),
        traits: toTraits(entry.context),
      };
    }),
  };
}

function answer(path: string, params: Params): Promise<unknown> {
  const [, route, id, sub] = /^\/api\/v1\/(\w+)(?:\/([^/]+))?(?:\/(\w+))?$/.exec(path) ?? [];
  if (route === "cars" && !id) return cars(params);
  if (route === "cars" && !sub) return carDetail(decodeURIComponent(id!));
  if (route === "cars" && sub === "history") return history(decodeURIComponent(id!), String(params.set ?? "m"));
  if (route === "updates" && !id) return updates();
  if (route === "compare" && !id) return compare(params);
  return Promise.reject(new ApiError(404, `Not in the static site: ${path}`));
}

export async function staticGet<T>(path: string, params: Params = {}, signal?: AbortSignal): Promise<T> {
  const result = await answer(path, params);
  signal?.throwIfAborted(); // the files are shared between requests, so only the answer is dropped, never the download
  return result as T;
}

import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { siteFile } from "../lib/site";
import { server } from "../test/server";
import { siteCars, siteHandlers } from "../test/site";
import { apiGet, ApiError, type CarDetailDto, type CompareResult, type HistoryPointDto, type PageOfCars, type UpdateSummaryDto } from "./client";
import { clearSiteCache, type SiteCar, type SiteIndex } from "./static";

beforeEach(() => {
  vi.stubEnv("VITE_SOURCE", "static");
  clearSiteCache();
});
afterEach(() => vi.unstubAllEnvs());

const compare = (ids: string, more = {}) => apiGet<CompareResult>("/api/v1/compare", { ids, ...more });
const search = async (q: string) => (await apiGet<PageOfCars>("/api/v1/cars", { q, pageSize: 10 })).items.map((c) => c.id);
const failure = (p: Promise<unknown>) => p.then(() => expect.unreachable("should fail"), (e: ApiError) => e);

describe("search", () => {
  beforeEach(() => server.use(...siteHandlers()));

  it("matches name, maker and class, without accents or case", async () => {
    expect(await search("huracan")).toEqual(["huracan-gt3-15"]);
    expect(await search("HURACÁN")).toEqual(["huracan-gt3-15"]);
    expect(await search("honda")).toEqual(["prelude-gr-3"]);
    expect(await search("lamborghini gt3")).toEqual(["huracan-gt3-15"]);
    expect(await search("gr4")).toEqual(["tt-cup-16"]);
    expect(await search("%")).toEqual([]);
  });

  it("lists a class by race pace on the chosen track type", async () => {
    const list = async (set?: string) => (await apiGet<PageOfCars>("/api/v1/cars", { group: "gr3", set })).items;
    expect((await list()).map((c) => [c.id, c.rank])).toEqual([["genesis-gr-3", 1], ["huracan-gt3-15", 12], ["prelude-gr-3", 19]]);
    expect((await list("h")).map((c) => c.id)).toEqual(["huracan-gt3-15", "prelude-gr-3", "genesis-gr-3"]);
  });

  it("pages the result like the API", async () => {
    const page = await apiGet<PageOfCars>("/api/v1/cars", { page: 2, pageSize: 3 });
    expect(page).toMatchObject({ page: 2, pageSize: 3, total: 4 });
    expect(page.items.map((c) => c.id)).toEqual(["tt-cup-16"]);
  });
});

describe("compare", () => {
  beforeEach(() => server.use(...siteHandlers()));

  it("uses the last version every car has when none is given", async () => {
    expect((await compare("genesis-gr-3,prelude-gr-3")).version).toBe("1.73");
    expect((await compare("genesis-gr-3,tt-cup-16")).version).toBe("1.73"); // it left Gr.4 alone: the 1.72 values still hold
    expect((await compare("genesis-gr-3,tt-cup-16", { version: "1.72" })).version).toBe("1.72");
  });

  it("orders versions by date, not by their text or their place in the file", async () => {
    const car = (id: string): SiteCar => {
      const [a, b] = siteCars["genesis-gr-3"]!.history;
      return { ...siteCars["genesis-gr-3"]!, id, history: [{ ...b!, v: "1.8", date: "2027-01-01" }, { ...a!, v: "1.10", date: "2027-06-01" }, { ...a!, v: "1.9", date: "2027-03-01" }] };
    };
    server.use(...siteHandlers({ a: car("a"), b: car("b") }));
    expect((await compare("a,b")).version).toBe("1.10");
  });

  it("answers in the API's shape, in the order asked", async () => {
    const r = await compare("prelude-gr-3,genesis-gr-3", { set: "m" });
    expect(r.cars.map((c) => c.id)).toEqual(["prelude-gr-3", "genesis-gr-3"]);
    expect(r).toMatchObject({ version: "1.73", set: "m" });
    expect(r.cars[1]).toMatchObject({
      id: "genesis-gr-3", name: "Genesis Gr.3", maker: "Hyundai", group: "gr3",
      stats: { rank: 31, tier: "B", pp: 681.94, powerPs: 490, torqueKgfm: 46.4, weightKg: 1285, psPerT: 381.3, balance: "53:47" },
    });
  });

  it("gives null for a missing PS/t", async () => {
    const r = await compare("genesis-gr-3,tt-cup-16", { version: "1.66" });
    expect(r.cars[0]!.stats.psPerT).toBeNull();
  });

  it("adds race pace only at a car's newest version", async () => {
    const pace = async (more: object) => (await compare("genesis-gr-3,huracan-gt3-15", more)).cars.map((c) => c.pace);
    expect(await pace({})).toEqual([
      { rank: 1, of: 54, tier: "S", source: "real", tracks: 7, oldBop: 7 },
      { rank: 12, of: 54, tier: "A", source: "real", tracks: 3, oldBop: 1 },
    ]);
    expect((await pace({ version: "1.73", set: "h" }))[0]).toMatchObject({ rank: 22, source: "estimate" });
    expect(await pace({ version: "1.72" })).toEqual([undefined, undefined]);
  });

  it("across classes, every car is shown as it races now", async () => {
    const [genesis, tt] = (await compare("genesis-gr-3,tt-cup-16")).cars;
    expect(genesis).toMatchObject({ latest: "1.73", pace: { rank: 1 } });
    expect(tt).toMatchObject({ latest: "1.73", pace: { rank: 1 } });
    const old = await compare("genesis-gr-3,tt-cup-16", { version: "1.72" });
    expect(tt!.stats).toEqual(old.cars[1]!.stats); // carried forward, not invented
    expect(old.cars.map((c) => c.pace)).toEqual([undefined, undefined]);
  });

  it("a car new in the last update compares with a class that update left alone", async () => {
    const r = await compare("prelude-gr-3,tt-cup-16");
    expect(r.version).toBe("1.73");
    expect(r.cars.every((c) => c.pace)).toBe(true);
  });

  it("a car that left its class is not carried forward", async () => {
    const history = await apiGet<HistoryPointDto[]>("/api/v1/cars/old-gr-4/history", { set: "m" });
    expect(history.at(-1)!.version).toBe("1.66");
    expect((await apiGet<HistoryPointDto[]>("/api/v1/cars/tt-cup-16/history", { set: "m" })).at(-1)).toMatchObject({ version: "1.73", changed: false });
  });

  it("works for a car without current ranking", async () => {
    const r = await compare("old-gr-4,tt-cup-16");
    expect(r.version).toBe("1.66");
    expect(r.cars[0]!.pace).toBeUndefined();
  });

  it.each([
    ["genesis-gr-3,nope,nada", {}, 404, "Car(s) not found: nope, nada", { code: "unknown_cars", cars: ["nope", "nada"] }],
    ["prelude-gr-3,old-gr-4", {}, 404, "The cars share no BoP version for this set", { code: "no_common_version" }],
    ["genesis-gr-3,prelude-gr-3", { version: "1.72" }, 404, "No BoP entry for version '1.72', set 'm': prelude-gr-3", { code: "no_entry", version: "1.72", cars: ["Prelude Gr.3"] }],
    ["genesis-gr-3", {}, 400, "ids must contain 2 to 4 comma-separated car ids", undefined],
    ["genesis-gr-3,genesis-gr-3", {}, 400, "ids must be distinct", undefined],
    ["genesis-gr-3,prelude-gr-3", { set: "x" }, 400, "set must be one of: h, m, l", undefined],
  ])("rejects %s %o", async (ids, more, status, detail, info) => {
    const e = await failure(compare(ids, more));
    expect(e).toBeInstanceOf(ApiError);
    expect(e).toMatchObject({ status, detail });
    expect(e.info).toEqual(info);
  });
});

describe("other requests", () => {
  it("history, car and updates", async () => {
    server.use(...siteHandlers());
    const history = await apiGet<HistoryPointDto[]>("/api/v1/cars/genesis-gr-3/history", { set: "l" });
    expect(history.map((h) => h.version)).toEqual(["1.66", "1.72", "1.73"]);
    expect(history[2]).toEqual({ version: "1.73", date: "2026-12-10", changed: true, pp: 681.94, powerPs: 490, weightKg: 1285, rank: 33, tier: "B" });
    expect(await apiGet<CarDetailDto>("/api/v1/cars/tt-cup-16")).toMatchObject({ name: "TT Cup '16", group: "gr4", latestVersion: "1.72" });
    expect((await apiGet<UpdateSummaryDto[]>("/api/v1/updates"))[0]).toEqual({ version: "1.73", date: "2026-12-10", changesByGroup: { gr3: 24 } });
    for (const path of ["/api/v1/cars/nope", "/api/v1/cars/nope/history"]) expect((await failure(apiGet(path))).status).toBe(404);
  });

  it("does not treat a broken download as an unknown car, and fetches again afterwards", async () => {
    server.use(http.get(siteFile("data/index.json"), () => HttpResponse.text(""), { once: true }), ...siteHandlers());
    expect((await failure(apiGet("/api/v1/updates"))).status).toBeNull(); // an empty file, as the CDN once served
    expect(await apiGet<UpdateSummaryDto[]>("/api/v1/updates")).toHaveLength(3);
    server.use(http.get(siteFile("data/cars/:file"), () => HttpResponse.error(), { once: true }));
    expect((await failure(compare("genesis-gr-3,prelude-gr-3"))).status).toBeNull();
  });
});

describe("the real files in site/data", () => {
  const index = Object.values(import.meta.glob<SiteIndex>("../../../site/data/index.json", { eager: true, import: "default" }))[0]!;
  const files = import.meta.glob<SiteCar>("../../../site/data/cars/*.json", { eager: true, import: "default" });
  const cars = Object.fromEntries(Object.values(files).map((c) => [c.id, c]));

  beforeEach(() => server.use(...siteHandlers(cars, index)));

  it("every car compares with its class leader and has its race pace", async () => {
    expect(index.groups.length).toBeGreaterThan(0);
    for (const g of index.groups) {
      const ranking = (await apiGet<PageOfCars>("/api/v1/cars", { group: g.id, pageSize: 100 })).items;
      expect(ranking.map((c) => c.rank)).toEqual(ranking.map((_, i) => i + 1));
      for (const { id } of ranking.slice(1)) {
        for (const set of ["h", "m", "l"]) {
          const r = await compare(`${ranking[0]!.id},${id}`, { set });
          for (const c of r.cars) {
            const { psPerT, tier, balance, ...numbers } = c.stats;
            for (const [k, v] of Object.entries(numbers)) expect(v, `${c.id} ${k}`).toEqual(expect.any(Number));
            expect(psPerT, `${c.id} psPerT`).toEqual(expect.any(Number));
            expect([tier, balance], c.id).toEqual([expect.stringMatching(/^[SABC]$/), expect.stringMatching(/^\d+:\d+$/)]);
            expect(c.latest, c.id).toBe(r.version);
            expect(c.pace, c.id).toMatchObject({ rank: expect.any(Number), of: expect.any(Number), tier: expect.stringMatching(/^[SABC]$/), tracks: expect.any(Number) });
            expect(c.traits, c.id).toMatchObject({ tyreWear: expect.stringMatching(/^(low|medium|high)$/), fuelUse: expect.stringMatching(/^(low|medium|high)$/) });
          }
        }
      }
    }
  });

  it("pace says where it comes from", () => {
    const sources = new Set(Object.values(cars).flatMap((c) => Object.values(c.now ?? {}).map((n) => n!.source)));
    expect(sources).toEqual(new Set(["real", "estimate"]));
  });

  it("updates list versions with a date and changes", async () => {
    const updates = await apiGet<UpdateSummaryDto[]>("/api/v1/updates");
    expect(updates.length).toBeGreaterThan(20);
    for (const u of updates) {
      expect(u.date).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(Object.values(u.changesByGroup).every((n) => n > 0)).toBe(true);
    }
  });
});

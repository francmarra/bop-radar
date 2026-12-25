import { http, HttpResponse } from "msw";
import { siteFile } from "../lib/site";
import type { SiteCar, SiteImages, SiteIndex } from "../api/static";

/* A tiny copy of the site's data: Gr.3 has a newer BoP (1.73) than Gr.4 (1.72), as after a real update. */

const stats = (rank: number, pp: number, extra = {}) => ({
  rank, tier: "B", pp, power_ps: 490, torque_kgfm: 46.4, weight_kg: 1285, ps_per_t: 381.3, balance: "53:47", ...extra,
});
const entry = (v: string, date: string, rank: number, pp: number, extra = {}) => ({
  v, date, changed: true, of: 54,
  sets: { h: stats(rank + 1, pp), m: stats(rank, pp, extra), l: stats(rank + 2, pp) },
  context: { strengths: ["acceleration"], weaknesses: [], tyre_wear: "low", fuel_use: "medium" },
  summary: "",
});

export const siteCars: Record<string, SiteCar> = {
  "genesis-gr-3": {
    id: "genesis-gr-3", name: "Genesis Gr.3", maker: "Hyundai", drivetrain: "FR", group: "gr3",
    history: [
      entry("1.66", "2025-12-11", 40, 690.1, { ps_per_t: undefined }),
      entry("1.72", "2026-10-15", 34, 679.73),
      entry("1.73", "2026-12-10", 31, 681.94),
    ],
    now: {
      h: { rank: 22, tier: "B", source: "estimate", tracks: 2 },
      m: { rank: 1, tier: "S", source: "real", tracks: 7, old_bop: 7 },
      l: { rank: 27, tier: "B", source: "estimate", tracks: 0 },
    },
  },
  "huracan-gt3-15": {
    id: "huracan-gt3-15", name: "Huracán GT3 '15", maker: "Lamborghini", drivetrain: "MR", group: "gr3",
    history: [entry("1.72", "2026-10-15", 7, 688), entry("1.73", "2026-12-10", 8, 689.65)],
    now: { h: { rank: 3, tier: "S" }, m: { rank: 12, tier: "A", source: "real", tracks: 3, old_bop: 1 }, l: { rank: 5, tier: "S" } },
  },
  "prelude-gr-3": {
    id: "prelude-gr-3", name: "Prelude Gr.3", maker: "Honda", drivetrain: "FF", group: "gr3",
    history: [entry("1.73", "2026-12-10", 7, 689.97)],
    now: { h: { rank: 20, tier: "B" }, m: { rank: 19, tier: "B", source: "estimate", tracks: 0 }, l: { rank: 20, tier: "B" } },
  },
  "tt-cup-16": {
    id: "tt-cup-16", name: "TT Cup '16", maker: "Audi", drivetrain: "FF", group: "gr4",
    history: [entry("1.66", "2025-12-11", 3, 628), entry("1.72", "2026-10-15", 2, 630.98)],
    now: { h: { rank: 2, tier: "S" }, m: { rank: 1, tier: "S", source: "real", tracks: 9 }, l: { rank: 1, tier: "S" } },
  },
  // left the game's BoP list: an old file without `now`, not in the index
  "old-gr-4": { id: "old-gr-4", name: "Old Gr.4", maker: "Audi", drivetrain: "FR", group: "gr4", history: [entry("1.66", "2025-12-11", 9, 600)] },
};

const inIndex = (id: string) => {
  const { name, maker, now, history } = siteCars[id]!;
  const pp = history.at(-1)!.sets.m!.pp;
  return { id, name, maker, sets: Object.fromEntries(Object.entries(now!).map(([s, n]) => [s, { rank: n!.rank, tier: n!.tier, pp }])) };
};

export const siteIndex: SiteIndex = {
  groups: [
    { id: "gr3", label: "Gr.3", cars: ["prelude-gr-3", "huracan-gt3-15", "genesis-gr-3"].map(inIndex) },
    { id: "gr4", label: "Gr.4", cars: ["tt-cup-16"].map(inIndex) },
  ],
  updates: [
    { version: "1.73", date: "2026-12-10", counts: { gr3: { buff: 23, nerf: 1, mixed: 0 } } },
    { version: "1.72", date: "2026-10-15", counts: { gr3: { buff: 34, nerf: 12, mixed: 3 }, gr4: { buff: 11, nerf: 19, mixed: 2 } } },
    { version: "1.66", date: "2025-12-11", counts: { gr4: { buff: 1, nerf: 0, mixed: 0 } } },
  ],
};

export const siteHandlers = (
  cars: Record<string, unknown> = siteCars,
  index: unknown = siteIndex,
  images: SiteImages = { "genesis-gr-3": [480, 270] },
) => [
  http.get(siteFile("data/index.json"), () => HttpResponse.json(index as SiteIndex)),
  http.get(siteFile("data/images.json"), () => HttpResponse.json(images)),
  http.get(siteFile("data/cars/:file"), ({ params }) => {
    const car = cars[String(params.file).replace(/\.json$/, "")];
    return car ? HttpResponse.json(car as SiteCar) : new HttpResponse("<h1>404</h1>", { status: 404 });
  }),
];

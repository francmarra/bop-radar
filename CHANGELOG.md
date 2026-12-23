# Changelog

Notable changes, newest first. Daily `data: BoP update` commits are not listed.

## 2026-12-23 — More real pace in the rankings
- A BoP change now only ages a car's races on the track type it changed, and tracks raced on an older BoP count as 0.4 of a track instead of nothing. Positions with real pace go from 16 to 41 of 372 with today's data.
- The source says so: "Real pace, 3 tracks (2 on an older BoP)" (`old_bop` in the data).
- `gt7bop evaluate` also reports how many of the top-100 laps were set by the 5 cars ranked best.

## 2026-12-23 — New design
- Home opens with a map of the newest BoP: every car by power and weight, with a line from where it was. Then the week's Daily Races and the fastest car of each class.
- Rankings are a full table: power, weight, PS/t, 0–1000 m and what the last BoP changed.
- Car pages lead with six key numbers; BoP changes are a table by track type, and picking a version shows the car as it was then. Nothing is hidden behind accordions any more.
- The BoP list shows slower and faster cars as bars. Purple now only means "fastest".
- `index.json` has each car's power and weight per track type (`bop`) and its newest change (`last_change`).

## 2026-12-23 — Drag race
- New page `drag/`: 2 to 4 cars of one class race over 1000 m in real time, each with the BoP version you choose, so a car can race its own older BoP. The link keeps the race; every car page has one ready.

## 2026-11-16 — Track pages, BoP feed, dark look
- Track pages in the menu and for search engines: `tracks/` plus one pre-rendered page per track and class with real Daily Race data; the weekly guide links each race to its track.
- RSS feed of the latest 20 BoP updates (`updates.xml`), advertised in every page's `<head>` and linked from the BoP page.
- Dark "pit wall" look by default (light theme in settings), bigger car pictures, fewer decorations.
- Daily Race classes come from gtstats when gtsh-rank leaves them out.

## 2026-10-30 — Measured tyres and fuel (gt7-telemetry)
- Car pages show measured fuel use and a grip-loss indicator next to the estimate, from the owner's own laps (ADR 7).
- `data/measured.json` (schema 1) is exported by gt7-telemetry and validated by `gt7bop check`; empty for now.
- Recording protocol in `docs/telemetry-protocol.md`.

## 2026-10-22 — Car comparator (React + TypeScript)
- `web/`: compare 2–4 cars side by side (best value per stat, PP-over-BoP-versions chart), state in the URL.
- Typed client generated from the API's OpenAPI document; CI fails on type drift (ADR 5).
- Vitest + React Testing Library + MSW tests, ESLint, typecheck; `web.yml` workflow.

## 2026-10-21 — REST API (.NET)
- `api/`: ASP.NET Core 9 Minimal API over PostgreSQL (EF Core): cars, history, updates, tracks, compare (ADR 4).
- Idempotent one-transaction import; xUnit unit + Testcontainers integration tests; Docker + compose; `api.yml`.

## 2026-10-18 – 2026-10-20 — Redesign and reliability
- Chrome/silver visual style, landing page with the class leader, mobile fixes down to 320 px.
- Official car images at build time only (ADR 6); BoP balance index (effective cars in the Daily Race top 100).
- Data sanity checks before every deploy, with an `action-alert` issue on failure (ADR 3).
- Live Daily Race guide from this week's leaderboards; HTML templates escape by default.

## 2026-10-16 — First release
- Scraper, per-car BoP history and assessment, static site on GitHub Pages (ADR 1).
- Real-pace ranking from Daily Race leaderboards with a backtest (ADR 2); per-track ratings.
- EN/PT UI, accessibility pass (AA contrast, skip link, popovers), SEO pre-rendered pages and sitemap.

# Changelog

Notable changes, newest first. Daily `data: BoP update` commits are not listed.

## 2026-12-30 — A failed update tries another machine
- On some days GT ENG!NE does not answer the GitHub machine that runs the update (26, 28 and 30 December), and asking again from it does not help.
  When the download fails, the update now starts again on a new machine after 10 minutes, up to twice. The alert only comes if all
  three runs fail.

## 2026-12-28 — The cars are the marks
- The official pictures all face left, so in every chart **left is faster**. A car in colour is placed by real laps, in grey by our
  estimate. Asphalt-grey ground, no boxes, wide titles; the comparator and the share images follow.
- **Home** opens with who drives what in this week's top 100, one picture per driver, then a start line where scrolling applies the
  newest BoP: each car stops where its change in PS per tonne ends. With reduced motion it shows the result at once.
- **Rankings:** a lane per car, at its real distance from the fastest one.
- The weight and power map moved from the home page to the page of each class's newest BoP. BoP bars and the drag race now run to the left.
- Design: `docs/superpowers/specs/2026-12-28-car-marks-design.md`.

## 2026-12-26 — A slow source gets another chance
- When GT ENG!NE does not answer, or answers with a server error, the update tries each page twice more (after 10 and 30 seconds)
  before it fails. A missing or forbidden page still fails at once.

## 2026-12-25 — BoP 1.72 in Gr.4
- GT ENG!NE's page for 1.72 still has the 1.71 table as Gr.4's Mid-speed BoP. The site copied it, so Gr.4 kept its old values on
  mid-speed tracks until 1.73 came out, and then showed 1.73 as a change to 30 cars that it never touched. A table copied from
  the version before is now ignored, in favour of the one the page says all tracks share.
- The credit link to GT ENG!NE opens its GT7 home page again (the old address answers 403).

## 2026-12-25 — Ten improvements
- **Weekly guide:** the coming weeks are listed separately, with the best Gr.3 and Gr.4 cars for each track while the class is
  still unknown. When few cars dominate a race, an Alternatives list completes the top 5.
- **Gaps in seconds per lap** in the guide and on the track pages (`lap_ms` in `tracks.json`, `gap_s` in `week.json`).
- **Meta history** (`meta/`): which cars set the top-100 Daily Race laps in Gr.3 and Gr.4, month by month, and **nerf risk**: how
  often cars with 10 % or more of those laps were made slower by the next BoP. Few updates so far: a risk, not a forecast.
- **World Series by brand** (`series/`): each brand's position and best Gr.3 car on the six 2026 Manufacturers Cup tracks. The
  calendar is in `data/series.toml`; the 2027 one had not been announced on 25 December.
- **Car comparator online** (`compare/`): the React app in `web/` now also builds for the static site, with real race pace. Cars of
  different classes compare at the BoP each one races with now.
- The BoP pages show the **new cars** each version brought, including versions that changed no BoP (`new_cars` in `index.json`).
- **Portuguese pages** of their own under `pt/`, linked to the English ones with `hreflang`. The address decides the language.
- New step `gt7bop insights`; a failed GitHub Pages deploy is tried a second time before an alert is raised.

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

"""gt7bop update [--refresh] — fetch, parse, assess and write site/data."""

import argparse
import json
import sys
from pathlib import Path

from gt7bop import carimages, check, insights, leaderboards, measured, render, week
from gt7bop.assess import assess_group
from gt7bop.build import build_group
from gt7bop.evaluate import evaluate
from gt7bop.export import build_combo_input, export
from gt7bop.fetch import GROUPS, fetch_group
from gt7bop.leaderboards import _get
from gt7bop.parse import parse_page
from gt7bop.tracks import load_events

ROOT = Path(__file__).resolve().parents[2]


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="gt7bop")
    sub = ap.add_subparsers(dest="cmd", required=True)
    up = sub.add_parser("update", help="fetch GT ENG!NE pages and rebuild site/data")
    up.add_argument("--refresh", action="store_true", help="re-download the live (non-archive) pages")
    up.add_argument("--offline", action="store_true", help="use only cached pages")
    lb = sub.add_parser("leaderboards", help="aggregate Daily Race leaderboards into data/leaderboards")
    lb.add_argument("--pages", type=int, default=2, help="archive pages to scan (2 weeks each)")
    sub.add_parser("evaluate", help="backtest: real-pace vs PP ranking on unseen Daily Races (offline)")
    rp = sub.add_parser("render", help="build dist/: pre-rendered pages, sitemap, share images")
    rp.add_argument("--out", default="dist")
    rp.add_argument("--site-url", default=render.SITE_URL)
    rp.add_argument("--no-og", action="store_true", help="skip share images")
    rp.add_argument("--images", action="store_true", help="download/convert official car pictures (needs the render extra)")
    rp.add_argument("--goatcounter", help="GoatCounter site code: adds cookie-free visit counting (deploy builds only)")
    rp.add_argument("--compare", metavar="DIR", help="site build of the comparator (web/dist), published as compare/")
    sub.add_parser("week", help="this/next week's Daily Races joined with track ratings -> site/data/week.json")
    sub.add_parser("insights", help="meta history and World Series by brand -> site/data/meta.json, series.json (offline)")
    sub.add_parser("images", help="map cars to GT7 ids -> data/car_images.toml")
    ck = sub.add_parser("check", help="sanity-check site/data before committing/deploying (exit 1 on errors)")
    ck.add_argument("--baseline", type=Path, help="previous site/data to compare against")
    ck.add_argument("--max-age", type=int, help="warn if the data is older than this many days (refreshing runs only)")
    args = ap.parse_args(argv)

    if args.cmd == "render":
        extra = {}
        if args.images:
            extra = {"car_images": carimages.read_mapping(ROOT / "data" / "car_images.toml"),
                     "image_cache": ROOT / "cache" / "car-images"}
        if args.compare:
            extra["compare"] = ROOT / args.compare
        pages = render.render(ROOT / "site", ROOT / args.out, args.site_url, og=not args.no_og, goatcounter=args.goatcounter, **extra)
        print(f"render: {len(pages)} pages -> {args.out}/")
        return

    if args.cmd == "check":
        errors, warnings = check.check(ROOT / "site" / "data", args.baseline, args.max_age,
                                       measured=ROOT / "data" / "measured.json")
        for msg in errors:
            print(f"error: {msg}")
        for msg in warnings:
            print(f"warning: {msg}")
        if not errors and not warnings:
            print("check: data OK")
        sys.exit(1 if errors else 0)

    if args.cmd == "images":
        index = json.loads((ROOT / "site" / "data" / "index.json").read_text(encoding="utf-8"))
        cars = [c for g in index["groups"] for c in g["cars"]]
        path = ROOT / "data" / "car_images.toml"
        unmapped, ambiguous = carimages.update_mapping(path, cars, _get(carimages.CSV_URL))
        print(f"images: {len(carimages.read_mapping(path))} mapped, unmapped: {', '.join(unmapped) or 'none'}, "
              f"ambiguous: {', '.join(ambiguous) or 'none'}")
        return

    if args.cmd == "week":
        week.update_week(ROOT / "site" / "data")
        return

    if args.cmd == "insights":
        insights.update(ROOT)
        return

    if args.cmd == "leaderboards":
        print(f"{leaderboards.update(ROOT / 'data' / 'leaderboards', args.pages)} new events")
        return

    cache = ROOT / "cache"
    offline = args.offline if args.cmd == "update" else True
    histories, assessments = [], {}
    for group in GROUPS:
        paths = sorted(cache.glob(f"{group}-*.html")) if offline else fetch_group(group, cache, args.refresh)
        comps = [c for p in paths for c in parse_page(p.read_text(encoding="utf-8"))]
        hist = build_group(group, comps)
        histories.append(hist)
        assessments[group] = assess_group(hist)
        print(f"{group}: {len(hist.cars)} cars, {len(hist.versions)} versions (latest {hist.versions[-1][0]})")
    events = load_events(ROOT / "data" / "leaderboards")
    if args.cmd == "evaluate":
        res = evaluate(events, build_combo_input(histories, assessments))
        print(f"{res['events']} events · Spearman rho: real-pace ranking {res['rho_pace']:+.3f} · PP ranking {res['rho_pp']:+.3f}"
              f" · real-pace better in {res['pace_wins']:.0%} of events")
        print(f"{res['top5_events']} events · top-100 laps set by the 5 cars ranked best: real-pace {res['top5_pace']:.0%} · PP {res['top5_pp']:.0%}")
        return
    measured_cars, measured_warnings = measured.load(ROOT / "data" / "measured.json",
                                                     carimages.read_mapping(ROOT / "data" / "car_images.toml"))
    for msg in measured_warnings:
        print(f"warning: {msg}", file=sys.stderr)
    export(histories, assessments, ROOT / "site" / "data", ROOT / "data" / "notes", events, measured=measured_cars)
    print(f"{len(events)} leaderboard events")
    print("wrote site/data")


if __name__ == "__main__":
    main()

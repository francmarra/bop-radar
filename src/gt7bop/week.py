"""This week's and the coming weeks' Daily Races from gtsh-rank.com, joined with our per-track ratings.

Leaderboard leaders are shown on the cards; only the car is read, never the player."""

import html
import json
import re
from collections import Counter
from datetime import date
from pathlib import Path

from gt7bop.leaderboards import (
    BASE,
    GROUPS,
    MIN_LAPS,
    _find,
    _get,
    aggregate,
    card_class,
    effective_cars,
    fetch_ranking,
    gtstats_class,
    parse_week_page,
    reference_ms,
)
from gt7bop.tracks import CarMatcher, track_id, track_set

# gtsh-rank adds attributes after class (data-daily-rotation-event since Dec 2026): allow any
CARD_RE = re.compile(r"<article class=\"daily-race-card([^\"]*)\"[^>]*>(.*?)</article>", re.DOTALL)
SET_STRENGTHS = {"h": ["straight-line speed", "high-speed cornering"], "m": ["high-speed cornering", "acceleration"],
                 "l": ["low-speed cornering", "acceleration"]}
TOP_N = 5
PREVIEW_CLASSES, PREVIEW_N = ("gr3", "gr4"), 3  # the classes Daily Races use, and the cars shown for each before we know which one
LIVE_DEPTH = 100  # this week's guide reads the elite: the top 100 laps of each running board
LIVE_MIN_LAPS = LIVE_DEPTH  # early in the week a board that is not full yet is too thin to beat the history
TYRE_RE = re.compile(r'class="tire-ring tire-[a-z]+ ?[^"]*"[^>]*>([A-Z]{1,2})<')


def parse_schedule(page: str, class_of=None) -> list[dict]:
    """Every race card on /daily/ page 1: the running week plus the "next week" preview."""
    races = []
    for cls, card in CARD_RE.findall(page):
        if "is-expired" in cls:  # Mondays: last week's finished races are still listed
            continue
        nxt = "is-next" in cls
        cats = card_class(card, None if nxt else class_of)  # the preview has no class yet: nothing to look up
        category = cats[0][1].strip() if cats else ""
        one_make = any("is-specified" in c for c, _ in cats)
        bop = _find(r"<span>BoP</span><strong>([^<]+)<", card) == "On"
        if nxt:
            kind = "tbd"  # the preview does not name the class yet
        elif one_make:
            kind = "one-make"
        elif category in GROUPS and bop:
            kind = "bop"
        else:
            kind = "other"
        races.append({
            "race": _find(r'class="daily-letter">([A-Z])<', card),
            "week": "next" if nxt else "this",
            "start": _find(r'href="/daily/week/(\d{4}-\d{2}-\d{2})/"', card) or None,
            "track": html.unescape(_find(r'<h2 title="([^"]+)"', card)),
            "course_id": _find(r"/images/course/(\d+)\.png", card),
            "category": html.unescape(category),
            "kind": kind,
            "car": html.unescape(_find(r'data-car-name="([^"]+)"', card)) if kind == "one-make" else None,
            "tyres": TYRE_RE.findall(card),
            "fuel": _find(r"<span>Fuel</span><strong>([^<]+)<", card),
            "tyre_wear": _find(r"<span>Tyres</span><strong>([^<]+)<", card),
            "bop": bop,
        })
    return races


def _multiplier(text: str) -> float:
    m = re.search(r"[\d.]+", text or "")
    return float(m.group()) if m else 1.0


def live_rankings(page: str, ranking=fetch_ranking, log=print, class_of=None) -> dict[str, tuple[list[dict], dict]]:
    """Race letter -> (top laps, car names) of this week's running BoP races; a failed board is just skipped."""
    out = {}
    for ev in parse_week_page(page, class_of):
        if ev["final"]:
            continue
        try:
            out[ev["race"]] = ranking(ev["url"], ev["board"], LIVE_DEPTH)
        except Exception as e:  # noqa: BLE001 — the race falls back to the history
            log(f"week: no live data for race {ev['race']} ({e})")
    return out


def gap_seconds(gap_pct: float, lap_ms: float | None) -> dict:
    """{"gap_s": seconds per lap}, or {} when the pace it was measured against is unknown."""
    return {"gap_s": round(gap_pct / 100 * lap_ms / 1000, 2) + 0.0} if lap_ms else {}  # + 0.0: no "-0.0" in the JSON


def _live_cars(rows: list[dict], names: dict, cars: list[dict]) -> tuple[list[tuple[str, dict]], list[tuple[str, dict]]]:
    """(car id, evidence) mapped onto our cars: this week's pace order, and the cars with too few laps for a pace (most laps first)."""
    matcher, seen, ref = CarMatcher(cars), set(), reference_ms(rows)
    counts = Counter(r["ranking_stats"]["car_code"] for r in rows)

    def mapped(found) -> list[tuple[str, dict]]:
        out = []
        for name, laps, gap in found:
            car = matcher.match(name)
            if car and car["id"] not in seen:
                seen.add(car["id"])
                out.append((car["id"], {"source": "live", "laps": laps, "share": round(laps / len(rows) * 100), **gap}))
        return out

    paced = mapped((c["name"], c["laps"], gap_seconds(c["gap_pct"], ref)) for c in aggregate(rows, names))
    return paced, mapped((names.get(f"#CAR{code}", str(code)), n, {}) for code, n in counts.most_common() if n < MIN_LAPS)


def _board(rows: list[dict], names: dict, cars: list[dict]) -> list[dict]:
    """Every car on this week's board with its share, however few its laps; id None when we do not know it (meta.py)."""
    matcher, laps = CarMatcher(cars), Counter(names.get(f"#CAR{c}", str(c)) for c in (r["ranking_stats"]["car_code"] for r in rows))
    out = []
    for name, n in laps.most_common():
        car = matcher.match(name)
        out.append({"id": car["id"] if car else None, "name": car["name"] if car else name, "share": round(n / len(rows) * 100)})
    return out


def _pick(info: dict, cid: str, tier: str | None, evidence: dict, race: dict) -> dict:
    brief = info.get("brief") or {}
    drivetrain = {"drivetrain": info["drivetrain"]} if info.get("drivetrain") else {}
    return {"id": cid, "name": info.get("name", cid), "tier": tier, **evidence, **drivetrain,
            "why": {"strengths": [s for s in brief.get("strengths", []) if s in SET_STRENGTHS[race["track_set"]]],
                    "saves_tyres": _multiplier(race["tyre_wear"]) >= 4 and brief.get("tyre_wear") == "low"}}


def history_picks(combo: dict | None, group: str | None, race: dict, infos: dict) -> list[dict]:
    """Every car of a class on this race's track, best first, from our per-track rating."""
    rated = (combo or {}).get("groups", {}).get(group) or {"cars": []}
    return [_pick(infos.get((group, c["id"]), {}), c["id"], c["tier"],
                  {"source": "real", "laps": lb["laps"], **gap_seconds(lb["gap_pct"], rated.get("lap_ms"))} if (lb := c.get("lb"))
                  else {"source": "estimate", "laps": None}, race) for c in rated["cars"]]


def class_ranking_picks(group: str, race: dict, infos: dict) -> list[dict]:
    """For a track we have never seen this class on: its ranking on that type of track, always marked as an estimate."""
    ranked = [(c["sets"][race["track_set"]]["rank"], cid, c) for (g, cid), c in infos.items() if g == group and c.get("sets")]
    return [_pick(c, cid, None, {"source": "estimate", "laps": None}, race) for _, cid, c in sorted(ranked, key=lambda x: x[0])]


def alternatives(cars: list[dict], rare: list[dict], history: list[dict]) -> list[dict]:
    """What else to drive when the race shows fewer than TOP_N cars: first the rare cars on this week's board, then the
    track's history, where the best car of each drivetrain not shown yet goes before the next best."""
    room = TOP_N - len(cars)
    out = rare[:room] if room > 0 else []
    shown, drivetrains = {c["id"] for c in cars + out}, {c.get("drivetrain") for c in cars + out} | {None}
    varied, rest = [], []
    for c in history:
        if c["id"] in shown:
            continue
        (rest if c.get("drivetrain") in drivetrains else varied).append(c)
        drivetrains.add(c.get("drivetrain"))
    return (out + varied + rest)[:max(room, 0)]


def class_picks(combo: dict | None, race: dict, infos: dict) -> dict[str, list[dict]]:
    """The preview names the track but not the class: the best cars there for each class it can be."""
    picks = {g: history_picks(combo, g, race, infos)[:PREVIEW_N] for g in PREVIEW_CLASSES}
    return {g: p for g, p in picks.items() if p}


def split_weeks(races: list[dict]) -> list[dict]:
    """The preview lists more than one week: the earliest start is "next", the one after it "after"; later ones can still change."""
    starts = sorted({r["start"] for r in races if r.get("start")})
    weeks = [{"label": "next", **({"start": starts[0]} if starts else {}),
              "races": [r for r in races if not r.get("start") or r["start"] == starts[0]]}]
    if len(starts) > 1:
        weeks.append({"label": "after", "start": starts[1], "races": [r for r in races if r.get("start") == starts[1]]})
    return weeks


def car_infos(index: dict) -> dict:
    return {(g["id"], c["id"]): c for g in index["groups"] for c in g["cars"]}


def build_week(schedule: list[dict], tracks: list[dict], index: dict, generated: str, live: dict | None = None) -> dict:
    """live: race letter -> (top laps, car names) of this week's running boards (see live_rankings)."""
    combos = {t["id"]: t for t in tracks}
    infos = car_infos(index)
    weeks = {"this": [], "next": []}
    for r in schedule:
        group = GROUPS.get(r["category"]) if r["kind"] == "bop" else None
        combo = combos.get(track_id(r["track"]))
        race = {k: v for k, v in r.items() if k not in ("bop", "week")}
        race["group"] = group
        race["track_set"] = combo["set"] if combo else track_set(r["track"])
        race["track_id"] = combo["id"] if combo else None  # links the guide to the track page
        race["cars"] = []
        weeks[r["week"]].append(race)
        if r["kind"] == "tbd" and (by_class := class_picks(combo, race, infos)):
            race["by_class"] = by_class
        if not group:
            continue
        history, rare = history_picks(combo, group, race, infos), []
        lap_ms = ((combo or {}).get("groups", {}).get(group) or {}).get("lap_ms")
        rows, names = (live or {}).get(r["race"], ([], {})) if r["week"] == "this" else ([], {})
        if len(rows) >= LIVE_MIN_LAPS:
            tiers = {c["id"]: c["tier"] for c in history}
            group_cars = next((g["cars"] for g in index["groups"] if g["id"] == group), [])
            paced, rare = ([_pick(infos.get((group, cid), {}), cid, tiers.get(cid), ev, race) for cid, ev in found]
                           for found in _live_cars(rows, names, group_cars))
            race["cars"] = paced[:TOP_N]
            race["board"] = _board(rows, names, group_cars)
            race["balance"] = effective_cars(list(Counter(r["ranking_stats"]["car_code"] for r in rows).values()))
            lap_ms = round(reference_ms(rows))
        else:
            race["cars"] = history[:TOP_N]
        if lap_ms:
            race["lap_ms"] = lap_ms
        if others := alternatives(race["cars"], rare, history or class_ranking_picks(group, race, infos)) if race["cars"] else []:
            race["alternatives"] = others
    return {"generated": generated, "weeks": [{"label": "this", "races": weeks["this"]}, *split_weeks(weeks["next"])]}


def update_week(out: Path, fetch=_get, log=print, ranking=fetch_ranking, class_of=gtstats_class) -> bool:
    """Refresh out/week.json; on any failure keep the previous file."""
    try:
        page = fetch(f"{BASE}/daily/")
        schedule = parse_schedule(page, class_of)
        if not schedule:
            raise ValueError("no race cards found (page layout changed?)")
        if not any(r["week"] == "this" for r in schedule):  # an empty guide once went live for 10 days unnoticed
            raise ValueError("no running race cards found (page layout changed?)")
        for r in schedule:  # a partial markup change must not publish wrong guidance
            if not r["race"] or not r["track"] or (r["week"] == "this" and not r["category"]):
                raise ValueError(f"incomplete race card {r['race'] or '?'} (page layout changed?)")
        tracks = json.loads((out / "tracks.json").read_text(encoding="utf-8"))
        index = json.loads((out / "index.json").read_text(encoding="utf-8"))
        live = live_rankings(page, ranking, log, class_of)
        if not live and any(r["week"] == "this" and r["kind"] == "bop" for r in schedule):
            # the guide then falls back to older races without saying so: Dec 2026 it did for two weeks unnoticed
            log("warning: week: no live leaderboard read for this week's BoP races (page layout changed?)")
        week = build_week(schedule, tracks, index, date.today().isoformat(), live)
    except Exception as e:  # noqa: BLE001 — network, markup or data problems must not break the weekly job
        log(f"week: kept previous week.json ({e})")
        return False
    (out / "week.json").write_text(json.dumps(week, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"week: {sum(len(w['races']) for w in week['weeks'])} races")
    return True

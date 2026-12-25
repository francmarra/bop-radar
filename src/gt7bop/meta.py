"""Meta history and nerf watch: who set the top-100 Daily Race laps (spec 2026-12-25, `meta.json`).

A share is always a car's part of every top-100 lap recorded in a set of races. A leaderboard car we cannot match to one of ours
(new this week, or renamed) keeps its leaderboard name and has no id: leaving it out would crown the wrong leader."""

from collections import Counter
from datetime import date, timedelta
from itertools import pairwise

from gt7bop.build import version_key
from gt7bop.tracks import CarMatcher

GROUPS = ("gr3", "gr4")  # the classes with a race almost every week
TOP_N = 5
THRESHOLD = 10  # % of the top-100 laps
MIN_RACES = 2  # a single race says more about its track than about the class
UNKNOWN = "?"  # key prefix of a car we cannot match


def build(index: dict, events: list[dict], week: dict | None, updates: dict[str, dict], today: date | None = None) -> dict | None:
    """meta.json, or None while there is nothing to say."""
    today = today or date.today()
    classes = [g for g in index["groups"] if g["id"] in GROUPS]
    groups = {}
    for g in classes:
        races = [e for e in events if e["group"] == g["id"]]
        if races:
            groups[g["id"]] = _history(g, races, index["updates"], today)
    if not groups:
        return None
    return {"generated": today.isoformat(), "groups": groups, "nerf": _nerf(index, classes, events, week, updates)}


def unmatched(doc: dict) -> list[str]:
    """Cars that matter now and that we cannot name: over the threshold in a class's newest month or since the newest BoP."""
    now = [g["months"][0]["cars"] for g in doc["groups"].values()]
    now += [g["cars"] for g in doc["nerf"].get("watch", {}).get("groups", {}).values()]
    return sorted({c["name"] for cars in now for c in cars if c["id"] is None and c["share"] >= THRESHOLD})


def _laps(cars: list[dict], races: list[dict]) -> tuple[Counter, int]:
    """Top-100 laps per car id (or UNKNOWN + leaderboard name), and all of them."""
    matcher, laps, total = CarMatcher(cars), Counter(), 0
    for e in races:
        for row in e["cars"]:
            total += row["top100"]
            car = matcher.match(row["name"])
            laps[car["id"] if car else UNKNOWN + row["name"]] += row["top100"]
    return laps, total


def _shares(cars: list[dict], laps: Counter, total: int) -> list[dict]:
    names = {c["id"]: c["name"] for c in cars}
    named = [(n, names.get(key, key.removeprefix(UNKNOWN)), key) for key, n in laps.items()]
    return [{"id": key if key in names else None, "name": name, "share": round(100 * n / total)}
            for n, name, key in sorted(named, key=lambda x: (-x[0], x[1]))]


def _history(group: dict, races: list[dict], updates: list[dict], today: date) -> dict:
    months, leaders = [], set()
    for month in sorted({e["date"][:7] for e in races}, reverse=True):
        run = [e for e in races if e["date"].startswith(month)]
        cars = [c for c in _shares(group["cars"], *_laps(group["cars"], run))[:TOP_N] if c["share"]]
        leaders |= {c["id"] or c["name"] for c in cars if c["share"] == cars[0]["share"]}  # a tie is a tie: both led
        bop = [u["version"] for u in updates if group["id"] in u["counts"] and u["date"].startswith(month)]
        months.append({"month": month, "races": len(run), "partial": _running(month, today),
                       "bop": sorted(bop, key=version_key), "cars": cars})
    return {"races": len(races), "since": min(e["date"] for e in races), "leaders": len(leaders), "months": months}


def _running(month: str, today: date) -> bool:
    """Races count in the month they start, so a month is only over with the race week of its last day."""
    last = (date.fromisoformat(month + "-01") + timedelta(days=31)).replace(day=1) - timedelta(days=1)
    return today < last + timedelta(days=7 - last.weekday())


def _nerf(index: dict, classes: list[dict], events: list[dict], week: dict | None, updates: dict[str, dict]) -> dict:
    """How often the cars that ruled a class were made slower by the next BoP, and the cars that rule it now."""
    out = {"threshold": THRESHOLD, "updates": 0, "cases": 0, "slower": 0, "all_cases": 0, "all_slower": 0}
    added = {c["id"]: n["date"] for n in index.get("new_cars", []) for cars in n["groups"].values() for c in cars}
    order = sorted(index["updates"], key=lambda u: version_key(u["version"]))
    for before, u in pairwise(order):
        measured = False
        for g in classes:
            races = [e for e in events if e["group"] == g["id"] and before["date"] <= e["date"] < u["date"]]
            if len(races) < MIN_RACES:
                continue
            measured = True
            cars = [c for c in g["cars"] if added.get(c["id"], "") < u["date"]]  # not the ones that came with it or later
            laps, total = _laps(cars, races)
            slower = {c["id"] for c in updates[u["version"]]["groups"].get(g["id"], []) if c["verdict"] == "nerf"}
            top = [i for i in _top(laps, total) if not i.startswith(UNKNOWN)]  # no verdict without a match
            out["cases"] += len(top)
            out["slower"] += len(slower & set(top))
            out["all_cases"] += len(cars)
            out["all_slower"] += len(slower & {c["id"] for c in cars})
        out["updates"] += measured
    if order:
        out["watch"] = _watch(order[-1], classes, events, week)
    return out


def _top(laps: Counter, total: int) -> list[str]:
    return [i for i, n in laps.items() if 100 * n >= THRESHOLD * total]


def _watch(update: dict, classes: list[dict], events: list[dict], week: dict | None) -> dict:
    """The same share since the newest BoP: finished races plus this week's boards (`board`: every car on it; its share is out of 100 laps)."""
    stored = {(e["date"], e["race"]) for e in events}  # a race stays in week.json for a while after it is stored
    live = [r for w in (week or {}).get("weeks", []) if w["label"] == "this" for r in w["races"]
            if (r.get("start") or "") >= update["date"] and (r["start"], r["race"]) not in stored
            and any(c.get("source") == "live" for c in r["cars"])]
    groups = {}
    for g in classes:
        races = [e for e in events if e["group"] == g["id"] and e["date"] >= update["date"]]
        running = [r for r in live if r.get("group") == g["id"]]
        if len(races) + len(running) < MIN_RACES:
            continue
        laps, total = _laps(g["cars"], races)
        for r in running:
            total += 100
            board = r.get("board") or [c for c in r["cars"] + r.get("alternatives", []) if c.get("source") == "live"]
            laps.update({c["id"] or UNKNOWN + c["name"]: c["share"] for c in board if c.get("share")})
        top = set(_top(laps, total))
        groups[g["id"]] = {"races": len(races) + len(running),
                           "cars": _shares(g["cars"], Counter({i: n for i, n in laps.items() if i in top}), total)}
    return {"since": update["version"], "date": update["date"], "groups": groups}

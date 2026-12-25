"""World Series by brand: every brand's best Gr.3 car on each Manufacturers Cup track (spec 2026-12-25, `series.json`).

The calendar and the brand list are kept by hand in data/series.toml; everything else comes from tracks.json, so the
positions here always agree with the order on the track pages."""

import tomllib
from pathlib import Path

from gt7bop.tracks import track_id

GROUP = "gr3"  # every Manufacturers Cup qualifier so far


def _best_by_brand(cars: list[dict], brand: dict[str, str]) -> dict[str, dict]:
    """brand -> its best-rated car, best brand first. The sort is stable: equal scores keep the track page's order."""
    best: dict[str, dict] = {}
    for c in sorted(cars, key=lambda c: -c["score"]):
        if c["id"] in brand:
            best.setdefault(brand[c["id"]], c)
    return best


def build(index: dict, tracks: list[dict], calendar: Path) -> dict | None:
    """series.json, or None without a calendar. A mistake in the calendar is a ValueError that names it."""
    if not calendar.exists():
        return None
    cal = tomllib.loads(calendar.read_text(encoding="utf-8"))
    if not cal.get("rounds") or not cal.get("makers"):
        raise ValueError(f"{calendar.name}: no [[rounds]] or no `makers`")
    alias, listed = cal.get("aliases", {}), cal["makers"]
    cars = {c["id"]: c for g in index["groups"] if g["id"] == GROUP for c in g["cars"]}
    brand = {i: alias.get(c["maker"], c["maker"]) for i, c in cars.items()}
    in_cup = {i: b for i, b in brand.items() if b in listed}
    by_id = {t["id"]: t for t in tracks}

    rounds, results = [], {m: [] for m in listed}
    for n, r in enumerate(cal["rounds"], 1):
        tr = by_id.get(track_id(r["track"]))
        if not tr or GROUP not in tr["groups"]:
            raise ValueError(f"{calendar.name}: round {n}: no Gr.3 data for the track {r['track']!r} (check its name in tracks.json)")
        here = tr["groups"][GROUP]
        best = _best_by_brand(here["cars"], in_cup)
        if missing := [m for m in listed if m not in best]:
            raise ValueError(f"{calendar.name}: no Gr.3 car at {r['track']} for {', '.join(missing)} (check `makers` and [aliases])")
        rounds.append({"n": n, "date": str(r["date"]), "track": tr["name"], "track_id": tr["id"], "set": tr["set"],
                       "races": len(here["events"]), **({"short": r["short"]} if r.get("short") else {})})
        for pos, (maker, c) in enumerate(best.items(), 1):
            lb = c["lb"]
            results[maker].append({"id": c["id"], "name": cars[c["id"]]["name"], "pos": pos, "tier": c["tier"], "real": bool(lb),
                                   # every lap there is from before the car's last BoP change on that track type
                                   **({"old_bop": True} if lb and not lb.get("fresh", True) else {})})

    best_of = min(cal.get("best_of", len(rounds)), len(rounds))
    makers = []
    for maker, res in results.items():
        best = sorted(r["pos"] for r in res)[:best_of]
        makers.append({"maker": maker, "pos": 0, "avg": round(sum(best) / best_of, 1), "rounds": res})
    makers.sort(key=lambda m: (m["avg"], sum(r["pos"] for r in m["rounds"]), m["maker"]))
    for pos, m in enumerate(makers, 1):
        m["pos"] = pos
    left_out: dict[str, list[dict]] = {}
    for i, b in brand.items():
        if b not in listed:
            left_out.setdefault(b, []).append({"id": i, "name": cars[i]["name"]})
    return {"generated": index["generated"], "season": cal["season"], "rounds": rounds, "best_of": best_of, "makers": makers,
            "left_out": [{"maker": b, "cars": cs} for b, cs in sorted(left_out.items())], "sources": cal.get("sources", {}),
            **({"checked": str(cal["checked"])} if cal.get("checked") else {})}

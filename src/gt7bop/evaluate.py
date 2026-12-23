"""Backtest: how well does each ranking predict the finishing order of a Daily Race it has not seen?

Time-respecting: every event is predicted only from events that happened before it."""

from datetime import date
from statistics import mean

from gt7bop.ranking import rank_by_pace
from gt7bop.tracks import CarMatcher, rate_combos, track_set


def _ranks(xs: list[float]) -> list[float]:
    order = sorted(range(len(xs)), key=lambda i: xs[i])
    ranks = [0.0] * len(xs)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and xs[order[j + 1]] == xs[order[i]]:
            j += 1
        for k in range(i, j + 1):
            ranks[order[k]] = (i + j) / 2 + 1  # ties share their average rank
        i = j + 1
    return ranks


def spearman(xs: list[float], ys: list[float]) -> float:
    rx, ry = _ranks(xs), _ranks(ys)
    mx, my = mean(rx), mean(ry)
    num = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    den = (sum((a - mx) ** 2 for a in rx) * sum((b - my) ** 2 for b in ry)) ** 0.5
    return num / den if den else 0.0


def _as_of(groups: dict, day: str) -> dict:
    """Hide BoP changes released after `day`, so freshness is judged with what was known then.
    (fit and PP ranks are still today's: a documented limitation.)"""
    out = {}
    for gid, g in groups.items():
        released = {v for v, d in g["versions"] if d <= day}
        out[gid] = {**g, "cars": [{**c, "changed_versions": {s: [v for v in vs if v in released] for s, vs in c["changed_versions"].items()}}
                                   for c in g["cars"]]}
    return out


def _top5_share(rows: list[tuple[dict, dict]], rank: dict[str, int]) -> float:
    """Share of the event's top-100 laps set by the five cars ranked highest beforehand."""
    best = set(sorted(rank, key=rank.get)[:5])
    return sum(r["top100"] for c, r in rows if c["id"] in best) / sum(r["top100"] for _, r in rows)


def evaluate(events: list[dict], groups: dict, min_cars: int = 8) -> dict:
    """groups: the rate_combos input, each car also carrying "pp_rank": {set: rank}.

    rho needs min_cars cars to order; the top-5 share uses every event, as it also punishes ranking absent cars high."""
    rho_pace, rho_pp, top_pace, top_pp = [], [], [], []
    for e in sorted(events, key=lambda e: e["date"]):
        g = groups.get(e["group"])
        if not g or e["group"] not in ("gr3", "gr4"):  # the classes Daily Races actually use
            continue
        matcher = CarMatcher(g["cars"])
        seen, rows = set(), []
        for row in e["cars"]:
            car = matcher.match(row["name"])
            if car and car["id"] not in seen:
                seen.add(car["id"])
                rows.append((car, row))
        if not rows:
            continue
        past = [p for p in events if p["date"] < e["date"]]
        at = _as_of(groups, e["date"])
        ranking = rank_by_pace(rate_combos(past, at, today=date.fromisoformat(e["date"])), at)[e["group"]]
        s = track_set(e["track"])
        pace, pp = {cid: r[s]["rank"] for cid, r in ranking.items()}, {c["id"]: c["pp_rank"][s] for c in g["cars"]}
        if any(row["top100"] for _, row in rows):
            top_pace.append(_top5_share(rows, pace))
            top_pp.append(_top5_share(rows, pp))
        if len(rows) >= min_cars:
            actual = [row["gap_pct"] for _, row in rows]
            rho_pace.append(spearman([pace[c["id"]] for c, _ in rows], actual))
            rho_pp.append(spearman([pp[c["id"]] for c, _ in rows], actual))
    wins = sum(a > b for a, b in zip(rho_pace, rho_pp))
    return {"events": len(rho_pace), "rho_pace": round(mean(rho_pace), 3) if rho_pace else 0.0,
            "rho_pp": round(mean(rho_pp), 3) if rho_pp else 0.0,
            "pace_wins": round(wins / len(rho_pace), 3) if rho_pace else 0.0, "top5_events": len(top_pace),
            "top5_pace": round(mean(top_pace), 3) if top_pace else 0.0, "top5_pp": round(mean(top_pp), 3) if top_pp else 0.0}

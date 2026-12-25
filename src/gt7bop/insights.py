"""Pages derived from data we already have (no network): meta.json and series.json.

They are extras: a problem here keeps the previous file and prints a warning, it never stops the daily update."""

import json
from pathlib import Path

from gt7bop import meta, series
from gt7bop.tracks import load_events


def _load(path: Path):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def update(root: Path, log=print) -> list[str]:
    """Write site/data/meta.json and series.json; returns the names written."""
    data = root / "site" / "data"
    index, tracks, week = (_load(data / f) for f in ("index.json", "tracks.json", "week.json"))
    jobs = {
        "meta.json": lambda: meta.build(index, load_events(root / "data" / "leaderboards"), week,
                                        {p.stem: _load(p) for p in sorted((data / "updates").glob("*.json"))}),
        "series.json": lambda: series.build(index, tracks, root / "data" / "series.toml"),
    }
    written = []
    for name, job in jobs.items():
        try:
            doc = job()
        except Exception as e:  # noqa: BLE001 — an extra page must not break the daily job
            log(f"warning: insights: kept previous {name} ({e.__class__.__name__}: {e})")
            continue
        if name == "meta.json" and doc:
            for car in meta.unmatched(doc):
                log(f'warning: insights: "{car}" is on the leaderboards but matches none of our cars yet')
        if doc is not None:
            (data / name).write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            written.append(name)
    log(f"insights: {', '.join(written) or 'nothing written'}")
    return written

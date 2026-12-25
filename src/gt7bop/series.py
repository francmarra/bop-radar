"""World Series by brand: every brand's best Gr.3 car on each Manufacturers Cup track (spec 2026-12-25, `series.json`)."""

from pathlib import Path


def build(index: dict, tracks: list[dict], calendar: Path) -> dict | None:
    """series.json, or None without a calendar."""
    return None

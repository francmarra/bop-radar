"""Download GT ENG!NE group pages (specs + archives) into a local cache."""

import time
import urllib.request
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError

from gt7bop.parse import archive_links

BASE = "https://gt-engine.com/gt7/cars"
GROUPS = ("gr1", "gr2", "gr3", "gr4")
USER_AGENT = "bop-radar/0.1 (+https://github.com/francmarra/bop-radar)"
DELAY_S = 1.5
RETRY_S = (10, 30)  # waits before the second and the third attempt


def _get(url: str, log=print) -> str:
    """The page, trying again when the site does not answer or fails (5xx). A 4xx answer will not change: it fails at once."""
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for wait in (*RETRY_S, None):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return resp.read().decode("utf-8", errors="replace")
        except (OSError, HTTPException) as err:  # URLError and timeouts are OSErrors
            if wait is None or (isinstance(err, HTTPError) and err.code < 500):
                raise
            log(f"no page ({err}), trying again in {wait} s: {url}")
            time.sleep(wait)


def fetch_group(group: str, cache: Path, refresh: bool = False, log=print) -> list[Path]:
    """Return cached page paths for a group; old numbered archives are only fetched once."""
    cache.mkdir(parents=True, exist_ok=True)
    pages = [f"{group}-01-specs.html", f"{group}-02-archives.html"]
    paths: list[Path] = []
    i = 0
    while i < len(pages):
        name = pages[i]
        path = cache / name
        live = name in (f"{group}-01-specs.html", f"{group}-02-archives.html")
        if not path.exists() or (refresh and live):
            log(f"fetch {name}")
            path.write_text(_get(f"{BASE}/{group}/{name}", log), encoding="utf-8")
            time.sleep(DELAY_S)
        paths.append(path)
        if name.endswith("-02-archives.html"):
            pages += [p for p in archive_links(path.read_text(encoding="utf-8")) if p not in pages]
        i += 1
    return paths

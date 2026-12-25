"""Build `dist/`: the static site plus one pre-rendered page per URL, a sitemap and share images.

Search engines and link previews get a real URL, title, description and readable content for every car,
update and the weekly guide; the SPA takes over on boot and renders the same page in the visitor's language."""

import hashlib
import json
import re
import shutil
from calendar import month_name
from datetime import UTC, date, datetime, time
from email.utils import format_datetime
from html import escape
from pathlib import Path
from urllib.parse import urlparse

from gt7bop.build import version_key

SITE_URL = "https://francmarra.github.io/bop-radar/"
NAME = "GT7 BoP Radar"
SET_NAMES = {"h": "fast", "m": "medium", "l": "slow"}
VERDICT = {"buff": "Faster", "nerf": "Slower", "mixed": "Mixed"}
HOME_DESC = ("Gran Turismo 7 Balance of Performance history, per-car context and the best Gr.1–Gr.4 cars, "
             "ranked by real Daily Race pace.")


def e(text) -> str:
    return escape(str(text if text is not None else ""), quote=True)


def _delta(d: dict) -> str:
    bits = [f"{d['power_ps']:+g} PS" if d.get("power_ps") else "", f"{d['weight_kg']:+g} kg" if d.get("weight_kg") else ""]
    return ", ".join(b for b in bits if b)


def _counts_sentence(counts: dict) -> str:
    parts = [f"{counts[k]} {w}" for k, w in (("buff", "faster"), ("nerf", "slower"), ("mixed", "mixed")) if counts.get(k)]
    return ", ".join(parts) or "no changes"


def _new_cars(groups: dict, labels: dict) -> str:
    return "; ".join(f"new in {e(labels.get(g, g))}: " + ", ".join(f'<a href="car/{e(c["id"])}/">{e(c["name"])}</a>' for c in cars)
                     for g, cars in groups.items())


def _update_items(index: dict, labels: dict) -> str:
    """Every version that changed the BoP or brought new cars; only the first kind has a page of its own."""
    new = {n["version"]: n for n in index.get("new_cars", [])}
    done = {u["version"]: u for u in index["updates"]}
    items = ""
    for v in sorted(new.keys() | done.keys(), key=version_key, reverse=True):
        u, name = done.get(v), f"Version {e(v)}"
        bits = [e(f"{labels.get(g, g)} {_counts_sentence(c)}") for g, c in u["counts"].items()] if u else []
        if v in new:
            bits.append(_new_cars(new[v]["groups"], labels))
        link = f'<a href="update/{e(v)}/">{name}</a>' if u else name
        items += f"<li>{link} ({e((u or new[v])['date'])}): {'; '.join(bits)}</li>"
    return items


def _jsonld(obj: dict) -> str:
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace("<", "\\u003c") + "</script>"


def _crumbs(site_url: str, items: list[tuple[str, str]]) -> str:
    return _jsonld({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": name, "item": site_url + path} for i, (name, path) in enumerate(items, 1)]})


HEAD_DROP = re.compile(r'\s*<(?:meta (?:name="description"|property="og:[^"]+"|name="twitter:[^"]+")|link rel="canonical")[^>]*>')
REL_ATTR = re.compile(r'\b(href|src)="(?!https?:|#|/|data:|mailto:)([^"]*)"')


def page_html(shell: str, prefix: str, meta: dict, body: str) -> str:
    """prefix: how to reach the site root from this page ("", "../", "../../" or an absolute "/bop-radar/")."""
    html = HEAD_DROP.sub("", shell)
    html = REL_ATTR.sub(lambda m: f'{m[1]}="{(prefix + ("" if m[2] in ("./", ".") else m[2])) or "./"}"', html)
    head = [f'<meta name="description" content="{e(meta["description"])}">']
    if meta.get("noindex"):
        head.append('<meta name="robots" content="noindex">')
    else:
        head += [f'<link rel="canonical" href="{e(meta["url"])}">', '<meta property="og:type" content="website">',
                 f'<meta property="og:site_name" content="{NAME}">', f'<meta property="og:title" content="{e(meta["title"])}">',
                 f'<meta property="og:description" content="{e(meta["description"])}">', f'<meta property="og:url" content="{e(meta["url"])}">',
                 f'<meta property="og:image" content="{e(meta["image"])}">', '<meta property="og:image:width" content="1200">',
                 '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">']
    head += meta.get("jsonld", [])
    html = re.sub(r"<title>.*?</title>", lambda _: f"<title>{e(meta['title'])}</title>", html, count=1)
    html = html.replace("</head>", "  " + "\n  ".join(head) + "\n</head>", 1)
    return re.sub(r'(<main id="app"[^>]*>).*?(</main>)', lambda m: m[1] + '<div class="pre">' + body + "</div>" + m[2], html, count=1, flags=re.DOTALL)


def _hash(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:10]


def versioned_shell(shell: str, site: Path, root: str) -> str:
    """Cache-bust assets by content: GitHub Pages caches files for 10 minutes, and a visitor who mixes cached and
    freshly deployed modules gets a broken site. The import map pins every module, including those reached through
    relative imports, to its hash; the entry script and the stylesheet carry the hash in their own URL."""
    modules = sorted(f.relative_to(site).as_posix() for f in (site / "js").rglob("*.js"))
    imports = {root + m: f"{root}{m}?v={_hash(site / m)}" for m in modules}
    shell = re.sub(r'\b(href|src)="([\w/.-]+\.(?:css|js))"',
                   lambda m: f'{m[1]}="{m[2]}?v={_hash(site / m[2])}"' if (site / m[2]).is_file() else m[0], shell)
    return shell.replace("</head>", f'  <script type="importmap">{json.dumps({"imports": imports})}</script>\n</head>', 1)


def _load(path: Path):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def build_pages(site: Path, site_url: str, image, pics: dict[str, list[int]] | None = None) -> list[dict]:
    """Each page: {path, title, description, body (html, links relative to the site root), jsonld, lastmod}."""
    data = site / "data"
    index = _load(data / "index.json")
    labels = {g["id"]: g["label"] for g in index["groups"]}
    gen = index["generated"]
    latest = index["updates"][0] if index["updates"] else None
    pages = []

    top = "".join(
        f'<h3>{e(g["label"])}</h3><ol>' + "".join(f'<li><a href="car/{e(c["id"])}/">{e(c["name"])}</a> ({e(c["maker"])})</li>'
                                                for c in sorted(g["cars"], key=lambda c: c["sets"]["m"]["rank"])[:10]) + "</ol>"
        for g in index["groups"])
    latest_html = ""
    if latest:
        latest_html = (f'<h2>Latest BoP: version {e(latest["version"])} ({e(latest["date"])})</h2><ul>'
                       + "".join(f"<li>{e(labels.get(g, g))}: {e(_counts_sentence(c))}</li>" for g, c in latest["counts"].items())
                       + f'</ul><p><a href="update/{e(latest["version"])}/">See all changes</a></p>')
    leaders = "".join(f'<li>{e(g["label"])}: <a href="car/{e(c["id"])}/">{e(c["name"])}</a></li>'
                      for g in index["groups"] if g["cars"] for c in [min(g["cars"], key=lambda c: c["sets"]["m"]["rank"])])
    pages.append({"path": "", "title": f"{NAME} — best Gr.1–4 cars and every BoP change", "description": HOME_DESC,
                  "body": f"<h1>How did BoP change your car?</h1><p>BoP (Balance of Performance) is the power and weight adjustment "
                          f"Polyphony makes to keep race cars even.</p><h2>No. 1 in each class</h2><ul>{leaders}</ul>"
                          f'<p><a href="ranking/">Cars by class</a> · <a href="week/">Daily Races this week</a> · '
                          f'<a href="tracks/">Tracks</a> · <a href="updates/">BoP updates</a> · <a href="help/">Help</a></p>{latest_html}',
                  "jsonld": [_jsonld({"@context": "https://schema.org", "@type": "WebSite", "name": NAME, "url": site_url})],
                  "lastmod": gen, "image": image("default")})
    pages.append({"path": "ranking/", "title": f"Best GT7 Gr.1–4 cars by class — {NAME}",
                  "description": "The best Gran Turismo 7 Gr.1–Gr.4 cars under the current BoP, ranked by real Daily Race pace on fast, medium and slow tracks.",
                  "body": f"<h1>Cars by class</h1><h2>Medium-speed tracks</h2>{top}", "jsonld": [], "lastmod": gen, "image": image("default")})

    pages.append({"path": "updates/", "title": f"Every GT7 BoP update — {NAME}",
                  "description": "Every Gran Turismo 7 Balance of Performance update since 1.15 for Gr.1–Gr.4 cars, explained.",
                  "body": '<h1>BoP updates</h1><p><a href="updates.xml">Subscribe (RSS)</a>'
                          + (' · <a href="meta/#nerf">Nerf risk now</a>' if (data / "meta.json").exists() else "")
                          + f"</p><ul>{_update_items(index, labels)}</ul>",
                  "jsonld": [], "lastmod": latest["date"] if latest else gen,
                  "image": image("default")})

    new_cars = {n["version"]: n["groups"] for n in index.get("new_cars", [])}
    for u in index["updates"]:
        detail = _load(data / "updates" / f"{u['version']}.json") or {"groups": {}}
        body = f'<h1>BoP update {e(u["version"])}</h1><p>Released {e(u["date"])}.</p>'
        if u["version"] in new_cars:
            body += "<h2>New cars</h2><ul>" + "".join(f'<li><a href="car/{e(c["id"])}/">{e(c["name"])}</a> ({e(labels.get(g, g))})</li>'
                                                      for g, cars in new_cars[u["version"]].items() for c in cars) + "</ul>"
        for g, cars in detail["groups"].items():
            body += f"<h2>{e(labels.get(g, g))}</h2><ul>" + "".join(
                f'<li><a href="car/{e(c["id"])}/">{e(c["name"])}</a>: {e(VERDICT.get(c["verdict"], c["verdict"]))}'
                + (f" ({e(_delta(c.get('delta', {})))})" if _delta(c.get("delta", {})) else "") + "</li>" for c in cars) + "</ul>"
        summary = "; ".join(f"{labels.get(g, g)}: {_counts_sentence(c)}" for g, c in u["counts"].items())
        path = f"update/{u['version']}/"
        pages.append({"path": path, "title": f"GT7 BoP update {u['version']} — what changed — {NAME}",
                      "description": f"Gran Turismo 7 BoP update {u['version']} ({u['date']}): {summary}.", "body": body,
                      "jsonld": [_crumbs(site_url, [("BoP updates", "updates/"), (f"Version {u['version']}", path)])],
                      "lastmod": u["date"], "image": image(f"update-{u['version']}")})

    for g in index["groups"]:
        for meta in g["cars"]:
            car = _load(data / "cars" / f"{meta['id']}.json")
            if not car:
                continue
            hist = car["history"]
            now = car.get("now") or {}
            best = meta.get("best_set", "m")
            n = len(g["cars"])
            standing = ""
            if best in now:
                b = now[best]
                old = f", {b['old_bop']} with an older BoP" if b.get("old_bop") else ""
                src = f"real Daily Race pace on {b.get('tracks', 0)} tracks{old}" if b.get("source") == "real" else "estimate"
                standing = (f"<p>Level {e(b['tier'])}: #{e(b['rank'])} of {n} in {e(g['label'])} on {SET_NAMES[best]} tracks ({e(src)}).</p>")
            changes = [h for h in hist if h.get("changed") and h.get("verdict")]
            items = "".join(f"<li>{e(h['v'])} ({e(h['date'])}): {e(VERDICT.get(h['verdict'], h['verdict']))}"
                            + (f" — {e(_delta(h.get('delta') or {}))}" if _delta(h.get("delta") or {}) else "") + "</li>"
                            for h in reversed(changes))
            path = f"car/{meta['id']}/"
            pic = ""
            if meta["id"] in (pics or {}):  # src is made depth-relative in render()
                w, h = pics[meta["id"]]
                pic = f'<img src="img/cars/{e(meta["id"])}-l.webp" width="{w}" height="{h}" alt="{e(car["name"])}">'
            level = f", level {now[best]['tier']} (#{now[best]['rank']}/{n})" if best in now else ""
            pages.append({
                "path": path, "title": f"{car['name']} BoP history — {NAME}",
                "description": (f"{car['name']} ({g['label']}, {car['maker']}) in Gran Turismo 7: every BoP change since "
                                f"{hist[0]['v']}{level}, best on {SET_NAMES[best]} tracks."),
                "body": (f"{pic}<h1>{e(car['name'])}</h1><p>{e(g['label'])} · {e(car['maker'])} · {e(car['drivetrain'])}</p>{standing}"
                         f"<h2>BoP history</h2>" + (f"<ol>{items}</ol>" if items else f"<p>No BoP changes since version {e(hist[0]['v'])}.</p>")),
                "jsonld": [_crumbs(site_url, [(g["label"], ""), (car["name"], path)])],
                "lastmod": hist[-1]["date"], "image": image(f"car-{meta['id']}")})

    pages += track_pages(_load(data / "tracks.json") or [], index, labels, site_url, gen, image)

    week = _load(data / "week.json")
    body = "<h1>This week's Daily Races</h1>"
    for w in (week or {}).get("weeks", []):
        if w["label"] != "this":
            continue
        for r in w["races"]:
            body += f"<h2>Race {e(r['race'])} · {e(r['track'])}</h2><p>{e(labels.get(r.get('group'), r.get('category') or ''))}</p>"
            if r.get("cars"):
                body += "<ol>" + "".join(f'<li><a href="car/{e(c["id"])}/">{e(c["name"])}</a></li>' for c in r["cars"]) + "</ol>"
    body += coming_weeks((week or {}).get("weeks", []), labels)
    pages.append({"path": "week/", "title": f"This week's GT7 Daily Races — best cars — {NAME}",
                  "description": "This week's Gran Turismo 7 Daily Races: tracks, rules and the best cars for each race under the current BoP.",
                  "body": body, "jsonld": [], "lastmod": (week or {}).get("generated", gen), "image": image("default")})
    pages.append({"path": "drag/", "title": f"GT7 drag race: compare cars and BoP versions — {NAME}",
                  "description": "Race Gran Turismo 7 Gr.1–Gr.4 cars over 1000 m with their real acceleration times, or one car against its own older BoP.",
                  "body": "<h1>Drag race</h1><p>1000 m from a standing start, in real time. Race different cars, or one car against its own "
                          "older BoP. 0–400 m and 0–1000 m times come from GT ENG!NE car specs; the positions in between are calculated.</p>",
                  "jsonld": [], "lastmod": gen, "image": image("default")})
    for extra in (meta_page(_load(data / "meta.json"), labels, gen, image), series_page(_load(data / "series.json"), gen, image)):
        if extra:
            pages.append(extra)
    pages.append({"path": "help/", "title": f"Help and glossary — {NAME}",
                  "description": "How to use GT7 BoP Radar, what BoP, PP, PS/t and levels mean, and where the data comes from.",
                  "body": "<h1>Help</h1><p>Find your car with the search box, read what changed in its BoP history and compare it with "
                          "its class. Levels: S = top 10 %, A = top 35 %, B = top 70 %, C = the rest, based on real Daily Race pace "
                          "when available.</p>", "jsonld": [], "lastmod": gen, "image": image("default")})
    return pages


def coming_weeks(weeks: list[dict], labels: dict) -> str:
    """The next races on the week page: the track is known, the class is not, so the best cars come per possible class."""
    out = ""
    for w in weeks:
        if w["label"] == "this" or not w["races"]:
            continue
        items = "".join(f'<li>Race {e(r["race"])} · {e(r["track"])}' + "".join(
            f'. If it is {e(labels.get(g, g))}: ' + ", ".join(f'<a href="car/{e(c["id"])}/">{e(c["name"])}</a>' for c in cars)
            for g, cars in (r.get("by_class") or {}).items()) + "</li>" for r in w["races"])
        out += (f'<h2>{"Week of " + e(w["start"]) if w.get("start") else "Next week"}</h2>'
                f"<p>The class of each race is only announced when it starts.</p><ul>{items}</ul>")
    return out


def _month(day: str) -> str:
    return f"{month_name[int(day[5:7])]} {day[:4]}"


def _meta_cars(cars: list[dict]) -> str:
    return ", ".join(f'<a href="car/{e(c["id"])}/">{e(c["name"])}</a> {e(c["share"])}%' for c in cars)


def meta_page(meta: dict | None, labels: dict, gen: str, image) -> dict | None:
    """meta/: the monthly leaders per class; None while meta.json is missing."""
    if not meta or not meta.get("groups"):
        return None
    led = [f"{g['leaders']} different cars have led {labels.get(gid, gid)}" if g["leaders"] != 1 else f"one car has led {labels.get(gid, gid)}"
           for gid, g in meta["groups"].items()]
    since = _month(min(g["since"] for g in meta["groups"].values()))
    body = (f"<h1>Meta history</h1><p>Since {e(since)}, {e(' and '.join(led))}. The leader of a month is the car with the most laps in the "
            "top 100 of its Daily Races.</p>")
    for gid, g in meta["groups"].items():
        rows = "".join(f"<tr><td>{e(_month(m['month']))}{' so far' if m.get('partial') else ''}</td><td>{e(m['races'])}</td>"
                       f"<td>{_meta_cars(m['cars'])}</td><td>{e(', '.join(m.get('bop') or []))}</td></tr>" for m in g["months"])
        body += (f"<h2>{e(labels.get(gid, gid))} month by month</h2><table><thead><tr><th>Month</th><th>Races</th>"
                 f"<th>Share of the laps in the top 100</th><th>BoP updates</th></tr></thead><tbody>{rows}</tbody></table>")
    nerf = meta.get("nerf") or {}
    if nerf.get("cases") and nerf.get("all_cases"):
        n = nerf["updates"]
        body += (f"<h2 id=\"nerf\">Nerf risk</h2><p>A nerf is a BoP update that makes a car slower. Cars that set {e(nerf['threshold'])}% or more of the "
                 f"laps in the top 100 were made slower by the next BoP in {e(nerf['slower'])} of {e(nerf['cases'])} cases "
                 f"({round(100 * nerf['slower'] / nerf['cases'])}%). For all cars it was {round(100 * nerf['all_slower'] / nerf['all_cases'])}%. "
                 f"Only {e(n)} update{'s' if n != 1 else ''} so far, so read it as a risk, not a forecast.</p>")
        watch = nerf.get("watch") or {}
        now = "".join(f"<li>{e(labels.get(gid, gid))}: {_meta_cars(g['cars'])}</li>" for gid, g in watch.get("groups", {}).items() if g["cars"])
        if now:
            body += f"<h3>Cars at {e(nerf['threshold'])}% or more since BoP {e(watch['since'])}</h3><ul>{now}</ul>"
    classes = " and ".join(labels.get(g, g) for g in meta["groups"])
    return {"path": "meta/", "title": f"GT7 meta history: the top {classes} cars month by month — {NAME}",
            "description": (f"{' and '.join(led)[0].upper()}{' and '.join(led)[1:]} in the Gran Turismo 7 Daily Races since {since}. "
                            "See who set the fastest laps each month and which cars risk a nerf."),
            "body": body, "jsonld": [], "lastmod": meta.get("generated", gen), "image": image("default")}


def series_page(series: dict | None, gen: str, image) -> dict | None:
    """series/: the brand table for the Manufacturers Cup tracks; None while series.json is missing."""
    if not series or not series.get("makers"):
        return None
    rounds, makers, season = series["rounds"], series["makers"], series["season"]
    lead = (f"Every brand's best Gr.3 car on the {len(rounds)} tracks of the {season} Manufacturers Cup, with today's BoP. "
            "The positions are our ratings, not that season's results.")
    if series.get("checked"):
        lead += f" The {season + 1} calendar was not out on {series['checked']}, so its tracks may be different."

    def calendar_item(i: int, r: dict) -> str:
        name = e(r["track"])
        if r["races"]:  # the other track pages are not pre-rendered (track_pages)
            name = f'<a href="track/{e(r["track_id"])}/gr3/">{name}</a>'
        best = next(m for m in makers if m["rounds"][i]["pos"] == 1)
        car = best["rounds"][i]
        return (f'<li>{e(r["date"])}, {name}. Best rated there today: {e(best["maker"])}, with the <a href="car/{e(car["id"])}/">{e(car["name"])}</a>'
                f'{"" if car["real"] else " (estimate)"}.</li>')

    rows = "".join(f'<tr><td>{m["pos"]}</td><td>{e(m["maker"])}</td><td>{m["avg"]:.1f}</td>'
                   + "".join(f'<td>{r["pos"]}{"" if r["real"] else "*"}</td>' for r in m["rounds"]) + "</tr>" for m in makers)
    left = "".join(f'<p>{e(x["maker"])} ({e(", ".join(c["name"] for c in x["cars"]))}) is not on the {season} brand list, so it is not in '
                   "the table.</p>" for x in series.get("left_out", []))
    return {"path": "series/", "title": f"GT7 Manufacturers Cup: which brand to sign with — {NAME}",
            "description": (f"Which brand is strong on which track? All {len(makers)} brands on the {season} Gran Turismo 7 Manufacturers "
                            f"Cup tracks, under the current BoP. Best on average: {', '.join(m['maker'] for m in makers[:3])}."),
            "body": (f"<h1>World Series by brand</h1><p>{e(lead)}</p><h2>All brands</h2><table><thead><tr><th>Position</th><th>Brand</th>"
                     f"<th>Average of the best {series['best_of']}</th>" + "".join(f"<th>{e(r.get('short') or r['track'])}</th>" for r in rounds)
                     + f"</tr></thead><tbody>{rows}</tbody></table><p>Each number is the brand's place on that track. * = estimate: its car has "
                     f"no Daily Race laps there. Some of the other laps are from an older BoP.</p>{left}<h2>{season} calendar</h2><ol>"
                     + "".join(calendar_item(i, r) for i, r in enumerate(rounds)) + "</ol>"),
            "jsonld": [], "lastmod": gen, "image": image("default")}


def track_pages(tracks: list[dict], index: dict, labels: dict, site_url: str, gen: str, image) -> list[dict]:
    """tracks/ plus one page per track and class that has real Daily Race data ("best Gr.3 car at Spa" is what people
    search for); estimate-only combos stay reachable in the app but are not offered to search engines (thin content)."""
    names = {c["id"]: c["name"] for g in index["groups"] for c in g["cars"]}
    pages, by_set = [], {s: [] for s in SET_NAMES}
    for tr in sorted(tracks, key=lambda t: t["name"]):
        for gid, tg in tr["groups"].items():
            if not tg["events"]:
                continue
            path = f"track/{tr['id']}/{gid}/"
            label = labels.get(gid, gid)
            by_set.setdefault(tr["set"], []).append(f'<li><a href="{e(path)}">{e(tr["name"])} · {e(label)}</a></li>')
            top = [c for c in tg["cars"] if c["id"] in names][:10]
            events = "".join(f"<li>{e(ev['date'])}: Race {e(ev['race'])}, tyres {e(' '.join(ev['tyres']))}, fuel {e(ev['fuel'])}, "
                             f"tyre wear {e(ev['tyre_wear'])}, BoP {e(ev.get('bop') or '?')}</li>" for ev in tg["events"])
            n = len(tg["events"])
            pages.append({
                "path": path, "title": f"Best GT7 {label} cars at {tr['name']} — {NAME}",
                "description": (f"The best Gran Turismo 7 {label} cars at {tr['name']} under the current BoP, from {n} Daily Race "
                                f"leaderboard{'s' if n != 1 else ''}: " + ", ".join(names[c["id"]] for c in top[:3]) + "."),
                "body": (f"<h1>Best {e(label)} cars at {e(tr['name'])}</h1><p>{e(SET_NAMES.get(tr['set'], '').capitalize())}-speed track · "
                         f"{n} Daily Race{'s' if n != 1 else ''} with leaderboards.</p><ol>"
                         + "".join(f'<li><a href="car/{e(c["id"])}/">{e(names[c["id"]])}</a> (level {e(c["tier"])})</li>' for c in top)
                         + f"</ol><h2>Daily Races here</h2><ul>{events}</ul>"),
                "jsonld": [_crumbs(site_url, [("Tracks", "tracks/"), (f"{tr['name']} · {label}", path)])],
                "lastmod": max(ev["date"] for ev in tg["events"]), "image": image("default")})
    body = "<h1>Tracks</h1><p>Pick a track and class to see which cars are fastest there.</p>" + "".join(
        f"<h2>{SET_NAMES[s].capitalize()}-speed tracks</h2><ul>{''.join(items)}</ul>" for s, items in by_set.items() if items)
    return [{"path": "tracks/", "title": f"Best GT7 cars for every track — {NAME}",
             "description": "The best Gran Turismo 7 Gr.1–Gr.4 cars for each track, from real Daily Race leaderboards.",
             "body": body, "jsonld": [], "lastmod": gen, "image": image("default")}] + pages


FEED_ITEMS = 20


def rfc822(day: str) -> str:
    return format_datetime(datetime.combine(date.fromisoformat(day), time(), UTC))


def bop_feed(site: Path, site_url: str) -> str:
    """RSS 2.0 of the latest BoP updates, so players learn about a new BoP without visiting the site."""
    data = site / "data"
    index = _load(data / "index.json")
    labels = {g["id"]: g["label"] for g in index["groups"]}
    items = []
    for u in index["updates"][:FEED_ITEMS]:
        detail = _load(data / "updates" / f"{u['version']}.json") or {"groups": {}}
        link = f"{site_url}update/{u['version']}/"
        html = "".join(f"<h3>{e(labels.get(g, g))}</h3><ul>" + "".join(
            f'<li><a href="{e(site_url)}car/{e(c["id"])}/">{e(c["name"])}</a>: {e(VERDICT.get(c["verdict"], c["verdict"]))}'
            + (f" ({e(_delta(c.get('delta') or {}))})" if _delta(c.get("delta") or {}) else "") + "</li>" for c in cars) + "</ul>"
            for g, cars in detail["groups"].items())
        summary = "; ".join(f"{labels.get(g, g)}: {_counts_sentence(c)}" for g, c in u["counts"].items())
        title = f"GT7 BoP update {u['version']} — {summary}"
        items.append(f"  <item>\n    <title>{e(title)}</title>\n"
                     f"    <link>{e(link)}</link>\n    <guid isPermaLink=\"true\">{e(link)}</guid>\n"
                     f"    <pubDate>{rfc822(u['date'])}</pubDate>\n    <description>{e(html)}</description>\n  </item>\n")
    built = rfc822(index["updates"][0]["date"]) if index["updates"] else rfc822(index["generated"])
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n'
            f"  <title>{NAME} — GT7 BoP updates</title>\n  <link>{e(site_url)}updates/</link>\n"
            f'  <atom:link href="{e(site_url)}updates.xml" rel="self" type="application/rss+xml"/>\n'
            "  <description>Every Gran Turismo 7 Balance of Performance update for Gr.1–Gr.4 cars: which cars got faster or slower.</description>\n"
            f"  <language>en</language>\n  <lastBuildDate>{built}</lastBuildDate>\n" + "".join(items) + "</channel>\n</rss>\n")


def analytics_tag(code: str) -> str:
    """GoatCounter: cookie-free, no personal data, so no consent banner. It skips localhost by itself."""
    if not re.fullmatch(r"[a-z0-9-]+", code):
        raise ValueError(f"invalid GoatCounter code: {code!r}")
    return f'<script data-goatcounter="https://{code}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>'


COMPARE_BODY = ('<div class="pre"><h1>Compare Gran Turismo 7 race cars</h1><p>Put two to four Gr.1–Gr.4 cars side by side: power, weight, torque, '
                'PS/t and PP at any recorded BoP version, with their class position from real Daily Race pace when there is enough data.</p>'
                '<p><a href="../ranking/">Cars by class</a> · <a href="../updates/">BoP updates</a> · <a href="../">GT7 BoP Radar</a></p></div>')


def compare_shell(app: Path) -> str:
    """index.html of the comparator built for the site; a wrong folder must stop the build, not publish a blank page."""
    index = app / "index.html"
    build = "run `npm ci && npm run build:site` in web/ first"
    if not index.is_file():
        raise FileNotFoundError(f"--compare: {index} not found; {build}")
    html = index.read_text(encoding="utf-8")
    if '<div id="root"></div>' not in html or re.search(r'(?:src|href)="/(?!/)', html):
        raise ValueError(f"--compare: {index} is not the site build of the comparator (`npm run build` makes the one for the API); {build}")
    return html


def compare_page(shell: str, site_url: str, gen: str, image) -> tuple[dict, str]:
    """compare/: the React app of web/ as a page of the site, with a real head and some text for search engines."""
    page = {"path": "compare/", "title": f"Compare GT7 cars side by side — {NAME}",
            "description": ("Compare two to four Gran Turismo 7 Gr.1–Gr.4 cars side by side: power, weight, PP and PS/t at any BoP version, "
                            "with real Daily Race pace."),
            "url": f"{site_url}compare/", "lastmod": gen, "image": image("default")}
    return page, page_html(shell, "", page, "").replace('<div id="root"></div>', f'<div id="root">{COMPARE_BODY}</div>', 1)


def render(site: Path, out: Path, site_url: str = SITE_URL, og: bool = True, goatcounter: str | None = None,
           car_images: dict[str, int] | None = None, image_cache: Path | None = None, fetch=None, compare: Path | None = None) -> list[str]:
    site_url = site_url.rstrip("/") + "/"
    app = compare_shell(compare) if compare else None  # before the old build is deleted
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(site, out)
    root = urlparse(site_url).path
    shell = versioned_shell((site / "index.html").read_text(encoding="utf-8"), site, root)
    if goatcounter:
        tag = f"  {analytics_tag(goatcounter)}\n</head>"
        shell, app = shell.replace("</head>", tag, 1), app and app.replace("</head>", tag, 1)
    images: set[str] = set()
    if og:
        try:
            from gt7bop.og import make_images  # optional dependency (Pillow): `uv run --extra render`
        except ImportError:
            print("render: Pillow not installed, share images skipped (pages use og/default.png)")
        else:
            images = make_images(site, out / "og")

    def image(name: str) -> str:
        return f"{site_url}og/{name if name in images else 'default'}.png"

    pics: dict[str, list[int]] = {}
    if car_images is not None:
        from gt7bop.carimages import _get, build_images  # Pillow is only needed on this path

        pics = build_images(car_images, out / "img" / "cars", image_cache or Path("cache") / "car-images", fetch or _get)
        index = json.loads((site / "data" / "index.json").read_text(encoding="utf-8"))
        missing = sum(1 for g in index["groups"] for c in g["cars"] if c["id"] not in car_images)
        print(f"images: {missing} cars unmapped")
        if car_images and len(pics) < 0.9 * len(car_images):
            print(f"warning: images: {len(pics)}/{len(car_images)} pictures")
    (out / "data").mkdir(parents=True, exist_ok=True)
    (out / "data" / "images.json").write_text(json.dumps(pics, separators=(",", ":")), encoding="utf-8")

    pages = build_pages(site, site_url, image, pics)
    for p in pages:
        depth = p["path"].count("/")
        prefix = "../" * depth
        body = re.sub(r'href="(?!https?:|#|/)([^"]*)"', lambda m, prefix=prefix: f'href="{prefix}{m[1]}"', p["body"]) if depth else p["body"]
        body = body.replace('<img src="img/', f'<img src="{prefix}img/')
        html = page_html(shell, prefix, {**p, "url": site_url + p["path"]}, body)
        target = out / p["path"] / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(html, encoding="utf-8")
    if app:
        shutil.copytree(compare, out / "compare")
        page, html = compare_page(app, site_url, pages[0]["lastmod"], image)
        (out / "compare" / "index.html").write_text(html, encoding="utf-8")
        pages.append(page)
    # 404.html is served at any depth: absolute paths
    (out / "404.html").write_text(page_html(shell, root, {"title": f"Page not found — {NAME}", "description": HOME_DESC, "noindex": True},
                                            '<p class="muted">Loading…</p>'), encoding="utf-8")
    urls = "".join(f"  <url><loc>{e(site_url + p['path'])}</loc><lastmod>{e(p['lastmod'])}</lastmod></url>\n" for p in pages)
    (out / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
                                     f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n', encoding="utf-8")
    (out / "updates.xml").write_text(bop_feed(site, site_url), encoding="utf-8")
    (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {site_url}sitemap.xml\n", encoding="utf-8")
    return [p["path"] for p in pages]

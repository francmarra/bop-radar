"""Build `dist/`: the static site plus one pre-rendered page per URL, a sitemap and share images.

Search engines and link previews get a real URL, title, description and readable content for every car,
update and the weekly guide; the SPA takes over on boot and renders the same page. Every page exists twice, in English
at the root and in Portuguese under pt/ (texts.py), and the address decides the language, as in site/js/router.js."""

import hashlib
import json
import re
import shutil
from datetime import UTC, date, datetime, time
from email.utils import format_datetime
from html import escape
from pathlib import Path
from urllib.parse import urlparse

from gt7bop.build import version_key
from gt7bop.texts import EN, NAME, TEXTS, localize_shell

SITE_URL = "https://francmarra.github.io/bop-radar/"
LANG_DIR = {"en": "", "pt": "pt/"}


def e(text) -> str:
    return escape(str(text if text is not None else ""), quote=True)


def _delta(d: dict | None, t=EN) -> str:
    d = d or {}
    bits = [f"{d['power_ps']:+g} PS" if d.get("power_ps") else "", f"{d['weight_kg']:+g} kg" if d.get("weight_kg") else ""]
    return t.dec(", ".join(b for b in bits if b))


def _counts_sentence(counts: dict, t=EN) -> str:
    return ", ".join(t.count(k, counts[k]) for k in ("buff", "nerf", "mixed") if counts.get(k)) or t.no_changes


def _new_cars(groups: dict, labels: dict, t) -> str:
    return "; ".join(f"{t.new_in(e(labels.get(g, g)), len(cars))}: " + ", ".join(f'<a href="car/{e(c["id"])}/">{e(c["name"])}</a>' for c in cars)
                     for g, cars in groups.items())


def _update_items(index: dict, labels: dict, t) -> str:
    """Every version that changed the BoP or brought new cars; only the first kind has a page of its own."""
    new = {n["version"]: n for n in index.get("new_cars", [])}
    done = {u["version"]: u for u in index["updates"]}
    items = ""
    for v in sorted(new.keys() | done.keys(), key=version_key, reverse=True):
        u, name = done.get(v), t.version(e(v))
        bits = [e(f"{labels.get(g, g)} {_counts_sentence(c, t)}") for g, c in u["counts"].items()] if u else []
        if v in new:
            bits.append(_new_cars(new[v]["groups"], labels, t))
        link = f'<a href="update/{e(v)}/">{name}</a>' if u else name
        items += f"<li>{link} ({e(t.date((u or new[v])['date']))}): {'; '.join(bits)}</li>"
    return items


def _jsonld(obj: dict) -> str:
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace("<", "\\u003c") + "</script>"


def _crumbs(site_url: str, items: list[tuple[str, str]]) -> str:
    return _jsonld({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": name, "item": site_url + path} for i, (name, path) in enumerate(items, 1)]})


HEAD_DROP = re.compile(r'\s*<(?:meta (?:name="description"|property="og:[^"]+"|name="twitter:[^"]+")|link rel="canonical")[^>]*>')
REL_ATTR = re.compile(r'\b(href|src)="(?!https?:|#|/|data:|mailto:)([^"]*)"')


def _rel(html: str, root: str, lang: str) -> str:
    """Links are written from the site root ("week/", "style.css"); `root` is how to get there from this page. Both languages
    share the files, but pages link to pages in their own language: pt/ is one level down, so that takes one "../" less."""
    pages = root.removeprefix("../") if lang == "pt" else root

    def fix(m: re.Match) -> str:
        path, tail = re.fullmatch(r"([^?#]*)(.*)", "" if m[2] in ("./", ".") else m[2]).groups()
        if lang == "pt" and path == "compare/":  # one app for both languages: compareLink() in router.js
            return f'{m[1]}="{root}{path}{tail + "&amp;" if tail else "?"}lang=pt"'
        return f'{m[1]}="{((pages if not path or path.endswith("/") else root) + path + tail) or "./"}"'

    return REL_ATTR.sub(fix, html)


def page_html(shell: str, root: str, meta: dict, body: str, lang: str = "en") -> str:
    """root: how to reach the site root from this page ("", "../", "../../" or an absolute "/bop-radar/")."""
    html = _rel(HEAD_DROP.sub("", shell), root, lang)
    head = [f'<meta name="description" content="{e(meta["description"])}">']
    if meta.get("noindex"):
        head.append('<meta name="robots" content="noindex">')
    else:
        head += [f'<link rel="canonical" href="{e(meta["url"])}">',
                 *(f'<link rel="alternate" hreflang="{code}" href="{e(url)}">' for code, url in meta.get("alternates", {}).items()),
                 '<meta property="og:type" content="website">', f'<meta property="og:locale" content="{TEXTS[lang].og_locale}">',
                 f'<meta property="og:site_name" content="{NAME}">', f'<meta property="og:title" content="{e(meta["title"])}">',
                 f'<meta property="og:description" content="{e(meta["description"])}">', f'<meta property="og:url" content="{e(meta["url"])}">',
                 f'<meta property="og:image" content="{e(meta["image"])}">', '<meta property="og:image:width" content="1200">',
                 '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">']
    head += meta.get("jsonld", [])
    html = re.sub(r"<title>.*?</title>", lambda _: f"<title>{e(meta['title'])}</title>", html, count=1)
    html = html.replace("</head>", "  " + "\n  ".join(head) + "\n</head>", 1)
    return re.sub(r'(<main id="app"[^>]*>).*?(</main>)', lambda m: m[1] + '<div class="pre">' + _rel(body, root, lang) + "</div>" + m[2], html, count=1, flags=re.DOTALL)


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


def build_pages(site: Path, site_url: str, image, pics: dict[str, list[int]] | None = None, lang: str = "en",
                compare: bool = False) -> list[dict]:
    """Each page: {path, title, description, body (html, links relative to the site root), jsonld, lastmod}.
    site_url: where the pages of this language start; the paths do not include the pt/."""
    t = TEXTS[lang]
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
        latest_html = (f'<h2>{t.home_latest(e(latest["version"]), e(t.date(latest["date"])))}</h2><ul>'
                       + "".join(f"<li>{e(labels.get(g, g))}: {e(_counts_sentence(c, t))}</li>" for g, c in latest["counts"].items())
                       + f'</ul><p><a href="update/{e(latest["version"])}/">{t.home_all}</a></p>')
    leaders = "".join(f'<li>{e(g["label"])}: <a href="car/{e(c["id"])}/">{e(c["name"])}</a></li>'
                      for g in index["groups"] if g["cars"] for c in [min(g["cars"], key=lambda c: c["sets"]["m"]["rank"])])
    there = {"meta/": (data / "meta.json").exists(), "series/": (data / "series.json").exists(), "compare/": compare}  # optional pages
    links = " · ".join(f'<a href="{path}">{text}</a>' for path, text in t.home_links.items() if there.get(path, True))
    pages.append({"path": "", "title": t.home_title, "description": t.home_desc,
                  "body": f"<h1>{t.home_h1}</h1><p>{t.home_lead}</p><h2>{t.home_leaders}</h2><ul>{leaders}</ul><p>{links}</p>{latest_html}",
                  "jsonld": [_jsonld({"@context": "https://schema.org", "@type": "WebSite", "name": NAME, "url": site_url})],
                  "lastmod": gen, "image": image("default")})
    pages.append({"path": "ranking/", "title": f"{t.ranking_title} — {NAME}", "description": t.ranking_desc,
                  "body": f"<h1>{t.ranking_h1}</h1><h2>{t.set_heading['m']}</h2>{top}", "jsonld": [], "lastmod": gen, "image": image("default")})

    pages.append({"path": "updates/", "title": f"{t.updates_title} — {NAME}", "description": t.updates_desc,
                  "body": f'<h1>{t.updates_h1}</h1><p><a href="updates.xml">{t.updates_rss}</a>'
                          + (f' · <a href="meta/#nerf">{t.updates_nerf}</a>' if (data / "meta.json").exists() else "")
                          + f"</p><ul>{_update_items(index, labels, t)}</ul>",
                  "jsonld": [], "lastmod": latest["date"] if latest else gen,
                  "image": image("default")})

    new_cars = {n["version"]: n["groups"] for n in index.get("new_cars", [])}
    for u in index["updates"]:
        detail = _load(data / "updates" / f"{u['version']}.json") or {"groups": {}}
        body = f'<h1>{t.update_h1(e(u["version"]))}</h1><p>{t.update_released(e(t.date(u["date"])))}</p>'
        if u["version"] in new_cars:
            body += f"<h2>{t.new_cars}</h2><ul>" + "".join(f'<li><a href="car/{e(c["id"])}/">{e(c["name"])}</a> ({e(labels.get(g, g))})</li>'
                                                           for g, cars in new_cars[u["version"]].items() for c in cars) + "</ul>"
        for g, cars in detail["groups"].items():
            body += f"<h2>{e(labels.get(g, g))}</h2><ul>" + "".join(
                f'<li><a href="car/{e(c["id"])}/">{e(c["name"])}</a>: {e(t.verdict.get(c["verdict"], c["verdict"]))}'
                + (f" ({e(delta)})" if (delta := _delta(c.get("delta"), t)) else "") + "</li>" for c in cars) + "</ul>"
        summary = "; ".join(f"{labels.get(g, g)}: {_counts_sentence(c, t)}" for g, c in u["counts"].items())
        path = f"update/{u['version']}/"
        pages.append({"path": path, "title": f"{t.update_title(u['version'])} — {NAME}",
                      "description": t.update_desc(u["version"], t.date(u["date"]), summary), "body": body,
                      "jsonld": [_crumbs(site_url, [(t.updates_h1, "updates/"), (t.version(u["version"]), path)])],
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
                src = t.car_pace(b.get("tracks", 0), b.get("old_bop")) if b.get("source") == "real" else t.car_estimate
                standing = f"<p>{t.car_standing(e(b['tier']), e(b['rank']), n, e(g['label']), t.set_tracks[best], e(src))}</p>"
            changes = [h for h in hist if h.get("changed") and h.get("verdict")]
            items = "".join(f"<li>{e(h['v'])} ({e(t.date(h['date']))}): {e(t.verdict.get(h['verdict'], h['verdict']))}"
                            + (f" — {e(delta)}" if (delta := _delta(h.get("delta"), t)) else "") + "</li>"
                            for h in reversed(changes))
            path = f"car/{meta['id']}/"
            pic = ""
            if meta["id"] in (pics or {}):
                w, h = pics[meta["id"]]
                pic = f'<img src="img/cars/{e(meta["id"])}-l.webp" width="{w}" height="{h}" alt="{e(car["name"])}">'
            level = t.car_level(now[best]["tier"], now[best]["rank"], n) if best in now else ""
            pages.append({
                "path": path, "title": f"{t.car_title(car['name'])} — {NAME}",
                "description": t.car_desc(car["name"], g["label"], car["maker"], hist[0]["v"], level, t.set_tracks[best]),
                "body": (f"{pic}<h1>{e(car['name'])}</h1><p>{e(g['label'])} · {e(car['maker'])} · {e(car['drivetrain'])}</p>{standing}"
                         f"<h2>{t.car_history}</h2>" + (f"<ol>{items}</ol>" if items else f"<p>{t.car_no_changes(e(hist[0]['v']))}</p>")),
                "jsonld": [_crumbs(site_url, [(g["label"], ""), (car["name"], path)])],
                "lastmod": hist[-1]["date"], "image": image(f"car-{meta['id']}")})

    pages += track_pages(_load(data / "tracks.json") or [], index, labels, site_url, gen, image, t)

    week = _load(data / "week.json")
    body = f"<h1>{t.week_h1}</h1>"
    for w in (week or {}).get("weeks", []):
        if w["label"] != "this":
            continue
        for r in w["races"]:
            body += f"<h2>{t.week_race(e(r['race']), e(r['track']))}</h2><p>{e(labels.get(r.get('group')) or t.week_class(r))}</p>"
            if r.get("cars"):
                body += "<ol>" + "".join(f'<li><a href="car/{e(c["id"])}/">{e(c["name"])}</a></li>' for c in r["cars"]) + "</ol>"
    body += coming_weeks((week or {}).get("weeks", []), labels, t)
    pages.append({"path": "week/", "title": f"{t.week_title} — {NAME}", "description": t.week_desc,
                  "body": body, "jsonld": [], "lastmod": (week or {}).get("generated", gen), "image": image("default")})
    pages.append({"path": "drag/", "title": f"{t.drag_title} — {NAME}", "description": t.drag_desc,
                  "body": f"<h1>{t.drag_h1}</h1><p>{t.drag_lead}</p>", "jsonld": [], "lastmod": gen, "image": image("default")})
    for extra in (meta_page(_load(data / "meta.json"), labels, gen, image, t), series_page(_load(data / "series.json"), gen, image, t)):
        if extra:
            pages.append(extra)
    pages.append({"path": "help/", "title": f"{t.help_title} — {NAME}", "description": t.help_desc,
                  "body": f"<h1>{t.help_h1}</h1><p>{t.help_lead}</p>", "jsonld": [], "lastmod": gen, "image": image("default")})
    return pages


def coming_weeks(weeks: list[dict], labels: dict, t=EN) -> str:
    """The next races on the week page: the track is known, the class is not, so the best cars come per possible class."""
    out = ""
    for w in weeks:
        if w["label"] == "this" or not w["races"]:
            continue
        items = "".join(f"<li>{t.week_race(e(r['race']), e(r['track']))}" + "".join(
            f". {t.week_if(e(labels.get(g, g)))}: " + ", ".join(f'<a href="car/{e(c["id"])}/">{e(c["name"])}</a>' + (f" ({t.series_estimate})" if c.get("source") == "estimate" else "") for c in cars)
            for g, cars in (r.get("by_class") or {}).items()) + "</li>" for r in w["races"])
        out += (f"<h2>{t.week_of(e(t.date(w['start']))) if w.get('start') else t.week_next}</h2>"
                f"<p>{t.week_tbd}</p><ul>{items}</ul>")
    return out


def _cap(text: str) -> str:
    return text[:1].upper() + text[1:]


def _head_row(names) -> str:
    return "<thead><tr>" + "".join(f"<th>{e(name)}</th>" for name in names) + "</tr></thead>"


def _meta_cars(cars: list[dict]) -> str:
    return ", ".join((f'<a href="car/{e(c["id"])}/">{e(c["name"])}</a>' if c["id"] else e(c["name"])) + f' {e(c["share"])}%' for c in cars)


def meta_page(meta: dict | None, labels: dict, gen: str, image, t=EN) -> dict | None:
    """meta/: the monthly leaders per class; None while meta.json is missing."""
    if not meta or not meta.get("groups"):
        return None
    led = t.meta_and.join(t.meta_led(g["leaders"], labels.get(gid, gid)) for gid, g in meta["groups"].items())
    since = t.month(min(g["since"] for g in meta["groups"].values()))
    body = f"<h1>{t.meta_h1}</h1><p>{t.meta_lead(e(since), e(led))}</p>"
    for gid, g in meta["groups"].items():
        rows = "".join(f"<tr><td>{e(_cap(t.month(m['month'])))}{f' {t.meta_so_far}' if m.get('partial') else ''}</td><td>{e(m['races'])}</td>"
                       f"<td>{_meta_cars(m['cars'])}</td><td>{e(', '.join(m.get('bop') or []))}</td></tr>" for m in g["months"])
        body += f"<h2>{t.meta_months(e(labels.get(gid, gid)))}</h2><table>{_head_row(t.meta_cols)}<tbody>{rows}</tbody></table>"
    nerf = meta.get("nerf") or {}
    if nerf.get("cases") and nerf.get("all_cases"):
        pct, pct_all = round(100 * nerf["slower"] / nerf["cases"]), round(100 * nerf["all_slower"] / nerf["all_cases"])
        body += (f'<h2 id="nerf">{t.nerf_h2}</h2><p>{t.nerf_found(e(nerf["threshold"]), e(nerf["slower"]), e(nerf["cases"]), pct, pct_all)} '
                 f'{t.nerf_sample(nerf["updates"])}</p>')
        watch = nerf.get("watch") or {}
        now = "".join(f"<li>{e(labels.get(gid, gid))}: {_meta_cars(g['cars'])}</li>" for gid, g in watch.get("groups", {}).items() if g["cars"])
        if now:
            body += f"<h3>{t.nerf_now(e(nerf['threshold']), e(watch['since']))}</h3><ul>{now}</ul>"
    return {"path": "meta/", "title": f"{t.meta_title([labels.get(g, g) for g in meta['groups']])} — {NAME}",
            "description": t.meta_desc(led, since),
            "body": body, "jsonld": [], "lastmod": meta.get("generated", gen), "image": image("default")}


def series_page(series: dict | None, gen: str, image, t=EN) -> dict | None:
    """series/: the brand table for the Manufacturers Cup tracks; None while series.json is missing."""
    if not series or not series.get("makers"):
        return None
    rounds, makers, season = series["rounds"], series["makers"], series["season"]
    lead = t.series_lead(len(rounds), season)
    if series.get("checked"):
        lead += " " + t.series_checked(season + 1, t.date(series["checked"]))

    def calendar_item(i: int, r: dict) -> str:
        name = e(r["track"])
        if r["races"]:  # the other track pages are not pre-rendered (track_pages)
            name = f'<a href="track/{e(r["track_id"])}/gr3/">{name}</a>'
        best = next(m for m in makers if m["rounds"][i]["pos"] == 1)
        car = best["rounds"][i]
        link = f'<a href="car/{e(car["id"])}/">{e(car["name"])}</a>'
        return (f'<li>{e(t.date(r["date"]))}, {name}. {t.series_best(e(best["maker"]), link)}'
                f'{"" if car["real"] else f" ({t.series_estimate})"}.</li>')

    rows = "".join(f'<tr><td>{m["pos"]}</td><td>{e(m["maker"])}</td><td>{t.dec(f"{m['avg']:.1f}")}</td>'
                   + "".join(f'<td>{r["pos"]}{"" if r["real"] else "*"}</td>' for r in m["rounds"]) + "</tr>" for m in makers)
    left = "".join(f"<p>{t.series_left_out(e(x['maker']), e(', '.join(c['name'] for c in x['cars'])), season)}</p>"
                   for x in series.get("left_out", []))
    cols = _head_row([*t.series_cols(series["best_of"]), *(r.get("short") or r["track"] for r in rounds)])
    return {"path": "series/", "title": f"{t.series_title} — {NAME}",
            "description": t.series_desc(len(makers), season, ", ".join(m["maker"] for m in makers[:3])),
            "body": (f"<h1>{t.series_h1}</h1><p>{e(lead)}</p><h2>{t.series_all}</h2><table>{cols}<tbody>{rows}</tbody></table>"
                     f"<p>{t.series_note}</p>{left}<h2>{t.series_calendar(season)}</h2><ol>"
                     + "".join(calendar_item(i, r) for i, r in enumerate(rounds)) + "</ol>"),
            "jsonld": [], "lastmod": gen, "image": image("default")}


def track_pages(tracks: list[dict], index: dict, labels: dict, site_url: str, gen: str, image, t=EN) -> list[dict]:
    """tracks/ plus one page per track and class that has real Daily Race data ("best Gr.3 car at Spa" is what people
    search for); estimate-only combos stay reachable in the app but are not offered to search engines (thin content)."""
    names = {c["id"]: c["name"] for g in index["groups"] for c in g["cars"]}
    pages, by_set = [], {s: [] for s in t.set_heading}
    for tr in sorted(tracks, key=lambda x: x["name"]):
        for gid, tg in tr["groups"].items():
            if not tg["events"]:
                continue
            path = f"track/{tr['id']}/{gid}/"
            label = labels.get(gid, gid)
            by_set[tr["set"]].append(f'<li><a href="{e(path)}">{e(tr["name"])} · {e(label)}</a></li>')
            top = [c for c in tg["cars"] if c["id"] in names][:10]
            events = "".join("<li>" + t.track_event(e(t.date(ev["date"])), e(ev["race"]), e(" ".join(ev["tyres"])), e(ev["fuel"]),
                                                    e(ev["tyre_wear"]), e(ev.get("bop") or "?")) + "</li>" for ev in tg["events"])
            n = len(tg["events"])
            pages.append({
                "path": path, "title": f"{t.track_title(label, tr['name'])} — {NAME}",
                "description": t.track_desc(label, tr["name"], n, ", ".join(names[c["id"]] for c in top[:3])),
                "body": (f"<h1>{t.track_h1(e(label), e(tr['name']))}</h1><p>{t.set_track[tr['set']]} · {t.track_races(n)}</p><ol>"
                         + "".join(f'<li><a href="car/{e(c["id"])}/">{e(names[c["id"]])}</a> ({t.track_level(e(c["tier"]))})</li>' for c in top)
                         + f"</ol><h2>{t.track_events}</h2><ul>{events}</ul>"),
                "jsonld": [_crumbs(site_url, [(t.tracks_h1, "tracks/"), (f"{tr['name']} · {label}", path)])],
                "lastmod": max(ev["date"] for ev in tg["events"]), "image": image("default")})
    body = f"<h1>{t.tracks_h1}</h1><p>{t.tracks_lead}</p>" + "".join(
        f"<h2>{t.set_heading[s]}</h2><ul>{''.join(items)}</ul>" for s, items in by_set.items() if items)
    return [{"path": "tracks/", "title": f"{t.tracks_title} — {NAME}", "description": t.tracks_desc,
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
            f'<li><a href="{e(site_url)}car/{e(c["id"])}/">{e(c["name"])}</a>: {e(EN.verdict.get(c["verdict"], c["verdict"]))}'
            + (f" ({e(delta)})" if (delta := _delta(c.get("delta"))) else "") + "</li>" for c in cars) + "</ul>"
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

    i18n = (site / "js" / "i18n.js").read_text(encoding="utf-8")
    pages = []
    for lang, folder in LANG_DIR.items():
        lang_shell = shell if lang == "en" else localize_shell(shell, i18n, lang)
        for p in build_pages(site, site_url + folder, image, pics, lang, compare=bool(app)):
            twins = {code: site_url + other + p["path"] for code, other in LANG_DIR.items()}
            path = folder + p["path"]
            html = page_html(lang_shell, "../" * path.count("/"),
                             {**p, "url": twins[lang], "alternates": {**twins, "x-default": twins["en"]}}, p["body"], lang)
            target = out / path / "index.html"
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(html, encoding="utf-8")
            pages.append({**p, "path": path})
    if app:
        shutil.copytree(compare, out / "compare")
        page, html = compare_page(app, site_url, pages[0]["lastmod"], image)
        (out / "compare" / "index.html").write_text(html, encoding="utf-8")
        pages.append(page)
    # 404.html is served at any depth: absolute paths
    (out / "404.html").write_text(page_html(shell, root, {"title": f"Page not found — {NAME}", "description": EN.home_desc, "noindex": True},
                                            '<p class="muted">Loading…</p>'), encoding="utf-8")
    urls = "".join(f"  <url><loc>{e(site_url + p['path'])}</loc><lastmod>{e(p['lastmod'])}</lastmod></url>\n" for p in pages)
    (out / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
                                     f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n', encoding="utf-8")
    (out / "updates.xml").write_text(bop_feed(site, site_url), encoding="utf-8")
    (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {site_url}sitemap.xml\n", encoding="utf-8")
    return [p["path"] for p in pages]

import json
import re
import shutil
from pathlib import Path

import pytest

from gt7bop.render import render

SITE = Path(__file__).resolve().parents[1] / "site"
URL = "https://example.org/bop-radar/"


def _site(tmp: Path) -> Path:
    s = tmp / "site"
    s.mkdir()
    for f in ("index.html", "style.css", "robots.txt"):
        shutil.copy(SITE / f, s / f)
    shutil.copytree(SITE / "js", s / "js")
    d = s / "data"
    (d / "cars").mkdir(parents=True)
    (d / "updates").mkdir()
    sets = {k: {"rank": 1, "tier": "S", "source": "real", "tracks": 3} for k in "hml"}
    cars = [{"id": "genesis-gr-3", "name": "Genesis Gr.3", "maker": "Hyundai", "drivetrain": "FR", "group": "gr3", "sets": sets, "best_set": "m"},
            {"id": "odd-car", "name": "Odd <Car> \"X\"", "maker": "Maker", "drivetrain": "MR", "group": "gr3",
             "sets": {k: {"rank": 2, "tier": "A", "source": "estimate", "tracks": 0} for k in "hml"}, "best_set": "h"}]
    (d / "index.json").write_text(json.dumps({"generated": "2026-10-16", "groups": [{"id": "gr3", "label": "Gr.3", "cars": cars}],
        "updates": [{"version": "1.71", "date": "2026-08-20", "counts": {"gr3": {"buff": 1, "nerf": 1, "mixed": 0}}}]}), encoding="utf-8")
    for c in cars:
        (d / "cars" / f"{c['id']}.json").write_text(json.dumps({**c, "history": [
            {"v": "1.70", "date": "2026-06-11", "changed": False, "verdict": None, "delta": {}},
            {"v": "1.71", "date": "2026-08-20", "changed": True, "verdict": "buff", "delta": {"power_ps": 6, "weight_kg": -9}}],
            "now": c["sets"]}), encoding="utf-8")
    (d / "updates" / "1.71.json").write_text(json.dumps({"version": "1.71", "date": "2026-08-20", "groups": {"gr3": [
        {"id": "genesis-gr-3", "name": "Genesis Gr.3", "verdict": "buff", "delta": {"power_ps": 6}},
        {"id": "odd-car", "name": "Odd <Car> \"X\"", "verdict": "nerf", "delta": {"weight_kg": 10}}]}}), encoding="utf-8")
    (d / "week.json").write_text(json.dumps({"generated": "2026-10-16", "weeks": [{"label": "this", "races": [
        {"race": "B", "track": "Circuit de Spa-Francorchamps", "group": "gr3", "category": "Gr.3", "kind": "bop", "tyres": ["RM"], "fuel": "x1",
         "tyre_wear": "x1", "cars": [{"id": "genesis-gr-3", "name": "Genesis Gr.3", "tier": "S", "source": "real", "laps": 900}]}]},
        {"label": "next", "races": []}]}), encoding="utf-8")
    return s


def test_pages_meta_and_paths(tmp_path):
    out = tmp_path / "dist"
    pages = render(_site(tmp_path), out, URL, og=False)
    assert set(pages) >= {"", "updates/", "week/", "help/", "update/1.71/", "car/genesis-gr-3/", "car/odd-car/"}
    car = (out / "car" / "genesis-gr-3" / "index.html").read_text(encoding="utf-8")
    assert "<title>Genesis Gr.3 BoP history — GT7 BoP Radar</title>" in car
    assert f'<link rel="canonical" href="{URL}car/genesis-gr-3/">' in car
    assert f'<meta property="og:image" content="{URL}og/default.png">' in car
    assert 'href="../../style.css?v=' in car and 'src="../../js/main.js?v=' in car and 'href="../../week/"' in car
    assert "BreadcrumbList" in car and "1.71" in car and "Faster" in car
    assert car.count('<meta name="description"') == 1 and car.count('rel="canonical"') == 1
    home = (out / "index.html").read_text(encoding="utf-8")
    assert 'href="style.css?v=' in home and '"@type": "WebSite"' in home and 'href="car/genesis-gr-3/"' in home
    assert 'href="ranking/"' in home
    ranking = (out / "ranking" / "index.html").read_text(encoding="utf-8")
    assert "Cars by class" in ranking and 'href="../car/genesis-gr-3/"' in ranking


def test_escaping_week_and_update_content(tmp_path):
    out = tmp_path / "dist"
    render(_site(tmp_path), out, URL, og=False)
    odd = (out / "car" / "odd-car" / "index.html").read_text(encoding="utf-8")
    assert "Odd &lt;Car&gt; &quot;X&quot;" in odd and "<Car>" not in odd
    week = (out / "week" / "index.html").read_text(encoding="utf-8")
    assert "Circuit de Spa-Francorchamps" in week and 'href="../car/genesis-gr-3/"' in week
    upd = (out / "update" / "1.71" / "index.html").read_text(encoding="utf-8")
    assert "Slower" in upd and 'href="../../car/odd-car/"' in upd


def test_week_page_lists_the_coming_weeks(tmp_path):
    site = _site(tmp_path)
    f = site / "data" / "week.json"
    doc = json.loads(f.read_text(encoding="utf-8"))
    pick = {"id": "genesis-gr-3", "name": "Genesis <Gr.3>", "tier": "S", "source": "real", "laps": 900}
    doc["weeks"][1:] = [
        {"label": "next", "start": "2026-12-28", "races": [{"race": "A", "track": "Spa & Co", "kind": "tbd", "by_class": {"gr3": [pick]}},
                                                           {"race": "B", "track": "Route X", "kind": "tbd"}]},
        {"label": "after", "start": "2027-01-04", "races": [{"race": "C", "track": "Suzuka", "kind": "tbd"}]}]
    f.write_text(json.dumps(doc), encoding="utf-8")
    render(site, tmp_path / "dist", URL, og=False)
    week = (tmp_path / "dist" / "week" / "index.html").read_text(encoding="utf-8")
    assert "<h2>Week of 2026-12-28</h2>" in week and "<h2>Week of 2027-01-04</h2>" in week
    assert 'Race A · Spa &amp; Co. If it is Gr.3: <a href="../car/genesis-gr-3/">Genesis &lt;Gr.3&gt;</a>' in week
    assert "<li>Race B · Route X</li>" in week and "None" not in week


def test_sitemap_404_robots(tmp_path):
    out = tmp_path / "dist"
    pages = render(_site(tmp_path), out, URL, og=False)
    sm = (out / "sitemap.xml").read_text(encoding="utf-8")
    assert sm.count("<url>") == len(pages) and f"<loc>{URL}car/odd-car/</loc>" in sm and "<lastmod>2026-08-20</lastmod>" in sm
    nf = (out / "404.html").read_text(encoding="utf-8")
    assert 'href="/bop-radar/style.css?v=' in nf and 'src="/bop-radar/js/main.js?v=' in nf and "noindex" in nf
    assert f"Sitemap: {URL}sitemap.xml" in (out / "robots.txt").read_text(encoding="utf-8")
    assert (out / "data" / "index.json").exists()


def test_share_images(tmp_path):
    pytest = __import__("pytest")
    PIL = pytest.importorskip("PIL.Image")
    out = tmp_path / "dist"
    render(_site(tmp_path), out, URL, og=True)
    for name in ("default", "update-1.71", "car-genesis-gr-3", "car-odd-car"):
        with PIL.open(out / "og" / f"{name}.png") as im:
            assert im.size == (1200, 630) and im.format == "PNG"
    car = (out / "car" / "genesis-gr-3" / "index.html").read_text(encoding="utf-8")
    assert f'content="{URL}og/car-genesis-gr-3.png"' in car


def test_font_fallback():
    __import__("pytest").importorskip("PIL")
    from gt7bop.og import load_font
    assert load_font(40, bold=True, candidates=["/nope/missing.ttf"]) is not None


def test_backslash_in_name_does_not_break_build(tmp_path):
    s = _site(tmp_path)
    p = s / "data" / "cars" / "odd-car.json"
    car = json.loads(p.read_text(encoding="utf-8"))
    car["name"] = r"Back\1slash \g<0>"
    p.write_text(json.dumps(car), encoding="utf-8")
    out = tmp_path / "dist"
    render(s, out, URL, og=False)
    assert r"<title>Back\1slash \g&lt;0&gt; BoP history" in (out / "car" / "odd-car" / "index.html").read_text(encoding="utf-8")


def test_default_share_image_ships_with_the_site():
    assert (SITE / "og" / "default.png").exists()


def test_analytics_only_when_configured(tmp_path):
    site = _site(tmp_path)
    render(site, tmp_path / "plain", URL, og=False)
    assert "goatcounter" not in (tmp_path / "plain" / "index.html").read_text(encoding="utf-8")
    out = tmp_path / "dist"
    render(site, out, URL, og=False, goatcounter="bop-radar")
    tag = 'data-goatcounter="https://bop-radar.goatcounter.com/count" async src="https://gc.zgo.at/count.js"'
    for page in (out / "index.html", out / "car" / "genesis-gr-3" / "index.html", out / "404.html"):
        assert page.read_text(encoding="utf-8").count(tag) == 1
    with pytest.raises(ValueError):
        render(site, out, URL, og=False, goatcounter='x" onload="alert(1)')


def _importmap(html: str) -> dict:
    m = re.search(r'<script type="importmap">(.*?)</script>', html, re.DOTALL)
    assert m, "no import map"
    return json.loads(m[1])["imports"]


def test_assets_are_versioned_by_content(tmp_path):
    """A deploy must never mix cached and fresh modules: every module URL carries a hash of its content."""
    site = _site(tmp_path)
    out = tmp_path / "dist"
    render(site, out, URL, og=False)
    home, car = ((out / p / "index.html").read_text(encoding="utf-8") for p in ("", "car/genesis-gr-3"))
    imports = _importmap(home)
    modules = {"/bop-radar/" + f.relative_to(site).as_posix() for f in (site / "js").rglob("*.js")}
    assert set(imports) == modules
    assert all(re.fullmatch(re.escape(k) + r"\?v=[0-9a-f]{10}", v) for k, v in imports.items())
    assert _importmap(car) == imports and _importmap((out / "404.html").read_text(encoding="utf-8")) == imports
    assert home.index('type="importmap"') < home.index('type="module"')  # the map must precede the first module
    v_main = imports["/bop-radar/js/main.js"].split("?v=")[1]
    assert f'src="js/main.js?v={v_main}"' in home and f'src="../../js/main.js?v={v_main}"' in car
    for f, extra in ((site / "js" / "format.js", "\n// changed\n"), (site / "style.css", "\n/* changed */\n")):
        f.write_text(f.read_text(encoding="utf-8") + extra, encoding="utf-8")
    css = re.search(r'href="style.css\?v=(\w+)"', home)[1]
    render(site, out, URL, og=False)
    home2 = (out / "index.html").read_text(encoding="utf-8")
    after = _importmap(home2)
    assert after["/bop-radar/js/format.js"] != imports["/bop-radar/js/format.js"]
    assert after["/bop-radar/js/main.js"] == imports["/bop-radar/js/main.js"]
    assert re.search(r'href="style.css\?v=(\w+)"', home2)[1] != css


def _fake_png(url):
    import io

    from PIL import Image
    buf = io.BytesIO()
    Image.new("RGBA", (960, 540)).save(buf, "PNG")
    return buf.getvalue()


def test_render_without_images(tmp_path):
    out = tmp_path / "dist"
    site = _site(tmp_path)
    render(site, out, URL, og=False)
    assert not (out / "img").exists()
    assert json.loads((out / "data" / "images.json").read_text(encoding="utf-8")) == {}
    assert not [p for p in site.rglob("*") if p.suffix in (".webp", ".png")]
    assert "img/cars/" not in (out / "car" / "genesis-gr-3" / "index.html").read_text(encoding="utf-8")


def test_render_with_images(tmp_path):
    out = tmp_path / "dist"
    render(_site(tmp_path), out, URL, og=False, car_images={"genesis-gr-3": 2160}, image_cache=tmp_path / "cache", fetch=_fake_png)
    assert (out / "img" / "cars" / "genesis-gr-3-l.webp").exists()
    assert json.loads((out / "data" / "images.json").read_text(encoding="utf-8")) == {"genesis-gr-3": [480, 270]}
    car = (out / "car" / "genesis-gr-3" / "index.html").read_text(encoding="utf-8")
    assert '../../img/cars/genesis-gr-3-l.webp" width="480" height="270"' in car
    assert 'alt="Genesis Gr.3"' in car


def test_unmapped_car_is_logged(tmp_path, capsys):
    render(_site(tmp_path), tmp_path / "dist", URL, og=False, car_images={"genesis-gr-3": 2160}, image_cache=tmp_path / "cache", fetch=_fake_png)
    assert "images: 1 cars unmapped" in capsys.readouterr().out


def test_low_image_coverage_warns(tmp_path, capsys):
    def bad(url):
        raise OSError("down")
    render(_site(tmp_path), tmp_path / "dist", URL, og=False, car_images={"genesis-gr-3": 2160}, image_cache=tmp_path / "cache", fetch=bad)
    out = capsys.readouterr().out
    assert "warning: images: 0/1 pictures" in out
    assert (tmp_path / "dist" / "index.html").exists()


def test_full_image_coverage_no_warning(tmp_path, capsys):
    render(_site(tmp_path), tmp_path / "dist", URL, og=False, car_images={"genesis-gr-3": 2160}, image_cache=tmp_path / "cache", fetch=_fake_png)
    assert "warning:" not in capsys.readouterr().out


def test_track_pages_only_with_real_data(tmp_path):
    site = _site(tmp_path)
    ev = {"date": "2026-10-12", "race": "B", "tyres": ["RM"], "fuel": "x1", "tyre_wear": "x1", "bop": "1.71", "board": "p_rt_1_001"}
    (site / "data" / "tracks.json").write_text(json.dumps([
        {"id": "spa", "name": "Spa <B>", "set": "m", "groups": {
            "gr3": {"events": [ev], "cars": [{"id": "odd-car", "tier": "A"}, {"id": "genesis-gr-3", "tier": "S"}, {"id": "gone-car", "tier": "B"}]},
            "gr4": {"events": [], "cars": [{"id": "genesis-gr-3", "tier": "S"}]}}}]), encoding="utf-8")
    out = tmp_path / "dist"
    pages = render(site, out, URL, og=False)
    assert "tracks/" in pages and "track/spa/gr3/" in pages
    assert "track/spa/gr4/" not in pages  # estimate only: thin content, app-only
    page = (out / "track" / "spa" / "gr3" / "index.html").read_text(encoding="utf-8")
    assert "<title>Best GT7 Gr.3 cars at Spa &lt;B&gt; — GT7 BoP Radar</title>" in page and "<B>" not in page
    assert 'href="../../../car/odd-car/"' in page and "gone-car" not in page  # cars no longer in the index are skipped
    assert "1 Daily Race with leaderboards" in page and "BreadcrumbList" in page
    assert 'href="../track/spa/gr3/"' in (out / "tracks" / "index.html").read_text(encoding="utf-8")
    sm = (out / "sitemap.xml").read_text(encoding="utf-8")
    assert f"<loc>{URL}track/spa/gr3/</loc><lastmod>2026-10-12</lastmod>" in sm


def test_bop_rss_feed(tmp_path):
    import xml.etree.ElementTree as ET

    out = tmp_path / "dist"
    render(_site(tmp_path), out, URL, og=False)
    channel = ET.parse(out / "updates.xml").getroot().find("channel")  # well-formed, even with <Car> "X" in a name
    (item,) = channel.findall("item")
    assert item.find("title").text == "GT7 BoP update 1.71 — Gr.3: 1 faster, 1 slower"
    assert item.find("link").text == item.find("guid").text == f"{URL}update/1.71/"
    assert item.find("pubDate").text == "Thu, 20 Aug 2026 00:00:00 +0000"
    desc = item.find("description").text  # HTML for feed readers, escaped once inside the XML
    assert f'<a href="{URL}car/odd-car/">Odd &lt;Car&gt; &quot;X&quot;</a>: Slower (+10 kg)' in desc
    assert channel.find("{http://www.w3.org/2005/Atom}link").get("href") == f"{URL}updates.xml"
    home = (out / "index.html").read_text(encoding="utf-8")
    assert '<link rel="alternate" type="application/rss+xml" title="GT7 BoP updates" href="updates.xml">' in home
    assert 'href="../updates.xml"' in (out / "updates" / "index.html").read_text(encoding="utf-8")


META = {"generated": "2026-10-16", "groups": {"gr3": {"races": 3, "since": "2026-09-07", "leaders": 1, "months": [
    {"month": "2026-10", "races": 1, "partial": True, "bop": [], "cars": [{"id": "genesis-gr-3", "name": "Genesis Gr.3", "share": 64}]},
    {"month": "2026-09", "races": 2, "partial": False, "bop": ["1.71"], "cars": [
        {"id": "genesis-gr-3", "name": "Genesis Gr.3", "share": 70}, {"id": "odd-car", "name": "Odd <Car> \"X\"", "share": 9}]}]}},
    "nerf": {"threshold": 10, "updates": 4, "cases": 20, "slower": 8, "all_cases": 352, "all_slower": 43, "watch": {
        "since": "1.71", "date": "2026-08-20", "groups": {"gr3": {"races": 3, "cars": [{"id": "genesis-gr-3", "name": "Genesis Gr.3", "share": 68}]}}}}}


def test_meta_page_lists_the_months_and_the_nerf_numbers(tmp_path):
    site, out = _site(tmp_path), tmp_path / "dist"
    assert "meta/" not in render(site, out, URL, og=False)  # no meta.json yet
    (site / "data" / "meta.json").write_text(json.dumps(META), encoding="utf-8")
    assert "meta/" in render(site, out, URL, og=False)
    assert '<a href="../meta/#nerf">Nerf risk now</a>' in (out / "updates" / "index.html").read_text(encoding="utf-8")
    page = (out / "meta" / "index.html").read_text(encoding="utf-8")
    assert "<title>GT7 meta history: the top Gr.3 cars month by month — GT7 BoP Radar</title>" in page
    assert 'content="One car has led Gr.3 in the Gran Turismo 7 Daily Races since September 2026. ' in page
    assert "<td>October 2026 so far</td><td>1</td>" in page and "<td>1.71</td>" in page
    assert '<a href="../car/odd-car/">Odd &lt;Car&gt; &quot;X&quot;</a> 9%' in page
    assert "in 8 of 20 cases (40%). For all cars it was 12%. Only 4 updates so far" in page
    assert "since BoP 1.71</h3>" in page and "undefined" not in page and "None" not in page.split("<main", 1)[1]


def test_meta_page_without_nerf_data(tmp_path):
    from gt7bop.render import meta_page
    page = meta_page({"groups": META["groups"]}, {"gr3": "Gr.3"}, "2026-10-16", lambda n: n)
    assert "Nerf risk" not in page["body"] and page["lastmod"] == "2026-10-16"
    assert meta_page(None, {}, "", None) is None and meta_page({"groups": {}}, {}, "", None) is None


def test_new_cars_on_the_updates_pages(tmp_path):
    site, out = _site(tmp_path), tmp_path / "dist"
    path = site / "data" / "index.json"
    index = json.loads(path.read_text(encoding="utf-8"))
    index["new_cars"] = [{"version": "1.72", "date": "2026-09-01", "groups": {"gr3": [{"id": "odd-car", "name": "Odd <Car>"}]}},
                         {"version": "1.71", "date": "2026-08-20", "groups": {"gr3": [{"id": "genesis-gr-3", "name": "Genesis Gr.3"}]}}]
    path.write_text(json.dumps(index), encoding="utf-8")
    pages = render(site, out, URL, og=False)
    assert "update/1.71/" in pages and "update/1.72/" not in pages  # a version that only brought cars has no page
    items = (out / "updates" / "index.html").read_text(encoding="utf-8")
    assert '<li>Version 1.72 (2026-09-01): new in Gr.3: <a href="../car/odd-car/">Odd &lt;Car&gt;</a></li>' in items
    assert items.index("Version 1.72") < items.index("Version 1.71")
    assert 'Version 1.71</a> (2026-08-20): Gr.3 1 faster, 1 slower; new in Gr.3: <a href="../car/genesis-gr-3/">' in items
    page = (out / "update" / "1.71" / "index.html").read_text(encoding="utf-8")
    assert '<h2>New cars</h2><ul><li><a href="../../car/genesis-gr-3/">Genesis Gr.3</a> (Gr.3)</li></ul>' in page


APP = ('<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <title>Compare cars</title>\n'
       '    <script type="module" crossorigin src="{base}assets/index-abc.js"></script>\n'
       '    <link rel="stylesheet" crossorigin href="{base}assets/index-abc.css">\n  </head>\n  <body>\n    <div id="root"></div>\n  </body>\n</html>\n')


def _app(tmp: Path, base: str = "./") -> Path:
    app = tmp / "app"
    (app / "assets").mkdir(parents=True)
    (app / "index.html").write_text(APP.format(base=base), encoding="utf-8")
    (app / "assets" / "index-abc.js").write_text("app()", encoding="utf-8")
    return app


def test_compare_is_published_as_a_page(tmp_path):
    out = tmp_path / "dist"
    app = _app(tmp_path)
    pages = render(_site(tmp_path), out, URL, og=False, goatcounter="bop-radar", compare=app)
    assert pages.count("compare/") == 1
    assert (out / "compare" / "assets" / "index-abc.js").read_text(encoding="utf-8") == "app()"
    page = (out / "compare" / "index.html").read_text(encoding="utf-8")
    assert "<title>Compare GT7 cars side by side — GT7 BoP Radar</title>" in page and page.count("<title>") == 1
    assert page.count('<meta name="description"') == 1 and f'<link rel="canonical" href="{URL}compare/">' in page
    assert f'<meta property="og:url" content="{URL}compare/">' in page and f'content="{URL}og/default.png"' in page
    assert page.count('data-goatcounter="https://bop-radar.goatcounter.com/count"') == 1
    assert 'src="./assets/index-abc.js"' in page and 'href="./assets/index-abc.css"' in page  # still relative: works under any root
    assert '<div id="root"><div class="pre"><h1>Compare' in page and 'href="../ranking/"' in page  # readable without JS
    sm = (out / "sitemap.xml").read_text(encoding="utf-8")
    assert f"<loc>{URL}compare/</loc><lastmod>2026-10-16</lastmod>" in sm and sm.count("<url>") == len(pages)
    assert "Compare cars" in (app / "index.html").read_text(encoding="utf-8")  # the build itself is left alone


def test_no_compare_page_unless_asked(tmp_path):
    out = tmp_path / "dist"
    pages = render(_site(tmp_path), out, URL, og=False)
    assert "compare/" not in pages and not (out / "compare").exists()
    assert "compare/" not in (out / "sitemap.xml").read_text(encoding="utf-8")


def test_compare_without_a_site_build_fails_before_touching_dist(tmp_path):
    site, out = _site(tmp_path), tmp_path / "dist"
    render(site, out, URL, og=False)
    (tmp_path / "empty").mkdir()
    for folder in ("missing", "empty"):
        with pytest.raises(FileNotFoundError, match=r"index\.html not found; run `npm ci && npm run build:site`"):
            render(site, out, URL, og=False, compare=tmp_path / folder)
    with pytest.raises(ValueError, match="not the site build"):  # `npm run build` writes to the same folder, for the API
        render(site, out, URL, og=False, compare=_app(tmp_path, base="/"))
    assert (out / "index.html").exists()


def test_render_compare_option(monkeypatch):
    from gt7bop import cli
    from gt7bop import render as render_module

    seen = {}
    monkeypatch.setattr(render_module, "render", lambda *a, **kw: seen.update(kw) or [])
    cli.main(["render", "--no-og"])
    assert "compare" not in seen
    cli.main(["render", "--no-og", "--compare", "web/dist"])
    assert seen["compare"] == cli.ROOT / "web" / "dist"

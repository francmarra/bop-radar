import json
import tomllib
from datetime import date
from pathlib import Path

import pytest

from gt7bop import series
from gt7bop.render import series_page
from gt7bop.tracks import track_id

ROOT = Path(__file__).resolve().parents[1]
TRACKS = ["One", "Two", "Three", "Four", "Five", "Six"]


def _index(*makers):
    """One Gr.3 car per maker, plus a Gr.4 car that must never be picked."""
    cars = [{"id": f"{m.lower()}-a", "name": f"{m} A", "maker": m} for m in makers]
    return {"generated": "2026-12-25", "groups": [{"id": "gr3", "cars": cars},
                                                  {"id": "gr4", "cars": [{"id": "gr4-car", "name": "X", "maker": makers[0]}]}]}


def _car(cid, score, lb=None):
    return {"id": cid, "score": score, "tier": "A", "model": score, "lb": lb}


def _tracks(scores: dict[str, list[float]], events=0):
    """scores: car id -> score on each of the six tracks."""
    return [{"id": track_id(name), "name": name, "set": "m",
             "groups": {"gr3": {"events": [{}] * events, "cars": [_car(cid, s[i]) for cid, s in scores.items()]}}}
            for i, name in enumerate(TRACKS)]


def _calendar(tmp_path, makers, tracks=TRACKS, extra=""):
    path = tmp_path / "series.toml"
    rounds = "".join(f'[[rounds]]\ndate = 2026-01-{10 + i}\ntrack = "{t}"\n' for i, t in enumerate(tracks))
    path.write_text(f"season = 2026\nbest_of = 5\nmakers = {json.dumps(makers)}\n{extra}\n{rounds}", encoding="utf-8")
    return path


def test_positions_and_average_of_the_best_five(tmp_path):
    scores = {"alfa-a": [.9, .9, .9, .9, .9, .1], "beta-a": [.8, .8, .8, .8, .1, .8], "gama-a": [.1, .1, .1, .1, .8, .9]}
    doc = series.build(_index("Alfa", "Beta", "Gama"), _tracks(scores, events=2), _calendar(tmp_path, ["Alfa", "Beta", "Gama"]))
    assert [m["maker"] for m in doc["makers"]] == ["Alfa", "Beta", "Gama"]
    assert [m["pos"] for m in doc["makers"]] == [1, 2, 3]
    alfa, beta, _ = doc["makers"]
    assert [r["pos"] for r in alfa["rounds"]] == [1, 1, 1, 1, 1, 3] and alfa["avg"] == 1.0  # the P3 is the one left out
    assert [r["pos"] for r in beta["rounds"]] == [2, 2, 2, 2, 3, 2] and beta["avg"] == 2.0
    assert alfa["rounds"][0] == {"id": "alfa-a", "name": "Alfa A", "pos": 1, "tier": "A", "real": False}
    assert doc["season"] == 2026 and doc["best_of"] == 5 and doc["generated"] == "2026-12-25"
    assert doc["rounds"][0] == {"n": 1, "date": "2026-01-10", "track": "One", "track_id": "one", "set": "m", "races": 2}


def test_a_brand_enters_with_its_best_car_there(tmp_path):
    index = _index("Alfa", "Beta")
    index["groups"][0]["cars"].append({"id": "alfa-b", "name": "Alfa B", "maker": "Alfa"})
    scores = {"alfa-a": [.9] * 5 + [.1], "alfa-b": [.2] * 5 + [.7], "beta-a": [.5] * 6}
    doc = series.build(index, _tracks(scores), _calendar(tmp_path, ["Alfa", "Beta"]))
    assert [r["id"] for r in doc["makers"][0]["rounds"]] == ["alfa-a"] * 5 + ["alfa-b"]
    assert [r["pos"] for r in doc["makers"][1]["rounds"]] == [2] * 6  # the second Alfa does not push Beta to P3


def test_measured_estimated_and_older_bop(tmp_path):
    tracks = _tracks({"alfa-a": [.9] * 6, "beta-a": [.5] * 6})
    tracks[0]["groups"]["gr3"]["cars"][0]["lb"] = {"laps": 10, "fresh": True}
    tracks[1]["groups"]["gr3"]["cars"][0]["lb"] = {"laps": 10, "fresh": False}
    tracks[2]["groups"]["gr3"]["cars"][0]["lb"] = {"laps": 10}  # data from before `fresh` existed
    rounds = series.build(_index("Alfa", "Beta"), tracks, _calendar(tmp_path, ["Alfa", "Beta"]))["makers"][0]["rounds"]
    assert [r["real"] for r in rounds] == [True, True, True, False, False, False]
    assert [r.get("old_bop") for r in rounds] == [None, True, None, None, None, None]


def test_ties_keep_the_track_page_order_then_the_name(tmp_path):
    # same score everywhere: the track page lists Beta first, so Beta is ahead there; equal averages: the smaller sum wins
    scores = {"beta-a": [.5] * 6, "alfa-a": [.5] * 6}
    doc = series.build(_index("Alfa", "Beta"), _tracks(scores), _calendar(tmp_path, ["Alfa", "Beta"]))
    assert [m["maker"] for m in doc["makers"]] == ["Beta", "Alfa"]
    # both average 1.4 over five tracks and 1.5 over six, so the name decides
    scores = {"beta-a": [.9, .9, .9, .1, .1, .1], "alfa-a": [.1, .1, .1, .9, .9, .9]}
    doc = series.build(_index("Alfa", "Beta"), _tracks(scores), _calendar(tmp_path, ["Alfa", "Beta"]))
    assert [(m["maker"], m["avg"]) for m in doc["makers"]] == [("Alfa", 1.4), ("Beta", 1.4)]


def test_equal_averages_are_split_by_all_six_rounds(tmp_path):
    # Beta and Gama both average 2.4 over their best five; Gama's worst round is better, so it goes ahead of Beta
    pos = {"Alfa": [1] * 6, "Beta": [2, 3, 2, 3, 2, 4], "Gama": [3, 2, 3, 2, 3, 2], "Zeta": [4, 4, 4, 4, 4, 3]}
    scores = {f"{m.lower()}-a": [1 - p / 10 for p in ps] for m, ps in pos.items()}
    doc = series.build(_index(*pos), _tracks(scores), _calendar(tmp_path, list(pos)))
    assert [(m["maker"], m["avg"]) for m in doc["makers"]] == [("Alfa", 1.0), ("Gama", 2.4), ("Beta", 2.4), ("Zeta", 3.8)]


def test_alias_and_left_out_makers(tmp_path):
    scores = {"amg-a": [.9] * 6, "beta-a": [.5] * 6, "hrc-a": [.7] * 6}
    cal = _calendar(tmp_path, ["Mercedes-AMG", "Beta"], extra='[aliases]\nAMG = "Mercedes-AMG"\n')
    doc = series.build(_index("AMG", "Beta", "HRC"), _tracks(scores), cal)
    assert [m["maker"] for m in doc["makers"]] == ["Mercedes-AMG", "Beta"]
    assert doc["makers"][1]["rounds"][0]["pos"] == 2  # HRC is not in the cup: it takes no position
    assert doc["left_out"] == [{"maker": "HRC", "cars": [{"id": "hrc-a", "name": "HRC A"}]}]


def test_mistakes_in_the_calendar_are_named(tmp_path):
    index, tracks = _index("Alfa", "Beta"), _tracks({"alfa-a": [.9] * 6, "beta-a": [.5] * 6})
    with pytest.raises(ValueError, match="round 2.*Twoo"):
        series.build(index, tracks, _calendar(tmp_path, ["Alfa"], ["One", "Twoo"]))
    with pytest.raises(ValueError, match="no Gr.3 car.*Lada"):
        series.build(index, tracks, _calendar(tmp_path, ["Alfa", "Lada"]))
    with pytest.raises(ValueError, match="no .*rounds"):
        series.build(index, tracks, _calendar(tmp_path, ["Alfa"], []))
    assert series.build(index, tracks, tmp_path / "missing.toml") is None


def test_committed_calendar_builds_on_the_committed_data():
    path = ROOT / "data" / "series.toml"
    cal = tomllib.loads(path.read_text(encoding="utf-8"))
    index, tracks = (json.loads((ROOT / "site" / "data" / f).read_text(encoding="utf-8")) for f in ("index.json", "tracks.json"))
    dates = [r["date"] for r in cal["rounds"]]
    assert all(isinstance(d, date) for d in dates) and dates == sorted(dates)
    assert len(set(cal["makers"])) == len(cal["makers"]) and cal["best_of"] <= len(dates)
    assert {track_id(r["track"]) for r in cal["rounds"]} <= {t["id"] for t in tracks}
    try:
        doc = series.build(index, tracks, path)
    except ValueError as e:
        pytest.skip(f"maker names changed upstream: {e}")  # the daily job runs these tests first; insights already warns
    n = len(cal["makers"])
    assert [m["pos"] for m in doc["makers"]] == list(range(1, n + 1))
    for i in range(len(dates)):
        assert sorted(m["rounds"][i]["pos"] for m in doc["makers"]) == list(range(1, n + 1))


def test_pre_rendered_page(tmp_path):
    scores = {"alfa-a": [.9] * 6, "beta-a": [.5] * 6, "hrc-a": [.7] * 6}
    index = _index("Alfa", "Beta", "HRC")
    index["groups"][0]["cars"][0]["name"] = "Alfa <A>"
    tracks = _tracks(scores)
    tracks[0]["groups"]["gr3"]["events"] = [{}]
    cal = _calendar(tmp_path, ["Alfa", "Beta"], extra="checked = 2026-12-25")
    page = series_page(series.build(index, tracks, cal), "2026-12-25", lambda n: f"{n}.png")
    assert page["path"] == "series/" and "2026" in page["description"] and "Alfa, Beta" in page["description"]
    body = page["body"]
    assert "<h1>World Series by brand</h1>" in body and "Alfa &lt;A&gt;" in body and "<A>" not in body
    assert 'href="track/one/gr3/"' in body and "track/two/" not in body  # only tracks with races are pre-rendered
    assert "2027 calendar" in body and "2026-12-25" in body and "HRC" in body
    assert "not that season's results" in body.replace("&#x27;", "'")
    assert body.count("<tr>") == 3
    assert series_page(None, "2026-12-25", lambda n: n) is None

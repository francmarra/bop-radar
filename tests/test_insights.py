import json

from gt7bop import insights


def _root(tmp_path):
    d = tmp_path / "site" / "data"
    (d / "updates").mkdir(parents=True)
    for f, doc in (("index.json", {"groups": [], "updates": []}), ("tracks.json", []), ("week.json", {"weeks": []})):
        (d / f).write_text(json.dumps(doc), encoding="utf-8")
    return d


def test_a_failing_insight_keeps_the_previous_file_and_warns(tmp_path, monkeypatch):
    d = _root(tmp_path)
    (d / "meta.json").write_text('{"old": 1}', encoding="utf-8")

    def boom(*a):
        raise ValueError("bad data")

    monkeypatch.setattr(insights.meta, "build", boom)
    monkeypatch.setattr(insights.series, "build", lambda *a: {"season": 2026})
    lines = []
    assert insights.update(tmp_path, lines.append) == ["series.json"]
    assert json.loads((d / "meta.json").read_text(encoding="utf-8")) == {"old": 1}
    assert lines[0].startswith("warning: insights: kept previous meta.json (ValueError: bad data)")


def test_nothing_to_say_writes_nothing(tmp_path, monkeypatch):
    d = _root(tmp_path)
    monkeypatch.setattr(insights.meta, "build", lambda *a: None)
    monkeypatch.setattr(insights.series, "build", lambda *a: None)
    assert insights.update(tmp_path, lambda _: None) == []
    assert not (d / "meta.json").exists()


def test_a_strong_car_without_a_match_is_reported(tmp_path, monkeypatch):
    _root(tmp_path)
    cars = [{"id": None, "name": "HRC Prelude", "share": 46}, {"id": "a", "name": "A", "share": 40}]
    monkeypatch.setattr(insights.meta, "build", lambda *a: {"groups": {"gr3": {"months": [{"cars": cars}]}}, "nerf": {}})
    monkeypatch.setattr(insights.series, "build", lambda *a: None)
    lines = []
    insights.update(tmp_path, lines.append)
    assert lines[0] == 'warning: insights: "HRC Prelude" is on the leaderboards but matches none of our cars yet'

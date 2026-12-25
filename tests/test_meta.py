from datetime import date

import pytest

from gt7bop import meta

TODAY = date(2026, 3, 20)


def _car(i: str) -> dict:
    return {"id": i, "name": i.upper(), "maker": "Maker"}


def _index(updates=(), new_cars=None, gr3="abcd", gr4="xyz") -> dict:
    index = {"groups": [{"id": "gr1", "cars": [_car("p")]}, {"id": "gr3", "cars": [_car(f"car-{i}") for i in gr3]},
                        {"id": "gr4", "cars": [_car(f"car-{i}") for i in gr4]}],
             "updates": [{"version": v, "date": d, "counts": {g: {} for g in groups}} for v, d, groups in updates]}
    return index if new_cars is None else {**index, "new_cars": new_cars}


def _race(day: str, laps: dict, group="gr3", race="B") -> dict:
    return {"date": day, "race": race, "group": group,
            "cars": [{"name": f"Maker CAR-{i.upper()}" if len(i) == 1 else i, "top100": n} for i, n in laps.items()]}


def _detail(version: str, groups: dict) -> dict:
    return {version: {"version": version, "groups": {g: [{"id": f"car-{i}", "verdict": v} for i, v in cars.items()] for g, cars in groups.items()}}}


def test_months_newest_first_with_shares_of_every_recorded_lap():
    index = _index([("1.72", "2026-02-26", ["gr3"]), ("1.71", "2026-02-05", ["gr3", "gr4"]), ("1.70", "2026-02-01", ["gr1"])])
    events = [_race("2026-03-02", {"b": 100}), _race("2026-02-09", {"a": 20, "b": 70, "Unknown Car": 10}), _race("2026-02-02", {"a": 90, "c": 0, "b": 5})]
    doc = meta.build(index, events, None, {**_detail("1.72", {}), **_detail("1.71", {})}, TODAY)
    g = doc["groups"]["gr3"]
    assert doc["generated"] == "2026-03-20" and set(doc["groups"]) == {"gr3"}
    assert (g["races"], g["since"], g["leaders"]) == (3, "2026-02-02", 2)
    march, feb = g["months"]
    assert march == {"month": "2026-03", "races": 1, "partial": True, "bop": [], "cars": [{"id": "car-b", "name": "CAR-B", "share": 100}]}
    assert (feb["month"], feb["races"], feb["partial"], feb["bop"]) == ("2026-02", 2, False, ["1.71", "1.72"])
    # 110 and 75 of 195 laps: the unknown car keeps its leaderboard name; a car without a top-100 lap is not listed
    assert [(c["id"], c["name"], c["share"]) for c in feb["cars"]] == [("car-a", "CAR-A", 56), ("car-b", "CAR-B", 38), (None, "Unknown Car", 5)]


def test_at_most_five_cars_and_nothing_at_zero_percent():
    laps = {"a": 300, "b": 200, "c": 100, "d": 90, "e": 80, "f": 70, "g": 1}
    doc = meta.build(_index(gr3="abcdefg"), [_race("2026-03-02", laps)], None, {}, TODAY)
    assert [c["id"] for c in doc["groups"]["gr3"]["months"][0]["cars"]] == ["car-a", "car-b", "car-c", "car-d", "car-e"]
    doc = meta.build(_index(), [_race("2026-03-02", {"a": 999, "b": 1})], None, {}, TODAY)
    assert [c["id"] for c in doc["groups"]["gr3"]["months"][0]["cars"]] == ["car-a"]


def test_cars_with_the_same_share_both_led_the_month():
    doc = meta.build(_index(), [_race("2026-03-02", {"b": 40, "a": 40, "c": 20})], None, {}, TODAY)
    g = doc["groups"]["gr3"]
    assert g["leaders"] == 2 and [c["id"] for c in g["months"][0]["cars"]] == ["car-a", "car-b", "car-c"]


@pytest.mark.parametrize(("month", "today", "running"), [
    ("2026-12", date(2026, 12, 25), True),
    ("2026-12", date(2027, 1, 3), True),  # the week of 28 December is still being raced
    ("2026-12", date(2027, 1, 4), False),
    ("2026-05", date(2026, 5, 31), True),  # ends on a Sunday
    ("2026-05", date(2026, 6, 1), False),
])
def test_a_month_runs_until_its_last_race_week_is_over(month, today, running):
    assert meta._running(month, today) is running


def test_nothing_to_say_without_races_in_these_classes():
    assert meta.build(_index(), [_race("2026-03-02", {"p": 100}, group="gr1")], None, {}, TODAY) is None


UPDATES = [("1.72", "2026-03-01", ["gr3"]), ("1.71", "2026-02-01", ["gr3"]), ("1.9", "2026-01-01", ["gr3", "gr4"])]


def _nerf(events, details, week=None, new_cars=None):
    return meta.build(_index(UPDATES, new_cars), events, week, details, TODAY)["nerf"]


def test_backtest_counts_top_cars_and_the_whole_class_before_each_update():
    events = [
        _race("2026-01-05", {"a": 60, "b": 31, "c": 9}), _race("2026-01-12", {"a": 60, "b": 30, "c": 10}),  # c: 9.5 %, not a case
        _race("2026-01-05", {"x": 100}, "gr4", "C"), _race("2026-01-31", {"x": 90, "y": 10}, "gr4", "C"),  # y: 5 %
        _race("2026-02-01", {"d": 100})]  # the day of the update counts for the next window, alone there: skipped
    details = {**_detail("1.71", {"gr3": {"a": "nerf", "b": "buff", "c": "nerf"}}), **_detail("1.72", {"gr3": {"d": "nerf"}})}
    n = _nerf(events, details)
    # Gr.4 was not in 1.71: x counts as not made slower
    assert {k: n[k] for k in ("threshold", "updates", "cases", "slower", "all_cases", "all_slower")} == {
        "threshold": 10, "updates": 1, "cases": 3, "slower": 1, "all_cases": 7, "all_slower": 2}


def test_backtest_leaves_out_cars_that_were_not_in_the_game_yet():
    events = [_race("2026-01-05", {"a": 100}), _race("2026-01-12", {"a": 80, "d": 20})]
    details = {**_detail("1.71", {"gr3": {"a": "nerf"}}), **_detail("1.72", {})}
    new = [{"version": "1.72", "date": "2026-03-01", "groups": {"gr3": [{"id": "car-c", "name": "C"}]}},
           {"version": "1.71", "date": "2026-02-01", "groups": {"gr3": [{"id": "car-d", "name": "D"}]}},
           {"version": "1.10", "date": "2026-01-08", "groups": {"gr3": [{"id": "car-b", "name": "B"}]}}]
    n = _nerf(events, details, new_cars=new)
    assert (n["cases"], n["slower"], n["all_cases"], n["all_slower"]) == (1, 1, 2, 1)  # a and b
    assert _nerf(events, details)["all_cases"] == 4  # an index without new_cars still works


def _week(races, label="this"):
    return {"weeks": [{"label": label, "races": [{"race": r, "start": d, "group": g, "cars": [
        {"id": f"car-{i}", "source": s, **({"share": n} if s == "live" else {})} for i, n in cars.items()]} for r, d, g, s, cars in races]}]}


def test_watch_joins_stored_races_with_the_running_ones_once():
    events = [_race("2026-03-02", {"a": 50, "b": 41, "c": 9}), _race("2026-02-23", {"d": 100})]
    week = _week([("B", "2026-03-02", "gr3", "live", {"a": 50, "b": 41}),  # stored already
                  ("C", "2026-03-09", "gr3", "live", {"a": 81, "c": 11, "b": 8}),
                  ("A", "2026-03-09", "gr4", "live", {"x": 100})])
    w = _nerf(events, {**_detail("1.71", {}), **_detail("1.72", {})}, week)["watch"]
    assert (w["since"], w["date"]) == ("1.72", "2026-03-01")
    assert w["groups"] == {"gr3": {"races": 2, "cars": [  # one Gr.4 race is too few: the class is left out
        {"id": "car-a", "name": "CAR-A", "share": 66}, {"id": "car-b", "name": "CAR-B", "share": 24}, {"id": "car-c", "name": "CAR-C", "share": 10}]}}


def test_watch_ignores_races_without_measured_shares():
    details = {**_detail("1.71", {}), **_detail("1.72", {})}
    events = [_race("2026-03-02", {"a": 100})]
    for week in (_week([("C", "2026-03-09", "gr3", "real", {"a": 0})]), _week([("C", "2026-03-09", "gr3", "live", {"a": 90})], "next"),
                 _week([("C", None, "gr3", "live", {"a": 90})]), {"weeks": []}, None):
        assert _nerf(events, details, week)["watch"]["groups"] == {}


def test_no_updates_no_watch():
    n = meta.build(_index(), [_race("2026-03-02", {"a": 100})], None, {}, TODAY)["nerf"]
    assert n["cases"] == 0 and "watch" not in n


def test_a_car_we_cannot_match_keeps_its_place_under_its_leaderboard_name():
    """On 15 Dec 2026 the Prelude led Gr.3 for days before our data knew it: the next car must not be crowned instead."""
    events = [_race("2026-03-02", {"a": 30, "HRC BRAND NEW": 60, "b": 10})]
    doc = meta.build(_index(UPDATES), events, None, {v: {"groups": {}} for v, _, _ in UPDATES}, TODAY)
    g = doc["groups"]["gr3"]
    assert g["months"][0]["cars"] == [{"id": None, "name": "HRC BRAND NEW", "share": 60}, {"id": "car-a", "name": "CAR-A", "share": 30},
                                      {"id": "car-b", "name": "CAR-B", "share": 10}]
    assert g["leaders"] == 1 and meta.unmatched(doc) == ["HRC BRAND NEW"]
    small = meta.build(_index(), [_race("2026-03-02", {"a": 95, "HRC BRAND NEW": 5})], None, {}, TODAY)
    assert meta.unmatched(small) == []  # too few laps to matter


def test_the_watch_reads_the_whole_board_and_survives_an_old_week():
    last = UPDATES[0] if UPDATES[0][1] > UPDATES[-1][1] else UPDATES[-1]
    race = {"race": "C", "start": "2026-12-28", "group": "gr3", "cars": [{"id": "car-a", "name": "CAR-A", "source": "live", "share": 20}]}
    board = [{"id": "car-a", "name": "CAR-A", "share": 20}, {"id": "car-b", "name": "CAR-B", "share": 45}, {"id": None, "name": "NEW", "share": 35}]
    events = [_race("2026-12-21", {"a": 100})]
    details = {v: {"groups": {}} for v, _, _ in UPDATES}
    def cars(r):
        week = {"weeks": [{"label": "this", "races": [r]}]}
        return meta.build(_index(UPDATES), events, week, details, TODAY)["nerf"]["watch"]["groups"]["gr3"]["cars"]
    assert last[1] < "2026-12-21"
    # the page lists five cars by pace; a popular slower one still counts
    assert [(c["id"], c["share"]) for c in cars({**race, "board": board})] == [("car-a", 60), ("car-b", 22), (None, 18)]
    # week.json from before a car was renamed: no KeyError, it keeps the name it had
    gone = {**race, "cars": [{"id": "gone", "name": "GONE", "source": "live", "share": 80}]}
    assert (None, "gone") in [(c["id"], c["name"]) for c in cars(gone)]

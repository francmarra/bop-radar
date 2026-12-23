from datetime import date

from gt7bop.tracks import CarMatcher, rate_combos, track_set, version_at


def test_track_set():
    assert track_set("24 Heures du Mans Racing Circuit") == "h"
    assert track_set("Autodrome Lago Maggiore - Centre") == "l"
    assert track_set("Autodrome Lago Maggiore - Full Course Reverse") == "m"
    assert track_set("Sardegna - Road Track - B") == "l"
    assert track_set("Circuit de Spa-Francorchamps") == "m"


CARS = [
    {"id": "f-type", "name": "F-type Gr.3", "maker": "Jaguar", "fit": {"h": .5, "m": .6, "l": .4}, "changed_versions": {"h": ["1.70", "1.72"], "m": ["1.70"], "l": ["1.70"]}},
    {"id": "amg16", "name": "Mercedes-AMG GT3 '16", "maker": "AMG", "fit": {"h": .9, "m": .9, "l": .9}, "changed_versions": {"h": [], "m": [], "l": []}},
]


def test_matcher():
    m = CarMatcher(CARS)
    assert m.match("Jaguar F-type Gr.3")["id"] == "f-type"
    assert m.match("Mercedes-AMG GT3 '16")["id"] == "amg16"
    assert m.match("Nissan GT-R") is None


def test_version_at():
    assert version_at("2026-07-01", [("1.70", "2026-06-11"), ("1.71", "2026-08-20")]) == "1.70"


def test_leaderboard_beats_model():
    ev = {"date": "2026-10-05", "race": "B", "track": "Circuit de Spa-Francorchamps", "group": "gr3", "board": "x",
          "tyres": ["RM"], "fuel": "x1", "tyre_wear": "x1",
          "cars": [{"name": "Jaguar F-type Gr.3", "gap_pct": 0.0, "laps": 50, "top100": 40}]}
    groups = {"gr3": {"versions": [("1.71", "2026-08-20")], "cars": CARS}}
    spa = next(t for t in rate_combos([ev], groups, today=date(2026, 10, 16)) if t["id"] == "circuit-de-spa-francorchamps")
    cars = spa["groups"]["gr3"]["cars"]
    assert cars[0]["id"] == "f-type" and cars[0]["lb"]["events"] == 1  # proven pace beats a better model fit
    assert cars[1]["lb"] is None


def test_a_bop_change_only_ages_races_on_the_track_type_it_changed():
    ev = {"date": "2026-10-05", "race": "B", "group": "gr3", "board": "x", "tyres": [], "fuel": "", "tyre_wear": "",
          "cars": [{"name": "Jaguar F-type Gr.3", "gap_pct": 0.0, "laps": 50, "top100": 40}]}
    groups = {"gr3": {"versions": [("1.71", "2026-08-20"), ("1.72", "2026-10-15")], "cars": CARS}}  # 1.72 changed fast tracks only
    combos = {t["id"]: t for t in rate_combos([{**ev, "track": "Suzuka Circuit"}, {**ev, "track": "Autodromo Nazionale Monza"}],
                                              groups, today=date(2026, 10, 5))}
    lb = {tid: next(c["lb"] for c in combos[tid]["groups"]["gr3"]["cars"] if c["id"] == "f-type") for tid in ("suzuka-circuit", "autodromo-nazionale-monza")}
    assert (lb["suzuka-circuit"]["fresh"], lb["suzuka-circuit"]["weight"]) == (True, 1.0)
    assert (lb["autodromo-nazionale-monza"]["fresh"], lb["autodromo-nazionale-monza"]["weight"]) == (False, 0.4)


def test_week_page_rejects_unsafe_values():
    from gt7bop.leaderboards import parse_week_page
    card = ('<article class="daily-race-card is-expired"><span class="daily-letter">B</span>'
            '<span class="daily-category ">Gr.3</span><h2 title="Spa">Spa</h2>'
            '<div><span>BoP</span><strong>On</strong></div><button data-board="{b}"></button>'
            '<a class="daily-card-link" href="{u}"></a></article>')
    ok = card.format(b="p_rt_1_001", u="/daily/leaderboard?event=AbC=")
    bad = card.format(b="../../evil", u="//evil.com/x") + card.format(b="p_rt_2_001", u="https://evil.com/?event=a")
    assert [e["board"] for e in parse_week_page(ok + bad)] == ["p_rt_1_001"]

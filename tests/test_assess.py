from gt7bop.assess import assess_group, percentile, tier
from gt7bop.build import build_group
from gt7bop.parse import CarRow, Comparison


def m(pp, ps, kg):
    return {"pp": pp, "power_ps": ps, "weight_kg": kg, "ps_per_t": round(ps / kg * 1000, 1),
            "torque_kgfm": 40, "rotg_60": 1.2, "rotg_120": 1.3, "rotg_240": 1.6, "acc_100_150": 3.0}


def comps():
    a1 = CarRow("A", "FR", m(680, 450, 1300), m(682, 455, 1300))
    b1 = CarRow("B", "4WD", m(670, 440, 1250), m(670, 440, 1250))
    return [
        Comparison("1.70", "2026-06-11", "1.71", "2026-08-20", sets={"m": {"Car A": a1, "Car B": b1}}),
        Comparison("1.69", "2026-04-23", "1.70", "2026-06-11", note="No changes"),
        Comparison("1.68", "2026-03-12", "1.69", "2026-04-23", sets={"h": {"Car A": CarRow(
            "A", "FR", m(681, 450, 1310), m(680, 450, 1300))}, "m": {"Car A": CarRow(
            "A", "FR", m(681, 450, 1310), m(680, 450, 1300))}}),
    ]


def test_percentile_and_tier():
    assert percentile(3, [1, 2, 3]) == 1.0
    assert percentile(1, [1, 2, 3], higher_better=False) == 1.0
    assert tier(1, 20) == "S" and tier(20, 20) == "C"


def test_history_carries_forward_and_fills_sets():
    hist = build_group("gr3", comps())
    a = hist.cars["Car A"]
    assert [v for v, _ in hist.versions] == ["1.68", "1.69", "1.70", "1.71"]
    assert a.states["1.70"] == a.states["1.69"]  # "No changes" carries the state forward
    assert a.states["1.69"]["l"]["power_ps"] == 450  # first seen: mid table fills missing sets
    assert a.states["1.71"]["l"]["power_ps"] == 450  # set absent from an update keeps its values
    assert a.states["1.71"]["m"]["power_ps"] == 455
    assert a.changed == {"1.69": {"h", "m"}, "1.71": {"m"}}  # per set: the slow-track BoP never moved


def test_table_left_over_from_the_version_before():
    """Gr.4 1.72: the page said "High / Mid / Low-speed are common" but its Mid-speed table was still the 1.71 one."""
    def table(old, new):
        return {"Car A": CarRow("A", "FR", m(*old), m(*new))}

    v171, v172 = table((611, 309, 1130), (631, 309, 1130)), table((631, 309, 1130), (623, 302, 1190))
    same = table((623, 302, 1190), (623, 302, 1190))
    before = Comparison("1.70", "2026-06-11", "1.71", "2026-08-20", sets={"h": v171, "m": v171, "l": v171})
    after = Comparison("1.72", "2026-10-15", "1.73", "2026-12-10", sets={"h": same, "m": same, "l": same})
    update = Comparison("1.71", "2026-08-20", "1.72", "2026-10-15",
                        sets={"h": v172, "m": table((611, 309, 1130), (631, 309, 1130)), "l": v172}, shared={"m": v172, "l": v172})
    a = build_group("gr4", [after, update, before]).cars["Car A"]
    assert a.states["1.72"]["m"]["weight_kg"] == 1190  # the shared table, not the left-over one
    assert a.changed["1.72"] == {"h", "m", "l"} and "1.73" not in a.changed  # and 1.73 changed nothing

    update.shared = {}  # the page does not say: keep the values the set had
    a = build_group("gr4", [update, before]).cars["Car A"]
    assert a.states["1.72"]["m"]["weight_kg"] == 1130 and a.changed["1.72"] == {"h", "l"}


def test_verdict_and_summary():
    out = assess_group(build_group("gr3", comps()))
    last = out["Car A"][-1]
    assert last["v"] == "1.71" and last["verdict"] == "buff"
    assert last["delta"]["power_ps"] == 5
    assert last["sets"]["m"]["rank"] == 1
    assert last["summary"].startswith("Buff (+5 PS)")
    assert out["Car A"][-2]["verdict"] == "unchanged"


def test_verdict_without_ps_per_t():
    old = {k: v for k, v in m(680, 450, 1300).items() if k != "ps_per_t"}
    new = {k: v for k, v in m(684, 474, 1340).items() if k != "ps_per_t"}  # +24 PS +40 kg = more PS/t
    cs = [Comparison("1.70", "2026-06-11", "1.71", "2026-08-20", sets={"m": {"Car A": CarRow("A", "FR", old, new)}}),
          Comparison("1.69", "2026-04-23", "1.70", "2026-06-11", sets={"m": {"Car A": CarRow("A", "FR", old, old)}})]
    assert assess_group(build_group("gr3", cs))["Car A"][-1]["verdict"] == "buff"


def test_straight_rank_orders_by_0_1000_m_time():
    fast, slow = {**m(680, 450, 1300), "acc_1000": 21.9}, {**m(690, 440, 1250), "acc_1000": 22.4}
    cs = [Comparison("1.70", "2026-06-11", "1.71", "2026-08-20", sets={"m": {
        "Car A": CarRow("A", "FR", fast, fast), "Car B": CarRow("B", "4WD", slow, slow), "Car C": CarRow("C", "FR", m(1, 1, 1), m(1, 1, 1))}})]
    out = assess_group(build_group("gr3", cs))
    assert out["Car A"][-1]["sets"]["m"]["straight_rank"] == 1 and out["Car A"][-1]["sets"]["m"]["acc_1000"] == 21.9
    assert out["Car B"][-1]["sets"]["m"]["straight_rank"] == 2
    assert "straight_rank" not in out["Car C"][-1]["sets"]["m"]  # no time, no rank

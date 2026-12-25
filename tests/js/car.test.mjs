import test from "node:test";
import assert from "node:assert/strict";

globalThis.document = { getElementById: () => null };
const { t, setLang } = await import("../../site/js/i18n.js");
const { specSheet, techSheet, measuredLines, measuredTracks } = await import("../../site/js/pages/car.js");

test("specSheet shows the position and the five headline values", () => {
  const s = String(specSheet({ power_ps: 476, weight_kg: 1260, ps_per_t: 377.8, pp: 687.78, acc_1000: 22.29, straight_rank: 39, balance: "52:48" }, t,
    { rank: 11, tier: "A", of: 54, source: "Estimate", change: { v: "1.73", p: 0, w: -15 } }));
  for (const x of ["476", "1260", "377.8", "687.78", "22.29", "P39", "of 54", "Level A, estimate", "−15 kg</span> in 1.73", t("same")]) assert.ok(s.includes(x), x);
  assert.equal(s.match(/<dt/g).length, 6);
  assert.ok(!s.includes(t("balance")));
});

test("the compare button opens the comparator with this car, as a normal page load", async () => {
  const { shouldIntercept, compareLink } = await import("../../site/js/router.js");
  assert.equal(compareLink("en", ["genesis-gr-3"], "/bop-radar/"), "/bop-radar/compare/?ids=genesis-gr-3&lang=en");
  const a = { target: "", hasAttribute: () => false, href: "https://example.org/bop-radar/compare/?ids=genesis-gr-3" };
  assert.equal(shouldIntercept({ button: 0 }, a, "https://example.org", "/bop-radar/"), false);
});

test("techSheet shows balance and handling", () => {
  const s = String(techSheet({ balance: "47:53" }, { low: "N", high: "N" }, t));
  assert.ok(s.includes("47:53") && s.includes(`${t("neutral")} / ${t("neutral")}`));
});

test("specSheet renders missing values as a dash", () => {
  const s = String(specSheet({ power_ps: 476 }, t));
  assert.ok(s.includes("—"));
  assert.ok(!/undefined|NaN/.test(s));
});

test("setChange shows what one BoP did on one track type", async () => {
  const { setChange } = await import("../../site/js/pages/car.js");
  const st = (p, w) => ({ power_ps: p, weight_kg: w });
  const prev = { sets: { h: st(446, 1325), m: st(441, 1325) } }, e = { sets: { h: st(441, 1335), m: st(441, 1325) } };
  assert.ok(/−5 PS.*\+10 kg/.test(String(setChange(prev, e, "h"))));
  assert.ok(String(setChange(prev, e, "m")).includes(t("same")));
});

const SPA = { track: "spa", compound: "RS", fuel_pct_per_lap: 2.7, grip_loss_pct_per_lap: 0.4, laps: 8, sessions: 1, date: "2026-11-02" };

test("measuredLines writes the measured fuel and grip (EN)", () => {
  setLang("en");
  const s = String(measuredLines([SPA], t, "en", { spa: "Spa" }));
  assert.ok(s.includes("Measured · Spa, RS, x1: fuel 2.7 %/lap · grip −0.4 %/lap (8 laps)"), s);
});

test("measuredLines writes the measured fuel and grip (PT, decimal comma)", () => {
  setLang("pt");
  const s = String(measuredLines([SPA], t, "pt", { spa: "Spa" }));
  setLang("en");
  assert.ok(s.includes("Medido · Spa, RS, x1: consumo 2,7 %/volta · aderência −0,4 %/volta (8 voltas)"), s);
});

test("measuredLines leaves grip out when it is null, and capitalises unknown track ids", () => {
  const s = String(measuredLines([{ ...SPA, grip_loss_pct_per_lap: null, laps: 1 }], t, "en"));
  assert.ok(s.includes("Spa, RS, x1: fuel 2.7 %/lap (1 lap)"), s);
  assert.ok(!s.includes("grip"));
});

test("measuredLines is empty without measurements", () => {
  assert.equal(String(measuredLines(undefined, t, "en")), "");
  assert.equal(String(measuredLines([], t, "en")), "");
});

test("measuredLines escapes the track", () => {
  const s = String(measuredLines([{ ...SPA, track: "<b>x</b>" }], t, "en"));
  assert.ok(s.includes("&lt;b&gt;") && !s.includes("<b>x"));
});

test("measuredTracks counts tracks, not compounds", () => {
  assert.equal(measuredTracks([SPA, { ...SPA, compound: "RM" }, { ...SPA, track: "suzuka" }]), 2);
  assert.equal(measuredTracks(undefined), 0);
});

test("changeCell names the track types when a BoP changes them differently", async () => {
  const { changeCell } = await import("../../site/js/pages/car.js");
  const st = (p, w) => ({ power_ps: p, weight_kg: w });
  const prev = { sets: { h: st(446, 1325), m: st(441, 1325), l: st(441, 1325) } };
  const split = String(changeCell(prev, { sets: { h: st(441, 1325), m: st(446, 1325), l: st(441, 1325) } }));
  assert.ok(split.includes(t("set_m")) && split.includes(t("set_h")) && !split.includes(t("set_l")), split);
  const same = String(changeCell(prev, { sets: { h: st(451, 1335), m: st(446, 1335), l: st(446, 1335) } }));
  assert.ok(!same.includes(t("set_m")), same);
  assert.equal(String(changeCell(undefined, { delta: undefined })), "");
});

test("straightSheet shows the three times and the class position", async () => {
  const { straightSheet } = await import("../../site/js/pages/car.js");
  const s = String(straightSheet({ acc_400: 12.7, acc_1000: 22.37, acc_100_150: 3.22, straight_rank: 4 }, 52, t));
  for (const x of ["12.70", "22.37", "3.22", "P4", "52"]) assert.ok(s.includes(x), x);
  const none = String(straightSheet({}, 52, t));
  assert.ok(none.includes("—") && !/undefined|NaN|P\d/.test(none));
});

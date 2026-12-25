import test from "node:test";
import assert from "node:assert/strict";
import { t, setLang, I18N } from "../../site/js/i18n.js";
import { tyreName, rulesText, whyText, summaryText, carLink } from "../../site/js/week.js";

const race = { race: "C", track: "Daytona Road Course", group: "gr3", kind: "bop", tyres: ["RH", "RS"], fuel: "x2", tyre_wear: "x5",
  cars: [{ id: "a", name: "Car A" }, { id: "b", name: "Car B" }, { id: "c", name: "Car C" }, { id: "d", name: "Car D" }] };
const index = { groups: [{ id: "gr3", cars: [{ id: "f-type", name: "F-type Gr.3" }] }] };

test("rules in words (EN)", () => {
  setLang("en");
  assert.equal(rulesText(race, t), "Tyres: Racing Hard and Racing Soft, Fuel ×2, Tyre wear ×5");
  assert.equal(rulesText({ tyres: ["RM"], fuel: "x1", tyre_wear: "x1" }, t), "Tyres: Racing Medium");
  assert.equal(tyreName("ZZ", t), "ZZ");
});
test("rules in words (PT)", () => {
  setLang("pt");
  assert.equal(rulesText(race, t), "Pneus: Corrida Duros e Corrida Macios, Combustível ×2, Desgaste ×5");
  setLang("en");
});
test("why text", () => {
  setLang("en");
  assert.equal(whyText({ strengths: ["low-speed cornering"], saves_tyres: true }, t), "low-speed cornering; saves tyres");
  assert.equal(whyText({ strengths: [], saves_tyres: false }, t), "");
});
test("copy summary", () => {
  setLang("en");
  assert.equal(summaryText(race, "https://x/#/week", t), "GT7 Daily Race C · Daytona Road Course · Gr.3 → best: Car A, Car B, Car C — bop-radar: https://x/#/week");
  assert.equal(summaryText({ race: "A", track: "Red Bull Ring", group: null, kind: "one-make", cars: [] }, "u", t), "GT7 Daily Race A · Red Bull Ring — bop-radar: u");
});
test("car links only for known cars, always escaped", () => {
  assert.match(String(carLink(index, { id: "f-type", name: "F-type Gr.3" })), /^<a href="[^"]*\/car\/f-type\/">F-type Gr.3<\/a>$/);
  assert.match(String(carLink(index, "F-type Gr.3")), /<a href="[^"]*\/car\/f-type\/">/);
  assert.equal(String(carLink(index, "Red Bull X2014 <b>")), "Red Bull X2014 &lt;b&gt;");
});
test("week strings exist in EN and PT", () => {
  for (const k of ["nav_week", "week_title", "this_week", "next_week", "top5", "best_bet", "see_guide", "src_live", "src_real", "src_est", "one_make", "other_race", "tbd_race", "next_empty", "no_track_data", "copy", "copied", "saves_tyres", "help_fuel_x", "help_wear_x", "term_fuel_x", "term_wear_x", "week_strip"])
    for (const l of ["en", "pt"]) assert.ok(I18N[l][k], `${l}.${k}`);
});

import { isStale } from "../../site/js/week.js";
test("guide older than a week is stale", () => {
  assert.equal(isStale("2026-10-01", new Date("2026-10-16")), true);
  assert.equal(isStale("2026-10-12", new Date("2026-10-16")), false);
  assert.equal(isStale("garbage", new Date("2026-10-16")), true);
});

test("race headings count the cars and name a class the radar does not cover", () => {
  assert.equal(I18N.en.top5(4), "Top 4 cars");
  assert.equal(I18N.en.top5(1), "Top 1 car");
  assert.equal(I18N.pt.top5(4), "Os 4 melhores carros");
  assert.match(I18N.en.other_class("SF"), /SF cars.*Gr\.1–4/);
  assert.match(I18N.pt.other_class("SF"), /carros SF.*Gr\.1–4/);
});

import { trackLink } from "../../site/js/week.js";
test("race track links to its track page only when known, always escaped", () => {
  assert.match(String(trackLink({ track: "Spa", track_id: "spa", group: "gr3" })), /^<a href="[^"]*\/track\/spa\/gr3\/">Spa<\/a>$/);
  assert.equal(String(trackLink({ track: "Nowhere <b>", track_id: null, group: "gr3" })), "Nowhere &lt;b&gt;");
  assert.equal(String(trackLink({ track: "Suzuka", track_id: "suzuka", group: null })), "Suzuka"); // SF race: no Gr. page
});

test("track list counts events in singular and plural", () => {
  assert.equal(I18N.en.with_data(1), "1 leaderboard event");
  assert.equal(I18N.pt.with_data(3), "3 eventos com leaderboard");
});

import { weekTabs, classOptions, carFacts, gapNotes } from "../../site/js/week.js";
test("weeks are told apart by date only when the preview has two of them", () => {
  setLang("en");
  const next = { label: "next", start: "2026-12-28", races: [] }, after = { label: "after", start: "2027-01-04", races: [] };
  assert.deepEqual(weekTabs([{ label: "this", races: [] }, next], t, "en"), [{ id: "this", text: "This week" }, { id: "next", text: "Next week" }]);
  assert.deepEqual(weekTabs([{ label: "this", races: [] }, next, after], t, "en"),
    [{ id: "this", text: "This week" }, { id: "next", text: "28 Dec", of: "Week of" }, { id: "after", text: "4 Jan", of: "Week of" }]);
  setLang("pt");
  assert.deepEqual(weekTabs([{ label: "this", races: [] }, next, after], t, "pt").map((x) => x.text), ["Esta semana", "28/12", "04/01"]);
  setLang("en");
  assert.deepEqual(weekTabs([], t, "en").map((x) => x.id), ["this", "next"]); // both are always offered
});
test("a preview race offers the classes it has cars for, Gr.3 first", () => {
  const cars = [{ id: "a", name: "A" }];
  assert.deepEqual(classOptions({ by_class: { gr4: cars, gr3: cars } }).map(([g]) => g), ["gr3", "gr4"]);
  assert.deepEqual(classOptions({ by_class: { gr3: [], gr4: cars } }).map(([g]) => g), ["gr4"]);
  assert.deepEqual(classOptions({}), []); // unknown track, or data from before by_class
});
test("car facts: drivetrain and where the pick comes from", () => {
  setLang("en");
  assert.equal(carFacts({ drivetrain: "FF", source: "live", share: 2 }, t), "FF · 2% of the top 100");
  assert.equal(carFacts({ drivetrain: "4WD", source: "real", laps: 40 }, t), "4WD · Earlier races (40\u00a0laps)");
  assert.equal(carFacts({ source: "estimate", laps: null }, t), "Estimate"); // old data has no drivetrain
});
test("the gap legend only shows with a measured gap in sight", () => {
  assert.deepEqual(gapNotes([{ cars: [{ source: "live", gap_s: 0 }] }]), ["wk_gap_note"]);
  assert.deepEqual(gapNotes([{ cars: [], by_class: { gr3: [{ source: "real", gap_s: 0.4 }] } }]), ["wk_gap_note", "order_note"]); // blended with our estimate
  assert.deepEqual(gapNotes([{ cars: [{}], alternatives: [{ source: "real", gap_s: 0.4 }] }, {}]), []); // alternatives show no gap
});
test("a preview race links its track to the first class with cars", () => {
  assert.match(String(trackLink({ track: "Spa", track_id: "spa", group: null, by_class: { gr3: [{}] } })), /\/track\/spa\/gr3\//);
});
test("the copied summary stays about the main cars", () => {
  assert.ok(!summaryText({ ...race, alternatives: [{ id: "z", name: "Car Z" }] }, "u", t).includes("Car Z"));
});

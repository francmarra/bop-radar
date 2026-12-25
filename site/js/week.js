/* Texts for the Daily Race guide. DOM-free: helpers return plain text, except carLink (Html). */
import { fold, html } from "./format.js";
import { BASE } from "./router.js";

const TYRES = ["RH", "RM", "RS", "IM", "W", "CH", "CM", "CS", "SH", "SM", "SS"];
const mult = (s) => parseFloat(String(s ?? "").replace(/[^\d.]/g, "")) || 1;
export const groupName = (g) => (/^gr\d$/.test(g ?? "") ? "Gr." + g.slice(2) : "");

export const tyreName = (code, t) => (TYRES.includes(code) ? t("tyre_" + code) : String(code ?? ""));

export function rulesText(race, t) {
  const parts = [];
  if (race.tyres?.length) parts.push(t("rules_tyres", race.tyres.map((c) => tyreName(c, t)).join(` ${t("and")} `)));
  if (mult(race.fuel) !== 1) parts.push(t("rules_fuel", mult(race.fuel)));
  if (mult(race.tyre_wear) !== 1) parts.push(t("rules_wear", mult(race.tyre_wear)));
  return parts.join(", ");
}

export function whyText(why, t) {
  const tr = t("tr") || {};
  const bits = (why?.strengths ?? []).map((s) => tr[s] ?? s);
  if (why?.saves_tyres) bits.push(t("saves_tyres"));
  return bits.join("; ");
}

export function summaryText(race, url, t) {
  const head = ["GT7 Daily Race " + race.race, race.track, groupName(race.group)].filter(Boolean).join(" · ");
  const best = race.kind === "bop" && race.cars?.length ? ` → ${t("summary_best")}: ${race.cars.slice(0, 3).map((c) => c.name).join(", ")}` : "";
  return `${head}${best} — bop-radar: ${url}`;
}

// car: {id, name} from week.json, or a plain name (one-make races)
export function findCar(index, car) {
  const name = typeof car === "string" ? car : car?.name ?? "";
  const all = index.groups.flatMap((g) => g.cars);
  return all.find((c) => typeof car !== "string" && c.id === car?.id) || all.find((c) => fold(c.name) === fold(name));
}

export function carLink(index, car) {
  const name = typeof car === "string" ? car : car?.name ?? "";
  const hit = findCar(index, car);
  return hit ? html`<a href="${BASE}car/${encodeURIComponent(hit.id)}/">${name}</a>` : html`${name}`;
}

// where a pick comes from, with its drivetrain when known ("FF · 2% of the top 100")
export const sourceOf = (c, t) => (c.source === "live" ? t("src_live", c.share) : c.source === "real" ? t("src_real", c.laps) : t("src_est"));
export const carFacts = (c, t) => [c.drivetrain, sourceOf(c, t)].filter(Boolean).join(" · ");

// a preview race: the track is known, the class is not -> [group, best cars] for each class it can be
export const classOptions = (r) => ["gr3", "gr4"].map((g) => [g, r.by_class?.[g] ?? []]).filter(([, cars]) => cars.length);

// legend for the gaps on show; a live board is ordered by pace alone, the history also by our estimate.
// Alternatives are left out: their gap comes from another race, so the page does not show it
export function gapNotes(races) {
  const picks = races.flatMap((r) => [...(r.cars ?? []), ...classOptions(r).flatMap(([, cars]) => cars)]).filter((c) => typeof c.gap_s === "number");
  return [picks.length && "wk_gap_note", picks.some((c) => c.source === "real") && "order_note"].filter(Boolean);
}

// "Next week" is enough until the preview shows two weeks; then both go by date ("Week of" is hidden on phones)
export function weekTabs(weeks, t, lang) {
  const day = (d) => new Intl.DateTimeFormat(lang === "pt" ? "pt-PT" : "en-GB", { ...(lang === "pt" ? { day: "2-digit", month: "2-digit" } : { day: "numeric", month: "short" }), timeZone: "UTC" }).format(new Date(d));
  const after = weeks.find((w) => w.label === "after"), dated = (w) => ({ id: w.label, text: day(w.start), of: t("week_of") });
  const next = weeks.find((w) => w.label === "next");
  return [{ id: "this", text: t("this_week") }, ...(after ? [dated(next), dated(after)] : [{ id: "next", text: t("next_week") }])];
}

// the race's track page (best cars there for its class) for Gr.1-4 races on a known track; always escaped
export const trackLink = (r) => {
  const group = r.group || classOptions(r)[0]?.[0];
  return r.track_id && group ? html`<a href="${BASE}track/${encodeURIComponent(r.track_id)}/${encodeURIComponent(group)}/">${r.track}</a>` : html`${r.track}`;
};

// the Action runs daily; older than 7 days means scraping has been failing
export function isStale(generated, now = new Date()) {
  const t0 = Date.parse(generated);
  return !Number.isFinite(t0) || now - t0 > 7 * 24 * 3600 * 1000;
}

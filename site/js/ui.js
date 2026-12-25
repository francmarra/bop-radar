/* Shared HTML pieces that depend on the current language. */
import { t, I18N, lang, cap } from "./i18n.js";
import { html, num, signed, verdictHtml, levelName } from "./format.js";
export const app = document.getElementById("app");
export const verdict = (v) => verdictHtml(v, t);
export const dec = (v, d = 0) => (lang === "pt" ? num(v, d).replace(".", ",") : num(v, d)); // decimal comma in Portuguese
// seconds per lap off the reference pace, always signed; what rounds to zero is "+0.00 s"
export const gapSec = (s) => (typeof s === "number" ? `${Math.round(s * 100) < 0 ? "−" : "+"}${dec(Math.abs(s), 2)} s` : "");
const TIERS = ["S", "A", "B", "C"], SETS = ["h", "m", "l"], LEVELS = ["low", "medium", "high"];
export const tierBadge = (x) => (TIERS.includes(x) ? html`<span class="tier ${x}" title="${levelName(x, t)}" aria-label="${levelName(x, t)}">${x}</span>` : "");
export const setBadge = (s) => (SETS.includes(s) ? html`<span class="set ${s}" title="${t("set_" + s + "_long")}">${t("set_" + s)}</span>` : "");
export const deltaText = (d = {}) => {
  const chips = [signed(d.power_ps, " PS"), signed(d.weight_kg, " kg", true)].filter(Boolean);
  return html`${chips.length ? chips.map((c, i) => html`${i ? " " : ""}${c}`) : html`<span class="muted">${t("pp_only")}</span>`}${d.set ? html` <span class="muted">(${t("bop_of", t("set_" + d.set))})</span>` : ""}`;
};
export const level = (l) => (LEVELS.includes(l) ? t(l) : "—");
export const traitNames = (list) => (list?.length ? cap(list.map((s) => I18N[lang].tr[s] ?? s).join(", ")) : cap(t("none")));
export const fmtDate = (d, dateStyle = "medium") => {
  try { return new Intl.DateTimeFormat(lang === "pt" ? "pt-PT" : "en-GB", { dateStyle, timeZone: "UTC" }).format(new Date(d)); } catch { return d; }
};
// what a car's newest BoP did on one track type; when it left that type alone, on another one it did change (named)
export const lastDelta = (c, set) => {
  const d = c.last_change?.d ?? {}, s = d[set] ? set : ["m", "h", "l"].find((x) => d[x]);
  if (!s) return html`<span class="muted">${t("pp_only")}</span>`;
  const chips = [signed(d[s][0] || undefined, " PS"), signed(d[s][1] || undefined, " kg", true)].filter((x) => x !== "");
  return html`${chips.map((x, i) => html`${i ? " " : ""}${x}`)}${s === set ? "" : html` <small class="muted">${t("set_" + s).toLowerCase()}</small>`}`;
};

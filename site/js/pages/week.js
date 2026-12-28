import { t, lang } from "../i18n.js";
import { link, BASE } from "../router.js";
import { html, raw, info } from "../format.js";
import { load, store } from "../data.js";
import { app, dec, fmtDate, gapSec } from "../ui.js";
import { rulesText, whyText, summaryText, carLink, findCar, isStale, trackLink, groupName, sourceOf, carFacts, classOptions, gapNotes, weekTabs } from "../week.js";
import { carRow } from "../row.js";

let shown = "this";
const pageUrl = () => location.origin + link("week/");
export const classLabel = (r) => (r.group ? "Gr." + r.group.slice(2) : r.kind === "one-make" ? t("one_make_label") : r.category);
const carId = (c) => findCar(store.index, c)?.id ?? c?.id ?? "";
export const srcText = (c) => sourceOf(c, t);
const carHref = (c) => (carId(c) ? `${BASE}car/${encodeURIComponent(carId(c))}/` : "");
const isMult = (x) => (parseFloat(String(x ?? "").replace(/[^\d.]/g, "")) || 1) !== 1;

// levels: false for a preview race, where the three cars are always top level
const carRows = (cars, levels = true) => html`<div class="rows">${cars.map((c, i) => carRow({ href: carHref(c), id: carId(c), name: c.name, sub: carFacts(c, t), pos: i + 1, tier: levels ? c.tier : null, estimate: levels && c.source === "estimate", grey: c.source === "estimate",
  end: typeof c.gap_s === "number" ? html`<span class="num">${gapSec(c.gap_s)}</span>` : "" }))}</div>`;

// no position, level or gap here: those come from other races and would read as this week's order
const altRows = (cars) => html`<div class="alts"><h3>${t("alt_title")}</h3><p class="muted small">${t("alt_note")}</p>
  <div class="rows">${cars.map((c) => carRow({ href: carHref(c), id: carId(c), name: c.name, sub: carFacts(c, t), grey: c.source === "estimate" }))}</div></div>`;

function body(r) {
  if (r.kind === "bop") {
    const cars = r.cars ?? [], alts = r.alternatives ?? [];
    if (!cars.length && !alts.length) return html`<p class="muted">${t("no_track_data")}</p>`;
    const why = cars.filter((c) => whyText(c.why, t));
    return html`${cars.length ? html`<h3 class="sr">${t("top5", cars.length)}</h3>${carRows(cars)}` : ""}
      ${why.length ? html`<details class="why-rules"><summary>${t("why_rules")}</summary><ul>${why.map((c) => html`<li><b>${c.name}</b>: ${whyText(c.why, t)}</li>`)}</ul></details>` : ""}
      ${alts.length ? altRows(alts) : ""}`;
  }
  if (r.kind === "one-make") return html`<p>${raw(t("one_make", carLink(store.index, r.car ?? "")))}</p>`; // carLink escapes the name
  if (r.kind === "tbd") {
    const options = classOptions(r);
    return html`<p class="muted">${t("tbd_race")}</p>${options.length ? html`<div class="ifs">${options.map(([g, cars]) => html`<section><h3>${t("if_class", groupName(g))}</h3>${carRows(cars, false)}</section>`)}</div>` : ""}`;
  }
  return html`<p class="muted">${r.category ? t("other_class", r.category) : t("other_race")}</p>`;
}

function card(r, i) {
  return html`<article class="race"><span class="letter" aria-hidden="true">${r.race}</span>
    <div class="race-info"><h2><span class="sr">${t("race_letter", r.race)}, </span>${trackLink(r)}</h2>
      <p class="muted">${[classLabel(r), r.start ? fmtDate(r.start) : ""].filter(Boolean).join(", ")}</p>
      <p>${rulesText(r, t)} ${isMult(r.fuel) ? info("fuel_x", t) : ""} ${isMult(r.tyre_wear) ? info("wear_x", t) : ""}</p>
      ${r.balance ? html`<p class="muted small">${t("bal_race", dec(r.balance, 1))} ${info("balance_idx", t)}</p>` : ""}
      <div class="copy-wrap"><button type="button" class="btn ghost copy" data-i="${i}">${t("copy")}</button></div></div>
    <div>${body(r)}</div></article>`;
}

export async function weekPage() {
  const data = await load("week.json");
  const render = () => {
    const tabs = weekTabs(data.weeks, t, lang);
    if (!tabs.some((x) => x.id === shown)) shown = "this";
    const races = data.weeks.find((w) => w.label === shown)?.races ?? [], notes = gapNotes(races).map((k) => t(k)).join(" ");
    app.innerHTML = html`
      <div class="page-head"><div><h1>${t("week_title")}</h1><p class="lead">${t("generated")}: ${fmtDate(data.generated)}</p></div>
      <div class="seg" id="wk" role="group" aria-label="${t("week_title")}">${tabs.map((w) => html`<button type="button" class="${w.id === shown ? "on" : ""}" aria-pressed="${w.id === shown}" data-w="${w.id}">${w.of ? html`<span class="wk-of">${w.of}&nbsp;</span>` : ""}${w.text}</button>`)}</div></div>
      ${isStale(data.generated) ? html`<p class="panel stale" role="note">${t("stale_note", fmtDate(data.generated))}</p>` : ""}
      ${notes ? html`<p class="note gap-note">${notes}</p>` : ""}
      <div class="races">${races.length ? races.map(card) : html`<p class="panel">${t("next_empty")}</p>`}</div>
      <p class="mt"><a class="link-more" href="${BASE}series/">${t("ws_week")}</a></p>`;
    app.querySelector("#wk").onclick = (e) => { const b = e.target.closest("[data-w]"); if (b && b.dataset.w !== shown) { shown = b.dataset.w; render(); app.querySelector(`#wk [data-w="${shown}"]`).focus(); } };
    app.querySelector(".races").onclick = (e) => {
      const b = e.target.closest(".copy");
      if (!b) return;
      const text = summaryText(races[+b.dataset.i], pageUrl(), t);
      const wrap = b.parentElement;
      const manual = () => { // clipboard blocked: show the text ready to copy by hand
        wrap.innerHTML = html`<label class="small">${t("copy_manual")}<textarea readonly rows="3">${text}</textarea></label>`;
        const ta = wrap.querySelector("textarea"); ta.focus(); ta.select();
      };
      if (!navigator.clipboard) return manual();
      navigator.clipboard.writeText(text).then(() => { b.textContent = t("copied"); }, manual);
    };
  };
  render();
}

// this week's races for the landing card; empty when week.json is missing or stale (never present old races as "this week")
export async function weekRaces() {
  let data;
  try { data = await load("week.json"); } catch { return []; }
  return isStale(data.generated) ? [] : data.weeks?.find((w) => w.label === "this")?.races ?? [];
}

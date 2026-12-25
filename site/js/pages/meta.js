import { t, lang, cap } from "../i18n.js";
import { BASE } from "../router.js";
import { html } from "../format.js";
import { load, store, state, groupLabel } from "../data.js";
import { app, fmtDate } from "../ui.js";
import { carImg } from "../carimg.js";
import { carRow } from "../row.js";
import { monthName, leaders, steps, shareBar, nerfOdds, watchState } from "../meta.js";

const TOP = 6; // half a year; all of it would push the nerf section far down on a phone
let showAll = false;
// a car the leaderboards know before we do has no page yet: same look, no link
const href = (c) => (c.id ? html` href="${carHref(c)}"` : "");
const carHref = (c) => `${BASE}car/${encodeURIComponent(c.id)}/`;
const label = (g) => groupLabel(store.index, g);

const month = (m) => {
  const first = leaders(m.cars), rest = steps(m.cars).slice(first.length);
  return html`<li><div class="when"><h3>${cap(monthName(m.month, lang))}</h3><span class="muted small">${t("meta_races", m.races, m.partial)}</span>${(m.bop ?? []).map((v) => html`<span class="tag">BoP ${v}</span>`)}</div>
    <div class="led">${first.map((c) => html`<a${href(c)}>${carImg(c.id, "s")}<b>${c.name}</b><span class="pos S">${c.share}%</span></a>`)}</div>
    <div class="split">${shareBar(m.cars)}${rest.length ? html`<ul>${rest.map((c) => html`<li><a${href(c)}><i class="${c.cls}" aria-hidden="true"></i><span class="num">${c.share}%</span><span>${c.name}</span></a></li>`)}</ul>` : ""}</div></li>`;
};

function history(g, id) {
  const months = g.months.filter((m) => m.cars.length), shown = showAll ? months : months.slice(0, TOP);
  app.querySelector("#meta-lead").textContent = t("meta_lead", g.leaders, label(id), monthName(g.since, lang));
  app.querySelector("#months").innerHTML = html`<h2 class="sr">${t("meta_months", label(id))}</h2><ol class="months">${shown.map(month)}</ol>
    ${months.length > shown.length ? html`<button type="button" class="btn ghost mt" id="more">${t("meta_all", months.length)}</button>` : ""}`;
  const more = app.querySelector("#more");
  if (more) more.onclick = () => { showAll = true; history(g, id); app.querySelectorAll(".months > li")[TOP]?.querySelector("a[href]")?.focus(); };
}

function nerfSection(nerf, groups) {
  const odds = nerfOdds(nerf), w = nerf?.watch;
  if (!odds && !w) return "";
  const rate = (text, p) => html`<div class="fit"><span>${text}</span><span class="bar" aria-hidden="true"><i style="width:${p}%"></i></span><span class="num r">${p}%</span></div>`;
  const now = (g) => {
    const s = watchState(w, g), d = w.groups[g];
    return html`<div><h3>${label(g)}${s === "early" ? "" : html` <span class="muted small">${t("meta_races", d.races)}</span>`}</h3>${s === "cars"
      ? html`<div class="rows">${d.cars.map((c) => carRow({ href: c.id && carHref(c), id: c.id, name: c.name, end: html`<span class="num">${c.share}%</span>` }))}</div>`
      : html`<p class="muted">${t(s === "early" ? "nerf_early" : "nerf_none", label(g), s === "early" ? w.since : nerf.threshold)}</p>`}</div>`;
  };
  return html`<section class="sec" id="nerf" aria-labelledby="nerf-h"><h2 id="nerf-h">${t("nerf_title")}</h2>
    <p class="lead">${t("nerf_what")}${odds ? html` ${t("nerf_found", nerf, odds)}` : ""}</p>
    ${odds ? html`<div class="rates">${rate(t("nerf_top", nerf.threshold), odds.top)}${rate(t("nerf_all"), odds.all)}</div><p class="risk">${t("nerf_sample", nerf.updates)}</p>` : ""}
    ${w ? html`<div class="sec-head"><h3>${t("nerf_now", nerf.threshold, w.since)}</h3><span class="muted small">${fmtDate(w.date)}</span></div><div class="two">${groups.map(now)}</div>` : ""}
    <p class="note">${t("nerf_note")}</p></section>`;
}

const toNerf = () => document.getElementById("nerf")?.scrollIntoView({ behavior: "instant" });

export async function metaPage() {
  const data = await load("meta.json"), ids = store.index.groups.map((g) => g.id).filter((g) => data.groups[g]);
  let shown = ids.includes(state.group) ? state.group : ids[0];
  showAll = false;
  const nerf = nerfSection(data.nerf, ids);
  app.innerHTML = html`<div class="page-head"><div><h1>${t("meta_title")}</h1><p class="lead" id="meta-lead"></p>${nerf ? html`<a class="link-more" href="#nerf" id="to-nerf">${t("nerf_title")}</a>` : ""}</div>
      <div class="seg" id="groups" role="group" aria-label="${t("drag_class")}">${ids.map((g) => html`<button type="button" class="${g === shown ? "on" : ""}" aria-pressed="${g === shown}" data-g="${g}">${label(g)}</button>`)}</div></div>
    <section id="months"></section><p class="note">${t("meta_note")}</p>${nerf}`;
  app.querySelector("#groups").onclick = (e) => {
    const b = e.target.closest("[data-g]");
    if (!b) return;
    shown = state.group = b.dataset.g;
    app.querySelectorAll("#groups button").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
    history(data.groups[shown], shown);
  };
  history(data.groups[shown], shown);
  // a plain #nerf jump fires popstate, which would render the page again
  const jump = app.querySelector("#to-nerf");
  if (jump) jump.onclick = (e) => { e.preventDefault(); toNerf(); };
  if (location.hash === "#nerf") toNerf(); // from the BoP updates page
}

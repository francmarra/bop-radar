import { t, lang } from "../i18n.js";
import { BASE, compareLink } from "../router.js";
import { html, sourceText } from "../format.js";
import { store, state } from "../data.js";
import { app, fmtDate, lastDelta } from "../ui.js";
import { updateTotals } from "../bop.js";
import { bopMap, classChange, changedIn, shift, nearest } from "../bopmap.js";
import { weekRaces, classLabel, srcText } from "./week.js";
import { carLink, trackLink, findCar, rulesText } from "../week.js";
import { carImg } from "../carimg.js";
import { topCar } from "./ranking.js";

const carHref = (id) => `${BASE}car/${encodeURIComponent(id)}/`;
const TOP = 7;

// one race: letter, track and rules, then its three best cars (or the one-make car)
const race = (ix, r) => html`<li><span class="letter" aria-hidden="true">${r.race}</span>
  <div><h3><span class="sr">${t("race_letter", r.race)}, </span>${trackLink(r)}</h3><p class="muted">${classLabel(r)}</p>${rulesText(r, t) ? html`<p class="muted small">${rulesText(r, t)}</p>` : ""}</div>
  ${r.kind === "bop" && r.cars?.length
    ? html`<ol class="picks">${r.cars.slice(0, 3).map((c, i) => { const id = findCar(ix, c)?.id; const body = html`<span class="pos ${i ? "" : "S"}">${i + 1}</span>${carImg(id ?? c.id, "s")}<span><b>${c.name}</b><small>${srcText(c)}</small></span>`; return html`<li><a${id ? html` href="${carHref(id)}"` : ""}>${body}</a></li>`; })}</ol>`
    : r.kind === "one-make" && r.car ? html`<p>${carLink(ix, r.car)}<br><span class="muted small">${t("one_make_note")}</span></p>` : html`<span></span>`}</li>`;

// entry page: what the newest BoP did (map per class), this week's Daily Races, the class leaders
export async function homePage() {
  const ix = store.index, u = ix.updates[0];
  const races = await weekRaces();
  const tot = updateTotals(u?.counts);
  const leaders = ix.groups.map((x) => [x, topCar(x, state.set)]).filter(([, c]) => c);

  app.innerHTML = html`
    <h1>${u ? t("home_bop", u.version, tot.buff, tot.nerf, tot.mixed) : t("home_title")}</h1>
    <div class="page-head"><p class="lead">${u ? t("map_lead", fmtDate(u.date, "long")) : t("bop_explain")} <span id="map-values"></span></p>
      <div class="seg" id="map-groups" role="group" aria-label="${t("drag_class")}">${ix.groups.map((g) => html`<button type="button" data-g="${g.id}">${g.label}</button>`)}</div></div>
    <div class="bop-hero" id="bop-hero"></div>
    ${races.length ? html`<section class="sec" aria-labelledby="races-h">
      <div class="sec-head"><h2 id="races-h">${t("week_strip")}</h2><a class="link-more" href="${BASE}week/">${t("see_guide")}</a></div>
      <ol class="races-list">${races.map((r) => race(ix, r))}</ol></section>` : ""}
    <section class="sec" aria-labelledby="lead-h">
      <div class="sec-head"><h2 id="lead-h">${t("leaders_title")}</h2><a class="link-more" href="${BASE}ranking/">${t("see_ranking")}</a></div>
      <ul class="leaders">${leaders.map(([x, c]) => html`<li><a href="${carHref(c.id)}">${carImg(c.id, "l")}<span class="muted">${x.label}</span><b>${c.name}</b><span class="muted small">${sourceText(c.sets[state.set], t)}</span></a></li>`)}</ul></section>
    <section class="sec" aria-labelledby="more-h"><div class="sec-head"><h2 id="more-h">${t("more_title")}</h2></div>
      <ul class="more">${[["meta/", "meta_title", "meta_card"], ["series/", "series_title", "series_card"], [null, "compare_title", "compare_card"], ["drag/", "drag_title", "drag_card"]].map(([path, title, text]) => html`<li><a href="${path ? BASE + path : compareLink(lang)}"><b>${t(title)}</b><span class="muted small">${t(text)}</span></a></li>`)}</ul></section>`;

  const seg = app.querySelector("#map-groups");
  seg.onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) { state.group = b.dataset.g; renderMap(ix, u); } };
  renderMap(ix, u);
}

function renderMap(ix, u) {
  const g = ix.groups.find((x) => x.id === state.group), box = app.querySelector("#bop-hero");
  app.querySelectorAll("#map-groups button").forEach((b) => { const on = b.dataset.g === g.id; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  const { v, set } = classChange(g.cars, ix.updates, g.id);
  const changed = g.cars.filter((c) => changedIn(c, v)).sort((a, b) => Math.abs(shift(b, set)) - Math.abs(shift(a, set)));
  const n = (k) => changed.filter((c) => c.last_change.verdict === k).length;
  const key = (k, icon) => (n(k) ? html`<span><b class="v ${k}" aria-hidden="true">${icon}</b> ${t(k)} (${n(k)})</span>` : "");
  app.querySelector("#map-values").textContent = t("map_values", t("set_" + set));
  box.innerHTML = html`<div class="map-side"><div class="map-top"><div class="map-key">${key("buff", "▲")}${key("nerf", "▼")}${key("mixed", "◆")}<span><span aria-hidden="true">●</span> ${t("unchanged")} (${g.cars.length - changed.length})</span></div><a class="map-pick"></a></div><div id="map"></div></div>
    <div class="movers"><h2>${!v || v === u.version ? t("movers", g.label) : t("movers_old", g.label, u.version, v)}</h2>
      <ul>${changed.slice(0, TOP).map((c) => html`<li><a href="${carHref(c.id)}">${carImg(c.id, "s")}<b>${c.name}</b><span class="r">${lastDelta(c, set)}</span></a></li>`)}</ul>
      ${v ? html`<a class="link-more" href="${BASE}update/${encodeURIComponent(v)}/">${t("see_n_changes", changed.length)}</a>` : ""}</div>`;

  const map = box.querySelector("#map"), pick = box.querySelector(".map-pick");
  let points = [], sel = (changed[0] ?? topCar(g, set))?.id;
  const select = (id) => {
    const c = g.cars.find((x) => x.id === id);
    if (!c) return;
    sel = id;
    map.querySelectorAll("g.on").forEach((x) => x.classList.remove("on"));
    const el = map.querySelector(`[data-id="${CSS.escape(id)}"]`);
    el?.classList.add("on");
    const [p, w] = c.bop[set];
    pick.href = carHref(id);
    pick.innerHTML = html`${carImg(id, "s")}<span><b>${c.name}</b><span class="num">${p} PS, ${w} kg</span> ${changedIn(c, v) ? lastDelta(c, set) : ""}</span>`;
  };
  const draw = () => {
    const W = map.clientWidth;
    if (!W) return;
    const r = bopMap(g.cars, { v, set }, W, W < 560 ? 340 : 470, { label: t("map_alt", g.label, t("set_" + set)), power: t("axis_power"), weight: t("axis_weight") });
    points = r.points;
    map.innerHTML = r.svg;
    select(sel);
  };
  const under = (e) => { const b = map.getBoundingClientRect(); return nearest(points, e.clientX - b.left, e.clientY - b.top); };
  map.onpointermove = (e) => { if (e.pointerType === "mouse") { const id = under(e); if (id && id !== sel) select(id); } };
  map.onclick = (e) => { const id = under(e); if (!id) return; if (id === sel) pick.click(); else select(id); }; // touch: the first tap shows the car, the second opens it
  let width = map.clientWidth;
  draw(); // at once, so the list under it doesn't jump
  new ResizeObserver(() => { if (map.clientWidth !== width) { width = map.clientWidth; draw(); } }).observe(map);
}

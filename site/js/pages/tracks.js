import { t } from "../i18n.js";
import { BASE } from "../router.js";
import { html } from "../format.js";
import { load, store, state, groupLabel as gl } from "../data.js";
import { app, dec, fmtDate, gapSec, setBadge } from "../ui.js";
const groupLabel = (id) => gl(store.index, id);
import { carById as cb } from "../data.js";
import { carRow } from "../row.js";
import { mapSvg, lapTime } from "../trackmap.js";
const carById = (id) => cb(store.index, id);

export async function tracksPage() {
  store.tracks ??= await load("tracks.json");
  const render = () => {
    const q = state.tq.toLowerCase();
    const cols = ["h", "m", "l"].map((s) => {
      const list = store.tracks.filter((x) => x.set === s && (!q || x.name.toLowerCase().includes(q)));
      return html`<div class="panel"><h2>${setBadge(s)}</h2>${list.length ? list.map((x) => {
        const n = Object.values(x.groups).reduce((a, g) => a + g.events.length, 0);
        const groups = Object.keys(x.groups).map((g) => html`<a class="${x.groups[g].events.length ? "has" : ""}" href="${BASE}track/${encodeURIComponent(x.id)}/${encodeURIComponent(g)}/">${groupLabel(g)}</a>`);
        return html`<div class="trk"><a href="${BASE}track/${encodeURIComponent(x.id)}/${Object.keys(x.groups).find((g) => x.groups[g].events.length) || "gr3"}/">${x.name}</a>
          <small>${n ? t("with_data", n) : t("no_data")}</small><div class="trk-g">${groups}</div></div>`;
      }) : html`<p class="muted">—</p>`}</div>`;
    });
    app.querySelector("#cols").innerHTML = html`${cols}`;
  };
  app.innerHTML = html`<div class="page-head"><div><h1>${t("tracks_title")}</h1><p class="lead">${t("tracks_sub")}</p></div>
    <input type="search" id="tq" aria-label="${t("search_track")}" placeholder="${t("search_track")}" value="${state.tq}"></div><div class="cols3" id="cols"></div>`;
  const tq = app.querySelector("#tq");
  tq.oninput = () => { state.tq = tq.value; render(); };
  render();
}

export async function trackPage(id, group) {
  store.tracks ??= await load("tracks.json");
  const tr = store.tracks.find((x) => x.id === id);
  if (!tr) throw new Error(id);
  group = tr.groups[group] ? group : Object.keys(tr.groups)[0];
  state.group = group;
  const g = tr.groups[group];
  const map = tr.map ? await load(`maps/${encodeURIComponent(tr.id)}.json`).catch(() => null) : null; // optional: the page works without it
  const events = g.events.map((e) => html`<div class="ev"><p><b>${fmtDate(e.date)}</b>, ${t("race_letter", e.race).toLowerCase().replace(/.$/, (x) => x.toUpperCase())}</p>
    <p>${e.tyres.map((x) => html`<span class="tyre ${x.toLowerCase()}">${x}</span>`)}</p>
    <p class="muted small">${t("fuel")} ${e.fuel}, ${t("tyre_wear").toLowerCase()} ${e.tyre_wear}, BoP ${e.bop || "?"}</p></div>`);
  const gap = (pct) => (g.lap_ms // seconds need the reference lap; the percentage alone is the fallback
    ? html`<span class="num gap">${gapSec(pct / 100 * g.lap_ms / 1000)}<small>${dec(pct, 2)}%</small></span>`
    : html`<span class="num">+${dec(pct, 2)}<small>%</small></span>`);
  const rows = g.cars.map((c, i) => {
    const car = carById(c.id) || { name: c.id, maker: "", brief: null };
    const lb = c.lb;
    return carRow({ href: `${BASE}car/${encodeURIComponent(c.id)}/`, id: c.id, name: car.name, sub: car.maker, pos: i + 1, tier: c.tier, estimate: !lb, end: lb ? gap(lb.gap_pct) : "—" });
  });
  const speeds = map?.points.map((p) => p[2]);
  app.innerHTML = html`
    <div class="page-head"><div><p>${setBadge(tr.set)}</p><h1>${tr.name}</h1></div>
      <div class="seg">${Object.keys(tr.groups).map((x) => html`<a class="${x === group ? "on" : ""}"${x === group ? html` aria-current="true"` : ""} href="${BASE}track/${encodeURIComponent(tr.id)}/${encodeURIComponent(x)}/">${groupLabel(x)}</a>`)}</div></div>
    <div class="track-grid">
      <section aria-labelledby="best-h"><div class="sec-head"><h2 id="best-h">${t("track_cars")}, ${groupLabel(group)}</h2></div><div class="rows">${rows}</div><p class="note">${t("gap_note")} ${t("order_note")}</p></section>
      <aside>
        ${map ? html`<section class="panel"><h2>${t("map_title")}</h2>${mapSvg(map.points, `${t("map_title")}: ${tr.name}`)}
          <p class="map-legend" aria-hidden="true"><span>${Math.min(...speeds)} km/h</span><i class="ramp"></i><span>${Math.max(...speeds)} km/h</span></p>
          <p class="note">${t("map_caption", lapTime(map.lap_s), carById(tr.map.car)?.name ?? "—")}</p></section>` : ""}
        <section class="panel"><h2>${t("race_events")}</h2>${events.length ? events : html`<p class="muted mt">${t("no_events")}</p>`}
          ${!map && tr.gte_map ? html`<p class="mt"><a class="link-more" href="https://gt-engine.com/gt7/tracks/track-maps.html#${tr.gte_map}">${t("gte_map")}</a></p>` : ""}</section>
        <a class="link-more" href="${BASE}tracks/">${t("all_tracks")}</a>
      </aside></div>`;
}

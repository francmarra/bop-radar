import { t } from "../i18n.js";
import { BASE } from "../router.js";
import { html, num } from "../format.js";
import { load, store, state, groupLabel as gl } from "../data.js";
import { app, setBadge } from "../ui.js";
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
      return html`<div class="panel"><h2>${t("set_" + s + "_long")}</h2>${list.length ? list.map((x) => {
        const n = Object.values(x.groups).reduce((a, g) => a + g.events.length, 0);
        const groups = Object.keys(x.groups).map((g) => html`<a class="pill ${x.groups[g].events.length ? "has" : ""}" href="${BASE}track/${encodeURIComponent(x.id)}/${encodeURIComponent(g)}/">${groupLabel(g)}</a>`);
        return html`<div class="trk"><a href="${BASE}track/${encodeURIComponent(x.id)}/${Object.keys(x.groups).find((g) => x.groups[g].events.length) || "gr3"}/"><b>${x.name}</b></a>
          <small class="muted">${n ? t("with_data", n) : t("no_data")}</small><div>${groups}</div></div>`;
      }) : html`<p class="muted">—</p>`}</div>`;
    });
    app.querySelector("#cols").innerHTML = html`${cols}`;
  };
  app.innerHTML = html`<h1>${t("tracks_title")}</h1><p class="muted">${t("tracks_sub")}</p>
    <div class="toolbar"><input type="search" id="tq" placeholder="${t("search_track")}" value="${state.tq}"></div><div class="cols3" id="cols"></div>`;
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
  const events = g.events.map((e) => html`<div class="ev"><b class="mono">${e.date}</b> <span class="muted">${t("race_letter", e.race)}</span>
    <span>${e.tyres.map((x) => html`<span class="tyre ${x.toLowerCase()}">${x}</span>`)}</span>
    <span class="muted small">${t("fuel")} ${e.fuel} · ${t("tyre_wear")} ${e.tyre_wear} · BoP ${e.bop || "?"}</span></div>`);
  const rows = g.cars.map((c, i) => {
    const car = carById(c.id) || { name: c.id, maker: "", brief: null };
    const lb = c.lb;
    return carRow({ href: `${BASE}car/${encodeURIComponent(c.id)}/`, id: c.id, name: car.name, sub: car.maker, pos: i + 1, tier: c.tier, estimate: !lb, end: lb ? `+${num(lb.gap_pct, 2)} %` : "—" });
  });
  app.innerHTML = html`
    <p><a href="${BASE}tracks/" class="muted">← ${t("tracks_title")}</a></p>
    <section class="panel">
      <div class="toolbar between"><div><p class="kicker">${setBadge(tr.set)}</p><h1>${tr.name}</h1></div>
      <div class="seg">${Object.keys(tr.groups).map((x) => html`<a class="${x === group ? "on" : ""}" href="${BASE}track/${encodeURIComponent(tr.id)}/${encodeURIComponent(x)}/">${groupLabel(x)}</a>`)}</div></div>
      <h2 class="h3">${t("race_events")}</h2>${events.length ? events : html`<p class="muted">${t("no_events")}</p>`}
      ${!map && tr.gte_map ? html`<p class="mt"><a class="link-more" href="https://gt-engine.com/gt7/tracks/track-maps.html#${tr.gte_map}">${t("gte_map")}</a></p>` : ""}
    </section>
    ${map ? html`<section class="panel"><h2>${t("map_title")}</h2>${mapSvg(map.points, `${t("map_title")}: ${tr.name}`)}
      <p class="map-legend" aria-hidden="true"><span>${Math.min(...map.points.map((p) => p[2]))} km/h</span><i class="ramp"></i><span>${Math.max(...map.points.map((p) => p[2]))} km/h</span></p>
      <p class="note">${t("map_caption", lapTime(map.lap_s), carById(tr.map.car)?.name ?? "—")}</p></section>` : ""}
    <section class="panel"><h2>${t("track_cars")} · ${groupLabel(group)}</h2>
      <div class="rows">${rows}</div>
      <p class="note">${t("gap_note")}</p></section>`;
}

import { t } from "../i18n.js";
import { updateTotals, withNewCars } from "../bop.js";
import { BASE, ROOT } from "../router.js";
import { html, info, verdictArrow } from "../format.js";
import { load, store, state, groupLabel } from "../data.js";
import { app, dec, deltaText, fmtDate, lastDelta } from "../ui.js";
import { bopMap, classChange, changedIn, shift, nearest } from "../bopmap.js";
import { carImg } from "../carimg.js";
import { carRow } from "../row.js";
import { topCar } from "./ranking.js";

const carHref = (c) => `${BASE}car/${encodeURIComponent(c.id)}/`;
const added = (groups) => Object.entries(groups ?? {}).map(([g, cars]) => html`<p class="new-cars"><span class="muted">${t("new_in", groupLabel(store.index, g), cars.length)}</span>${cars.map((c) => html`<a href="${carHref(c)}">${c.name}</a>`)}</p>`);

export function updatesPage() {
  const all = withNewCars(store.index.updates, store.index.new_cars).map((u) => ({ ...u, tot: updateTotals(u.counts) }));
  const max = Math.max(1, ...all.flatMap((u) => [u.tot.buff, u.tot.nerf]));
  const bar = (n) => html`<i style="width:${((n / max) * 82).toFixed(1)}%" aria-hidden="true"></i>`; // 82 %: room for the number beside the longest bar
  app.innerHTML = html`<div class="page-head"><div><h1>${t("updates_title")}</h1><p class="lead">${t("updates_sub")}</p></div><div class="foot-links"><a class="link-more" href="${BASE}meta/#nerf">${t("nerf_link")}</a><a class="link-more" href="${ROOT}updates.xml">${t("rss")}</a></div></div>
    <table class="upd"><thead><tr><th>${t("col_version")}</th><th class="wide">${t("col_date")}</th><th><div class="div-bar names"><span>${t("buff")}</span><span>${t("nerf")}</span></div></th><th class="r">${t("mixed")}</th></tr></thead>
    <tbody>${all.map((u) => (!u.counts ? html`<tr><td class="ver">${u.version}</td><td class="muted wide">${fmtDate(u.date)}</td><td colspan="2">${added(u.added)}</td></tr>` : html`<tr data-go><td><a class="ver" href="${BASE}update/${encodeURIComponent(u.version)}/">${u.version}</a></td><td class="muted wide">${fmtDate(u.date)}</td>
      <td><div class="div-bar"><span class="buff">${u.tot.buff ? html`<b class="v buff"><span class="sr">${t("buff")}: </span>${u.tot.buff}</b>${bar(u.tot.buff)}` : ""}</span><span class="nerf">${u.tot.nerf ? html`${bar(u.tot.nerf)}<b class="v nerf"><span class="sr">${t("nerf")}: </span>${u.tot.nerf}</b>` : ""}</span></div>${added(u.added)}</td>
      <td class="r ${u.tot.mixed ? "v mixed" : "muted"}">${u.tot.mixed || "—"}</td></tr>`))}</tbody></table>`;
  app.querySelector("tbody").onclick = (e) => { if (!e.target.closest("a")) e.target.closest("tr")?.querySelector("a.ver")?.click(); }; // the whole row opens the update
}

export async function updatePage(v) {
  const u = await load(`updates/${v}.json`);
  const i = store.index.updates.findIndex((x) => x.version === v);
  const prev = store.index.updates[i + 1], next = store.index.updates[i - 1];
  const order = { buff: 0, mixed: 1, nerf: 2 }, icon = { buff: "▲", mixed: "◆", nerf: "▼" };
  const sections = store.index.groups.filter((g) => u.groups[g.id]).map((g) => {
    const cars = u.groups[g.id].slice().sort((a, b) => order[a.verdict] - order[b.verdict] || a.rank - b.rank);
    const count = (k) => { const n = cars.filter((c) => c.verdict === k).length; return n ? html` <span class="v ${k}"><span aria-hidden="true">${icon[k]}</span><span class="sr">${t(k)}:</span> ${n}</span>` : ""; };
    const rows = cars.map((c) => carRow({ href: carHref(c), id: c.id, name: c.name, sub: t("pp_nth", c.rank), end: html`${deltaText(c.delta)} ${verdictArrow(c.verdict, t)}` }));
    const bal = u.balance?.[g.id], old = store.index.updates.slice(i + 1).find((x) => x.balance?.[g.id])?.balance[g.id];
    return html`<section class="sec"><div class="sec-head"><h2>${g.label}${count("buff")}${count("mixed")}${count("nerf")}</h2>
      ${bal ? html`<p class="muted small">${t("bal_update", dec(bal.cars, 1), bal.events)}${old ? `, ${t("bal_prev", dec(old.cars, 1))}` : ""} ${info("balance_idx", t)}</p>` : ""}</div>
      <div class="rows cols">${rows}</div></section>`;
  });
  const fresh = Object.entries(store.index.new_cars?.find((n) => n.version === v)?.groups ?? {}).flatMap(([g, cars]) => cars.map((c) => carRow({ href: carHref(c), id: c.id, name: c.name, sub: groupLabel(store.index, g) })));
  // the index only keeps each car's newest change, so a class is on the map while this version is its newest one
  const mapped = store.index.groups.filter((g) => classChange(g.cars, store.index.updates, g.id).v === v);
  const step = (x, dir) => (x ? html`<a href="${BASE}update/${encodeURIComponent(x.version)}/">${dir === "prev" ? "← " : ""}${x.version}${dir === "next" ? " →" : ""}</a>` : "");
  app.innerHTML = html`
    <div class="page-head"><div><h1>${t("upd_h1", u.version)}</h1><p class="lead">${t("released", fmtDate(u.date, "long"))} ${t("update_note")}</p></div>
      <div class="seg">${step(prev, "prev")}${step(next, "next")}</div></div>
    ${mapped.length ? html`<section aria-labelledby="map-h"><div class="sec-head"><h2 id="map-h">${t("map_h")}</h2>
      <div class="seg" id="map-groups" role="group" aria-label="${t("drag_class")}">${mapped.map((g) => html`<button type="button" data-g="${g.id}">${g.label}</button>`)}</div></div>
      <p class="muted">${t("map_lead")} <span id="map-values"></span></p><div id="bop-map"></div></section>` : ""}
    ${fresh.length ? html`<section class="sec"><div class="sec-head"><h2>${t("new_cars")}</h2></div><div class="rows cols">${fresh}</div></section>` : ""}${sections}`;
  if (!mapped.length) return;
  app.querySelector("#map-groups").onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) { state.group = b.dataset.g; renderMap(mapped, v); } };
  renderMap(mapped, v);
}

function renderMap(groups, v) {
  const g = groups.find((x) => x.id === state.group) ?? groups[0], box = app.querySelector("#bop-map");
  app.querySelectorAll("#map-groups button").forEach((b) => { const on = b.dataset.g === g.id; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  const { set } = classChange(g.cars, store.index.updates, g.id);
  const changed = g.cars.filter((c) => changedIn(c, v)).sort((a, b) => Math.abs(shift(b, set)) - Math.abs(shift(a, set)));
  const n = (k) => changed.filter((c) => c.last_change.verdict === k).length;
  const key = (k, icon) => (n(k) ? html`<span><b class="v ${k}" aria-hidden="true">${icon}</b> ${t(k)} (${n(k)})</span>` : "");
  app.querySelector("#map-values").textContent = t("map_values", t("set_" + set));
  box.innerHTML = html`<div class="map-top"><div class="map-key">${key("buff", "▲")}${key("nerf", "▼")}${key("mixed", "◆")}<span><span aria-hidden="true">●</span> ${t("unchanged")} (${g.cars.length - changed.length})</span></div><a class="map-pick"></a></div><div id="map"></div>`;

  const map = box.querySelector("#map"), pick = box.querySelector(".map-pick");
  let points = [], sel = (changed[0] ?? topCar(g, set))?.id;
  const select = (id) => {
    const c = g.cars.find((x) => x.id === id);
    if (!c) return;
    sel = id;
    map.querySelectorAll("g.on").forEach((x) => x.classList.remove("on"));
    map.querySelector(`[data-id="${CSS.escape(id)}"]`)?.classList.add("on");
    const [p, w] = c.bop[set];
    pick.href = carHref(c);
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
  draw(); // at once, so the lists under it don't jump
  new ResizeObserver(() => { if (map.clientWidth !== width) { width = map.clientWidth; draw(); } }).observe(map);
}

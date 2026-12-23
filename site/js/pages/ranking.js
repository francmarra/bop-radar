import { t } from "../i18n.js";
import { BASE } from "../router.js";
import { html, info, sourceText } from "../format.js";
import { store, state } from "../data.js";
import { app, dec, tierBadge, lastDelta } from "../ui.js";
import { carImg } from "../carimg.js";

// class leader on a track type (the home page shows it)
export const topCar = (g, set) => g.cars.reduce((best, c) => (!best || c.sets[set].rank < best.sets[set].rank ? c : best), undefined);

const seg = (id, label, items, current, key) => html`<div class="seg" id="${id}" role="group" aria-label="${label}">${items.map(([v, text]) => html`<button type="button" class="${v === current ? "on" : ""}" aria-pressed="${v === current}" data-${key}="${v}">${text}</button>`)}</div>`;

export function rankingPage() {
  const ix = store.index;
  showAll = false;
  app.innerHTML = html`
    <div class="page-head"><div><h1 id="rank-h"></h1><p class="lead" id="rank-sub"></p></div></div>
    <div class="toolbar">${seg("groups", t("drag_class"), ix.groups.map((g) => [g.id, g.label]), state.group, "g")}
      ${seg("sets", t("track_type"), ["h", "m", "l"].map((s) => [s, t("set_" + s)]), state.set, "s")}
      ${seg("order", t("order"), ["pace", "straight"].map((o) => [o, t("order_" + o)]), order, "o")}</div>
    <div id="ranking"></div>
    <p class="note" id="rank-note"></p>`;
  const on = (sel, key, set) => { app.querySelector(sel).onclick = (e) => { const b = e.target.closest("button"); if (b) { set(b.dataset[key]); pressed(sel, key, b.dataset[key]); renderRanking(); } }; };
  on("#groups", "g", (v) => { state.group = v; });
  on("#sets", "s", (v) => { state.set = v; });
  on("#order", "o", (v) => { order = v; });
  app.querySelector("#ranking").onclick = (e) => { if (!e.target.closest("a, button")) e.target.closest("tr[data-go]")?.querySelector("a").click(); }; // the whole row opens the car
  renderRanking();
}

function pressed(sel, key, value) {
  app.querySelectorAll(`${sel} button`).forEach((b) => { const on = b.dataset[key] === value; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
}

const TOP = 15;
let order = "pace"; // pace = class ranking; straight = 0-1000 m time
let showAll = false; // the full class list made the phone page ~13 000 px tall

// on phones only position, car and the column that matters for the order are left; level and source move under the name
export function rankRow(c, set, straight, href) {
  const s = c.sets[set], [p, w] = c.bop[set], lc = c.last_change;
  const time = s.acc_1000 ? html`${dec(s.acc_1000, 2)}<small>s</small>` : "—";
  return html`<tr data-go><td class="pos ${straight ? (s.straight_rank === 1 ? "S" : "") : s.tier}">${(straight ? s.straight_rank : s.rank) ?? "—"}</td>
    <td><div class="car-cell">${carImg(c.id, "s")}<span><a href="${href}">${c.name}</a><small>${c.maker}</small><small class="ph-only">${t("level_x", s.tier)}${s.source === "real" ? "" : `, ${t("src_est").toLowerCase()}`}</small></span></div></td>
    <td class="wide">${tierBadge(s.tier)}</td><td class="wide xl src${s.source === "real" ? "" : " muted"}">${sourceText(s, t)}</td>
    <td class="r num wide">${p}<small>PS</small></td><td class="r num wide">${w}<small>kg</small></td><td class="r num wide xl">${dec((1000 * p) / w, 1)}</td>
    <td class="r num${straight ? "" : " wide xl"}">${time}</td>
    <td class="r last${straight ? " wide" : ""}">${lc ? html`${lastDelta(c, set)}<br><small class="muted small">${t("in_version", lc.v)}</small>` : html`<span class="muted">${t("never_changed")}</span>`}</td></tr>`;
}

function renderRanking() {
  const g = store.index.groups.find((x) => x.id === state.group);
  const straight = order === "straight", setName = t("set_" + state.set);
  const key = (c) => (straight ? c.sets[state.set].straight_rank ?? 999 : c.sets[state.set].rank);
  const sorted = g.cars.slice().sort((a, b) => key(a) - key(b));
  const rows = showAll ? sorted : sorted.slice(0, TOP);
  app.querySelector("#rank-h").textContent = t("ranking_h1", g.label);
  app.querySelector("#rank-sub").textContent = t(straight ? "ranking_sub_straight" : "ranking_sub", setName);
  app.querySelector("#rank-note").textContent = t(straight ? "straight_note" : "rank_note");
  app.querySelector("#ranking").innerHTML = html`<table><thead><tr><th class="r">${t("col_pos")}</th><th>${t("col_car")}</th><th class="wide">${t("col_level")} ${info("level", t)}</th><th class="wide xl">${t("col_source")}</th>
      <th class="r wide">${t("power")}</th><th class="r wide">${t("weight")}</th><th class="r wide xl">PS/t</th><th class="r${straight ? "" : " wide xl"}">0–1000 m</th><th class="r${straight ? " wide" : ""}">${t("col_last")}</th></tr></thead>
    <tbody>${rows.map((c) => rankRow(c, state.set, straight, `${BASE}car/${encodeURIComponent(c.id)}/`))}</tbody></table>
    ${sorted.length > rows.length ? html`<button type="button" class="btn ghost mt" id="more">${t("show_all", sorted.length)}</button>` : ""}`;
  const more = app.querySelector("#more");
  if (more) more.onclick = () => { showAll = true; renderRanking(); app.querySelectorAll("#ranking tbody a")[TOP]?.focus(); };
}

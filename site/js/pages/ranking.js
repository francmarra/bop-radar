import { t } from "../i18n.js";
import { BASE } from "../router.js";
import { html, info, sourceText } from "../format.js";
import { store, state } from "../data.js";
import { app, dec, lastDelta } from "../ui.js";
import { carImg } from "../carimg.js";

// class leader on a track type (the home page shows it)
export const topCar = (g, set) => g.cars.reduce((best, c) => (!best || c.sets[set].rank < best.sets[set].rank ? c : best), undefined);

const seg = (id, label, items, current, key, cls = "") => html`<div class="seg ${cls}" id="${id}" role="group" aria-label="${label}">${items.map(([v, text]) => html`<button type="button" class="${v === current ? "on" : ""}" aria-pressed="${v === current}" data-${key}="${v}">${text}</button>`)}</div>`;

export function rankingPage() {
  const ix = store.index;
  showAll = false;
  app.innerHTML = html`<h1 class="sr" id="rank-h"></h1>
    ${seg("groups", t("drag_class"), ix.groups.map((g) => [g.id, g.label]), state.group, "g", "cls")}
    <div class="opts">${seg("sets", t("track_type"), ["h", "m", "l"].map((s) => [s, t("set_" + s)]), state.set, "s")}
      ${seg("order", t("order"), ["pace", "straight"].map((o) => [o, t("order_" + o)]), order, "o")}</div>
    <p class="muted" id="rank-sub"></p>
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

// where a car sits on its lane: 0 = fastest of the class (left), 1 = slowest; undefined without a value
export function laneOf(cars, set, straight) {
  const val = (c) => (straight ? c.sets[set].acc_1000 ?? NaN : -c.sets[set].score);
  const vals = cars.map(val).filter(Number.isFinite), lo = Math.min(...vals), span = Math.max(...vals) - lo || 1;
  return (c) => (Number.isFinite(val(c)) ? (val(c) - lo) / span : undefined);
}

// x: place on the lane; big: the level's letter, drawn once behind the lanes of its cars
export function rankRow(c, set, straight, href, x, big = "") {
  const s = c.sets[set], [p, w] = c.bop[set], lc = c.last_change;
  const time = s.acc_1000 ? html`${dec(s.acc_1000, 2)}<small>s</small>` : "—";
  return html`<tr data-go><td class="pos ${straight ? (s.straight_rank === 1 ? "S" : "") : s.tier}">${(straight ? s.straight_rank : s.rank) ?? "—"}</td>
    <td class="nm"><a href="${href}">${c.name}</a><small>${straight ? c.maker : sourceText(s, t)}</small></td>
    <td class="lane${straight || s.source === "real" ? "" : " is-est"}"${x === undefined ? "" : html` style="--x:${x.toFixed(3)}"`}>${big}${x === undefined ? "" : carImg(c.id, "s")}</td>
    <td class="r num wide">${p}<small>PS</small></td><td class="r num wide">${w}<small>kg</small></td><td class="r num wide xl">${dec((1000 * p) / w, 1)}</td>
    <td class="r num${straight ? "" : " wide xl"}">${time}</td>
    <td class="r last${straight ? " wide" : ""}">${lc ? html`${lastDelta(c, set)}<br><small class="muted small">${t("in_version", lc.v)}</small>` : html`<span class="muted">${t("never_changed")}</span>`}</td></tr>`;
}

function renderRanking() {
  const g = store.index.groups.find((x) => x.id === state.group), set = state.set;
  const straight = order === "straight", setName = t("set_" + set);
  const key = (c) => (straight ? c.sets[set].straight_rank ?? 999 : c.sets[set].rank);
  const sorted = g.cars.slice().sort((a, b) => key(a) - key(b)), x = laneOf(g.cars, set, straight);
  const rows = showAll ? sorted : sorted.slice(0, TOP), real = g.cars.filter((c) => c.sets[set].source === "real").length;
  const levels = straight ? [["", rows]] : ["S", "A", "B", "C"].map((l) => [l, rows.filter((c) => c.sets[set].tier === l)]).filter(([, cars]) => cars.length);
  const body = ([l, cars]) => {
    const right = cars.reduce((n, c) => n + (x(c) ?? 0), 0) / cars.length < 0.55; // the letter goes where the lanes are empty
    const big = l ? html`<span class="big ${l}${right ? " right" : ""}" style="--n:${cars.length}" aria-hidden="true">${l}</span>` : "";
    return html`<tbody>${l ? html`<tr class="lvl ${l}"><th colspan="8" scope="rowgroup">${t("level_x", l)}</th></tr>` : ""}${cars.map((c, i) => rankRow(c, set, straight, `${BASE}car/${encodeURIComponent(c.id)}/`, x(c), i ? "" : big))}</tbody>`;
  };
  app.querySelector("#rank-h").textContent = t("ranking_h1", g.label);
  app.querySelector("#rank-sub").textContent = straight ? t("ranking_sub_straight", setName) : t("ranking_sub", setName, real, g.cars.length - real);
  app.querySelector("#rank-note").textContent = t(straight ? "straight_note" : "rank_note");
  app.querySelector("#ranking").innerHTML = html`<table class="rk"><thead><tr><th class="r">${t("col_pos")}</th><th>${t("col_car")}</th><th class="lane"><span class="ends"><span>← ${t("buff")}</span>${straight ? "" : html`<span>${t("col_level")} ${info("level", t)}</span>`}</span></th>
      <th class="r wide">${t("power")}</th><th class="r wide">${t("weight")}</th><th class="r wide xl">PS/t</th><th class="r${straight ? "" : " wide xl"}">0–1000 m</th><th class="r${straight ? " wide" : ""}">${t("col_last")}</th></tr></thead>
    ${levels.map(body)}</table>
    ${sorted.length > rows.length ? html`<button type="button" class="btn ghost mt" id="more">${t("show_all", sorted.length)}</button>` : ""}`;
  const more = app.querySelector("#more");
  if (more) more.onclick = () => { showAll = true; renderRanking(); app.querySelectorAll("#ranking tbody a")[TOP]?.focus(); };
}

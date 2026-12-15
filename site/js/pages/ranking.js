import { t } from "../i18n.js";
import { BASE } from "../router.js";
import { html, info, num, verdictArrow } from "../format.js";
import { store, state } from "../data.js";
import { app } from "../ui.js";
import { carRow } from "../row.js";

// class leader on a track type (the landing hero shows it)
export const topCar = (g, set) => g.cars.reduce((best, c) => (!best || c.sets[set].rank < best.sets[set].rank ? c : best), undefined);

export function rankingPage() {
  const ix = store.index;
  showAll = false;
  app.innerHTML = html`
    <h1>${t("ranking_title")}</h1>
    <section class="panel">
      <div class="toolbar">
        <div class="seg" id="groups" role="group" aria-label="${t("ranking_title")}">${ix.groups.map((g) => html`<button type="button" class="${g.id === state.group ? "on" : ""}" aria-pressed="${g.id === state.group}" data-g="${g.id}">${g.label} <small>${g.cars.length}</small></button>`)}</div>
        <div class="seg" id="sets" role="group" aria-label="${t("track_type")}">${["h", "m", "l"].map((s) => html`<button type="button" class="${s === state.set ? "on" : ""}" aria-pressed="${s === state.set}" data-s="${s}">${t("set_" + s)}</button>`)}</div>
        <div class="seg" id="order" role="group" aria-label="${t("order")}">${["pace", "straight"].map((o) => html`<button type="button" class="${o === order ? "on" : ""}" aria-pressed="${o === order}" data-o="${o}">${t("order_" + o)}</button>`)}</div>
      </div>
      <div id="ranking"></div>
      <p class="note" id="rank-note"></p>
    </section>`;
  app.querySelector("#order").onclick = (e) => { const b = e.target.closest("[data-o]"); if (b) { order = b.dataset.o; pressed("#order", "o", order); renderRanking(); } };
  app.querySelector("#groups").onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) { state.group = b.dataset.g; pressed("#groups", "g", state.group); renderRanking(); } };
  app.querySelector("#sets").onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) { state.set = b.dataset.s; pressed("#sets", "s", state.set); renderRanking(); } };
  renderRanking();
}

function pressed(sel, key, value) {
  app.querySelectorAll(`${sel} button`).forEach((b) => { const on = b.dataset[key] === value; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
}

const TOP = 10;
let order = "pace"; // pace = class ranking; straight = 0-1000 m time
let showAll = false; // the full class list made the phone page ~13 000 px tall

function renderRanking() {
  const g = store.index.groups.find((x) => x.id === state.group);
  const straight = order === "straight";
  const key = (c) => (straight ? c.sets[state.set].straight_rank ?? 999 : c.sets[state.set].rank);
  const sorted = g.cars.slice().sort((a, b) => key(a) - key(b));
  const rows = (showAll ? sorted : sorted.slice(0, TOP))
    .map((c) => { const s = c.sets[state.set], lc = c.last_change, href = `${BASE}car/${encodeURIComponent(c.id)}/`;
      return straight
        ? carRow({ href, id: c.id, name: c.name, sub: c.maker, pos: s.straight_rank, end: s.acc_1000 ? `${num(s.acc_1000, 2)} s` : "" })
        : carRow({ href, id: c.id, name: c.name, sub: c.maker, pos: s.rank, tier: s.tier, estimate: s.source !== "real", end: lc ? verdictArrow(lc.verdict, t) : "" }); });
  app.querySelector("#rank-note").textContent = t(straight ? "straight_note" : "rank_note");
  app.querySelector("#ranking").innerHTML = html`${straight ? "" : html`<p class="muted small">${t("est_legend")} ${info("level", t)}</p>`}<div class="rows">${rows}</div>
    ${sorted.length > rows.length ? html`<button type="button" class="btn ghost mt" id="more">${t("show_all", sorted.length)}</button>` : ""}`;
  const more = app.querySelector("#more");
  if (more) more.onclick = () => { showAll = true; renderRanking(); app.querySelectorAll("#ranking a.row")[TOP]?.focus(); };
}

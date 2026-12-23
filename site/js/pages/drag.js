import { t } from "../i18n.js";
import { BASE } from "../router.js";
import { html } from "../format.js";
import { load, store, state } from "../data.js";
import { app, dec } from "../ui.js";
import { carImg } from "../carimg.js";
import { MAX_CARS, FINISH, runner, versions, results, parseCars, carsQuery } from "../drag.js";

const groupOf = (id) => store.index.groups.find((g) => g.cars.some((c) => c.id === id));
const leaders = (g) => g.cars.slice().sort((a, b) => a.sets.m.rank - b.sets.m.rank).map((c) => ({ id: c.id }));

// the picks from the link that exist in one class; none = the class leaders
function validPicks(search) {
  const asked = parseCars(search);
  const g = asked.map((p) => groupOf(p.id)).find(Boolean) ?? store.index.groups.find((x) => x.id === state.group);
  state.group = g.id;
  const picks = asked.filter((p) => g.cars.some((c) => c.id === p.id));
  return picks.length ? picks : leaders(g).slice(0, 3);
}

const toLane = async ({ id, v }) => {
  const car = await load(`cars/${id}.json`);
  const all = versions(car.history);
  const run = all.find((h) => h.v === v) ?? all[0];
  return run && { id, name: car.name, all, v: run.v, current: run === all[0], t400: run.sets.m.acc_400, t1000: run.sets.m.acc_1000 };
};
// untimed cars and repeats ("x" and "x@<current version>" are the same run) are left out
const toLanes = async (picks) => (await Promise.all(picks.map(toLane))).filter((l, i, all) => l && all.findIndex((o) => o?.id === l.id && o.v === l.v) === i);
const toPicks = (lanes) => lanes.map((l) => (l.current ? { id: l.id } : { id: l.id, v: l.v }));

export async function dragPage() {
  await render(validPicks(location.search));
}

// focus: what to focus again after a change rebuilt the page
async function render(picks, focus) {
  const g = store.index.groups.find((x) => x.id === state.group);
  const lanes = await toLanes(picks);
  if (lanes.length < 2) lanes.push(...await toLanes(leaders(g).filter((p) => p.id !== lanes[0]?.id).slice(0, 2 - lanes.length))); // always a race
  const taken = (l, v) => lanes.some((o) => o !== l && o.id === l.id && o.v === v);
  const query = carsQuery(toPicks(lanes));
  if (focus) history.replaceState(null, "", location.pathname + query);
  app.innerHTML = html`
    <div class="page-head"><div><h1>${t("drag_title")}</h1><p class="lead">${t("drag_lead")}</p></div>
      <div class="seg" id="drag-groups" role="group" aria-label="${t("drag_class")}">${store.index.groups.map((x) => html`<button type="button" class="${x === g ? "on" : ""}" aria-pressed="${x === g}" data-g="${x.id}">${x.label}</button>`)}</div></div>
    <section class="panel">
      <div class="toolbar">
        <button type="button" class="btn" id="go">${t("drag_go")}</button>
        <button type="button" class="btn ghost" id="copy">${t("drag_copy")}</button>
        <span class="clock" id="clock" aria-hidden="true">${dec(0, 2)} s</span>
      </div>
      <ol class="lanes">${lanes.map((l, i) => html`<li>
        <div class="lane-head"><a href="${BASE}car/${encodeURIComponent(l.id)}/"><b>${l.name}</b></a>
          <select id="v-${i}" data-v="${i}" aria-label="${t("drag_version", l.name)}">${l.all.map((h, k) => html`<option value="${h.v}"${h.v === l.v ? html` selected` : taken(l, h.v) ? html` disabled` : ""}>BoP ${h.v}${k ? "" : ` (${t("drag_now")})`}</option>`)}</select>
          ${lanes.length > 2 ? html`<button type="button" class="icon-btn" data-rm="${i}" aria-label="${t("drag_remove", `${l.name}, BoP ${l.v}`)}">×</button>` : ""}
          <span class="lane-end" data-end="${i}"></span></div>
        <div class="strip" aria-hidden="true"><span class="mover" data-m="${i}">${carImg(l.id, "s", "", true)}</span></div></li>`)}</ol>
      <div class="scale small muted" aria-hidden="true"><span style="--p:0">0</span><span style="--p:.4">400 m</span><span style="--p:1">1000 m</span></div>
      <p id="drag-status" role="status"></p>
      ${lanes.length < MAX_CARS ? html`<select id="add" aria-label="${t("drag_add")}"><option value="">${t("drag_add")}</option>${g.cars.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => html`<option value="${c.id}">${c.name}</option>`)}</select>` : ""}
      <p class="note">${t("drag_note")}</p>
    </section>`;

  const $ = (s) => app.querySelector(s);
  const status = $("#drag-status");
  const change = (next, sel) => render(next, sel).catch(() => { status.textContent = t("load_error"); });
  if (focus) ($(focus) ?? $("#go")).focus();

  $("#drag-groups").onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) { state.group = b.dataset.g; change(leaders(store.index.groups.find((x) => x.id === state.group)).slice(0, 3), `[data-g="${b.dataset.g}"]`); } };
  $(".lanes").onchange = (e) => { const i = +e.target.dataset.v; change(toPicks(lanes).map((p, k) => (k === i ? { id: p.id, v: e.target.value } : p)), `#v-${i}`); };
  $(".lanes").onclick = (e) => { const b = e.target.closest("[data-rm]"); if (b) change(toPicks(lanes).filter((_, k) => k !== +b.dataset.rm), "#add"); };
  if ($("#add")) $("#add").onchange = async (e) => {
    const id = e.target.value;
    if (!id) return;
    // the same car again means "against itself": its newest BoP not in the race yet
    const used = lanes.filter((l) => l.id === id);
    const v = used.length ? used[0].all.find((h) => !used.some((l) => l.v === h.v))?.v : undefined;
    if (used.length && !v) { status.textContent = t("drag_no_more", used[0].name); return; }
    change([...toPicks(lanes), { id, v }], "#add");
  };
  $("#copy").onclick = async () => {
    const url = location.origin + location.pathname + query;
    try { await navigator.clipboard.writeText(url); status.textContent = t("drag_copied"); } catch { status.textContent = url; }
  };
  race(lanes, $);
}

function race(lanes, $) {
  const go = $("#go"), clock = $("#clock"), status = $("#drag-status");
  const cars = lanes.map((l, i) => ({ ...l, i, at: runner(l.t400, l.t1000), el: $(`[data-m="${i}"]`), end: $(`[data-end="${i}"]`) }));
  const order = results(cars), last = order.at(-1).t1000;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let start = null; // null = not running

  const paint = (s) => {
    for (const c of cars) c.el.style.setProperty("--p", c.at(s) / FINISH);
    clock.textContent = `${dec(Math.min(s, last), 2)} s`;
    order.forEach((c, k) => { if (s >= c.t1000 && !c.end.textContent) c.end.innerHTML = html`<b class="pos ${k ? "" : "S"}">P${k + 1}</b> <span class="num">${dec(c.t1000, 2)} s</span>${k ? html` <span class="muted gap">+${dec(c.gap, 2)} s, ${c.behind} m</span>` : ""}`; });
  };
  const finish = () => {
    start = null;
    paint(last);
    go.textContent = t("drag_again");
    const [a, b] = order, name = (l) => `${l.name} (BoP ${l.v})`;
    status.textContent = b.gap < 0.005 ? t("drag_tie", name(a), name(b)) : t("drag_win", name(a), dec(b.gap, 2), b.behind, name(b));
  };
  const frame = (now) => {
    if (start === null || !go.isConnected) return; // finished early, or the visitor left the page
    const s = (now - start) / 1000;
    if (s >= last) return finish();
    paint(Math.max(0, s));
    requestAnimationFrame(frame);
  };
  go.onclick = () => {
    if (start !== null) return finish();
    for (const c of cars) c.end.textContent = "";
    status.textContent = "";
    if (still) return finish();
    start = performance.now();
    go.textContent = t("drag_skip");
    requestAnimationFrame(frame);
  };
}

import { t } from "../i18n.js";
import { updateTotals, withNewCars } from "../bop.js";
import { BASE, ROOT } from "../router.js";
import { html, info, verdictArrow } from "../format.js";
import { load, store, groupLabel } from "../data.js";
import { app, dec, deltaText, fmtDate } from "../ui.js";
import { carRow } from "../row.js";

const carHref = (c) => `${BASE}car/${encodeURIComponent(c.id)}/`;
const added = (groups) => Object.entries(groups ?? {}).map(([g, cars]) => html`<p class="new-cars"><span class="muted">${t("new_in", groupLabel(store.index, g), cars.length)}</span>${cars.map((c) => html`<a href="${carHref(c)}">${c.name}</a>`)}</p>`);

export function updatesPage() {
  const all = withNewCars(store.index.updates, store.index.new_cars).map((u) => ({ ...u, tot: updateTotals(u.counts) }));
  const max = Math.max(1, ...all.flatMap((u) => [u.tot.buff, u.tot.nerf]));
  const bar = (n) => html`<i style="width:${((n / max) * 82).toFixed(1)}%" aria-hidden="true"></i>`; // 82 %: room for the number beside the longest bar
  app.innerHTML = html`<div class="page-head"><div><h1>${t("updates_title")}</h1><p class="lead">${t("updates_sub")}</p></div><div class="foot-links"><a class="link-more" href="${BASE}meta/#nerf">${t("nerf_link")}</a><a class="link-more" href="${ROOT}updates.xml">${t("rss")}</a></div></div>
    <table class="upd"><thead><tr><th>${t("col_version")}</th><th class="wide">${t("col_date")}</th><th><div class="div-bar names"><span>${t("nerf")}</span><span>${t("buff")}</span></div></th><th class="r">${t("mixed")}</th></tr></thead>
    <tbody>${all.map((u) => (!u.counts ? html`<tr><td class="ver">${u.version}</td><td class="muted wide">${fmtDate(u.date)}</td><td colspan="2">${added(u.added)}</td></tr>` : html`<tr data-go><td><a class="ver" href="${BASE}update/${encodeURIComponent(u.version)}/">${u.version}</a></td><td class="muted wide">${fmtDate(u.date)}</td>
      <td><div class="div-bar"><span class="nerf">${u.tot.nerf ? html`<b class="v nerf"><span class="sr">${t("nerf")}: </span>${u.tot.nerf}</b>${bar(u.tot.nerf)}` : ""}</span><span class="buff">${u.tot.buff ? html`${bar(u.tot.buff)}<b class="v buff"><span class="sr">${t("buff")}: </span>${u.tot.buff}</b>` : ""}</span></div>${added(u.added)}</td>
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
  const step = (x, dir) => (x ? html`<a href="${BASE}update/${encodeURIComponent(x.version)}/">${dir === "prev" ? "← " : ""}${x.version}${dir === "next" ? " →" : ""}</a>` : "");
  app.innerHTML = html`
    <div class="page-head"><div><h1>${t("upd_h1", u.version)}</h1><p class="lead">${t("released", fmtDate(u.date, "long"))} ${t("update_note")}</p></div>
      <div class="seg">${step(prev, "prev")}${step(next, "next")}</div></div>
    ${fresh.length ? html`<section class="sec"><div class="sec-head"><h2>${t("new_cars")}</h2></div><div class="rows cols">${fresh}</div></section>` : ""}${sections}`;
}

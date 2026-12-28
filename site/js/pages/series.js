import { t } from "../i18n.js";
import { BASE } from "../router.js";
import { html } from "../format.js";
import { load } from "../data.js";
import { app, dec, fmtDate } from "../ui.js";
import { carImg } from "../carimg.js";
import { brandSlug, pickMaker, roundName, leftOut, extremes, evidence } from "../series.js";

const estMark = (r) => (r.real ? "" : html`<sup class="est" title="${t("est_mark")}"><span aria-hidden="true">*</span><span class="sr">${t("est_mark")}</span></sup>`);
const source = (r) => t(r.real ? (r.old_bop ? "ws_real_old" : "ws_real") : "ws_est");

// position, average, best and worst track of the chosen brand
function figures(m, s) {
  const { best, worst } = extremes(m.rounds), real = m.rounds.filter((r) => r.real).length;
  const side = (key, x) => html`<div><dt>${t(key)}</dt><dd class="big ${x.pos === 1 ? "S" : ""}">${t("ws_p", x.pos)}</dd><dd>${x.at.map((i) => roundName(s.rounds[i])).join(", ")}${x.real ? "" : ` (${t("ws_est")})`}</dd></div>`;
  return html`<dl class="figs four">
    <div><dt>${t("position")}</dt><dd class="big ${m.pos === 1 ? "S" : ""}">${m.pos}<small>${t("of_n", s.makers.length)}</small></dd><dd>${t("ws_real_n", real, m.rounds.length)}</dd></div>
    <div><dt>${t("ws_avg")}</dt><dd class="big">${dec(m.avg, 1)}</dd><dd>${t("ws_best_of", s.best_of, s.rounds.length)}</dd></div>
    ${side("ws_strong", best)}${best.pos === worst.pos ? "" : side("ws_weak", worst)}</dl>`;
}

function detail(m, s) {
  const out = leftOut(m.rounds, s.best_of);
  return html`<div class="sec-head"><h2 id="ws-h" tabindex="-1">${m.maker}</h2></div>${figures(m, s)}
    <ol class="ws-rounds">${m.rounds.map((r, i) => { const rd = s.rounds[i]; return html`<li>
      <span class="pos ${r.pos === 1 ? "S" : ""}"><span class="sr">${t("position")} </span>${r.pos}<span class="sfx">${estMark(r)}</span></span>
      <div class="ws-track"><h3><a href="${BASE}track/${encodeURIComponent(rd.track_id)}/gr3/">${rd.track}</a></h3>
        <small class="muted">${t("ws_round", rd.n, fmtDate(rd.date))}${out.has(i) ? `, ${t("ws_out")}` : ""}</small></div>
      <a class="ws-car${r.real ? "" : " is-est"}" href="${BASE}car/${encodeURIComponent(r.id)}/">${carImg(r.id, "s")}<span><b>${r.name}</b><small class="muted">${t("level_x", r.tier)}, ${source(r)}</small></span></a></li>`; })}</ol>`;
}

// phones keep position, brand and average: the six tracks are in the detail above
function table(s) {
  return html`<table class="ws-table"><thead><tr><th class="r">${t("col_pos")}</th><th>${t("ws_brand")}</th><th class="r">${t("ws_avg")}</th>
      ${s.rounds.map((r) => html`<th class="r wide">${roundName(r)}<small>${t("ws_races", r.races)}</small></th>`)}</tr></thead>
    <tbody>${s.makers.map((m) => { const out = leftOut(m.rounds, s.best_of), slug = brandSlug(m.maker); return html`<tr data-go data-b="${slug}"><td class="pos ${m.pos === 1 ? "S" : ""}">${m.pos}</td>
      <td><a href="${BASE}series/?brand=${slug}">${m.maker}</a></td><td class="r num">${dec(m.avg, 1)}</td>
      ${m.rounds.map((r, i) => html`<td class="r num wide ${r.pos === 1 ? "S" : ""}">${out.has(i) ? html`<span class="sr">${t("ws_out")}: </span><span aria-hidden="true">(</span>` : ""}${r.pos}<span class="sfx">${out.has(i) ? html`<span aria-hidden="true">)</span>` : ""}${estMark(r)}</span></td>`)}</tr>`; })}</tbody></table>`;
}

function notes(s) {
  const ev = evidence(s.makers), src = s.sources ?? {};
  return html`<p class="note">${t("ws_note_est", ev.total - ev.real, ev.total)} ${t("ws_note_real", ev.real, ev.old)}</p>
    <p class="note">${t("ws_note_car")}${(s.left_out ?? []).map((x) => ` ${t("ws_left_out", x.maker, x.cars.map((c) => c.name).join(", "), s.season)}`)}</p>
    ${src.calendar && src.makers ? html`<p class="note prose">${t("ws_source")}: <a href="${src.calendar}">${t("ws_src_calendar", s.season)}</a>, <a href="${src.makers}">${t("ws_src_makers", s.season)}</a>.</p>` : ""}`;
}

export async function seriesPage() {
  const s = await load("series.json");
  app.innerHTML = html`
    <div class="page-head"><div><h1>${t("series_title")}</h1><p class="lead">${t("ws_lead")}</p>
      <p class="lead">${t("ws_basis", s.season)}${s.checked ? ` ${t("ws_next", s.season + 1, fmtDate(s.checked))}` : ""}</p></div>
      <label class="ws-pick"><span>${t("ws_brand")}</span><select id="ws-brand">${s.makers.slice().sort((a, b) => a.maker.localeCompare(b.maker)).map((m) => html`<option value="${brandSlug(m.maker)}">${m.maker}</option>`)}</select></label></div>
    <section id="ws-detail" aria-labelledby="ws-h"></section>
    <section class="sec" aria-labelledby="ws-all"><div class="sec-head"><h2 id="ws-all">${t("ws_all")}</h2></div>
      <p class="ws-how">${t("ws_how", s.best_of, s.rounds.length)} <span class="wide">${t("ws_brackets")}</span><span class="ph-only">${t("ws_tap")}</span></p>${table(s)}</section>${notes(s)}`;
  const select = app.querySelector("#ws-brand"), box = app.querySelector("#ws-detail"), body = app.querySelector(".ws-table tbody");
  const show = (m) => {
    const slug = brandSlug(m.maker);
    select.value = slug;
    box.innerHTML = detail(m, s);
    body.querySelectorAll("tr").forEach((tr) => {
      const on = tr.dataset.b === slug, a = tr.querySelector("a");
      tr.classList.toggle("sel", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  };
  const choose = (slug) => { // the address always names the brand on screen, so it can be shared
    history.replaceState(null, "", `${location.pathname}?brand=${slug}`);
    show(pickMaker(s.makers, location.search));
  };
  select.onchange = () => choose(select.value);
  body.onclick = (e) => {
    const tr = e.target.closest("tr[data-b]");
    if (!tr || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab: the link works by itself
    e.preventDefault();
    choose(tr.dataset.b);
    const h = box.querySelector("h2"); // the detail is above the table
    h.scrollIntoView(); h.focus({ preventScroll: true });
  };
  show(pickMaker(s.makers, location.search));
}

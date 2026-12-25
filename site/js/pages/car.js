import { t, I18N, lang, summary } from "../i18n.js";
import { BASE } from "../router.js";
import { html, num, info, signed, sourceText } from "../format.js";
import { load, store, state, groupLabel as gl } from "../data.js";
import { app, dec, verdict, deltaText, level, traitNames, fmtDate } from "../ui.js";
import { carImg } from "../carimg.js";
import { versions, carsQuery } from "../drag.js";
const groupLabel = (id) => gl(store.index, id);

// a BoP can change each track type differently (e.g. +5 PS on medium, -5 PS on fast): show each distinct change with its track types
export function changeCell(prev, e) {
  const groups = new Map();
  for (const s of prev ? ["m", "h", "l"] : []) {
    const d = { power_ps: e.sets[s].power_ps - prev.sets[s].power_ps || undefined, weight_kg: e.sets[s].weight_kg - prev.sets[s].weight_kg || undefined };
    if (!d.power_ps && !d.weight_kg) continue;
    const k = `${d.power_ps}|${d.weight_kg}`;
    groups.set(k, { d, sets: [...(groups.get(k)?.sets ?? []), s] });
  }
  const g = [...groups.values()];
  if (!g.length) return e.delta ? deltaText(e.delta) : "";
  if (g.length === 1 && g[0].sets.length === 3) return deltaText(g[0].d);
  return g.map((x) => html`<span class="dl">${deltaText(x.d)} <span class="muted">(${x.sets.map((s) => t("set_" + s)).join(", ")})</span></span>`);
}

// what one BoP changed on one track type
export const setChange = (prev, e, s) => {
  const p = e.sets[s].power_ps - prev.sets[s].power_ps, w = e.sets[s].weight_kg - prev.sets[s].weight_kg;
  return p || w ? deltaText({ power_ps: p || undefined, weight_kg: w || undefined }) : html`<span class="muted">${t("same")}</span>`;
};

export const compareHref = (id) => `${BASE}compare/?ids=${encodeURIComponent(id)}`; // the comparator then suggests rivals

export async function carPage(id) {
  const car = await load(`cars/${id}.json`);
  const hist = car.history, latest = hist.length - 1;
  const changes = hist.filter((e, i) => e.changed || i === 0);
  let selected = latest;
  const metrics = [["pp", "PP", 2], ["ps_per_t", "PS/t", 1], ["power_ps", t("power"), 0], ["weight_kg", t("weight"), 0]];
  const chartAlt = (k) => { // the chart's text alternative: first and last medium-track value of the chosen metric
    const [, label, d] = metrics.find((m) => m[0] === k);
    const vals = hist.map((e) => e.sets.m[k]).filter((v) => typeof v === "number");
    return vals.length ? t("chart_alt", label, dec(vals[0], d), dec(vals[vals.length - 1], d), hist.length) : "";
  };
  const changeRows = changes.slice().reverse().map((e) => { const i = hist.indexOf(e), prev = hist[i - 1]; return html`
    <tr data-go data-i="${i}"><td><button type="button" class="ver">${e.v}</button><small class="muted ph-only">${fmtDate(e.date)}</small></td><td class="muted wide">${fmtDate(e.date)}</td>
      <td>${e.verdict ? verdict(e.verdict) : html`<span class="muted">${t("first_seen")}</span>`}<span class="ph-only">${changeCell(prev, e)}</span></td>
      ${["h", "m", "l"].map((s) => html`<td class="wide">${prev ? setChange(prev, e, s) : "—"}</td>`)}<td class="r num wide">${dec(e.sets.m.pp, 2)}</td></tr>`; });

  app.innerHTML = html`
    <div class="car-head"><div><p class="muted">${[groupLabel(car.group), car.maker, car.drivetrain].join(", ")}</p><h1>${car.name}</h1><p id="summary" class="lead"></p>
      <div class="btns"><a class="btn" href="${BASE}drag/${carsQuery(versions(hist).slice(0, 2).map((h, i) => (i ? { id, v: h.v } : { id })))}">${t("drag_car")}</a>
        <a class="btn ghost" href="${compareHref(id)}">${t("compare_car")}</a>
        <a class="btn ghost" href="${BASE}ranking/" id="back">${t("ranking_h1", groupLabel(car.group))}</a></div></div>
      ${carImg(id, "l", "", true)}</div>
    <div class="ctx" id="ctx"><p class="muted small" id="ctx-title" aria-live="polite"></p><button type="button" class="btn ghost" id="ctx-now" hidden>${t("ctx_now")}</button></div>
    <div id="spec"></div>
    ${car.notes?.text ? html`<section class="sec panel"><h2>${t("notes")}</h2><p class="mt">${car.notes.text}</p></section>` : ""}
    <div class="sec two">
      <section aria-labelledby="hist-h"><div class="sec-head"><h2 id="hist-h">${t("history")}</h2>
        <div class="seg" id="metric" role="group" aria-label="${t("history")}">${metrics.map(([k, l], i) => html`<button type="button" class="${i ? "" : "on"}" aria-pressed="${!i}" data-k="${k}">${l}</button>`)}</div></div>
        <div id="chart"></div>
        <div class="legend">${["h", "m", "l"].map((s) => html`<span><i class="${s}" style="border-color:var(--${s})"></i>${t("set_" + s)}</span>`)}</div>
        <p class="note" id="chart-alt" aria-live="polite">${chartAlt("pp")}</p></section>
      <section aria-labelledby="perf-h"><div class="sec-head"><h2 id="perf-h">${t("best_where")} ${info("track_types", t)}</h2></div><div id="perf-body"></div></section>
    </div>
    <section class="sec" aria-labelledby="chg-h"><div class="sec-head"><h2 id="chg-h">${t("bop_changes")}</h2>${changes.length > 1 ? html`<span class="muted small">${t("ctx_hint")}</span>` : ""}</div>
      ${changes.length > 1 ? html`<table id="changes"><thead><tr><th>${t("col_version")}</th><th class="wide">${t("col_date")}</th><th>${t("col_verdict")}</th>${["h", "m", "l"].map((s) => html`<th class="wide">${t("set_" + s)}</th>`)}<th class="r wide">PP</th></tr></thead><tbody>${changeRows}</tbody></table>`
        : html`<p id="changes">${t("no_changes", hist[0].v)}</p>`}</section>
    <div class="sec two"><section aria-labelledby="str-h"><div class="sec-head"><h2 id="str-h">${t("sec_straight")}</h2></div><div id="straight-body"></div></section>
      <section aria-labelledby="tech-h"><div class="sec-head"><h2 id="tech-h">${t("sec_tech")}</h2></div><div id="tech-body"></div></section></div>`;

  // the current version uses the real-pace class ranking (car.now); older versions keep their PP ranks
  const now = car.now;
  const nowBest = now ? Object.keys(now).reduce((a, b) => (now[b].rank < now[a].rank ? b : a), "m") : null;
  const trackNames = Object.fromEntries((car.tracks ?? []).map((r) => [r.id, r.name]));
  const brief = (e, i) => {
    // rank/tier = the medium-track one shown in the strip, so the page gives one position; best_set only picks the wording
    const b = { verdict: e.verdict, changed: e.changed, delta: e.delta, of: e.of, rank: e.sets.m.rank, tier: e.sets.m.tier, ...e.context };
    const m = { ...b, measured: measuredTracks(car.measured) };
    return i === latest && now ? { ...m, best_set: nowBest, rank: now.m.rank, tier: now.m.tier } : m;
  };
  const renderCtx = () => {
    const e = hist[selected], c = e.context, m = e.sets.m, isNow = selected === latest;
    const ranks = isNow && now ? now : e.sets;
    // what changed: on the current view the newest BoP that touched the car, like the ranking; otherwise the chosen version
    const i = isNow ? hist.findLastIndex((x) => x.changed && x.verdict) : e.changed && e.verdict ? selected : -1;
    const prev = hist[i - 1], change = i > 0 ? { v: hist[i].v, p: hist[i].sets.m.power_ps - prev.sets.m.power_ps, w: hist[i].sets.m.weight_kg - prev.sets.m.weight_kg } : null;
    app.querySelector("#ctx-title").textContent = isNow ? `${t("upd_h1", e.v)}, ${t("set_m").toLowerCase()}` : `${t("ctx_title", e.v, fmtDate(e.date))}, ${t("set_m").toLowerCase()}`;
    app.querySelector("#ctx-now").hidden = isNow;
    app.querySelector("#summary").textContent = summary(brief(e, selected));
    app.querySelector("#spec").innerHTML = specSheet(m, t, { rank: ranks.m.rank, tier: ranks.m.tier, of: e.of, source: isNow ? sourceText(now?.m, t) : "", change });
    app.querySelector("#tech-body").innerHTML = techSheet(m, c.handling, t);
    app.querySelector("#straight-body").innerHTML = straightSheet(m, e.of, t);
    app.querySelector("#perf-body").innerHTML = html`
      ${["h", "m", "l"].map((s) => html`<div class="fit"><span>${t("set_" + s)}</span><span class="bar" aria-hidden="true"><i style="width:${Math.round(c.fit[s] * 100)}%"></i></span><b class="num r">P${ranks[s].rank}</b></div>`)}
      <div class="facts"><div><h3>${t("strengths")}</h3><p>${traitNames(c.strengths)}</p></div><div><h3>${t("weaknesses")}</h3><p>${traitNames(c.weaknesses)}</p></div>
        <div><h3>${t("tyres_fuel")} ${info("estimates", t)}</h3><p>${t("wear_is", level(c.tyre_wear))}<br>${t("fuel_is", level(c.fuel_use))}</p></div>
        <div><h3>${t("track_fit")}</h3><p>${c.tracks.join(", ")}</p></div></div>
      ${car.measured?.length ? html`${measuredLines(car.measured, t, lang, trackNames)} ${info("measured", t)}` : ""}`;
    app.querySelectorAll("#changes [data-i]").forEach((r) => { const on = +r.dataset.i === selected; r.classList.toggle("sel", on); r.querySelector("button").setAttribute("aria-pressed", String(on)); });
  };
  const show = (i) => {
    selected = i; renderCtx();
    app.querySelector("#ctx").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  app.querySelector("#changes").onclick = (ev) => { const r = ev.target.closest("[data-i]"); if (r) show(+r.dataset.i); };
  app.querySelector("#ctx-now").onclick = () => { selected = latest; renderCtx(); app.querySelector("#back").focus({ preventScroll: true }); }; // the button hides itself: keep keyboard focus nearby
  app.querySelector("#metric").onclick = (ev) => {
    const k = ev.target.dataset.k; if (!k) return;
    app.querySelectorAll("#metric button").forEach((b) => { b.classList.toggle("on", b === ev.target); b.setAttribute("aria-pressed", String(b === ev.target)); });
    box.innerHTML = chart(hist, k, box.clientWidth || undefined);
    app.querySelector("#chart-alt").textContent = chartAlt(k);
  };
  app.querySelector("#back").onclick = () => { state.group = car.group; }; // the link names this class
  const box = app.querySelector("#chart");
  box.innerHTML = chart(hist, "pp", box.clientWidth || undefined);
  renderCtx();
}

const big = (v, d, unit) => (typeof v === "number" ? html`${dec(v, d)}${unit ? html`<small>${unit}</small>` : ""}` : "—");

// the strip under the title: class position, then the chosen version's medium-track numbers and what its BoP changed
export function specSheet(m, t, { rank, tier, of, source, change } = {}) {
  const diff = (n, unit, less) => (change ? html`<dd>${n ? html`${signed(n, unit, less)} ${t("in_version", change.v)}` : t("same")}</dd>` : "");
  return html`<dl class="figs" aria-label="${t("specs")}">
    <div><dt>${t("position")}</dt><dd class="big ${tier === "S" ? "S" : ""}">${rank ? html`${rank}<small>${t("of_n", of)}</small>` : "—"}</dd>${tier ? html`<dd>${t("level_x", tier)}${source ? `, ${source.charAt(0).toLowerCase()}${source.slice(1)}` : ""}</dd>` : ""}</div>
    <div><dt>${t("power")}</dt><dd class="big">${big(m.power_ps, 0, "PS")}</dd>${diff(change?.p, " PS")}</div>
    <div><dt>${t("weight")}</dt><dd class="big">${big(m.weight_kg, 0, "kg")}</dd>${diff(change?.w, " kg", true)}</div>
    <div><dt>PS/t ${info("ps_t", t)}</dt><dd class="big">${big(m.ps_per_t, 1)}</dd></div>
    <div><dt>PP ${info("pp", t)}</dt><dd class="big">${big(m.pp, 2)}</dd></div>
    <div><dt>0–1000 m</dt><dd class="big">${big(m.acc_1000, 2, "s")}</dd>${m.straight_rank ? html`<dd>${t("straight_nth", m.straight_rank)}</dd>` : ""}</div></dl>`;
}

// GT ENG!NE acceleration times with the BoP (mid-speed set); position = 0-1000 m time within the class
export function straightSheet(m, of, t) {
  return html`<dl class="figs four">
    <div><dt>0–400 m</dt><dd class="big">${big(m.acc_400, 2, "s")}</dd></div><div><dt>0–1000 m</dt><dd class="big">${big(m.acc_1000, 2, "s")}</dd></div>
    <div><dt>100–150 km/h</dt><dd class="big">${big(m.acc_100_150, 2, "s")}</dd></div><div><dt>${t("position")}</dt><dd class="big">${m.straight_rank ? html`P${m.straight_rank}<small>${t("of_n", of)}</small>` : "—"}</dd></div></dl>
    <p class="note">${t("straight_note")}</p>`;
}

export function techSheet(m, handling, t) {
  const hand = (f) => t({ N: "neutral", U: "understeer", O: "oversteer" }[f] || "—");
  return html`<dl class="figs pair">
    <div><dt>${t("balance")} ${info("balance", t)}</dt><dd class="big">${m.balance ?? "—"}</dd></div><div><dt>${t("handling")}</dt><dd class="big">${hand(handling?.low)} / ${hand(handling?.high)}</dd></div></dl>`;
}

// gt7-telemetry measurements (ADR 7): fuel is measured, grip is an indicator (GT7 does not send tyre wear)
const dec1 = (v, lang) => (lang === "pt" ? num(v, 1).replace(".", ",") : num(v, 1));
export const measuredTracks = (list) => new Set((list ?? []).map((m) => m.track)).size;
export function measuredLines(list, t, lang, names = {}) {
  if (!list?.length) return "";
  return html`<div class="note">${list.map((m) => {
    const track = names[m.track] ?? m.track.charAt(0).toUpperCase() + m.track.slice(1);
    const g = m.grip_loss_pct_per_lap === null ? null : -m.grip_loss_pct_per_lap;
    const grip = g === null ? "" : ` · ${t("m_grip")} ${g < 0 ? "−" : g > 0 ? "+" : ""}${dec1(Math.abs(g), lang)} ${t("per_lap")}`;
    return html`<div>${t("measured")} · ${track}, ${m.compound}, x1: ${t("m_fuel")} ${dec1(m.fuel_pct_per_lap, lang)} ${t("per_lap")}${grip} (${t("laps_n", m.laps)})</div>`;
  })}</div>`;
}

export const heroPic = (id) => html`${carImg(id, "l", "", true)}${Object.hasOwn(store.images ?? {}, id) ? html`<span class="reflection" aria-hidden="true">${carImg(id, "l")}</span>` : ""}`;

// drawn at the box's real width so axis text keeps its size (a stretched viewBox squashed it on phones)
// shortcut: not redrawn on resize/rotation (it then scales uniformly), add a ResizeObserver if that matters
function chart(hist, key, W = 1000) {
  const H = 260, P = { l: 56, r: 12, t: 12, b: 28 };
  const vals = hist.flatMap((e) => ["h", "m", "l"].map((s) => e.sets[s][key])).filter((v) => typeof v === "number");
  if (!vals.length) return html`<p class="muted">—</p>`;
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const x = (i) => P.l + (i / hist.length) * (W - P.l - P.r); // each version is a step of equal width, the current one included
  const y = (v) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const lines = ["l", "m", "h"].map((s) => {
    let d = "";
    hist.forEach((e, i) => { const v = e.sets[s][key]; if (typeof v !== "number") return; d += `${d ? ` H${x(i)} V${y(v)}` : `M${x(i)} ${y(v)}`} H${x(i + 1)}`; });
    return html`<path class="${s}" d="${d}" fill="none" stroke="var(--${s})" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  });
  const ticks = [0, 0.5, 1].map((f) => { const v = lo + f * (hi - lo); return html`<text x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end">${dec(v, key === "pp" ? 1 : 0)}</text><line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/>`; });
  const step = Math.ceil(hist.length / Math.max(2, Math.min(8, Math.floor((W - P.l) / 64)))); // ≥64 px per version label
  const last = hist.length - 1; // always labelled; skip a step label that would collide with it
  const xl = hist.map((e, i) => (i === last || (i % step === 0 && last - i >= step / 2) ? html`<text x="${x(i + 0.5)}" y="${H - 8}" text-anchor="middle">${e.v}</text>` : ""));
  return html`<svg class="chart" viewBox="0 0 ${W} ${H}" aria-hidden="true">${ticks}${lines}${xl}</svg>`; // #chart-alt is its text alternative
}

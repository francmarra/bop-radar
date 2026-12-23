import { t, I18N, lang, summary } from "../i18n.js";
import { BASE } from "../router.js";
import { html, num, info, sourceBadge, verdictArrow } from "../format.js";
import { load, store, state, groupLabel as gl } from "../data.js";
import { app, verdict, tierBadge, setBadge, deltaText, level } from "../ui.js";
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

export async function carPage(id) {
  const car = await load(`cars/${id}.json`);
  const hist = car.history;
  const changes = hist.filter((e, i) => e.changed || i === 0);
  let selected = hist.length - 1;
  const metrics = [["pp", "PP", 2], ["ps_per_t", "PS/t", 1], ["power_ps", t("power"), 0], ["weight_kg", t("weight"), 0]];
  const chartAlt = (k) => { // the chart's text alternative: first and last medium-track value of the chosen metric
    const [, label, d] = metrics.find((m) => m[0] === k);
    const vals = hist.map((e) => e.sets.m[k]).filter((v) => typeof v === "number");
    return vals.length ? t("chart_alt", label, num(vals[0], d), num(vals[vals.length - 1], d), hist.length) : "";
  };
  const changeRows = changes.slice().reverse().map((e) => html`
        <button type="button" class="row crow" data-i="${hist.indexOf(e)}"><span class="mono">${e.v}</span><span class="muted mono">${e.date}</span>
        <span>${e.verdict ? verdict(e.verdict) : html`<span class="muted">${t("first_seen")}</span>`}</span><span class="mono">${changeCell(hist[hist.indexOf(e) - 1], e)}</span>
        <span class="mono">${num(e.sets.m.pp, 2)}</span><span class="mono">${e.sets.m.rank}/${e.of} ${tierBadge(e.sets.m.tier)}</span></button>`);

  app.innerHTML = html`
    <p><a href="${BASE}ranking/" class="link-more" id="back">${t("back_rank", groupLabel(car.group))}</a></p>
    <section class="panel car-hero">
      <div class="hero-txt"><p class="hero-labels">${[groupLabel(car.group), car.maker, car.drivetrain].map((l) => html`<span>${l}</span>`)}</p><h1>${car.name}</h1><div id="now" class="now"></div>
        <a class="link-more" href="${BASE}drag/${carsQuery(versions(hist).slice(0, 2).map((h, i) => (i ? { id, v: h.v } : { id })))}">${t("drag_car")}</a></div>
      <div class="hero-pic">${heroPic(id)}</div>
      <div id="spec"></div>
      <p id="summary" class="lead"></p>
    </section>
    ${car.notes?.text ? html`<div class="card" style="margin-bottom:18px"><h3>${t("notes")}</h3><p>${car.notes.text}</p></div>` : ""}
    <details class="panel sec" open><summary><h2>${t("history")}</h2></summary><div class="toolbar between">
      <div class="seg" id="metric" role="group" aria-label="${t("history")}">${metrics.map(([k, l], i) => html`<button type="button" class="${i ? "" : "on"}" aria-pressed="${!i}" data-k="${k}">${l}</button>`)}</div></div>
      <div id="chart"></div>
      <p class="muted small" id="chart-alt" aria-live="polite">${chartAlt("pp")}</p>
      <div class="legend">${["h", "m", "l"].map((s) => html`<span><i class="${s}" style="border-color:var(--${s})"></i>${t("set_" + s + "_long")}</span>`)}</div>
      <h2 class="mt">${t("bop_changes")}</h2>
      ${changes.length > 1 ? html`<p class="muted small">${t("ctx_hint")}</p>
      <div class="rows" id="changes"><div class="row crow head"><span>${t("col_version")}</span><span>${t("col_date")}</span><span>${t("col_verdict")}</span><span>${t("col_pw")}</span><span>PP</span><span>${t("col_pp_rank")}</span></div>
      ${changeRows}
      </div>` : html`<p id="changes">${t("no_changes", hist[0].v)}</p>`}
    </details>
    <details class="panel sec" id="perf"><summary><h2>${t("sec_perf")}</h2></summary><p class="muted small" id="ctx-title"></p><div class="grid" id="perf-body"></div></details>
    <details class="panel sec"><summary><h2>${t("sec_straight")}</h2></summary><div id="straight-body"></div></details>
    <details class="panel sec"><summary><h2>${t("sec_tech")}</h2></summary><div id="tech-body"></div></details>
    <details class="panel sec"><summary><h2>${t("sec_tyres")}</h2></summary><div class="grid" id="tyres-body"></div></details>`;

  // the current version uses the real-pace class ranking (car.now); older versions keep their PP ranks
  const latest = hist.length - 1;
  const now = car.now;
  const nowBest = now ? Object.keys(now).reduce((a, b) => (now[b].rank < now[a].rank ? b : a), "m") : null;
  const trackNames = Object.fromEntries((car.tracks ?? []).map((r) => [r.id, r.name]));
  const brief = (e, i) => {
    // rank/tier = the medium-track one shown in the header, so the page gives one position; best_set only picks the wording
    const b = { verdict: e.verdict, changed: e.changed, delta: e.delta, of: e.of, rank: e.sets.m.rank, tier: e.sets.m.tier, ...e.context };
    const m = { ...b, measured: measuredTracks(car.measured) };
    return i === latest && now ? { ...m, best_set: nowBest, rank: now.m.rank, tier: now.m.tier } : m;
  };
  const renderCtx = () => {
    const e = hist[selected], c = e.context, m = e.sets.m;
    const head = selected === latest && now ? now.m : m;
    const ch = selected === latest ? hist.findLast((x) => x.changed && x.verdict) : e.changed && e.verdict ? e : null; // latest view: the newest BoP that touched the car, like the ranking
    app.querySelector("#now").innerHTML = html`<span class="tower ${head.tier}">${tierBadge(head.tier)}<b>P${head.rank}</b><span>/ ${e.of}</span></span> ${selected === latest ? sourceBadge(now?.m, t) : ""} ${ch ? html`${verdictArrow(ch.verdict, t)} <span class="mono">${deltaText(ch.delta)}</span>` : ""}`;
    app.querySelector("#ctx-title").textContent = t("ctx_title", e.v, e.date);
    app.querySelector("#summary").textContent = summary(brief(e, selected));
    const fit = ["h", "m", "l"].map((s) => html`<div class="fit">${setBadge(s)} <span class="muted mono">#${selected === latest && now ? now[s].rank : e.sets[s].rank}</span>
      <div class="bar"><i style="width:${Math.round(c.fit[s] * 100)}%;background:var(--${s})"></i></div></div>`);
    app.querySelector("#spec").innerHTML = specSheet(m, t);
    app.querySelector("#tech-body").innerHTML = techSheet(m, c.handling, t);
    app.querySelector("#straight-body").innerHTML = straightSheet(m, e.of, t);
    app.querySelector("#perf-body").innerHTML = html`
      <div class="card"><h3>${t("track_fit")} ${info("track_types", t)}</h3>${fit}<div class="note">${c.tracks.join(", ")}</div></div>
      <div class="card"><h3>${t("strengths")}</h3><div class="chips">${c.strengths.length ? c.strengths.map((s) => html`<span>${I18N[lang].tr[s]}</span>`) : html`<span class="soft">${t("none")}</span>`}</div>
        <h3 class="mt">${t("weaknesses")}</h3><div class="chips">${c.weaknesses.length ? c.weaknesses.map((s) => html`<span class="weak">${I18N[lang].tr[s]}</span>`) : html`<span class="soft">${t("none")}</span>`}</div></div>`;
    app.querySelector("#tyres-body").innerHTML = html`
      <div class="card"><h3>${t("tyre_wear")} ${info("estimates", t)}</h3>${level(c.tyre_wear)}<h3 class="mt">${t("fuel_use")}</h3>${level(c.fuel_use)}<div class="note">${t("estimates")}</div>${car.measured?.length ? html`${measuredLines(car.measured, t, lang, trackNames)} ${info("measured", t)}` : ""}</div>`;
    app.querySelectorAll("#changes [data-i]").forEach((r) => r.classList.toggle("sel", +r.dataset.i === selected));
  };
  app.querySelector("#changes").onclick = (ev) => { const r = ev.target.closest("[data-i]"); if (r) { selected = +r.dataset.i; renderCtx(); const perf = app.querySelector("#perf"); perf.open = true; perf.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } };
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

// hero headline: the four numbers that matter, from the selected version's medium-track BoP
export function specSheet(m, t) {
  const val = (v, d, unit) => (typeof v === "number" ? html`${num(v, d)}${unit ? html`<small>${unit}</small>` : ""}` : "—");
  return html`<dl class="spec" aria-label="${t("specs")}">
    <div><dt>${t("power")}</dt><dd>${val(m.power_ps, 0, "PS")}</dd></div><div><dt>${t("weight")}</dt><dd>${val(m.weight_kg, 0, "kg")}</dd></div>
    <div><dt>PS/t ${info("ps_t", t)}</dt><dd>${val(m.ps_per_t, 1)}</dd></div><div><dt>PP</dt><dd>${val(m.pp, 2)}</dd></div></dl>`;
}

// GT ENG!NE acceleration times with the BoP (mid-speed set); position = 0-1000 m time within the class
export function straightSheet(m, of, t) {
  const sec = (v) => (typeof v === "number" ? html`${num(v, 2)}<small>s</small>` : "—");
  return html`<dl class="spec">
    <div><dt>0–400 m</dt><dd>${sec(m.acc_400)}</dd></div><div><dt>0–1000 m</dt><dd>${sec(m.acc_1000)}</dd></div>
    <div><dt>100–150 km/h</dt><dd>${sec(m.acc_100_150)}</dd></div><div><dt>${t("straight_pos")}</dt><dd>${m.straight_rank ? html`P${m.straight_rank}<small>/ ${of}</small>` : "—"}</dd></div></dl>
    <p class="muted small">${t("straight_note")}</p>`;
}

// the rest of the old spec sheet, in the "Technical details" section
export function techSheet(m, handling, t) {
  const hand = (f) => t({ N: "neutral", U: "understeer", O: "oversteer" }[f] || "—");
  return html`<dl class="spec">
    <div><dt>${t("balance")} ${info("balance", t)}</dt><dd>${m.balance ?? "—"}</dd></div><div><dt>${t("handling")}</dt><dd>${hand(handling?.low)} / ${hand(handling?.high)}</dd></div></dl>`;
}

// the picture plus a mirrored copy as floor reflection; the silhouette gets none
// gt7-telemetry measurements (ADR 7): fuel is measured, grip is an indicator (GT7 does not send tyre wear)
const dec = (v, lang) => (lang === "pt" ? num(v, 1).replace(".", ",") : num(v, 1));
export const measuredTracks = (list) => new Set((list ?? []).map((m) => m.track)).size;
export function measuredLines(list, t, lang, names = {}) {
  if (!list?.length) return "";
  return html`<div class="note">${list.map((m) => {
    const track = names[m.track] ?? m.track.charAt(0).toUpperCase() + m.track.slice(1);
    const g = m.grip_loss_pct_per_lap === null ? null : -m.grip_loss_pct_per_lap;
    const grip = g === null ? "" : ` · ${t("m_grip")} ${g < 0 ? "−" : g > 0 ? "+" : ""}${dec(Math.abs(g), lang)} ${t("per_lap")}`;
    return html`<div>${t("measured")} · ${track}, ${m.compound}, x1: ${t("m_fuel")} ${dec(m.fuel_pct_per_lap, lang)} ${t("per_lap")}${grip} (${t("laps_n", m.laps)})</div>`;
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
  const x = (i) => P.l + (i / Math.max(1, hist.length - 1)) * (W - P.l - P.r);
  const y = (v) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const lines = ["l", "m", "h"].map((s) => {
    let d = "";
    hist.forEach((e, i) => { const v = e.sets[s][key]; if (typeof v !== "number") return; d += d ? ` H${x(i)} V${y(v)}` : `M${x(i)} ${y(v)}`; });
    return html`<path class="${s}" d="${d}" fill="none" stroke="var(--${s})" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  });
  const ticks = [0, 0.5, 1].map((f) => { const v = lo + f * (hi - lo); return html`<text x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end">${v.toFixed(key === "pp" ? 1 : 0)}</text><line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/>`; });
  const step = Math.ceil(hist.length / Math.max(2, Math.min(8, Math.floor((W - P.l) / 64)))); // ≥64 px per version label
  const last = hist.length - 1; // last label ends at the edge so it isn't clipped; skip a step label that would collide with it
  const xl = hist.map((e, i) => (i === last || (i % step === 0 && last - i >= step / 2) ? html`<text x="${x(i)}" y="${H - 8}" text-anchor="${i === last && i ? "end" : "middle"}">${e.v}</text>` : ""));
  return html`<svg class="chart" viewBox="0 0 ${W} ${H}" aria-hidden="true">${ticks}${lines}${xl}</svg>`; // #chart-alt is its text alternative
}

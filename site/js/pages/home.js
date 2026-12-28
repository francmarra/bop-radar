import { t, lang } from "../i18n.js";
import { BASE, compareLink } from "../router.js";
import { html, raw, sourceText } from "../format.js";
import { store, state } from "../data.js";
import { app, gapSec, lastDelta } from "../ui.js";
import { updateTotals } from "../bop.js";
import { classChange, changedIn } from "../bopmap.js";
import { moves, driven, place } from "../startline.js";
import { weekRaces, classLabel, srcText } from "./week.js";
import { carLink, trackLink, findCar, rulesText } from "../week.js";
import { carImg } from "../carimg.js";
import { topCar } from "./ranking.js";

const carHref = (id) => `${BASE}car/${encodeURIComponent(id)}/`;
const linked = (id, cls, body) => (id ? html`<a class="${cls}" href="${carHref(id)}">${body}</a>` : html`<span class="${cls}">${body}</span>`); // a car we do not know yet has no page

// the race whose top 100 one car owns the most; undefined early in the week, before any board has 100 laps
export const topBoard = (races) => races.filter((r) => r.board?.length).sort((a, b) => b.board[0].share - a.board[0].share)[0];

// a full board is a wall with one picture per driver (share = laps out of 100); before that, the three best bets
function race(ix, r, first) {
  const head = html`<div class="board-head"><h2>${t("race_letter", r.race)}, ${trackLink(r)}</h2><span class="muted">${[classLabel(r), rulesText(r, t)].filter(Boolean).join(", ")}</span></div>`;
  if (r.kind === "one-make" && r.car) return html`<section class="board line">${head}<p>${raw(t("one_make", carLink(ix, r.car)))}</p></section>`; // carLink escapes the name
  if (!r.board?.length) return html`<section class="board">${head}<ol class="picks">${(r.cars ?? []).slice(0, 3).map((c, i) => { const id = findCar(ix, c)?.id; return html`<li class="${c.source === "estimate" ? "is-est" : ""}">${linked(id, "", html`<span class="pos ${i ? "" : "S"}">${i + 1}</span>${carImg(id, "s")}<span><b>${c.name}</b><small>${srcText(c)}</small></span>`)}</li>`; })}</ol></section>`;
  const gap = new Map(r.cars.map((c) => [c.id, c.gap_s])), few = r.cars.length < 5; // the guide keeps five cars: with fewer, whoever is missing had too few laps
  return html`<section class="board">${head}
    <div class="wall" role="img" aria-label="${t("board_label", r.board.map((b) => `${b.share} ${b.name}`).join(", "))}">${r.board.map((b, i) => Array.from({ length: b.share }, () => html`<i data-c="${i}">${carImg(b.id, "s", "", first)}</i>`))}</div>
    <ul class="who">${r.board.map((b, i) => html`<li data-c="${i}">${linked(findCar(ix, b)?.id, `g${b.share < 10 ? " few" : ""}`, html`<span class="n">${b.share}</span><b>${b.name}</b><small class="muted">${gapSec(gap.get(b.id)) || (few ? t("board_few") : "")}</small>`)}</li>`)}</ul></section>`;
}

// entry page: who drives what in this week's top 100, what the newest BoP did, the class leaders
export async function homePage() {
  const ix = store.index, u = ix.updates[0];
  const races = (await weekRaces()).filter((r) => r.board?.length || r.cars?.length || (r.kind === "one-make" && r.car)).sort((a, b) => (a.kind === "one-make") - (b.kind === "one-make")), top = topBoard(races);
  const tot = updateTotals(u?.counts);
  const leaders = ix.groups.map((x) => [x, topCar(x, state.set)]).filter(([, c]) => c);

  app.innerHTML = html`<div class="home">
    <h1>${top ? t("home_top", top.board[0].share, top.track.replaceAll(" ", "\u00a0"), top.board[0].name.replace(/ \(?Gr\.\d.*$/, "")) : races.length ? t("week_strip") : t("home_title")}</h1>
    ${races.map((r) => race(ix, r, r === top))}
    ${races.length ? html`<p class="note">${top ? t("board_note") : ""} <a class="link-more" href="${BASE}week/">${t("see_guide")}</a></p>` : ""}
    ${u ? html`<section class="stage" aria-labelledby="bop-h"><div class="pin"><div class="stage-head"><div><h2 id="bop-h">${t("home_bop", u.version, tot.buff, tot.nerf, tot.mixed)}</h2><p class="muted" id="moves-note"></p></div>
      <div class="seg" id="groups" role="group" aria-label="${t("drag_class")}">${ix.groups.map((g) => html`<button type="button" data-g="${g.id}">${g.label}</button>`)}</div></div>
      <ol class="moves"></ol><p><a class="link-more" id="all"></a></p></div></section>` : ""}
    <section class="sec" aria-labelledby="lead-h">
      <div class="sec-head"><h2 id="lead-h">${t("leaders_title")}</h2><a class="link-more" href="${BASE}ranking/">${t("see_ranking")}</a></div><p class="muted">${t("est_colour")}</p>
      <ul class="front">${leaders.map(([x, c]) => { const s = c.sets[state.set]; return html`<li class="${s.source === "real" ? "" : "is-est"}"><a href="${carHref(c.id)}">${carImg(c.id, "l")}<b>${c.name}</b><span class="muted small">${x.label}, ${sourceText(s, t)}</span></a></li>`; })}</ul></section>
    <section class="sec" aria-labelledby="more-h"><div class="sec-head"><h2 id="more-h">${t("more_title")}</h2></div>
      <ul class="more">${[["meta/", "meta_title", "meta_card"], ["series/", "series_title", "series_card"], [null, "compare_title", "compare_card"], ["drag/", "drag_title", "drag_card"]].map(([path, title, text]) => html`<li><a href="${path ? BASE + path : compareLink(lang)}"><b>${t(title)}</b><span class="muted small">${t(text)}</span></a></li>`)}</ul></section></div>`;

  app.querySelectorAll(".board").forEach((board) => { // pointing at a car leaves only its pictures lit
    const wall = board.querySelector(".wall"), who = board.querySelector(".who");
    if (!wall) return;
    const pick = (e) => { const c = e.target.closest("li")?.dataset.c; wall.classList.toggle("pick", c !== undefined); wall.querySelectorAll("i").forEach((i) => i.classList.toggle("on", i.dataset.c === c)); };
    for (const e of ["pointerover", "focusin"]) who.addEventListener(e, pick);
    for (const e of ["pointerleave", "focusout"]) who.addEventListener(e, () => wall.classList.remove("pick"));
  });
  if (u) startLine(ix, u);
}

function startLine(ix, u) {
  const sec = app.querySelector(".stage"), pin = sec.querySelector(".pin"), list = sec.querySelector(".moves"), groups = sec.querySelector("#groups"), all = sec.querySelector("#all");
  const pinned = matchMedia("(min-height: 600px) and (prefers-reduced-motion: no-preference)"); // same condition as .stage in style.css
  let rows = [], scale, width, queued = 0;

  const paint = () => {
    queued = 0;
    if (!rows.length) return;
    const box = sec.getBoundingClientRect(), p = pinned.matches ? ((parseFloat(getComputedStyle(pin).top) || 0) - box.top) / Math.max(1, box.height - pin.offsetHeight) : 1;
    const run = driven(p, scale), W = rows[0].go.clientWidth - rows[0].car.clientWidth;
    for (const r of rows) {
      const at = place(r.k, run, scale, W);
      r.car.style.transform = `translate3d(${at.x}px, 0, 0)`;
      r.bar.style.transform = `translate3d(${at.from}px, 0, 0) scaleX(${at.trail})`;
      r.end.style.opacity = at.done ? 1 : 0;
    }
  };
  const draw = () => {
    const g = ix.groups.find((x) => x.id === state.group), { v, set } = classChange(g.cars, ix.updates, g.id), m = moves(g.cars, v, set);
    scale = m; width = list.clientWidth;
    groups.querySelectorAll("button").forEach((b) => { const on = b.dataset.g === g.id; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    sec.querySelector("#moves-note").textContent = v ? `${v === u.version ? "" : t("moves_old", u.version, g.label, v)}${t("moves_note", t("set_" + set))}` : t("never_changed");
    all.hidden = !v;
    if (v) { all.href = `${BASE}update/${encodeURIComponent(v)}/`; all.textContent = t("see_n_changes", g.cars.filter((c) => changedIn(c, v)).length, g.label); }
    const li = ({ c, k }) => html`<li class="mv"><span class="go" aria-hidden="true"><u></u><i class="${k > 0 ? "gain" : "loss"}"></i>${carImg(c.id, "s")}</span><span><a href="${carHref(c.id)}"><b>${c.name}</b></a><span class="end">${lastDelta(c, set)}</span></span></li>`;
    list.style.setProperty("--o", (m.gain / (m.gain + m.loss || 1)).toFixed(4));
    // the pinned box can't scroll: leave out the smallest changes, from the longer side, until it fits
    const { gains, losses } = m;
    do {
      list.innerHTML = gains.length + losses.length ? html`<li class="mv cap" aria-hidden="true"><span class="go"><u></u><span class="from">${t("moves_from", v)}</span></span></li>${gains.map(li)}${losses.slice().reverse().map(li)}` : "";
    } while (pinned.matches && pin.scrollHeight > pin.clientHeight && gains.length + losses.length > 2 && (gains.length >= losses.length ? gains : losses).pop());
    rows = [...list.querySelectorAll(".mv:not(.cap)")].map((el, i) => ({ k: [...gains, ...losses.slice().reverse()][i].k, go: el.querySelector(".go"), car: el.querySelector(".car-img"), bar: el.querySelector("i"), end: el.querySelector(".end") }));
    paint();
  };
  groups.onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) { state.group = b.dataset.g; draw(); } };
  const onScroll = () => { if (!sec.isConnected) removeEventListener("scroll", onScroll); else queued ||= requestAnimationFrame(paint); };
  addEventListener("scroll", onScroll, { passive: true });
  draw();
  new ResizeObserver(() => { if (list.clientWidth !== width) draw(); }).observe(list);
  pinned.onchange = () => { if (sec.isConnected) draw(); };
  document.fonts.ready.then(() => { if (sec.isConnected) draw(); }); // the wide titles change how many cars fit
}

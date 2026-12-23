import { t } from "../i18n.js";
import { BASE } from "../router.js";
import { html, sourceBadge } from "../format.js";
import { store, state } from "../data.js";
import { app } from "../ui.js";
import { updateTotals } from "../bop.js";
import { weekRaces } from "./week.js";
import { carLink, trackLink, findCar, rulesText } from "../week.js";
import { carImg } from "../carimg.js";
import { topCar } from "./ranking.js";

const carHref = (c) => `${BASE}car/${encodeURIComponent(c.id)}/`;
const raceClass = (r) => (r.kind === "one-make" ? t("one_make_label") : r.category);
const pct = (n, all) => (all ? (100 * n) / all : 0);

// one race of the programme: track, class, top 3 picks (or the one-make car)
const race = (ix, r) => html`<li class="prog-race">
  <span class="big-letter" aria-hidden="true">${r.race}</span>
  <h2>${trackLink(r)}</h2>
  <p class="cls"><span class="sr">${t("race_letter", r.race)}, </span>${raceClass(r)}</p>
  ${rulesText(r, t) ? html`<p class="rules muted small">${rulesText(r, t)}</p>` : ""}
  ${r.kind === "bop" && r.cars?.length
    ? html`<ol class="picks">${r.cars.slice(0, 3).map((c) => html`<li>${carImg(findCar(ix, c)?.id ?? c.id, "s")}${carLink(ix, c)}</li>`)}</ol>`
    : r.kind === "one-make" && r.car ? html`<p>${carLink(ix, r.car)}</p>` : ""}
</li>`;

// entry page: this week's three Daily Races as a race programme, then class leaders, then the latest BoP update
export async function homePage() {
  const ix = store.index;
  const u = ix.updates[0];
  const races = await weekRaces();
  const tot = updateTotals(u?.counts);
  const all = tot.buff + tot.nerf + tot.mixed;
  const leaders = ix.groups.map((x) => [x, topCar(x, state.set)]).filter(([, c]) => c);

  app.innerHTML = html`
    ${races.length
      ? html`<section class="programme" aria-labelledby="prog-h">
          <div class="prog-head"><h1 id="prog-h">${t("week_strip")}</h1><a class="link-more" href="${BASE}week/">${t("see_guide")}</a></div>
          <ol class="prog">${races.map((r) => race(ix, r))}</ol>
        </section>`
      : html`<section class="programme"><h1>${t("home_title")}</h1><p class="lead">${t("bop_explain")}</p></section>`}
    <section class="leaders" aria-labelledby="lead-h">
      <div class="sec-head"><h2 id="lead-h">${t("leaders_title")}</h2><a class="link-more" href="${BASE}ranking/">${t("see_ranking")}</a></div>
      <ul class="lead-strip">${leaders.map(([x, c]) => html`<li><a href="${carHref(c)}">${carImg(c.id, "s")}<span class="lead-grp">${x.label}</span><b>${c.name}</b>${sourceBadge(c.sets[state.set], t)}</a></li>`)}</ul>
      <p class="mt"><a class="link-more" href="${BASE}drag/">${t("drag_title")}</a> <span class="muted">${t("drag_lead")}</span></p>
    </section>
    ${u ? html`<section class="bopline" aria-labelledby="bop-h">
      <div class="sec-head"><h2 id="bop-h">${t("latest")}: ${u.version}</h2><a class="link-more" href="${BASE}update/${encodeURIComponent(u.version)}/">${t("see_changes")}</a></div>
      <div class="split" aria-hidden="true"><i class="up" style="width:${pct(tot.buff, all)}%"></i><i style="width:${pct(tot.mixed, all)}%"></i><i class="down" style="width:${pct(tot.nerf, all)}%"></i></div>
      <p class="bop-nums"><span class="up"><b>${tot.buff}</b>${t("n_faster")}</span><span class="down"><b>${tot.nerf}</b>${t("n_slower")}</span>${tot.mixed ? html`<span class="muted"><b>${tot.mixed}</b>${t("n_mixed")}</span>` : ""}</p>
    </section>` : ""}`;
}

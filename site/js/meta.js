/* Meta history and nerf risk: view helpers. DOM-free. */
import { html } from "./format.js";

// month: "2026-12", or any date in it
export const monthName = (month, lang) => new Intl.DateTimeFormat(lang === "pt" ? "pt-PT" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(month.slice(0, 7) + "-01"));

// cars tied on the share we show led the month together
export const leaders = (cars) => cars.filter((c) => c.share === cars[0].share);

// each car with the class of its bar segment and swatch: the leader's purple, then one neutral step per place
export const steps = (cars) => cars.map((c, i) => ({ ...c, cls: c.share === cars[0].share ? "n0" : `n${Math.min(i, 4)}` }));

// widths are shares of the whole track, so what is left empty is every other car
export const shareBar = (cars) => html`<div class="share-bar" aria-hidden="true">${steps(cars).map((c) => html`<i class="${c.cls}" style="width:${c.share}%"></i>`)}</div>`;

export const pct = (part, all) => (all > 0 ? Math.round((100 * part) / all) : null);

// what the backtest measured, or null while there is nothing to compare
export function nerfOdds(nerf) {
  const top = pct(nerf?.slower, nerf?.cases), all = pct(nerf?.all_slower, nerf?.all_cases);
  return top === null || all === null ? null : { top, all };
}

// per class since the last BoP: "early" (too few races), "none" (no car over the threshold) or its cars
export const watchState = (watch, group) => { const g = watch?.groups?.[group]; return !g ? "early" : g.cars?.length ? "cars" : "none"; };

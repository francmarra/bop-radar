/* World Series by brand: what the page works out from series.json. DOM-free. */
import { fold } from "./format.js";

export const brandSlug = (name) => fold(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// the brand in the link (?brand=toyota); none or unknown = the first in the table
export const pickMaker = (makers, search) => {
  const want = brandSlug(new URLSearchParams(search).get("brand"));
  return makers.find((m) => brandSlug(m.maker) === want) ?? makers[0];
};
export const roundName = (round) => round.short ?? round.track;

// indexes of the rounds outside a brand's best `bestOf`; of equal positions the later round goes
export const leftOut = (rounds, bestOf) => new Set(rounds.map((r, i) => [r.pos, i])
  .sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(bestOf ?? rounds.length).map(([, i]) => i));

// best and worst position with every round (index) that has it; real = race laps behind all of them
export function extremes(rounds) {
  const side = (pos) => {
    const at = rounds.flatMap((r, i) => (r.pos === pos ? [i] : []));
    return { pos, at, real: at.every((i) => rounds[i].real) };
  };
  const all = rounds.map((r) => r.pos);
  return { best: side(Math.min(...all)), worst: side(Math.max(...all)) };
}

export function evidence(makers) {
  const all = makers.flatMap((m) => m.rounds);
  return { total: all.length, real: all.filter((r) => r.real).length, old: all.filter((r) => r.old_bop).length };
}

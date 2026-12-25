import test from "node:test";
import assert from "node:assert/strict";
import { updateTotals } from "../../site/js/bop.js";
test("updateTotals sums every class", () => {
  assert.deepEqual(updateTotals({ gr3: { buff: 34, nerf: 12, mixed: 3 }, gr4: { buff: 11, nerf: 19 } }), { buff: 45, nerf: 31, mixed: 3 });
  assert.deepEqual(updateTotals(undefined), { buff: 0, nerf: 0, mixed: 0 });
});

import { withNewCars } from "../../site/js/bop.js";
test("updates list: versions that only brought cars join in, newest first by number", () => {
  const updates = [{ version: "1.73", counts: { gr3: {} } }, { version: "1.9", counts: { gr1: {} } }];
  const news = [{ version: "1.73", date: "d", groups: { gr3: [{ id: "p" }] } }, { version: "1.10", date: "2026-06-11", groups: { gr1: [{ id: "x" }] } }];
  const rows = withNewCars(updates, news);
  assert.deepEqual(rows.map((r) => r.version), ["1.73", "1.10", "1.9"]);
  assert.deepEqual(rows[0], { ...updates[0], added: news[0].groups });
  assert.deepEqual(rows[1], { version: "1.10", date: "2026-06-11", added: news[1].groups }); // no counts: no update page
  assert.equal(rows[2].added, undefined);
  assert.deepEqual(withNewCars(updates, undefined).map((r) => r.version), ["1.73", "1.9"]); // data from before new_cars
});

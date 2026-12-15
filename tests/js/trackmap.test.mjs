import test from "node:test";
import assert from "node:assert/strict";

globalThis.document = { getElementById: () => null };
const { mapSvg, lapTime, BANDS } = await import("../../site/js/trackmap.js");

test("mapSvg draws one closed line split by speed band, with a start mark", () => {
  const pts = [[0, 0, 80], [100, 0, 240], [100, 50, 240], [0, 50, 80]];
  const s = String(mapSvg(pts, 'Spa "map"'));
  assert.ok(s.startsWith("<svg") && s.includes("<circle"));
  assert.ok(s.includes('class="b0"') && s.includes(`class="b${BANDS - 1}"`));
  assert.ok(s.includes("&quot;map&quot;") && !/NaN|undefined/.test(s));  // label escaped by html``
  const runs = [...s.matchAll(/points="([^"]+)"/g)].map((m) => m[1].split(" "));
  assert.deepEqual(runs.at(-1).at(-1), "0.0,0.0");  // closes back on the start
});

test("mapSvg needs a few points", () => assert.equal(mapSvg([[0, 0, 1]], "x"), ""));

test("lapTime formats minutes", () => assert.equal(lapTime(137.229), "2:17.229"));

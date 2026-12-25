import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// BASE carries the language (pt/), files only exist at the root: a file link built on BASE is dead on every Portuguese page
test("links to files start at ROOT, not at BASE", () => {
  const dir = new URL("../../site/js/", import.meta.url);
  const files = readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith(".js"));
  assert.ok(files.length > 20);
  for (const f of files) {
    const src = readFileSync(new URL(String(f).replaceAll("\\", "/"), dir), "utf8");
    assert.doesNotMatch(src, /\$\{BASE\}(?:data|img|og|compare)\/|\$\{BASE\}[\w/-]*\.\w+"/, String(f));
  }
});

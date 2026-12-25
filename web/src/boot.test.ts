import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import page from "../index.html?raw";

/** The inline script that index.html runs before first paint. */
const boot = new Function(/<script id="boot">([\s\S]*?)<\/script>/.exec(page)![1]!);
const root = document.documentElement;

beforeEach(() => {
  localStorage.clear();
  root.lang = "";
  delete root.dataset.theme;
  window.history.replaceState(null, "", "/compare/");
});
afterEach(() => vi.restoreAllMocks());

const langFor = (browser: string, saved?: string, search = "") => {
  vi.spyOn(window.navigator, "language", "get").mockReturnValue(browser);
  if (saved) localStorage.setItem("lang", saved);
  window.history.replaceState(null, "", `/compare/${search}`);
  boot();
  return root.lang;
};

describe("language: ?lang, then the saved one, then the browser", () => {
  it.each([
    ["pt-PT", undefined, "", "pt"],
    ["en-GB", undefined, "", "en"],
    ["fr-FR", undefined, "", "en"],
    ["pt-BR", "en", "", "en"],
    ["en-GB", "pt", "", "pt"],
    ["en-GB", "en", "?ids=a,b&lang=pt", "pt"],
    ["en-GB", "pt", "?lang=xx", "pt"],
    ["en-GB", "xx", "", "en"],
  ])("browser %s, saved %s, %s -> %s", (browser, saved, search, lang) => {
    expect(langFor(browser, saved, search)).toBe(lang);
  });
});

it("applies a saved theme and leaves the default dark alone", () => {
  boot();
  expect(root.dataset.theme).toBeUndefined();
  localStorage.setItem("theme", "light");
  boot();
  expect(root.dataset.theme).toBe("light");
});

it("still works when storage is blocked", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  expect(langFor("pt-PT")).toBe("pt");
  expect(langFor("pt-PT", undefined, "?lang=en")).toBe("en");
});

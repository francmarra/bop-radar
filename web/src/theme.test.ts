import { expect, it } from "vitest";
import site from "../../site/style.css?raw";
import theme from "./theme.css?raw";

const tokens = (css: string, selector: string) => {
  const from = css.indexOf(`${selector} {`);
  expect(from, selector).toBeGreaterThanOrEqual(0);
  const body = css.slice(from, css.indexOf("}", from)).replace(/\/\*.*?\*\//gs, "");
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
};

it.each([":root", ':root[data-theme="light"]'])("%s has the same tokens as the site", (selector) => {
  const expected = tokens(site, selector);
  expect(Object.keys(expected).length).toBeGreaterThan(10);
  expect(tokens(theme, selector)).toEqual(expected);
});

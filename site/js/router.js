/* Path-based routing. The site root is derived from this module's URL, so the same build works under
   /bop-radar/ on GitHub Pages and under / locally, at any page depth. */

export const basePath = (moduleUrl) => new URL("../", moduleUrl).pathname;
export const ROOT = basePath(import.meta.url); // data, pictures and the comparator live here

/* English pages sit at the root, Portuguese ones under pt/ — the address alone decides the language of a page.
   BASE is the root of the current language: every link to a page starts with it. */
export const langOf = (pathname, root = ROOT) => (pathname.startsWith(root + "pt/") || pathname === root + "pt" ? "pt" : "en");
export const langBase = (lang, root = ROOT) => (lang === "pt" ? root + "pt/" : root);
export let BASE = langBase(langOf(globalThis.location?.pathname ?? ""));
export const setBase = (lang) => { BASE = langBase(lang); };
// the same page in the other language
export const inLang = (pathname, lang, root = ROOT) => {
  const from = langBase(langOf(pathname, root), root);
  return langBase(lang, root) + (pathname.startsWith(from) ? pathname.slice(from.length) : "");
};
// the comparator is one app for both languages, so the language travels in the query
export const compareLink = (lang, ids = [], root = ROOT) => {
  const q = [ids.length ? `ids=${ids.map(encodeURIComponent).join(",")}` : "", lang === "pt" ? "lang=pt" : ""].filter(Boolean).join("&");
  return `${root}compare/${q ? "?" + q : ""}`;
};

const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } }; // a stray % must not break routing
export const pathOf = (pathname, base = BASE) =>
  (pathname.startsWith(base) ? pathname.slice(base.length) : pathname).split("/").filter(Boolean).map(decode);

// an href as written in the HTML ("./", "week/", "../../week/" or "/bop-radar/week/" in 404.html) -> path under the root
export const rootPath = (href, base = ROOT) =>
  href.startsWith(base) ? href.slice(base.length) : href.replace(/^(\.\.?\/)+/, "").replace(/^\.$/, "");

// links shared before the switch to paths looked like #/car/x
export function hashToPath(hash) {
  if (!/^#\//.test(hash ?? "")) return null;
  const segs = hash.slice(2).split("/").filter(Boolean);
  return segs.length ? segs.join("/") + "/" : "";
}

export const link = (path, base = BASE) => base + path;

export function shouldIntercept(e, a, origin, base = BASE, current = "") {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return false;
  const u = new URL(a.href);
  if (u.origin !== origin || !u.pathname.startsWith(base)) return false;
  if (u.hash && u.pathname === current) return false; // in-page anchor (skip link)
  if (u.pathname.startsWith(base + "compare/")) return false; // the comparator is a separate app (web/)
  return !u.pathname.startsWith(base + "data/") && !/\.[a-z0-9]+$/i.test(u.pathname); // pages, not files
}

export function navigate(path) {
  history.pushState(null, "", link(path));
  dispatchEvent(new PopStateEvent("popstate"));
}

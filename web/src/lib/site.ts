import type { Lang } from "./i18n";

const LIVE = "https://francmarra.github.io/bop-radar/";

/** Built for the static site (`npm run build:site`): reads its JSON files, no API. */
export const isStatic = () => import.meta.env.VITE_SOURCE === "static";

/** Under the site's root, one level above the comparator; the local API build links to the live site. */
export const siteHref = (path: string) => (isStatic() ? `../${path}` : LIVE + path);

/** A page of the site in the visitor's language: Portuguese pages live under pt/. */
export const pageHref = (path: string, lang: Lang) => siteHref((lang === "pt" ? "pt/" : "") + path);

/** Absolute URL of a file of the site, relative to where this page is served. */
export const siteFile = (path: string) => new URL(`../${path}`, document.baseURI).href;

export const classLabel = (group: string) => group.replace(/^gr(\d)$/, "Gr.$1");

const LIVE = "https://francmarra.github.io/bop-radar/";

/** Built for the static site (`npm run build:site`): reads its JSON files, no API. */
export const isStatic = () => import.meta.env.VITE_SOURCE === "static";

/** A page of the site. The comparator lives one level under its root; the local API build links to the live site. */
export const siteHref = (path: string) => (isStatic() ? `../${path}` : LIVE + path);

/** Absolute URL of a file of the site, relative to where this page is served. */
export const siteFile = (path: string) => new URL(`../${path}`, document.baseURI).href;

export const classLabel = (group: string) => group.replace(/^gr(\d)$/, "Gr.$1");

import { pageHref } from "../lib/site";
import { useLang } from "../state/lang";
import { toggleTheme } from "../state/theme";
import type { Lang } from "../lib/i18n";
import "./Chrome.css";

/* The site's header and footer (site/index.html), with plain links: the comparator is a separate page of the same site. */

const ICONS = {
  week: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  ranking: <path d="M5 20V12M12 20V5M19 20v-5M3 20h18" />,
  tracks: <><path d="M4 19c4 0 3-6 8-6s6 4 8 0M6 5c3 0 4 4 8 4" /><circle cx="18" cy="7" r="2" /></>,
  updates: <><path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 5-6" /></>,
  drag: <path d="M5 21V4M5 4h14v9H5M12 4v9M5 8.5h14" />,
  meta: <><path d="M12 7v5l3 2" /><circle cx="12" cy="12" r="9" /></>,
};
const PAGES = Object.keys(ICONS) as (keyof typeof ICONS)[];
const LANGS: Lang[] = ["en", "pt"];

export function Header() {
  const { lang, t, setLang } = useLang();
  return (
    <>
      <a className="skip" href="#app">{t.skip}</a>
      <header className="top">
        <a className="brand" href={pageHref("", lang)}>
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <rect width="28" height="28" rx="5" fill="var(--text)" />
            <path d="M5 23 23 5" stroke="var(--bg)" strokeWidth="2.4" />
            <path d="M9.7 6l4 6.5h-8zM18.5 22.5l4-6.5h-8z" fill="var(--bg)" />
          </svg>
          GT7 BoP Radar
        </a>
        <nav className="tabs" aria-label={t.navMain}>
          {PAGES.map((p) => (
            <a key={p} href={pageHref(`${p}/`, lang)} data-page={p}>
              <svg className="ico" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[p]}
              </svg>
              {t.nav[p]}
            </a>
          ))}
        </nav>
        <button className="icon-btn" type="button" popoverTarget="settings" aria-label={t.settings}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
            <circle cx="16" cy="7" r="3" />
            <circle cx="8" cy="17" r="3" />
          </svg>
        </button>
        <div id="settings" popover="auto">
          <button className="icon-btn" type="button" aria-label={t.theme} onClick={toggleTheme}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
            </svg>
          </button>
          <div className="lang" role="group" aria-label={t.language}>
            {LANGS.map((l) => (
              <button key={l} type="button" className={l === lang ? "on" : undefined} aria-pressed={l === lang} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
    </>
  );
}

const Out = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener">{children}</a>
);

export function Footer() {
  const { lang, t } = useLang();
  return (
    <footer>
      <p className="foot-links">
        <a href={pageHref("help/", lang)}>{t.help}</a>
        <span>BoP: <Out href="https://gt-engine.com/gt7/gt7.html">GT ENG!NE</Out></span>
        <span>Leaderboards: <Out href="https://gtsh-rank.com/daily/">gtsh-rank</Out>, <Out href="https://gtstats.live/">gtstats</Out></span>
        <Out href="https://github.com/francmarra/bop-radar">GitHub</Out>
      </p>
      <p>{t.footEstimates}. {t.unofficial}. {t.imgCredit}</p>
    </footer>
  );
}

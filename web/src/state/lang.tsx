import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DICTS, type Dict, type Lang } from "../lib/i18n";

type Value = { lang: Lang; t: Dict; setLang(l: Lang): void };
const LangContext = createContext<Value>({ lang: "en", t: DICTS.en, setLang: () => {} });

export const useLang = () => useContext(LangContext);

/** The script in index.html picked the language before first paint and left it in <html lang>. */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setState] = useState<Lang>(() => (document.documentElement.lang === "pt" ? "pt" : "en"));
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    // Back and forward can reach an address with another ?lang
    const onPop = () => {
      const l = new URLSearchParams(window.location.search).get("lang");
      if (l === "en" || l === "pt") setState(l);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const setLang = useCallback((l: Lang) => {
    try {
      localStorage.setItem("lang", l); // the site's key: the choice holds on every page
    } catch {
      /* storage blocked */
    }
    // ?lang wins over the saved choice, so a link that carries it has to follow or a reload would undo the click
    const search = window.location.search.replace(/([?&]lang=)[^&]*/, `$1${l}`);
    if (search !== window.location.search) window.history.replaceState(null, "", search);
    setState(l);
  }, []);
  const value = useMemo(() => ({ lang, t: DICTS[lang], setLang }), [lang, setLang]);
  return <LangContext value={value}>{children}</LangContext>;
}

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import type { Language } from "../content";

type LanguageContextValue = {
  lang: Language;
  setLang: (language: Language) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function localizedPath(language: Language, path = "/") {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `/${language}${normalizedPath === "/" ? "" : normalizedPath}`;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const firstSegment = location.pathname.split("/").filter(Boolean)[0];
  const lang: Language = firstSegment === "ar" ? "ar" : "fr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  function setLang(language: Language) {
    if (language === lang) return;

    const currentPath = location.pathname.replace(/^\/(?:ar|fr)(?=\/|$)/, "") || "/";
    const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
    window.location.assign(
      `${basePath}${localizedPath(language, currentPath)}${location.search}${location.hash}`,
    );
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useSiteLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useSiteLanguage must be used inside LanguageProvider");
  return value;
}

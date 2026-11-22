"use client"

import { ReactNode, useEffect } from "react"
import { I18nextProvider } from "react-i18next"
import i18n from "./i18"

export default function I18nProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem("i18nextLng") : null;
    const browserLang = typeof navigator !== "undefined" ? navigator.language : "vi";
    const targetLang = saved?.startsWith("en") || (!saved && browserLang.startsWith("en")) ? "en" : "vi";
    if (targetLang !== i18n.language) {
      i18n.changeLanguage(targetLang);
    }

    const handleLangChanged = (lng: string) => {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("i18nextLng", lng);
        document.documentElement.lang = lng;
      }
    };

    i18n.on("languageChanged", handleLangChanged);
    return () => {
      i18n.off("languageChanged", handleLangChanged);
    };
  }, []);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
}
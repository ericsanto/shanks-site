"use client";
import {useEffect, useState} from "react";
import {usePathname} from "next/navigation";
import {Globe2} from "lucide-react";
import {htmlLanguages, languageNames, locales, localizeHref} from "@/lib/i18n";
import {useI18n} from "./i18n-provider";
export function LanguageSwitcher() {
  const {locale, t} = useI18n();
  const pathname = usePathname();
  const [suffix, setSuffix] = useState("");
  useEffect(() => {
    const update = () => setSuffix(window.location.search + window.location.hash);
    update(); window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, [pathname]);
  return <nav className="language-switcher" aria-label={t("Idioma do site")}>
    <Globe2 size={15} aria-hidden="true"/>
    {locales.map(language => <a key={language} href={localizeHref(pathname, language) + suffix}
      onClick={event => {event.currentTarget.href = localizeHref(pathname, language) + window.location.search + window.location.hash;}}
      hrefLang={htmlLanguages[language]} lang={htmlLanguages[language]}
      aria-label={languageNames[language]} title={languageNames[language]}
      aria-current={language === locale ? "true" : undefined}>{language.toUpperCase()}</a>)}
  </nav>;
}

import type {Metadata} from "next";
import enUI from "./locales/ui.en.json";
import esUI from "./locales/ui.es.json";
import enDocs from "./locales/docs.en.json";
import esDocs from "./locales/docs.es.json";
import {docPages, type DocPage} from "./documentation";
import {htmlLanguages, locales, localizeHref, translator, type Locale, type Messages} from "./i18n";
export const uiMessages: Record<Locale, Messages> = {pt: {}, en: enUI, es: esUI};
const docMessages: Record<Locale, Messages> = {pt: {}, en: {...enUI, ...enDocs}, es: {...esUI, ...esDocs}};
export function getDocPages(locale: Locale): DocPage[] {
  if (locale === "pt") return docPages;
  const t = translator(docMessages[locale]);
  const unchanged = new Set(["code", "filename", "language", "download", "href", "slug", "id", "kind", "time", "tone"]);
  function translate(value: unknown, key = ""): unknown {
    if (unchanged.has(key)) return value;
    if (typeof value === "string") return t(value);
    if (Array.isArray(value)) return value.map(item => translate(item));
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, translate(v, k)]));
    return value;
  }
  return docPages.map(page => translate(page) as DocPage);
}
export function pageMetadata(locale: Locale, path = "/", page?: DocPage): Metadata {
  path = path.endsWith("/") ? path : path + "/";
  const t = translator(uiMessages[locale]);
  const title = page ? `${page.title} — SHANKS Docs` : t("SHANKS — Seu laboratório distribuído");
  const description = page?.summary ?? t("Transforme computadores, Raspberry Pis e VMs em um laboratório de dados e IA distribuída. Conheça o SHANKS, seus recursos e sua arquitetura Hadoop e Spark.");
  const languagePaths = Object.fromEntries(locales.map(language => [htmlLanguages[language], localizeHref(path, language)]));
  const ogLocales = {pt: "pt_BR", en: "en_US", es: "es_ES"};
  return {
    title, description, metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://shanks.com.br"),
    alternates: {canonical: localizeHref(path, locale), languages: {...languagePaths, "x-default": localizeHref(path, "pt")}},
    openGraph: {title, description, url: localizeHref(path, locale), locale: ogLocales[locale], alternateLocale: locales.filter(l => l !== locale).map(l => ogLocales[l]), type: "website"},
    icons: {icon: "/favicon.svg?v=straw-hat", shortcut: "/favicon.svg?v=straw-hat"},
  };
}

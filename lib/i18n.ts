export const locales = ["pt", "en", "es"] as const;
export type Locale = (typeof locales)[number];
export type Messages = Record<string, string>;
export type Translate = (text: string, values?: Record<string, string | number>) => string;
export const languageNames: Record<Locale, string> = {pt: "Português", en: "English", es: "Español"};
export const htmlLanguages: Record<Locale, string> = {pt: "pt-BR", en: "en", es: "es"};
export function isLocale(value: string): value is Locale { return locales.includes(value as Locale); }
export function translator(messages: Messages): Translate {
  return (text, values) => {
    const translated = messages[text] ?? text;
    return values ? translated.replace(/\{(\w+)\}/g, (match, key) => String(values[key] ?? match)) : translated;
  };
}
// Public examples and images keep their original URLs in every language.
export function localizeHref(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const path = href.replace(/^\/(en|es)(?=\/|$)/, "") || "/";
  if (!/^\/(?:[?#]|$)/.test(path) && !/^\/docs(?:[/?#]|$)/.test(path)) return href;
  return (locale === "pt" ? "" : `/${locale}`) + path;
}
export function docHref(slug: string, locale: Locale): string { return localizeHref(slug ? `/docs/${slug}` : "/docs", locale); }

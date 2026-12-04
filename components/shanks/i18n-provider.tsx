"use client";
import {createContext, useContext, useMemo} from "react";
import {translator, type Locale, type Messages, type Translate} from "@/lib/i18n";
const I18nContext = createContext<{locale: Locale; t: Translate}>({locale: "pt", t: translator({})});
export function I18nProvider({locale, messages, children}: {locale: Locale; messages: Messages; children: React.ReactNode}) {
  const value = useMemo(() => ({locale, t: translator(messages)}), [locale, messages]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
export function useI18n() { return useContext(I18nContext); }

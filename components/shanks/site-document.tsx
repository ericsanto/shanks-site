import {htmlLanguages, type Locale} from "@/lib/i18n";
import {uiMessages} from "@/lib/i18n-server";
import {I18nProvider} from "./i18n-provider";
import "@/app/globals.css";
import "@/app/grafana.css";
import "@/app/gpu-experiment.css";
import "@/app/cluster-usage.css";
import "@/app/i18n.css";
import "@/app/rack-awareness.css";
export function SiteDocument({locale, children}: {locale: Locale; children: React.ReactNode}) {
  return <html lang={htmlLanguages[locale]}><body className="antialiased"><I18nProvider locale={locale} messages={uiMessages[locale]}>{children}</I18nProvider></body></html>;
}

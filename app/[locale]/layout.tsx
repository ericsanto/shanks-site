import {notFound} from "next/navigation";
import {SiteDocument} from "@/components/shanks/site-document";
import {isLocale} from "@/lib/i18n";
import {pageMetadata} from "@/lib/i18n-server";
type Props = {params: Promise<{locale: string}>; children: React.ReactNode};
export const dynamicParams = false;
export function generateStaticParams() { return [{locale: "en"}, {locale: "es"}]; }
export async function generateMetadata({params}: Props) {
  const {locale} = await params;
  if (!isLocale(locale) || locale === "pt") notFound();
  return pageMetadata(locale);
}
export default async function LocaleLayout({params, children}: Props) {
  const {locale} = await params;
  if (!isLocale(locale) || locale === "pt") notFound();
  return <SiteDocument locale={locale}>{children}</SiteDocument>;
}

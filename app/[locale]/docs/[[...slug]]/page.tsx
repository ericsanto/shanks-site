import {notFound} from "next/navigation";
import DocsShell from "@/components/shanks/docs-shell";
import {docPages} from "@/lib/documentation";
import {isLocale} from "@/lib/i18n";
import {getDocPages, pageMetadata} from "@/lib/i18n-server";
export const dynamicParams = false;
export function generateStaticParams() { return docPages.map(page => ({slug: page.slug ? page.slug.split("/") : []})); }
type Props = {params: Promise<{locale: string; slug?: string[]}>};
export async function generateMetadata({params}: Props) {
  const {locale, slug = []} = await params;
  if (!isLocale(locale) || locale === "pt") notFound();
  const page = getDocPages(locale).find(p => p.slug === slug.join("/"));
  if (!page) notFound();
  return pageMetadata(locale, page.slug ? `/docs/${page.slug}` : "/docs", page);
}
export default async function DocumentationPage({params}: Props) {
  const {locale, slug = []} = await params;
  if (!isLocale(locale) || locale === "pt") notFound();
  const key = slug.join("/"); const pages = getDocPages(locale);
  if (!pages.some(p => p.slug === key)) notFound();
  return <DocsShell slug={key} pages={pages}/>;
}

import {notFound} from "next/navigation";
import DocsShell from "@/components/shanks/docs-shell";
import {docPages} from "@/lib/documentation";
import {pageMetadata} from "@/lib/i18n-server";
export const dynamicParams = false;
export function generateStaticParams() { return docPages.map(page => ({slug: page.slug ? page.slug.split("/") : []})); }
type Props = {params: Promise<{slug?: string[]}>};
export async function generateMetadata({params}: Props) {
  const {slug = []} = await params;
  const page = docPages.find(p => p.slug === slug.join("/"));
  if (!page) notFound();
  return pageMetadata("pt", page.slug ? `/docs/${page.slug}` : "/docs", page);
}
export default async function DocumentationPage({params}: Props) {
  const {slug = []} = await params; const key = slug.join("/");
  if (!docPages.some(p => p.slug === key)) notFound();
  return <DocsShell slug={key} pages={docPages}/>;
}

import {SiteDocument} from "@/components/shanks/site-document";
import {pageMetadata} from "@/lib/i18n-server";
export const metadata = pageMetadata("pt");
export default function PortugueseLayout({children}: {children: React.ReactNode}) {
  return <SiteDocument locale="pt">{children}</SiteDocument>;
}

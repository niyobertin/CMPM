import { SiteChrome } from "@/components/layout/site-chrome";
import { OrganizationJsonLd } from "@/components/seo/organization-json-ld";

/** Public pages. The sponsor portal (in `(portal)`) has its own app frame instead. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteChrome>
      <OrganizationJsonLd />
      {children}
    </SiteChrome>
  );
}

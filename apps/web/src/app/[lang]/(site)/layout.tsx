import { SiteChrome } from "@/components/layout/site-chrome";

/** Public pages. The sponsor portal (in `(portal)`) has its own app frame instead. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteChrome>{children}</SiteChrome>;
}

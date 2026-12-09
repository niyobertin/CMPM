import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** The public website frame: header with the Donate button, page, footer. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

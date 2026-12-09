import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import type { SponsorPortal } from "@/lib/sponsor-session";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { NotificationsBell } from "./notifications-bell";
import { PortalDrawer } from "./portal-drawer";
import { PortalNav } from "./portal-nav";
import type { PortalSection } from "./portal-sections";
import { Divider, PortalTopBar } from "./portal-top-bar";
import { PortalUserMenu } from "./portal-user-menu";

type PortalShellProps = { portal: SponsorPortal; section: PortalSection; t: Dictionary; locale: Locale; children: React.ReactNode };

/** The sponsor app frame, laid out like the staff dashboard: dark sidebar, white app bar, light grey page. */
export function PortalShell({ portal, section, t, locale, children }: PortalShellProps) {
  const nav = <PortalNav active={section} t={t.portal} />;
  const drawer = (
    <PortalDrawer openLabel={t.nav.openMenu} closeLabel={t.nav.closeMenu}>
      {nav}
      <div className="bg-ink-900 p-4 sm:hidden"><LanguageSwitcher current={locale} label={t.nav.language} /></div>
    </PortalDrawer>
  );
  const account = (
    <>
      <Divider />
      <NotificationsBell portal={portal} t={t.portal} locale={locale} />
      <Divider />
      <PortalUserMenu name={portal.name} email={portal.email} t={t.portal} locale={locale} />
    </>
  );
  return (
    <div className="min-h-screen bg-ink-50 text-body text-ink-900 print:bg-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:block print:hidden">{nav}</aside>
      <div className="lg:pl-72 print:pl-0">
        <PortalTopBar t={t} locale={locale} start={drawer} end={account} />
        <main id="content" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 print:p-0">{children}</main>
      </div>
    </div>
  );
}

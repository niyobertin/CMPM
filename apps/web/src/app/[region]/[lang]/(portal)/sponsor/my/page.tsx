import { pagesQuery } from "@/lib/list-pages";
import type { Metadata } from "next";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { getSponsorPortal, type SponsorPortal } from "@/lib/sponsor-session";
import { PageHeader } from "@/components/admin/page-header";
import { IdleLogout } from "@/components/auth/idle-logout";
import { keepSponsorAlive, sponsorIdleSignOut } from "./actions";
import { AccountPanel } from "./account-panel";
import { AuthFrame } from "./auth-frame";
import { DiscoverView } from "./discover-view";
import { NotificationsView } from "./notifications-view";
import { toPortalSection, type PortalSection } from "./portal-sections";
import { PortalShell } from "./portal-shell";
import { ChildrenView, OverviewView, PaymentsView, type ViewProps } from "./portal-views";
import { ProfileView } from "./profile-view";
import { ProgrammesView } from "./programmes-view";
import { ReceiptsView } from "./receipts-view";
import { PortalSkeleton } from "./portal-skeleton";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Per-visitor page (session cookie), so it is rendered on request. */
export const instant = false;

type Query = Record<string, string | undefined>;
type Props = { searchParams: Promise<Query> };

export default function SponsorPortalPage(props: Props) {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <Portal {...props} />
    </Suspense>
  );
}

async function Portal({ searchParams }: Props) {
  const [query, t, locale] = await Promise.all([searchParams, getDictionary(), getLocale()]);
  const { expired, idle, google, tab } = query;
  const portal = await getSponsorPortal(pagesQuery(query, ["payments", "receipts"]));
  if (portal) return <Dashboard portal={portal} section={toPortalSection(tab)} params={query} t={t} locale={locale} />;
  const notice = idle ? t.portal.idle : expired ? t.portal.expired : google === "off" ? t.portal.googleOff : google === "failed" ? t.portal.googleFailed : undefined;
  return (
    <AuthFrame t={t} locale={locale}>
      <AccountPanel t={t.portal} locale={locale} notice={notice} />
    </AuthFrame>
  );
}

const views: Record<PortalSection, (props: ViewProps) => React.ReactNode> = {
  dashboard: OverviewView,
  discover: DiscoverView,
  children: ChildrenView,
  programmes: ProgrammesView,
  payments: PaymentsView,
  receipts: ReceiptsView,
  notifications: NotificationsView,
  profile: ProfileView,
};

function Dashboard({ portal, section, params, t, locale }: { portal: SponsorPortal; section: PortalSection; params: Query; t: Dictionary; locale: Locale }) {
  const View = views[section];
  return (
    <PortalShell portal={portal} section={section} t={t} locale={locale}>
      <IdleLogout storageKey="cmp-active-sponsor" signOut={sponsorIdleSignOut.bind(null, locale)} ping={keepSponsorAlive.bind(null, locale)} />
      <PageHeader title={section === "dashboard" ? fill(t.portal.hello, { name: portal.name }) : t.portal.nav[section]} description={t.portal.descriptions[section]} breadcrumbs={portalTrail(section, t)} />
      <View portal={portal} params={params} t={t} locale={locale} />
    </PortalShell>
  );
}

/** Home › Sponsor portal › Payments (the portal's home page ends at "Sponsor portal"). */
function portalTrail(section: PortalSection, t: Dictionary) {
  const home = { href: "/", label: t.nav.home };
  if (section === "dashboard") return { label: t.nav.breadcrumb, items: [home, { label: t.portal.sidebarTitle }] };
  return { label: t.nav.breadcrumb, items: [home, { href: "/sponsor/my", label: t.portal.sidebarTitle }, { label: t.portal.nav[section] }] };
}

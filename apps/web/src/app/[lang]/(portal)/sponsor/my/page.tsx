import type { Metadata } from "next";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { getSponsorPortal, type SponsorPortal } from "@/lib/sponsor-session";
import { PageHeader } from "@/components/admin/page-header";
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

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Per-visitor page (session cookie), so it is rendered on request. */
export const instant = false;

type Props = { searchParams: Promise<{ expired?: string; google?: string; tab?: string }> };

export default function SponsorPortalPage(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen animate-pulse bg-sand-50" />}>
      <Portal {...props} />
    </Suspense>
  );
}

async function Portal({ searchParams }: Props) {
  const [{ expired, google, tab }, t, locale, portal] = await Promise.all([searchParams, getDictionary(), getLocale(), getSponsorPortal()]);
  if (portal) return <Dashboard portal={portal} section={toPortalSection(tab)} t={t} locale={locale} />;
  const notice = expired ? t.portal.expired : google === "off" ? t.portal.googleOff : google === "failed" ? t.portal.googleFailed : undefined;
  return (
    <AuthFrame t={t} locale={locale}>
      <h1 className="text-3xl font-extrabold">{t.portal.title}</h1>
      <p className="mt-2 mb-6 text-ink-600">{t.portal.intro}</p>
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

function Dashboard({ portal, section, t, locale }: { portal: SponsorPortal; section: PortalSection; t: Dictionary; locale: Locale }) {
  const View = views[section];
  return (
    <PortalShell portal={portal} section={section} t={t} locale={locale}>
      <PageHeader title={section === "dashboard" ? fill(t.portal.hello, { name: portal.name }) : t.portal.nav[section]} description={t.portal.descriptions[section]} />
      <View portal={portal} t={t} locale={locale} />
    </PortalShell>
  );
}

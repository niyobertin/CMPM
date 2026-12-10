import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { getSponsorPortal } from "@/lib/sponsor-session";
import { PortalShell } from "../portal-shell";
import { Statement } from "./statement";
import { StatementSkeleton } from "@/components/sections/loading-skeletons";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Per-visitor page (session cookie), so it is rendered on request. */
export const instant = false;

type Props = { searchParams: Promise<{ year?: string }> };

const thisYear = () => String(new Date().getFullYear());

/** A printable statement of one year's confirmed gifts, for the sponsor's own records. */
export default function StatementPage(props: Props) {
  return (
    <Suspense fallback={<StatementSkeleton />}>
      <StatementRoute {...props} />
    </Suspense>
  );
}

async function StatementRoute({ searchParams }: Props) {
  const [{ year }, t, locale, portal] = await Promise.all([searchParams, getDictionary(), getLocale(), getSponsorPortal()]);
  if (!portal) redirect(`/${locale}/sponsor/my`);
  await io(); // the default year depends on today's date
  const chosen = year && /^\d{4}$/.test(year) ? year : thisYear();
  return (
    <PortalShell portal={portal} section="receipts" t={t} locale={locale}>
      <Statement portal={portal} year={chosen} t={t} locale={locale} />
    </PortalShell>
  );
}

import { pagesQuery } from "@/lib/list-pages";
import { FlaskConical } from "lucide-react";
import { notFound } from "next/navigation";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { isUuid, listEntries } from "@/cms/admin-store";
import { getDonation } from "@/cms/giving-store";
import { getStudent } from "@/cms/sponsorship-store";
import { getDonorDonation } from "@/content/donation-view";
import { PageHeader } from "@/components/admin/page-header";
import { getBaseDictionaries } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { longDate } from "../../giving-labels";
import { formatGiftUsd } from "../format";
import { ReviewButtons } from "../review-buttons";
import { paymentState } from "../status";
import { DonorPanel } from "./donor-panel";
import { HeaderActions } from "./header-actions";
import { NotificationsPanel } from "./notifications-panel";
import { ReceiptPanel } from "./receipt-panel";
import { SummaryBanner } from "./summary-banner";
import { TimelinePanel } from "./timeline-panel";
import { TransactionPanel } from "./transaction-panel";

export const metadata = { title: "Donation details" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function DonationPage({ params, searchParams }: Props) {
  const user = await requirePermission("donations:read");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const d = await getDonation(id, pagesQuery(query, ["notifications"]));
  const [student, campaigns, donorView, dictionaries] = await Promise.all([
    d.studentId ? getStudent(d.studentId).catch(() => null) : Promise.resolve(null),
    d.campaignSlug ? listEntries("campaigns").catch(() => []) : Promise.resolve([]),
    d.status === "succeeded" ? getDonorDonation(d.reference, d.receiptToken).catch(() => null) : Promise.resolve(null),
    getBaseDictionaries(),
  ]);
  const campaign = campaigns.find((entry) => entry.slug === d.campaignSlug);
  const t = dictionaries[(d.locale in dictionaries ? d.locale : "en") as Locale].donation;
  const receiptUrl = `/${d.locale}/donate/receipt/${d.reference}?t=${d.receiptToken}`;

  return (
    <>
      <PageHeader
        title="Donation details"
        description="View donation information, payment status, confirmations and history."
        actions={d.isTest && <span className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-accent-500/15 px-3 text-caption font-bold text-accent-700"><FlaskConical className="size-4" aria-hidden /> Test mode</span>}
      />
      <AutoRefresh />
      {d.status === "pending" && can(user.role, "donations:write") && (
        <div className="mb-4"><ReviewButtons id={d.id} reference={d.reference} amount={formatGiftUsd(d.amountMinor, d.currency)} sponsor={d.donor.organization ?? d.donor.name} /></div>
      )}
      {d.reviewedAt && (
        <p className="mb-4 rounded-lg bg-ink-50 px-3 py-2 text-body text-ink-700">
          {paymentState(d).label} · reviewed by {d.reviewedByName ?? "a former staff member"} on {longDate(d.reviewedAt)}{d.rejectionReason && ` · Reason: ${d.rejectionReason}`}
        </p>
      )}
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
        <SummaryBanner donation={d} />
        <HeaderActions
          id={d.id}
          reference={d.reference}
          status={d.status}
          amount={formatGiftUsd(d.amountMinor, d.currency)}
          receiptUrl={receiptUrl}
          donorView={donorView}
          t={t}
          locale={(d.locale in dictionaries ? d.locale : "en") as Locale}
          providerUrl={d.providerUrl}
          canRefund={d.canRefund}
          canVerify={Boolean(d.providerReference)}
          canWrite={can(user.role, "donations:write")}
          canAudit={can(user.role, "audit:read")}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <TransactionPanel donation={d} student={student} campaign={campaign} />
        <div className="space-y-4">
          <DonorPanel donation={d} />
          <NotificationsPanel donation={d} params={query} />
          <ReceiptPanel donation={d} receiptUrl={receiptUrl} donorView={donorView} t={t} />
        </div>
      </div>
      <div className="mt-4">
        <TimelinePanel donation={d} />
      </div>
    </>
  );
}

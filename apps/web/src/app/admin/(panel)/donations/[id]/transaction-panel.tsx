import { getMomoCountry } from "@cmp/shared/donations/countries";
import { CreditCard } from "lucide-react";
import { Panel } from "@/components/admin/panel";
import type { AdminEntry, DonationDetail, StudentDetail } from "@/lib/api-types";
import { longDate, methodLabels, purposeLabels } from "../../giving-labels";
import { formatGiftUsd } from "../format";
import { CopyButton } from "./copy-button";
import { Destination } from "./destination";

type Props = { donation: DonationDetail; student: StudentDetail | null; campaign: AdminEntry | undefined };

type Row = { label: string; value: React.ReactNode; copy?: string };

function rows({ donation: d, student, campaign }: Props): Row[] {
  const campaignTitle = campaign ? ((campaign.data as { title?: { en?: string } }).title?.en ?? d.campaignSlug) : d.campaignSlug;
  const phone = d.payerPhone ? `${d.payerPhone}${d.payerCountry ? ` (${getMomoCountry(d.payerCountry)?.name ?? d.payerCountry})` : ""}` : null;
  return [
    { label: "Purpose", value: purposeLabels[d.purpose] ?? d.purpose },
    ...(campaignTitle ? [{ label: "Campaign", value: campaignTitle }] : []),
    { label: "Goes to", value: <Destination donation={d} student={student} campaign={campaign} /> },
    { label: "Payment method", value: <span className="inline-flex items-center gap-1.5"><CreditCard className="size-3.5 text-ink-500" aria-hidden />{methodLabels[d.method] ?? d.method}</span> },
    { label: "Amount", value: formatGiftUsd(d.amountMinor, d.currency) },
    { label: "Currency", value: d.currency },
    { label: "Frequency", value: d.frequency === "monthly" ? "Monthly" : "One time" },
    ...(phone ? [{ label: "Paying number", value: phone }] : []),
    { label: "Provider reference", value: d.providerReference ?? "—", copy: d.providerReference ?? undefined },
    ...(d.subscriptionId ? [{ label: "Subscription", value: d.subscriptionId, copy: d.subscriptionId }] : []),
    { label: "Receipt reference", value: d.receiptNumber ? `R-${String(d.receiptNumber).padStart(6, "0")}` : "—", copy: d.receiptNumber ? `R-${String(d.receiptNumber).padStart(6, "0")}` : undefined },
    { label: "Created", value: longDate(d.createdAt) },
    { label: "Confirmed", value: d.confirmedAt ? longDate(d.confirmedAt) : "—" },
    { label: "Language", value: d.locale.toUpperCase() },
  ];
}

/** Every payment field in a compact list; long references are cut short (full value on hover) and can be copied. */
export function TransactionPanel(props: Props) {
  const { donation } = props;
  return (
    <Panel title="Transaction information" className="p-4 sm:p-4">
      <dl className="divide-y divide-ink-100 text-caption sm:text-body">
        {rows(props).map(({ label, value, copy }) => (
          <div key={label} className="grid grid-cols-[8.5rem_1fr] items-center gap-3 py-2 first:pt-0">
            <dt className="text-ink-600">{label}</dt>
            <dd className="flex min-w-0 items-center gap-1 font-medium text-ink-900">
              <span className="min-w-0 truncate" title={typeof value === "string" ? value : undefined}>{value}</span>
              {copy && <CopyButton value={copy} label={`Copy ${label.toLowerCase()}`} />}
            </dd>
          </div>
        ))}
      </dl>
      {donation.message && <p className="mt-3 rounded-lg bg-ink-50 p-3 text-caption text-ink-700 italic">“{donation.message}”</p>}
    </Panel>
  );
}

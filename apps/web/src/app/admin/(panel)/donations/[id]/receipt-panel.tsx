import { FileText } from "lucide-react";
import { Panel } from "@/components/admin/panel";
import { buttonStyles } from "@/components/ui/button";
import type { DonationDetail } from "@/lib/api-types";
import type { DonorDonation } from "@/content/donation-view";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { formatGiftUsd } from "../format";
import { DownloadReceiptButton } from "./download-receipt-button";

type Props = { donation: DonationDetail; receiptUrl: string; donorView: DonorDonation | null; t: Dictionary["donation"] };

/** The receipt the donor gets: open it as they see it, or download the PDF. Only a confirmed payment has one. */
export function ReceiptPanel({ donation, receiptUrl, donorView, t }: Props) {
  const ready = donation.status === "succeeded" && donorView;
  return (
    <Panel title="Receipt" className="p-4 sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700"><FileText className="size-5" aria-hidden /></span>
        <div className="min-w-0 flex-1 text-caption sm:text-body">
          <p className="font-semibold text-ink-900">Donation receipt</p>
          <p className="text-ink-600">{ready ? `${formatGiftUsd(donation.amountMinor, donation.currency)} · R-${String(donation.receiptNumber).padStart(6, "0")}` : "Available once the payment is confirmed."}</p>
        </div>
        {ready && (
          <div className="flex gap-2">
            <a href={receiptUrl} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "outline", className: "h-8.5 px-3 text-caption" })}>View</a>
            <DownloadReceiptButton donation={donorView} t={t} locale={donation.locale as Locale} className="h-8.5 px-3 text-caption" />
          </div>
        )}
      </div>
    </Panel>
  );
}

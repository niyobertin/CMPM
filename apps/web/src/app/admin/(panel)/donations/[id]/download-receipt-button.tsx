"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { downloadInvoice } from "@/components/donate/download-invoice";
import { buttonStyles } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-store";
import type { DonorDonation } from "@/content/donation-view";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";

type Props = { donation: DonorDonation; t: Dictionary["donation"]; locale: Locale; className?: string; label?: string };

/** Makes the same PDF receipt the donor can download, in the donor's language. */
export function DownloadReceiptButton({ donation, t, locale, className, label = "Download" }: Props) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await downloadInvoice(donation, t, locale);
    } catch {
      toast.error("We couldn't make the PDF. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" onClick={() => void run()} disabled={busy} className={buttonStyles({ variant: "outline", className })}>
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />} {label}
    </button>
  );
}

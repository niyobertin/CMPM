"use client";

import { CheckCircle2, Download } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { formatUsd } from "@cmp/shared/donations/config";
import { fill } from "@/lib/fill";
import { duration, ease } from "@/components/motion/tokens";
import { buttonStyles } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { DonorDonation } from "@/content/donation-view";
import type { Dictionary } from "@/i18n/dictionaries";
import { intlLocales, type Locale } from "@/i18n/config";
import { formatDate } from "@/lib/format";
import { downloadInvoice } from "./download-invoice";

type Props = {
  donation: DonorDonation;
  t: Dictionary["donation"];
  locale: Locale;
  open: boolean;
  onClose: () => void;
};

/** One detailed confirmation after server-verified payment; downloading an invoice never changes payment status. */
export function PaymentSuccessModal({
  donation,
  t,
  locale,
  open,
  onClose,
}: Props) {
  const [downloading, setDownloading] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);
  const amount = formatUsd(
    donation.amountMinor,
    donation.currency,
    intlLocales[locale],
  );
  const receiptNumber = `R-${String(donation.receiptNumber).padStart(6, "0")}`;
  const purpose =
    t.purposes[donation.purpose as keyof typeof t.purposes] ?? donation.purpose;
  const details = [
    [t.receipt.amount, amount],
    [
      t.receipt.date,
      formatDate(donation.confirmedAt ?? donation.createdAt, locale),
    ],
    [t.receipt.donor, donation.donorName ?? "—"],
    [t.receipt.number, receiptNumber],
    [t.receipt.method, t.methods[donation.method]],
    [t.receipt.purpose, purpose],
    [t.receipt.frequency, t.frequencies[donation.frequency]],
    [t.receipt.reference, donation.reference],
    [t.receipt.currency, "USD"],
  ];

  async function handleDownload() {
    setDownloading(true);
    setDownloadFailed(false);
    try {
      await downloadInvoice(donation, t, locale);
    } catch {
      setDownloadFailed(true);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.status.paymentReceived}
      description={fill(t.status.succeededText, { amount })}
      size="md"
    >
      <motion.div
        className="space-y-5"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: duration.fast, ease: ease.out }}
      >
        <div className="flex items-center gap-4 rounded-xl bg-success/10 p-4 text-success">
          <CheckCircle2
            className="size-12 shrink-0"
            strokeWidth={1.5}
            aria-hidden
          />
          <p className="min-w-0 text-sm font-semibold break-words">
            {t.receipt.thanks}
          </p>
        </div>
        <dl className="divide-y divide-ink-100 rounded-xl border border-ink-100 bg-ink-50/50">
          {details.map(([label, value]) => (
            <div
              key={label}
              className="grid min-w-0 gap-1 px-4 py-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-4"
            >
              <dt className="text-caption font-semibold text-ink-500">
                {label}
              </dt>
              <dd className="min-w-0 font-semibold break-words text-ink-900 tabular-nums sm:text-right">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {donation.isTest && (
          <p className="rounded-lg bg-accent-500/10 px-3 py-2 text-sm font-semibold text-accent-700">
            {t.status.testNotice}
          </p>
        )}
        <p className="text-caption text-ink-500">{t.receipt.noGoods}</p>
        {downloadFailed && (
          <p role="alert" className="text-sm font-medium text-danger">
            {t.errors.generic}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 border-t border-ink-100 pt-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={onClose}
            className={buttonStyles({ variant: "outline", size: "md" })}
          >
            {t.status.close}
          </button>
          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={downloading}
            aria-busy={downloading}
            className={buttonStyles({ size: "md" })}
          >
            <Download className="size-4" aria-hidden />{" "}
            {t.status.downloadInvoice}
          </button>
        </div>
      </motion.div>
    </Modal>
  );
}

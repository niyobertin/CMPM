import { CheckCircle2, CircleAlert, Clock, FlaskConical, Undo2, XCircle, type LucideIcon } from "lucide-react";
import type { DonationDetail } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import { longDate } from "../../giving-labels";
import { formatGiftUsd } from "../format";

const states: Record<string, { Icon: LucideIcon; title: string; ring: string; line: (d: DonationDetail) => string }> = {
  succeeded: { Icon: CheckCircle2, title: "Payment successful", ring: "bg-success", line: (d) => `The donation was confirmed on ${d.confirmedAt ? longDate(d.confirmedAt) : "—"}.` },
  pending: { Icon: Clock, title: "Payment pending", ring: "bg-accent-500", line: () => "Waiting for the payment provider to confirm." },
  failed: { Icon: XCircle, title: "Payment failed", ring: "bg-danger", line: () => "The payment did not go through." },
  cancelled: { Icon: CircleAlert, title: "Payment cancelled", ring: "bg-ink-400", line: () => "The donor cancelled this payment." },
  reversed: { Icon: Undo2, title: "Payment reversed", ring: "bg-danger", line: () => "This payment was refunded or reversed." },
};

/** Compact navy banner: what happened to the payment, and the amount and reference. */
export function SummaryBanner({ donation }: { donation: DonationDetail }) {
  const { Icon, title, ring, line } = states[donation.status] ?? states.pending;
  return (
    <section aria-label="Payment summary" className="flex flex-1 flex-wrap items-center gap-4 rounded-xl bg-brand-800 p-4 text-white">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", ring)}><Icon className="size-6" aria-hidden /></span>
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="text-title font-bold text-white">{title}</h2>
        <p className="mt-0.5 text-caption text-white/80">{line(donation)}</p>
        {donation.isTest && <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-accent-500 px-2 py-0.5 text-caption font-bold text-ink-950"><FlaskConical className="size-3" aria-hidden /> Test payment: no real money moved</p>}
      </div>
      <div className="border-l border-white/20 pl-4 text-right max-sm:w-full max-sm:border-t max-sm:border-l-0 max-sm:pt-3 max-sm:pl-0 max-sm:text-left">
        <p className="text-metric leading-tight font-extrabold tabular-nums">{formatGiftUsd(donation.amountMinor, donation.currency)}{donation.frequency === "monthly" && <span className="text-caption font-semibold text-white/80"> / month</span>}</p>
        <p className="mt-0.5 font-mono text-caption text-white/80">{donation.reference}</p>
      </div>
    </section>
  );
}

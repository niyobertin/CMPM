import { Archive, HeartHandshake, Pause, Play } from "lucide-react";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EmptyRow } from "@/components/admin/empty-list";
import { StatusBadge } from "@/components/admin/status-badge";
import { buttonStyles } from "@/components/ui/button";
import type { SponsorshipRow } from "@/lib/api-types";
import { formatTotals, frequencyLabels, paymentStatusLabels, shortDate } from "../sponsors/format";
import { paymentTone, sponsorshipStatusTone } from "../sponsors/tones";
import { archiveSponsorshipAction, changeSponsorshipStatusAction } from "./actions";
import { ReminderButton } from "./reminder-button";
import { EditSponsorshipButton } from "./sponsorship-form";

type Props = {
  sponsorships: SponsorshipRow[];
  offset: number;
  canWrite: boolean;
  filtered: boolean;
};

/** Separate agreements table: one row per sponsor ↔ child agreement. */
export function SponsorshipsTable({ sponsorships, offset, canWrite, filtered }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white shadow-xs">
      <table className="w-full text-left text-[13px] whitespace-nowrap">
        <thead className="bg-ink-50 text-[11px] font-bold tracking-wide text-ink-600 uppercase">
          <tr>
            <th className="w-10 px-3 py-2.5" scope="col"><span aria-hidden>#</span><span className="sr-only">Number</span></th>
            <th className="px-3 py-2.5">Reference</th>
            <th className="px-3 py-2.5">Child</th>
            <th className="px-3 py-2.5">Sponsor</th>
            <th className="px-3 py-2.5">Account</th>
            <th className="px-3 py-2.5">Amount</th>
            <th className="px-3 py-2.5">Frequency</th>
            <th className="px-3 py-2.5">Start date</th>
            <th className="px-3 py-2.5">Next payment</th>
            <th className="px-3 py-2.5">Payment</th>
            <th className="px-3 py-2.5">Status</th>
            <th className="px-3 py-2.5"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {sponsorships.map((row, index) => (
            <tr key={row.id} className="hover:bg-ink-50/60">
              <td className="px-3 py-2.5 text-[11px] font-semibold text-ink-400 tabular-nums">{offset + index + 1}</td>
              <td className="px-3 py-2.5 font-mono">
                <Link href={`/admin/sponsorships/${row.id}`} className="font-semibold text-brand-700 hover:underline">{row.reference}</Link>
              </td>
              <td className="px-3 py-2.5">
                <Link href={`/admin/students/${row.child.code}`} className="font-semibold text-ink-900 hover:text-brand-700">{row.child.fullName}</Link>
                <span className="block text-[11px] text-ink-500">{row.child.code}{row.child.className ? ` · ${row.child.className}` : ""}</span>
              </td>
              <td className="px-3 py-2.5">
                <Link href={`/admin/sponsors/${row.sponsor.id}`} className="font-semibold text-ink-900 hover:text-brand-700">{row.sponsor.name}</Link>
                <span className="block text-[11px] text-ink-500">{row.sponsor.email ?? "No email"}</span>
              </td>
              <td className="px-3 py-2.5">
                <StatusBadge tone={row.sponsor.accountType === "registered" ? "approved" : "draft"}>
                  {row.sponsor.accountType === "registered" ? "Registered" : "Guest"}
                </StatusBadge>
              </td>
              <td className="px-3 py-2.5 font-semibold tabular-nums">{formatTotals([{ currency: row.currency, amountMinor: row.amountMinor }])}</td>
              <td className="px-3 py-2.5">{frequencyLabels[row.frequency] ?? row.frequency}</td>
              <td className="px-3 py-2.5 text-ink-600">{shortDate(row.startedAt)}</td>
              <td className="px-3 py-2.5 text-ink-600">
                {shortDate(row.nextPaymentAt)}
                {row.lastReminderAt && <span className="block text-[11px] text-ink-500">Reminded {shortDate(row.lastReminderAt)}</span>}
              </td>
              <td className="px-3 py-2.5">
                <StatusBadge tone={paymentTone[row.paymentStatus] ?? "draft"}>{paymentStatusLabels[row.paymentStatus] ?? row.paymentStatus}</StatusBadge>
                {row.pendingAttempts > 0 && <span className="mt-1 block text-[11px] font-semibold text-accent-700">{row.pendingAttempts} pending</span>}
              </td>
              <td className="px-3 py-2.5">
                <StatusBadge tone={sponsorshipStatusTone[row.status] ?? "draft"}>{row.status}</StatusBadge>
              </td>
              <td className="px-3 py-2.5">
                <div className="flex items-center justify-end gap-1">
                  <Link href={`/admin/sponsorships/${row.id}`} className={buttonStyles({ variant: "outline", size: "sm", className: "h-8 px-2 text-caption" })}>View</Link>
                  {canWrite && <ReminderButton row={row} />}
                  {canWrite && !["archived", "cancelled", "completed"].includes(row.status) && <EditSponsorshipButton row={row} />}
                  {canWrite && row.status === "active" && (
                    <ActionButton look="icon" action={changeSponsorshipStatusAction.bind(null, row.id, "paused")} success="Sponsorship paused." label={`Pause ${row.reference}`}>
                      <Pause className="size-3.5" aria-hidden />
                    </ActionButton>
                  )}
                  {canWrite && (row.status === "paused" || row.status === "pending") && (
                    <ActionButton look="icon" action={changeSponsorshipStatusAction.bind(null, row.id, "active")} success="Sponsorship activated." label={`Activate ${row.reference}`}>
                      <Play className="size-3.5" aria-hidden />
                    </ActionButton>
                  )}
                  {canWrite && row.status !== "archived" && (
                    <form>
                      <ConfirmButton
                        label={`Archive ${row.reference}`}
                        title="Archive sponsorship"
                        message={`Archive sponsorship ${row.reference} for ${row.child.fullName}? Gift history stays intact and the agreement can be found under Archived.`}
                        confirmLabel="Archive"
                        pendingLabel="Archiving…"
                        successMessage="Sponsorship archived."
                        formAction={archiveSponsorshipAction.bind(null, row.id)}
                        className="h-8 px-2 text-caption text-danger hover:bg-danger/10"
                      >
                        <Archive className="size-3.5" aria-hidden /> Archive
                      </ConfirmButton>
                    </form>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {sponsorships.length === 0 && (
            <EmptyRow colSpan={12} icon={HeartHandshake} title="No sponsorships yet" description="Agreements appear when someone gives to a child or when staff create a sponsorship." filtered={filtered} clearHref="/admin/sponsorships" />
          )}
        </tbody>
      </table>
    </div>
  );
}

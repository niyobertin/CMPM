import { ListPager } from "@/components/ui/list-pager";
import { pagesQuery } from "@/lib/list-pages";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Archive, CalendarDays, HandCoins, HeartHandshake, Pause, Play, UserRound } from "lucide-react";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { getSponsorship } from "@/cms/sponsors-store";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EmptyList } from "@/components/admin/empty-list";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { ApiError } from "@/lib/api";
import { formatTotals, frequencyLabels, longDate, paymentStatusLabels, shortDate } from "../../sponsors/format";
import { paymentTone, sponsorshipStatusTone } from "../../sponsors/tones";
import { archiveSponsorshipAction, changeSponsorshipStatusAction } from "../actions";
import { ReminderButton } from "../reminder-button";
import { EditSponsorshipButton } from "../sponsorship-form";

export const metadata: Metadata = { title: "Sponsorship" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function SponsorshipDetailPage({ params, searchParams }: Props) {
  const user = await requirePermission("sponsorship:read");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const detail = await getSponsorship(id, pagesQuery(query, ["payments"])).catch((error) => {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  });
  const row = detail.sponsorship;
  const canWrite = can(user.role, "sponsorship:write");
  const stopped = ["archived", "cancelled", "completed"].includes(row.status);

  return (
    <>
      <PageHeader
        eyebrow={<span className="flex items-center gap-2 font-mono text-caption text-ink-600">{row.reference}</span>}
        title={`${row.child.fullName} · ${row.sponsor.name}`}
        description={`Sponsorship agreement · ${frequencyLabels[row.frequency] ?? row.frequency}`}
        actions={
          canWrite && (
            <>
              <ReminderButton row={row} />
              {!stopped && <EditSponsorshipButton row={row} />}
              {row.status === "active" && (
                <ActionButton action={changeSponsorshipStatusAction.bind(null, row.id, "paused")} success="Sponsorship paused." variant="outline">
                  <Pause className="size-4" aria-hidden /> Pause
                </ActionButton>
              )}
              {(row.status === "paused" || row.status === "pending") && (
                <ActionButton action={changeSponsorshipStatusAction.bind(null, row.id, "active")} success="Sponsorship activated." variant="outline">
                  <Play className="size-4" aria-hidden /> Activate
                </ActionButton>
              )}
              {row.status !== "archived" && (
                <form>
                  <ConfirmButton
                    label="Archive sponsorship"
                    title="Archive sponsorship"
                    message={`Archive sponsorship ${row.reference}? Gift history stays intact.`}
                    confirmLabel="Archive"
                    pendingLabel="Archiving…"
                    successMessage="Sponsorship archived."
                    formAction={archiveSponsorshipAction.bind(null, row.id)}
                    className="text-danger"
                  >
                    <Archive className="size-4" aria-hidden /> Archive
                  </ConfirmButton>
                </form>
              )}
            </>
          )
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={HeartHandshake} label="Amount" value={formatTotals([{ currency: row.currency, amountMinor: row.amountMinor }])} />
        <StatCard icon={CalendarDays} label="Next payment" value={shortDate(row.nextPaymentAt)} tone="accent" />
        <StatCard icon={UserRound} label="Payment status" value={paymentStatusLabels[row.paymentStatus] ?? row.paymentStatus} tone={paymentTone[row.paymentStatus] === "failed" ? "danger" : "sky"} />
        <StatCard icon={HandCoins} label="Paid so far" value={formatTotals(row.paid, "—")} tone="ink" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel title="Payments" description="Gifts linked to this agreement, including pending attempts.">
          {detail.payments.length === 0 ? (
            <EmptyList icon={HandCoins} variant="bare" title="No payments yet" description="Confirmed or attempted gifts for this agreement will appear here." />
          ) : (
            <><div className="overflow-x-auto"><table className="w-full text-left text-[13px] whitespace-nowrap"><thead className="text-[11px] font-bold tracking-wide text-ink-500 uppercase">
                  <tr>
                    <th className="py-2 pr-3">Reference</th>
                    <th className="py-2 pr-3">Amount</th>
                    <th className="py-2 pr-3">Method</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2">Receipt</th>
                  </tr>
                </thead><tbody className="divide-y divide-ink-100">
                  {detail.pages.payments.items.map((payment) => (
                    <tr key={payment.id}>
                      <td className="py-2.5 pr-3 font-mono">
                        <Link href={`/admin/donations/${payment.id}`} className="font-semibold text-brand-700 hover:underline">{payment.reference}</Link>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">{formatTotals([{ currency: payment.currency, amountMinor: payment.amountMinor }])}</td>
                      <td className="py-2.5 pr-3">{payment.method}</td>
                      <td className="py-2.5 pr-3"><StatusBadge tone={payment.status === "succeeded" ? "succeeded" : payment.status === "pending" ? "pending" : "failed"}>{payment.status}</StatusBadge></td>
                      <td className="py-2.5 pr-3 text-ink-600">{longDate(payment.createdAt)}</td>
                      <td className="py-2.5 text-ink-600">{payment.receiptNumber ?? "—"}</td>
                    </tr>
                  ))}
                </tbody></table></div>
<ListPager params={query} name="payments" list={detail.pages.payments} /></>
          )}
        </Panel>
        <aside className="space-y-6">
          <Panel title="Agreement">
            <dl className="space-y-3 text-body">
              <Item label="Reference" value={row.reference} />
              <Item label="Status">
                <StatusBadge tone={sponsorshipStatusTone[row.status] ?? "draft"}>{row.status}</StatusBadge>
              </Item>
              <Item label="Payment status">
                <StatusBadge tone={paymentTone[row.paymentStatus] ?? "draft"}>{paymentStatusLabels[row.paymentStatus] ?? row.paymentStatus}</StatusBadge>
              </Item>
              <Item label="Start date" value={shortDate(row.startedAt)} />
              <Item label="Last payment" value={longDate(row.lastPaymentAt)} />
              <Item label="Created" value={longDate(row.createdAt)} />
              {row.notes && <Item label="Internal notes" value={row.notes} />}
            </dl>
          </Panel>
          <Panel title="People">
            <div className="space-y-3 text-body">
              <p>
                <span className="block text-caption text-ink-500">Child</span>
                <Link href={`/admin/students/${row.child.code}`} className="font-semibold text-brand-700 hover:underline">{row.child.fullName}</Link>
                <span className="block text-caption text-ink-500">{row.child.code}{row.child.school ? ` · ${row.child.school}` : ""}</span>
              </p>
              <p>
                <span className="block text-caption text-ink-500">Sponsor</span>
                <Link href={`/admin/sponsors/${row.sponsor.id}`} className="font-semibold text-brand-700 hover:underline">{row.sponsor.name}</Link>
                <span className="block text-caption text-ink-500">{row.sponsor.email ?? "No email"} · {row.sponsor.accountType === "registered" ? "Registered account" : "Guest sponsor"}</span>
              </p>
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}

function Item({ label, value, children }: { label: string; value?: string | null; children?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-caption text-ink-500">{label}</dt>
      <dd className="mt-0.5 font-semibold whitespace-pre-line text-ink-900">{children ?? (value || "—")}</dd>
    </div>
  );
}

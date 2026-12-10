import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { can } from "@cmp/shared/permissions";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { isUuid } from "@/cms/admin-store";
import { getDonation } from "@/cms/giving-store";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import { longDate, methodLabels, purposeLabels } from "../../giving-labels";
import { changeDonationStatusAction } from "../actions";
import { DonationStatusForm } from "./status-form";

export const metadata = { title: "Donation" };

export default async function DonationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("donations:read");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const d = await getDonation(id);

  const facts: [string, React.ReactNode][] = [
    ["Amount", <strong key="a">{formatMoney(d.amountMinor, d.currency)}{d.frequency === "monthly" ? " / month" : ""}</strong>],
    ["Channel", `${methodLabels[d.method] ?? d.method}${d.payerPhone ? ` · ${d.payerPhone}` : ""}`],
    ["Purpose", `${purposeLabels[d.purpose] ?? d.purpose}${d.campaignSlug ? ` · ${d.campaignSlug}` : ""}`],
    ["Provider ref.", d.providerReference ?? "—"],
    ["Receipt", d.receiptNumber ? `R-${String(d.receiptNumber).padStart(6, "0")}` : "—"],
    ["Created", longDate(d.createdAt)],
    ["Confirmed", d.confirmedAt ? longDate(d.confirmedAt) : "—"],
    ["Language", d.locale.toUpperCase()],
  ];

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/admin/donations" className="hover:underline">← Donations</Link>}
        title={d.reference}
        description={d.isTest ? "Test payment (simulator): no real money." : undefined}
        actions={<StatusBadge tone={d.status}>{d.status}</StatusBadge>}
      />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Gift">
            <dl className="grid gap-3 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label}><dt className="text-xs font-semibold text-ink-500 uppercase">{label}</dt><dd className="mt-0.5">{value}</dd></div>
              ))}
            </dl>
            {d.message && <p className="mt-4 rounded-lg bg-ink-50 p-3 text-sm italic">“{d.message}”</p>}
            {d.status === "succeeded" && (
              <a href={`/${d.locale}/donate/receipt/${d.reference}?t=${d.receiptToken}`} target="_blank" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                Open the donor’s receipt <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </Panel>
          <Panel title="History">
            <ol className="space-y-3 border-l-2 border-ink-100 pl-4">
              {d.events.map((event) => (
                <li key={event.id}>
                  <p className="text-sm"><StatusBadge tone={event.status as never}>{event.status}</StatusBadge> <span className="text-ink-500">by {event.source}</span></p>
                  {event.note && <p className="mt-1 text-sm text-ink-700">{event.note}</p>}
                  <p className="text-xs text-ink-400">{longDate(event.createdAt)}</p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Donor">
            <p className="font-semibold">{d.donor.organization ?? d.donor.name}</p>
            {d.donor.organization && <p className="text-sm text-ink-600">Contact: {d.donor.name}</p>}
            {d.donor.email && <a href={`mailto:${d.donor.email}`} className="block text-sm text-brand-700 hover:underline">{d.donor.email}</a>}
            {d.anonymous && <p className="mt-2 text-xs text-ink-500">Asked to stay anonymous in public lists.</p>}
          </Panel>
          <Panel title="Confirmations">
            {d.notifications.length === 0 ? <p className="text-sm text-ink-500">None yet (sent once the gift is confirmed).</p> : (
              <ul className="space-y-1 text-sm">{d.notifications.map((n) => <li key={n.id}>{n.channel.toUpperCase()} to {n.recipient}: <strong>{n.status}</strong></li>)}</ul>
            )}
          </Panel>
          {can(user.role, "donations:write") && (
            <Panel title="Change status" description="Card and mobile money gifts confirm automatically; use this for refunds or anything the provider could not report.">
              <DonationStatusForm status={d.status} action={changeDonationStatusAction.bind(null, d.id)} />
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

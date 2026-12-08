import Link from "next/link";
import { notFound } from "next/navigation";
import { can } from "@cmp/shared/permissions";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { isUuid } from "@/cms/admin-store";
import { getGift } from "@/cms/giving-store";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import { longDate, shortDate } from "../../giving-labels";
import { changeGiftStatusAction, distributeGiftAction } from "../actions";
import { DistributionForm, GiftStatusForm } from "./gift-forms";

export const metadata = { title: "In-kind gift" };

export default async function GiftPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("donations:read");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const g = await getGift(id);
  const canWrite = can(user.role, "donations:write");

  return (
    <>
      <PageHeader eyebrow={<Link href="/admin/gifts" className="hover:underline">← In-kind gifts</Link>} title={g.reference} actions={<StatusBadge tone={g.status}>{g.status}</StatusBadge>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stock label="Offered" value={`${g.quantity} ${g.unit}`} />
        <Stock label="Received" value={`${g.receivedQuantity} ${g.unit}`} />
        <Stock label="Remaining to distribute" value={`${g.remaining} ${g.unit}`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Gift">
            <p className="font-semibold capitalize">{g.category}</p>
            <p className="mt-1 whitespace-pre-line text-ink-700">{g.description}</p>
            <p className="mt-3 text-sm text-ink-600">Delivery: {g.delivery.replace("_", " ")} · For: {g.intendedFor ?? "—"} · Estimated value: {g.estimatedValueMinor === null ? "—" : formatMoney(g.estimatedValueMinor, g.currency)}</p>
          </Panel>
          <Panel title="Distributions">
            {g.distributions.length === 0 ? <p className="text-sm text-ink-500">Nothing distributed yet.</p> : (
              <ul className="divide-y divide-ink-100 text-sm">
                {g.distributions.map((d) => <li key={d.id} className="py-2"><strong>{d.quantity} {g.unit}</strong> to {d.recipient} · {shortDate(d.distributedOn)}{d.note && <span className="block text-ink-500">{d.note}</span>}</li>)}
              </ul>
            )}
            {canWrite && g.status === "received" && g.remaining > 0 && <div className="mt-5 border-t border-ink-100 pt-5"><DistributionForm remaining={g.remaining} unit={g.unit} action={distributeGiftAction.bind(null, g.id)} /></div>}
          </Panel>
          <Panel title="History">
            <ul className="space-y-2 text-sm">{g.events.map((e) => <li key={e.id}><StatusBadge tone={e.status as never}>{e.status}</StatusBadge> {e.note} <span className="text-xs text-ink-400">{longDate(e.createdAt)}</span></li>)}</ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Donor">
            <p className="font-semibold">{g.donor.organization ?? g.donor.name}</p>
            {g.donor.organization && <p className="text-sm text-ink-600">Contact: {g.donor.name}</p>}
            {g.donor.email && <a href={`mailto:${g.donor.email}`} className="block text-sm text-brand-700 hover:underline">{g.donor.email}</a>}
            {g.donor.phone && <a href={`tel:${g.donor.phone}`} className="block text-sm text-brand-700 hover:underline">{g.donor.phone}</a>}
          </Panel>
          {canWrite && <Panel title="Next step"><GiftStatusForm status={g.status} quantity={g.quantity} action={changeGiftStatusAction.bind(null, g.id)} /></Panel>}
        </div>
      </div>
    </>
  );
}

function Stock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
      <p className="text-sm font-semibold text-ink-600">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
    </div>
  );
}

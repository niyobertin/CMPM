import { Boxes, Gift, PackageCheck } from "lucide-react";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { ListPager } from "@/components/ui/list-pager";
import { pagesQuery } from "@/lib/list-pages";
import { notFound } from "next/navigation";
import { can } from "@cmp/shared/permissions";
import { formatMoney, usdCentsOf } from "@cmp/shared/donations/config";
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

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function GiftPage({ params, searchParams }: Props) {
  const user = await requirePermission("donations:read");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const g = await getGift(id, pagesQuery(query, ["distributions", "events"]));
  const canWrite = can(user.role, "donations:write");

  return (
    <>
      <PageHeader title={g.reference} actions={<StatusBadge tone={g.status}>{g.status}</StatusBadge>} />
      <StatGrid>
        <StatCard icon={Gift} label="Offered" value={`${g.quantity} ${g.unit}`} />
        <StatCard icon={PackageCheck} label="Received" value={`${g.receivedQuantity} ${g.unit}`} tone="success" />
        <StatCard icon={Boxes} label="Remaining to distribute" value={`${g.remaining} ${g.unit}`} tone="accent" />
      </StatGrid>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Gift">
            <p className="font-semibold capitalize">{g.category}</p>
            <p className="mt-1 whitespace-pre-line text-ink-700">{g.description}</p>
            <p className="mt-3 text-body text-ink-600">Delivery: {g.delivery.replace("_", " ")} · For: {g.intendedFor ?? "—"} · Estimated value: {g.estimatedValueMinor === null ? "—" : formatMoney(usdCentsOf(g.estimatedValueMinor, g.currency), "USD")}</p>
          </Panel>
          <Panel title="Distributions">
            {g.distributions.length === 0 ? <p className="text-body text-ink-500">Nothing distributed yet.</p> : (
              <><ul className="divide-y divide-ink-100 text-body">
                {g.pages.distributions.items.map((d) => <li key={d.id} className="py-2"><strong>{d.quantity} {g.unit}</strong> to {d.recipient} · {shortDate(d.distributedOn)}{d.note && <span className="block text-ink-500">{d.note}</span>}</li>)}
              </ul>
<ListPager params={query} name="distributions" list={g.pages.distributions} /></>
            )}
            {canWrite && g.status === "received" && g.remaining > 0 && <div className="mt-5"><DistributionForm remaining={g.remaining} unit={g.unit} action={distributeGiftAction.bind(null, g.id)} /></div>}
          </Panel>
          <Panel title="History">
            <ul className="space-y-2 text-body">{g.pages.events.items.map((e) => <li key={e.id}><StatusBadge tone={e.status as never}>{e.status}</StatusBadge> {e.note} <span className="text-caption text-ink-400">{longDate(e.createdAt)}</span></li>)}</ul>
<ListPager params={query} name="events" list={g.pages.events} />
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Donor">
            <p className="font-semibold">{g.donor.organization ?? g.donor.name}</p>
            {g.donor.organization && <p className="text-body text-ink-600">Contact: {g.donor.name}</p>}
            {g.donor.email && <a href={`mailto:${g.donor.email}`} className="block text-body text-brand-700 hover:underline">{g.donor.email}</a>}
            {g.donor.phone && <a href={`tel:${g.donor.phone}`} className="block text-body text-brand-700 hover:underline">{g.donor.phone}</a>}
          </Panel>
          {canWrite && <Panel title="Next step"><GiftStatusForm status={g.status} quantity={g.quantity} action={changeGiftStatusAction.bind(null, g.id)} /></Panel>}
        </div>
      </div>
    </>
  );
}

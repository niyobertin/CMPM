import type { Metadata } from "next";
import { Download } from "lucide-react";
import Link from "next/link";
import { donationStatuses, paymentMethods } from "@cmp/shared/enums";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { donationFilterKeys, filterQuery, listDonations } from "@/cms/giving-store";
import { inputClass } from "@/components/admin/controls";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { buttonStyles } from "@/components/ui/button";
import { methodLabels, purposeLabels, shortDate } from "../giving-labels";

export const metadata: Metadata = { title: "Donations" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function DonationsPage({ searchParams }: Props) {
  await requirePermission("donations:read");
  const params = await searchParams;
  const query = filterQuery(params, donationFilterKeys);
  const donations = await listDonations(query);

  return (
    <>
      <PageHeader
        title="Donations"
        description="Every gift with its reference, status and payment channel (Kigali time). Test payments are hidden unless you include them."
        actions={
          <a href={`/admin/donations/export${query}`} download className={buttonStyles({ variant: "outline", size: "sm" })}>
            <Download className="size-4" aria-hidden /> Export CSV (Excel)
          </a>
        }
      />
      <Filters params={params} />
      <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-50 text-xs font-bold text-ink-700 uppercase">
            <tr>
              {["Date", "Reference", "Donor", "Amount", "Channel", "Purpose", "Status"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {donations.map((d) => (
              <tr key={d.id} className="hover:bg-ink-50/60">
                <td className="px-4 py-3 whitespace-nowrap text-ink-500">{shortDate(d.createdAt)}</td>
                <td className="px-4 py-3 font-mono"><Link href={`/admin/donations/${d.id}`} className="font-semibold text-brand-700 hover:underline">{d.reference}</Link></td>
                <td className="px-4 py-3">{d.donor.organization ?? d.donor.name}{d.anonymous && <span className="ml-1 text-xs text-ink-400">(anonymous)</span>}</td>
                <td className="px-4 py-3 font-semibold whitespace-nowrap tabular-nums">{formatMoney(d.amountMinor, d.currency)}{d.frequency === "monthly" && <span className="ml-1 text-xs font-normal text-ink-500">/month</span>}</td>
                <td className="px-4 py-3">{methodLabels[d.method] ?? d.method}</td>
                <td className="px-4 py-3">{purposeLabels[d.purpose] ?? d.purpose}{d.campaignSlug && <span className="block text-xs text-ink-500">{d.campaignSlug}</span>}</td>
                <td className="px-4 py-3"><StatusBadge tone={d.status}>{d.status}</StatusBadge>{d.isTest && <span className="ml-1 text-xs text-accent-700">test</span>}</td>
              </tr>
            ))}
            {donations.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-ink-500">No donations match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Filters({ params }: { params: Record<string, string | undefined> }) {
  return (
    <form className="mb-5 grid gap-3 rounded-2xl border border-ink-100 bg-white p-4 shadow-xs sm:grid-cols-3 lg:grid-cols-7">
      <input name="q" defaultValue={params.q} placeholder="Reference, name or email" aria-label="Search" className={`${inputClass} lg:col-span-2`} />
      <select name="status" defaultValue={params.status ?? ""} aria-label="Status" className={inputClass}>
        <option value="">All statuses</option>
        {donationStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <select name="method" defaultValue={params.method ?? ""} aria-label="Channel" className={inputClass}>
        <option value="">All channels</option>
        {paymentMethods.map((m) => <option key={m} value={m}>{methodLabels[m]}</option>)}
      </select>
      <input type="date" name="from" defaultValue={params.from} aria-label="From" className={inputClass} />
      <input type="date" name="to" defaultValue={params.to} aria-label="To" className={inputClass} />
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-1.5 text-xs text-ink-600"><input type="checkbox" name="tests" value="1" defaultChecked={params.tests === "1"} /> Tests</label>
        <button className={buttonStyles({ size: "sm" })}>Filter</button>
      </div>
    </form>
  );
}

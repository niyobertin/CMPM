import Link from "next/link";
import { notFound } from "next/navigation";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { isUuid } from "@/cms/admin-store";
import { getSettlement } from "@/cms/giving-store";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { cn } from "@/lib/cn";
import { shortDate } from "../../giving-labels";

export const metadata = { title: "Settlement" };

const statusText = { matched: "Matched", amount_differs: "Amount differs", no_donation: "No matching gift" };
const statusTone = { matched: "bg-success/10 text-success", amount_differs: "bg-accent-500/10 text-accent-700", no_donation: "bg-danger/10 text-danger" };

export default async function SettlementPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("donations:read");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const s = await getSettlement(id);
  const money = (amount: number) => formatMoney(amount, s.currency);
  const counts = { matched: 0, amount_differs: 0, no_donation: 0 };
  s.items.forEach((item) => (counts[item.status] += 1));

  return (
    <>
      <PageHeader eyebrow={<Link href="/admin/settlements" className="hover:underline">← Reconciliation</Link>} title={`Settlement ${s.bankReference}`} description={`${s.provider} · received ${shortDate(s.settledOn)}${s.note ? ` · ${s.note}` : ""}`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[["Gross", money(s.grossMinor)], ["Fees", money(s.feesMinor)], ["Net to bank", money(s.netMinor)], ["Statement lines", money(s.linesTotal)], ["Gross − lines", money(s.difference)]].map(([label, value]) => (
          <div key={label} className={cn("rounded-2xl border bg-white p-5 shadow-card", label === "Gross − lines" && s.difference !== 0 ? "border-danger" : "border-ink-100")}>
            <p className="text-sm font-semibold text-ink-600">{label}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <Panel title="Statement lines" description={`${counts.matched} matched · ${counts.amount_differs} amount differs · ${counts.no_donation} without a gift`}>
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-ink-500 uppercase"><tr><th className="py-2">Provider reference</th><th>Amount</th><th>Fee</th><th>Gift</th><th>Result</th></tr></thead>
          <tbody className="divide-y divide-ink-100">
            {s.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2 font-mono text-xs">{item.externalReference}</td>
                <td className="tabular-nums">{money(item.amountMinor)}</td>
                <td className="tabular-nums">{money(item.feeMinor)}</td>
                <td>{item.donation ? <Link href={`/admin/donations/${item.donation.id}`} className="font-mono text-brand-700 hover:underline">{item.donation.reference}</Link> : "—"}{item.donation && item.status === "amount_differs" && <span className="block text-xs text-ink-500">Gift: {money(item.donation.amountMinor)} ({item.donation.status})</span>}</td>
                <td><span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", statusTone[item.status])}>{statusText[item.status]}</span></td>
              </tr>
            ))}
            {s.items.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-ink-500">No statement lines were attached.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </>
  );
}

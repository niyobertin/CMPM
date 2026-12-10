import type { Metadata } from "next";
import Link from "next/link";
import { can } from "@cmp/shared/permissions";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { listOutstanding, listSettlements } from "@/cms/giving-store";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { longDate, methodLabels, shortDate } from "../giving-labels";
import { NewSettlementButton } from "./new-settlement";

export const metadata: Metadata = { title: "Reconciliation" };

const providerLabels: Record<string, string> = { ...methodLabels, stripe: "Stripe (card)" };

export default async function SettlementsPage() {
  const user = await requirePermission("donations:read");
  const [settlements, outstanding] = await Promise.all([listSettlements(), listOutstanding()]);

  return (
    <>
      <PageHeader title="Reconciliation" description="Compare what providers collected with what reached the bank: gross, fees, net and every transaction." actions={can(user.role, "donations:write") && <NewSettlementButton />} />
      <div className="grid gap-6">
        <Panel title="Settlements">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50 text-xs font-bold text-ink-700 uppercase"><tr>{["Date", "Provider", "Bank ref.", "Gross", "Fees", "Net", "Lines matched", ""].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-ink-100">
                {settlements.map((s) => (
                  <tr key={s.id}>
                    <td className="px-3 py-2">{shortDate(s.settled_on)}</td>
                    <td className="px-3 py-2">{providerLabels[s.provider] ?? s.provider}</td>
                    <td className="px-3 py-2 font-mono">{s.bank_reference}</td>
                    <td className="px-3 py-2 tabular-nums">{formatMoney(s.gross_minor, s.currency)}</td>
                    <td className="px-3 py-2 tabular-nums">{formatMoney(s.fees_minor, s.currency)}</td>
                    <td className="px-3 py-2 font-semibold tabular-nums">{formatMoney(s.net_minor, s.currency)}</td>
                    <td className="px-3 py-2">{s.linked} / {s.items}</td>
                    <td className="px-3 py-2"><Link href={`/admin/settlements/${s.id}`} className="font-semibold text-brand-700 hover:underline">Open</Link></td>
                  </tr>
                ))}
                {settlements.length === 0 && <tr><td colSpan={8} className="px-3 py-8 text-center text-ink-500">No settlements recorded yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Collected but not yet settled" description="Confirmed gifts that don't appear in any settlement yet (test payments excluded).">
          {outstanding.length === 0 ? <p className="text-sm text-ink-500">Nothing outstanding.</p> : (
            <ul className="divide-y divide-ink-100 text-sm">
              {outstanding.map((d) => (
                <li key={d.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <Link href={`/admin/donations/${d.id}`} className="font-mono text-brand-700 hover:underline">{d.reference}</Link>
                  <span>{providerLabels[d.provider] ?? d.provider}</span>
                  <span className="text-ink-500">{d.confirmed_at ? longDate(d.confirmed_at) : "—"}</span>
                  <span className="font-semibold tabular-nums">{formatMoney(d.amount_minor, d.currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

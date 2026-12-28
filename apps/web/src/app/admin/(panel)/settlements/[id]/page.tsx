import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { ListPager } from "@/components/ui/list-pager";
import { pagesQuery } from "@/lib/list-pages";
import { Banknote, Landmark, ListChecks, Receipt, Scale, Trash2, Unlink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatMoney, fromMinor } from "@cmp/shared/donations/config";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { isUuid } from "@/cms/admin-store";
import { getSettlement } from "@/cms/giving-store";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { cn } from "@/lib/cn";
import { providerLabels, shortDate } from "../../giving-labels";
import { deleteSettlementAction, unlinkItemAction } from "../actions";
import { EditSettlementButton, LinkLineButton } from "./settlement-controls";
import { ActionButton } from "@/components/admin/action-button";

export const metadata = { title: "Settlement" };

const statusText = { matched: "Matched", amount_differs: "Amount differs", no_donation: "No matching gift" };
const statusTone = { matched: "bg-success/10 text-success", amount_differs: "bg-accent-500/10 text-accent-700", no_donation: "bg-danger/10 text-danger" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function SettlementPage({ params, searchParams }: Props) {
  const user = await requirePermission("donations:read");
  const canWrite = can(user.role, "donations:write");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const s = await getSettlement(id, pagesQuery(query, ["items"]));
  const money = (amount: number) => formatMoney(amount, s.currency);
  const counts = { matched: 0, amount_differs: 0, no_donation: 0 };
  s.items.forEach((item) => (counts[item.status] += 1));
  const major = (amount: number) => fromMinor(amount, s.currency);
  const defaults = { provider: s.provider, currency: s.currency, bankReference: s.bankReference, settledOn: s.settledOn, gross: major(s.grossMinor), fees: major(s.feesMinor), net: major(s.netMinor), note: s.note };

  return (
    <>
      <PageHeader title={`Settlement ${s.bankReference}`} description={`${providerLabels[s.provider] ?? s.provider} · received ${shortDate(s.settledOn)}${s.note ? ` · ${s.note}` : ""}`}
        actions={canWrite && (
          <>
            <EditSettlementButton id={s.id} defaults={defaults} />
            <form>
              <ConfirmButton label="Delete settlement" message={`Delete settlement ${s.bankReference} and its ${s.items.length} statement lines? The donations themselves are not changed. This cannot be undone.`} formAction={deleteSettlementAction.bind(null, s.id)} className="text-danger">
                <Trash2 className="size-4" aria-hidden /> Delete
              </ConfirmButton>
            </form>
          </>
        )} />
      <StatGrid>
        <StatCard icon={Banknote} label="Gross" value={money(s.grossMinor)} />
        <StatCard icon={Receipt} label="Fees" value={money(s.feesMinor)} tone="accent" />
        <StatCard icon={Landmark} label="Net to bank" value={money(s.netMinor)} tone="success" />
        <StatCard icon={ListChecks} label="Statement lines" value={money(s.linesTotal)} tone="sky" />
        <StatCard icon={Scale} label="Gross − lines" value={money(s.difference)} tone={s.difference !== 0 ? "danger" : "ink"} alert={s.difference !== 0} />
      </StatGrid>
      <Panel title="Statement lines" description={`${counts.matched} matched · ${counts.amount_differs} amount differs · ${counts.no_donation} without a gift`}>
        <div className="overflow-x-auto"><table className="w-full text-left text-body"><thead className="text-caption text-ink-500 uppercase"><tr><th className="py-2">Provider reference</th><th>Amount</th><th>Fee</th><th>Gift</th><th>Result</th>{canWrite && <th><span className="sr-only">Fix</span></th>}</tr></thead><tbody className="divide-y divide-ink-100">
            {s.pages.items.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2 font-mono text-caption">{item.externalReference}</td>
                <td className="tabular-nums">{money(item.amountMinor)}</td>
                <td className="tabular-nums">{money(item.feeMinor)}</td>
                <td>{item.donation ? <Link href={`/admin/donations/${item.donation.id}`} className="font-mono text-brand-700 hover:underline">{item.donation.reference}</Link> : "—"}{item.donation && item.status === "amount_differs" && <span className="block text-caption text-ink-500">Gift: {money(item.donation.amountMinor)} ({item.donation.status})</span>}</td>
                <td><span className={cn("rounded-full px-2 py-0.5 text-caption font-semibold", statusTone[item.status])}>{statusText[item.status]}</span></td>
                {canWrite && (
                  <td className="py-1 text-right">
                    <div className="flex justify-end gap-1">
                      <LinkLineButton id={s.id} itemId={item.id} lineReference={item.externalReference} current={item.donation?.reference} />
                      {item.donation && (
                        <ActionButton action={unlinkItemAction.bind(null, s.id, item.id)} success="Line unlinked from its donation." className="text-ink-500 hover:text-danger">
                          <Unlink className="size-3.5" aria-hidden /> Unlink
                        </ActionButton>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {s.items.length === 0 && <tr><td colSpan={canWrite ? 6 : 5} className="py-6 text-center text-ink-500">No statement lines were attached.</td></tr>}
          </tbody></table></div>
        <ListPager params={query} name="items" list={s.pages.items} />
      </Panel>
    </>
  );
}

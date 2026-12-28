import { ListPager } from "@/components/ui/list-pager";
import { offsetOf, pagesQuery } from "@/lib/list-pages";
import { UrlPagination } from "@/components/ui/url-pagination";
import { pageFromParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { Banknote, CircleCheck, Hourglass, Landmark, Receipt, Scale } from "lucide-react";
import { EmptyRow } from "@/components/admin/empty-list";
import { EmptyState } from "@/components/ui/empty-state";
import { ListControls } from "@/components/admin/list-controls";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView, readListView, totalsByCurrency } from "@/lib/list-view";
import type { OutstandingRow, SettlementRow } from "@/lib/api-types";
import { can } from "@cmp/shared/permissions";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { listOutstanding, listSettlements } from "@/cms/giving-store";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { longDate, providerLabels, shortDate } from "../giving-labels";
import { NewSettlementButton } from "./new-settlement";

export const metadata: Metadata = { title: "Reconciliation" };


type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function SettlementsPage({ searchParams }: Props) {
  const user = await requirePermission("donations:read");
  const [all, outstanding, params] = await Promise.all([listSettlements(), searchParams.then((p) => listOutstanding(pagesQuery(p, ["all"]))), searchParams]);
  const settlements = applyListView(all, await readListView(params), (s) => s.settled_on);
  const { shown, page, pageSize, offset } = pageFromParams(settlements, { page: params.settlements, pageSize: params.settlementsSize });

  return (
    <>
      <PageHeader title="Reconciliation" actions={can(user.role, "donations:write") && <NewSettlementButton />} />
      <SettlementStats settlements={settlements} outstanding={outstanding.all} />
      <ListControls params={params} shown={settlements.length} total={all.length} dateLabel="settled" />
      <div className="grid gap-6">
        <Panel title="Settlements">
          <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-body"><thead className="bg-brand-50 text-caption font-bold text-ink-700 uppercase"><tr><NumberHeader />{["Date", "Provider", "Bank ref.", "Gross", "Fees", "Net", "Lines matched", ""].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead><tbody className="divide-y divide-ink-100">
                {shown.map((s, i) => (
                  <tr key={s.id}>
                    <RowNumber n={offset + i + 1} />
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
                {settlements.length === 0 && <EmptyRow colSpan={9} icon={Scale} title="No settlements recorded yet" description="Upload a provider or bank statement to match payouts with donations." filtered={all.length > 0} clearHref="/admin/settlements" />}
              </tbody></table></div>
          <UrlPagination params={params} page={page} pageSize={pageSize} total={settlements.length} pageKey="settlements" sizeKey="settlementsSize" />
        </Panel>
        <Panel title="Collected but not yet settled" description="Confirmed gifts that don't appear in any settlement yet.">
          {outstanding.all.length === 0 ? <EmptyState variant="bare" size="sm" icon={CircleCheck} title="All settled" description="Every confirmed gift appears in a settlement." /> : (
            <ul className="divide-y divide-ink-100 text-body">
              {outstanding.pages.all.items.map((d, i) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="w-6 text-caption font-semibold text-ink-400 tabular-nums">{offsetOf(outstanding.pages.all) + i + 1}</span>
                  <Link href={`/admin/donations/${d.id}`} className="font-mono text-brand-700 hover:underline">{d.reference}</Link>
                  <span>{providerLabels[d.provider] ?? d.provider}</span>
                  <span className="text-ink-500">{d.confirmed_at ? longDate(d.confirmed_at) : "—"}</span>
                  <span className="font-semibold tabular-nums">{formatMoney(d.amount_minor, d.currency)}</span>
                </li>
              ))}
            </ul>
          )}
          {outstanding.all.length > 0 && <ListPager params={params} name="all" list={outstanding.pages.all} />}
        </Panel>
      </div>
    </>
  );
}

type StatsProps = { settlements: SettlementRow[]; outstanding: OutstandingRow[] };

function SettlementStats({ settlements, outstanding }: StatsProps) {
  const money = (pick: (s: SettlementRow) => number) => totalsByCurrency(settlements, pick, (s) => s.currency, formatMoney);
  const lines = settlements.reduce((n, s) => n + s.items, 0);
  const linked = settlements.reduce((n, s) => n + s.linked, 0);
  return (
    <StatGrid>
      <StatCard icon={Landmark} label="Net to the bank" value={money((s) => s.net_minor)} hint={`${settlements.length} ${settlements.length === 1 ? "settlement" : "settlements"}`} />
      <StatCard icon={Banknote} label="Gross collected" value={money((s) => s.gross_minor)} tone="sky" />
      <StatCard icon={Receipt} label="Provider fees" value={money((s) => s.fees_minor)} tone="accent" hint={`${linked} of ${lines} lines matched`} />
      <StatCard icon={Hourglass} label="Not yet settled" value={totalsByCurrency(outstanding, (d) => d.amount_minor, (d) => d.currency, formatMoney)} hint={`${outstanding.length} confirmed ${outstanding.length === 1 ? "gift" : "gifts"}`} tone={outstanding.length ? "danger" : "ink"} />
    </StatGrid>
  );
}

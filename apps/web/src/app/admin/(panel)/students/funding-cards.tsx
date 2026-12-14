import { Coins } from "lucide-react";
import { formatMoney, usdCentsOf } from "@cmp/shared/donations/config";
import { Panel } from "@/components/admin/panel";

type FundingOverviewProps = { receivedUsd: number; monthlyUsd: number };

/** Money received for every child and what their monthly amounts add up to (USD cents). */
export function FundingOverview({ receivedUsd, monthlyUsd }: FundingOverviewProps) {
  const figures = [
    { label: "received", value: receivedUsd },
    { label: "monthly total", value: monthlyUsd },
  ];
  return (
    <Panel title="Funding overview">
      <dl className="grid grid-cols-2 divide-x divide-ink-200">
        {figures.map((f) => (
          <div key={f.label} className="px-2 first:pl-2 sm:px-6 sm:first:pl-2">
            <dd className="font-bold text-ink-900 tabular-nums">{formatMoney(f.value, "USD")}</dd>
            <dt className="text-body text-ink-500">{f.label}</dt>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/** Money given to "any child", not yet allocated to one. */
export function GeneralFundCard({ totals }: { totals: { currency: string; total: number }[] }) {
  // Every currency is shown as one USD figure.
  const amounts = [formatMoney(totals.reduce((sum, t) => sum + usdCentsOf(t.total, t.currency), 0), "USD")];
  return (
    <Panel title="General sponsorship fund">
      <div className="flex items-center gap-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 sm:size-14 text-brand-700">
          <Coins className="size-6 sm:size-7" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0">
          {amounts.map((a) => <p key={a} className="text-metric font-extrabold text-ink-900 tabular-nums">{a}</p>)}
        </div>
      </div>
    </Panel>
  );
}

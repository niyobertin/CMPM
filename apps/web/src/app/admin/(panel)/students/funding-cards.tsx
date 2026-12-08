import { Coins } from "lucide-react";
import { formatMoney } from "@cmp/shared/donations/config";
import { Panel } from "@/components/admin/panel";
import { FundingBar } from "./funding-bar";

type FundingOverviewProps = { receivedRwf: number; goalRwf: number };

/** Total received against the total goal for every child. */
export function FundingOverview({ receivedRwf, goalRwf }: FundingOverviewProps) {
  const figures = [
    { label: "received", value: receivedRwf },
    { label: "target", value: goalRwf },
    { label: "remaining", value: Math.max(0, goalRwf - receivedRwf) },
  ];
  return (
    <Panel title="Funding overview">
      <FundingBar received={receivedRwf} goal={goalRwf} size="lg" />
      <dl className="mt-4 grid grid-cols-3 divide-x divide-ink-200">
        {figures.map((f) => (
          <div key={f.label} className="px-2 first:pl-2 sm:px-6 sm:first:pl-2">
            <dd className="font-bold text-ink-900 tabular-nums">{formatMoney(f.value, "RWF")}</dd>
            <dt className="text-body text-ink-500">{f.label}</dt>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/** Money given to "any child", not yet allocated to one. */
export function GeneralFundCard({ totals }: { totals: { currency: string; total: number }[] }) {
  const amounts = totals.length > 0 ? totals.map((t) => formatMoney(t.total, t.currency)) : [formatMoney(0, "RWF")];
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

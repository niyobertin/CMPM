import { formatMoney } from "@cmp/shared/donations/config";
import type { PublicStudent } from "@/content/students";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";

type Props = { student: { goalMinor: number; funding: Pick<PublicStudent["funding"], "received" | "status"> }; t: Dictionary["child"]; intlLocale: string };

/** Progress bar with received / goal / still needed (RWF). */
export function FundingProgress({ student, t, intlLocale }: Props) {
  const { goalMinor: goal, funding } = student;
  const percent = goal > 0 ? Math.min(100, Math.round((funding.received / goal) * 100)) : 0;
  const money = (amount: number) => formatMoney(amount, "RWF", intlLocale);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm font-semibold">
        <span className={cn("rounded-full px-3 py-1", funding.status === "funded" ? "bg-success/10 text-success" : "bg-accent-500/10 text-accent-700")}>{t.statuses[funding.status]}</span>
        <span className="tabular-nums">{percent}%</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand-600 transition-[width] duration-700" style={{ width: `${percent}%` }} />
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[[t.received, funding.received], [t.goal, goal], [t.remaining, Math.max(goal - funding.received, 0)]].map(([label, amount]) => (
          <div key={label as string} className="min-w-0 rounded-xl bg-sand-50 px-1 py-3 sm:p-3">
            <dt className="text-xs text-ink-500">{label}</dt>
            <dd className="text-sm font-bold tabular-nums sm:text-base">{money(amount as number)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

import { formatMoney } from "@cmp/shared/donations/config";
import { Panel } from "@/components/admin/panel";
import type { CampaignFacts } from "./campaign-facts";

/** Money raised against the goal, with the bar and what is still needed. */
export function GoalPanel({ facts }: { facts: CampaignFacts }) {
  const money = (minor: number, currency: string = facts.currency) => formatMoney(minor, currency);
  const left = facts.goalMinor ? Math.max(0, facts.goalMinor - facts.raisedMinor) : null;
  return (
    <Panel title="Progress" description="Confirmed gifts only, test payments left out.">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-metric font-extrabold text-ink-900 tabular-nums">{money(facts.raisedMinor)}</span>
        {facts.goalMinor ? <span className="text-body text-ink-500">raised of {money(facts.goalMinor)}</span> : <span className="text-body text-ink-500">raised (no goal set)</span>}
      </p>
      {facts.percent !== null && (
        <>
          <div role="progressbar" aria-valuenow={Math.min(100, facts.percent)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress toward the goal" className="mt-4 h-3 overflow-hidden rounded-full bg-ink-100">
            <div className="h-full rounded-full bg-accent-500" style={{ width: `${Math.min(100, facts.percent)}%` }} />
          </div>
          <p className="mt-2 flex flex-wrap justify-between gap-2 text-body">
            <span className="font-semibold tabular-nums">{facts.percent}% of the goal</span>
            <span className="text-ink-600">{left ? `${money(left)} still needed` : "Goal reached"}</span>
          </p>
        </>
      )}
      {facts.otherCurrencies.length > 0 && (
        <p className="mt-3 text-caption text-ink-500">
          Also given in other currencies (not counted toward the goal): {facts.otherCurrencies.map((row) => `${money(row.totalMinor, row.currency)} (${row.count})`).join(", ")}
        </p>
      )}
    </Panel>
  );
}

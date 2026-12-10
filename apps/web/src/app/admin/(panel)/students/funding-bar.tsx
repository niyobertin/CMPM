import { cn } from "@/lib/cn";

type FundingBarProps = { received: number; goal: number; size?: "sm" | "lg" };

export function fundingPercent(received: number, goal: number) {
  return goal > 0 ? Math.min(100, Math.round((received / goal) * 100)) : 0;
}

/** Green progress bar with the percentage written inside the filled part. */
export function FundingBar({ received, goal, size = "sm" }: FundingBarProps) {
  const percent = fundingPercent(received, goal);
  return (
    <div
      role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Funding progress"
      className={cn("overflow-hidden rounded-full bg-ink-100", size === "lg" ? "h-7" : "h-5")}
    >
      <div
        className={cn("grid h-full min-w-10 place-items-center rounded-full font-bold tabular-nums", percent > 0 ? "bg-brand-700 text-white" : "text-ink-500", size === "lg" ? "text-body" : "text-caption")}
        style={{ width: `${percent}%` }}
      >
        {percent}%
      </div>
    </div>
  );
}

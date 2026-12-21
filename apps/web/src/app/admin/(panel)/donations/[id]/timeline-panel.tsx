import { Check, Circle, X } from "lucide-react";
import { Panel } from "@/components/admin/panel";
import type { DonationDetail } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import { longDate } from "../../giving-labels";

const titles: Record<string, string> = { succeeded: "Payment confirmed", failed: "Payment failed", cancelled: "Payment cancelled", reversed: "Payment reversed", pending: "Payment pending" };
const sources: Record<string, string> = { provider: "the payment provider", callback: "the payment provider", donor: "the donor", system: "the system", staff: "staff" };

type Step = { id: string; title: string; detail: string; at: string; status: string };

/** Newest first, ending with the submission itself. "Who" is a named staff member when a person did it. */
function steps(d: DonationDetail): Step[] {
  const changes: Step[] = d.events.map((event) => {
    const actor = event.userName ?? sources[event.source] ?? event.source;
    if (event.status === "pending") return { id: String(event.id), title: "Donation submitted", detail: "Donation form completed by the donor", at: event.createdAt, status: "submitted" };
    return { id: String(event.id), title: titles[event.status] ?? event.status, detail: [`By ${actor}`, event.note].filter(Boolean).join(" · "), at: event.createdAt, status: event.status };
  }).reverse();
  // Older gifts have no "pending" entry: the record's creation time stands in for the submission.
  const hasSubmission = changes.some((step) => step.status === "submitted");
  return hasSubmission ? changes : [...changes, { id: "submitted", title: "Donation submitted", detail: "Donation form completed by the donor", at: d.createdAt, status: "submitted" }];
}

const looks: Record<string, string> = { succeeded: "bg-success/10", failed: "bg-danger/10", reversed: "bg-danger/10", cancelled: "bg-ink-100", pending: "bg-accent-500/10", submitted: "bg-ink-50" };

/** Everything that happened to this payment, from the recorded history. */
export function TimelinePanel({ donation }: { donation: DonationDetail }) {
  return (
    <Panel title="Transaction timeline" className="p-4 sm:p-4">
      <ol>
        {steps(donation).map((step, index, all) => (
          <li key={step.id} className="relative flex gap-3 pb-3 last:pb-0">
            {index < all.length - 1 && <span className="absolute top-6 bottom-0 left-2.5 w-px bg-ink-200" aria-hidden />}
            <span className={cn("z-10 mt-2 grid size-5 shrink-0 place-items-center rounded-full border-2 bg-white", step.status === "succeeded" ? "border-success text-success" : step.status === "failed" || step.status === "reversed" ? "border-danger text-danger" : "border-ink-300 text-ink-400")} aria-hidden>
              {step.status === "succeeded" ? <Check className="size-3" /> : step.status === "failed" || step.status === "reversed" ? <X className="size-3" /> : <Circle className="size-2" />}
            </span>
            <div className={cn("flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg px-3 py-2 text-caption sm:text-body", looks[step.status] ?? "bg-ink-50")}>
              <div className="min-w-0">
                <p className="font-semibold text-ink-900">{step.title}</p>
                <p className="text-ink-600">{step.detail}</p>
              </div>
              <time dateTime={step.at} className="shrink-0 text-ink-600">{longDate(step.at)}</time>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

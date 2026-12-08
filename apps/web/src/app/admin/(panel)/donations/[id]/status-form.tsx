"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass, labelClass } from "@/components/admin/controls";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";

const choices: Record<string, { value: string; label: string }[]> = {
  pending: [
    { value: "succeeded", label: "Received (confirmed on the statement)" },
    { value: "failed", label: "Failed" },
    { value: "cancelled", label: "Cancelled by the donor" },
  ],
  failed: [{ value: "succeeded", label: "Actually received" }],
  succeeded: [{ value: "reversed", label: "Refunded / reversed" }],
};

type Props = { status: string; action: (state: ActionState, form: FormData) => Promise<ActionState> };

/** Manual status change with a required note (kept in the history and audit log). */
export function DonationStatusForm({ status, action }: Props) {
  const [state, formAction] = useActionState(action, {});
  const options = choices[status] ?? [];
  if (options.length === 0) return <p className="text-sm text-ink-500">No further changes are possible for a {status} donation.</p>;
  return (
    <form action={formAction} className="space-y-3">
      <FormMessage state={state} />
      <div>
        <label htmlFor="status" className={labelClass}>New status</label>
        <select id="status" name="status" className={inputClass}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      </div>
      <div>
        <label htmlFor="providerReference" className={labelClass}>Provider reference (optional)</label>
        <input id="providerReference" name="providerReference" placeholder="e.g. PayPal transaction ID" className={inputClass} />
      </div>
      <div>
        <label htmlFor="note" className={labelClass}>Note</label>
        <textarea id="note" name="note" rows={2} required placeholder="Why, and where you checked it" className={inputClass} />
        {state.errors?.note && <p className="mt-1 text-xs font-semibold text-danger">{state.errors.note}</p>}
      </div>
      <SubmitButton pendingLabel="Saving…">Save status</SubmitButton>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass, labelClass } from "@/components/admin/controls";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

const next: Record<string, { value: string; label: string }[]> = {
  offered: [{ value: "approved", label: "Approve (we accept it)" }, { value: "declined", label: "Decline" }],
  approved: [{ value: "received", label: "Received at the office" }, { value: "declined", label: "Decline" }],
  received: [{ value: "closed", label: "Close (all handled)" }],
};

export function GiftStatusForm({ status, quantity, action }: { status: string; quantity: number; action: Action }) {
  const [state, formAction] = useActionState(action, {});
  const options = next[status] ?? [];
  if (options.length === 0) return <p className="text-sm text-ink-500">This gift is {status}.</p>;
  return (
    <form action={formAction} className="space-y-3">
      <FormMessage state={state} />
      <select name="status" aria-label="New status" className={inputClass}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      {status === "approved" && (
        <div>
          <label htmlFor="receivedQuantity" className={labelClass}>Quantity received</label>
          <input id="receivedQuantity" name="receivedQuantity" type="number" min={1} defaultValue={quantity} className={inputClass} />
        </div>
      )}
      <input name="note" placeholder="Note (optional)" aria-label="Note" className={inputClass} />
      <SubmitButton>Save</SubmitButton>
    </form>
  );
}

export function DistributionForm({ remaining, unit, action }: { remaining: number; unit: string; action: Action }) {
  const [state, formAction] = useActionState(action, {});
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <div>
        <label htmlFor="quantity" className={labelClass}>Quantity ({unit}, max {remaining})</label>
        <input id="quantity" name="quantity" type="number" min={1} max={remaining} required className={inputClass} />
      </div>
      <div>
        <label htmlFor="distributedOn" className={labelClass}>Date</label>
        <input id="distributedOn" name="distributedOn" type="date" defaultValue={today} required className={inputClass} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="recipient" className={labelClass}>Given to</label>
        <input id="recipient" name="recipient" required placeholder="Family, school or programme" className={inputClass} />
      </div>
      <input name="note" placeholder="Note (optional)" aria-label="Note" className={`${inputClass} sm:col-span-2`} />
      <div><SubmitButton>Record distribution</SubmitButton></div>
    </form>
  );
}

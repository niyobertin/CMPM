"use client";

import { ArrowRight, PackageCheck } from "lucide-react";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

const next: Record<string, { value: string; label: string }[]> = {
  offered: [{ value: "approved", label: "Approve (we accept it)" }, { value: "declined", label: "Decline" }],
  approved: [{ value: "received", label: "Received at the office" }, { value: "declined", label: "Decline" }],
  received: [{ value: "closed", label: "Close (all handled)" }],
};

export function GiftStatusForm({ status, quantity, action }: { status: string; quantity: number; action: Action }) {
  const options = next[status] ?? [];
  if (options.length === 0) return <p className="text-body text-ink-500">This gift is {status}.</p>;
  return (
    <ModalButton label={<>Next step <ArrowRight className="size-4" aria-hidden /></>} title="Move the gift forward">
      {(close) => (
        <ModalForm action={action} submitLabel="Save" onDone={close}
          rules={status === "approved" ? { receivedQuantity: (value, form) => (form.get("status") === "received" ? rules.number(1, 1_000_000, "Enter how many were received.")(value, form) : null) } : {}}>
          {(errors) => (
            <>
              <FormField name="status" label="New status"><Select id="status" name="status" options={options} defaultValue={options[0].value} /></FormField>
              {status === "approved" && (
                <FormField name="receivedQuantity" label="Quantity received" error={errors.receivedQuantity}>
                  <input {...fieldAria("receivedQuantity", errors.receivedQuantity)} inputMode="numeric" defaultValue={quantity} className={inputClass} />
                </FormField>
              )}
              <FormField name="note" label="Note"><input id="note" name="note" className={inputClass} /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

export function DistributionForm({ remaining, unit, action }: { remaining: number; unit: string; action: Action }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ModalButton label={<><PackageCheck className="size-4" aria-hidden /> Record distribution</>} title="Record a distribution" description={`${remaining} ${unit} left to distribute.`}>
      {(close) => (
        <ModalForm action={action} submitLabel="Record" onDone={close}
          rules={{ quantity: rules.number(1, remaining, remaining === 1 ? `Only 1 ${unit} is left to give out.` : `Enter a number from 1 to ${remaining}: only ${remaining} ${unit} are left to give out.`), recipient: rules.minLength(2, "Who received it?"), distributedOn: rules.required("Choose the date.") }}>
          {(errors) => (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField name="quantity" label={`Quantity (${unit})`} required error={errors.quantity}><input {...fieldAria("quantity", errors.quantity)} inputMode="numeric" className={inputClass} /></FormField>
              <FormField name="distributedOn" label="Date" required error={errors.distributedOn}><input {...fieldAria("distributedOn", errors.distributedOn)} type="date" defaultValue={today} className={inputClass} /></FormField>
              <FormField name="recipient" label="Given to" required error={errors.recipient} className="sm:col-span-2"><input {...fieldAria("recipient", errors.recipient)} placeholder="Family, school or programme" className={inputClass} /></FormField>
              <FormField name="note" label="Note" className="sm:col-span-2"><input id="note" name="note" className={inputClass} /></FormField>
            </div>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

"use client";

import { RefreshCw } from "lucide-react";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";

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

/** Manual status change in a modal, with a required note for the audit trail. */
export function DonationStatusForm({ status, action }: Props) {
  const options = choices[status] ?? [];
  if (options.length === 0) return <p className="text-body text-ink-500">No further changes are possible for a {status} donation.</p>;
  return (
    <ModalButton label={<><RefreshCw className="size-4" aria-hidden /> Change status</>} title="Change donation status" description="Paid/failed payments normally confirm automatically by webhook. Received / Failed here are reconciliation fallbacks; other options cover refunds or anything the provider could not report.">
      {(close) => (
        <ModalForm action={action} submitLabel="Save status" onDone={close} rules={{ note: rules.minLength(3, "Explain the change (for the audit trail).") }}>
          {(errors) => (
            <>
              <FormField name="status" label="New status"><Select id="status" name="status" options={options} defaultValue={options[0].value} /></FormField>
              <FormField name="providerReference" label="Provider reference" help="e.g. the Stripe payment ID (pi_…)"><input id="providerReference" name="providerReference" className={inputClass} /></FormField>
              <FormField name="note" label="Note" required error={errors.note}><textarea {...fieldAria("note", errors.note)} rows={3} placeholder="Why, and where you checked it" className={inputClass} /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

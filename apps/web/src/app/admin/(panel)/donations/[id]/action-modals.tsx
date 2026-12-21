"use client";

import type { ActionState } from "@/app/admin/action-state";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

const choices: Record<string, { value: string; label: string }[]> = {
  pending: [
    { value: "succeeded", label: "Received (confirmed on the statement)" },
    { value: "failed", label: "Failed" },
    { value: "cancelled", label: "Cancelled by the donor" },
  ],
  failed: [{ value: "succeeded", label: "Actually received" }],
  succeeded: [{ value: "reversed", label: "Refunded / reversed" }],
};

/** Whether a manual status change is possible for this status at all. */
export const canChangeStatus = (status: string) => (choices[status] ?? []).length > 0;

const noteRule = { note: rules.minLength(3, "Explain the change (for the audit trail).") };

type RefundProps = { open: boolean; onClose: () => void; amount: string; reference: string; action: Action };

/** Confirmation for a Stripe refund: says exactly what will happen, and needs a written reason. */
export function RefundModal({ open, onClose, amount, reference, action }: RefundProps) {
  return (
    <Modal open={open} onClose={onClose} title="Issue refund" description={`This refunds ${amount} to the donor's card through Stripe and marks ${reference} as reversed. It cannot be undone.`}>
      <ModalForm action={action} submitLabel={`Refund ${amount}`} onDone={onClose} rules={noteRule}>
        {(errors) => (
          <FormField name="note" label="Reason" required error={errors.note}>
            <textarea {...fieldAria("note", errors.note)} rows={3} placeholder="Why this payment is refunded (kept in the history and audit log)" className={inputClass} />
          </FormField>
        )}
      </ModalForm>
    </Modal>
  );
}

type StatusProps = { open: boolean; onClose: () => void; status: string; action: Action };

/** Manual status change with a required note. Card and mobile money gifts normally confirm by themselves. */
export function StatusModal({ open, onClose, status, action }: StatusProps) {
  const options = choices[status] ?? [];
  if (options.length === 0) return null;
  return (
    <Modal open={open} onClose={onClose} title="Change donation status" description="Paid and failed payments normally confirm automatically. Use this for a confirmation or failure the provider could not report, or to record a refund made outside this page.">
      <ModalForm action={action} submitLabel="Save status" onDone={onClose} rules={noteRule}>
        {(errors) => (
          <>
            <FormField name="status" label="New status"><Select id="status" name="status" options={options} defaultValue={options[0].value} /></FormField>
            <FormField name="providerReference" label="Provider reference" help="e.g. the Stripe payment ID (pi_…)"><input id="providerReference" name="providerReference" className={inputClass} /></FormField>
            <FormField name="note" label="Note" required error={errors.note}><textarea {...fieldAria("note", errors.note)} rows={3} placeholder="Why, and where you checked it" className={inputClass} /></FormField>
          </>
        )}
      </ModalForm>
    </Modal>
  );
}

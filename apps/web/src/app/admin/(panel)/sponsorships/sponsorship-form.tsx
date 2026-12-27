"use client";

import { DEFAULT_MONTHLY_USD } from "@cmp/shared/sponsorship";
import { Pencil, Plus } from "lucide-react";
import type { ActionState } from "@/app/admin/action-state";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { inputClass } from "@/components/admin/controls";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import type { SponsorshipRow } from "@/lib/api-types";
import { createSponsorshipAction, updateSponsorshipAction } from "./actions";

export type SponsorChoice = { id: string; name: string; email: string | null; accountType: string };
export type ChildChoice = { id: string; fullName: string; code: string };

const currencyOptions = [
  { value: "USD", label: "USD ($)" },
  { value: "RWF", label: "RWF" },
];
const frequencyOptions = [
  { value: "monthly", label: "Monthly" },
  { value: "once", label: "One-time" },
];
const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "archived", label: "Archived" },
];

const agreementRules = {
  amount: rules.number(1, 1_000_000_000, "Enter an amount greater than zero."),
};

function majorAmount(amountMinor: number, currency: string): number {
  return currency === "RWF" ? amountMinor : amountMinor / 100;
}

function day(value: string | null): string {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

function Fields({ row, errors }: { row?: SponsorshipRow; errors: Record<string, string> }) {
  const currency = row?.currency ?? "USD";
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="amount" label="Amount" required error={errors.amount}>
          <input {...fieldAria("amount", errors.amount)} inputMode="decimal" defaultValue={row ? majorAmount(row.amountMinor, currency) : String(DEFAULT_MONTHLY_USD)} className={inputClass} />
        </FormField>
        <FormField name="currency" label="Currency">
          <Select id="currency" name="currency" options={currencyOptions} defaultValue={currency} />
        </FormField>
        <FormField name="frequency" label="Frequency">
          <Select id="frequency" name="frequency" options={frequencyOptions} defaultValue={row?.frequency ?? "monthly"} />
        </FormField>
        <FormField name="status" label="Status">
          <Select id="status" name="status" options={statusOptions} defaultValue={row?.status ?? "active"} />
        </FormField>
        <FormField name="startedAt" label="Start date" help="Used for active agreements.">
          <input id="startedAt" name="startedAt" type="date" defaultValue={day(row?.startedAt ?? null)} className={inputClass} />
        </FormField>
        <FormField name="nextPaymentAt" label="Next payment date" help="Leave empty for a one-time agreement.">
          <input id="nextPaymentAt" name="nextPaymentAt" type="date" defaultValue={day(row?.nextPaymentAt ?? null)} className={inputClass} />
        </FormField>
      </div>
      <FormField name="notes" label="Internal notes (optional)">
        <textarea id="notes" name="notes" rows={3} defaultValue={row?.notes ?? ""} className={inputClass} />
      </FormField>
    </>
  );
}

export function AddSponsorshipButton({ sponsors, childOptions }: { sponsors: SponsorChoice[]; childOptions: ChildChoice[] }) {
  return (
    <ModalButton label={<><Plus className="size-4" aria-hidden /> Add sponsorship</>} title="Add sponsorship" description="Create an agreement between a sponsor and a child." size="lg">
      {(close) => (
        <ModalForm action={createSponsorshipAction} rules={agreementRules} submitLabel="Create sponsorship" onDone={close}>
          {(errors) => (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField name="sponsorId" label="Sponsor" required error={errors.sponsorId}>
                  <Select id="sponsorId" name="sponsorId" options={sponsors.map((s) => ({ value: s.id, label: `${s.name}${s.email ? ` · ${s.email}` : ""}` }))} placeholder="Choose a sponsor…" />
                </FormField>
                <FormField name="studentId" label="Child" required error={errors.studentId}>
                  <Select id="studentId" name="studentId" options={childOptions.map((c) => ({ value: c.id, label: `${c.fullName} (${c.code})` }))} placeholder="Choose a child…" />
                </FormField>
              </div>
              <Fields errors={errors} />
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

export function EditSponsorshipButton({ row }: { row: SponsorshipRow }) {
  const action = updateSponsorshipAction.bind(null, row.id) as (state: ActionState, form: FormData) => Promise<ActionState>;
  return (
    <ModalButton label={<><Pencil className="size-3.5" aria-hidden /> Edit</>} ariaLabel={`Edit sponsorship ${row.reference}`} title={`Edit ${row.reference}`} description={`${row.child.fullName} · ${row.sponsor.name}`} variant="ghost" className="h-8 px-2 text-caption">
      {(close) => (
        <ModalForm action={action} rules={agreementRules} submitLabel="Save changes" onDone={close}>
          {(errors) => <Fields row={row} errors={errors} />}
        </ModalForm>
      )}
    </ModalButton>
  );
}

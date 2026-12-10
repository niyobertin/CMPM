"use client";

import { Plus } from "lucide-react";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import { createSettlementAction } from "./actions";

const settlementRules = {
  bankReference: rules.minLength(2, "Enter the bank statement reference."),
  settledOn: rules.required("Choose the settlement date."),
  gross: rules.number(0, 1e12, "Enter the gross amount."),
  fees: rules.number(0, 1e12, "Numbers only.", true),
  net: (value: string, form: FormData) => {
    const net = Number(value);
    if (value === "" || !Number.isFinite(net)) return "Enter the net amount received.";
    const expected = Number(form.get("gross") || 0) - Number(form.get("fees") || 0);
    return Math.abs(expected - net) > 0.01 ? `Gross − fees = ${expected.toLocaleString("en")}. Check the amounts.` : null;
  },
  file: (_value: string, form: FormData) => {
    const file = form.get("file");
    return file instanceof File && file.size > 0 && !/\.csv$/i.test(file.name) ? "Upload the statement as a .csv file." : null;
  },
};

export function NewSettlementButton() {
  return (
    <ModalButton label={<><Plus className="size-4" aria-hidden /> Record settlement</>} title="Record a provider settlement" description="Enter the payout as it appears on the bank statement, and attach the provider's transaction list to match each gift." size="lg">
      {(close) => (
        <ModalForm action={createSettlementAction} rules={settlementRules} submitLabel="Save and match" onDone={close}>
          {(errors) => (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField name="provider" label="Provider"><Select id="provider" name="provider" defaultValue="mtn_momo" options={[{ value: "mtn_momo", label: "MTN MoMo" }, { value: "airtel_money", label: "Airtel Money" }, { value: "stripe", label: "Stripe (card)" }]} /></FormField>
              <FormField name="currency" label="Currency"><Select id="currency" name="currency" defaultValue="RWF" options={[{ value: "RWF", label: "RWF" }, { value: "USD", label: "USD" }]} /></FormField>
              <FormField name="bankReference" label="Bank statement reference" required error={errors.bankReference}><input {...fieldAria("bankReference", errors.bankReference)} className={inputClass} /></FormField>
              <FormField name="settledOn" label="Date received" required error={errors.settledOn}><input {...fieldAria("settledOn", errors.settledOn)} type="date" className={inputClass} /></FormField>
              <FormField name="gross" label="Gross collected" required error={errors.gross}><input {...fieldAria("gross", errors.gross)} inputMode="decimal" className={inputClass} /></FormField>
              <FormField name="fees" label="Provider fees" error={errors.fees}><input {...fieldAria("fees", errors.fees)} inputMode="decimal" defaultValue="0" className={inputClass} /></FormField>
              <FormField name="net" label="Net received in the bank" required error={errors.net}><input {...fieldAria("net", errors.net)} inputMode="decimal" className={inputClass} /></FormField>
              <FormField name="file" label="Provider transaction list (CSV)" help="Columns: reference, amount, fee. References can be the provider's transaction ID or our CMP reference." error={errors.file}>
                <input {...fieldAria("file", errors.file)} type="file" accept=".csv,text/csv" className="block text-sm" />
              </FormField>
              <FormField name="note" label="Note" className="sm:col-span-2"><input id="note" name="note" className={inputClass} /></FormField>
            </div>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

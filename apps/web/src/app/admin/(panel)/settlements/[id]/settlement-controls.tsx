"use client";

import { Link2, Pencil } from "lucide-react";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { linkItemAction, updateSettlementAction } from "../actions";
import { SettlementFields, settlementRules, type SettlementDefaults } from "../new-settlement";

/** "Correct details": the settlement form, filled in, with an optional new statement file. */
export function EditSettlementButton({ id, defaults }: { id: string; defaults: SettlementDefaults }) {
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Correct details</>} title="Correct this settlement" description="Fix the amounts or reference, or attach a corrected transaction list." size="lg" variant="outline">
      {(close) => (
        <ModalForm action={updateSettlementAction.bind(null, id)} rules={settlementRules} submitLabel="Save changes" onDone={close}>
          {(errors) => <SettlementFields errors={errors} defaults={defaults} replacing />}
        </ModalForm>
      )}
    </ModalButton>
  );
}

type LinkProps = { id: string; itemId: string; lineReference: string; current?: string };

/** Links one statement line to a gift by its reference (CMP reference or provider transaction ID). */
export function LinkLineButton({ id, itemId, lineReference, current }: LinkProps) {
  return (
    <ModalButton label={<><Link2 className="size-3.5" aria-hidden /> {current ? "Change" : "Link to a gift"}</>} title="Link this line to a gift" description={`Statement line ${lineReference}. Enter the gift's CMP reference (e.g. CMP-261208-6F473) or the provider's transaction ID.`} variant="ghost">
      {(close) => (
        <ModalForm action={linkItemAction.bind(null, id, itemId)} rules={{ donationReference: rules.minLength(3, "Enter the gift's reference.") }} submitLabel="Link" onDone={close}>
          {(errors) => (
            <FormField name="donationReference" label="Gift reference" required error={errors.donationReference} help="Find it in Donations; the gift must be in the same currency and not on another statement.">
              <input {...fieldAria("donationReference", errors.donationReference)} defaultValue={current} autoComplete="off" className={inputClass + " font-mono"} />
            </FormField>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

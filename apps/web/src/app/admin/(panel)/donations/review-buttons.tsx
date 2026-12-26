"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { inputClass } from "@/components/admin/controls";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { buttonStyles } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { reviewDonationAction } from "./actions";

type Props = { id: string; reference: string; amount: string; sponsor: string };

const reasonRules = { reason: rules.all(rules.required("Give a reason."), rules.minLength(3, "At least 3 characters.")) };

/** Approve and Reject for a pending payment; each asks for confirmation, rejecting also for a reason. */
export function ReviewButtons({ id, reference, amount, sponsor }: Props) {
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const close = () => setDecision(null);
  return (
    <span className="inline-flex gap-2">
      <button type="button" onClick={() => setDecision("approve")} className={buttonStyles({ size: "sm" })}><Check className="size-4" aria-hidden /> Approve</button>
      <button type="button" onClick={() => setDecision("reject")} className={buttonStyles({ variant: "outline", size: "sm", className: "text-danger" })}><X className="size-4" aria-hidden /> Reject</button>
      <Modal open={decision !== null} onClose={close} title={decision === "reject" ? "Reject this payment?" : "Approve this payment?"} size="sm">
        {decision && (
          <ModalForm key={decision} action={reviewDonationAction.bind(null, id, decision)} rules={decision === "reject" ? reasonRules : {}} submitLabel={decision === "reject" ? "Reject payment" : "Approve payment"} onDone={close}>
            {(errors) => (
              <div className="space-y-3 text-left text-body whitespace-normal">
                <p>{amount} from {sponsor} ({reference}).</p>
                {decision === "approve" ? <p>Approve only after you have confirmed that the money arrived. It is then counted as received and cannot be undone here.</p> : (
                  <FormField name="reason" label="Reason (the sponsor will see it)" required error={errors.reason}>
                    <textarea {...fieldAria("reason", errors.reason)} rows={3} maxLength={500} className={inputClass} />
                  </FormField>
                )}
              </div>
            )}
          </ModalForm>
        )}
      </Modal>
    </span>
  );
}

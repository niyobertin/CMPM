"use client";

import { Reply } from "lucide-react";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { replyToMessageAction } from "./actions";

type Props = { id: string; name: string; email: string; subject: string };

/** "Reply" opens a composer; sending emails the answer to the original sender from the dashboard. */
export function ReplyButton({ id, name, email, subject }: Props) {
  return (
    <ModalButton label={<><Reply className="size-4" aria-hidden /> Reply</>} title={`Reply to ${name}`} description={`Sent by email to ${email}. Replies to it come back to your own address.`} variant="outline" size="lg">
      {(close) => (
        <ModalForm action={replyToMessageAction.bind(null, id)} submitLabel="Send reply" onDone={close} rules={{ subject: rules.minLength(3, "Write a subject."), body: rules.minLength(5, "Write your answer.") }}>
          {(errors) => (
            <>
              <FormField name="subject" label="Subject" required error={errors.subject}>
                <input {...fieldAria("subject", errors.subject)} id="subject" name="subject" defaultValue={`Re: ${subject} (CMP International)`} className={inputClass} />
              </FormField>
              <FormField name="body" label="Your answer" required error={errors.body}>
                <textarea {...fieldAria("body", errors.body)} id="body" name="body" rows={8} placeholder={`Dear ${name},`} className={inputClass} />
              </FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

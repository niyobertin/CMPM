"use client";

import { Mail } from "lucide-react";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import { sendNewsletterAction } from "./actions";

const languages = [
  { value: "all", label: "All subscribers" },
  { value: "en", label: "English subscribers" },
  { value: "fr", label: "French subscribers" },
  { value: "sw", label: "Swahili subscribers" },
  { value: "rw", label: "Kinyarwanda subscribers" },
];

/** Compose and send a newsletter; tick "test" to send it only to yourself first. */
export function NewsletterButton({ disabled }: { disabled: boolean }) {
  return (
    <ModalButton label={<><Mail className="size-4" aria-hidden /> New newsletter</>} title="Send a newsletter" description="Every email includes a one-click unsubscribe link." size="lg">
      {(close) =>
        disabled ? <p className="text-sm text-ink-600">Email is not configured yet. Set SMTP_URL on the API server (see docs/operations.md).</p> : (
          <ModalForm action={sendNewsletterAction} submitLabel="Send" onDone={close}
            rules={{ subject: rules.minLength(3, "Write a subject line."), body: rules.minLength(10, "Write the newsletter (at least a sentence).") }}>
            {(errors) => (
              <>
                <FormField name="subject" label="Subject" required error={errors.subject}><input {...fieldAria("subject", errors.subject)} className={inputClass} /></FormField>
                <FormField name="locale" label="Send to"><Select id="locale" name="locale" defaultValue="all" options={languages} /></FormField>
                <FormField name="body" label="Message" required error={errors.body} help="Leave a blank line between paragraphs. Web addresses become links.">
                  <textarea {...fieldAria("body", errors.body)} rows={10} className={inputClass} />
                </FormField>
                <label className="flex items-center gap-3 rounded-xl bg-ink-50 p-3 text-sm">
                  <input type="checkbox" name="test" value="1" defaultChecked className="size-4 accent-brand-600" />
                  <span><strong>Send a test to me only</strong> (untick to send to subscribers)</span>
                </label>
              </>
            )}
          </ModalForm>
        )
      }
    </ModalButton>
  );
}

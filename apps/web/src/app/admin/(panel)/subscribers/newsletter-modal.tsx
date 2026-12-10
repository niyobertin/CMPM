"use client";

import { Mail } from "lucide-react";
import { useState } from "react";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import { RichTextEditor } from "@/components/admin/entry-form/rich-text-editor";
import { sendNewsletterAction } from "./actions";

const languages = [
  { value: "all", label: "All subscribers" },
  { value: "en", label: "English subscribers" },
  { value: "fr", label: "French subscribers" },
  { value: "sw", label: "Swahili subscribers" },
  { value: "rw", label: "Kinyarwanda subscribers" },
];

/** Active subscribers per language, plus "all". */
export type AudienceCounts = Record<string, number>;

/** Compose and send a newsletter; "test" (ticked by default) sends it only to you first. */
export function NewsletterButton({ disabled, counts }: { disabled: boolean; counts: AudienceCounts }) {
  return (
    <ModalButton label={<><Mail className="size-4" aria-hidden /> New newsletter</>} title="Send a newsletter" description="Every email includes a one-click unsubscribe link." size="lg">
      {(close) =>
        disabled ? <p className="text-body text-ink-600">Email is not configured yet. Set SMTP_HOST (or SMTP_URL) on the API server (see docs/operations.md).</p> : <NewsletterForm counts={counts} onDone={close} />
      }
    </ModalButton>
  );
}

function NewsletterForm({ counts, onDone }: { counts: AudienceCounts; onDone: () => void }) {
  const [locale, setLocale] = useState("all");
  const [test, setTest] = useState(true);
  const count = counts[locale] ?? 0;
  const who = languages.find((l) => l.value === locale)?.label ?? "Subscribers";
  const audience = locale === "all" ? (count === 1 ? "subscriber" : "subscribers") : count === 1 ? who.replace("subscribers", "subscriber") : who;
  const submitLabel = test ? "Send a test to me" : `Send to ${count} ${audience}`;
  const formRules = {
    subject: rules.minLength(3, "Write a subject line."),
    body: (value: string) => (value.replace(/<[^>]+>/g, "").trim().length >= 10 ? null : "Write the newsletter (at least a sentence)."),
    locale: (value: string, form: FormData) => (form.get("test") || (counts[value] ?? 0) > 0 ? null : "Nobody is subscribed in this language yet."),
  };
  return (
    <ModalForm action={sendNewsletterAction} submitLabel={submitLabel} onDone={onDone} rules={formRules}>
      {(errors) => (
        <>
          <FormField name="subject" label="Subject" required error={errors.subject}><input {...fieldAria("subject", errors.subject)} className={inputClass} /></FormField>
          <FormField name="locale" label="Send to" error={errors.locale} help={`${count} active ${count === 1 ? "subscriber" : "subscribers"}.`}>
            <Select id="locale" name="locale" value={locale} onChange={setLocale} options={languages.map((l) => ({ ...l, label: `${l.label} (${counts[l.value] ?? 0})` }))} />
          </FormField>
          <div>
            <p className="mb-1 text-body font-semibold text-ink-800">Message <span className="text-danger">*</span></p>
            <RichTextEditor id="body" name="body" defaultValue="" lang="en" label="Message" invalid={Boolean(errors.body)} describedBy={errors.body ? "body-error" : undefined} />
            {errors.body && <p id="body-error" role="alert" className="mt-1 text-caption font-semibold text-danger">{errors.body}</p>}
            <p className="mt-1 text-caption text-ink-500">Use the toolbar for headings, bold, lists and links. Each subscriber gets a clean, mobile-friendly email.</p>
          </div>
          <label className="flex items-center gap-3 rounded-xl bg-ink-50 p-3 text-body">
            <input type="checkbox" name="test" value="1" checked={test} onChange={(e) => setTest(e.target.checked)} className="size-4 accent-brand-600" />
            <span><strong>Send a test to me only</strong> (untick to send to subscribers)</span>
          </label>
          {!test && <p className="rounded-xl bg-accent-500/10 p-3 text-body text-accent-700">This sends a real email to {count} {count === 1 ? "person" : "people"}. It can’t be undone.</p>}
        </>
      )}
    </ModalForm>
  );
}

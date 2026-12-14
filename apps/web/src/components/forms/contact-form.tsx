"use client";

import { CheckCircle2, Send } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { startTransition, useActionState, type FormEvent } from "react";
import { sendContactMessage, type ContactState } from "@/app/[region]/[lang]/(site)/contact/actions";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { cn } from "@/lib/cn";
import { spacing } from "@/lib/spacing";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Field, inputStyles } from "./field";
import { FieldError } from "./field-error";
import { FormExtras } from "./form-extras";
import { rules, useInlineValidation } from "./inline-validation";

const initialState: ContactState = { status: "idle" };

export function ContactForm({ t }: { t: Dictionary["forms"] }) {
  const [state, formAction, isPending] = useActionState(sendContactMessage, initialState);
  const { errors, formProps, validateAll } = useInlineValidation({
    name: rules.minLength(2, t.fieldErrors.name),
    email: rules.email(t.fieldErrors.email),
    message: rules.minLength(5, t.fieldErrors.message),
  });

  // Submit manually so React keeps what the visitor typed if validation fails.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateAll(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };

  if (state.status === "success") return <SuccessMessage text={t.success} />;

  return (
    <form onSubmit={submit} {...formProps} className={cn("relative grid sm:grid-cols-2", spacing.formGroupGap)}>
      <FormExtras />
      <Field label={t.name} name="name" required autoComplete="name" error={errors.name} />
      <Field label={t.email} name="email" type="email" required autoComplete="email" error={errors.email} />
      <Field label={t.phone} name="phone" type="tel" autoComplete="tel" />
      <SubjectSelect t={t} />
      <div className={cn("flex flex-col sm:col-span-2", spacing.formFieldGap)}>
        <label htmlFor="message" className="text-sm font-semibold text-ink-800">{t.message}</label>
        <textarea id="message" name="message" required rows={5} aria-invalid={errors.message ? true : undefined} aria-describedby={errors.message ? "message-error" : undefined} className={inputStyles} />
        <FieldError name="message" message={errors.message} />
      </div>
      {state.status === "error" && (
        <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">
          {t.error}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={isPending} className="sm:col-span-2 sm:justify-self-start">
        <Send className="size-4" aria-hidden />
        {isPending ? t.sending : t.send}
      </Button>
    </form>
  );
}

function SubjectSelect({ t }: { t: Dictionary["forms"] }) {
  return (
    <div className={cn("flex flex-col", spacing.formFieldGap)}>
      <span id="subject-label" className="text-sm font-semibold text-ink-800">{t.subject}</span>
      <Select tone="site" name="subject" defaultValue="general" aria-label={t.subject} options={Object.entries(t.subjects).map(([value, label]) => ({ value, label }))} />
    </div>
  );
}

function SuccessMessage({ text }: { text: string }) {
  return (
    <AnimatePresence>
      <motion.div
        role="status"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-3 rounded-xl bg-brand-50 p-10 text-center"
      >
        <CheckCircle2 className="size-12 text-success" aria-hidden />
        <p className="text-lg font-semibold text-ink-900">{text}</p>
      </motion.div>
    </AnimatePresence>
  );
}

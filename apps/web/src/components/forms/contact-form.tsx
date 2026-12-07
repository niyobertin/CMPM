"use client";

import { CheckCircle2, Send } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { startTransition, useActionState, type FormEvent } from "react";
import { sendContactMessage, type ContactState } from "@/app/[lang]/contact/actions";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Button } from "@/components/ui/button";
import { Field, inputStyles } from "./field";
import { FormExtras } from "./form-extras";

const initialState: ContactState = { status: "idle" };

export function ContactForm({ t }: { t: Dictionary["forms"] }) {
  const [state, formAction, isPending] = useActionState(sendContactMessage, initialState);

  // Submit manually so React keeps what the visitor typed if validation fails.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };

  if (state.status === "success") return <SuccessMessage text={t.success} />;

  return (
    <form onSubmit={submit} className="relative grid gap-5 sm:grid-cols-2" noValidate>
      <FormExtras />
      <Field label={t.name} name="name" required autoComplete="name" />
      <Field label={t.email} name="email" type="email" required autoComplete="email" />
      <Field label={t.phone} name="phone" type="tel" autoComplete="tel" />
      <SubjectSelect t={t} />
      <label className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="text-sm font-semibold text-ink-800">{t.message}</span>
        <textarea name="message" required rows={5} className={inputStyles} />
      </label>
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
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink-800">{t.subject}</span>
      <select name="subject" className={inputStyles} defaultValue="general">
        {Object.entries(t.subjects).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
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

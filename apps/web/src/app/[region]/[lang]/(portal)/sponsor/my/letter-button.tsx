"use client";

import { MailCheck, PenLine } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { Button } from "@/components/ui/button";
import { ModalButton } from "@/components/ui/modal-button";
import { Field, inputStyles } from "@/components/forms/field";
import { FieldError } from "@/components/forms/field-error";
import { rules, useInlineValidation } from "@/components/forms/inline-validation";
import { fill } from "@/lib/fill";
import { sendLetterAction, type LetterState } from "./letter-actions";
import { useToastOnSuccess } from "@/components/ui/use-success-toast";

type Props = { studentId: string; childName: string; locale: string; t: Dictionary["portal"] };

/** "Write a letter" button: opens the letter form in a modal. */
export function LetterButton(props: Props) {
  const { t, childName } = props;
  return (
    <ModalButton
      label={<><PenLine className="size-4" aria-hidden /> {t.writeLetter}</>}
      title={fill(t.letterTitle, { name: childName })}
      description={fill(t.letterIntro, { name: childName })}
      variant="outline"
    >
      {() => <LetterForm {...props} />}
    </ModalButton>
  );
}

function LetterForm({ studentId, childName, locale, t }: Props) {
  const [state, action, pending] = useActionState<LetterState, FormData>(sendLetterAction, { status: "idle" });
  const serverErrors = state.fields ? Object.fromEntries(Object.keys(state.fields).map((name) => [name, name === "subject" ? t.subjectRequired : t.bodyShort])) : undefined;
  const { errors, formProps, validateAll } = useInlineValidation(
    { subject: rules.minLength(2, t.subjectRequired), body: rules.minLength(10, t.bodyShort) },
    serverErrors,
  );
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateAll(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };
  useToastOnSuccess(state, state.status === "sent", fill(t.letterSent, { name: childName }));

  if (state.status === "sent") {
    return (
      <p role="status" className="flex items-start gap-3 rounded-2xl bg-brand-50 p-5 text-brand-800"><MailCheck className="mt-0.5 size-5 shrink-0" aria-hidden /> {fill(t.letterSent, { name: childName })}</p>
    );
  }
  const problem = { limit: t.letterLimit, error: t.error, signedOut: t.expired }[state.status as "limit" | "error" | "signedOut"];
  return (
    <form onSubmit={submit} {...formProps} className="space-y-4">
      <input type="hidden" name="studentId" value={studentId} />
      <input type="hidden" name="locale" value={locale} />
      <Field label={t.subjectLabel} name="subject" maxLength={120} error={errors.subject} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="body" className="text-sm font-semibold text-ink-800">{t.bodyLabel}</label>
        <textarea id="body" name="body" rows={8} maxLength={4000} aria-invalid={errors.body ? true : undefined} aria-describedby={errors.body ? "body-error" : undefined} className={inputStyles} />
        <FieldError name="body" message={errors.body} />
      </div>
      {problem && !serverErrors && <p role="alert" className="text-sm font-medium text-danger">{problem}</p>}
      <Button type="submit" disabled={pending}>{t.sendLetter}</Button>
    </form>
  );
}

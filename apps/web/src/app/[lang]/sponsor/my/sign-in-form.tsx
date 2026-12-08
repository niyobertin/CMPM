"use client";

import { MailCheck } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/forms/field";
import { FormExtras } from "@/components/forms/form-extras";
import { rules, useInlineValidation } from "@/components/forms/inline-validation";
import { requestSignInLink, type LinkState } from "./actions";

export function SignInForm({ t }: { t: Dictionary["portal"] }) {
  const [state, action, pending] = useActionState<LinkState, FormData>(requestSignInLink, { status: "idle" });
  const { errors, formProps, validateAll } = useInlineValidation({ email: rules.email(t.invalidEmail) }, state.status === "invalid" ? { email: t.invalidEmail } : undefined);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateAll(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };
  if (state.status === "sent") return <p role="status" className="flex items-start gap-3 rounded-2xl bg-brand-50 p-5 text-brand-800"><MailCheck className="mt-0.5 size-5 shrink-0" aria-hidden /> {t.sent}</p>;
  return (
    <form onSubmit={submit} {...formProps} className="relative space-y-4">
      <FormExtras />
      <Field label={t.emailLabel} name="email" type="email" autoComplete="email" error={errors.email} />
      <Button type="submit" disabled={pending}>{t.send}</Button>
    </form>
  );
}

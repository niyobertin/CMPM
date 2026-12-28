"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";
import { Field } from "@/components/forms/field";
import { forgotPasswordAction } from "../login/recovery-actions";

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, {});
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <Field label="Email address" name="email" type="email" autoComplete="username" required />
      <SubmitButton size="lg" className="w-full" pendingLabel="Sending…">Email me a link</SubmitButton>
    </form>
  );
}

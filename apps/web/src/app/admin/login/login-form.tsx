"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";
import { Field } from "@/components/forms/field";
import { PasswordField } from "@/components/forms/password-field";
import { initialActionState } from "../action-state";
import { signIn } from "./actions";

export function LoginForm() {
  const [state, action] = useActionState(signIn, initialActionState);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <Field label="Email address" name="email" type="email" autoComplete="username" required />
      <PasswordField label="Password" autoComplete="current-password" showLabel="Show password" hideLabel="Hide password" />
      <SubmitButton size="lg" className="w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}

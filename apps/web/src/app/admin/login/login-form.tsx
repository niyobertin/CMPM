"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";
import { Field } from "@/components/forms/field";
import { PasswordField } from "@/components/forms/password-field";
import { signIn, type LoginState } from "./actions";
import { CodeInput } from "./code-input";

export function LoginForm() {
  const [state, action] = useActionState<LoginState, FormData>(signIn, {});
  if (state.challenge) return <CodeForm state={state} action={action} />;
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <Field label="Email address" name="email" type="email" autoComplete="username" required />
      <PasswordField label="Password" autoComplete="current-password" showLabel="Show password" hideLabel="Hide password" action={<Link href="/admin/forgot-password" className={linkButton}>Forgot password?</Link>} />
      <SubmitButton size="lg" className="w-full" pendingLabel="Checking…">
        Continue
      </SubmitButton>
    </form>
  );
}

const linkButton = "text-sm font-semibold text-brand-700 hover:underline";

function CodeForm({ state, action }: { state: LoginState; action: (form: FormData) => void }) {
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-5">
        <FormMessage state={state} />
        <p role="status" className="rounded-lg bg-brand-50 px-3 py-2 text-body text-brand-800">{state.ok ? state.message : "We emailed you a six-digit code. Enter it to finish signing in."}</p>
        <input type="hidden" name="intent" value="verify" />
        <CodeInput label="Sign-in code" name="code" />
        <SubmitButton size="lg" className="w-full" pendingLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>
      <div className="flex justify-between">
        <form action={action}><input type="hidden" name="intent" value="resend" /><button type="submit" className={linkButton}>Send a new code</button></form>
        <form action={action}><input type="hidden" name="intent" value="restart" /><button type="submit" className={linkButton}>Use another account</button></form>
      </div>
    </div>
  );
}

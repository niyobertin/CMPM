"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/admin/form-message";
import { inputClass, labelClass } from "@/components/admin/controls";
import { SubmitButton } from "@/components/admin/submit-button";
import { initialActionState } from "../action-state";
import { signIn } from "./actions";

export function LoginForm() {
  const [state, action] = useActionState(signIn, initialActionState);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className={inputClass} />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      <SubmitButton size="md" className="w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}

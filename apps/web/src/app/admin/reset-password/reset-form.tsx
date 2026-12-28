"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";
import { PasswordField } from "@/components/forms/password-field";
import { resetPasswordAction } from "../login/recovery-actions";

const labels = { showLabel: "Show password", hideLabel: "Hide password", autoComplete: "new-password" } as const;

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, {});
  if (state.ok) {
    return (
      <div className="space-y-5">
        <FormMessage state={state} />
        <Link href="/admin/login" className="font-semibold text-brand-700 hover:underline">Go to sign in</Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <PasswordField {...labels} label="New password" hint="At least 10 characters." />
      <PasswordField {...labels} label="Repeat new password" name="confirm" />
      <SubmitButton size="lg" className="w-full" pendingLabel="Saving…">Save new password</SubmitButton>
    </form>
  );
}

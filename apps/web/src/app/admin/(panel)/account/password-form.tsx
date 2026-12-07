"use client";

import { useActionState } from "react";
import { inputClass, labelClass } from "@/components/admin/controls";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";
import { changePasswordAction } from "./actions";

const fields = [
  { name: "current", label: "Current password", autoComplete: "current-password" },
  { name: "next", label: "New password (10+ characters)", autoComplete: "new-password" },
  { name: "confirm", label: "Repeat new password", autoComplete: "new-password" },
];

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, {});
  return (
    <form action={action} className="max-w-sm space-y-4">
      <FormMessage state={state} />
      {fields.map((field) => (
        <div key={field.name}>
          <label htmlFor={field.name} className={labelClass}>{field.label}</label>
          <input id={field.name} name={field.name} type="password" required autoComplete={field.autoComplete} className={inputClass} />
        </div>
      ))}
      <SubmitButton pendingLabel="Saving…">Change password</SubmitButton>
    </form>
  );
}

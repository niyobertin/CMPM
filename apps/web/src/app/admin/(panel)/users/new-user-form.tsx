"use client";

import { useActionState } from "react";
import { roles } from "@cmp/shared/enums";
import { roleLabels } from "@cmp/shared/permissions";
import { inputClass, labelClass } from "@/components/admin/controls";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";
import { createUserAction } from "./actions";

export function NewUserForm() {
  const [state, action] = useActionState(createUserAction, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <Field id="name" label="Name"><input id="name" name="name" required className={inputClass} /></Field>
      <Field id="email" label="Email"><input id="email" name="email" type="email" required autoComplete="off" className={inputClass} /></Field>
      <Field id="role" label="Role">
        <select id="role" name="role" defaultValue="editor" className={inputClass}>
          {roles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
        </select>
      </Field>
      <Field id="password" label="Temporary password">
        <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className={inputClass} />
      </Field>
      <div><SubmitButton pendingLabel="Creating…">Create account</SubmitButton></div>
    </form>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

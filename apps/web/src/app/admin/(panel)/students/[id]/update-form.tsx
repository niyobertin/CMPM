"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass } from "@/components/admin/controls";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";

export function UpdateForm({ action }: { action: (state: ActionState, form: FormData) => Promise<ActionState> }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-3">
      <FormMessage state={state} />
      <input name="title" required placeholder="e.g. Passed P4 with good marks" aria-label="Title" className={inputClass} />
      <textarea name="body" required rows={3} placeholder="What happened, in a few sentences" aria-label="Update" className={inputClass} />
      <SubmitButton>Post update</SubmitButton>
    </form>
  );
}

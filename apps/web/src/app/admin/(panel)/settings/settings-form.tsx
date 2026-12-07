"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { ActionState } from "@/app/admin/action-state";
import type { FieldDef } from "@cmp/shared/fields";
import { FieldInput } from "@/components/admin/entry-form/field-input";
import { FormMessage } from "@/components/admin/form-message";
import { Panel } from "@/components/admin/panel";
import { buttonStyles } from "@/components/ui/button";

type SettingsFormProps = {
  title: string;
  description: string;
  fields: FieldDef[];
  values: Record<string, unknown>;
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
};

export function SettingsForm({ title, description, fields, values, action }: SettingsFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => formAction(form));
  };
  return (
    <Panel title={title} description={description}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <FieldInput key={field.name} field={field} value={values[field.name]} active="en" error={state.errors?.[field.name]} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className={buttonStyles({ size: "sm" })}>
            {pending ? "Saving…" : "Save"}
          </button>
          <FormMessage state={state} />
        </div>
      </form>
    </Panel>
  );
}

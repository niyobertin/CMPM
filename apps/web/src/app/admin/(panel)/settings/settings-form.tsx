"use client";

import { Pencil } from "lucide-react";
import type { ActionState } from "@/app/admin/action-state";
import type { FieldDef } from "@cmp/shared/fields";
import { FieldInput } from "@/components/admin/entry-form/field-input";
import { errorFor, rulesFromFields } from "@/components/admin/field-rules";
import { ModalForm } from "@/components/admin/modal-form";
import { Panel } from "@/components/admin/panel";
import { ModalButton } from "@/components/ui/modal-button";

type SettingsFormProps = {
  title: string;
  description: string;
  fields: FieldDef[];
  values: Record<string, unknown>;
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
};

const display = (value: unknown) => (typeof value === "boolean" ? (value ? "On" : "Off") : String(value));

/** Shows a settings group; "Edit" opens its form in a modal. */
export function SettingsForm({ title, description, fields, values, action }: SettingsFormProps) {
  return (
    <Panel
      title={title}
      description={description}
      actions={
        <ModalButton label={<><Pencil className="size-4" aria-hidden /> Edit</>} title={title} description={description} variant="outline">
          {(close) => (
            <ModalForm action={action} rules={rulesFromFields(fields)} submitLabel="Save" onDone={close}>
              {(errors) => (
                <div className="grid gap-4 sm:grid-cols-2">
                  {fields.map((field) => <FieldInput key={field.name} field={field} value={values[field.name]} active="en" error={errorFor(field, errors)} />)}
                </div>
              )}
            </ModalForm>
          )}
        </ModalButton>
      }
    >
      <dl className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.name}>
            <dt className="text-caption font-semibold text-ink-500 uppercase">{field.label}</dt>
            <dd className="mt-0.5 truncate text-body">{values[field.name] === null || values[field.name] === "" || values[field.name] === undefined ? <span className="text-ink-400">Not set</span> : display(values[field.name])}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

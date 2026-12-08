"use client";

import { Pencil, UserPlus } from "lucide-react";
import { roles } from "@cmp/shared/enums";
import { roleDescriptions, roleLabels } from "@cmp/shared/permissions";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import { createUserAction, updateUserAction } from "./actions";

const roleOptions = roles.map((role) => ({ value: role, label: roleLabels[role], hint: roleDescriptions[role] }));

export function NewUserButton() {
  return (
    <ModalButton label={<><UserPlus className="size-4" aria-hidden /> Add staff member</>} title="Add a staff member" description="Share the temporary password securely; they can change it under “My account”.">
      {(close) => (
        <ModalForm action={createUserAction} submitLabel="Create account" onDone={close}
          rules={{ name: rules.minLength(2, "Enter a name."), email: rules.email("Enter a valid email."), password: rules.minLength(10, "Use at least 10 characters.") }}>
          {(errors) => (
            <>
              <FormField name="name" label="Name" required error={errors.name}><input {...fieldAria("name", errors.name)} className={inputClass} /></FormField>
              <FormField name="email" label="Email" required error={errors.email}><input {...fieldAria("email", errors.email)} type="email" autoComplete="off" className={inputClass} /></FormField>
              <FormField name="role" label="Role"><Select id="role" name="role" options={roleOptions} defaultValue="editor" /></FormField>
              <FormField name="password" label="Temporary password" required error={errors.password}><input {...fieldAria("password", errors.password)} type="password" autoComplete="new-password" className={inputClass} /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

type EditProps = { id: string; name: string; role: string; active: boolean };

export function EditUserButton({ id, name, role, active }: EditProps) {
  const action = updateUserAction.bind(null, id) as (state: ActionState, form: FormData) => Promise<ActionState>;
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Edit access</>} title={`Access for ${name}`} variant="ghost">
      {(close) => (
        <ModalForm action={action} submitLabel="Save" onDone={close}>
          {() => (
            <>
              <FormField name="role" label="Role"><Select id="role" name="role" options={roleOptions} defaultValue={role} /></FormField>
              <FormField name="active" label="Account">
                <Select id="active" name="active" defaultValue={active ? "true" : "false"} options={[{ value: "true", label: "Active (can sign in)" }, { value: "false", label: "Deactivated (signed out everywhere)" }]} />
              </FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

"use client";

import { Pencil, UserPlus } from "lucide-react";
import { roles } from "@cmp/shared/enums";
import { roleDescriptions, roleLabels } from "@cmp/shared/permissions";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { PasswordInput } from "@/components/admin/password-input";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import { createUserAction, updateUserAction } from "./actions";

const roleOptions = roles.map((role) => ({ value: role, label: roleLabels[role], hint: roleDescriptions[role] }));

export function NewUserButton() {
  return (
    <ModalButton label={<><UserPlus className="size-4" aria-hidden /> Add staff member</>} title="Add a staff member" description="They get an email invitation with the password, and can change or keep it when they sign in.">
      {(close) => (
        <ModalForm action={createUserAction} submitLabel="Create account" onDone={close}
          rules={{ name: rules.minLength(2, "Enter a name."), email: rules.email("Enter a valid email."), password: optionalPassword }}>
          {(errors) => (
            <>
              <FormField name="name" label="Name" required error={errors.name}><input {...fieldAria("name", errors.name)} className={inputClass} /></FormField>
              <FormField name="email" label="Email" required error={errors.email}><input {...fieldAria("email", errors.email)} type="email" autoComplete="off" className={inputClass} /></FormField>
              <FormField name="role" label="Role"><Select id="role" name="role" options={roleOptions} defaultValue="editor" /></FormField>
              <FormField name="password" label="Password (optional)" error={errors.password}><PasswordInput {...fieldAria("password", errors.password)} autoComplete="new-password" placeholder="Leave empty to generate one" /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

type EditProps = { id: string; name: string; email: string; role: string; active: boolean; isSelf: boolean };

export function EditUserButton({ id, name, email, role, active, isSelf }: EditProps) {
  const action = updateUserAction.bind(null, id, isSelf) as (state: ActionState, form: FormData) => Promise<ActionState>;
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Edit</>} ariaLabel={`Edit ${name}`} title={`Edit ${name}`} description={isSelf ? "Change your name or email. Your password is under “My account”." : undefined} variant="ghost">
      {(close) => (
        <ModalForm action={action} submitLabel="Save" onDone={close}
          rules={{ name: rules.minLength(2, "Enter a name."), email: rules.email("Enter a valid email."), ...(isSelf ? {} : { password: optionalPassword }) }}>
          {(errors) => (
            <>
              <FormField name="name" label="Name" required error={errors.name}><input {...fieldAria("name", errors.name)} defaultValue={name} className={inputClass} /></FormField>
              <FormField name="email" label="Email" required error={errors.email}><input {...fieldAria("email", errors.email)} type="email" autoComplete="off" defaultValue={email} className={inputClass} /></FormField>
              {!isSelf && (
                <>
                  <FormField name="role" label="Role"><Select id="role" name="role" options={roleOptions} defaultValue={role} /></FormField>
                  <FormField name="active" label="Account">
                    <Select id="active" name="active" defaultValue={active ? "true" : "false"} options={[{ value: "true", label: "Active (can sign in)" }, { value: "false", label: "Deactivated (signed out everywhere)" }]} />
                  </FormField>
                  <FormField name="password" label="New password (optional)" error={errors.password}>
                    <PasswordInput {...fieldAria("password", errors.password)} autoComplete="new-password" placeholder="Leave empty to keep the current one" />
                  </FormField>
                </>
              )}
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

/** Empty is fine (keep the current password); anything typed must be long enough. */
const optionalPassword = (value: string) => (value && value.length < 10 ? "Use at least 10 characters." : null);

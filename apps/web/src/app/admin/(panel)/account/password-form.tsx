"use client";

import { KeyRound } from "lucide-react";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { changePasswordAction } from "./actions";

const passwordRules = {
  current: rules.required("Enter your current password."),
  next: rules.minLength(10, "Use at least 10 characters."),
  confirm: (value: string, form: FormData) => (value === String(form.get("next") ?? "") ? null : "The new passwords don’t match."),
};

export function PasswordForm() {
  return (
    <ModalButton label={<><KeyRound className="size-4" aria-hidden /> Change password</>} title="Change password" description="Other devices will be signed out.">
      {(close) => (
        <ModalForm action={changePasswordAction} rules={passwordRules} submitLabel="Change password" onDone={close}>
          {(errors) => (
            <>
              <FormField name="current" label="Current password" error={errors.current}><input {...fieldAria("current", errors.current)} type="password" autoComplete="current-password" className={inputClass} /></FormField>
              <FormField name="next" label="New password (10+ characters)" error={errors.next}><input {...fieldAria("next", errors.next)} type="password" autoComplete="new-password" className={inputClass} /></FormField>
              <FormField name="confirm" label="Repeat new password" error={errors.confirm}><input {...fieldAria("confirm", errors.confirm)} type="password" autoComplete="new-password" className={inputClass} /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

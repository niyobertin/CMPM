"use client";

import { Pencil } from "lucide-react";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { PasswordInput } from "@/components/admin/password-input";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { updateProfileAction } from "./actions";

type Props = { name: string; email: string; phone: string; jobTitle: string };

/** Staff edit their own details; changing the email (their sign-in) asks for the current password. */
export function ProfileForm({ name, email, phone, jobTitle }: Props) {
  const profileRules = {
    name: rules.minLength(2, "Enter your name."),
    email: rules.email("Enter a valid email."),
    current: (value: string, form: FormData) => (String(form.get("email") ?? "").trim().toLowerCase() !== email.toLowerCase() && !value ? "Enter your current password to change your email." : null),
  };
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Edit profile</>} title="Edit your profile" description="Your role can only be changed by an administrator.">
      {(close) => (
        <ModalForm action={updateProfileAction} rules={profileRules} submitLabel="Save" onDone={close}>
          {(errors) => (
            <>
              <FormField name="name" label="Name" required error={errors.name}><input {...fieldAria("name", errors.name)} defaultValue={name} autoComplete="name" className={inputClass} /></FormField>
              <FormField name="email" label="Email (you sign in with this)" required error={errors.email}><input {...fieldAria("email", errors.email)} type="email" defaultValue={email} autoComplete="email" className={inputClass} /></FormField>
              <FormField name="phone" label="Phone (optional)"><input {...fieldAria("phone", undefined)} type="tel" defaultValue={phone} autoComplete="tel" className={inputClass} /></FormField>
              <FormField name="jobTitle" label="Job title (optional)"><input {...fieldAria("jobTitle", undefined)} defaultValue={jobTitle} className={inputClass} /></FormField>
              <FormField name="current" label="Current password (only to change your email)" error={errors.current}><PasswordInput {...fieldAria("current", errors.current)} autoComplete="current-password" /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

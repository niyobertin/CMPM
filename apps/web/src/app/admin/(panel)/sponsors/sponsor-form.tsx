"use client";

import { Pencil, UserPlus } from "lucide-react";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import type { SponsorRow } from "@/lib/api-types";
import { createSponsorAction, updateSponsorAction } from "./actions";

const localeOptions = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "sw", label: "Kiswahili" },
  { value: "rw", label: "Kinyarwanda" },
];

const sponsorRules = {
  name: rules.minLength(2, "Enter a name."),
  email: rules.email("Enter a valid email.", true),
};

function Fields({ sponsor, errors }: { sponsor?: SponsorRow; errors: Record<string, string> }) {
  return (
    <>
      <FormField name="name" label="Name" required error={errors.name}>
        <input {...fieldAria("name", errors.name)} defaultValue={sponsor?.name} className={inputClass} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="email" label="Email" error={errors.email}>
          <input {...fieldAria("email", errors.email)} type="email" defaultValue={sponsor?.email ?? ""} className={inputClass} />
        </FormField>
        <FormField name="phone" label="Phone">
          <input id="phone" name="phone" defaultValue={sponsor?.phone ?? ""} className={inputClass} />
        </FormField>
        <FormField name="country" label="Country">
          <input id="country" name="country" placeholder="Rwanda" defaultValue={sponsor?.country ?? ""} className={inputClass} />
        </FormField>
        <FormField name="locale" label="Language">
          <Select id="locale" name="locale" options={localeOptions} defaultValue={sponsor?.locale ?? "en"} />
        </FormField>
      </div>
      <FormField name="organization" label="Organization (optional)">
        <input id="organization" name="organization" defaultValue={sponsor?.organization ?? ""} className={inputClass} />
      </FormField>
      <FormField name="notes" label="Internal notes (optional)" help="Only staff see these notes.">
        <textarea id="notes" name="notes" rows={3} defaultValue={sponsor?.notes ?? ""} className={inputClass} />
      </FormField>
    </>
  );
}

export function AddSponsorButton() {
  return (
    <ModalButton label={<><UserPlus className="size-4" aria-hidden /> Add sponsor</>} title="Add sponsor" description="Create a sponsor profile for a guest donor or someone who gives by phone or in person.">
      {(close) => (
        <ModalForm action={createSponsorAction} rules={sponsorRules} submitLabel="Add sponsor" onDone={close}>
          {(errors) => <Fields errors={errors} />}
        </ModalForm>
      )}
    </ModalButton>
  );
}

export function EditSponsorButton({ sponsor }: { sponsor: SponsorRow }) {
  const action = updateSponsorAction.bind(null, sponsor.id) as (state: ActionState, form: FormData) => Promise<ActionState>;
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Edit sponsor</>} ariaLabel={`Edit ${sponsor.name}`} title={`Edit ${sponsor.name}`} variant="outline">
      {(close) => (
        <ModalForm action={action} rules={sponsorRules} submitLabel="Save changes" onDone={close}>
          {(errors) => <Fields sponsor={sponsor} errors={errors} />}
        </ModalForm>
      )}
    </ModalButton>
  );
}

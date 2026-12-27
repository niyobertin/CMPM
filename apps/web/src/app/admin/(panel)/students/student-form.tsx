"use client";

import { DEFAULT_MONTHLY_USD } from "@cmp/shared/sponsorship";
import type { ActionState } from "@/app/admin/action-state";
import type { StudentRow } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { Select, type SelectOption } from "@/components/ui/select";

type Props = { student: StudentRow | null; action: (state: ActionState, form: FormData) => Promise<ActionState>; onDone: () => void };

export const genderOptions: SelectOption[] = [
  { value: "", label: "Not recorded" },
  { value: "F", label: "Female" },
  { value: "M", label: "Male" },
];

const studentRules = {
  fullName: rules.all(rules.required("Enter the child's name."), rules.minLength(2, "At least 2 letters.")),
  birthYear: rules.number(1990, 2030, "Enter a year between 1990 and 2030.", true),
  siblings: rules.number(0, 30, "Enter a number from 0 to 30.", true),
  monthlyAmountUsd: rules.all(rules.required("Enter the monthly amount."), rules.number(1, 100_000, "Enter an amount in US dollars (numbers only).")),
};

/** Child profile, one monthly USD amount and publishing, in a modal with inline validation. */
export function StudentForm({ student, action, onDone }: Props) {
  return (
    <ModalForm action={action} rules={studentRules} submitLabel={student ? "Save changes" : "Add child"} onDone={onDone}>
      {(errors) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField name="fullName" label="Full name" required error={errors.fullName}>
              <input {...fieldAria("fullName", errors.fullName)} defaultValue={student?.fullName} className={inputClass} />
            </FormField>
            <FormField name="dateOfBirth" label="Date of birth" help="The age on the public page follows this.">
              <input id="dateOfBirth" name="dateOfBirth" type="date" min="1990-01-01" max="2030-12-31" defaultValue={student?.dateOfBirth ?? ""} className={inputClass} />
            </FormField>
            <FormField name="birthYear" label="Birth year" error={errors.birthYear} help="Only if you don't know the full date.">
              <input {...fieldAria("birthYear", errors.birthYear)} inputMode="numeric" defaultValue={student?.birthYear ?? ""} className={inputClass} />
            </FormField>
            <FormField name="gender" label="Gender">
              <Select id="gender" name="gender" options={genderOptions} defaultValue={student?.gender ?? ""} />
            </FormField>
            <FormField name="school" label="School"><input id="school" name="school" defaultValue={student?.school} className={inputClass} /></FormField>
            <FormField name="className" label="School grade"><input id="className" name="className" placeholder="P4, S1…" defaultValue={student?.className} className={inputClass} /></FormField>
            <FormField name="location" label="Location (district/sector)" className="sm:col-span-2"><input id="location" name="location" defaultValue={student?.location} className={inputClass} /></FormField>
            <FormField name="monthlyAmountUsd" label="Monthly sponsorship amount (USD)" required error={errors.monthlyAmountUsd}
              help={`Pre-filled with $${DEFAULT_MONTHLY_USD} a month. Change it if this child needs a different amount.`} className="sm:col-span-2">
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center font-semibold text-ink-500">$</span>
                <input {...fieldAria("monthlyAmountUsd", errors.monthlyAmountUsd)} inputMode="decimal" step="0.01" placeholder={String(DEFAULT_MONTHLY_USD)}
                  defaultValue={student ? student.goalMinor / 100 : DEFAULT_MONTHLY_USD} className={cn(inputClass, "pl-7")} />
              </div>
            </FormField>
            <fieldset className="grid gap-4 rounded-xl border border-ink-100 p-4 sm:col-span-2 sm:grid-cols-2">
              <legend className="px-2 text-body font-semibold">Family <span className="font-normal text-ink-500">(staff only, never shown publicly)</span></legend>
              <FormField name="fatherName" label="Father's name"><input id="fatherName" name="fatherName" defaultValue={student?.fatherName} className={inputClass} /></FormField>
              <FormField name="motherName" label="Mother's name"><input id="motherName" name="motherName" defaultValue={student?.motherName} className={inputClass} /></FormField>
              <FormField name="siblings" label="Number of siblings" error={errors.siblings}>
                <input {...fieldAria("siblings", errors.siblings)} inputMode="numeric" defaultValue={student?.siblings ?? ""} className={inputClass} />
              </FormField>
              <FormField name="familyInfo" label="Family information" className="sm:col-span-2">
                <textarea id="familyInfo" name="familyInfo" rows={3} defaultValue={student?.familyInfo} className={inputClass} />
              </FormField>
            </fieldset>
            <fieldset className="grid gap-4 rounded-xl border border-ink-100 p-4 sm:col-span-2 sm:grid-cols-2">
              <legend className="px-2 text-body font-semibold">About the child <span className="font-normal text-ink-500">(shown publicly once consent is recorded)</span></legend>
              <FormField name="favoriteSubject" label="Favorite subject"><input id="favoriteSubject" name="favoriteSubject" defaultValue={student?.favoriteSubject} className={inputClass} /></FormField>
              <FormField name="favoriteColour" label="Favorite colour"><input id="favoriteColour" name="favoriteColour" defaultValue={student?.favoriteColour} className={inputClass} /></FormField>
              <FormField name="favoriteFood" label="Favorite food"><input id="favoriteFood" name="favoriteFood" defaultValue={student?.favoriteFood} className={inputClass} /></FormField>
              <FormField name="favoriteGame" label="Favorite game"><input id="favoriteGame" name="favoriteGame" defaultValue={student?.favoriteGame} className={inputClass} /></FormField>
              <FormField name="dream" label="Dream (what they want to be)" className="sm:col-span-2"><input id="dream" name="dream" defaultValue={student?.dream} className={inputClass} /></FormField>
            </fieldset>
            <FormField name="background" label="Family background" help="Shown on the public page. Leave out anything the family wouldn’t want shared (the family details above are never shown)." className="sm:col-span-2">
              <textarea id="background" name="background" rows={4} defaultValue={student?.background} className={inputClass} />
            </FormField>
          </div>
          <div className="space-y-2 rounded-xl bg-ink-50 p-4 text-body">
            <label className="flex items-start gap-3"><input type="checkbox" name="consent" defaultChecked={student?.consent ?? false} className="mt-0.5 size-4 accent-brand-600" /><span><strong>Guardian consent recorded</strong> to share this child’s photo and story publicly.</span></label>
            <label className="flex items-start gap-3"><input type="checkbox" name="published" defaultChecked={student?.published ?? false} className="mt-0.5 size-4 accent-brand-600" /><span><strong>Show on the public website</strong> straight away (untick to keep this child hidden; needs consent).</span></label>
          </div>
        </>
      )}
    </ModalForm>
  );
}

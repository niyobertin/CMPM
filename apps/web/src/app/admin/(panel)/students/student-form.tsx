"use client";

import type { ActionState } from "@/app/admin/action-state";
import type { StudentRow } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";

type Props = { student: StudentRow | null; action: (state: ActionState, form: FormData) => Promise<ActionState>; onDone: () => void };

const studentRules = {
  fullName: rules.all(rules.required("Enter the child's name."), rules.minLength(2, "At least 2 letters.")),
  birthYear: rules.number(1990, 2030, "Enter a year between 1990 and 2030.", true),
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
            <FormField name="birthYear" label="Birth year" error={errors.birthYear}>
              <input {...fieldAria("birthYear", errors.birthYear)} inputMode="numeric" defaultValue={student?.birthYear ?? ""} className={inputClass} />
            </FormField>
            <FormField name="school" label="School"><input id="school" name="school" defaultValue={student?.school} className={inputClass} /></FormField>
            <FormField name="className" label="Class"><input id="className" name="className" defaultValue={student?.className} className={inputClass} /></FormField>
            <FormField name="location" label="Location (district/sector)" className="sm:col-span-2"><input id="location" name="location" defaultValue={student?.location} className={inputClass} /></FormField>
            <FormField name="monthlyAmountUsd" label="Monthly sponsorship amount (USD)" required error={errors.monthlyAmountUsd}
              help="One fixed amount per month. Card gifts are charged in USD; mobile money is converted to RWF." className="sm:col-span-2">
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center font-semibold text-ink-500">$</span>
                <input {...fieldAria("monthlyAmountUsd", errors.monthlyAmountUsd)} inputMode="decimal" step="0.01" placeholder="20"
                  defaultValue={student ? student.goalMinor / 100 : ""} className={cn(inputClass, "pl-7")} />
              </div>
            </FormField>
            <FormField name="background" label="Family background" help="Shown on the public page. Leave out anything the family wouldn’t want shared." className="sm:col-span-2">
              <textarea id="background" name="background" rows={4} defaultValue={student?.background} className={inputClass} />
            </FormField>
          </div>
          <div className="space-y-2 rounded-xl bg-ink-50 p-4 text-body">
            <label className="flex items-start gap-3"><input type="checkbox" name="consent" defaultChecked={student?.consent} className="mt-0.5 size-4 accent-brand-600" /><span><strong>Guardian consent recorded</strong> to share this child’s photo and story publicly.</span></label>
            <label className="flex items-start gap-3"><input type="checkbox" name="published" defaultChecked={student?.published} className="mt-0.5 size-4 accent-brand-600" /><span><strong>Publish the public link</strong> (only works with consent).</span></label>
          </div>
        </>
      )}
    </ModalForm>
  );
}

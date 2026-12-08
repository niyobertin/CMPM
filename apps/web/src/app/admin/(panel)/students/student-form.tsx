"use client";

import { needCategories, needLabels, type Need } from "@cmp/shared/sponsorship";
import type { ActionState } from "@/app/admin/action-state";
import type { StudentRow } from "@/lib/api-types";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";

type Props = { student: StudentRow | null; action: (state: ActionState, form: FormData) => Promise<ActionState>; onDone: () => void };

const amountRule = rules.number(0, 100_000_000, "Enter an amount in RWF (numbers only).", true);
const studentRules = {
  fullName: rules.all(rules.required("Enter the child's name."), rules.minLength(2, "At least 2 letters.")),
  birthYear: rules.number(1990, 2030, "Enter a year between 1990 and 2030.", true),
  ...Object.fromEntries(needCategories.map((category) => [`need.${category}.amount`, amountRule])),
};

/** Child profile, needs (RWF) and publishing, in a modal with inline validation. */
export function StudentForm({ student, action, onDone }: Props) {
  const need = (category: Need["category"]) => student?.needs.find((n) => n.category === category);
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
            <FormField name="background" label="Family background" help="Shown on the public page. Leave out anything the family wouldn’t want shared." className="sm:col-span-2">
              <textarea id="background" name="background" rows={4} defaultValue={student?.background} className={inputClass} />
            </FormField>
          </div>
          <fieldset>
            <legend className="mb-2 text-body font-semibold text-ink-800">Needs (RWF per year)</legend>
            <div className="grid gap-2">
              {needCategories.map((category) => {
                const name = `need.${category}.amount`;
                return (
                  <div key={category} className="grid gap-2 sm:grid-cols-[1fr_10rem]">
                    <input name={`need.${category}.label`} defaultValue={need(category)?.label ?? needLabels[category]} aria-label={`${needLabels[category]} label`} className={inputClass} />
                    <div>
                      <input {...fieldAria(name, errors[name])} inputMode="numeric" defaultValue={need(category)?.amount ?? ""} placeholder="0" aria-label={`${needLabels[category]} amount`} className={inputClass} />
                      {errors[name] && <p id={`${name}-error`} className="mt-1 text-caption font-medium text-danger">{errors[name]}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </fieldset>
          <div className="space-y-2 rounded-xl bg-ink-50 p-4 text-body">
            <label className="flex items-start gap-3"><input type="checkbox" name="consent" defaultChecked={student?.consent} className="mt-0.5 size-4 accent-brand-600" /><span><strong>Guardian consent recorded</strong> to share this child’s photo and story publicly.</span></label>
            <label className="flex items-start gap-3"><input type="checkbox" name="published" defaultChecked={student?.published} className="mt-0.5 size-4 accent-brand-600" /><span><strong>Publish the public link</strong> (only works with consent).</span></label>
          </div>
        </>
      )}
    </ModalForm>
  );
}

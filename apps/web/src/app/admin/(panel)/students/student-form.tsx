"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { needCategories, needLabels, type Need } from "@cmp/shared/sponsorship";
import type { ActionState } from "@/app/admin/action-state";
import type { StudentRow } from "@/lib/api-types";
import { errorClass, helpClass, inputClass, labelClass } from "@/components/admin/controls";
import { FormMessage } from "@/components/admin/form-message";
import { Panel } from "@/components/admin/panel";
import { buttonStyles } from "@/components/ui/button";

type Props = { student: StudentRow | null; action: (state: ActionState, form: FormData) => Promise<ActionState>; readOnly?: boolean };

/** Profile, needs (RWF) and publishing. Keeps typed values if the API rejects something. */
export function StudentForm({ student, action, readOnly }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };
  const need = (category: Need["category"]) => student?.needs.find((n) => n.category === category);

  return (
    <form onSubmit={submit} className="space-y-6">
      <fieldset disabled={readOnly} className="space-y-6">
        <Panel title="Profile">
          <div className="grid gap-4 sm:grid-cols-2">
          <Field name="fullName" label="Full name *" value={student?.fullName} error={state.errors?.fullName} />
          <Field name="birthYear" label="Birth year" type="number" value={student?.birthYear ?? ""} />
          <Field name="school" label="School" value={student?.school} />
          <Field name="className" label="Class" value={student?.className} />
          <Field name="location" label="Location (district/sector)" value={student?.location} />
          <div className="sm:col-span-2">
            <label htmlFor="background" className={labelClass}>Family background</label>
            <textarea id="background" name="background" rows={5} defaultValue={student?.background} className={inputClass} />
            <p className={helpClass}>Shown on the public page. Leave out anything the family wouldn’t want shared.</p>
          </div>
          </div>
        </Panel>
        <Panel title="Needs (RWF per year)" description="The goal is the total of these amounts.">
          <div className="grid gap-3">
            {needCategories.map((category) => (
              <div key={category} className="grid gap-2 sm:grid-cols-[1fr_10rem]">
                <input name={`need.${category}.label`} defaultValue={need(category)?.label ?? needLabels[category]} aria-label={`${needLabels[category]} label`} className={inputClass} />
                <input name={`need.${category}.amount`} type="number" min={0} step={500} defaultValue={need(category)?.amount ?? ""} placeholder="0" aria-label={`${needLabels[category]} amount`} className={inputClass} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Public sponsorship page">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="consent" defaultChecked={student?.consent} className="mt-0.5 size-4 accent-brand-600" />
            <span><strong>Guardian consent recorded</strong> to share this child’s photo and story publicly.</span>
          </label>
          <label className="mt-3 flex items-start gap-3 text-sm">
            <input type="checkbox" name="published" defaultChecked={student?.published} className="mt-0.5 size-4 accent-brand-600" />
            <span><strong>Publish the public link</strong> so anyone with it can view and give (only works with consent).</span>
          </label>
        </Panel>
      </fieldset>
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className={buttonStyles({ size: "md" })}>{pending ? "Saving…" : "Save"}</button>
          <FormMessage state={state} />
        </div>
      )}
    </form>
  );
}

function Field({ name, label, value, type = "text", error }: { name: string; label: string; value?: string | number; type?: string; error?: string }) {
  return (
    <div>
      <label htmlFor={name} className={labelClass}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={value ?? ""} className={inputClass} />
      {error && <p className={errorClass}>{error}</p>}
    </div>
  );
}

"use client";

import { FilePlus2, GraduationCap, HandCoins, Megaphone, Pencil } from "lucide-react";
import type { ActionState } from "@/app/admin/action-state";
import type { StudentRow } from "@/lib/api-types";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { RWF_PER_USD } from "@cmp/shared/sponsorship";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import { StudentForm } from "../student-form";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

export function EditStudentButton({ student, action }: { student: StudentRow; action: Action }) {
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Edit profile</>} title={`Edit ${student.fullName}`} size="lg" placement="right" variant="outline">
      {(close) => <StudentForm student={student} action={action} onDone={close} />}
    </ModalButton>
  );
}

export function AllocateButton({ action, availableRwf }: { action: Action; availableRwf: number }) {
  // The fund is held in RWF, but staff work in US dollars: round down so an amount never exceeds what is there.
  const available = Math.floor((availableRwf * 100) / RWF_PER_USD) / 100;
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(available);
  return (
    <ModalButton label={<><HandCoins className="size-4" aria-hidden /> Allocate from fund</>} title="Allocate from the sponsorship fund" description={`${money} available in the general fund.`} variant="outline">
      {(close) => (
        <ModalForm action={action} submitLabel="Allocate" onDone={close}
          rules={{ amount: rules.number(1, available, `Enter between $1 and ${money}.`), note: rules.minLength(3, "Say what it pays for.") }}>
          {(errors) => (
            <>
              <FormField name="amount" label="Amount (USD)" required error={errors.amount}><input {...fieldAria("amount", errors.amount)} inputMode="decimal" className={inputClass} /></FormField>
              <FormField name="note" label="What it pays for" required error={errors.note}><input {...fieldAria("note", errors.note)} placeholder="e.g. Term 2 school fees" className={inputClass} /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

export function ProgressButton({ action }: { action: Action }) {
  return (
    <ModalButton label={<><GraduationCap className="size-4" aria-hidden /> Add school report</>} title="School progress" variant="outline">
      {(close) => (
        <ModalForm action={action} submitLabel="Save report" onDone={close}
          rules={{ term: rules.required("Which term? e.g. 2026 Term 3"), average: rules.number(0, 100, "Average must be 0–100.", true) }}>
          {(errors) => (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField name="term" label="Term" required error={errors.term}><input {...fieldAria("term", errors.term)} placeholder="2026 Term 3" className={inputClass} /></FormField>
              <FormField name="average" label="Average (%)" error={errors.average}><input {...fieldAria("average", errors.average)} inputMode="decimal" className={inputClass} /></FormField>
              <FormField name="position" label="Position"><input id="position" name="position" placeholder="5 / 42" className={inputClass} /></FormField>
              <FormField name="attendance" label="Attendance"><input id="attendance" name="attendance" placeholder="96%" className={inputClass} /></FormField>
              <FormField name="comment" label="Teacher's comment" className="sm:col-span-2"><textarea id="comment" name="comment" rows={3} className={inputClass} /></FormField>
            </div>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

const documentKinds = [
  { value: "report_card", label: "Report card" },
  { value: "consent_form", label: "Consent form" },
  { value: "identity", label: "Birth certificate / ID" },
  { value: "other", label: "Other" },
];

export function DocumentButton({ action }: { action: Action }) {
  return (
    <ModalButton label={<><FilePlus2 className="size-4" aria-hidden /> Upload document</>} title="Upload a private document" description="Only signed-in staff can download it; every download is logged." variant="outline">
      {(close) => (
        <ModalForm action={action} submitLabel="Upload" onDone={close}
          rules={{ file: (_value, form) => { const file = form.get("file"); return file instanceof File && file.size > 0 ? (file.size > 5 * 1024 * 1024 ? "Maximum 5 MB." : null) : "Choose a PDF or photo."; } }}>
          {(errors) => (
            <>
              <FormField name="kind" label="Type of document"><Select id="kind" name="kind" options={documentKinds} defaultValue="report_card" /></FormField>
              <FormField name="file" label="File (PDF, JPG, PNG, WebP)" required error={errors.file}>
                <input {...fieldAria("file", errors.file)} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="block text-body" />
              </FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

export function UpdateButton({ action }: { action: Action }) {
  return (
    <ModalButton label={<><Megaphone className="size-4" aria-hidden /> Post update</>} title="Update for sponsors" description="Shown on the child’s public page.">
      {(close) => (
        <ModalForm action={action} submitLabel="Post update" onDone={close}
          rules={{ title: rules.minLength(2, "Add a short title."), body: rules.minLength(2, "Write a few sentences.") }}>
          {(errors) => (
            <>
              <FormField name="title" label="Title" required error={errors.title}><input {...fieldAria("title", errors.title)} placeholder="Passed P4 with good marks" className={inputClass} /></FormField>
              <FormField name="body" label="Update" required error={errors.body}><textarea {...fieldAria("body", errors.body)} rows={4} className={inputClass} /></FormField>
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

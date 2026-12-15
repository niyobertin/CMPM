"use client";

import { Pencil, Plus } from "lucide-react";
import type { ProjectCategory } from "@cmp/shared/project-categories";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import { saveCategory } from "./actions";

const otherLanguages = [
  { key: "fr", label: "French" },
  { key: "sw", label: "Swahili" },
  { key: "rw", label: "Kinyarwanda" },
] as const;

type FieldsProps = { errors: Record<string, string>; category?: Pick<ProjectCategory, "name" | "active"> };

function CategoryFields({ errors, category }: FieldsProps) {
  return (
    <>
      <FormField name="name.en" label="Name (English)" required error={errors["name.en"] ?? errors.name}>
        <input {...fieldAria("name.en", errors["name.en"] ?? errors.name)} defaultValue={category?.name.en ?? ""} maxLength={120} className={inputClass} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-3">
        {otherLanguages.map(({ key, label }) => (
          <FormField key={key} name={`name.${key}`} label={label}>
            <input {...fieldAria(`name.${key}`)} defaultValue={category?.name[key] ?? ""} maxLength={120} className={inputClass} />
          </FormField>
        ))}
      </div>
      {category && (
        <FormField name="active" label="Status" help="Inactive categories leave the Projects menu and the project form. Their projects stay in All Projects.">
          <Select id="active" name="active" defaultValue={category.active ? "true" : "false"} options={[{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }]} />
        </FormField>
      )}
    </>
  );
}

const nameRules = { "name.en": rules.required("Enter the category name.") };

export function NewCategoryButton() {
  return (
    <ModalButton label={<><Plus className="size-4" aria-hidden /> New category</>} title="New project category" description="It appears in the Projects menu and as a choice on the project form straight away.">
      {(close) => (
        <ModalForm action={saveCategory.bind(null, null) as (state: ActionState, form: FormData) => Promise<ActionState>} submitLabel="Add category" onDone={close} rules={nameRules}>
          {(errors) => <CategoryFields errors={errors} />}
        </ModalForm>
      )}
    </ModalButton>
  );
}

export function EditCategoryButton({ category }: { category: ProjectCategory }) {
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Edit</>} ariaLabel={`Edit ${category.name.en}`} title={`Edit ${category.name.en}`} variant="ghost">
      {(close) => (
        <ModalForm action={saveCategory.bind(null, category.id) as (state: ActionState, form: FormData) => Promise<ActionState>} submitLabel="Save" onDone={close} rules={nameRules}>
          {(errors) => <CategoryFields errors={errors} category={category} />}
        </ModalForm>
      )}
    </ModalButton>
  );
}

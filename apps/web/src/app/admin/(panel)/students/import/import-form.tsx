"use client";

import { Download, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, type FormEvent } from "react";
import { importColumns } from "@cmp/shared/sponsorship";
import { FormMessage } from "@/components/admin/form-message";
import { FieldError } from "@/components/forms/field-error";
import { useInlineValidation } from "@/components/forms/inline-validation";
import { buttonStyles } from "@/components/ui/button";
import type { ImportState } from "../actions";
import { useSuccessToast } from "@/components/ui/use-success-toast";

type Props = { action: (state: ImportState, form: FormData) => Promise<ImportState> };

const importRules = {
  file: (_value: string, form: FormData) => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return "Choose the filled-in .xlsx file.";
    return /\.xlsx$/i.test(file.name) ? null : "Use the .xlsx template (Excel).";
  },
};

export function ImportForm({ action }: Props) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, {});
  const { errors, formProps, validateAll } = useInlineValidation(importRules);
  useSuccessToast(state, "Import finished.");
  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateAll(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <form onSubmit={submit} {...formProps} className="space-y-4">
      <a href="/admin/students/template" download className={buttonStyles({ variant: "outline", size: "sm" })}><Download className="size-4" aria-hidden /> Download template</a>
      <details className="text-body text-ink-600"><summary className="cursor-pointer">Columns in the template</summary><ol className="mt-1 list-decimal pl-5">{importColumns.map((c) => <li key={c}>{c}</li>)}</ol></details>
      <FormMessage state={state} />
      <div>
        <input id="file" type="file" name="file" accept=".xlsx" aria-invalid={errors.file ? true : undefined} aria-describedby={errors.file ? "file-error" : undefined} className="block text-body" />
        <FieldError name="file" message={errors.file} />
      </div>
      {state.rowErrors && state.rowErrors.length > 0 && (
        <div className="rounded-lg bg-danger/5 p-3 text-body">
          <p className="font-semibold text-danger">Rows not imported:</p>
          <ul className="mt-1 list-disc pl-5">{state.rowErrors.map((e) => <li key={e.row}>Row {e.row}: {e.message}</li>)}</ul>
        </div>
      )}
      <div className="flex justify-end border-t border-ink-100 pt-4">
        <button type="submit" disabled={pending} className={buttonStyles({ size: "sm" })}>{pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Import children</button>
      </div>
    </form>
  );
}

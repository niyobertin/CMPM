"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/admin/form-message";
import { SubmitButton } from "@/components/admin/submit-button";
import { importStudentsAction, type ImportState } from "../actions";

export function ImportForm() {
  const [state, action] = useActionState<ImportState, FormData>(importStudentsAction, {});
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <input type="file" name="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required className="block text-sm" />
      <SubmitButton pendingLabel="Importing…">Import children</SubmitButton>
      {state.rowErrors && state.rowErrors.length > 0 && (
        <div className="rounded-lg bg-danger/5 p-3 text-sm">
          <p className="font-semibold text-danger">Rows not imported:</p>
          <ul className="mt-1 list-disc pl-5">{state.rowErrors.map((e) => <li key={e.row}>Row {e.row}: {e.message}</li>)}</ul>
        </div>
      )}
    </form>
  );
}

import { TriangleAlert } from "lucide-react";
import type { ActionState } from "@/app/admin/action-state";

/**
 * Error banner for an action result, next to the form. Successes show as a toast instead
 * (see useSuccessToast), so they are not repeated here. Announced to screen readers.
 */
export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message || state.ok) return null;
  return (
    <p role="alert" className="flex items-center gap-2 rounded-lg bg-danger/10 px-3 py-2 text-body font-semibold text-danger">
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      {state.message}
    </p>
  );
}

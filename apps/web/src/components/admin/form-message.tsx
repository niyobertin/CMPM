import { CheckCircle2, TriangleAlert } from "lucide-react";
import type { ActionState } from "@/app/admin/action-state";

/** Success or error banner for an action result. Announced to screen readers. */
export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  const Icon = state.ok ? CheckCircle2 : TriangleAlert;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={
        state.ok
          ? "flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-body font-semibold text-success"
          : "flex items-center gap-2 rounded-lg bg-danger/10 px-3 py-2 text-body font-semibold text-danger"
      }
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {state.message}
    </p>
  );
}

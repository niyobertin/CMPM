"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import type { ActionState } from "@/app/admin/action-state";
import { useInlineValidation, type Rules } from "@/components/forms/inline-validation";
import { buttonStyles } from "@/components/ui/button";
import { FormMessage } from "./form-message";
import { useSuccessToast } from "@/components/ui/use-success-toast";

type ModalFormProps = {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  rules?: Rules;
  submitLabel: string;
  onDone: () => void;
  /** Render the fields; `errors` holds inline and server messages by field name. */
  children: (errors: Record<string, string>) => ReactNode;
  encType?: "multipart/form-data";
};

/**
 * Form inside a modal: inline validation before sending, server errors next to fields,
 * and the modal closes (and the page refreshes) when the action succeeds.
 */
export function ModalForm({ action, rules = {}, submitLabel, onDone, children }: ModalFormProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, {});
  const { errors, formProps, validateAll } = useInlineValidation(rules, state.errors);
  useSuccessToast(state);

  // Close once per successful save (not again when the parent re-renders).
  const handled = useRef(state);
  useEffect(() => {
    if (state === handled.current || !state.ok) return;
    handled.current = state;
    onDone();
    router.refresh();
  }, [state, onDone, router]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateAll(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <form onSubmit={submit} {...formProps} className="space-y-4">
      {state.ok === false && <FormMessage state={state} />}
      {children(errors)}
      <div className="flex justify-end gap-2 border-t border-ink-100 pt-4">
        <button type="button" onClick={onDone} className={buttonStyles({ variant: "ghost", size: "sm" })}>Cancel</button>
        <button type="submit" disabled={pending} className={buttonStyles({ size: "sm" })}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} {submitLabel}
        </button>
      </div>
    </form>
  );
}

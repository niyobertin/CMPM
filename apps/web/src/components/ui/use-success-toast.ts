"use client";

import { useEffect, useRef } from "react";
import { toast } from "./toast-store";

/**
 * Shows a success toast once per new action result. `result` is the object `useActionState`
 * returns: a new one arrives after every submit, so the same success is never toasted twice.
 */
export function useToastOnSuccess(result: unknown, isSuccess: boolean, message: string) {
  const shown = useRef(result);
  useEffect(() => {
    if (result === shown.current) return;
    shown.current = result;
    if (isSuccess) toast.success(message);
  }, [result, isSuccess, message]);
}

/** For dashboard actions returning `{ ok, message }`. */
export function useSuccessToast(state: { ok?: boolean; message?: string }, fallback = "Saved.") {
  useToastOnSuccess(state, Boolean(state.ok), state.message || fallback);
}

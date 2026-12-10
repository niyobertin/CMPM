/**
 * A tiny global store for toast messages, so any client component can call
 * `toast.success("Saved.")` without a provider. The <Toaster> shows them.
 */

export type ToastTone = "success" | "error";
export type Toast = { id: number; message: string; tone: ToastTone };

const SHOW_FOR_MS = 4500;
const MAX_SHOWN = 3;

const NO_TOASTS: Toast[] = [];
let toasts: Toast[] = NO_TOASTS;
let nextId = 1;
const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function emit() {
  for (const listener of listeners) listener();
}

export function dismissToast(id: number) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function startTimer(id: number) {
  timers.set(id, setTimeout(() => dismissToast(id), SHOW_FOR_MS));
}

function show(message: string, tone: ToastTone) {
  const id = nextId++;
  // The same message twice in a row (a double click) shows once.
  if (toasts.at(-1)?.message === message) return;
  toasts = [...toasts, { id, message, tone }].slice(-MAX_SHOWN);
  startTimer(id);
  emit();
}

/** Holding the pointer over a toast keeps it on screen; leaving restarts the countdown. */
export const pauseToast = (id: number) => clearTimeout(timers.get(id));
export const resumeToast = (id: number) => startTimer(id);

export const toast = {
  success: (message: string) => show(message, "success"),
  error: (message: string) => show(message, "error"),
};

export const toastStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => toasts,
  // Must be the same array every time, or React re-renders forever.
  getServer: () => NO_TOASTS,
};

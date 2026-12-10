"use client";

import { CircleCheck, TriangleAlert, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { duration, ease } from "@/components/motion/tokens";
import { dismissToast, pauseToast, resumeToast, toastStore, type Toast } from "./toast-store";

/**
 * Where toast messages appear: bottom centre on phones (clear of the thumb-reach Donate button
 * at the top), bottom right on wider screens. Announced politely to screen readers.
 */
export function Toaster({ closeLabel }: { closeLabel: string }) {
  const toasts = useSyncExternalStore(toastStore.subscribe, toastStore.get, toastStore.getServer);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end print:hidden">
      <AnimatePresence initial={false}>
        {toasts.map((item) => <ToastCard key={item.id} toast={item} closeLabel={closeLabel} />)}
      </AnimatePresence>
    </div>
  );
}

function ToastCard({ toast, closeLabel }: { toast: Toast; closeLabel: string }) {
  const isSuccess = toast.tone === "success";
  const Icon = isSuccess ? CircleCheck : TriangleAlert;
  return (
    <motion.div
      layout
      role={isSuccess ? "status" : "alert"}
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={{ duration: duration.fast, ease: ease.out }}
      onPointerEnter={() => pauseToast(toast.id)}
      onPointerLeave={() => resumeToast(toast.id)}
      className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-ink-100 bg-white p-3 pr-2 shadow-card-hover"
    >
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", isSuccess ? "bg-success/10 text-success" : "bg-danger/10 text-danger")}>
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="flex-1 self-center text-sm font-semibold text-ink-900">{toast.message}</p>
      <button type="button" onClick={() => dismissToast(toast.id)} aria-label={closeLabel} className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-400 hover:bg-ink-50 hover:text-ink-700">
        <X className="size-4" aria-hidden />
      </button>
    </motion.div>
  );
}

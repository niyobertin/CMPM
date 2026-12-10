"use client";

import { Loader2, TriangleAlert } from "lucide-react";
import { useRef, useState, useTransition, type MouseEvent } from "react";
import { buttonStyles, type ButtonVariant } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/cn";
import { runWithToast } from "@/components/ui/run-with-toast";

type ConfirmButtonProps = {
  message: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  className?: string;
  /** Spoken and tooltip label, for icon-only buttons. */
  label?: string;
  /** Title of the confirmation window. */
  title?: string;
  /** Text of the button that carries out the action. */
  confirmLabel?: string;
  /** Text on that button while the action runs. */
  pendingLabel?: string;
  /** The toast shown once it worked. */
  successMessage?: string;
  formAction: (formData: FormData) => void | Promise<void>;
};

/**
 * Button for deletes and other irreversible actions. It first opens a confirmation window;
 * "Delete" there runs the action with the surrounding form's data. While it runs, the window
 * stays open with a spinner and can't be dismissed, and the original button spins too.
 */
export function ConfirmButton({ message, children, variant = "ghost", className, label, title = "Are you sure?", confirmLabel = "Delete", pendingLabel = "Deleting…", successMessage = "Deleted.", formAction }: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const trigger = useRef<HTMLButtonElement>(null);

  const handleOpen = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setOpen(true);
  };

  const handleConfirm = () => {
    const form = trigger.current?.form;
    startTransition(async () => {
      await runWithToast(() => formAction(form ? new FormData(form) : new FormData()), successMessage);
      setOpen(false);
    });
  };

  const close = () => !pending && setOpen(false);

  return (
    <>
      <button ref={trigger} type="button" aria-label={label} title={label} onClick={handleOpen} disabled={pending} aria-busy={pending} className={buttonStyles({ variant, size: "sm", className })}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : children}
      </button>
      <Modal open={open} onClose={close} title={title} size="sm">
        <div className="flex gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-danger/10 text-danger">
            <TriangleAlert className="size-5" aria-hidden />
          </span>
          <p className="pt-2 text-body text-ink-700">{message}</p>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={close} disabled={pending} autoFocus className={buttonStyles({ variant: "outline", size: "sm" })}>
            Cancel
          </button>
          <button type="button" onClick={handleConfirm} disabled={pending} aria-busy={pending} className={buttonStyles({ size: "sm", className: cn("bg-danger hover:bg-danger/90", pending && "cursor-wait") })}>
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </Modal>
    </>
  );
}

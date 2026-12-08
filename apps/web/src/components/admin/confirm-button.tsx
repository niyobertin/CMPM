"use client";

import { TriangleAlert } from "lucide-react";
import { useRef, useState, type MouseEvent } from "react";
import { buttonStyles, type ButtonVariant } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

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
  formAction?: (formData: FormData) => void | Promise<void>;
};

/**
 * Submit button for deletes and other irreversible actions. It first opens a confirmation window;
 * only "Delete" there submits the form, exactly as a click on this button would have.
 */
export function ConfirmButton({ message, children, variant = "ghost", className, label, title = "Are you sure?", confirmLabel = "Delete", formAction }: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const confirmed = useRef(false);

  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (confirmed.current) {
      confirmed.current = false; // let this submit through
      return;
    }
    event.preventDefault();
    setOpen(true);
  };

  const confirm = () => {
    setOpen(false);
    confirmed.current = true;
    trigger.current?.click();
  };

  return (
    <>
      <button ref={trigger} type="submit" formAction={formAction} aria-label={label} title={label} onClick={onClick} className={buttonStyles({ variant, size: "sm", className })}>
        {children}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} size="sm">
        <div className="flex gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-danger/10 text-danger">
            <TriangleAlert className="size-5" aria-hidden />
          </span>
          <p className="pt-2 text-body text-ink-700">{message}</p>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => setOpen(false)} autoFocus className={buttonStyles({ variant: "outline", size: "sm" })}>
            Cancel
          </button>
          <button type="button" onClick={confirm} className={buttonStyles({ size: "sm", className: "bg-danger hover:bg-danger/90" })}>
            {confirmLabel}
          </button>
        </div>
      </Modal>
    </>
  );
}

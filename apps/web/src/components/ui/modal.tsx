"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode, type SyntheticEvent } from "react";
import { cn } from "@/lib/cn";

const sizes = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };

/** How many dialogs are currently open, so a nested one closing doesn't unlock the page behind. */
let openDialogs = 0;

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: keyof typeof sizes;
  /** "right" slides the dialog in from the side as a full-height panel (long forms); the default is centred. */
  placement?: "center" | "right";
  children: ReactNode;
};

/**
 * Accessible dialog built on the native <dialog>: focus is trapped and returned,
 * Esc closes, clicking the backdrop closes, and the page behind cannot scroll.
 */
export function Modal({ open, onClose, title, description, size = "md", placement = "center", children }: ModalProps) {
  const side = placement === "right";
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
    // Dialogs stack (a gift form over a child profile), so only the last one to close frees the page.
    if (open) openDialogs += 1;
    document.documentElement.style.overflow = openDialogs > 0 ? "hidden" : "";
    return () => {
      if (open) openDialogs -= 1;
      document.documentElement.style.overflow = openDialogs > 0 ? "hidden" : "";
    };
  }, [open]);

  return (
    <dialog
      ref={dialog}
      onClose={onlyOwnEvent(onClose)}
      onClick={(event) => event.target === dialog.current && onClose()}
      aria-labelledby="modal-title"
      className={cn(
        "bg-white p-0 text-ink-900 shadow-2xl backdrop:bg-ink-950/50 backdrop:backdrop-blur-sm",
        side ? "panel-in my-0 mr-0 ml-auto h-dvh max-h-dvh w-full rounded-l-2xl" : "m-auto w-[calc(100vw-1.5rem)] rounded-2xl",
        sizes[size],
      )}
    >
      {open && (
        <div className={cn("flex flex-col", side ? "h-dvh" : "max-h-[calc(100dvh-2rem)]")}>
          <header className="flex items-start gap-4 border-b border-ink-100 px-6 py-4">
            <div className="min-w-0 flex-1">
              <h2 id="modal-title" className="text-lg font-bold">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 rounded-lg p-2 text-ink-500 hover:bg-ink-50 hover:text-ink-900 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none">
              <X className="size-5" />
            </button>
          </header>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}

/**
 * React passes a nested dialog's `close` event up to every parent dialog's `onClose`
 * (unlike the browser, where it does not bubble). Without this guard, closing the image
 * picker inside a form modal would also close the form and lose what was typed.
 */
export function onlyOwnEvent(handler: () => void) {
  return (event: SyntheticEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) handler();
  };
}

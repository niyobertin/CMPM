"use client";

import { useState, type ReactNode } from "react";
import { buttonStyles, type ButtonSize, type ButtonVariant } from "./button";
import { Modal } from "./modal";

type ModalButtonProps = {
  label: ReactNode;
  title: string;
  description?: string;
  size?: "sm" | "md" | "lg" | "xl";
  /** "right" opens the form as a side panel instead of a centred dialog. */
  placement?: "center" | "right";
  variant?: ButtonVariant;
  buttonSize?: ButtonSize;
  className?: string;
  /** Spoken name of the button when the visible label alone is unclear (e.g. a row's "Edit"). */
  ariaLabel?: string;
  /** Receives `close` so a form can shut the modal after saving. */
  children: (close: () => void) => ReactNode;
};

/** A button that opens its form in a modal. */
export function ModalButton({ label, title, description, size, placement, variant = "primary", buttonSize = "sm", className, ariaLabel, children }: ModalButtonProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button type="button" aria-label={ariaLabel} onClick={() => setOpen(true)} className={buttonStyles({ variant, size: buttonSize, className })}>
        {label}
      </button>
      <Modal open={open} onClose={close} title={title} description={description} size={size} placement={placement}>
        {children(close)}
      </Modal>
    </>
  );
}
